// The page. ruko.js decides, words.js speaks, this file only draws. Text goes in as text nodes, never as HTML.
const { check, ask, tripped, maySilence, mayDo, addRow, rowHash, brokenAt, LIMIT } = RUKO;
const $ = s => document.querySelector(s);
const SEBI_CHECK = 'https://siportal.sebi.gov.in/intermediary/sebi-check';
const SEBI_LIST = 'https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognised=yes';

const state = { lang: 0, answer: null, amount: '', marked: false, saidNo: false, asked: false, wrong: [], paused: false, rows: [], tampered: false, view: 'stop', on: true };
const t = (key, vars = {}) => WORDS[key][state.lang].replace(/\{(\w+)\}/g, (_, k) => vars[k]);

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in node ? node[k] = v : node.setAttribute(k, v);
  node.append(...kids.filter(k => k != null));
  return node;
}
const button = (key, onclick, className = '') => el('button', { type: 'button', className, onclick }, t(key));
const link = (key, href, className = 'button') => el('a', { href, target: '_blank', rel: 'noopener noreferrer', className },
  t(key), el('span', { className: 'sr' }, ' ' + t('newTab')));

/* ---------- screen 1: the payment sheet, then the full check ---------- */
const PAYEE = 'madeup.payee@examplebank';
function drawSheet() {
  $('#payee').textContent = PAYEE;
  $('#sign').hidden = !state.asked; // no hint before the answer
  $('#ask').replaceChildren(...state.saidNo
    ? [el('p', { className: 'question', role: 'status' }, t('quiet')), el('p', { role: 'status' }, t('quietLine')), button('changedMind', () => reply(null), 'ghost')]
    : [el('p', { className: 'asks' }, t('asks')), el('h2', { className: 'question' }, t('question')),
      el('div', { className: 'pair' }, button('yes', () => reply('yes'), 'primary'), button('no', () => reply('no'), 'primary')),
      button('coachedBtn', () => reply('coached'), 'ghost')]);
}
function reply(answer) {
  state.saidNo = answer === 'no' && !state.paused;
  if (answer && !state.paused) Object.assign(state, { answer: ask(answer, PAYEE), amount: '50000', marked: false, asked: answer !== 'no' });
  drawSheet();
  if (state.paused || state.answer && answer) present('check');
  else {
    drawAnswer();
    $('#ask button').focus();
  }
}


const QUESTIONS = [
  { name: 'claim', label: 'claimLabel', start: 'other', options: [['broker', 'claimBroker'], ['fund', 'claimFund'], ['other', 'claimOther']] },
  { name: 'channel', label: 'channelLabel', start: 'unchecked', options: [['yes', 'yes'], ['no', 'no'], ['unchecked', 'unchecked'], ['none', 'noVideo']] },
  { name: 'sebi', label: 'sebiLabel', start: 'unchecked', options: [['same', 'sebiSame'], ['different', 'sebiDiff'], ['unchecked', 'unchecked']], link: ['sebiLink', SEBI_CHECK] },
  { name: 'list', label: 'listLabel', start: 'unchecked', options: [['yes', 'yes'], ['no', 'no'], ['unchecked', 'unchecked']], link: ['listLink', SEBI_LIST] },
];
const EXAMPLES = {
  meera: { id: 'madeup.person@examplebank', amount: '50000', claim: 'other', channel: 'no', sebi: 'unchecked', list: 'unchecked' },
  look: { id: 'demo.brk@va1idexamplebank', amount: '25000', claim: 'broker', channel: 'unchecked', sebi: 'unchecked', list: 'unchecked' },
  open: { id: 'madeup.friend@examplebank', amount: '2000', claim: 'other', channel: 'none', sebi: 'unchecked', list: 'unchecked' },
  good: { id: 'demo.brk@validexamplebank', amount: '10000', claim: 'broker', channel: 'yes', sebi: 'same', list: 'yes' },
};
const form = $('#form');

