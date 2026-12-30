// Twelve slides, twelve presses: each slide plays its beats by itself and stops on a finished picture.
// Keys: right/space/click next slide, left previous (finished), down next beat (rehearsal), P pause,
//       M sound, - + volume, F fullscreen, S notes, Home the opening screen, End the last slide.
// URL:  #slide or #slide.beat   ?static=1 finished pictures   ?t=1.2 one exact moment of a beat
//       ?nogl=1 plain fallback  ?perf=1 frame times           ?print=1 one page per slide, for a PDF
'use strict';
(() => {
  const DECK = window.DECK;
  const query = new URLSearchParams(location.search);
  const STATIC = query.has('static');
  const SCRUB = query.has('t') ? Number(query.get('t')) : null;
  const STILL = STATIC || SCRUB != null;
  const PERF = query.has('perf');
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORLD0 = 60; // world clock for stills, so screenshots repeat exactly
  const FALLING = new Set(['h1', 'h', 'line', 'idea']); // these resolve out of falling code, and later fall
  const GLYPHS = [...'०१२३४५६७८९0123456789ABCDEF₹'];
  const FACES = ['400 32px Gloock', '500 32px "Public Sans"', '400 32px "IBM Plex Mono"', '400 32px "Tiro Devanagari Hindi"'];
  const LAST = DECK.length - 1, RUKO = DECK.findIndex(slide => slide.id === 'ruko');
  const lastBeat = s => DECK[s].beats.length - 1;
  const RISK = DECK.findIndex(slide => slide.id === 'risk');
  // from the rewind on slide 4 to the moment on slide 10 when the power comes back, the world stands still
  const stopped = () => slide === RISK ? !STILL && t < (window.WORLD_WAKE ?? 0.75) : slide < RISK && (slide > RUKO || slide === RUKO && beat > 0);
  // the slow pulse of the windows, in seconds: tighter towards the freeze, none while stopped, unhurried at the end
  const pulse = () => slide < 0 || stopped() ? 0 : slide === LAST ? 1.6 : slide > RUKO ? 1 : [1.2, 1.1, 1, 0.86][slide];

  const $ = id => document.getElementById(id);
  const canvas = $('world'), words = $('words'), notesPane = $('notes');
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x*x*(3 - 2*x); };
  const rnd = (a, b) => { const x = Math.sin(a*127.1 + b*311.7)*43758.5453; return x - Math.floor(x); }; // repeatable, unlike Math.random
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const graphemes = new Intl.Segmenter();

  let W = null, sound = null;
  let slide = -1, beat = 0, t = 0, paused = false, end = 0, clock = 0, ghosts = [];
  let lines = [], cues = [], heard = 0, rate = 1, step = null;
  let moneyAt = -99; // the second of this beat at which the payment line starts to retype

  /* ---------- the words, built from slides.js ---------- */

  // what stands at beat b of slide s: its own lines, those it keeps from earlier beats, and the slide's footnote
  function standing(s, b) {
    const beats = DECK[s].beats;
    let i = b;
    while (i > 0 && beats[i].keep) i--;
    const list = beats.slice(i, b + 1).flatMap((one, k) => one.lines.map(spec => ({ spec, zone: spec[2]?.zone ?? one.zone, fresh: i + k === b })));
    return list.concat((DECK[s].foot || []).map(spec => ({ spec, zone: beats[b].zone, fresh: b === 0 })));
  }

  // lay them into a frame (the screen, or a printed page)
  function build(list, frame) {
    const zones = {};
    const zone = name => zones[name] ||= frame.appendChild(el('div', `zone z-${name}`));
    return list.map(({ spec, zone: where, fresh }, i) => {
      const [kind, text, opt = {}] = spec;
      let node;
      if (kind === 'refs') {
        node = el('ul', 'refs');
        node.append(...text.split('\n').map(one => el('li', '', one)));
      } else {
        node = el(kind === 'h1' ? 'h1' : kind === 'h' || kind === 'big' ? 'h2' : 'p', kind + (opt.small ? ' small' : ''), text);
        if (kind === 'mail') node.replaceChildren(el('span'), el('span', 'rest', text));
        if (kind === 'tag') { // its first line is the big one (not ::first-line, which sizes the whole box large)
          const [head, ...rest] = text.split('\n');
          node.replaceChildren(el('b', '', head), rest.length ? '\n' + rest.join('\n') : '');
        }
      }
      if (opt.gl) node.classList.add('gl-only');
      if (opt.pin || opt.xy) { node.classList.add('pin'); node.dataset.align = opt.align || 'centre'; frame.append(node); }
      else zone(where).append(node);
      return { node, kind, text, opt, spec, fresh, seed: i + 1, v: 0, glyphs: null };
    });
  }

  // when each new line arrives and leaves, in seconds of the beat; kept lines are already there
  function schedule(settled, seconds) {
    const at = (when, otherwise) => {
      if (typeof when === 'number') return when;
      const cue = cues.find(c => c.name === when);
      return cue ? cue.at/rate : otherwise;
    };
    const shared = {};
    for (const line of lines) {
      const { opt, kind, fresh, text } = line;
      const base = at(opt.on, 0.4);
      line.start = !fresh ? -99 : REDUCED ? 0 : kind === 'q' || kind === 'src' ? base + 0.4 : base + 0.2*(shared[base] = (shared[base] ?? -1) + 1);
      line.off = opt.off === undefined ? Infinity : REDUCED ? -1 : at(opt.off, settled);
      line.dur = REDUCED ? 1.2 : kind === 'mail' ? text.length/20 : opt.count ? at(opt.count, 3) - line.start
        : FALLING.has(kind) ? 1.15 : kind === 'deva' ? 1.6 : kind === 'mono' ? 0.3 : 0.7;
    }
    end = Math.max(REDUCED ? 1.2 : seconds ?? settled/rate, ...lines.map(l => l.start + l.dur));
  }

  /* ---------- how the words arrive and leave ---------- */

  // a copy of each letter, measured from the real line so that nothing moves when the line takes over
  function spread(node) {
    const text = node.firstChild, range = document.createRange(), base = node.getBoundingClientRect();
    const layer = el('span', 'fx'), glyphs = [];
    layer.setAttribute('aria-hidden', 'true');
    for (const { segment, index } of graphemes.segment(text.data)) {
      if (!segment.trim()) continue;
      range.setStart(text, index);
      range.setEnd(text, index + segment.length);
      const r = range.getBoundingClientRect(), i = el('i', '', segment);
      i.style.cssText = `left:${r.left - base.left}px;top:${r.top - base.top}px;min-width:${r.width}px;line-height:${r.height}px`;
      layer.append(i);
      glyphs.push({ i, ch: segment });
    }
    return { layer, glyphs };
  }
  const glyphAt = (n, age) => GLYPHS[rnd(n, Math.floor(age*14))*GLYPHS.length | 0];

  // code falls, slows and settles into the letters: per line, all legible within 1.2 s
  function fallIn(line, age) {
    const u = Math.min(innerWidth/100, innerHeight*0.017778);
    if (!line.glyphs) {
      const { layer, glyphs } = spread(line.node);
      line.node.append(layer);
      line.node.classList.add('resolving');
      line.glyphs = glyphs;
    }
    line.glyphs.forEach(({ i, ch }, n) => {
      const p = clamp((age - rnd(n, line.seed)*0.45)/0.65), there = p > 0.72;
      i.style.opacity = Math.min(1, p*3);
      // small as the rain while it falls, growing into the letter as it slows
      const size = there ? 1 : 0.42 + 0.58*smooth((p - 0.45)/0.27);
      i.style.transform = `translateY(${(-((1 - p)**2)*(3 + 5*rnd(line.seed, n))*u).toFixed(1)}px) scale(${size.toFixed(3)})`;
      const show = there ? ch : glyphAt(n, age);
      if (i.textContent !== show) i.textContent = show;
      i.className = !there ? 'code' : p < 0.95 ? 'lead' : '';
    });
  }
  function settle(line) {
    if (!line.glyphs) return;
    line.node.querySelector('.fx').remove();
    line.node.classList.remove('resolving');
    line.glyphs = null;
  }

  // on the way out the headlines lose their grip: a copy of the letters stays behind and drops
  function loosen(staying) {
    let n = 0;
    for (const line of lines) {
      if (!FALLING.has(line.kind) || line.v < 0.9 || staying.has(line.spec)) continue;
      settle(line);
      const base = line.node.getBoundingClientRect(), style = getComputedStyle(line.node);
      const { layer, glyphs } = spread(line.node);
      layer.classList.add('ghost');
      Object.assign(layer.style, { left: base.left + 'px', top: base.top + 'px', font: style.font, letterSpacing: style.letterSpacing });
      document.body.append(layer);
      ghosts.push({ layer, glyphs, born: clock + 0.09*n++, seed: line.seed });
    }
  }
  function drop() {
    ghosts = ghosts.filter(g => {
      const age = clock - g.born;
      g.glyphs.forEach(({ i }, n) => {
        const a = Math.max(0, age - rnd(n, g.seed)*0.3);
        i.style.transform = `translateY(${(a*a*(7 + 6*rnd(g.seed, n))).toFixed(3)}em) scale(${(1 - 0.55*smooth(a/0.3)).toFixed(3)})`;
        i.style.opacity = clamp(1 - a/0.7);
        if (a > 0.1) { i.textContent = glyphAt(n, a); i.className = 'code'; }
      });
      if (age < 1.05) return true;
      g.layer.remove();
      return false;
    });
  }

  // draw one line as it stands `now` seconds into the beat; line.v is how much of it is there
  function paint(line, now) {
    const { node, kind, opt, text } = line, age = now - line.start;
    const gone = smooth((now - line.off)/0.35);
    if (kind === 'mail') {
      const n = Math.round(text.length*(REDUCED ? 1 : clamp(age/line.dur)));
      node.firstChild.textContent = text.slice(0, n);
      node.lastChild.textContent = text.slice(n);
    }
    if (opt.count) { // a number that climbs to its final figure, never past it
      const figure = text.match(/\d[\d,]*/)[0], p = REDUCED ? 1 : 1 - (1 - clamp(age/line.dur))**3;
      node.textContent = p >= 1 ? text : text.replace(figure, Math.round(figure.replace(/,/g, '')*p).toLocaleString('en-IN'));
    }
    let v = 0;
    if (age >= 0 && !REDUCED && FALLING.has(kind) && age < line.dur) { fallIn(line, age); v = clamp(age/0.7); }
    else {
      settle(line);
      if (age >= 0) v = REDUCED ? smooth(age/1.2) : FALLING.has(kind) || kind === 'mail' || opt.count ? 1 : smooth(age/line.dur);
    }
    line.v = v*(1 - gone)*(line.lost ? 0 : 1);
    node.style.opacity = line.glyphs ? 1 - gone : line.v;
  }

  // where a line's words actually are, and the smallest box round several of them
  function textRect(line) {
    const range = document.createRange();
    range.selectNodeContents(line.glyphs ? line.node.firstChild : line.node);
    return range.getBoundingClientRect();
  }
  const join = (a, b) => !a ? b : { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) };

  // labels stand at points of the world; where it has none to give, at the place in slides.js, so no word is lost
  function place(line, frame) {
    const { node, opt } = line, origin = frame.getBoundingClientRect(), { width, height } = origin;
    const u = Math.min(width/100, height*0.017778);
    let x = opt.xy[0]*width, y = opt.xy[1]*height;
    const point = opt.pin && W?.project(opt.pin);
    line.lost = !!(opt.follow && point && !point.visible); // a label that leaves with its gate or hole
    node.classList.toggle('lost', line.lost);
    if (point && (point.visible || point.x || point.y)) ({ x, y } = point);
    if (opt.col) x = W?.project(opt.col)?.x || lines.find(o => o.opt.col === opt.col).opt.xy[0]*width;
    const mates = opt.row ? lines.filter(o => o.opt.row === opt.row) : null;
    if (mates) y = W?.project(opt.row)?.y || mates[0].opt.xy[1]*height;
    const [dx, dy] = opt.at ?? [0, 0]; // beside or below the point, so the picture at the point shows
    x += dx*u;
    y += dy*u;
    const w = node.offsetWidth, h = node.offsetHeight;
    const inside = (value, most, gap = 12) => Math.max(gap, Math.min(most - gap, value));
    const left = inside(opt.align === 'left' ? x : opt.align === 'right' ? x - w : x - w/2, width - w, width*0.02);
    const foot = line.kind === 'tag' ? height*(mates ? 0.918 : 0.938) : height; // labels keep off the footer
    // a row hangs from one line, high enough for its tallest
    let top = mates ? Math.min(y - 2*u, foot - Math.max(...mates.map(o => o.node.offsetHeight))) : inside(y - h/2, foot - h);
    // a label never lies across a block of running text: it steps below it, or above if it came from there
    const blocks = new Map();
    for (const other of lines) {
      if (other.opt.xy || other.kind === 'sr') continue;
      const key = other.node.parentNode;
      blocks.set(key, join(blocks.get(key), textRect(other)));
    }
    for (const text of blocks.values()) {
      if (left >= text.right - origin.left || left + w <= text.left - origin.left || top >= text.bottom - origin.top || top + h <= text.top - origin.top) continue;
      const above = text.top - origin.top - h - 2*u, below = text.bottom - origin.top + 2*u;
      top = inside(y < (text.top + text.bottom)/2 - origin.top && above >= 12 ? above : below, height - h);
    }
    node.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  }

  // where words stand, for the world to sink to black there: each zone's lines as one block, each label on its own
  function darks(frame) {
    const origin = frame.getBoundingClientRect(), blocks = new Map(), pins = [];
    // The world rounds its black off softly, which thins it at the corners of the words. Extra width mends that
    // without the black reaching further up or down into the picture.
    const u = Math.min(origin.width/100, origin.height*0.017778);
    const box = (r, a, wide = 3*u, high = 0.4*u) => ({ x: r.left - origin.left - wide, y: r.top - origin.top - high, w: r.right - r.left + 2*wide, h: r.bottom - r.top + 2*high, a });
    for (const line of lines) {
      // no dark for a line that sits in the picture's own black, nor for the small line above a bottom block,
      // where the black would climb into the picture
      if (line.v < 0.02 || line.kind === 'sr' || line.opt.bare || (line.kind === 'kicker' && line.node.closest('.z-low'))) continue;
      const r = textRect(line);
      if (!r.width) continue;
      // रुको needs no help, the cut in the wire is dark already; a machine line sits over the picture it names, so it dims it less
      if (line.opt.xy) pins.push(line.kind === 'deva' || line.kind === 'latin' ? box(r, line.v, 0, 0) : box(r, line.kind === 'mono' ? 0.6*line.v : line.v, 2*u));
      else {
        const key = line.node.parentNode, was = blocks.get(key);
        blocks.set(key, { r: join(was?.r, r), v: Math.max(was?.v ?? 0, line.v) });
      }
    }
    return [...[...blocks.values()].map(b => box(b.r, b.v)), ...pins].slice(0, 8);
  }

  // the payment line: the old words until moneyAt, then what changed is typed; the rest holds its place unseen
  function payment(node, one, at, from) {
    let text = !one ? '' : at < from ? one.was : one.money;
    let n = text.length;
    const back = one?.rewind && from > -99 && !REDUCED ? at - from - 1.7 : null;
    if (back != null && back < 0) { // the rewind: the old words stand, then run backwards
      text = one.rewind;
      n = text.length - Math.max(0, Math.min(4, Math.floor((back + 1.1)*5)));
    } else if (back != null) n = Math.min(n, text.indexOf('rewind') + Math.floor(back*28));
    else if (at >= from && from > -99 && !REDUCED) {
      let same = 0;
      while (same < n && text[same] === one.was[same]) same++;
      n = Math.min(n, same + Math.floor((at - from)*28));
    }
    if (node.childElementCount !== 2) node.replaceChildren(el('span'), el('span', 'rest'));
    if (node.firstChild.textContent !== text.slice(0, n)) node.firstChild.textContent = text.slice(0, n);
    if (node.lastChild.textContent !== text.slice(n)) node.lastChild.textContent = text.slice(n);
  }

  // Slide 2: the deck itself catches the loop. The headline repeats down the slide, faster and faster, holds, and
  // snaps clean. It is laid round the words already there, so the qualifiers are never covered.
  const HIJACK = { build: 1.3, end: 2.1 };
  function hijack(at) {
    const one = DECK[slide]?.beats[beat];
    let node = words.querySelector('.hijack');
    const from = one?.hijack && !STATIC && !REDUCED && cues.find(c => c.name === 'takeover');
    const age = from ? at - from.at/rate : -1;
    const on = age >= 0 && age < HIJACK.end;
    const part = $('part'), count = $('counter');
    for (const [i, c] of [part, count].entries()) { // the footer stutters with it
      const k = on ? Math.floor(age*14) : 0;
      c.style.transform = on ? `translate(${((rnd(k, i) - 0.5)*14).toFixed(1)}px, ${((rnd(i, k) - 0.5)*6).toFixed(1)}px)` : '';
      c.style.textShadow = on ? Array.from({ length: Math.min(6, 1 + Math.floor(age*5)) }, (_, j) => `0 -${(j + 1)*1.15}em 0 currentColor`).join() : '';
    }
    if (!on) return void node?.remove();
    const head = lines.find(line => line.kind === 'h');
    if (!head) return;
    if (!node) {
      node = words.appendChild(el('div', 'hijack'));
      node.setAttribute('aria-hidden', 'true');
      // the box of the words that stand: a row that would cross it breaks into a copy on each side, ending and
      // starting on a whole sentence, so nothing is cut and nothing is covered
      const u = Math.min(innerWidth/100, innerHeight*0.017778);
      const r = lines.filter(line => !line.opt.xy && line.kind !== 'sr').map(textRect).reduce(join, null);
      // rows start under the headline, run to the foot, then carry on from the top
      const size = parseFloat(getComputedStyle(head.node).fontSize), high = size*1.07;
      const first = textRect(head).top, rows = [];
      for (let y = first + high; y < innerHeight*0.93 - high; y += high) rows.push(y);
      for (let y = first - high; y > -high/2; y -= high) rows.push(y);
      rows.unshift(first);
      node.style.fontSize = size + 'px';
      const text = Array(5).fill(head.text).join(' ');
      const row = (y, css) => {
        const p = el('p', '', text);
        p.style.cssText = `top:${y.toFixed(0)}px;${css}`;
        return p;
      };
      node.append(...rows.flatMap((y, i) => y + high > r.top && y < r.bottom
        ? [row(y, `right:${(innerWidth - r.left + 2*u).toFixed(0)}px`), row(y, `left:${(r.right + 2*u).toFixed(0)}px`)]
        : [row(y, `left:${(-rnd(i, 5)*9).toFixed(2)}em`)]));
    }
    const shown = Math.ceil(node.children.length*clamp(age/HIJACK.build)**2.2);
    [...node.children].forEach((row, i) => { row.style.visibility = i < shown ? '' : 'hidden'; });
  }

  /* ---------- moving between slides and beats ---------- */

  function chrome() {
    const s = DECK[slide];
    $('counter').textContent = s ? `${slide + 1} / ${DECK.length}` : '';
    $('part').textContent = !s || s.id === 'ruko' && beat === 0 ? '' : s.part || ''; // at the stop: only the word
    payment($('money'), s?.beats[beat], SCRUB ?? t, moneyAt);
    $('announce').textContent = s ? `Slide ${slide + 1} of ${DECK.length}. ${[...lines.map(line => line.text), s.beats[beat].money].filter(Boolean).join('. ')}` : `${window.HOLD_NOTE} ${window.HOLD}`;
    const hash = s ? `#${slide + 1}${beat ? `.${beat + 1}` : ''}` : location.pathname + location.search;
    try { history.replaceState(null, '', hash); } catch { /* some file viewers refuse */ }
    writeNotes();
  }

  // put beat b of slide s on screen: play it, or (still) show it finished
  function show(s, b, { still = false } = {}) {
    const one = DECK[s].beats[b], forward = s > slide || (s === slide && b > beat);
    const list = standing(s, b);
    if (forward && !REDUCED && !STILL) loosen(new Set(list.map(l => l.spec))); // words that leave, fall
    words.replaceChildren();
    const restart = s !== slide || one.world !== step || still;
    slide = s;
    beat = b;
    step = one.world;
    lines = build(list, words);
    const settled = W ? W.settled(step) : 4, seconds = DECK[s].seconds[b];
    rate = one.speed ?? Math.max(1, seconds ? settled/seconds : 1);
    if (restart) W?.goto(step, { instant: still || one.still || STATIC });
    cues = (W ? W.cues(step) : []).slice().sort((x, y) => x.at - y.at);
    schedule(settled, seconds);
    const cue = cues.find(c => c.name === one.moneyOn);
    moneyAt = still || STATIC || one.was === one.money ? -99 : cue ? cue.at/rate : one.moneyOn ?? 0.2; // a cue, or seconds
    t = still || STATIC ? end : 0;
    // the world's sounds play once: a finished or an unchanged picture makes none
    heard = still || STATIC || one.still || !restart ? cues.length : 0;
    sound?.hush(stopped());
    if (one.rewind && !still && !STILL) sound?.swell();
    for (const line of lines) paint(line, SCRUB ?? t); // now, or every line flashes at full until the next frame
    for (const line of lines) if (line.opt.xy) place(line, words);
    if (still && !STILL) words.animate([{ opacity: 0 }, { opacity: 1 }], 400);
    chrome();
  }

  // before the first press: the dark, a few falling characters, and how to begin
  function hold() {
    words.replaceChildren();
    slide = -1;
    beat = 0;
    step = DECK[0].beats[0].world;
    rate = 1;
    W?.goto(step);
    lines = build([['line', window.HOLD_NOTE], ['hold', window.HOLD]].map(spec => ({ spec, zone: 'hold', fresh: true })), words);
    cues = [];
    heard = 0;
    moneyAt = -99;
    schedule(4);
    t = 0;
    paused = false;
    sound?.hush();
    for (const line of lines) paint(line, 9);
    chrome();
  }

  // the silence on slide 4 cannot be cut: until रुको has appeared, nothing moves it on
  function waiting() {
    const word = slide === RUKO && beat === 0 && lines.find(line => line.kind === 'deva');
    return !STILL && word && t < word.start + word.dur;
  }
  let pressed = -1e9;
  function once(move) { // a clicker that fires twice must not skip a slide
    const now = performance.now();
    if (now - pressed < 350) return;
    pressed = now;
    move();
  }
  function next() {
    if (waiting() || slide === LAST) return;
    paused = false;
    show(slide + 1, STATIC ? lastBeat(slide + 1) : 0);
  }
  function prev() {
    paused = false;
    if (slide > 0) show(slide - 1, lastBeat(slide - 1), { still: true });
    else if (slide === 0) hold();
  }
  function skip() {
    if (slide < 0 || waiting()) return;
    paused = false;
    if (beat < lastBeat(slide)) return show(slide, beat + 1);
    t = end; // the last beat: finish it at once
    heard = cues.length;
    W?.goto(step, { instant: true });
    sound?.hush();
  }

  /* ---------- one frame ---------- */

  const timings = [], pixel = new Uint8Array(4);
  let last = null, raf = 0;
  function fallBack(why) {
    console.warn('3D unavailable, showing the plain fallback: ' + why);
    W = null;
    document.body.classList.add('nogl');
  }
  // the wire: how far through the twelve slides, and whether the world is stopped
  function wire(node, s, part, still) {
    node.hidden = s < 0;
    node.style.setProperty('--p', `${(100*(s + part)/DECK.length).toFixed(3)}%`);
    node.classList.toggle('amber', still);
  }
  function progress() {
    const s = DECK[slide], now = SCRUB ?? t;
    const said = slide === RUKO && beat === 0 && cues.some(c => c.name === 'ruko' && c.at <= now*rate); // amber from the word itself
    wire($('progress'), slide, s ? (beat + clamp(now/(s.seconds[beat] ?? end)))/s.beats.length : 0, said || stopped());
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last == null ? 0 : Math.min((now - last)/1000, 0.1);
    last = now;
    clock += dt;
    const running = !STILL && !paused && slide >= 0;
    if (running) t += dt;
    const seconds = DECK[slide]?.seconds[beat];
    if (running && seconds && t >= seconds) show(slide, beat + 1);
    const at = SCRUB ?? t, began = performance.now();
    if (slide >= 0) {
      for (const line of lines) paint(line, at);
      payment($('money'), DECK[slide].beats[beat], at, moneyAt);
    }
    hijack(at);
    let tension = 0.2;
    try {
      if (W) {
        W.frame({
          time: STILL ? WORLD0 + at : clock, dt: STILL ? 0 : dt, w: innerWidth, h: innerHeight,
          dpr: Math.min(devicePixelRatio || 1, 1.5), darks: darks(words), reduced: REDUCED,
          rate, pause: paused || slide < 0, frozenAt: SCRUB != null ? SCRUB*rate : STATIC ? W.settled(step) : null,
        });
        tension = slide < 0 ? 0.1 : W.tension();
        if (PERF) { // reading a pixel back makes the CPU wait until the GPU has really finished
          const gl = canvas.getContext('webgl2');
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          timings.push(performance.now() - began);
          if (timings.length > 600) timings.shift();
        }
      }
      for (const line of lines) if (line.opt.xy) place(line, words);
    } catch (err) { fallBack(err.message); }
    drop();
    progress();
    while (heard < cues.length && cues[heard].at <= t*rate) sound?.cue(step, cues[heard++].name);
    // total silence from the freeze on slide 4, and from the cut to black on the last slide
    sound?.update(tension, slide >= 0 && cues.some(c => c.name === 'freeze' && c.at <= at*rate), paused, stopped(), pulse(), slide === LAST);
    window.__deck.ready++;
    window.__deck.t = at;
  }

  /* ---------- input ---------- */

  let notesWin = null, chipTimer = 0;
  function writeNotes() {
    const s = DECK[slide];
    const head = s ? `Slide ${slide + 1} of ${DECK.length} · beat ${beat + 1} of ${s.beats.length} · ${s.title}` : 'Press right to begin';
    const body = s ? s.beats.map((one, k) => el('p', k === beat ? 'now' : '', `${k + 1}. ${one.say}`)) : [];
    notesPane.replaceChildren(el('b', '', head), ...body);
    if (!notesWin || notesWin.closed) return;
    const d = notesWin.document;
    d.title = 'Speaker notes';
    d.body.style.cssText = 'margin:0;padding:28px;background:#000;color:#ece8dd;font:22px/1.5 system-ui,sans-serif';
    d.body.replaceChildren(...[el('h3', '', head), ...body].map(node => {
      const copy = d.importNode(node, true);
      if (copy.tagName === 'P') copy.style.cssText = copy.className === 'now' ? 'color:#fff;font-size:26px' : 'color:#77736b';
      return copy;
    }));
  }
  function toggleNotes() {
    if (notesWin && !notesWin.closed) { notesWin.close(); notesWin = null; return; }
    if (!notesPane.hidden) { notesPane.hidden = true; return; }
    // shortcut: a second window keeps the notes off the projector; if pop-ups are blocked they show on the slide itself
    notesWin = window.open('', 'ruko-notes', 'width=760,height=520');
    if (!notesWin) notesPane.hidden = false;
    writeNotes();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  }
  function chip(text) {
    const node = $('sound');
    node.textContent = text;
    node.classList.add('show');
    clearTimeout(chipTimer);
    chipTimer = setTimeout(() => node.classList.remove('show'), 1600);
  }
  function togglePause() {
    if (slide < 0) return;
    paused = !paused;
    chip(paused ? 'Paused' : 'Playing');
  }

  const fromHash = () => {
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?/);
    if (!m) return null;
    const s = Math.max(0, Math.min(LAST, m[1] - 1));
    return [s, m[2] ? Math.max(0, Math.min(lastBeat(s), m[2] - 1)) : null];
  };
  const jump = () => {
    const to = fromHash();
    if (to) show(to[0], to[1] ?? (STATIC ? lastBeat(to[0]) : 0));
    else if (STATIC) show(0, lastBeat(0));
    else hold();
  };

  function listen() {
    const volume = d => () => sound && chip(`Volume ${sound.volume(d)} of 10`);
    const KEYS = {
      ArrowRight: () => once(next), PageDown: () => once(next), ' ': () => once(next), Enter: () => once(next),
      ArrowLeft: () => once(prev), ArrowUp: () => once(prev), PageUp: () => once(prev), Backspace: () => once(prev),
      ArrowDown: skip, p: togglePause, P: togglePause,
      Home: hold, End: () => show(LAST, STATIC ? lastBeat(LAST) : 0),
      f: toggleFullscreen, F: toggleFullscreen, s: toggleNotes, S: toggleNotes,
      m: () => sound && chip(sound.toggle() ? 'Sound off' : 'Sound on'), M: () => KEYS.m(),
      '-': volume(-1), _: volume(-1), '+': volume(1), '=': volume(1),
    };
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      sound?.start(); // browsers allow sound only after a key press or click
      if (!KEYS[e.key]) return;
      e.preventDefault();
      if (!e.repeat) KEYS[e.key](); // holding a key down must not race through the talk
    });
    addEventListener('click', e => {
      sound?.start();
      if (!notesPane.contains(e.target)) once(next);
    });
    let touchX = null;
    addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    addEventListener('touchend', e => {
      sound?.start();
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) once(dx < 0 ? next : prev); // a plain tap arrives as a click
    }, { passive: true });
    addEventListener('hashchange', jump);
    addEventListener('resize', () => lines.forEach(settle)); // letters are measured again at the new size
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      last = null;
      if (document.hidden) sound?.pause();
      else { sound?.resume(); raf = requestAnimationFrame(frame); }
    });
  }

  // The GPU compiles an effect the first time it draws it, which can freeze the show for seconds.
  // So every picture is drawn once, small and out of sight, before the first press.
  async function warm() {
    const gl = canvas.getContext('webgl2');
    canvas.style.visibility = 'hidden';
    for (const id of new Set(DECK.flatMap(s => s.beats.map(b => b.world)))) {
      await new Promise(requestAnimationFrame);
      W.goto(id, { instant: true });
      for (const part of [0.15, 0.55, 1]) {
        W.frame({ time: WORLD0, dt: 0, w: 320, h: 180, dpr: 1, darks: [], reduced: false, frozenAt: W.settled(id)*part });
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // wait for the GPU here, not during the talk
      }
    }
    canvas.style.visibility = '';
  }

  /* ---------- ?print=1: each slide's finished picture on its own landscape page ---------- */

  async function printView() {
    document.documentElement.classList.add('print');
    document.body.append(el('p', 'hint', 'Press Ctrl+P and choose Save as PDF.'));
    for (let s = 0; s <= LAST; s++) {
      const b = lastBeat(s), world = DECK[s].beats[b].world;
      const page = el('section', 'page frame');
      document.body.append(page);
      lines = build(standing(s, b), page);
      cues = W ? W.cues(world) : [];
      rate = 1;
      const settled = W ? W.settled(world) : 4;
      schedule(settled);
      for (const line of lines) paint(line, 1e4);
      const pay = page.appendChild(el('div', 'chrome money'));
      payment(pay, DECK[s].beats[b], 1e4, -99);
      wire(page.appendChild(el('div', 'wire')), s, 1, s >= RUKO && s < RISK);
      const labels = () => { for (const line of lines) if (line.opt.xy) place(line, page); };
      if (!W) { labels(); continue; }
      W.goto(world, { instant: true });
      for (let pass = 0; pass < 3; pass++) { // the camera first, then the words, then the dark under them
        W.frame({ time: WORLD0 + settled, dt: 0, w: 1280, h: 720, dpr: 1.5, darks: darks(page), reduced: false, frozenAt: settled });
        labels();
        for (const line of lines) paint(line, 1e4);
      }
      const still = new Image();
      still.alt = '';
      still.src = canvas.toDataURL('image/jpeg', 0.9); // same task as the draw, while the pixels are still there
      page.prepend(still);
      await still.decode();
    }
    window.__deck.printed = DECK.length;
  }

  /* ---------- start ---------- */

  window.__deck = {
    ready: 0, t: 0, timings,
    get at() { return slide < 0 ? 'hold' : `${DECK[slide].id}.${beat + 1}`; },
    get slide() { return slide + 1; },
    get beat() { return beat + 1; },
    get done() { return slide >= 0 && beat === lastBeat(slide) && t >= end; },
    get paused() { return paused; },
    get gl() { return !!W; },
    get scale() { return W?.scale ?? 1; },
    get sound() { return sound; },
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); W = null; document.body.classList.add('nogl'); });
  // a projector or a sleeping laptop can drop the GPU: show the plain view, then reload on the same step
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  (async () => {
    // fonts first: the letters are measured, and the world may draw with them
    await Promise.race([Promise.all(FACES.map(f => document.fonts.load(f, 'aक₹'))), new Promise(r => setTimeout(r, 4000))]);
    // let the loading line paint first: createWorld holds the page while it compiles
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    if (!query.has('nogl')) {
      try { W = window.createWorld(canvas); }
      catch (err) { fallBack(err.message); }
    }
    document.body.classList.toggle('nogl', !W);
    if (query.has('print')) { $('preparing').remove(); return printView(); }
    if (W && !STILL) await warm().catch(err => fallBack(err.message));
    $('preparing').remove();
    sound = window.Sound?.();
    listen();
    jump();
    raf = requestAnimationFrame(frame);
  })();
})();
