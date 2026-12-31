// Twelve slides, twelve presses: each slide plays its beats by itself and stops on a finished picture.
// Keys: right/space/click next slide, once this one has played to its end; left previous (finished), P pause,
//       M sound, - + volume, F fullscreen, S notes, Home the opening screen.
// URL:  #slide or #slide.beat   ?static=1 finished pictures   ?t=1.2 one exact moment of a beat
//       ?nogl=1 plain fallback  ?perf=1 frame times           ?print=1 one page per slide, for a PDF
//       ?quality=full|light|still forces a level that the deck otherwise picks for itself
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
  const QUALITY = query.get('quality');
  const LAST = DECK.length - 1, RUKO = DECK.findIndex(slide => slide.id === 'ruko');
  const lastBeat = s => DECK[s].beats.length - 1;
  // from the rewind on slide 4 to the moment the power comes back (the beat with the step impact.2) the world stands still
  const WAKE = DECK.findIndex(slide => slide.beats.some(one => one.world === 'impact.2')), WAKES = DECK[WAKE].beats.findIndex(one => one.world === 'impact.2');
  const stopped = () => slide === WAKE && beat === WAKES ? !STILL && t < (window.WORLD_WAKE ?? 0.75) : (slide < WAKE || slide === WAKE && beat < WAKES) && (slide > RUKO || slide === RUKO && beat > 0);
  // the slow pulse of the windows, in seconds: tighter towards the freeze, none while stopped, unhurried at the end
  const pulse = () => slide < 0 || stopped() ? 0 : slide === LAST ? 1.6 : slide > RUKO ? 1 : slide < RUKO ? [1.2, 1.1, 1][slide] : 0.86 - 0.62*clamp(t/6.2); // racing with the runaway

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
  const row = id => window.WORLD_TABLE.find(one => one.id === id); // the same times with or without the 3D
  // letters with their marks, as one reads them; older Firefox has no Segmenter, so there marks are gathered by hand
  const graphemes = window.Intl?.Segmenter ? new Intl.Segmenter() : {
    *segment(text) { for (const m of text.matchAll(/\P{M}(?:\p{M}|\u200d\P{M})*/gu)) yield { segment: m[0], index: m.index }; } };

  let vw = innerWidth, vh = innerHeight;
  let W = null, sound = null, todo = null;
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
      } else if (kind === 'qr') { // a pale card: the picture's address, then its words
        const [src, head, small, ...address] = text.split('\n');
        node = el('a', 'qr');
        Object.assign(node, { href: 'try/index.html', target: '_blank', tabIndex: -1 });
        const img = Object.assign(new Image(), { src, alt: 'QR code that opens the prototype' });
        node.append(img, el('b', '', head), el('span', '', small), el('span', 'address', address.join('\n')));
      } else if (kind === 'card') { // the payment screen: every line its own class, and the empty place of the sign if asked
        const parts = ['top', 'payee', 'id', 'sum', 'button', 'mark'];
        node = el('div', 'card');
        node.append(...text.split('\n').map((one, k) => el('p', parts[k], one)));
        if (opt.missing) node.insertAdjacentHTML('beforeend', '<svg class="missing" viewBox="0 0 100 90" aria-hidden="true"><path d="M50 6 95 84H5Z"/></svg>');
      } else {
        node = el(kind === 'h1' ? 'h1' : kind === 'h' || kind === 'big' ? 'h2' : 'p', kind + (opt.small ? ' small' : '') + (opt.amber ? ' amber' : ''), text);
        if (kind === 'mail') node.replaceChildren(el('span'), el('span', 'rest', text));
        if (kind === 'tag') { // its first line is the big one (not ::first-line, which sizes the whole box large)
          const [head, ...rest] = text.split('\n');
          node.replaceChildren(el('b', '', head), rest.length ? '\n' + rest.join('\n') : '');
        }
      }
      if (opt.off !== undefined) node.dataset.off = '';
      if (opt.gl) node.classList.add('gl-only');
      if (opt.pin || opt.xy) { node.classList.add('pin'); node.dataset.align = opt.align || 'centre'; frame.append(node); }
      else zone(where).append(node);
      if (kind === 'idea') node.parentNode.classList.add('opening');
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
    const shared = {}, still = REDUCED && !DECK[slide]?.beats[beat].runaway; // that beat keeps its times: the word comes last
    for (const line of lines) {
      const { opt, kind, fresh, text } = line;
      const base = at(opt.on, 0.4);
      line.start = !fresh ? -99 : still ? 0 : kind === 'q' || kind === 'src' ? base + 0.4 : base + 0.2*(shared[base] = (shared[base] ?? -1) + 1);
      line.off = opt.off === undefined ? Infinity : still && kind === 'mono' ? -1 : at(opt.off, settled);
      line.dur = REDUCED ? 1.2 : kind === 'mail' ? text.length/20 : opt.count ? at(opt.count, 3) - line.start
        : FALLING.has(kind) ? 1.15 : kind === 'deva' ? 1.6 : kind === 'card' ? 0.35 : kind === 'mono' ? (opt.amber ? 0.04 : 0.3) : 0.7;
    }
    end = Math.max(still ? 1.2 : seconds ?? settled/rate, ...lines.map(l => l.start + l.dur));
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
    if (opt.count && node.textContent !== text) { // a number that climbs to its final figure, never past it
      const figure = text.match(/\d[\d,]*/)[0], p = REDUCED ? 1 : 1 - (1 - clamp(age/line.dur))**3;
      node.textContent = p >= 1 ? text : text.replace(figure, Math.round(figure.replace(/,/g, '')*p).toLocaleString('en-IN'));
    }
    let v = 0;
    if (age >= 0 && !REDUCED && FALLING.has(kind) && age < line.dur) { fallIn(line, age); v = clamp(age/0.7); }
    else {
      settle(line);
      if (age >= 0) v = REDUCED ? smooth(age/1.2) : FALLING.has(kind) || kind === 'mail' || opt.count ? 1 : smooth(age/line.dur);
    }
    if (opt.missing) node.lastChild.style.opacity = smooth((now - opt.missing)/0.5)*(REDUCED ? 1 : 0.8 + 0.2*Math.cos((now - opt.missing)*1.9)); // it breathes
    line.v = v*(1 - gone)*(line.lost ? 0 : 1);
    const shown = line.glyphs ? 1 - gone : line.v;
    if (line.shown !== shown) node.style.opacity = line.shown = shown;
  }

  // where a line's words actually are. Asking the page every frame made it lay everything out again, so each is measured
  // once, from its own corner; relay() forgets it all when the screen changes
  const sizeOf = line => line.size ||= { w: line.node.offsetWidth, h: line.node.offsetHeight };
  function textRect(line) {
    if (!line.words || line.opt.count && line.last !== line.node.textContent) {
      const range = document.createRange();
      range.selectNodeContents(line.glyphs ? line.node.firstChild : line.node);
      const r = range.getBoundingClientRect(), x = line.x ?? 0, y = line.y ?? 0;
      line.words = { left: r.left - x, top: r.top - y, right: r.right - x, bottom: r.bottom - y };
      if (line.opt.count) line.last = line.node.textContent;
    }
    const x = line.x ?? 0, y = line.y ?? 0, r = line.words;
    return { left: r.left + x, top: r.top + y, right: r.right + x, bottom: r.bottom + y, width: r.right - r.left };
  }
  const join = (a, b) => !a ? b : { left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) };

  // labels stand at points of the world; where it has none to give, at the place in slides.js, so no word is lost
  const edges = frame => frame === words ? { left: 0, top: 0, width: vw, height: vh } : frame.getBoundingClientRect();
  function place(line, frame) {
    const { node, opt } = line, origin = edges(frame), { width, height } = origin;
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
    const { w, h } = sizeOf(line);
    const inside = (value, most, gap = 12) => Math.max(gap, Math.min(most - gap, value));
    const left = inside(opt.align === 'left' ? x : opt.align === 'right' ? x - w : x - w/2, width - w, width*0.02);
    const foot = line.kind === 'tag' ? height*(mates ? 0.918 : 0.938) : height; // labels keep off the footer
    // a row hangs from one line, high enough for its tallest
    let top = mates ? Math.min(y - 2*u, foot - Math.max(...mates.map(o => sizeOf(o).h))) : inside(y - h/2, foot - h);
    // a label never lies across a block of running text: it steps below it, or above if it came from there
    const blocks = new Map();
    for (const other of line.kind === 'card' ? [] : lines) { // but the payment card always stands in the same place
      if (other.opt.xy || other.kind === 'sr') continue;
      const key = other.node.parentNode;
      blocks.set(key, join(blocks.get(key), textRect(other)));
    }
    for (const text of blocks.values()) {
      if (left >= text.right - origin.left || left + w <= text.left - origin.left || top >= text.bottom - origin.top || top + h <= text.top - origin.top) continue;
      const above = text.top - origin.top - h - 2*u, below = text.bottom - origin.top + 2*u;
      top = inside(y < (text.top + text.bottom)/2 - origin.top && above >= 12 ? above : below, height - h);
    }
    const to = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    if (line.to !== to) node.style.transform = line.to = to;
    line.x = +left.toFixed(1); line.y = +top.toFixed(1);
  }

  // where words stand, for the world to sink to black there: each zone's lines as one block, each label on its own
  function darks(frame) {
    const origin = edges(frame), blocks = new Map(), pins = [];
    // The world rounds its black off softly, which thins it at the corners of the words. Extra width mends that
    // without the black reaching further up or down into the picture.
    const u = Math.min(origin.width/100, origin.height*0.017778);
    const box = (r, a, wide = 3*u, high = 0.4*u) => ({ x: r.left - origin.left - wide, y: r.top - origin.top - high, w: r.right - r.left + 2*wide, h: r.bottom - r.top + 2*high, a });
    for (const line of lines) {
      // no dark for a line that sits in the picture's own black, nor for the small line above a bottom block,
      // where the black would climb into the picture
      if (line.v < 0.02 || line.kind === 'sr' || line.opt.bare || (line.kind === 'kicker' && line.node.parentNode.classList.contains('z-low'))) continue;
      const r = textRect(line);
      if (!r.width) continue;
      // रुको needs no help, the cut in the wire is dark already; a machine line sits over the picture it names, so it dims it less
      if (line.opt.xy) pins.push(line.kind === 'deva' || line.kind === 'latin' || line.kind === 'qr' ? box(r, line.v, 0, 0) : box(r, line.kind === 'mono' ? 0.6*line.v : line.v, 2*u));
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
    if (node.typed === text + n) return;
    node.typed = text + n;
    if (node.childElementCount !== 2) node.replaceChildren(el('span'), el('span', 'rest'));
    if (node.firstChild.textContent !== text.slice(0, n)) node.firstChild.textContent = text.slice(0, n);
    if (node.lastChild.textContent !== text.slice(n)) node.lastChild.textContent = text.slice(n);
  }

  // Slide 4: the deck runs away. One line repeats itself, then the headlines before it come back over it, then everything,
  // each copy sooner than the last; the footer goes with it. Things are only ever added, never blinked, so nothing
  // flashes. At 'freeze' it all stops in one frame, and at 'drain' it is gone. A picture of `at` alone, like the rest.
  const COUNTS = [[0, 4], [1.3, 5], [2, 6], [2.6, 9], [3.2, 12], [3.8, 23], [4.3, 47], [5, 112], [5.3, 260], [5.6, 731], [5.85, 1904]];
  let copies = null; // [when, text, x, y, size]: x and y of the middle in percent, size in u
  function plan(texts, flood, limit) {
    const list = [[0, texts[0], 50, 40, 6.4], [1.15, texts[0], 50, 52.5, 6.4], [1.7, texts[0], 50, 65, 6.4], [2, texts[0], 50, 27.5, 6.4]];
    const first = [[texts[1], 50, 80, 7.6], [texts[2], 27, 14, 7.6], [texts[0], 77, 27, 8.6], [texts[1], 22, 66, 8.2], [texts[0], 80, 54, 9]];
    for (let k = 0, at = flood, gap = 0.42; at < limit; k++, at += gap, gap = Math.max(0.05, gap*0.88))
      list.push([at, ...(first[k] ?? [texts[k*5 % 7 % texts.length], 100*((0.37 + k*0.7549) % 1), 100*((0.21 + k*0.5698) % 1), 6 + 0.24*k + 4*rnd(k, 3)])]);
    return list;
  }
  function sheet(width, height) {
    const all = Object.assign(el('canvas', 'copies'), { width, height, shown: [] });
    all.pen = all.getContext('2d');
    Object.assign(all.pen, { textBaseline: 'middle', fillStyle: '#ece8dd', shadowColor: '#000' });
    return all;
  }
  function ink(all, shown) { // paint the copies that are not there yet, each as far as it is typed
    const u = Math.min(all.width/100, all.height*0.017778), { pen } = all;
    shown.forEach((n, i) => {
      if (i < all.shown.length) return;
      const [, text, x, y, size] = copies[i];
      pen.font = `${size*u}px Gloock`;
      pen.shadowBlur = size*u*0.25;
      const from = x*all.width/100 - pen.measureText(text).width/2; // typed from its own left edge
      for (let k = 0; k < 2; k++) pen.fillText(text.slice(0, n), from, y*all.height/100);
    });
    all.shown = shown;
  }
  function runaway(at) {
    const one = DECK[slide]?.beats[beat], when = name => cues.find(c => c.name === name).at/rate;
    const on = one?.runaway && !STATIC && at >= when('runaway') && at < when('drain');
    document.body.classList.toggle('running', !!on && !REDUCED); // the true footer steps aside
    let node = words.querySelector('.runaway');
    if (!on) return void node?.remove();
    const from = when('runaway'), limit = when('limit'), age = Math.min(at, when('freeze')) - from, p = clamp(age/(limit - from));
    if (!node) {
      node = words.appendChild(el('div', 'runaway'));
      node.setAttribute('aria-hidden', 'true');
      copies = plan(one.runaway, when('flood') - from, limit - from);
      // painted once each on a canvas: fifty shadowed headlines as page text take a tenth of a second a frame
      node.append(sheet(innerWidth, innerHeight));
      node.append(el('div', 'chrome part'), el('div', 'chrome money'), el('div', 'chrome count'));
      node.children[2].append(el('span'));
    }
    const [all, part, pay, count] = node.children;
    // how much of each copy is there: the first four type themselves, faster each time
    const shown = (REDUCED ? copies.slice(0, 7) : copies.filter(([born]) => born <= age))
      .map(([born, text], i) => i < 4 && !REDUCED ? Math.ceil(text.length*clamp((age - born)/[0.75, 0.4, 0.22, 0.15][i])) : text.length);
    if (all.shown.some((n, i) => n !== shown[i])) { all.pen.clearRect(0, 0, all.width, all.height); all.shown = []; }
    ink(all, shown);
    if (REDUCED) { // one still picture that fades in and out
      node.style.background = '#000';
      node.style.opacity = Math.min(smooth(age/0.8), smooth((limit - at)/0.8));
      return;
    }
    all.style.transform = `scale(${(1 + 0.05*p + 0.2*p**5).toFixed(4)}) rotate(${(-2.4*p**4).toFixed(3)}deg)`;
    const n = COUNTS.findLast(([t]) => t <= age)?.[1] ?? 4;
    count.textContent = `${n} / 12`;
    count.style.fontSize = `${(1.18*(1 + 5.5*p**2.4)).toFixed(2)}vw`;
    part.textContent = DECK[Math.min(n, DECK.length) - 1].part || '';
    const sent = Math.max(0, Math.floor(1 + 1.1*(age - 1.4) + 90*clamp((age - 2)/(limit - from - 2))**3.2));
    const sum = 50000*2**Math.floor(10*clamp((age - 1.4)/(limit - from - 1.4)));
    pay.firstChild.textContent = age < 1.4 ? '' : `Meera (hypothetical) · ₹${sum.toLocaleString('en-IN')} · ${'sent '.repeat(sent)}`;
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
    picture = '';
    const settled = row(step).settle, seconds = DECK[s].seconds[b];
    rate = one.speed ?? Math.max(1, seconds ? settled/seconds : 1);
    if (restart) W?.goto(step, { instant: still || one.still || STATIC });
    cues = row(step).cues.map(([at, name]) => ({ at, name }));
    // shortcut: the world has no cue for the moment its switch is thrown (HIT in world/steps.js), so it is timed from the word
    if (one.runaway) cues.push({ at: cues.find(c => c.name === 'ruko').at - 0.54, name: 'thrown' });
    cues.sort((x, y) => x.at - y.at);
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
    picture = '';
    t = 0;
    paused = false;
    sound?.hush();
    for (const line of lines) paint(line, 9);
    chrome();
  }

  // nothing moves on until the slide has played to its end; one that has been watched to its end does not lock again
  const watched = new Set();
  const ended = () => slide >= 0 && beat === lastBeat(slide) && t >= end;
  function waiting() {
    if (ended()) watched.add(slide);
    if (todo && slide === 0) return true; // the rest of the city is still being made ready
    return !STILL && slide >= 0 && !watched.has(slide);
  }
  let pressed = -1e9;
  function once(move) { // a clicker that fires twice must not skip a slide
    const now = performance.now();
    if (now - pressed < 350) return;
    pressed = now;
    move();
  }
  function next() {
    if (paused) return togglePause(); // a press wakes a paused deck, and nothing more
    if (waiting()) return chip('let it finish');
    if (slide === LAST) return;
    show(slide + 1, STATIC ? lastBeat(slide + 1) : 0);
  }
  function prev() {
    paused = false;
    if (slide > 0) show(slide - 1, lastBeat(slide - 1), { still: true });
    else if (slide === 0) hold();
  }

  /* ---------- one frame ---------- */

  // The still level: each beat's picture is drawn once, or once for each thing that must be seen to happen: [from when, which moment]
  const MOMENTS = { 'ruko.1': [[0, 3.6], ['drain', 8.2], ['thrown', 13]], 'end.1': [[0, 6.4], ['spell', 12]], 'cases.2': [[0, 1.2], ['art', 6]], 'cases.4': [[0, 4.6], ['out', 9]], 'gap.6': [[0, 2.6], ['hand', 5]],
    'solution.5': [[0, 2.8], ['notVerified', 4.8], ['danger', 8]], 'solution.2': [[0, 4.2], ['stopped', 7]], 'estimate.2': [[0, 2.2], ['g2', 4.2], ['g3', 7]] };
  let picture = '';
  function drawStill(at) {
    const when = name => typeof name === 'number' ? name : cues.find(c => c.name === name)?.at ?? 0;
    const moment = STATIC || slide < 0 ? W.settled(step) : MOMENTS[step]?.findLast(([from]) => slide < 0 || at*rate >= when(from))?.[1] ?? W.settled(step);
    const next = `${step} ${moment} ${vw} ${vh}`;
    if (next === picture) return;
    const first = !picture.startsWith(step + ' ');
    picture = next;
    if (first) W.goto(step, { instant: true });
    const all = lines.map(line => ({ line, v: line.v })); // the dark stands ready for every word of the beat
    if (slide >= 0) for (const { line } of all) line.v = 1;
    for (const line of lines) if (line.opt.xy) place(line, words);
    W.frame({ w: vw, h: vh, dpr: W.soft ? Math.min(1, 700/vw) : Math.min(devicePixelRatio || 1, 1.5), darks: darks(words), frozenAt: slide < 0 ? 0 : moment });
    for (const { line, v } of all) line.v = v;
    if (!REDUCED) canvas.animate([{ opacity: first ? 0 : 0.35 }, { opacity: 1 }], 500);
  }
  const timings = [], pixel = new Uint8Array(4);
  let last = null, raf = 0;
  function fallBack(why) {
    console.warn('3D unavailable, showing the plain fallback: ' + why);
    W = null;
    todo = null;
    document.body.classList.add('nogl');
    relay();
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
    const lap = s?.beats[beat].runaway && document.body.classList.contains('running') ? 6.2*clamp((now - 0.2)/6)**2.6 : 0;
    document.body.classList.toggle('halted', said || stopped());
    wire($('progress'), slide, s ? (beat + clamp(now/(s.seconds[beat] ?? end)))/s.beats.length : 0, said || stopped());
    // while the deck runs away the wire overshoots the screen, and each lap adds a line above it
    const line = $('progress');
    if (lap) line.style.setProperty('--p', `${(slide*100/DECK.length + (100 - slide*100/DECK.length)*Math.min(1, lap*4)).toFixed(3)}%`);
    line.style.boxShadow = Array.from({ length: Math.floor(lap*3) }, (_, i) => `0 ${-(i + 1)*9}px 0 var(--light)`).join();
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
    runaway(at);
    $('next').hidden = STILL || paused || slide < 0 || slide === LAST || waiting();
    let tension = 0.2;
    try {
      if (W && W.level === 'still' && SCRUB == null) drawStill(at);
      else if (W) {
        W.frame({
          time: STILL ? WORLD0 + at : clock, dt: STILL ? 0 : dt, w: vw, h: vh, busy: !!todo,
          dpr: Math.min(devicePixelRatio || 1, 1.5), darks: darks(words), reduced: REDUCED,
          rate, pause: paused || slide < 0, frozenAt: SCRUB != null ? SCRUB*rate : STATIC ? W.settled(step) : null,
        });
        if (PERF) { // reading a pixel back makes the CPU wait until the GPU has really finished
          const gl = canvas.getContext('webgl2');
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          timings.push(performance.now() - began);
          if (timings.length > 600) timings.shift();
        }
      }
      if (W) tension = slide < 0 ? 0.1 : W.tension();
      for (const line of lines) if (line.opt.xy) place(line, words);
    } catch (err) { fallBack(err.message); }
    if (todo) work();
    drop();
    progress();
    while (heard < cues.length && cues[heard].at <= t*rate) sound?.cue(step, cues[heard++].name);
    // total silence from the freeze on slide 4 until the switch is thrown; after it, only the room
    const past = name => slide >= 0 && cues.some(c => c.name === name && c.at <= at*rate), cut = past('freeze');
    sound?.update(tension, cut && !past('thrown'), paused, stopped() || cut, cut ? 0 : pulse(), slide === LAST);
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
      p: togglePause, P: togglePause,
      Home: hold,
      f: toggleFullscreen, F: toggleFullscreen, s: toggleNotes, S: toggleNotes,
      m: () => sound && chip(sound.toggle() ? 'Sound off' : 'Sound on'), M: () => KEYS.m(),
      '-': volume(-1), _: volume(-1), '+': volume(1), '=': volume(1),
    };
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      sound?.start(); // browsers allow sound only after a key press or click
      if (!KEYS[e.key] || e.key === 'Enter' && document.activeElement?.closest('a')) return;
      e.preventDefault();
      if (!e.repeat) KEYS[e.key](); // holding a key down must not race through the talk
    });
    addEventListener('click', e => {
      sound?.start();
      if (!notesPane.contains(e.target) && !e.target.closest('a')) once(next);
    });
    let touchX = null;
    addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
    addEventListener('touchend', e => {
      sound?.start();
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) once(dx < 0 ? next : prev); // a plain tap arrives as a click
    }, { passive: true });
    addEventListener('hashchange', jump);
    addEventListener('resize', relay);
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      last = null;
      if (document.hidden) sound?.pause();
      else { sound?.resume(); raf = requestAnimationFrame(frame); }
    });
  }

  /** the screen has a new size, or a font came late: letters and places are measured again */
  function relay() {
    vw = innerWidth; vh = innerHeight;
    lines.forEach(settle);
    for (const line of lines) { line.x = line.y = line.to = line.size = line.words = undefined; line.node.style.transform = ''; }
    picture = '';
  }
  function loaded(share) {
    $('loaded').textContent = `${Math.round(100*share)}%`;
    wire($('progress'), 0, share*DECK.length, false);
  }
  // The GPU compiles an effect the first time it draws it, which can freeze the show. So only the first picture is made
  // before the first press; all the others are painted, built and drawn once, small and out of sight, in the gaps
  // between the frames of the opening screen and slide 1 (which cannot be left before this is done).
  function prepare() {
    const ids = [...new Set(DECK.flatMap(s => s.beats.map(b => b.world)))], { paint: jobs, ready, draw } = W.jobs(ids);
    todo = { jobs, ready, late: performance.now() + 12000, draw: W.soft ? [] : draw }; // without a graphics chip even a small picture takes a while: each comes when it is due
  }
  function work() {
    const began = performance.now(), room = slide < 0 ? 9 : 5;
    do {
      const list = todo.jobs.length ? todo.jobs : todo.ready() || performance.now() > todo.late ? todo.draw : null; // a driver that never says it is ready is not waited for
      if (!list) return;
      if (!list.length) { todo = null; return; }
      try { list.shift()(); } catch (err) { todo = null; return fallBack(err.message); }
    } while (performance.now() - began < room);
  }

  /* ---------- ?print=1: each slide's finished picture on its own landscape page ---------- */

  // what stands on the canvas now, as a picture
  async function still() {
    const image = new Image();
    image.alt = '';
    image.src = canvas.toDataURL('image/jpeg', 0.9); // same task as the draw, while the pixels are still there
    await image.decode();
    return image;
  }
  // a slide of several beats on one page: a picture of each, with its words under it
  async function compose(page, slide, { layout, head: title, panels, note }) {
    page.classList.add('composed', layout);
    page.append(el('p', 'kicker', slide.title), el('h2', 'h', title));
    const grid = page.appendChild(el('div', 'grid'));
    for (const [n, head, text, src, moment] of panels) {
      const one = slide.beats[n - 1] ?? { world: n }, panel = grid.appendChild(el('figure')), shot = panel.appendChild(el('div', 'shot frame'));
      const said = panel.appendChild(el('figcaption'));
      said.append(el('h3', '', head), el('p', '', text));
      if (src) said.append(el('p', 'src', src));
      if (W) {
        const at = moment ?? W.settled(one.world);
        W.goto(one.world, { instant: true });
        for (let pass = 0; pass < 2; pass++) W.frame({ time: WORLD0 + at, dt: 0, w: 1280, h: 720, dpr: 1.5, darks: [], reduced: false, frozenAt: at });
        shot.append(Object.assign(await still(), { alt: head }));
      }
      const shown = one.lines?.find(([kind]) => kind === 'card');
      if (!one.runaway && !shown) continue;
      const box = shot.getBoundingClientRect(), stopped = moment === undefined;
      shot.style.setProperty('--vw', `${box.width/100}px`);
      shot.style.setProperty('--vh', `${box.height/100}px`);
      if (one.runaway && !stopped) { // the runaway at its height
        cues = row(one.world).cues.map(([at, name]) => ({ at, name }));
        const when = name => cues.find(c => c.name === name).at - cues[0].at;
        copies = plan(one.runaway, when('flood'), when('limit'));
        const all = shot.appendChild(sheet(1280, 720));
        ink(all, copies.filter(([born]) => born <= moment - 0.6).map(c => c[1].length));
      }
      lines = build(one.lines.filter(([kind, , o]) => shown ? kind === 'card' : stopped ? kind === 'deva' || kind === 'latin' : o?.amber).map(spec => ({ spec, zone: 'cut', fresh: false })), shot);
      for (const line of lines) { place(line, shot); paint(line, 1e4); }
    }
    if (!note) return;
    const [small, large] = note.split('\n');
    const foot = page.appendChild(el('p', 'note', small));
    if (large) foot.append(el('strong', '', large));
  }

  async function printView() {
    document.documentElement.classList.add('print');
    document.body.append(el('p', 'hint', 'Press Ctrl+P and choose Save as PDF.'));
    for (let s = 0; s <= LAST; s++) {
      const b = lastBeat(s), world = DECK[s].beats[b].world;
      const page = el('section', 'page frame'), footer = page.appendChild(el('div', 'chrome foots'));
      footer.append(el('span', '', DECK[s].part || ''), el('span', '', `${s + 1} / ${DECK.length}`));
      document.body.append(page);
      const pay = page.appendChild(el('div', 'chrome money'));
      payment(pay, DECK[s].beats[b], 1e4, -99);
      wire(page.appendChild(el('div', 'wire')), s, 1, s >= RUKO && s < WAKE);
      const composed = window.PAGES[DECK[s].id];
      if (composed) { await compose(page, DECK[s], composed); continue; }
      lines = build(standing(s, b), page);
      cues = row(world).cues.map(([at, name]) => ({ at, name }));
      rate = 1;
      const settled = row(world).settle;
      schedule(settled);
      for (const line of lines) paint(line, 1e4);
      const labels = () => { for (const line of lines) if (line.opt.xy) place(line, page); };
      if (!W) { labels(); continue; }
      W.goto(world, { instant: true });
      for (let pass = 0; pass < 3; pass++) { // the camera first, then the words, then the dark under them
        W.frame({ time: WORLD0 + settled, dt: 0, w: 1280, h: 720, dpr: 1.5, darks: darks(page), reduced: false, frozenAt: settled });
        labels();
        for (const line of lines) paint(line, 1e4);
      }
      page.prepend(await still());
    }
    window.__deck.printed = DECK.length;
  }

  /* ---------- start ---------- */

  window.__deck = {
    ready: 0, t: 0, timings,
    get at() { return slide < 0 ? 'hold' : `${DECK[slide].id}.${beat + 1}`; },
    get slide() { return slide + 1; },
    get beat() { return beat + 1; },
    get done() { return ended(); },
    get paused() { return paused; },
    get gl() { return !!W; },
    get scale() { return W?.scale ?? 1; },
    get level() { return W?.level ?? 'plain'; },
    get warming() { return !!todo; },
    get sound() { return sound; },
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (W) fallBack('the graphics chip was lost'); });
  // a projector or a sleeping laptop can drop the GPU: show the plain view, then reload on the same step
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  (async () => {
    const quick = !STILL && !query.has('print');
    document.querySelector('.first').remove(); // the words of index.html have done their work
    if (quick) {
      loaded(0.4);
      build([['line', window.HOLD_NOTE], ['hold', '\u00a0']].map(spec => ({ spec, zone: 'hold', fresh: true })), words); // something to read while the city loads
    }
    const fonts = Promise.all(FACES.map(f => document.fonts.load(f, 'aक₹'))).catch(() => {});
    // let the loading line paint first; then the world starts its shaders, which compile while the fonts still come
    await Promise.race([new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))), new Promise(done => setTimeout(done, 90))]);
    if (!query.has('nogl')) {
      try { W = window.createWorld(canvas); }
      catch (err) { fallBack(err.message); }
    }
    if (quick) loaded(0.7);
    // the letters are measured, and the world paints with them. If the fonts do not come in time, all goes on without them
    let late = true;
    await Promise.race([fonts.then(() => { late = false; }), new Promise(r => setTimeout(r, quick ? 1200 : 4000))]);
    if (late) fonts.then(() => relay());
    if (W && ['full', 'light', 'still'].includes(QUALITY)) W.setLevel(QUALITY);
    else if (W && quick) {
      try { W.measure({ w: vw, h: vh, dpr: devicePixelRatio || 1 }); }
      catch (err) { fallBack(err.message); }
    }
    document.body.classList.toggle('nogl', !W);
    if (query.has('print')) { $('preparing').remove(); return printView(); }
    if (W && quick) prepare();
    $('preparing').remove();
    sound = window.Sound?.();
    listen();
    jump();
    raf = requestAnimationFrame(frame);
  })();
})();