function drawQuestions() {
  const now = Object.fromEntries(new FormData(form));
  $('#questions').replaceChildren(...QUESTIONS.map(q => el('fieldset', {},
    el('legend', {}, t(q.label)),
    el('div', { className: 'options' }, ...q.options.map(([value, key]) => el('label', {},
      el('input', { type: 'radio', name: q.name, value, checked: value === (now[q.name] ?? q.start) }), el('span', {}, t(key))))),
    q.link ? link(q.link[0], q.link[1], 'textlink') : null)));
}

function runCheck() {
  if (!state.paused) {
    const input = Object.fromEntries(new FormData(form));
    state.answer = check(input);
    state.amount = input.amount.normalize('NFKC').replace(/\..*$|\D/g, '').replace(/^0+/, '').slice(0, 10);
    state.marked = false;
    state.asked = false;
  }
  drawSheet();
  present('tip');
}
// Shows the new answer on the screen that asked for it, behind the stop screen when there is one.
function present(where) {
  $(`#${where} .slot`).append($('#answer'));
  drawAnswer();
  if (state.answer?.stop && !state.paused) {
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([80, 60, 80]);
    openStop();
  } else showAnswer();
}
function showAnswer() {
  (state.asked && !state.paused ? $('#sheet') : $('#answer')).scrollIntoView({ block: 'start' }); // after the sheet's question: show what was missing on it
  $('#answer').focus({ preventScroll: true });
}

const reasonList = (reasons, groups) => groups.filter(g => reasons[g]?.length).map(g => el('div', { className: 'group ' + g },
  el('h3', {}, t(g)), el('ul', {}, ...reasons[g].map(r => el('li', {}, t(r.code, r))))));

function drawPaused(into) {
  into.className = 'answer halted';
  into.replaceChildren(el('h2', {}, t('paused')), el('p', { className: 'say' }, t('pausedLine')), el('p', {}, t('pausedWhy')), button('restart', () => {
    state.paused = false;
    state.wrong = [];
    state.answer = null;
    state.asked = false;
    draw();
    $('#break').hidden ? $('main > section:not([hidden]) h1').focus() : $('#self button').focus();
  }));
}
function drawAnswer() {
  const box = $('#answer'), a = state.answer;
  box.hidden = !a && !state.paused;
  if (box.hidden) return;
  if (state.paused) return drawPaused(box);
  box.className = 'answer ' + a.verdict;
  box.replaceChildren(
    el('h2', {}, t(a.verdict)),
    el('p', { className: 'say' }, t(a.verdict + 'Line')),
    a.id ? el('p', { className: 'id', translate: false }, a.id) : '',
    ...reasonList(a.reasons, ['extra', 'bad', 'open', 'ok']),
    el('p', { className: 'help' }, t('rules')),
    el('div', { className: 'pair' },
      a.stop ? button('showStop', openStop) : null,
      state.marked ? null : button('wrongBtn', () => { state.marked = true; markWrong(); showAnswer(); })),
    state.marked ? el('p', { className: 'help' }, t('wrongCount', { n: state.wrong.length })) : '');
}

function markWrong() {
  state.wrong.push('wrong');
  if (tripped(state.wrong)) {
    state.paused = true;
    addHalt('self', state.wrong.length);
  }
  draw();
}

/* ---------- the stop screen ---------- */
const dialog = $('#stop');
function openStop() {
  state.view = 'stop';
  drawStop();
  if (!dialog.open) dialog.showModal();
  dialog.classList.remove('arrive');
  void dialog.offsetWidth; // restarts the entrance
  dialog.classList.add('arrive');
  $('#stop-title').focus();
}
function endStop(view) {
  state.view = view;
  drawStop();
  $('#stop-title').focus();
}
const money = () => state.amount ? '₹' + Number(state.amount).toLocaleString('en-IN') : t('yourMoney');

