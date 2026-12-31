// createWorld(canvas): the world. Owns the clocks, the camera, the dissolves between steps,
// the quality levels, and the contract the text layer uses (docs/CUES.md).
'use strict';
window.createWorld = function (canvas) {
  const W = window.WorldGL(canvas), { gl, M } = W;
  const Sets = window.WorldSets(W), STEPS = window.WorldSteps(W, Sets);
  for (const program of [...Sets.first, ...W.firsts]) program.begin(); // these compile side by side; the rest follow while the first picture stands
  const table = window.WORLD_TABLE;
  const index = id => Math.max(0, table.findIndex(r => r.id === id));
  const cueAt = (i, name) => table[i].cues.find(c => c[1] === name)?.[0];
  const RUKO = index('ruko.1'), FREEZE = cueAt(RUKO, 'freeze'), WAKE = window.WORLD_WAKE;

  let scene = null, held = null, w = 0, h = 0;
  let at = 0, t = 0, clock = 0, entered = 0, live = 0, ceiling = 1, fixedScale = false;
  // the rain-wipe between beats: `held` keeps the last picture actually drawn, so any beat can follow any other
  let wipe = 0, wiped = 0, wipeKind = 0, fresh = false, kept = false, drain = 0, heldDrain = 0, seen = { names: new Map(), vp: null, css: [1, 1] };

  /* ---------- quality: full, light, still. It is measured once before the first press, and may only step down afterwards ---------- */
  const LEVELS = ['full', 'light', 'still'];
  let level = 'full', auto = 1, top = 9, slow = 0, fast = 0, spent = 0, counted = 0, tried = null, paced = false;
  function setLevel(next, scale = next === 'full' ? 1 : next === 'light' ? 0.8 : auto) {
    level = next; auto = scale; top = 9; slow = fast = spent = counted = 0; tried = null;
    W.lite.on = next === 'light' || next === 'still' && soft;
  }
  const info = gl.getExtension('WEBGL_debug_renderer_info'), chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  let soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip); // no graphics chip at all: the processor draws
  /** keeps the pace: resolution first, then the next level. A screen that is simply slow (30 a second to save power) is left alone */
  function pace(dt) {
    if (!(dt > 0) || dt > 0.25) return;
    spent += dt; counted++;
    if (dt > 0.0195) { slow += Math.min(5, dt/0.02); fast = 0; } else { fast++; slow = Math.max(0, slow - 1); }
    if (tried && counted >= 40) {
      if (spent/counted > tried.mean*0.9 && ++tried.vain >= 2) { paced = true; level = tried.level; W.lite.on = level === 'light'; auto = tried.auto; }
      tried.done = true;
    }
    if (slow > 45 && counted > 12 && (!tried || tried.done)) {
      const mean = spent/counted, floor = level === 'full' ? 0.55 : 0.5, first = tried ?? { level, auto, vain: 0 };
      if (auto > floor + 0.01) { top = auto - 0.01; auto = Math.max(floor, Math.min(auto - 0.12, auto*Math.sqrt(0.015/mean))); }
      else if (mean > (level === 'full' ? 0.024 : 0.045)) { const to = LEVELS[LEVELS.indexOf(level) + 1]; setLevel(to); }
      tried = { ...first, mean, done: false };
      slow = spent = counted = 0;
    }
    if (fast > 240) { if (auto + 0.10 < Math.min(top, 1.005)) auto = Math.min(1, auto + 0.10); fast = 0; tried = null; }
  }

  function targets(cw, ch) {
    if (cw === w && ch === h) return;
    w = cw; h = ch;
    scene?.dispose(); held?.dispose();
    scene = W.target(w, h, { depth: true }); held = W.target(w, h, { depth: true });
    fresh = kept = false;
  }

  /** draw step i at time `when` (world clock `T`) into a target; returns what the step asked for */
  function stage(target, i, when, T, L, warming = false) {
    target.bind();
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const row = table[i], stopped = row.stopped;
    W.lamps.uLamp.fill(0); W.lamps.uLampC.fill(0);
    let lamps = 0;
    const S = {
      /** T: the clock of the rain and the code, which stands still after रुको. L: the clock of what stays alive (lamps, the drifting camera) */
      t: when, T, L, stopped, warming, tall: 1, names: new Map(), post: { drain: stopped ? 1 : 0, black: 0, glow: 1, vig: 0.55 }, cam: null,
      /** eye, look-at, vertical field of view at 16:9; lens shift in half-screens keeps verticals straight */
      camera(eye, look, fov = 40, { shx = 0, shy = 0, roll = 0, drift = 1, near = 0.1, far = 2500 } = {}) {
        const aspect = target.w/target.h;
        if (stopped && drift) {                          // walking inside a photograph: slow, no tremor, about the point we look at
          const reach = Math.hypot(eye[0] - look[0], eye[1] - look[1], eye[2] - look[2])*drift;
          eye = [eye[0] + reach*0.034*Math.sin(L*0.21), eye[1] + reach*0.012*Math.sin(L*0.16), eye[2]];
        }
        this.tall = Math.max(1, (16/9)/aspect);          // how much more height than 16:9 the frame has
        const f = aspect < 16/9 ? 2*Math.atan(Math.tan(fov*Math.PI/360)*(16/9)/aspect)*180/Math.PI : fov;
        const view = M.look(eye, look, roll), proj = M.persp(f, aspect, shx, shy, near, far);
        this.cam = { view, proj, vp: M.mul(proj, view), eye, res: [target.w, target.h], quality: auto };
      },
      bind() { target.bind(); },
      name(n, p) { this.names.set(n, p); },
      /** a light in the scene, at most three: set them before drawing what they fall on */
      lamp(p, reach, colour, k = 1) { if (lamps < 3 && k > 0) { W.lamps.uLamp.set([...p, reach], lamps*4); W.lamps.uLampC.set(colour.map(v => v*k), lamps*3); lamps++; } },
    };
    STEPS[table[i].id].draw(when, S);
    return S;
  }
  // ruko.2: time runs backwards, slowing into perfect stillness. impact.2: it stands, then slams back faster than it left
  const rewound = t => { const x = Math.max(0, Math.min(1, (t - 0.35)/1.9)); return 3.6*(1 - Math.pow(1 - x, 2.6)); };
  const woken = t => { const s = Math.max(0, t - WAKE); return s + 2.6*(1 - Math.exp(-s*2.4)); };
  const worldTime = (i, when) => {                       // the clock the rain and the code run on
    const id = table[i].id;
    if (id === 'ruko.2') return RUKO*10 + FREEZE - rewound(when);
    if (table[i].stopped) return RUKO*10 + FREEZE - rewound(9);
    if (id === 'impact.2') return i*10 + woken(when);
    return i*10 + (i === RUKO ? Math.min(when, FREEZE) : when);
  };
  const pixel = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  let tiny = null;

  return {
    get scale() { return auto*ceiling; },
    get level() { return level; },
    get chip() { return chip; },
    get soft() { return soft; },
    /** play a step from its start, or (instant) show how it ends; either way the last picture dissolves into it */
    goto(id, { instant } = {}) {
      const to = index(id), natural = to === at + 1;
      if (fresh) { [scene, held] = [held, scene]; heldDrain = drain; kept = true; fresh = false; }
      wipe = !kept ? 0 : instant ? 0.5 : STEPS[id].wipe || (natural || to === at ? 0 : 0.8);
      // inside the stopped world nothing falls, so pictures only dissolve; the green comes back when the power does
      wipeKind = instant || (table[to].stopped && table[at].stopped) || id === 'impact.2' || id === 'ruko.2' ? 1 : 0;
      entered = clock;
      wiped = 0; slow = spent = counted = 0;
      at = to; t = instant ? table[to].settle : 0;
    },
    /** rate: how fast the step plays; pause: the step stands still while the rain and code keep moving; busy: other work is slowing the page, so do not judge its pace */
    frame({ dt = 0, w: cw, h: ch, dpr = 1, darks = [], reduced = false, frozenAt = null, rate = 1, pause = false, busy = false }) {
      const density = Math.min(dpr, 1.5);
      const fullW = Math.round(cw*density), fullH = Math.round(ch*density);
      if (canvas.width !== fullW || canvas.height !== fullH) { canvas.width = fullW; canvas.height = fullH; }
      const row = table[at], end = row.settle;
      if (frozenAt == null && !fixedScale && !paced && !busy && level !== 'still') pace(dt);
      targets(Math.round(fullW*auto*ceiling), Math.round(fullH*auto*ceiling));
      if (frozenAt != null) t = frozenAt; else if (!pause) t += dt*rate;
      const when = reduced ? Math.max(t, end) : t;       // reduced motion: the end state, faded in
      if (frozenAt != null) clock = worldTime(at, when);
      else if (row.id === 'ruko.2') clock = entered - rewound(when);
      else if (row.id === 'impact.2') clock = entered + woken(when);
      else if (!(row.stopped || (at === RUKO && t >= FREEZE) || reduced)) clock += dt;
      live = frozenAt != null ? when : live + dt;
      wiped = frozenAt ?? wiped + dt;

      const length = reduced ? 0.8 : wipe;
      const mix = length && kept ? Math.min(1, wiped/length) : 1;
      const S = stage(scene, at, when, clock, row.stopped ? t : live);
      fresh = true;
      drain = S.post.drain;
      seen = { names: S.names, vp: S.cam?.vp, css: [cw, ch] };
      // रुको hangs in the gap of the wire: a dark there would eat the ends it joins
      const hush = S.post.hush, holes = row.id === 'ruko.1' ? [] : hush?.a > 0 ? [{ x: hush.x*cw, y: hush.y*ch, w: hush.w*cw, h: hush.h*ch, a: hush.a }, ...darks] : darks;
      W.post(scene, { res: density, time: clock, width: fullW, height: fullH, ...S.post, black: S.post.black, darks: holes, soft: S.post.soft,
        mix, old: mix < 1 ? held.tex[0] : null, oldDrain: heldDrain, wipe: !(wipeKind || reduced) });
    },
    /** everything still to be made, as small jobs: compile, paint, build, and draw each step once, small and out of sight */
    jobs(ids) {
      const waiting = [...W.programs].filter(p => !p.spare), draw = (id, part) => () => { tiny ??= W.target(160, 90, { depth: true }); const i = index(id), was = { uLamp: W.lamps.uLamp.slice(), uLampC: W.lamps.uLampC.slice() }; stage(tiny, i, table[i].settle*part, worldTime(i, table[i].settle*part), 1, true); W.lamps.uLamp.set(was.uLamp); W.lamps.uLampC.set(was.uLampC); gl.flush(); };
      return { paint: Sets.chores(), ready: () => { while (waiting.length && waiting[0].done()) waiting.shift(); return !waiting.length; }, draw: ids.flatMap(id => [0.15, 0.55, 1].map(part => draw(id, part))) };
    },
    /** how long the first picture takes at its true size, and from that the level to start with */
    measure({ w: cw, h: ch, dpr }) {
      W.hurry = W.bare = true;
      if (soft) return setLevel('still', 1);
      const density = Math.min(dpr, 1.5), i = 0, one = W.target(Math.round(cw*density), Math.round(ch*density), { depth: true });
      const time = () => { const began = performance.now(); stage(one, i, table[i].settle, 1, 1); wait(); return performance.now() - began; };
      time(); let cost = time(); if (cost > 14) cost = Math.min(cost, time());
      one.dispose();
      if (cost > 14) { const scale = Math.sqrt(14/cost); if (scale > 0.55) setLevel('full', scale); else if (cost < 160) setLevel('light', Math.max(0.5, Math.min(1, Math.sqrt(28/cost)))); else { soft = cost > 700; setLevel('still', soft ? 0.5 : 1); } }
      return cost;
    },
    setLevel(next) { setLevel(next); paced = true; }, // forced, for tests
    cues: id => table[index(id)].cues.map(([time, name]) => ({ at: time, name })),
    settled: id => table[index(id)].settle,
    project(name) {
      const p = seen.names.get(name), m = seen.vp;
      if (!p || !m) return { x: 0, y: 0, visible: false };
      const cw = m[3]*p[0] + m[7]*p[1] + m[11]*p[2] + m[15];
      if (cw < 0.05) return { x: 0, y: 0, visible: false };
      const x = (m[0]*p[0] + m[4]*p[1] + m[8]*p[2] + m[12])/cw, y = (m[1]*p[0] + m[5]*p[1] + m[9]*p[2] + m[13])/cw;
      return { x: (x*0.5 + 0.5)*seen.css[0], y: (0.5 - y*0.5)*seen.css[1], visible: Math.abs(x) < 1.05 && Math.abs(y) < 1.05 };
    },
    tension() {
      const keys = table[at].tension;
      if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) {
        const [b, v] = keys[i], [a, u] = keys[i - 1];
        if (t <= b) return u + (v - u)*(t - a)/Math.max(1e-6, b - a);
      }
      return keys[keys.length - 1][1];
    },
    setQuality(s, hold) { ceiling = Math.max(0.5, Math.min(1, s)); if (hold) auto = 1; fixedScale = !!hold; }, // hold: for timing
  };
};
