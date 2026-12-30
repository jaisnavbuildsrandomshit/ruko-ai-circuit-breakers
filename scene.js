// createWorld(canvas): the world. Owns the clocks, the camera, the dissolves between steps,
// the automatic resolution, and the contract the text layer uses (docs/CUES.md).
'use strict';
window.createWorld = function (canvas) {
  const W = window.WorldGL(canvas), { gl, M } = W;
  const Thing = window.WorldThing(W), Sets = window.WorldSets(W, Thing), STEPS = window.WorldSteps(W, Thing, Sets);
  const table = window.WORLD_TABLE;
  const index = id => Math.max(0, table.findIndex(r => r.id === id));
  const cueAt = (i, name) => table[i].cues.find(c => c[1] === name)?.[0];
  const RUKO = index('ruko.1'), FREEZE = cueAt(RUKO, 'freeze');

  let scene = null, held = null, w = 0, h = 0;
  let at = 0, t = 0, clock = 0, auto = 1, ceiling = 1, fixedScale = false, slow = 0, fast = 0;
  // the rain-wipe between beats: `held` keeps the last picture actually drawn, so any beat can follow any other
  let wipe = 0, wiped = 0, wipeKind = 0, fresh = false, kept = false, drain = 0, heldDrain = 0, seen = { names: new Map(), vp: null, css: [1, 1] };

  function targets(cw, ch) {
    if (cw === w && ch === h) return;
    w = cw; h = ch;
    scene?.dispose(); held?.dispose();
    scene = W.target(w, h, { depth: true }); held = W.target(w, h, { depth: true });
    fresh = kept = false;
  }

  /** draw step i at time `when` (world clock `T`) into a target; returns what the step asked for */
  function stage(target, i, when, T) {
    target.bind();
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const S = {
      t: when, T, names: new Map(), post: { drain: 0, black: 0, glow: 1, vig: 0.55 }, cam: null,
      /** eye, look-at, vertical field of view at 16:9; lens shift in half-screens keeps verticals straight */
      camera(eye, look, fov = 40, { shx = 0, shy = 0, roll = 0 } = {}) {
        const aspect = target.w/target.h;
        const f = aspect < 16/9 ? 2*Math.atan(Math.tan(fov*Math.PI/360)*(16/9)/aspect)*180/Math.PI : fov;
        const view = M.look(eye, look, roll), proj = M.persp(f, aspect, shx, shy);
        this.cam = { view, proj, vp: M.mul(proj, view), eye, res: [target.w, target.h], quality: auto };
      },
      bind() { target.bind(); },
      name(n, p) { this.names.set(n, p); },
    };
    STEPS[table[i].id].draw(when, S);
    return S;
  }
  const worldTime = (i, when) => {                       // the clock the rain and the code run on
    if (table[i].id === 'ruko.2') return RUKO*10 + FREEZE;
    return i*10 + (i === RUKO ? Math.min(when, FREEZE) : when);
  };

  return {
    get scale() { return auto*ceiling; },
    /** play a step from its start, or (instant) show how it ends; either way the last picture dissolves into it */
    goto(id, { instant } = {}) {
      const to = index(id), natural = to === at + 1;
      if (fresh) { [scene, held] = [held, scene]; heldDrain = drain; kept = true; fresh = false; }
      wipe = !kept ? 0 : instant ? 0.5 : STEPS[id].wipe || (natural || to === at ? 0 : 0.8);
      wipeKind = instant ? 1 : 0;
      wiped = 0; slow = 0;
      at = to; t = instant ? table[to].settle : 0;
    },
    /** rate: how fast the step plays; pause: the step stands still while the rain and code keep moving */
    frame({ dt = 0, w: cw, h: ch, dpr = 1, darks = [], reduced = false, frozenAt = null, rate = 1, pause = false }) {
      const density = Math.min(dpr, 1.5);
      const fullW = Math.round(cw*density), fullH = Math.round(ch*density);
      if (canvas.width !== fullW || canvas.height !== fullH) { canvas.width = fullW; canvas.height = fullH; }
      const row = table[at], end = row.settle;
      if (frozenAt == null && !fixedScale) {
        // drop resolution when frames stay slow; come back slowly
        if (dt > 0.0195) { slow++; fast = 0; } else if (dt > 0) { fast++; slow = Math.max(0, slow - 1); }
        if (slow > 45) { auto = Math.max(0.55, auto - 0.12); slow = 0; }
        if (fast > 240) { auto = Math.min(1, auto + 0.10); fast = 0; }
      }
      targets(Math.round(fullW*auto*ceiling), Math.round(fullH*auto*ceiling));
      if (frozenAt != null) t = frozenAt; else if (!pause) t += dt*rate;
      const when = reduced ? Math.max(t, end) : t;       // reduced motion: the end state, faded in
      if (frozenAt != null) clock = worldTime(at, when);
      else if (!(row.id === 'ruko.2' || (at === RUKO && t >= FREEZE) || reduced)) clock += dt;
      wiped = frozenAt ?? wiped + dt;

      const length = reduced ? 0.8 : wipe;
      const mix = length && kept ? Math.min(1, wiped/length) : 1;
      const S = stage(scene, at, when, clock);
      fresh = true;
      drain = S.post.drain;
      seen = { names: S.names, vp: S.cam?.vp, css: [cw, ch] };
      // at the freeze the word lies over its mouth; a full dark there would erase the face
      const holes = row.id === 'ruko.1' ? darks.map(d => ({ ...d, a: (d.a ?? 1)*0.7 })) : darks;   // the word lies across its mouth
      W.post(scene, { res: density, time: clock, width: fullW, height: fullH, ...S.post, black: S.post.black, darks: holes,
        mix, old: mix < 1 ? held.tex[0] : null, oldDrain: heldDrain, wipe: !(wipeKind || reduced) });
    },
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