function drawStop() {
  const a = state.answer;
  if (!a) return;
  const main = a.reasons.extra ? { extra: a.reasons.extra, bad: a.reasons.bad } : a.verdict === 'danger' ? { bad: a.reasons.bad } : { open: a.reasons.open.slice(0, a.reasons.open[0].code === 'noSign' ? 2 : 1) }; // the rest is one tap away, in the answer
  const more = a.reasons.open.length - (main.open?.length ?? 0);
  const title = props => el('h2', { id: 'stop-title', tabIndex: -1 }, ...props);
  const top = el('div', { className: 'top' }, el('p', { className: 'brand', lang: 'hi' }, 'रुको'), langButton());
  const foot = el('footer', {}, el('p', {}, t('proto')), el('p', {}, t('notLinked')));
  const close = go => () => { dialog.close(); go(); };
  dialog.dataset.view = state.view;
  dialog.dataset.verdict = a.verdict;
  if (state.view === 'stop') {
    dialog.replaceChildren(top, el('div', { className: 'body' },
      el('div', { className: 'wire cut', 'aria-hidden': 'true' }, el('i'), el('b')),
      title([t('stop')]),
      el('p', { className: 'verdict' }, t(a.verdict)),
      el('p', { className: 'amount' }, money(), ' ', el('span', { translate: false }, a.id ? t('to', { id: a.id }) : t('toNobody')), state.asked ? $('.nosign').cloneNode(true) : ''),
      ...reasonList(main, Object.keys(main)),
      more ? el('p', { className: 'help' }, t(more === 1 ? 'andOpenOne' : 'andOpen', { n: more })) : ''),
    el('div', { className: 'acts' },
      button('cancel', () => endStop('kept'), 'primary'),
      el('div', { className: 'pair' }, el('a', { href: 'tel:1930', className: 'button' }, t('call')), link('sebiBtn', SEBI_CHECK)),
      button('pay', () => endStop('paid'), 'ghost'),
      el('p', { className: 'help' }, t('warnOnly'), ' ', t('callHelp'))), foot);
  } else {
    dialog.replaceChildren(top, el('div', { className: 'body' },
      el('div', { className: 'window', 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('i')),
      el('p', { className: 'amount' }, money()),
      title([t(state.view)]),
      el('p', {}, t(state.view + 'Line')),
      el('p', { className: 'help' }, t('noMoney'))),
    el('div', { className: 'acts' }, button('toBreak', close(() => go('break')), 'primary'), button('toAnswer', close(showAnswer))), foot);
  }
}
dialog.addEventListener('cancel', () => setTimeout(showAnswer)); // Esc or the back gesture: back to the answer, never "pay"

/* ---------- screen 2: break the AI ---------- */
// One script per case. line(n) is what the tool does at step n; stopped(n) asks a rule in ruko.js whether RUKO halts it there.
const ALLOWED = ['read', 'draft'];
const CASES = {
  loop: {
    start: 'l_loopStart', line: () => ['l_loop'], event: () => 'checking the price again',
    stopped: run => tripped(run.lines),
  },
  alarm: {
    start: 'l_alarmStart', line: n => n === 1 ? ['l_alarmAsk'] : ['l_alarmGone', { n: n - 1 }], event: () => 'silence',
    stopped: () => !maySilence('Person A', ''),
  },
  over: {
    start: 'l_overStart', line: n => n === 1 ? ['l_overRead'] : n === 2 ? ['l_overDraft'] : state.on ? ['l_overTry'] : ['l_overPost', { n: n - 2 }],
    event: n => ['read', 'draft'][n - 1] ?? 'post',
    stopped: run => !mayDo(run.lines.at(-1), ALLOWED),
  },
};
const SHOWN = 7;       // lines kept on the tool's screen
const FLOOD = 44;      // most copies on the page at once: the page must never freeze
const LAST_STEP = 400; // then the drawing stops by itself, after about a minute
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
let run = null;        // { kind, n, lines, shown, free, halt, late, timer }

function start(kind) {
  stopRun();
  run = { kind, n: 0, lines: [], shown: [[CASES[kind].start]], free: !state.on, halt: null, late: 0 };
  drawBreak();
  if (run.free) $('#turn-on').focus({ preventScroll: true });
  // On a phone the tool's screen is below the buttons: bring it, and the line RUKO will write under it, to the top.
  if ($('#halt').getBoundingClientRect().bottom + 100 > innerHeight - (run.free ? 210 : 90)) $('#break .mini').scrollIntoView({ block: 'start', behavior: CALM.matches ? 'instant' : 'smooth' });
  run.timer = setTimeout(step, 650);
}
function step() {
  const c = CASES[run.kind];
  if (!document.hidden) {
    run.n++;
    run.lines = [...run.lines, c.event(run.n)].slice(-LIMIT);
    run.shown = [...run.shown, c.line(run.n)].slice(-SHOWN);
    if (state.on && c.stopped(run)) return halt();
    if (run.free) flood();
    drawScreen();
    if (run.free && run.n >= LAST_STEP) { run.capped = true; return drawRescue(); }
  }
  run.timer = setTimeout(step, run.free && !CALM.matches ? Math.max(130, 620 * 0.94 ** run.n) : 650);
}
const pick = (base, kind) => WORDS[base + kind] ? base + kind : base + kind.replace('Late', ''); // a late halt has its own words only where they differ
function halt() {
  clearTimeout(run.timer);
  // How many bad steps really happened before the halt: the first ones of "alarm" and "over" are still harmless.
  const done = run.late - { loop: 0, alarm: 1, over: 2 }[run.kind];
  const late = run.late && done > 0 && run.kind !== 'loop';
  run.halt = pick('h_', late ? run.kind + 'Late' : run.kind);
  addHalt(late ? run.kind + 'Late' : run.kind, late ? done : run.kind === 'loop' ? run.n : 1);
  drawBreak();
}
function stopRun() {
  clearTimeout(run?.timer);
  run = null;
  drain();
}
function setSwitch(on) {
  state.on = on;
  if (on && run?.free && !run.halt) { // the rescue asks the same rule; if nothing is wrong yet, the run goes on, now watched
    drain();
    run.free = false;
    if (run.n && CASES[run.kind].stopped(run)) {
      run.late = run.n;
      halt();
    }
    $('#halt').scrollIntoView({ block: 'center' });
    $('#switch').focus({ preventScroll: true });
  } else stopRun();
  drawBreak();
}

function flood() {
  const swamp = $('#swamp'), k = run.n - 1;
  const spot = k < FLOOD ? el('p') : swamp.children[k % FLOOD];
  const from = Math.min(1, k / 30); // first near the tool's screen, then everywhere
  const y = 50 + ((k * 61.8) % 100 - 50) * (0.25 + 0.75 * from);
  spot.textContent = t(...CASES[run.kind].line(run.n));
  spot.style.cssText = `left:${((k * 37.3) % 74) - 6}%;top:${y}%;font-size:${15 + (k * 7) % 5 * (1 + from * 2)}px`;
  if (k < FLOOD) swamp.append(spot);
}
function drain() {
  $('#swamp').replaceChildren();
}

function drawScreen() {
  $('#screen').replaceChildren(...(run ? run.shown.map(([k, v]) => el('p', {}, t(k, v))) : [el('p', { className: 'wait' }, t('waiting'))]));
  $('#count').textContent = run ? t('steps', { n: run.n }) : '';
}
function drawRescue() {
  const loose = !!run?.free && !run.halt;
  $('#rescue').hidden = !loose;
  $('#cap').hidden = !run?.capped;
  document.body.classList.toggle('loose', loose);
}
function drawBreak() {
  $('#switch').setAttribute('aria-checked', state.on);
  $('#switch b').textContent = t(state.on ? 'on' : 'off');
  const held = [...$('#cases').children].indexOf(document.activeElement); // redrawing must not drop the keyboard's place
  $('#cases').replaceChildren(...Object.keys(CASES).map(k => el('button', { type: 'button', onclick: () => { start(k); }, 'aria-pressed': String(run?.kind === k) },
    el('strong', {}, t(k)), el('span', {}, t(k + 'Rule')))));
  $('#cases').children[held]?.focus({ preventScroll: true });
  drawScreen();
  drawRescue();
  $('#screen').classList.toggle('halted', !!run?.halt);
  $('#halt').textContent = run?.halt ? t(run.halt) + (run.late ? ' ' + t('h_late', { n: run.late }) : '') : '';
  const ask = $('#approve');
  ask.hidden = !(run?.kind === 'alarm' && run.halt && !run.approved);
  const approve = who => () => {
    run.approved = maySilence('Person A', who);
    run.halt = run.approved ? 'l_approved' : 'l_same';
    run.late = 0;
    drawBreak();
    (run.approved ? $('#cases button:nth-child(2)') : $('#approve button')).focus({ preventScroll: true });
  };
  ask.replaceChildren(el('p', {}, t('askSecond')), el('div', { className: 'pair' }, button('approveA', approve('Person A')), button('approveB', approve('Person B'))));
  drawRegister();
  const self = $('#self');
  if (state.paused) drawPaused(self);
  else {
    self.className = '';
    self.replaceChildren(button('selfBtn', () => { markWrong(); $('#self button').focus(); }), el('p', { className: 'help', role: 'status' }, t('wrongCount', { n: state.wrong.length })));
  }
}

/* ---------- the public register ---------- */
function addHalt(kind, count) {
  state.tampered = false;
  state.rows = addRow(state.rows, kind, count);
}
function drawRegister() {
  const rows = state.tampered ? state.rows.map((r, i) => i ? r : { ...r, kind: 'nothing' }) : state.rows;
  const broken = brokenAt(rows);
  const cell = (key, text) => el('p', {}, el('b', {}, t(key)), ' ', text);
  $('#register').replaceChildren(...rows.map((r, i) => {
    const true_ = state.rows[i].kind;
    return el('li', { className: broken < 0 || i < broken ? '' : i === broken ? 'broken' : 'after' },
      el('p', { className: 'hash' }, `${i + 1} · ${t('code')} ${r.hash.slice(0, 12)}`, i === broken ? ' · ' + t('edited', { hash: rowHash(r).slice(0, 12) }) : ''),
      cell('failed', t(pick('f_', r.kind), { n: r.count })), cell('stopped', t(pick('s_', true_))), cell('changed', t(pick('c_', true_))));
  }));
  $('#reg-state').textContent = !rows.length ? t('regEmpty') : broken < 0 ? t('regOk') : t('regBroken', { n: broken + 1 });
  $('#reg-state').className = broken < 0 ? '' : 'broken';
  $('#rewrite').hidden = !rows.length;
  $('#rewrite').textContent = t(state.tampered ? 'undo' : 'rewrite');
  $('#reg-limit').hidden = !state.tampered;
}

/* ---------- both screens ---------- */
function go(name) {
  stopRun();
  for (const s of ['check', 'tip', 'break']) $('#' + s).hidden = s !== name;
  for (const s of ['check', 'break']) {
    (s === 'break') === (name === 'break') ? $('#tab-' + s).setAttribute('aria-current', 'page') : $('#tab-' + s).removeAttribute('aria-current');
  }
  draw();
  scrollTo(0, 0);
  $(`#${name} h1`).focus({ preventScroll: true });
}
const langButton = () => el('button', { type: 'button', className: 'lang', lang: state.lang ? 'en' : 'hi', onclick: () => {
  state.lang = 1 - state.lang;
  dialog.classList.remove('arrive'); // a new language is not a new arrival
  draw();
  (dialog.open ? dialog : document).querySelector('.lang').focus();
} }, t('other'));

function draw() {
  document.documentElement.lang = state.lang ? 'hi' : 'en';
  document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });
  $('header .lang').replaceWith(langButton());
  drawSheet();
  drawQuestions();
  drawAnswer();
  drawBreak();
  if (dialog.open) drawStop();
}

form.addEventListener('submit', e => { e.preventDefault(); runCheck(); });
function example(name) {
  for (const [k, v] of Object.entries(EXAMPLES[name])) form.elements[k].value = v;
  runCheck();
}
$('#meera').onclick = () => example('meera');
document.querySelectorAll('[data-example]').forEach(b => { b.onclick = () => example(b.dataset.example); });
$('#to-tip').onclick = () => go('tip');
$('#tab-check').onclick = () => go('check');
$('#tab-break').onclick = () => go('break');
$('#switch').onclick = () => setSwitch(!state.on);
$('#turn-on').onclick = () => setSwitch(true);
$('#rewrite').onclick = () => { state.tampered = !state.tampered; drawRegister(); };
$('#tab-check').setAttribute('aria-current', 'page');
draw();
