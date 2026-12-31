// The film: one city, laid along one straight line, and the wire that runs through it.
// Each step is a pure function of seconds since it began (t). S.camera() first, then draw.
// Story motion runs on t. S.T is the world clock of the rain (it stops on the freeze), S.L the clock of what stays alive.
// Metres: a person is 1.7, the street is 40 wide, the wire hangs at WIRE_Y. We always travel toward -z, or to the right.
'use strict';
window.WorldSteps = function (W, Sets) {
  const { M } = W;
  const INK = [0.09, 0.56, 0.29], PALE = [0.70, 0.93, 0.80], BONE = [0.93, 0.90, 0.83], WARM = [1.0, 0.62, 0.27], RED = [1.0, 0.06, 0.04];
  const GLOW = [0.42, 1.0, 0.67], SICK = [0.80, 0.92, 0.84];          // the phosphor of every screen; the white of cases.2
  const clamp = x => Math.max(0, Math.min(1, x));
  const ramp = (t, a, b) => { const x = clamp((t - a)/(b - a)); return x*x*(3 - 2*x); };
  const ease = x => { x = clamp(x); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2; };
  const out = x => 1 - Math.pow(1 - clamp(x), 3);
  const lerp = (a, b, k) => a + (b - a)*k;
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const mul = (c, k) => c.map(v => v*k);
  const hash = n => { const x = Math.sin(n*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
  /** what every screen in the city is playing, as light: hard cuts on the same instant everywhere, a breath between them */
  const reel = t => { const k = t*1.15, i = Math.floor(k); return 0.70 + 0.50*hash(i*3.1) + 0.05*Math.sin(k*9); };

  /* ---------- building with boxes ---------- */
  const box = (o, c, h, kind = 0, { seed = 0, cell = [2.05, 3], e = [1, 1, 1, 1], yaw = 0, pitch = 0 } = {}) => { o.push(...c, ...h, seed, kind, ...cell, ...e, yaw, pitch); return o; };
  const light = (o, c, h, colour, k = 1, r = {}) => box(o, c, h, 3, { e: [...colour, k], ...r });
  const keptBoxes = new Map();
  const once = (key, make) => { if (!keptBoxes.has(key)) { const d = [], drums = []; make(d, drums); keptBoxes.set(key, Sets.keepBoxes(d, drums)); } return keptBoxes.get(key); };

  /** for a camera that looks straight ahead: the point `dist` in front of it that stands at pixel (px, py) of a 1920 x 1080 frame */
  const pixel = (S, px, py, dist) => { const { proj: p, eye: e } = S.cam; return [e[0] + (px/960 - 1 + p[8])/p[0]*dist, e[1] + (1 - py/540 + p[9])/p[5]*dist, e[2] - dist]; };

  /** the point that stands at (fx, fy) of the frame, `dist` in front of any camera */
  const framed = (S, fx, fy, dist) => { const { view: v, proj: p, eye: e } = S.cam, a = (fx*2 - 1 + p[8])/p[0]*dist, b = (1 - fy*2 + p[9])/p[5]*dist; return [0, 1, 2].map(i => e[i] + v[i*4]*a + v[i*4 + 1]*b - v[i*4 + 2]*dist); };

  const WIRE_Y = 9, WIRE_X = 5.2;

  /* ---------- what makes it an Indian street ---------- */
  const PLASTER = [[1.25, 1.02, 0.86], [1.05, 1.18, 1.22], [1.28, 0.98, 0.92], [1.12, 1.16, 0.90], [1.02, 1.02, 1.02], [0.90, 1.08, 1.05]];      // limewash, faded by many monsoons
  const PAINT = [[0.55, 0.10, 0.08], [0.08, 0.22, 0.42], [0.08, 0.32, 0.20], [0.50, 0.34, 0.06], [0.30, 0.10, 0.28]];
  const CLOTH = [[1.6, 0.7, 0.5], [0.6, 1.0, 1.6], [1.7, 1.5, 1.2], [1.5, 1.2, 0.4], [0.7, 1.4, 1.0], [1.5, 0.6, 1.0]];
  const pick = (list, n) => list[Math.floor(hash(n)*list.length)];
  /** a straight bar between two points */
  const bar = (d, a, b, thick, kind = 2, o = {}) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...v); return box(d, lerp3(a, b, 0.5), [thick, thick, l/2 + thick*0.5], kind, { yaw: Math.atan2(v[0], v[2]), pitch: -Math.asin(v[1]/l), ...o }); };
  /** a dead cable hanging between two points */
  const slack = (d, a, b, drop, thick, n = 5) => { const f = u => { const q = lerp3(a, b, u); q[1] -= 4*drop*u*(1 - u); return q; }; for (let i = 0; i < n; i++) bar(d, f(i/n), f((i + 1)/n), thick, 5, { e: [0.10, 0.10, 0.11, 1] }); };
  /** a water tank: black, ribbed, on a stand of four legs or straight on the roof */
  function tank(d, drums, x, y, z, k, id) {
    const leg = hash(id + 1) > 0.4 ? 0.9*k : 0.12;
    if (leg > 0.2) { for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(d, [x + a*0.6*k, y + leg/2, z + b*0.6*k], [0.07*k, leg/2, 0.07*k], 0, { seed: id }); }
    box(d, [x, y + leg, z], [0.85*k, 0.06*k, 0.85*k], 0, { seed: id });
    const o = { seed: id, e: [0.26, 0.27, 0.29, 1] };
    box(drums, [x, y + leg + 0.95*k, z], [0.80*k, 0.88*k, 0.80*k], 6, o); box(drums, [x, y + leg + 1.92*k, z], [0.55*k, 0.10*k, 0.55*k], 5, o); box(drums, [x, y + leg + 2.08*k, z], [0.24*k, 0.09*k, 0.24*k], 5, o);
  }
  /** what every roof here carries: a stair-head room, tanks, a dish, a line of washing. full: near enough to see it all */
  function roof(d, drums, x, y, z, w, l, id, full = true) {
    const s = hash(id) > 0.5 ? 1 : -1, tint = pick(PLASTER, id + 4), hx = x + s*w*0.45, hz = z - l*0.35;
    box(d, [hx, y + 1.35, hz], [Math.min(2.0, w*0.4), 1.35, Math.min(2.4, l*0.4)], 5, { seed: id, e: [...tint, 0.9] }); box(d, [hx, y + 2.8, hz], [Math.min(2.3, w*0.45), 0.10, Math.min(2.7, l*0.45)], 0, { seed: id });
    const n = w > 9 ? 3 : hash(id + 2) > 0.5 ? 2 : 1, k = w > 9 ? 1.7 : 1.05;
    for (let i = 0; i < n; i++) tank(d, drums, x - s*w*(0.55 - i*0.30), y, z + l*(hash(id + 7) - 0.35)*0.8, k*(0.85 + 0.3*hash(id + i)), id + i);
    if (!full) return;
    for (const [cx, cz, a, b] of [[0, l, w, 0.1], [0, -l, w, 0.1], [w, 0, 0.1, l], [-w, 0, 0.1, l]]) box(d, [x + cx, y + 0.45, z + cz], [a, 0.45, b], 5, { seed: id, e: [...tint, 0.85] });      // the parapet
    if (hash(id + 11) > 0.35) { const q = [x + w*0.7*(hash(id + 12) - 0.5), y + 1.0, z + l*0.8]; box(d, [q[0], y + 0.8, q[2]], [0.04, 0.8, 0.04], 2, { seed: id }); box(drums, [q[0], y + 1.7, q[2] + 0.12], [0.45, 0.05, 0.45], 5, { seed: id, pitch: 1.0, yaw: 0.5*(hash(id + 13) - 0.5), e: [1.6, 1.65, 1.7, 1] }); }
    if (hash(id + 14) > 0.4) washing(d, [x - w*0.8, y + 1.9, z + l*0.45], [x + w*0.8, y + 1.9, z + l*0.45], id);
  }
  function washing(d, a, b, id, poles = true) {
    if (poles) for (const p of [a, b]) box(d, [p[0], p[1] - 0.95, p[2]], [0.035, 0.98, 0.035], 2, { seed: id });
    bar(d, a, b, 0.012); const l = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let u = 0.35/l; u < 1 - 0.4/l; u += (0.55 + 0.6*hash(id + u*31))/l) { const h = 0.28 + 0.5*hash(id + u*57), p = lerp3(a, b, u); box(d, [p[0], p[1] - h, p[2]], [0.20 + 0.22*hash(id + u*77), h, 0.012], 5, { seed: id + u, yaw, e: [...pick(CLOTH, id + u*91), 0.8] }); }
  }
  /** an old block at the edge of the street: a shuttered shop below, galleries above, an extra floor somebody added */
  const FLOOR = 3.1, SHOP = 3.5;
  const OLD = [];
  for (const side of [-1, 1]) for (let z = 58, i = 0; z > -1100; i++) {
    const id = 4000 + (side + 1)*500 + i, l = 4.4 + 3.2*hash(id), floors = Math.min(z > -4 && side < 0 ? 2 : 9, 2 + Math.floor(5*hash(id + 1)) + (hash(id + 2) > 0.85 ? 2 : 0));
    if (hash(id + 3) > 0.13) OLD.push({ id, i, side, x: side*18.4, z: z - l, w: 3.5, l, floors }); else OLD.push({ id, i, side, x: side*18.4, z: z - l, w: 3.5, l, floors: 0 });
    z -= 2*l + 0.15 + (hash(id + 5) > 0.7 ? 1.6 : 0);
  }
  const TREES = OLD.filter(b => !b.floors && b.z < 26 && b.z > -330).map((b, i) => [b.side*13.2, 0, b.z, 11 + 4*hash(b.id), 11.5 + 3.5*hash(b.id + 1), 2 + i % 2]);
  /** a board with a word on it; facing: -1 toward the camera that comes down the street, else a side */
  const board = (d, c, h, n, id, { yaw = 0, on = 0.5 } = {}) => box(d, c, [...h, 0.05], 20 + n, { seed: id, yaw, e: [...pick(PAINT, id), on] });
  const TRIM = [], TRIM_DRUMS = [];                              // what hangs on the blocks: too small for the wet road to mirror
  const town = () => once('town', d => {
    for (const { id, i, side: s, x, z, w, l, floors } of OLD) {
      const near = z > -170, face = x - s*w, f = TRIM, tint = pick(PLASTER, id + 6);                       // the wall on the street
      if (!floors) { box(d, [x, 1.3, z], [0.14, 1.3, l], 5, { seed: id, e: [...tint, 1] }); if (hash(id + 8) > 0.5) board(d, [x - s*0.22, 1.35, z], [2.1, 0.55], 15, id, { yaw: -s*Math.PI/2, on: 0.10 }); continue; }
      const h = floors*FLOOR/2, top = SHOP + 2*h, extra = hash(id + 9) > 0.55;
      box(d, [x, SHOP + h, z], [w, h, l], 1.25, { seed: id, cell: [2.2, FLOOR], e: [...tint, 1.05] });
      box(d, [x + s*0.5, SHOP/2, z], [w - 0.5, SHOP/2, l], 5, { seed: id + 0.2, e: [...tint, 0.8] });
      const bays = Math.max(1, Math.round(2*l/3.4)), bw = l/bays;
      for (let b = 0; b < bays; b++) {
        const bz = z - l + (2*b + 1)*bw, n = (i*5 + b*4 + (s > 0 ? 7 : 0)) % 15, lit = hash(id + b*7);
        box(d, [face + s*0.5, 1.45, bz], [0.06, 1.45, bw - 0.28], 6, { seed: id + b, e: [...lerp3([0.9, 0.95, 1.0], mul(pick(PAINT, id + b), 2.4), 0.5), 1] });                       // its shutter, down
        if (near && lit > 0.55) board(d, [face - s*0.10, SHOP - 0.42, bz], [bw - 0.35, 0.40], n, id + b, { yaw: -s*Math.PI/2, on: lit > 0.80 ? 0.55 : 0.12 });
        if (near && hash(id + b*11) > 0.74) board(d, [face - s*1.05, SHOP + 0.9 + 0.8*hash(id + b), bz + bw*0.8], [0.95, 0.40], (n + 5) % 15, id + b + 9, { on: hash(id + b*13) > 0.55 ? 0.6 : 0.14 });      // one that hangs out over the pavement
      }
      box(f, [face - s*0.7, SHOP + 0.02, z], [0.75, 0.05, l], 6, { seed: id + 0.4, e: [0.8, 0.85, 0.9, 1] });                                      // a tin awning
      for (let k = 1; k < floors; k++) {                         // the galleries
        const y = SHOP + k*FLOOR; box(f, [face - s*0.55, y, z], [0.58, 0.09, l - 0.1], 0, { seed: id + k });
        if (!near) continue;
        if (hash(id + k*17) > 0.35) { box(f, [face - s*1.08, y + 0.95, z], [0.03, 0.03, l - 0.1], 2, { seed: id + k }); for (let q = -l + 0.2; q < l; q += 0.62) box(f, [face - s*1.08, y + 0.5, z + q], [0.022, 0.46, 0.022], 2, { seed: id + q }); }
        else box(f, [face - s*1.08, y + 0.52, z], [0.06, 0.45, l - 0.1], 5, { seed: id + k, e: [...tint, 0.95] });
        if (hash(id + k*19) > 0.45) washing(f, [face - s*1.18, y + 2.1, z - l + 0.5], [face - s*1.18, y + 2.1, z + l*0.4], id + k, false);
        if (hash(id + k*23) > 0.5) box(f, [face - s*0.30, y + 2.35, z + l*0.7], [0.28, 0.27, 0.42], 5, { seed: id + k, e: [1.5, 1.5, 1.45, 1] });                            // an air conditioner
      }
      if (near && z > -200) for (let k = 0; k < floors; k++) if (hash(id + k*29) > 0.55) box(f, [x + s*(1.6*hash(id + k) - 0.8), SHOP + k*FLOOR + 0.55, z + l + 0.24], [0.42, 0.27, 0.26], 5, { seed: id + k, e: [1.5, 1.5, 1.45, 1] });
      if (extra) { box(d, [x + s*0.8, top + 1.4, z - l*0.2], [w - 0.9, 1.4, l*0.62], 1.25, { seed: id + 0.6, cell: [2.2, 2.8], e: [...pick(PLASTER, id + 21), 1] }); }
      roof(f, TRIM_DRUMS, x, top, z + (extra ? l*0.55 : 0), w, extra ? l*0.45 : l, id, near);
      for (const a of [-1, 1]) if (near && !extra) for (const q of [-0.6, 0.6]) box(f, [x + a*(w - 0.3), top + 1.2, z + q*l], [0.05, 1.2, 0.05], 2, { seed: id });    // bars left standing for the next floor
    }
  });
  const trim = () => (town(), once('trim', (d, drums) => { for (const v of TRIM) d.push(v); for (const v of TRIM_DRUMS) drums.push(v); }));
  /** what stands on the ground: a tea stall with its shutter down, an auto-rickshaw, a handcart; and the big towers' own washing and boxes */
  function auto(d, drums, x, z, turn, id) {
    const c = Math.cos(turn), k = Math.sin(turn), at = (a, b, e) => [x + a*c + e*k, b, z + e*c - a*k], put = (p, h, e, o = {}) => box(d, at(...p), h, 5, { seed: id, yaw: turn, e: [...e, 1], ...o });
    const BLACK = [0.42, 0.43, 0.46], YELLOW = [1.9, 1.30, 0.22], CREAM = [1.7, 1.6, 1.35], SEAT = [0.75, 0.20, 0.16];
    put([0, 0.44, -0.20], [0.66, 0.10, 1.08], YELLOW); put([0, 0.74, -0.92], [0.67, 0.24, 0.40], YELLOW); put([0, 0.76, 0.80], [0.46, 0.34, 0.09], YELLOW, { pitch: -0.22 }); put([0, 0.44, 1.12], [0.15, 0.05, 0.30], YELLOW, { pitch: 0.25 });      // floor, tail, the narrow front and its mudguard
    for (const a of [-0.68, 0.68]) { put([a, 0.70, -0.92], [0.012, 0.035, 0.40], CREAM); put([a*0.97, 1.36, -0.96], [0.02, 0.34, 0.34], BLACK); bar(d, at(a*0.68, 1.06, 0.74), at(a*0.86, 1.66, 0.42), 0.028, 5, { e: [...YELLOW, 1] }); bar(d, at(a*0.95, 0.52, 0.30), at(a*0.90, 1.68, 0.16), 0.022, 5, { e: [...BLACK, 1] }); }
    put([0, 1.70, 0.16], [0.61, 0.035, 0.34], BLACK, { pitch: 0.16 }); put([0, 1.755, -0.40], [0.66, 0.04, 0.30], BLACK); put([0, 1.68, -0.96], [0.66, 0.04, 0.34], BLACK, { pitch: -0.26 }); put([0, 1.34, -1.29], [0.65, 0.30, 0.03], BLACK); put([0, 1.62, 0.50], [0.58, 0.045, 0.03], YELLOW);      // the canvas hood, bowed over its frame
    put([0, 0.80, -0.62], [0.58, 0.07, 0.26], SEAT); put([0, 1.08, -0.90], [0.58, 0.24, 0.05], SEAT); put([0, 0.86, 0.22], [0.24, 0.05, 0.20], SEAT); put([0, 1.10, 0.62], [0.36, 0.025, 0.025], BLACK); put([0, 1.09, 0.76], [0.48, 0.03, 0.04], YELLOW);
    light(d, at(0, 0.88, 0.93), [0.085, 0.085, 0.03], [1.0, 0.82, 0.55], 0.55, { yaw: turn }); for (const a of [-0.5, 0.5]) light(d, at(a, 0.80, -1.335), [0.06, 0.035, 0.02], [1.0, 0.10, 0.05], 0.7, { yaw: turn });
    for (const p of [[-0.60, 0.25, -0.86], [0.60, 0.25, -0.86], [0, 0.25, 1.14]]) { box(drums, at(...p), [0.25, 0.06, 0.25], 5, { seed: id, pitch: Math.PI/2, yaw: turn + Math.PI/2, e: [0.16, 0.16, 0.17, 1] }); box(drums, at(p[0] + Math.sign(p[0])*0.02, p[1], p[2]), [0.12, 0.065, 0.12], 5, { seed: id, pitch: Math.PI/2, yaw: turn + Math.PI/2, e: [...CREAM, 1] }); }
  }
  function stall(d, drums, x, z, id) {
    box(d, [x, 0.55, z], [1.15, 0.45, 0.60], 6, { seed: id, e: [0.5, 1.1, 1.3, 1] }); box(d, [x, 1.65, z - 0.45], [1.15, 0.65, 0.05], 6, { seed: id, e: [0.9, 0.95, 1.0, 1] });
    for (const a of [-1.1, 1.1]) for (const b of [-0.55, 0.75]) box(d, [x + a, 1.2, z + b], [0.035, 1.2, 0.035], 2, { seed: id });
    box(d, [x, 2.48, z + 0.1], [1.45, 0.035, 0.95], 6, { seed: id, pitch: 0.14, e: [0.9, 0.95, 1.0, 1] }); board(d, [x, 2.16, z + 0.80], [1.0, 0.27], 2, id, { on: 0.9 });
    box(drums, [x - 0.5, 1.14, z + 0.1], [0.17, 0.14, 0.17], 5, { seed: id, e: [1.8, 1.8, 1.8, 1] }); box(d, [x + 1.9, 0.42, z + 0.4], [0.18, 0.03, 0.75], 5, { seed: id, e: [1.3, 0.9, 0.6, 1] }); for (const b of [-0.6, 0.6]) box(d, [x + 1.9, 0.2, z + 0.4 + b], [0.15, 0.2, 0.03], 5, { seed: id, e: [1.3, 0.9, 0.6, 1] });
  }
  const STANDS = [[-11.2, 9, 0.12, 0], [-11.6, -20, 2.95, 0], [11.2, -10, -0.10, 0], [11.4, -52, 3.0, 0], [-11.3, -74, 0.2, 0], [11.2, -128, 0.1, 0], [-11.4, -150, 3.1, 0], [11.6, 20, 0.05, 0], [-11.6, 1.5, 0, 1], [11.8, -27, 0, 1], [-11.8, -98, 0, 1], [11.8, -178, 0, 1]];
  const clutter = () => once('clutter', (d, drums) => {
    STANDS.forEach(([x, z, turn, kind], i) => kind ? stall(d, drums, x, z, 5200 + i) : auto(d, drums, x, z, turn, 5200 + i));
    for (const { id, x, z, w, d: deep, h, row } of TOWERS) {
      if (row || z < -150) continue;
      const s = Math.sign(x), face = x - s*w, floors = Math.round(2*h/3), tint = pick(PLASTER, id);
      for (const q of [-0.55, 0.45]) for (let f = 2; f < Math.min(floors, 38); f++) {                    // a column of balconies up the street side
        const y = 7 + f*3 + 0.35, bz = z + q*deep; box(d, [face - s*0.65, y, bz], [0.65, 0.08, 2.0], 0, { seed: id + f }); box(d, [face - s*1.24, y + 0.5, bz], [0.05, 0.46, 2.0], 5, { seed: id + f, e: [...tint, 1] });
        if (f < 22 && hash(id + f*7 + q) > 0.6) washing(d, [face - s*1.30, y + 1.7, bz - 1.8], [face - s*1.30, y + 1.7, bz + 1.8], id + f + q, false);
      }
      const cols = Math.round(2*w/2.05); for (let f = 1; f < Math.min(floors, 30); f++) for (let c = 0; c < cols; c++) if (hash(id + f*41 + c*13) > 0.86) box(d, [x - w + (c + 0.5)*2.05, 7 + f*3 + 0.28, z + deep + 0.24], [0.42, 0.26, 0.26], 5, { seed: id + f + c, e: [1.5, 1.5, 1.45, 1] });   // boxes under the windows
    }
  });
  const roofs = () => once('roofs', (d, drums) => { for (const { id, x, z, w, d: deep, h, row } of [...TOWERS].sort((a, b) => Math.sign(a.x) - Math.sign(b.x))) roof(d, drums, x, 2*h + 7, z + deep*0.35, w*0.9, deep*0.5, id, row === 0 && z > -150); });
  /** the city: two walls of the same tower, over and over, and at the end something far too large */
  const TOWERS = [];
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) for (let k = -2; k < 27; k++) {
    const id = (side + 2)*1000 + row*100 + k + 2, tall = row === 0 ? 74 + 66*hash(id) : row === 1 ? 110 + 80*hash(id) : 150 + 120*hash(id);
    TOWERS.push({ id, x: side*(row === 0 ? 37 : 40 + row*50), z: 30 - k*46 - row*19, w: 2.05*(7 + Math.round(3*hash(id + 3))), d: 2.05*8, h: Math.round(tall/3)*3/2, row });
  }
  TOWERS.sort((a, b) => b.z - a.z);
  const MONOLITH = -1180;
  const city = () => once('city', d => {
    for (const { id, x, z, w, d: deep, h, row } of [...TOWERS].sort((a, b) => Math.sign(a.x) - Math.sign(b.x))) {      // one side, then the other, each from near to far
      const s = Math.sign(x), tone = 0.8 + 0.4*hash(id + 9);
      box(d, [x, h + 7, z], [w, h, deep], 1, { seed: id, e: [...pick(PLASTER, id), tone] });
      box(d, [x, 3.5, z], [w - 2.2, 3.5, deep - 2.2], 0, { seed: id + 0.3 });                              // it stands on a dark undercroft
      if (row < 2) for (const a of [-1, 0, 1]) box(d, [x - s*(w - 0.9), 3.5, z + a*(deep - 1.2)], [0.9, 3.5, 1.2], 0, { seed: id + a*0.1 });
      if (row === 1) box(d, [x - s*(w + 1.6), h + 9, z + deep*0.62], [1.7, h + 5, 2.6], 0, { seed: id + 0.5 });             // a windowless shaft on the street side
    }
    for (const z of [-205, -481, -757]) box(d, [0, 44, z], [30, 5.5, 5], 1, { seed: -z, cell: [2.5, 3.6], e: [1, 1, 1, 1] });     // bridges over the street
    for (const s of [-1, 1]) box(d, [s*225, 330, MONOLITH], [212, 330, 60], 1, { seed: 7000 + s, cell: [4.6, 6], e: [1, 1, 1, 1.2] });
    box(d, [0, 420, MONOLITH + 1], [14, 240, 58], 0, { seed: 7003 });
    for (const s of [-1, 1]) { box(d, [s*11.9, 0.09, -500], [3.0, 0.10, 700], 0, { seed: s + 20 }); box(d, [s*8.85, 0.13, -500], [0.12, 0.15, 700], 5, { seed: s + 24, e: [1.4, 1.35, 1.2, 1] }); }         // pavement and kerb
  });
  /** the street's own power line: leaning concrete poles, a transformer on its platform, and far too many cables. One of them is live */
  const POLE = WIRE_X + 3.9;
  const posts = () => once('posts', (d, drums) => {
    for (let k = -8; k < 24; k++) {
      const z = 7 - k*46, lean = 0.05*(hash(k + 60) - 0.4), near = k > -3 && k < 7, top = [WIRE_X + 0.45, 10.9, z + 0.4*(hash(k + 61) - 0.5)];
      bar(d, [POLE, 0, z + lean*20], [POLE - 0.35, 11.6, z - lean*20], 0.17, 5, { seed: k, e: [1.25, 1.22, 1.15, 1] });
      bar(d, [POLE, 10.6, z], [WIRE_X - 0.5, 10.75, z], 0.07); bar(d, [POLE + 0.9, 9.75, z], [WIRE_X - 0.2, 9.80, z], 0.06); bar(d, [POLE - 0.1, 8.6, z], [WIRE_X + 1.2, 10.6, z], 0.04);
      box(drums, [WIRE_X, 9.42, z], [0.07, 0.26, 0.07], 5, { seed: k, e: [1.2, 0.7, 0.5, 1] });
      box(d, [POLE, 0.3, z + lean*20], [0.42, 0.3, 0.42], 5, { seed: k + 0.8, e: [1.2, 1.2, 1.15, 1] });
      if (!near) continue;
      for (let i = 0; i < 5; i++) box(drums, [WIRE_X + 0.8 + i*0.62, 10.92, z], [0.05, 0.13, 0.05], 5, { seed: i, e: [1.4, 1.3, 1.2, 1] });
      if (k < 6) for (let i = 0; i < 9; i++) slack(d, [WIRE_X + 0.8 + (i % 5)*0.62, i < 5 ? 11.0 : 9.75, z], [WIRE_X + 0.8 + ((i*2) % 5)*0.62, i < 5 ? 11.0 : 9.75, z - 46], 0.7 + 1.5*hash(k*9 + i), (0.018 + 0.014*hash(i + k))*(1 + Math.max(0, k)*0.5), 7);
      for (let i = 0; i < 7; i++) { const s = i % 3 ? 1 : -1, y = 6.5 + 7*hash(k*7 + i); slack(d, [POLE - 0.3, 9.4 + 1.4*hash(i + k), z], [s*14.9, y, z + 26*(hash(k*5 + i) - 0.5)], 0.4 + 1.1*hash(i*3 + k), 0.020*(1 + Math.max(0, k)*0.5), 6); }              // to every house, on both sides
      for (let i = 0; i < 5; i++) box(drums, [POLE - 0.25, 8.0 + 0.22*i, z + 0.2], [0.30 + 0.14*hash(i + k*3), 0.035, 0.30], 5, { seed: i, pitch: 1.2 + 0.4*hash(i), yaw: 0.5*i, e: [0.14, 0.14, 0.15, 1] });      // coils of what was left over
      if (k % 3 === 1) {                                       // the transformer
        for (const a of [0, 2.6]) bar(d, [POLE + 0.7 + a, 0, z - 2.2], [POLE + 0.7 + a, 8.2, z - 2.2], 0.15, 5, { e: [1.2, 1.2, 1.15, 1] });
        box(d, [POLE + 2.0, 3.6, z - 2.2], [1.7, 0.09, 0.7], 2, { seed: k }); box(d, [POLE + 2.0, 4.6, z - 2.2], [0.75, 0.85, 0.5], 6, { seed: k, e: [0.75, 0.85, 0.85, 1] });
        for (let i = 0; i < 3; i++) { box(drums, [POLE + 1.5 + i*0.5, 5.65, z - 2.2], [0.09, 0.26, 0.09], 5, { seed: i, e: [1.4, 0.8, 0.5, 1] }); bar(d, [POLE + 1.5 + i*0.5, 5.9, z - 2.2], [WIRE_X + 1.4 + i*0.62, 10.8, z], 0.018, 5, { e: [0.12, 0.12, 0.13, 1] }); }
        box(d, [POLE + 2.0, 7.6, z - 2.2], [1.6, 0.06, 0.06], 2, { seed: k });
      }
    }
  });
  const sag = (x, z0, z1, deep) => { const l = [], n = 12, f = k => WIRE_Y - deep*4*k*(1 - k); for (let i = 0; i < n; i++) l.push([[x, f(i/n), lerp(z0, z1, i/n)], [x, f((i + 1)/n), lerp(z0, z1, (i + 1)/n)]]); return l; };
  /** the wire down the street, hanging from post to post */
  function streetWire(cam, o, colour, k, pulse) {
    const d = [];
    for (let i = -9; i < 24; i++) for (const [a, b] of sag(WIRE_X, 7 - i*46, 7 - (i + 1)*46, 0.10)) d.push(...a, ...b, ...colour, k, 0.035, 0);
    d.push(WIRE_X, WIRE_Y, 7 - 24*46, WIRE_X, WIRE_Y, MONOLITH - 100, ...colour, k, 0.035, 0);
    Sets.wire(cam, d, o, pulse);
  }
  /** green weather, far away only */
  const weather = (S, k = 1, box_ = [-260, 260, -900, -260], o = {}) => Sets.rain(S.cam, { time: S.T, cols: Math.round((W.lite.on ? 150 : 420)*k), rows: 26, box: box_.map((v, i) => i > 1 ? v + Math.min(0, S.cam.eye[2]) : v), top: 190, bottom: 2, size: 3.4, speed: 16, ink: INK, head: PALE,
    bright: 0.30*Math.min(1, k)*(S.stopped ? 1.6 : 1), focus: 420, aperture: 0, fog: 0.0016, ...o });

  /** the street, as seen by S.cam: o is the air and the light (see Sets.boxes); extra(cam) draws what else stands in it */
  function street(S, o, { extra, front, wire = [mul(GLOW, 0.8), 1, {}], rain = 1, posts: up = true, sky = true } = {}) {
    Sets.mirror(S, 0, cam => { if (S.cam.eye[1] > 60) return;                          // from high up the wet road mirrors nothing we can see
      front?.(cam); Sets.boxes(cam, town(), o); if (up) Sets.boxes(cam, posts(), o); Sets.boxes(cam, city(), o); Sets.sky(cam, o); extra?.(cam, true); if (wire) streetWire(cam, o, ...wire); });
    front?.(S.cam); Sets.boxes(S.cam, town(), o); const low = S.cam.eye[1] < 200;                             // from higher than this a railing is less than a pixel
    const few = W.lite.on; if (low && !few) { Sets.boxes(S.cam, trim(), o); Sets.boxes(S.cam, clutter(), o); } if (up) Sets.boxes(S.cam, posts(), o);
    Sets.boxes(S.cam, city(), o); if (!few) Sets.boxes(S.cam, roofs(), { ...o, far: S.cam.eye[1] > 60 });
    if (low) Sets.trees(S.cam, TREES.flat(), o);
    Sets.ground(S.cam, { ...o, road: [9.2, 5.75, 0, 0] });
    if (sky) Sets.sky(S.cam, o);
    if (rain) weather(S, rain);
    extra?.(S.cam, false);
    if (wire) streetWire(S.cam, o, ...wire);
  }

  /* ---------- title.1: the wire lights, and the city is there ---------- */
  const FIRST = { eye: [-5.5, 2.4, 40], look: [-5.2, 25, -60], shx: 0.30 };
  function title(S, t) {
    const run = Math.pow(clamp((t - 0.25)/4.4), 2.1), front = lerp(40, -1320, run), dawn = ramp(t, 1.0, 5.2), rise = ease((t - 1.6)/4.2);
    S.camera([FIRST.eye[0], FIRST.eye[1], FIRST.eye[2] - 3.5*rise], [FIRST.look[0], lerp(4.5, FIRST.look[1], rise), FIRST.look[2]], 58, { shx: FIRST.shx });
    const idle = 1 - ramp(t, 0, 0.5);                          // while we wait for the first press one light runs down the dead wire, again and again
    const level = reel(S.T), o = { haze: mul([0.40, 0.69, 0.55], 0.03 + 0.97*dawn + 0.15*idle), fog: 0.0019, thin: 0.0036, spread: 20, floor: 0.12, sun: [0.02, 0.03, -1],
      amb: mul([0.15, 0.20, 0.185], 0.15 + 0.85*dawn + 0.85*idle), screen: mul(GLOW, 1.45*level), street: mul(GLOW, 1.4*level*dawn), front, flash: 1, vary: 0.62, time: S.T, play: 1, glass: 0.4 };
    S.lamp([WIRE_X, WIRE_Y - 0.5, Math.max(front, -400)], 9, GLOW, 2.2*(t > 0.25 ? 1 : 0)*(1 - ramp(t, 3.6, 4.6)));
    street(S, o, { rain: dawn, wire: [mul(GLOW, 0.85), 1, { at: -front, k: 5*(run < 1 ? 1 : 0), tail: 0.05, lights: 1 }], extra: cam => { if (idle > 0) streetWire(cam, o, mul(GLOW, 0.09*idle), 1, { at: (S.L*85) % 620 - 40, k: 2.6*idle, tail: 0.045 }); } });
    S.name('eyes', [WIRE_X, WIRE_Y, -60]);
    S.post.vig = 0.6;
  }

  /* ---------- Meera's tower: 16 windows across, 17 up. One of them is hers ---------- */
  const HER = { seed: 777, i: 10, j: 9, w: 3.2, h: 3.4, base: 9 };          // the window, its cell, and how high the first row stands
  const TW = 16*HER.w/2, TH = 17*HER.h/2, HX = (HER.i + 0.5)*HER.w - TW, HY = HER.base + HER.j*HER.h;   // the front of the tower is z = 0; HX, HY is the foot of her window
  const herTower = () => once('her', (d, drums) => {
    box(d, [0, HER.base + TH, -14], [TW, TH, 14], 1, { seed: HER.seed, cell: [HER.w, HER.h], e: [1, 1, 1, 0.95] });
    box(d, [0, HER.base/2 - 0.2, -14], [TW - 2, HER.base/2 - 0.2, 12], 0, { seed: 5 });
    for (let k = 0; k < 5; k++) box(d, [-TW + 1 + k*(2*TW - 2)/4, HER.base/2, -1.6], [0.9, HER.base/2, 1.4], 0, { seed: k + 30 });
    for (const s of [-1, 1]) box(d, [s*(TW + 1.8), HER.base + TH + 1.5, -9], [1.8, HER.base + TH + 1.5, 7], 0, { seed: s + 40 });
    box(d, [0, HER.base + 2*TH + 0.7, -14], [TW + 0.5, 0.7, 14.5], 0, { seed: 44 });
    for (let j = 0; j < 17; j++) for (let i = 0; i < 16; i++) {  // every window has its sunshade; many have a cage, a box, a line of washing
      const x = (i + 0.5)*HER.w - TW, y = HER.base + j*HER.h, id = i*31 + j*7 + 6000, hers = i === HER.i && j === HER.j, by = Math.abs(i - HER.i) < 2 && j === HER.j;
      box(d, [x, y + 3.06, 0.34], [1.30, 0.045, 0.36], 0, { seed: id });
      if (hers) continue;
      if (hash(id) > 0.70) box(d, [x + 0.62, y + 0.33, 0.30], [0.46, 0.29, 0.30], 5, { seed: id, e: [1.7, 1.7, 1.6, 1] });
      if (hash(id + 1) > 0.60) { for (let b = 0; b < 6; b++) box(d, [x - 1.02 + b*0.408, y + 1.80, 0.05], [0.014, 1.13, 0.014], 2, { seed: id }); for (const b of [1.25, 2.0]) box(d, [x, y + b, 0.05], [1.06, 0.014, 0.014], 2, { seed: id }); }
      if (!by && hash(id + 2) > 0.76) washing(d, [x - 1.25, y + 0.66, 0.62], [x + 1.25, y + 0.66, 0.62], id, false);
      if (hash(id + 3) > 0.82) { box(drums, [x - 0.8, y + 0.82, 0.12], [0.13, 0.13, 0.13], 5, { seed: id, e: [1.5, 0.75, 0.5, 1] }); }
    }
    for (const a of [-TW + 1.3, HX - HER.w*3]) box(drums, [a, HER.base + TH, 0.16], [0.10, TH, 0.10], 5, { seed: 46, e: [0.9, 0.9, 0.95, 1] });      // rain pipes
  });
  /** her room, really there behind the glass, and Meera in it. phone: how bright its screen is; warm: her lamp */
  function herRoom(S, cam, o, { warm = 1, phone = 0, face = 0, sway = 0 } = {}) {
    const d = [], x = HX, y = HY, c = HER.w/2, wall = [0.95, 0.80, 0.62];
    box(d, [x, y + 1.7, -4.4], [c + 0.6, 1.9, 0.1], 0, { seed: 61, e: [...wall, 1] });
    box(d, [x, y - 0.06, -2.2], [c + 0.6, 0.06, 2.2], 0, { seed: 62 });
    box(d, [x, y + 3.3, -2.2], [c + 0.6, 0.06, 2.2], 0, { seed: 63 });
    for (const s of [-1, 1]) box(d, [x + s*(c + 0.3), y + 1.6, -2.4], [0.06, 1.8, 2.0], 0, { seed: 64 + s });
    box(d, [x - 1.05, y + 0.42, -3.7], [0.55, 0.42, 0.4], 0, { seed: 66 });                        // a low chest, and the lamp on it
    box(d, [x - 1.05, y + 1.02, -3.7], [0.03, 0.18, 0.03], 2, { seed: 67 });
    light(d, [x - 1.05, y + 1.34, -3.7], [0.17, 0.17, 0.17], [1.0, 0.66, 0.34], 0.85*warm);
    box(d, [x + 0.95, y + 1.95, -4.27], [0.34, 0.44, 0.02], 2, { seed: 68 });                       // a picture on the wall, too dark to read
    for (const [k, w] of [[-0.62, 0.05], [-0.06, 0.05], [0.62, 0.05]]) box(d, [x + k*HER.w*0.50, y + 1.80, -0.42], [w*0.45, 1.15, 0.03], 2, { seed: 69 + k });   // the frame of the window
    for (const b of [-0.80, -0.62, -0.44, 0.86]) box(d, [x + b, y + 1.80, -0.36], [0.010, 1.15, 0.010], 2, { seed: 71 }); for (const b of [0.98, 1.18, 2.66]) box(d, [x, y + b, -0.36], [1.06, 0.009, 0.009], 2, { seed: 72 });      // the grille
    const pots = [], fan = S.L*0.9;                              // on the sill a steel tumbler and a tulsi in its pot; on the ceiling a fan that hardly turns
    box(pots, [x - 0.62, y + 0.80, -0.20], [0.052, 0.085, 0.052], 2, { seed: 73 }); box(pots, [x + 0.80, y + 0.83, -0.18], [0.12, 0.115, 0.12], 5, { seed: 74, e: [1.9, 0.85, 0.5, 1] }); box(pots, [x + 0.80, y + 0.95, -0.18], [0.14, 0.022, 0.14], 5, { seed: 74, e: [1.9, 0.85, 0.5, 1] });
    for (let i = 0; i < 34; i++) { const a = hash(i + 7400)*6.283, h = hash(i + 7440), r = 0.05 + 0.15*Math.sin(Math.PI*Math.min(1, 0.25 + h*0.75))*hash(i + 7480); box(d, [x + 0.80 + Math.cos(a)*r, y + 1.0 + 0.36*h, -0.18 + Math.sin(a)*r*0.8], [0.034, 0.010, 0.020], 5, { seed: 75, yaw: a, pitch: 0.5*(h - 0.5), e: [0.55, 1.5, 0.55, 1.2] }); }
    box(d, [x + 0.80, y + 1.08, -0.18], [0.006, 0.13, 0.006], 5, { seed: 75, e: [0.6, 0.6, 0.3, 1] });
    box(d, [x + 0.15, y + 2.98, -2.4], [0.02, 0.26, 0.02], 2, { seed: 76 }); box(pots, [x + 0.15, y + 2.70, -2.4], [0.12, 0.05, 0.12], 5, { seed: 76, e: [1.3, 1.2, 1.0, 1] });
    for (let i = 0; i < 3; i++) { const a = fan + i*2.0944; box(d, [x + 0.15 + Math.sin(a)*0.42, y + 2.70, -2.4 + Math.cos(a)*0.42], [0.07, 0.008, 0.34], 5, { seed: 77, yaw: a, e: [1.3, 1.2, 1.0, 1] }); }
    const tall = 1.72, her = [x + 0.32 + sway, y + 0.04, -0.95], at = [her[0] + 0.121*tall, her[1] + 0.715*tall, her[2] + 0.03];
    if (phone > 0) box(d, at, [0.047, 0.098, 0.006], 10, { e: [...mul([0.82, 1.0, 0.90], 1.5*phone), 1], yaw: 0 });
    Sets.boxes(cam, d, { ...o, amb: [0.03, 0.03, 0.03], street: [0, 0, 0], her: null, fog: 0, play: 0 }); Sets.boxes(cam, pots, { ...o, amb: [0.03, 0.03, 0.03], street: [0, 0, 0], her: null, fog: 0, play: 0, drums: true });
    Sets.people(cam, [...her, tall, 16, 0.75*phone, 1], { side: [-1, 0.12], light: mul(WARM, 0.42*warm), rim: [0.70, 1.0, 0.84] });
    if (phone > 0) { const e = []; box(e, at, [0.047, 0.098, 0.010], 10, { e: [...mul([0.82, 1.0, 0.90], 1.5*phone), 1] }); Sets.boxes(cam, e, { ...o, fog: 0 }); }
    Sets.glows(cam, [x - 1.05, y + 1.34, -3.6, ...WARM, 0.12*warm, 0.34, ...at.slice(0, 2), at[2] + 0.02, ...GLOW, 0.16*phone, 0.16]);
    return at;
  }
  const herLamps = (S, warm, phone) => {
    S.lamp([HX - 1.05, HY + 1.45, -3.4], 1.9, [1.0, 0.60, 0.27], 0.85*warm);
    S.lamp([HX + 0.5, HY + 1.25, -1.0], 0.7, GLOW, 1.3*phone);
  };
  /** the wire that comes along the front of her tower and ends at her sill; the main wire goes on below */
  const herWire = () => {
    const d = [], y = HY + 0.10, z = 0.74;                       // held by a bracket at every third window
    for (let i = 0; i < 160; i++) { const a = -80 + i, b = a + 1, f = x => { const k = (((x - HX)/9.6 % 1) + 1) % 1; return y - 0.35*k*(1 - k); }; d.push(a, f(a), z, b, f(b), z, ...mul(GLOW, 0.8), 1, 0.022, 0); }
    return d;
  };

  /** the frame she sits in when the card is beside her: cases.6 ends on it, and ruko.2 comes back to exactly this */
  const BESIDE = { eye: [HX - 0.15, HY + 2.35, 8.7], look: [HX - 0.02, HY + 1.92, 0], shx: 0.73, hush: { x: 0.45, y: 0.16, w: 0.235, h: 0.66 } };
  const beside = (S, on) => { S.name('card', framed(S, 0.60, 0.5, 8)); S.post.hush = { ...BESIDE.hush, a: on }; };

  /* ---------- cases.6: one window among hundreds, and then all of them ---------- */
  function reelRoom(S, t) {
    const near = ease((t - 0.1)/3.3), away = ease((t - 4.35)/2.4);
    const cam = lerp3(lerp3([HX - 9, HY + 1.75 - 15, 74], [HX + 0.6, HY + 1.95, 7.0], near), BESIDE.eye, away), look = lerp3(lerp3([HX - 2, HY + 4.75, 0], [HX + 0.05, HY + 1.75, 0], near), BESIDE.look, away);
    S.camera(cam, look, 40, { shx: lerp(0.46, BESIDE.shx, away) });
    const level = reel(S.T), wake = ramp(t, 0.0, 0.7), all = ramp(t, 4.35, 5.4), phone = ramp(t, 0.5, 0.9)*level;
    const o = { haze: mul([0.055, 0.095, 0.078], wake), fog: 0.0026, thin: 0.004, spread: 3, floor: 0.35, sun: [-0.5, 0.05, -1], amb: mul([0.26, 0.31, 0.30], wake), screen: mul(GLOW, level*wake*lerp(0.42, 1.0, all)),
      street: mul(GLOW, 0.35*level*all), keyC: mul([0.32, 0.42, 0.39], wake), key: [-0.7, 0.55, 0.45], her: [HER.seed, HER.i, HER.j, 2], herC: [1.0, 0.62, 0.27], occ: lerp(0.62, 0.97, all), play: all, time: t };
    herLamps(S, wake, phone);
    Sets.boxes(S.cam, herTower(), o);
    Sets.boxes(S.cam, herTowerRow(), o);
    Sets.sky(S.cam, o);
    const at = herRoom(S, S.cam, o, { warm: wake, phone, sway: 0.012*Math.sin(S.L*0.9) });
    Sets.wire(S.cam, herWire(), o, { along: [1, 0, 0], at: -70 + (t*26) % 160, k: 1.6, tail: 0.10 });
    S.name('meera', [HX - 0.2, HY + 0.05, 0.5]);
    S.name('phone', at); beside(S, 0.8*ramp(t, 4.4, 6.0));
    S.post.vig = 0.62;
  }
  /** its neighbours, all the same */
  const herTowerRow = () => once('row', d => { for (const k of [-3, -2, -1, 1, 2, 3]) {
    box(d, [k*(2*TW + 19), HER.base + TH + 4, -14 - 5*Math.abs(k)], [TW, TH + 4, 14], 1, { seed: 777 + k*3, cell: [HER.w, HER.h], e: [1, 1, 1, 0.9] });
    box(d, [k*(2*TW + 19), HER.base/2, -14 - 5*Math.abs(k)], [TW - 2, HER.base/2, 12], 0, { seed: 80 + k });
  } });

  /** any place that is not the street: draw(cam, inMirror) puts up its solids; wire is [data, pulse] */
  function place(S, o, draw, { wire, road = [3, 3, 0, 0], wet = 0, y = 0, lights } = {}) {
    Sets.mirror(S, y, cam => { draw(cam, true); Sets.sky(cam, o); if (wire) Sets.wire(cam, wire[0], o, wire[1]); lights?.(cam); });
    draw(S.cam, false);
    Sets.ground(S.cam, { ...o, y, road, wet });
    Sets.sky(S.cam, o);
    if (wire) Sets.wire(S.cam, wire[0], o, wire[1]);
    lights?.(S.cam);
  }
  /** a wire through points, hanging a little between each two */
  function cable(points, colour = mul(GLOW, 0.8), k = 1, thick = 0.03, drop = 0.6, n = 10) {
    const d = [];
    for (let i = 1; i < points.length; i++) for (let j = 0; j < n; j++) {
      const at = u => { const p = lerp3(points[i - 1], points[i], u); p[1] -= 4*drop*u*(1 - u); return p; };
      d.push(...at(j/n), ...at((j + 1)/n), ...colour, k, thick, 0);
    }
    return d;
  }
  const crossing = (y, z, span = 60, step = 12, o = {}) => cable(Array.from({ length: Math.ceil(2*span/step) + 1 }, (_, i) => [-span + i*step, y, z]), o.colour, o.k ?? 1, o.thick ?? 0.03, o.drop ?? 0.12);

  /* ---------- cases.1: every desk is empty, and every screen says the same line ---------- */
  const ROWS = 54, DESK = 4.4, SEATS = [-11.2, -8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4, 11.2];
  const office = () => once('office', d => {
    for (let k = 0; k < ROWS; k++) for (const x of SEATS) {
      const z = -k*DESK, s = k*10 + x, turn = 0.7*(hash(s) - 0.5);
      box(d, [x, 0.74, z + 0.15], [1.22, 0.035, 0.52], 0, { seed: s });
      for (const a of [-1, 1]) box(d, [x + a*1.18, 0.36, z + 0.15], [0.03, 0.36, 0.48], 2, { seed: s + a*0.1 });
      box(d, [x, 0.85, z - 0.06], [0.16, 0.08, 0.10], 2, { seed: s + 0.3 });
      if (k === 0 && x === 0) continue;                          // where we stand
      box(d, [x + 0.05, 0.48, z + 1.15], [0.25, 0.045, 0.25], 2, { seed: s + 0.4, yaw: turn });                    // the chair nobody sits on
      box(d, [x + 0.05 + 0.24*Math.sin(turn), 0.88, z + 1.15 + 0.24*Math.cos(turn)], [0.23, 0.30, 0.03], 2, { seed: s + 0.5, yaw: turn });
      box(d, [x + 0.05, 0.23, z + 1.15], [0.03, 0.23, 0.03], 2, { seed: s + 0.6 });
      box(d, [x + 0.05, 0.03, z + 1.15], [0.26, 0.03, 0.03], 2, { seed: s + 0.7, yaw: turn + 0.4 }); box(d, [x + 0.05, 0.03, z + 1.15], [0.03, 0.03, 0.26], 2, { seed: s + 0.8, yaw: turn + 0.4 });
    }
    box(d, [0, 4.6, -130], [14, 0.3, 150], 0, { seed: 91 });
    for (const s of [-1, 1]) box(d, [s*13.2, 2.2, -130], [0.3, 2.4, 150], 0, { seed: 92 + s });
    for (let k = 0; k < ROWS; k++) { box(d, [0, 4.15, -k*DESK - 1.6], [13, 0.22, 0.22], 0, { seed: k + 95 }); if (k % 2) for (const s of [-7.0, 7.0]) box(d, [s, 2.2, -k*DESK - 1.6], [0.32, 2.2, 0.32], 0, { seed: k + s }); }
  });
  function corridor(S, t) {
    // one screen fills the middle of the frame; over it the rows go back to a high horizon, and into the dark
    S.camera([0, 1.95, 3.0 - 0.61*ease(t/7)], [0, 1.95, -20], 52, { shy: 0.648 });
    const d = [];
    let lit = 0;
    for (let k = 0; k < ROWS; k++) SEATS.forEach((x, i) => {
      const first = k === 0 && i === 4, second = k === 1 && i === 5;
      const at = first ? 0.3 : second ? 1.5 : 2.2 + 2.3*(1 - Math.pow(0.86, k)) + 0.25*hash(k*9 + i), dur = first ? 1.5 : second ? 0.9 : 0.9*Math.pow(0.90, k) + 0.12, shown = clamp((t - at)/dur);
      const beat = 0.72 + 0.28*Math.sin(t*5.2 - k*0.55);                     // once written, it runs away from us, again and again
      lit += shown/(ROWS*SEATS.length);
      box(d, [x, 1.36, -k*DESK - 0.06], [0.60, 0.44, 0.05], 11, { seed: k + i*0.1, e: [...mul(GLOW, 1.45*lerp(1, k ? beat : 1, ramp(t, 4.4, 5.6))), shown] });
    });
    const o = { haze: mul(GLOW, 0.012 + 0.085*lit), fog: 0.010, thin: 0.02, spread: 6, floor: 0.45, sun: [0, 0, -1], amb: mul([0.10, 0.13, 0.12], 0.4 + 1.0*lit), street: mul(GLOW, 0.30*lit), time: t };
    S.lamp([0, 1.45, 0.75], 1.3, GLOW, 0.55*ramp(t, 0.3, 1.2)); S.lamp([2.8, 1.45, -3.6], 1.5, GLOW, 0.45*ramp(t, 1.5, 2.3)); S.lamp([0, 1.6, -12], 9, GLOW, 0.5*lit);
    place(S, o, cam => { Sets.boxes(cam, office(), o); Sets.boxes(cam, d, o); }, { wire: [cable(Array.from({ length: 26 }, (_, i) => [4.2, 2.9, 6 - i*8.8]), undefined, 1, 0.024, 0.015), { at: -8 + (t*24) % 150, k: 2, tail: 0.10 }], road: [1.4, 1.4, 0, 0], wet: 0.12 });
    S.post.vig = 0.45; S.post.soft = 0.6;
  }

  /* ---------- cases.2: seventeen machines, and what they made instead ---------- */
  const MACHINES = [];
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) MACHINES.push({ x: s*8.0, z: -5 - k*7.4, yaw: -s*0.62, w: 1.75, h: 4.3, k });
  MACHINES.push({ x: 0, z: -70, yaw: 0, w: 3.6, h: 8.2, k: 8 });
  const vault = () => once('vault', d => {
    MACHINES.forEach((m, i) => {
      box(d, [m.x, m.h, m.z], [m.w + 0.35, m.h, 1.5], 0, { seed: i + 110, yaw: m.yaw });
      box(d, [m.x, 0.35, m.z], [m.w + 0.8, 0.35, 2.0], 0, { seed: i + 130, yaw: m.yaw });
    });
    for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { box(d, [s*17, 13, 6 - k*9], [1.4, 13, 1.2], 0, { seed: k + s*20 + 150 }); box(d, [s*8.5, 25.4, 6 - k*9], [9, 1.2, 1.0], 0, { seed: k + s*20 + 170 }); }
    for (const s of [-1, 1]) box(d, [s*20, 13, -50], [0.5, 14, 70], 0, { seed: 190 + s });
    box(d, [0, 13, -96], [20, 14, 1], 0, { seed: 193 }); box(d, [0, 27.2, -50], [20, 0.5, 70], 0, { seed: 194 });
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) for (let c = 0; c < 4; c++) {                  // chairs, set out for guests
      const x = s*(1.35 + c*0.85), z = -13.5 + r*1.35;
      box(d, [x, 0.45, z], [0.24, 0.03, 0.24], 2, { seed: r + c }); box(d, [x, 0.80, z + 0.23], [0.24, 0.30, 0.02], 2, { seed: r + c + 0.3 });
      for (const a of [-1, 1]) box(d, [x + a*0.21, 0.22, z], [0.02, 0.22, 0.22], 2, { seed: r + c + 0.5 });
    }
  });
  function seventeen(S, t) {
    S.camera([0.6, 2.9, 11 - 3.2*ease(t/11)], [0, 3.6, -30], 47, { shy: 0.26 });
    const screens = [], G = [], warmth = ramp(t, 2.6, 4.2);
    MACHINES.forEach((m, i) => {
      const one = i === 3, off = one ? 1.7 : 2.2 + 0.05*m.k, on = one ? 2.2 : 2.7 + 0.13*m.k + 0.1*hash(i), work = t < off, art = clamp((t - on)/1.3), pic = [3, 4, 3, 5, 4, 3, 5, 4][(i*3) % 8];
      const c = Math.cos(m.yaw), s = Math.sin(m.yaw), f = 1.53;
      box(screens, [m.x + s*f, m.h*1.10, m.z + c*f], [m.w, m.w*1.45, 0.05], 10 + (work ? 2 : i === 16 ? 3 : pic), { seed: i + 200, yaw: m.yaw, e: [...(work ? mul(GLOW, 0.62*reel(S.T)*ramp(t, 0, 0.5)) : mul(SICK, 0.95)), work ? 1 : art] });
      if (!work) G.push(m.x + s*2.2, m.h*1.1, m.z + c*2.2, ...SICK, 0.035*art, 2.4);
    });
    // two of them are dressed: lights strung from one to the other, over the empty chairs
    const L = [], wed = ramp(t, 3.0, 4.6);
    for (const [z, y0, sway] of [[-12.4, 8.6, 2.6], [-15.6, 8.2, 2.2], [-19.8, 8.7, 2.8]]) for (let i = 0; i <= 34; i++) {
      const at = u => [lerp(-6.6, 6.6, u), y0 - 2.5*sway*u*(1 - u), z], p = at(i/34);
      G.push(...p, ...SICK, 0.85*clamp(wed*36 - i)*(0.75 + 0.25*Math.sin(S.L*1.3 + i*1.7)), 0.052);
      if (i) L.push(...at((i - 1)/34), ...p, 0.3, 0.33, 0.31, 0.35*wed, -0.012);
    }
    for (const m of [MACHINES[2], MACHINES[3]]) for (let i = 0; i < 26; i++) {
      const c = Math.cos(m.yaw), s = Math.sin(m.yaw), a = i/25, px = (a < 0.3 ? -1 : a > 0.7 ? 1 : (a - 0.5)*5)*(m.w + 0.32), py = a < 0.3 ? lerp(1.0, 8.4, a/0.3) : a > 0.7 ? lerp(8.4, 1.0, (a - 0.7)/0.3) : 8.4 - 0.5*Math.sin((a - 0.3)/0.4*Math.PI);
      G.push(m.x + s*1.62 + c*px, py, m.z + c*1.62 - s*px, ...SICK, 0.8*clamp(wed*30 - i), 0.05);
    }
    const o = { haze: lerp3(mul(GLOW, 0.055), [0.075, 0.082, 0.078], warmth), fog: 0.006, thin: 0.012, spread: 5, floor: 0.4, sun: [0, 0.05, -1], amb: lerp3([0.12, 0.16, 0.15], [0.19, 0.20, 0.19], warmth), street: mul(lerp3(GLOW, SICK, warmth), 0.42), time: t };
    S.lamp([0, 5.8, -14], 6.5, SICK, 0.55*wed); S.lamp([0, 8, -62], 9, t < 2.6 ? GLOW : SICK, 0.7);
    place(S, o, cam => { Sets.boxes(cam, vault(), o); Sets.boxes(cam, screens, o); }, { wire: [cable(Array.from({ length: 12 }, (_, i) => [3.4, 10.2, 12 - i*9]), undefined, 1, 0.03, 0.03), { at: -12 + (t*22) % 120, k: 1.8, tail: 0.10 }],
      lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); }, wet: 0.1 });
    S.name('task', [0, 6.6, -28]);
    S.post.vig = 0.55;
  }

  /* ---------- cases.3: it saw, and the room was empty ---------- */
  const watch = () => once('watch', d => {
    const Z = -15;
    box(d, [0, 9, Z - 1.2], [34, 12, 0.6], 0, { seed: 210 });
    for (let c = -7; c <= 7; c++) for (let r = 0; r < 6; r++) {
      if (Math.abs(c) <= 1 && r >= 1 && r <= 3) continue;
      box(d, [c*3.66, 2.5 + r*2.42, Z], [1.72, 1.10, 0.16], 10, { seed: c*9 + r + 220, e: [0.5, 0.8, 0.65, 0] });
    }
    for (let k = 0; k < 7; k++) { box(d, [-13.2 + k*4.4, 0.52, -4.6], [2.1, 0.52, 0.75], 0, { seed: 300 + k }); box(d, [-13.2 + k*4.4, 1.14, -4.9], [2.0, 0.04, 0.55], 2, { seed: 310 + k, pitch: 0.32 }); }
    for (const s of [-1, 1]) box(d, [s*22, 9, -2], [0.6, 12, 16], 0, { seed: 320 + s });
    box(d, [0, 17.2, -4], [24, 0.5, 14], 0, { seed: 323 });
  });
  function chair(d, x, z, turn, seed) {
    const s = Math.sin(turn), c = Math.cos(turn);
    box(d, [x, 0.52, z], [0.31, 0.06, 0.30], 2, { seed, yaw: turn }); box(d, [x + s*0.30, 1.10, z + c*0.30], [0.30, 0.46, 0.05], 2, { seed: seed + 1, yaw: turn });
    for (const a of [-1, 1]) box(d, [x + a*c*0.33, 0.76, z - a*s*0.33], [0.035, 0.03, 0.24], 2, { seed: seed + 2 + a, yaw: turn });
    box(d, [x, 0.26, z], [0.04, 0.24, 0.04], 2, { seed: seed + 4 }); box(d, [x, 0.05, z], [0.36, 0.03, 0.035], 2, { seed: seed + 5, yaw: turn }); box(d, [x, 0.05, z], [0.035, 0.03, 0.36], 2, { seed: seed + 6, yaw: turn });
  }
  function control(S, t) {
    S.camera([-0.9 + 0.7*ease(t/8), 1.32, 11.5 - 1.3*ease(t/8)], [0, 1.9, -15], 50, { shy: 0.03 });
    const on = ramp(t, 0.15, 0.5)*(0.92 + 0.08*reel(S.T)), alarm = ramp(t, 3.6, 3.68)*(1 - ramp(t, 4.4, 4.75)), wake = ramp(t, 0, 0.8), d = [];
    box(d, [0, 7.34, -15], [5.35, 3.5, 0.18], 16, { seed: 330, e: [...mul(GLOW, 1.0*on), 1] });
    light(d, [7.32, 9.76, -14.6], [0.20, 0.26, 0.16], lerp3([0.05, 0.012, 0.012], [1.0, 0.10, 0.06], alarm), 1);
    chair(d, -1.55, 5.2, 0.75 + 1.9*(1 - Math.exp(-t*0.34)), 331);          // its back to us, still turning from whoever left it
    const o = { haze: lerp3(mul(GLOW, 0.085*on), [0.09, 0.012, 0.01], alarm*0.7), fog: 0.009, thin: 0.02, spread: 3, floor: 0.5, sun: [0, 0.1, -1], amb: mul([0.23, 0.29, 0.27], wake), street: mul(GLOW, 0.16*on), time: t };
    S.lamp([0, 6.6, -10.5], 11, GLOW, 1.7*on); S.lamp([-3.6, 3.2, 5.0], 2.8, GLOW, 3.4*on); S.lamp([7.32, 9.5, -13.2], 7, [1.0, 0.05, 0.03], 2.3*alarm);
    place(S, o, cam => { Sets.boxes(cam, watch(), o); Sets.boxes(cam, d, o); }, { wire: [crossing(11.7, -13.8, 40, 8), { along: [1, 0, 0], at: -30 + (t*17) % 75, k: 1.8, tail: 0.14 }], lights: cam => Sets.glows(cam, [7.32, 9.76, -14.3, ...RED, 0.55*alarm, 0.55]), wet: 0.15 });
    S.name('review', [0, 8.1, -14.7]);
    S.post.vig = 0.55;
  }

  /* ---------- cases.4: a box with no window, and what was inside it ---------- */
  const OPEN = [3.8, 4.9, 5.7, 6.3], B = 5;                                                    // half the size of the box
  const hangar = () => once('hangar', d => {
    box(d, [-0.6, 2*B - 0.4, 0], [B - 0.6, 0.4, B - 0.01], 0, { seed: 400 }); box(d, [-B + 0.5, B, 0], [0.5, B, B - 0.02], 0, { seed: 401 });
    for (const s of [-1, 1]) box(d, [0, B, s*(B - 0.5)], [B, B, 0.5], 0, { seed: 402 + s });                  // its long walls
    for (const s of [-1, 1]) box(d, [B - 2.01, B, s*3.4], [2, B - 0.01, 1.4], 0, { seed: 405 + s });          // what stands either side of the opening
    box(d, [B - 2.02, 2*B - 1.2, 0], [2, 1.19, 3], 0, { seed: 408 }); box(d, [B - 2.02, 0.4, 0], [2, 0.4, 3], 0, { seed: 409 });
    for (let k = -3; k < 9; k++) {                                                              // the frames of the hall, and beyond the last one the night
      box(d, [-10 + k*13, 15, -34], [0.7, 15, 0.9], 2, { seed: 410 + k }); box(d, [-10 + k*13, 30.5, -4], [0.5, 1.0, 32], 2, { seed: 430 + k });
      box(d, [-10 + k*13, 28.2, -4], [0.16, 0.16, 32], 2, { seed: 440 + k });
    }
    box(d, [5, 15, -36.4], [62, 16, 0.4], 0, { seed: 450 });
  });
  const nodes = Array.from({ length: 330 }, (_, i) => { const far = Math.pow(hash(i + 500), 0.85); return [B + 3.5 + 58*far, 0.9 + (4 + 13*far)*Math.pow(hash(i + 1300), 1.9), 6 - 38*hash(i + 900), 0.35 + hash(i + 1700)]; }).sort((p, q) => p[0] - q[0]);
  const links = nodes.map((p, i) => { let best = null, near = 1e9; for (let j = Math.max(0, i - 80); j < i; j++) { const q = nodes[j], d = (p[0] - q[0])**2 + 2*(p[1] - q[1])**2 + (p[2] - q[2])**2; if (d < near) { near = d; best = q; } } return [p, best ?? [B, 4.2, 0]]; });      // each joined to the nearest one closer to the door
  function sealed(S, t) {
    const follow = ease((t - 6.7)/2.0), push = ease(t/6);
    S.camera([lerp(15.5, 13.6, push) + 7*follow, 3.4 + 2.4*follow, lerp(24, 21, push) + 4*follow], lerp3([2.4, 4.6, 0], [14.6, 6.0, 0], follow), 45, { shy: 0.20 });
    // the light: it feels its way to one wall, then the other, stops, and understands
    const a = ease((t - 0.45)/0.6)*(1 - ease((t - 1.45)/0.5)), b = ease((t - 1.45)/0.6)*(1 - ease((t - 2.5)/0.4)), sure = ramp(t, 3.4, 3.8), gone = ease((t - 6.7)/0.9);
    const p = [0.2 - 2.4*a + 4.0*b, 4.6 + 0.8*a - 0.7*b, 3.6*a + 0.8*b], hit = Math.max(Math.exp(-(((t - 1.25)*5)**2)), Math.exp(-(((t - 2.25)*5)**2)));
    const calm = lerp(1, 0.30, ramp(t, 2.5, 2.8)*(1 - ramp(t, 3.3, 3.6))), power = ramp(t, 0.1, 0.9)*calm*(0.75 + 0.9*sure + 0.7*hit), C = lerp3(GLOW, [1.0, 0.16, 0.10], hit*0.85);
    const seams = [], line = (q, r) => { const n = 9; for (let i = 0; i < n; i++) { const u = lerp3(q, r, i/n), v = lerp3(q, r, (i + 1)/n), m = lerp3(u, v, 0.5), d2 = (m[0] - p[0])**2 + (m[1] - p[1])**2 + (m[2] - p[2])**2; seams.push(...u, ...v, ...C, Math.min(1.2, power*2.6/(1 + d2*0.22)**1.6), 0.028, 0); } };
    const E = B + 0.02, X = B + 0.03;
    for (const x of [-B/3, B/3]) line([x, 0.1, E], [x, 2*B, E]);
    for (const y of [2*B/3, 4*B/3]) line([-B, y, E], [B, y, E]);
    line([X, 0.8, -2], [X, 0.8, 2]); line([X, 7.6, -2], [X, 7.6, 2]); line([X, 0.8, 2], [X, 7.6, 2]); line([X, 0.8, -2], [X, 7.6, -2]);
    const doors = [], opened = OPEN.map(at => ease((t - at)/0.95));
    OPEN.forEach((_, k) => { for (const s of [-1, 1]) box(doors, [B - 0.42 - k*1.0, 4.2, s*(1.02 + 1.95*opened[k])], [0.40, 3.5, 1.0], k % 2 ? 2 : 0, { seed: 460 + k + s*0.2 }); });
    const free = opened[3], spill = opened[0]*0.12 + opened[1]*0.2 + opened[2]*0.3 + opened[3]*0.6;
    const walk = lerp(1.0, 64, Math.pow(gone, 1.7)), spot = [walk, 5.2, 0], G = [], L = [], net = ramp(t, 6.9, 7.3), grown_ = x => clamp((lerp(0, 70, ease((t - 6.9)/1.9)) - (x - B))/6);
    const o = { haze: mul(GLOW, 0.055 + 0.075*spill), fog: 0.0042, thin: 0.012, spread: 3, floor: 0.35, sun: [1, 0.02, -0.4], amb: mul([0.27, 0.33, 0.31], ramp(t, 0, 0.9)), keyC: mul([0.34, 0.43, 0.41], ramp(t, 0, 0.9)), key: [0.2, 0.9, 0.35], time: t };
    S.lamp([Math.max(1.0, Math.min(walk, 24)), 5.0, 0], 3.4 + 7*free, GLOW, (0.5 + 3.4*spill)*power*(1 - 0.5*ramp(t, 7.6, 8.6)));
    S.lamp([5, 21, 9], 15, [0.72, 0.92, 0.86], 2.5*ramp(t, 0, 0.9)*(1 - 0.35*follow));                  // one cold lamp, high under the roof
    if (spill > 0.01) G.push(...spot, ...PALE, 0.9*Math.min(1, spill*3), 0.24 + 0.2*gone, ...spot, ...GLOW, 0.20*spill, 1.7);
    if (net > 0) {
      nodes.forEach(([x, y, z, k], i) => G.push(x, y, z, ...(i % 9 ? GLOW : PALE), net*k*grown_(x)*(0.8 + 0.15*Math.sin(S.L*0.7 + i)), 0.075 + 0.13*k*k));
      links.forEach(([q, r], i) => L.push(...q.slice(0, 3), ...r.slice(0, 3), ...mul(GLOW, 0.55), 0.7*net*grown_(q[0]), 1.4));
    }
    place(S, o, cam => { Sets.boxes(cam, hangar(), o); Sets.boxes(cam, doors, o); }, { wire: [cable([[-60, 9.6, -7], [-24, 9.8, -7], [-B, 10.4, -3]], undefined, 0.8, 0.03, 0.8).concat(cable([[1, 5.2, 0], [B + 1, 5.2, 0], [B + 34, 6.4, -6], [B + 70, 6.6, -12], [240, 7, -60]], undefined, 0.05 + 0.95*free, 0.03, 0.5)), { along: [1, 0, 0], at: walk, k: gone > 0 && gone < 1 ? 3 : 0, tail: 0.06 }],
      lights: cam => { Sets.wire(cam, seams, o); Sets.lines(cam, L); Sets.glows(cam, G); }, wet: 0.05, road: [5, 5, 0, 0] });
    S.name('wall1', [-1.9, 6.1, B + 0.1]);
    S.name('wall2', [B + 0.1, 4.6, 1.4]);
    S.post.vig = 0.55;
  }

  /* ---------- cases.5: a park at night, one lamp, one bench ---------- */
  const bench = () => once('bench', d => {
    for (const y of [0.62, 0.78, 0.94]) box(d, [0, y, 0.24], [1.15, 0.05, 0.022], 2, { seed: 470 + y, pitch: -0.12 });
    for (const z of [-0.18, -0.03, 0.12]) box(d, [0, 0.45, z], [1.15, 0.022, 0.06], 2, { seed: 474 + z });
    for (const x of [-0.95, 0.95]) { box(d, [x, 0.23, -0.02], [0.04, 0.23, 0.22], 2, { seed: 476 + x }); box(d, [x, 0.72, 0.27], [0.035, 0.28, 0.03], 2, { seed: 478 + x, pitch: -0.12 }); }
    box(d, [4.2, 1.35, -0.5], [0.05, 1.35, 0.05], 2, { seed: 480 }); box(d, [4.2, 0.2, -0.5], [0.13, 0.2, 0.13], 2, { seed: 481 }); box(d, [4.2, 2.92, -0.5], [0.26, 0.05, 0.26], 2, { seed: 482 });
  });
  const FAR = [[-34, 3.6, -72], [-3.6, 4.9, -88], [5.6, 4.0, -92], [24, 5.0, -80], [34.5, 3.5, -72]];
  const WOOD = Array.from({ length: 46 }, (_, i) => [(i % 2 ? 1 : -1)*(6.5 + 3*hash(i + 600) + (i > 26 ? (i - 26)*0.9*hash(i) : i*0.13)), 0, -4 - i*2.3, 9 + 5*hash(i + 640), 10 + 6*hash(i + 660), i % 2]);
  function park(S, t) {
    S.camera([-0.55 + 0.5*ease(t/9), 1.62, 9.6 - 1.4*ease(t/9)], [0.1, 1.62, 0], 38, { shy: 0.20 });
    const buzz = ramp(t, 0.4, 0.55), d = [], G = [];
    light(d, [4.2, 2.74, -0.5], [0.17, 0.13, 0.17], [1.0, 0.72, 0.42], 1);
    light(d, [0.62, 0.482, -0.02], [0.048, 0.006, 0.098], [0.75, 1.0, 0.88], 0.95*buzz);
    const o = { haze: [0.105, 0.150, 0.136], fog: 0.012, thin: 0.075, spread: 9, floor: 0.30, sun: [0, 0.03, -1], amb: [0.06, 0.075, 0.075], time: t };
    S.lamp([4.2, 2.6, -0.3], 3.6, [1.0, 0.66, 0.34], 2.4); S.lamp([0.62, 0.95, 0.05], 0.45, [0.6, 1.0, 0.8], 0.8*buzz);
    G.push(4.2, 2.74, -0.4, ...WARM, 0.13, 0.75, 4.2, 2.3, -0.6, ...WARM, 0.05, 2.6, 0.62, 0.55, 0.0, ...GLOW, 0.22*buzz, 0.10);
    FAR.forEach((p, i) => {
      const at = 3.5 + i*0.5, red = ramp(t, at - 0.08, at + 0.25);
      G.push(...p, ...lerp3(mul(GLOW, 0.5), RED, red), 0.35*ramp(t, 2.8, 3.4) + 0.65*red, 0.20 + 0.30*red);
      if (red > 0) G.push(...p, ...RED, 0.10*red, 2.1);
    });
    place(S, o, (cam, mirrored) => {
      if (!mirrored) Sets.trees(cam, WOOD.flat(), o);
      Sets.boxes(cam, d, o);
      Sets.people(cam, [-0.42, -0.30, -0.05, 1.72, 4, 0, 1], { side: [0.9, 0.7], light: mul(WARM, 0.42) });
      Sets.boxes(cam, bench(), o);
    }, { wire: [crossing(5.0, -34, 60, 15, { k: 0.55, drop: 0.3 }), { along: [1, 0, 0], at: -50 + (t*14) % 110, k: 1.4, tail: 0.12 }], lights: cam => Sets.glows(cam, G), wet: -0.12, road: [0, 0, 0, 0] });
    S.name('email', [0.1, 2.86, 0]);
    S.name('far', FAR[0]);
    S.post.vig = 0.6;
  }

  /* ---------- cases.7: from above, the rooms we were in; and hers, which hangs on a wire of its own ---------- */
  const HOME = [27, 0, -14];                                   // where her tower stands, apart from the line
  const above = () => once('above', d => {
    const wall = (x, z, w, l, h, s) => { for (const a of [-1, 1]) { box(d, [x + a*w, h, z], [0.35, h, l], 0, { seed: s + a }); box(d, [x, h, z + a*l], [w, h, 0.35], 0, { seed: s + a*0.5 }); } };
    wall(-9, -52, 8.5, 26, 2.2, 500);                          // the corridor, with its roof off
    for (let r = 0; r < 14; r++) for (let c = 0; c < 5; c++) box(d, [-15.4 + c*3.2, 0.6, -30 - r*3.4], [1.1, 0.6, 0.35], 0, { seed: r*5 + c + 520 });
    wall(-9, -116, 8.5, 21, 3, 502);                           // the hall
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) box(d, [-9 + s*4.6, 2.2, -99.5 - k*4.4], [1.3, 2.2, 0.7], 0, { seed: k + s*10 + 610 });
    box(d, [-9, 3, -134.4], [2, 3, 0.8], 0, { seed: 640 });
    wall(-9, -168, 8.5, 14, 3, 504); box(d, [-9, 3.2, -181], [7, 3, 0.4], 10, { seed: 641, e: [...mul(GLOW, 0.8), 1] });          // the control room
    box(d, [-9, 5, -212], [7, 5, 7], 0, { seed: 642 });                                             // the box
    for (let i = 0; i < 60; i++) { const s = hash(i + 700) > 0.5 ? 1 : -1, z = -20 - i*6.5; box(d, [s*(s > 0 ? 62 : 44) + s*50*hash(i + 720), 9 + 16*hash(i + 740), z], [9, 9 + 16*hash(i + 740), 9], 1, { seed: i + 760, e: [1, 1, 1, 0.8] }); }
    const [x, , z] = HOME;
    box(d, [x, 15, z - 7], [8, 15, 6], 1, { seed: 777.5, cell: [2.6666, 3] });
  });
  function lookBack(S, t) {
    const up = ease((t - 0.2)/2.6), sent = clamp((t - 2.6)/2.2);
    S.camera([lerp(25, 21, up), lerp(20, 58, up), lerp(9, 36, up)], [lerp(24, 6, up), lerp(18.5, 0, up), lerp(-14, -96, up)], 42, { shx: 0.56, shy: 0.06 });
    const o = { haze: [0.13, 0.215, 0.175], fog: 0.0030, thin: 0.020, spread: 4, floor: 0.45, sun: [0, 0.05, -1], amb: [0.42, 0.52, 0.49], screen: mul(GLOW, 0.60*reel(S.T)), occ: 0.45, vary: 0.8, time: t, her: [777.5, 3, 6, 1], herC: mul(WARM, 1.35) };
    const [x, , z] = HOME, win = [x + 1.33, 19.6, z - 0.7], G = [], lit = ramp(t, 0.5, 1.8);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 5; c++) G.push(-15.4 + c*3.2, 1.5, -29.6 - r*3.4, ...GLOW, 0.50*lit*(0.8 + 0.2*Math.sin(t*5 - r*0.55)), 0.42);
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) G.push(-9 + s*4.6, 3.4, -98.6 - k*4.4, ...SICK, 0.55*lit, 0.5);
    G.push(-9, 4.6, -133.2, ...SICK, 0.7*lit, 0.8, -9, 4.0, -180.2, ...GLOW, 0.8*lit, 1.3, -9 + 7.1, 4.6, -212, ...GLOW, 0.8*lit, 0.5, -11, 4.2, -252, ...WARM, 0.8*lit, 0.7, -11, 0.3, -252, ...WARM, 0.12*lit, -4.5);
    G.push(...win, ...WARM, 0.22 + 0.5*Math.exp(-(((t - 2.6)*3)**2)), 0.8);
    S.lamp([-9, 5, -52], 24, GLOW, 0.8*lit); S.lamp([-9, 8, -150], 38, SICK, 1.1*lit); S.lamp([win[0], win[1], win[2] + 3], 6, WARM, 0.8);
    const main = cable(Array.from({ length: 9 }, (_, i) => [3.2, 8, 30 - i*48]), undefined, 1, 0.05, 0.10);
    const hers = cable([[win[0], 18.6, z - 0.9], [x + 12, 16.5, z + 1], [x + 34, 15, z + 2], [x + 60, 14, z + 2], [x + 150, 13, z + 2]], undefined, 1, 0.05, 0.4);
    place(S, o, cam => Sets.boxes(cam, above(), o), { wire: [main, { at: -30 + (t*60) % 420, k: 1.6, tail: 0.05 }], lights: cam => { Sets.wire(cam, hers, o, { along: [1, 0, 0], at: win[0] + 110*Math.pow(sent, 1.6), k: sent > 0 && sent < 1 ? 3.4 : 0, tail: 0.07, colour: [1.0, 0.85, 0.62] }); Sets.glows(cam, G); }, road: [9, 9, 0, 0] });
    S.name('meera', win);
    S.post.vig = 0.55;
  }

  /* ---------- gap.1: what leaves the windows ---------- */
  function drain(S, t) {
    const pull = ease((t - 0.2)/5.6), power = 0.10 + 0.90*ramp(t, 0.6, 3.6), level = reel(S.T), left = ramp(t, 0.8, 5.4);
    S.camera([-6, 62 - 8*pull, 74 - 30*pull], [2, 31 - 4*pull, -190], 52);
    const o = { haze: [0.21, 0.37, 0.295], fog: 0.0019, thin: 0.0052, spread: 16, floor: 0.10, sun: [0.02, -0.02, -1], amb: [0.13, 0.17, 0.16], screen: mul(GLOW, 1.15*level*(1 - 0.75*left)), street: mul(GLOW, 0.8*level*(1 - 0.7*left)), vary: 0.5, occ: lerp(0.8, 0.30, left), time: S.T };
    street(S, o, { rain: 0.6, wire: [mul(GLOW, 0.9), 1.2 + power, { at: (t*150) % 1100, k: 3, tail: 0.02 }], extra: cam => cam.flip || Sets.flood(cam, { time: t - 0.2, power, x: WIRE_X, y: WIRE_Y }) });
    S.post.vig = 0.55; S.post.glow = 1.15;
  }

  /* ---------- gap.2: 272 windows; one of them came back ---------- */
  const count272 = () => once('272', d => {
    box(d, [0, 9 + TH, -14], [TW, TH, 14], 1, { seed: 610, cell: [HER.w, HER.h] });
    box(d, [0, 4.4, -14], [TW - 2, 4.4, 12], 0, { seed: 5 });
    for (let k = 0; k < 5; k++) box(d, [-TW + 1 + k*(2*TW - 2)/4, 4.5, -1.6], [0.9, 4.5, 1.4], 0, { seed: k + 30 });
    box(d, [0, 9 + 2*TH + 0.8, -14], [TW + 0.5, 0.8, 14.5], 0, { seed: 44 });
  });
  const ONE = { i: 3, j: 8 };
  function scale272(S, t) {
    const D = 82.6 + 3.4*(1 - ease(t/3.6)), mid = 9 + TH;      // square on: the face fills x 1015-1785, y 90-960 of the frame
    const waves = [[0.35, 13], [0.62, 10], [0.89, 6], [1.16, 3], [1.43, 0]], left = waves.reduce((n, [a, r]) => t >= a ? r : n, 17), thud = waves.reduce((n, [a]) => n + kick(t - a, 0.22), 0);     // floor after floor, from the top, until one window is left
    S.camera([0, mid + thud, D], [0, mid + thud, 0], 47, { shx: 0.458, shy: 0.028 });
    const show = ramp(t, 1.5, 2.1), HIGH = pixel(S, 960, 100, D + 32)[1];           // the wire goes behind the tower, over the words
    const o = { haze: [0.045, 0.070, 0.060], fog: 0.0016, thin: 0.012, spread: 5, floor: 0.5, sun: [0, -0.1, -1], amb: [0.26, 0.31, 0.295], keyC: [0.40, 0.48, 0.45], key: [-0.6, 0.45, 0.65], pane: mul([0.106, 0.148, 0.131], ramp(t, 0.0, 0.6)), screen: mul(GLOW, 1.15*reel(S.T)), occ: 1, rows: left,
      her: [610, ONE.i, ONE.j, 1], herC: lerp3(mul(GLOW, 0.8*reel(S.T)), mul(BONE, 1.7), show), play: 0, time: t };
    const p = [-TW + (ONE.i + 0.5)*HER.w, 9 + (ONE.j + 0.53)*HER.h, 0.3];
    S.lamp([p[0], p[1], 3], 3.6, BONE, 0.42*show);
    const L = [], bar = 0.55*ramp(t, 0.3, 0.9), X = -TW - 2.2;
    L.push(X, 9.1, 0.4, X, 9 + 2*TH, 0.4, ...BONE, bar, 2);
    for (const y of [9.1, 9 + 2*TH]) L.push(X, y, 0.4, X + 1.5, y, 0.4, ...BONE, bar, 2);
    place(S, o, cam => Sets.boxes(cam, count272(), o), { wire: [crossing(HIGH, -32, 170, 34, { thick: 0.09, drop: 0.05 }), { along: [1, 0, 0], at: -130 + (t*42) % 280, k: 1.6, tail: 0.05 }], lights: cam => { if (!cam.flip) { Sets.lines(cam, L); Sets.glows(cam, [...p, ...BONE, 0.16*show, 2.0]); } }, road: [9, 9, 0, 0] });
    S.name('long', [X, mid, 0.4]);
    S.name('short', [p[0] + HER.w*0.62, p[1], 0.4]);
    S.post.vig = 0.3; S.post.soft = 0.6;
  }

  /* ---------- gap.3 to gap.6: four holes in one street, each as big as a house ---------- */
  const STAND = i => -39 + i*26, ROAD_WIRE = 12.4;
  const HOLE = { x: 5.4, w: 1.75, h: 6.3 };                     // the clean cut in the gate of gap 2, right of its middle
  /** the far side of the street: old blocks shoulder to shoulder, all their shops shut */
  const bazaar = () => once('bazaar', (d, drums) => {
    for (let x = -96, i = 0; x < 96; i++) {
      const id = 6400 + i, w = 5 + 3.4*hash(id), floors = 3 + Math.floor(4*hash(id + 1)), h = floors*FLOOR/2, tint = pick(PLASTER, id + 2), c = x + w, z = -17, F = z + 5;
      box(d, [c, SHOP + h, z], [w, h, 5], 1.25, { seed: id, cell: [2.2, FLOOR], e: [...tint, 1.05] }); box(d, [c, SHOP/2, z - 0.4], [w, SHOP/2, 5], 5, { seed: id + 0.2, e: [...tint, 0.8] });
      const bays = Math.round(2*w/3.6), bw = w/bays;
      for (let b = 0; b < bays; b++) { const bx = x + (2*b + 1)*bw; box(d, [bx, 1.45, F + 0.02], [bw - 0.25, 1.45, 0.06], 6, { seed: id + b, e: [...lerp3([0.9, 0.95, 1.0], mul(pick(PAINT, id + b), 2.4), 0.5), 1] }); if (hash(id + b*7) > 0.4) board(d, [bx, SHOP - 0.40, F + 0.12], [bw - 0.35, 0.40], (i*4 + b) % 15, id + b, { on: hash(id + b*3) > 0.7 ? 0.5 : 0.14 }); }
      box(d, [c, SHOP + 0.05, F + 0.7], [w - 0.1, 0.05, 0.8], 6, { seed: id, e: [0.8, 0.85, 0.9, 1] });
      for (let k = 1; k < floors; k++) { const y = SHOP + k*FLOOR; box(d, [c, y, F + 0.6], [w - 0.15, 0.09, 0.62], 0, { seed: id + k }); box(d, [c, y + 0.5, F + 1.18], [w - 0.15, 0.44, 0.05], 5, { seed: id + k, e: [...tint, 0.95] }); if (hash(id + k*5) > 0.45) washing(d, [x + 0.6, y + 2.1, F + 1.28], [x + w*1.5, y + 2.1, F + 1.28], id + k, false); if (hash(id + k*3) > 0.5) box(d, [x + 2*w - 1, y + 2.3, F + 0.3], [0.42, 0.27, 0.28], 5, { seed: id, e: [1.5, 1.5, 1.45, 1] }); }
      roof(d, drums, c, SHOP + 2*h, z, w, 5, id); x += 2*w + 0.1;
    }
    for (let k = -8; k < 9; k++) { const id = 6500 + k, h = 24 + 26*hash(id); box(d, [k*15, h, -56 - 12*hash(id + 1)], [6.6, h, 7], 1, { seed: id, e: [...pick(PLASTER, id), 0.9] }); roof(d, drums, k*15, 2*h, -56 - 12*hash(id + 1), 5, 5, id, false); }
    box(d, [0, 0.09, -10.6], [100, 0.09, 1.6], 0, { seed: 6600 }); box(d, [0, 0.12, -8.9], [100, 0.12, 0.12], 5, { seed: 6601, e: [1.4, 1.35, 1.2, 1] });
    for (let k = -4; k < 4; k++) {                              // the poles, and what hangs between them
      const x = k*26, z = -4.2; bar(d, [x, 0, z], [x + 0.3, 14.2, z], 0.19, 5, { seed: k, e: [1.25, 1.22, 1.15, 1] }); bar(d, [x + 0.28, 13.1, z - 0.9], [x + 0.28, 13.1, z + 1.5], 0.07); bar(d, [x + 0.28, 11.9, z - 0.7], [x + 0.28, 11.9, z + 1.0], 0.06); box(drums, [x + 0.28, ROAD_WIRE + 0.40, z + 1.2], [0.07, 0.30, 0.07], 5, { seed: k, e: [1.2, 0.7, 0.5, 1] });
      for (let i = 0; i < 6; i++) slack(d, [x + 0.28, i < 3 ? 13.2 : 12.0, z - 0.8 + (i % 3)*0.6], [x + 26.28, i < 3 ? 13.2 : 12.0, z - 0.8 + (i*2 % 3)*0.6], 0.8 + 1.6*hash(k*7 + i), 0.035, 9);
      for (let i = 0; i < 3; i++) box(drums, [x + 0.1, 9.6 + i*0.26, z + 0.25], [0.42, 0.04, 0.42], 5, { seed: i, pitch: 1.3, yaw: 0.6*i, e: [0.14, 0.14, 0.15, 1] });
    }
    auto(d, drums, -22, -6.4, 1.62, 6700); auto(d, drums, 15.5, -6.6, -1.5, 6701); stall(d, drums, 27, -7.4, 6702);
  });
  const TRI = (x, y, r) => [0, 1, 2].map(i => { const a = Math.PI/2 + i*2.0944; return [x + Math.cos(a)*r, y + Math.sin(a)*r]; });
  /** what stands in the four places */
  const holes = () => once('holes', (d, drums) => {
    { const x = STAND(0), y = 7.7;                             // 1: a payment as big as a house, and beside it the empty bracket of a sign
      for (const a of [-9.1, -3.2, 3.4, 10.0]) { box(d, [x + a, 1.8, -0.9], [0.22, 1.8, 0.22], 2, { seed: 6800 + a }); box(d, [x + a, 0.25, -0.9], [0.6, 0.25, 0.6], 0, { seed: 6801 + a }); bar(d, [x + a, 3.6, -1.0], [x + a, 0.2, -4.2], 0.12); }
      for (let i = 0; i < 6; i++) { const a = -9.1 + i*3.18; bar(d, [x + a, 0.6, -0.9], [x + a + 3.18, 3.1, -0.9], 0.06); bar(d, [x + a, 3.1, -0.9], [x + a + 3.18, 0.6, -0.9], 0.06); }
      box(d, [x - 3.1, y, -0.45], [6.5, 4.75, 0.32], 2, { seed: 6810 }); for (const s of [-1, 1]) { box(d, [x - 3.1, y + s*4.72, -0.05], [6.55, 0.16, 0.22], 5, { seed: 6811, e: [1.0, 1.05, 1.05, 1] }); box(d, [x - 3.1 + s*6.42, y, -0.05], [0.16, 4.72, 0.22], 5, { seed: 6812, e: [1.0, 1.05, 1.05, 1] }); }
      box(d, [x - 3.1, 2.55, 0.5], [6.6, 0.06, 0.55], 2, { seed: 6813 }); for (let i = 0; i < 9; i++) box(d, [x - 9.4 + i*1.58, 2.85, 1.0], [0.025, 0.26, 0.025], 2, { seed: 6814 }); box(d, [x - 3.1, 3.1, 1.0], [6.6, 0.03, 0.03], 2, { seed: 6815 });      // the walkway under it
      const bx = x + 7.5; for (const s of [-1, 1]) { box(d, [bx, y + s*3.45, -0.4], [3.45, 0.17, 0.2], 5, { seed: 6820, e: [1.3, 1.35, 1.3, 1] }); box(d, [bx + s*3.45, y, -0.4], [0.17, 3.45, 0.2], 5, { seed: 6821, e: [1.3, 1.35, 1.3, 1] }); }
      for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { bar(d, [bx + a*3.3, y + b*3.3, -0.4], [bx + a*2.3, y + b*2.3, -0.4], 0.07); box(drums, [bx + a*2.25, y + b*2.25, -0.3], [0.20, 0.10, 0.20], 2, { seed: 6822, pitch: Math.PI/2 }); }      // the bolts that held it
      const cut = (a, b, c, e, drop) => { for (let q = 0; q < 7; q++) { const f = u => [bx + lerp(a, c, u) - 4*drop*u*(1 - u), y + lerp(b, e, u), 0.05]; bar(d, f(q/7), f((q + 1)/7), 0.085, 5, { e: [0.75, 0.85, 0.82, 1] }); } }; cut(-2.0, 3.4, -0.9, 0.9, 0.5); cut(0.4, 3.4, 1.0, 1.7, 0.35); cut(1.9, 3.4, 2.4, -0.4, 0.3);      // its cables, cut
    }
    { const x = STAND(1), { x: hx, w, h } = HOLE, L = x - 10.6, R = x + 10.6, T = 9.7;      // 2: a gate of plate steel; someone has cut a clean opening in it
      const slab = (a, b, y0, y1, n) => { box(d, [(a + b)/2, (y0 + y1)/2, -0.6], [(b - a)/2, (y1 - y0)/2, 0.5], 2, { seed: 6830 + n }); for (let q = a + 0.9; q < b - 0.3; q += 1.55) box(d, [q, (y0 + y1)/2, 0.02], [0.13, (y1 - y0)/2, 0.16], 2, { seed: 6831 + q }); };
      slab(L, x + hx - w, 0, T, 0); slab(x + hx + w, R, 0, T, 1); slab(x + hx - w, x + hx + w, h, T, 2);
      for (const y of [0.8, 3.4, 6.0, 8.7]) { box(d, [(L + x + hx - w)/2, y, 0.10], [(x + hx - w - L)/2, 0.17, 0.20], 5, { seed: 6840 + y, e: [0.75, 0.8, 0.8, 1] }); box(d, [(R + x + hx + w)/2, y, 0.10], [(R - x - hx - w)/2, 0.17, 0.20], 5, { seed: 6841 + y, e: [0.75, 0.8, 0.8, 1] }); }
      for (const a of [L - 0.9, R + 0.9]) { box(d, [a, 6.1, -0.7], [1.0, 6.1, 1.2], 0, { seed: 6850 + a }); box(d, [a, 0.4, -0.7], [1.25, 0.4, 1.5], 0, { seed: 6851 + a }); }
      box(d, [x, 10.95, -0.7], [11.6, 1.35, 0.9], 0, { seed: 6852 });
      [-7.9, -4.6, -1.3].forEach((a, i) => {                    // the trading machines it did stop
        const m = x + a, z = 4.2; box(d, [m, 1.55, z], [1.25, 1.55, 0.7], 2, { seed: 6860 + i }); box(d, [m, 3.95, z - 0.1], [1.35, 1.05, 0.32], 2, { seed: 6863 + i }); box(d, [m, 1.75, z + 0.85], [1.15, 0.07, 0.32], 2, { seed: 6866 + i, pitch: 0.35 }); box(d, [m, 0.12, z], [1.45, 0.12, 0.95], 0, { seed: 6869 + i });
        bar(d, [m - 1.3, 5.0, z + 0.32], [m + 1.3, 2.9, z + 0.32], 0.07, 5, { e: [1.9, 0.35, 0.25, 1] }); });
    }
    { const x = STAND(2) - 2.6;                                // 3: the wall of known suspects
      box(d, [x, 6.9, -0.5], [9.4, 5.9, 0.3], 5, { seed: 6880, e: [0.9, 0.7, 0.55, 1] }); for (const s of [-1, 1]) { box(d, [x + s*9.5, 6.4, -0.4], [0.35, 6.4, 0.5], 2, { seed: 6881 }); bar(d, [x + s*9.5, 10, -0.8], [x + s*9.5, 0.1, -5], 0.13); } box(d, [x, 12.9, -0.4], [9.9, 0.2, 0.55], 2, { seed: 6882 }); box(d, [x, 0.9, -0.4], [9.9, 0.2, 0.55], 2, { seed: 6883 });
      const p = x - 11.6; box(d, [p, 5.2, 8.4], [0.16, 5.2, 0.16], 2, { seed: 6884 }); box(d, [p, 0.3, 8.4], [0.8, 0.3, 0.8], 0, { seed: 6885 }); box(drums, [p + 0.35, 10.8, 8.0], [0.75, 0.85, 0.75], 2, { seed: 6886, pitch: -1.15, yaw: 0.72 });      // the searchlight
    }
    { const x = STAND(3);                                      // 4: the adviser's own house, shut
      box(d, [x, 7.0, -1.2], [9.6, 7.0, 0.8], 5, { seed: 6890, e: [0.75, 0.82, 0.80, 1] }); box(d, [x, 13.4, -0.2], [9.9, 0.18, 1.1], 0, { seed: 6891 }); for (const s of [-1, 1]) box(d, [x + s*8.9, 6.6, -0.2], [0.7, 6.6, 0.5], 0, { seed: 6892 + s });
      box(d, [x, 10.4, 0.35], [8.2, 0.42, 0.42], 2, { seed: 6893 }); for (const s of [-1, 1]) box(d, [x + s*7.9, 5.9, 0.15], [0.14, 4.6, 0.2], 2, { seed: 6894 });     // the box the shutter rolls out of, and its rails
      box(d, [x, 0.35, 0.4], [9.4, 0.35, 1.3], 0, { seed: 6896 });
    }
  });
  /** the gap itself, once the street stands: posters, lights, and everybody who does not notice. seen(i): how far we have been shown place i */
  function breaks(S, t, n) {
    const NEAR = 34, WIDE = 71, at = i => i < 0 ? STAND(0) - 9 : STAND(i), m = ease(t/2.0), back = n === 3 ? ease((t - 2.7)/2.2) : 0, D = lerp(NEAR + 1.5*(1 - ease(t/5)), WIDE, back), cx = lerp(lerp(at(n - 1), at(n), m), 0, back);
    const foot = lerp(0.755, 0.735, back), f = 540/Math.tan(21.5*Math.PI/180), ey = lerp(2.3, 6.5, back);
    S.camera([cx, ey, D], [cx, ey, 0], 43, { shy: 1 - foot*2 + ey*f/D/540, drift: 0 });
    const on = i => i < n ? 1 : i === n ? ramp(t, 0.8, 1.7) : 0, cold = [0.72, 0.96, 0.87], level = reel(S.T), live = lerp(1, 0.9, back);
    const o = { haze: [0.095, 0.150, 0.127], fog: lerp(0.0062, 0.0034, back), thin: 0.022, spread: 2, floor: 0.6, sun: [0, 0, -1], amb: mul([0.15, 0.19, 0.18], 1 + 0.5*back), keyC: mul([0.22, 0.29, 0.27], 0.7 + 0.5*back), key: [-0.55, 0.55, 0.62], screen: mul(GLOW, 0.55*level), occ: 0.5, vary: 0.7, play: 0, time: t };
    const d = [], G = [], L = [], P = [], X = [0, 1, 2, 3].map(STAND), beam = 0.32*Math.sin(t*0.9 + 0.4);
    const show = (i, draw) => { if (Math.abs(X[i] - cx) < D*0.72 + 14) draw(X[i], on(i)); };
    const posters = [];                                        // [name, place, half size, options]
    show(0, (x, k) => {
      posters.push(['pay', [x - 3.1, 7.7, -0.05], [6.25, 4.55], { on: 0.10 + 0.95*k*live, paper: 0.4 }]);
      const T = TRI(x + 7.5, 7.2, 2.15), breath = 0.55 + 0.45*Math.sin(t*1.9);
      for (let e = 0; e < 3; e++) for (let q = 0; q < 7; q++) { const a = T[e], b = T[(e + 1) % 3], u = q/7 + 0.03, v = u + 0.085; L.push(lerp(a[0], b[0], u), lerp(a[1], b[1], u), -0.1, lerp(a[0], b[0], v), lerp(a[1], b[1], v), -0.1, ...BONE, k*(0.45 + 0.55*breath), lerp(5, 3, back)); }
      const spark = Math.max(0, Math.sin(t*2.3))**24*k; G.push(x + 6.6, 8.6, 0.15, ...WARM, 0.9*spark, 0.14, x + 6.6, 8.6, 0.15, ...WARM, 0.25*spark, 1.2); for (const [a, b] of [[6.6, 8.6], [8.5, 9.4], [9.9, 7.3]]) G.push(x + a, b, 0.2, 1.0, 0.55, 0.25, 0.7*k, 0.11);      // bare copper, where the sign was cut away
      for (let i = 0; i < 7; i++) { const dir = i % 2 ? 1 : -1, w = ((hash(i + 60)*30 + dir*t*1.15 + 60) % 30) - 15; P.push(x + w, 0, 3.4 + i*0.7, 1.68 + 0.14*hash(i + 61), (Math.floor(t*2.2 + i*0.6) % 2)*2, 0, dir); }
    });
    show(1, (x, k) => {
      posters.push(['rule', [x, 10.95, 0.24], [9.9, 1.2], { on: 0.10 + 0.75*k, paper: 1.2 }]);
      [-7.9, -4.6, -1.3].forEach((a, i) => { const stopped = ramp(t, n === 1 ? 0.5 + i*0.25 : -1, n === 1 ? 0.7 + i*0.25 : 0); posters.push(['chart', [x + a, 3.95, 4.44], [1.2, 0.92], { on: 0.40 + 0.35*(1 - stopped), paper: 0.3 }]); if (stopped > 0) posters.push(['halted', [x + a, 3.55, 4.62], [1.45, 0.42], { on: 0.85*stopped, paper: 0.5 }]); });
      const glide = n === 1 ? ease((t - 1.3)/2.4) : 1, z = lerp(-7, 5.2, glide), hx = x + HOLE.x, show_ = n > 1 || t > 0.9;
      for (const s of [-1, 1]) light(d, [hx + s*(HOLE.w + 0.03), HOLE.h/2, -0.06], [0.035, HOLE.h/2, 0.03], GLOW, 0.9*k); light(d, [hx, HOLE.h + 0.03, -0.06], [HOLE.w + 0.05, 0.035, 0.03], GLOW, 0.9*k);     // the cut edge, bright where it is fresh
      if (show_) { box(d, [hx, 3.35, z - 0.14], [1.47, 2.97, 0.10], 2, { seed: 6900 }); posters.push(['chat', [hx, 3.35, z], [1.40, 2.90], { on: 1.15, paper: 0 }]); G.push(hx, 0.12, z + 0.8, ...GLOW, 0.24, -3.4, hx, 3.3, z - 0.6, ...GLOW, 0.10, 4.2); }
    });
    show(2, (x, k) => {
      const wall = x - 2.6, lampAt = [wall - 11.0, 10.6, 7.6], hit = [wall - 0.6 + beam*9, 6.6, -0.1];
      posters.push(['suspects', [wall, 6.9, -0.16], [9.1, 5.65], { on: 0.10 + 0.30*k, paper: 1.0 }]);
      for (let i = 0; i < 13; i++) { const u = (i + 0.5)/13, r = 0.5 + 3.6*u; G.push(...lerp3(lampAt, hit, u), 0.95, 1.0, 0.92, 0.030*k*(1 - 0.5*u), r*0.62); } G.push(...lampAt, 1.0, 1.0, 0.95, 0.9*k, 0.55);
      const walk = n === 2 ? ease((t - 0.9)/3.0) : 1, px = lerp(wall + 6.2, x + 9.7, walk), step = walk > 0 && walk < 1 ? t*7 : 0.6, y = 3.95 + 0.10*Math.abs(Math.sin(step)), z = 4.6;
      for (const s of [-1, 1]) { const a = 0.55*Math.sin(step)*s, knee = [px + s*0.42 + Math.sin(a)*0.75, 0.95, z - 0.12], hip = [px + s*0.42, 1.85, z - 0.12], foot_ = [knee[0] + Math.sin(a*0.5 - 0.15)*0.6, 0.14 + 0.18*Math.max(0, -Math.sin(a)), z - 0.12]; bar(d, hip, knee, 0.16, 5, { e: [1.5, 1.6, 1.6, 1] }); bar(d, knee, foot_, 0.13, 5, { e: [1.5, 1.6, 1.6, 1] }); box(d, [foot_[0] + 0.16, 0.10, z - 0.1], [0.34, 0.10, 0.20], 5, { e: [1.2, 1.2, 1.2, 1] }); }
      box(d, [px, y, z - 0.10], [1.66, 2.28, 0.08], 5, { seed: 6901, e: [0.7, 0.72, 0.7, 1] }); posters.push(['fresh', [px, y, z], [1.60, 2.22], { on: 0.10 + 0.20*k, paper: 0.35 }]); posters.push(['tag', [px + 1.25, y + 2.05, z + 0.12], [0.86, 0.48], { on: 0.95*k + 0.05, paper: 0.2 }]);
    });
    show(3, (x, k) => {
      const shut = n === 3 ? ease((t - 1.5)/0.9) : 0, H = lerp(0.5, 3.75, shut);
      posters.push(['advice', [x, 5.6, 0.02], [7.7, 4.55], { on: lerp(3.0, 0.30, shut), paper: 0.3 }]); posters.push(['board', [x, 12.0, -0.36], [6.2, 1.05], { on: lerp(1.0, 0.34 + 0.56*back, shut), paper: 0.9 }]);
      box(d, [x, 10.2 - H, 0.22], [7.8, H, 0.07], 6, { seed: 6902, e: [0.95, 1.05, 1.08, 1] }); box(d, [x, 10.2 - 2*H, 0.28], [7.8, 0.12, 0.12], 5, { seed: 6903, e: [1.4, 1.4, 1.3, 1] });      // it comes down on the screen, and nobody says so
      for (let i = 0; i < 5; i++) { const px = x - 6.8 + i*3.4 + 0.5*(hash(i + 70) - 0.5), z = 6.0 + 0.9*hash(i + 71), tall = 2.05, hand = [px + 0.121*tall, 0.715*tall, z + 0.05], big = lerp(1, 2.15, back), up = lerp(3.55, 4.1 + (i % 2)*2.3, back) + 0.05*Math.sin(t*1.3 + i); P.push(px, 0, z, tall, 16, 0.8, 1); box(d, hand, [0.075, 0.15, 0.01], 3, { e: [...GLOW, 1.0] });
        const at = lerp(px + 0.1, x - 1.4 + (i - 2)*2.75, back); L.push(hand[0], hand[1] + 0.2, z, at, up - 0.42*big, z, ...GLOW, 0.45, 2); posters.push(['online', [at, up, z], [1.28*big, 0.40*big], { on: 1.0 + 0.25*back, paper: 0 }]); G.push(...hand, ...GLOW, 0.20, 0.30); }
    });
    const main = X[n]; S.lamp([lerp(main - 5, -30, back), 15, lerp(12, 22, back)], lerp(12, 24, back), cold, lerp(2.4*on(n), 2.3, back)); S.lamp([lerp(main + 7, 22, back), 12, lerp(10, 22, back)], lerp(9, 24, back), cold, lerp(1.5*on(n), 2.0, back));
    if (n >= 1) S.lamp(n === 2 ? [STAND(2) - 3.2 + beam*9, 7, 5.5] : [STAND(1) + HOLE.x, 3.4, n === 1 ? lerp(-4, 8, ease((t - 1.3)/2.4)) : 8], n === 2 ? 6 : 5, n === 2 ? [1.0, 0.98, 0.88] : GLOW, n === 2 ? 2.2*on(2) : 1.3);
    place(S, o, (cam, mirrored) => { Sets.boxes(cam, holes(), o); Sets.boxes(cam, d, o); for (const [name, p, h, q] of posters) Sets.poster(cam, name, p, h, o, q); if (!mirrored) Sets.boxes(cam, bazaar(), o);      /* the street behind comes last: what stands before it is then never shaded twice */ if (P.length) Sets.people(cam, P, { side: [0, 1], light: mul(GLOW, 0.16) }); },
      { wire: [crossing(ROAD_WIRE, -3.0, 130, 26, { drop: 0.35, thick: lerp(0.06, 0.09, back) }), { along: [1, 0, 0], at: -70 + (t*30 + n*37) % 160, k: 1.8, tail: 0.08 }], lights: cam => { Sets.lines(cam, L); if (!cam.flip) Sets.glows(cam, G); }, wet: 0.08, road: [4.5, 4.5, 0, 0] });
    for (let i = 0; i <= n; i++) S.name('hole' + (i + 1), [X[i], 0, 1.2]);
    S.name('hole', [X[n], 6, 0]);
    S.post.vig = 0.4; S.post.glow = 0.5; S.post.soft = 0.7;
  }

  /** something heavy lands: the picture jumps by kick(seconds since), and dust rolls out along the ground */
  const kick = (age, k = 0.12) => age > 0 ? k*Math.exp(-age*7)*Math.cos(age*38) : 0;
  function dust(D, x, z, age, tone, { n = 60, wide = 6, k = 0.05 } = {}) {
    if (age <= 0 || age > 5) return;
    for (let i = 0; i < n; i++) { const a = hash(i)*6.283, far = 1 - Math.exp(-age*2), r = wide*(0.3 + far*(0.2 + hash(i + 70))); D.push(x + Math.cos(a)*r*1.2, 0.2 + (1 - Math.exp(-age*1.4))*wide*0.38*hash(i + 20)**2, z + Math.abs(Math.sin(a))*r*0.6, ...tone, k*Math.exp(-age*0.9)*hash(i + 8), wide*(0.10 + 0.18*hash(i + 33))); }
  }

  /* ---------- the breaker: the one thing in this city made to stop it ---------- */
  /** a knife switch at [x, y, z] (its foot), s its size; open 1 = lever thrown out toward us, 0 = driven home */
  const SLATE = { e: [0.34, 0.37, 0.42, 1] }, COPPER = { e: [1.45, 1.05, 0.62, 1] }, HANDLE = { e: [2.0, 1.62, 0.88, 1] };
  function breaker(d, [x, y, z], s, open, { seed = 900, yaw = 0 } = {}) {
    const c = Math.cos(yaw), k = Math.sin(yaw), at = (a, b, e) => [x + (a*c + e*k)*s, y + b*s, z + (e*c - a*k)*s], put = (p, h, kind, n, o = {}) => box(d, at(...p), mul(h, s), kind, { seed: seed + n, yaw, ...o });
    put([0, 3.2, 0], [1.75, 3.2, 0.30], 0, 0); put([0, 3.2, 0.33], [1.42, 2.85, 0.06], 5, 1, SLATE);
    for (const a of [-1.52, 1.52]) for (const b of [0.35, 6.05]) put([a, b, 0.34], [0.09, 0.09, 0.07], 4.75, 2 + a + b, COPPER);
    for (const a of [-0.72, 0.72]) {                           // two poles: a jaw above, a hinge below
      put([a, 5.05, 0.55], [0.24, 0.34, 0.16], 4.75, 10 + a, COPPER);
      for (const e of [-0.13, 0.13]) put([a + e, 5.05, 0.92], [0.045, 0.36, 0.30], 4.75, 12 + a + e, COPPER);
      put([a, 1.45, 0.62], [0.26, 0.32, 0.24], 4.75, 16 + a, COPPER);
    }
    const ang = open*1.32, blade = l => [0, 1.45 + Math.cos(ang)*l, 0.92 + Math.sin(ang)*l];
    for (const a of [-0.72, 0.72]) { const m = blade(1.95); put([a, m[1], m[2]], [0.085, 2.0, 0.17], 4.75, 20 + a, { ...COPPER, pitch: ang }); }
    const bar = blade(3.35), grip = blade(4.15); put([0, bar[1], bar[2]], [0.98, 0.16, 0.15], 4.75, 24, { ...HANDLE, pitch: ang });
    put([0, grip[1], grip[2]], [0.19, 0.86, 0.19], 4.75, 25, { ...HANDLE, pitch: ang });
    return { grip: at(...blade(4.9)), jaw: at(0, 5.05, 1.0), foot: at(0, 1.45, 0.9) };
  }

  /* ---------- ruko.1: faster, and faster, and then nothing ---------- */
  function stop(S, t) {
    if (t < 8.45) {
      const T = Math.min(t, 6.4), u = T/6.4, off = ramp(t, 7.0, 7.7), lit = 1 - off, going = t < 6.4, Z = 30 - 1010*Math.pow(u, 2.7), fast = Math.pow(u, 1.7), lean = ramp(u, 0.12, 1), shake = 0.10*fast;
      const eye = [lerp(-5.5, 1.6, ramp(u, 0, 0.8)) + shake*Math.sin(T*31), lerp(2.4, 6.4, ramp(u, 0.1, 1)) + shake*Math.sin(T*37 + 1), Z];
      S.camera(eye, [eye[0] + lerp(0.3, 1.0, u), eye[1] + lerp(22.6, 27, u), Z - 96], lerp(58, 82, fast), { shx: 0.30*(1 - ramp(u, 0, 0.7)), roll: 0.17*Math.pow(u, 2.2) });
      // one heartbeat. At first every tower keeps its own time; then they fall into step. It quickens, but stays under two beats a second
      const beat = 0.55*T + 0.085*T*T, o = { haze: mul([0.34, 0.58, 0.46], (0.85 + 0.35*u)*lit), fog: 0.0017, thin: 0.0036, spread: 22, floor: 0.09, sun: [0.02, 0.03, -1], amb: mul([0.17, 0.225, 0.205], lit*lit), screen: mul(GLOW, 1.45), street: mul(GLOW, 1.15*lit), off: off > 0 ? off*1.02 : -1, vary: 0.35, occ: 0.86, play: 1, time: T, glass: 0.4,
        lean: 11.5*lean, beat: [beat, 0.62, ramp(T, 1.0, 3.4)] };
      // from "flood" the one wire is two, then four, then everywhere
      const more = [[], [], []];
      for (let i = 0; i < 27; i++) { const on = ramp(T, 2.4 + 3.4*Math.pow(i/27, 0.6), 2.7 + 3.4*Math.pow(i/27, 0.6)); if (on <= 0) continue;
        const a = -0.35 + 3.8*hash(i + 5000), r = 8 + 9*hash(i + 5040), x = Math.cos(a)*r*1.05, y = 11 + Math.sin(a)*r*0.9 + 5*hash(i + 5080); more[i % 3].push(x, y, 60, x, y, lerp(60, MONOLITH + 60, on), ...mul(GLOW, 0.75), 0.9*lit, 0.030, 0); }
      const near = -Z, pulse = n => ({ at: near + 420*((beat*1.6 + n*0.37) % 1) - 20, k: 5*lit, tail: 0.02 });
      street(S, o, { rain: lit, wire: [mul(GLOW, 0.95*lit), 1 + u, pulse(0)], extra: cam => more.forEach((d, n) => Sets.wire(cam, d, o, pulse(n + 1))) });
      if (going) { const p = S.cam.vp, far = [5.2, 9, MONOLITH], w = p[3]*far[0] + p[7]*far[1] + p[11]*far[2] + p[15]; S.post.rush = [0.5 + 0.5*(p[0]*far[0] + p[4]*far[1] + p[8]*far[2] + p[12])/w, 0.5 + 0.5*(p[1]*far[0] + p[5]*far[1] + p[9]*far[2] + p[13])/w, 0.10*Math.pow(u, 3)]; }
      S.name('mouth', [0, 1.1, 1.2]);
    } else {                                                   // in the dark, the switch. It is thrown, and we fall with it to the wire it has cut
      const HIT = 9.06, D = 16, thrown = Math.pow(clamp((t - HIT + 0.17)/0.17), 2.6), fall = ease((t - HIT - 0.04)/0.46), lit = ramp(t, 8.48, 8.74), age = Math.max(0, t - HIT), jolt = t > HIT ? 0.16*Math.exp(-age*9)*Math.cos(age*46) : 0, d = [], G = [];
      S.camera([0, lerp(8.5, 3.0, fall) + jolt*(1 - fall), D], [0, lerp(8.5, 3.0, fall) + jolt*(1 - fall), 0], 44);
      const o = { haze: mul([0.050, 0.034, 0.018], lit), fog: 0.010, thin: 0.03, spread: 1.5, floor: 0.6, sun: [0, 0, -1], amb: mul([0.050, 0.050, 0.055], lit) };
      breaker(d, [0, 6.35, -0.9], 1.12, 1.12*thrown, { seed: 900 });
      box(d, [0, 9, -2.4], [60, 14, 1], 0, { seed: 960 });
      S.lamp([-4.6, 9.8, 5.6], 7.2, WARM, 1.9*lit); S.lamp([2.6, 9.0, 6.0], 4.8, WARM, 2.6*lit*(1 - 0.55*fall)); S.lamp([0, 2.6, 5.4], 5.0, WARM, 0.60*lit*fall);
      // the wire: dead straight across the frame. When we have come to rest its height and its two ends stand at fixed pixels, where the bar of रुको goes
      const half = Math.tan(22*Math.PI/180), y = 3.0 + (540 - 452)/540*half*S.tall*D, reach = (1320 - 960)/960*half*(16/9)*D;
      const gap = reach*out((t - HIT)/0.22), W2 = [], hot = 1.1*Math.exp(-age*0.75), line = mul(BONE, 0.92*lit);
      for (const s of [-1, 1]) {
        W2.push(s*40, y, 0, s*gap, y, 0, ...line, 1, 0.088, 0);
        if (t > HIT) { for (let i = 0; i < 6; i++) W2.push(s*(gap + i*0.16), y, 0.01, s*(gap + (i + 1)*0.16), y, 0.01, 1.0, 0.42, 0.08, 0.75*hot*Math.pow(1 - i/6, 1.6), 0.088, 0); G.push(s*gap, y, 0.05, ...WARM, 0.55*hot, 0.20, s*gap, y, 0.05, ...WARM, 0.10*hot + 0.02, 0.8); }
      }
      if (t > HIT && age < 1.2) for (let i = 0; i < 40; i++) {  // sparks where it parted
        const s = i % 2 ? 1 : -1, v = 1 + 4*hash(i + 40), p = [s*gap*Math.min(1, 0.2 + hash(i)) , y + (0.6 + 2.2*hash(i + 80))*age - 4.9*age*age, 0.2 + v*0.3*age];
        G.push(p[0] + s*v*0.5*age, Math.max(0.03, p[1]), p[2], ...WARM, 0.9*Math.pow(1 - age/1.2, 2), 0.022);
      }
      place(S, o, cam => Sets.boxes(cam, d, o), { wire: [W2, {}], lights: cam => Sets.glows(cam, G), wet: 0.12 });
      S.name('mouth', [0, y, 0]);
    }
    S.post.drain = ramp(t, 7.0, 7.7);
    S.post.vig = 0.6;
  }

  /* ---------- ruko.2: the windows come back in reverse, and it stands still before she has sent anything ---------- */
  const back = t => 1 - Math.pow(1 - clamp((t - 0.35)/1.9), 2.6);                 // the same curve as the clock in scene.js
  function rewind(S, t) {
    const k = back(t), near = ease(t/3.4);
    S.camera(lerp3([HX - 10, HY - 3, 66], BESIDE.eye, near), lerp3([HX - 1, HY + 3, 0], BESIDE.look, near), 40, { shx: lerp(0.42, BESIDE.shx, near), drift: 0 });
    const level = reel(3.2 - 3*k)*lerp(1, 0.8, k), warm = ramp(t, 1.9, 2.6), o = { haze: mul([0.055, 0.075, 0.075], 0.2 + 0.8*k), fog: 0.0026, thin: 0.004, spread: 3, floor: 0.35, sun: [-0.5, 0.05, -1], amb: mul([0.24, 0.28, 0.28], 0.15 + 0.85*k), keyC: mul([0.28, 0.34, 0.34], k), key: [-0.7, 0.55, 0.45],
      screen: mul(GLOW, 0.36*level), occ: 0.62, pane: mul([0.10, 0.115, 0.125], k), off: 1.02 - 1.04*k, her: [HER.seed, HER.i, HER.j, 2], herC: WARM, time: 3.2 - 3*k };
    herLamps(S, warm, 0.8*warm);
    Sets.boxes(S.cam, herTower(), o); Sets.boxes(S.cam, herTowerRow(), o); Sets.sky(S.cam, o);
    herRoom(S, S.cam, o, { warm: Math.max(0.02, warm), phone: 0.8*warm, sway: 0.008*Math.sin(S.L*0.7) });
    Sets.wire(S.cam, herWire(), o, { along: [1, 0, 0], at: lerp(HX + 46, HX, k), k: 3*(1 - ramp(t, 2.0, 3.2)), tail: 0.05, colour: [1.0, 0.85, 0.62] });
    beside(S, 0.8*ramp(t, 1.6, 3.0)); S.name('meera', [HX - 0.2, HY + 0.05, 0.5]);
    S.post.vig = 0.62;
  }

  /* ---------- after the stop: grey, still, and only people carry light ---------- */
  const STILL = { haze: [0.070, 0.084, 0.090], fog: 0.0045, thin: 0.010, spread: 6, floor: 0.35, sun: [0, 0.02, -1], amb: [0.14, 0.165, 0.17] };
  const DEAD = { ...STILL, haze: [0.29, 0.34, 0.36], fog: 0.0017, thin: 0.0036, spread: 22, floor: 0.10, screen: mul(GLOW, 0.10), occ: 0.30, vary: 0.6 };     // the city with its power cut
  const STEEL = [0.30, 0.33, 0.35];                            // the wire with nothing running in it
  /** someone with a lamp: draws the figure and returns its lamp */
  const flicker = (S, i = 0) => 0.93 + 0.05*Math.sin(S.L*7.3 + i*5) + 0.02*Math.sin(S.L*17 + i*2);
  function carrier(list, G, [x, y, z], tall, pose, on, flip = 1) {
    const lamp = [x + flip*0.193*tall, y + 0.46*tall, z + 0.02];
    list.push(x, y, z, tall, pose, on, flip); G.push(...lamp, ...WARM, on, 0.042*tall, ...lamp, ...WARM, 0.10*on, 0.36*tall);
    return lamp;
  }

  /* ---------- solution.6: one wire, three places on it. The message is guarded, the known suspects are listed; where the money lands is not ---------- */
  const TIP = 0, NAMES = 4.4, PAYS = 8.9, LANDS = 12.9, LINE = 5.3;    // along the wire: the message, the lists of suspects, the stretch between, the payee; and the height of the wire
  const threePlaces = () => once('threePlaces', d => {
    for (const x of [TIP, NAMES]) {
      for (const s of [-1, 1]) { box(d, [x + s*1.86, 3.3, -0.6], [0.32, 3.3, 0.7], 0, { seed: 3000 + s + x }); box(d, [x + s*1.86, 0.2, -0.6], [0.34, 0.2, 0.9], 0, { seed: 3004 + s + x }); }
      box(d, [x, 6.9, -0.6], [2.18, 0.36, 0.85], 0, { seed: 3002 + x }); box(d, [x, 6.42, 0.05], [0.75, 0.09, 0.16], 2, { seed: 3022 });
      for (let k = -4; k <= 4; k++) box(d, [x + k*0.36, 0.95, 0.0], [0.035, 0.95, 0.035], 2, { seed: 3010 + k }); for (const y of [0.25, 1.75]) box(d, [x, y, 0.0], [1.6, 0.05, 0.05], 2, { seed: 3020 + y });
    }
    box(d, [NAMES, 3.85, -0.62], [1.42, 1.85, 0.12], 5, { seed: 3024, e: [0.55, 0.42, 0.32, 1] });                       // the lists: cards pinned in rows, too small to read
    // the payee: a house with a door, no name, and no light
    const x = LANDS; for (const s of [-1, 1]) box(d, [x + s*2.55, 5.2, -2.6], [1.45, 5.2, 2.0], 0, { seed: 3030 + s }); box(d, [x, 7.6, -2.6], [1.1, 2.8, 2.0], 0, { seed: 3032 }); box(d, [x, 2.4, -4.4], [1.1, 2.4, 0.1], 0, { seed: 3033 });
    for (const s of [-1, 1]) box(d, [x + s*1.12, 2.4, -0.62], [0.09, 2.4, 0.1], 2, { seed: 3034 + s }); box(d, [x, 4.86, -0.62], [1.2, 0.08, 0.1], 2, { seed: 3036 });
    box(d, [x + 1.95, 2.3, -0.56], [0.52, 0.20, 0.04], 2, { seed: 3037 }); box(d, [x, 0.12, -0.2], [1.8, 0.12, 0.8], 0, { seed: 3038 });
    for (let k = -8; k < 11; k++) box(d, [k*14 + 4, 14 + 13*hash(k + 3050), -44 - 14*hash(k + 3070)], [5.8, 14 + 13*hash(k + 3050), 7], 1, { seed: k + 3090 });
  });
  function unguarded(S, t) {
    const HIT = 4.9, fall = clamp((t - 4.4)/(HIT - 4.4)), age = Math.max(0, t - HIT), hit = t >= HIT, jolt = kick(age, 0.13), shut = Math.pow(clamp((t - 5.35)/0.24), 2.2);
    S.camera([1.0 + 0.4*ease(t/8), 2.6 + jolt, 22.4 - 1.0*ease(t/8)], [1.0 + 0.4*ease(t/8), 3.5 + jolt, 0], 44, { drift: 0.2, shy: -0.02 });
    const cool = ramp(t, 0.3, 0.9), list = ramp(t, 1.3, 1.9), run = ease((t - 2.3)/1.5), dark = ramp(t, 2.6, 3.4), on = ramp(t, 5.55, 5.9), COLD = [0.80, 0.90, 1.0];
    const o = { ...STILL, haze: [0.15, 0.176, 0.19], fog: 0.0085, amb: [0.24, 0.28, 0.295], screen: mul(GLOW, 0.24), occ: 0.35, vary: 0.6 }, d = [], G = [], D = [];
    box(d, [TIP, 3.75, -0.45], [1.42, 1.75, 0.07], 10, { seed: 3100, e: [...mul(COLD, 1.05*cool), 1] });              // the message itself, behind its bars
    light(d, [TIP, 6.30, 0.08], [0.62, 0.035, 0.10], COLD, 1.1*cool); G.push(TIP, 6.1, 0.3, ...COLD, 0.09*cool, 1.9);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const h = hash(r*7 + c + 3200); if (h > 0.90) continue; light(d, [NAMES - 1.08 + c*0.54 + 0.03*(h - 0.5), 5.28 - r*0.56, -0.47], [0.20, 0.215, 0.01], COLD, (0.34 + 0.40*h)*list); for (let q = 0; q < 3; q++) box(d, [NAMES - 1.08 + c*0.54 - 0.03*q, 5.38 - r*0.56 - q*0.10, -0.455], [0.13 - 0.03*q, 0.014, 0.006], 5, { e: [0.1, 0.1, 0.1, 1] }); }
    light(d, [NAMES, 6.30, 0.08], [0.62, 0.035, 0.10], COLD, 1.1*list); G.push(NAMES, 6.1, 0.3, ...COLD, 0.09*list, 1.9);
    S.lamp([lerp(TIP, (TIP + NAMES)/2, list), 5.9, 3.0], lerp(4.2, 5.6, list), COLD, lerp(1.2*cool, 1.0, list));
    const px = lerp(TIP + 1.6, LANDS, run); S.lamp(hit ? [PAYS - 1.5, 8.2, 6.4] : [LANDS - 1.6, 5.6, 4.6], hit ? 6.0 : 5.2, hit ? WARM : COLD, hit ? 0.4 + 1.5*on : 0.9*dark);
    S.lamp([LANDS, 4.0, 3.4], 3.4, WARM, 0.85*on);
    if (t > 4.4) {
      const y = 0.05 + 30*(1 - fall*fall), b = breaker(d, [PAYS, y, 0.35], 1.12, 1 - shut, { seed: 3120 });
      box(d, [PAYS, y - 0.0, 0.5], [2.4, 0.22, 1.2], 0, { seed: 3160 });
      G.push(b.jaw[0], b.jaw[1] + 1.05, b.jaw[2], ...WARM, on, 0.15, b.jaw[0], b.jaw[1] + 0.9, b.jaw[2], ...WARM, 0.13*on, 1.3);
    }
    dust(D, PAYS, 1, age, lerp3([0.34, 0.37, 0.40], [0.62, 0.40, 0.20], on), { n: 80 });
    const steel = crossing(LINE, 0.35, 60, 4, { colour: STEEL, k: 1, thick: 0.045, drop: 0.02 }), warm = t > 5.5 ? cable([[LANDS + 0.2, LINE, 0.36], [PAYS, LINE, 0.36]], mul(WARM, 0.95), on, 0.045, 0.02) : [];
    place(S, o, cam => { Sets.boxes(cam, threePlaces(), o); Sets.boxes(cam, d, o); }, { wire: [steel.concat(warm), { along: [1, 0, 0], at: px, k: run > 0 && run < 1 ? 5 : 0, tail: 0.5, colour: [1.0, 0.82, 0.55] }], lights: cam => { Sets.glows(cam, G); if (!cam.flip) Sets.glows(cam, D); }, wet: 0.1, road: [4, 4, 0, 0] });
    S.name('message', [TIP, 0, 1]); S.name('lists', [NAMES, 0, 1]); S.name('payee', [LANDS, 0, 1]);
    S.post.vig = 0.5;
  }

  /* ---------- solution.1: who is at the other end ---------- */
  const doorWall = () => once('door', (d, drums) => {
    box(d, [-10.6, 20, 0], [10, 20, 0.5], 0, { seed: 1000 }); box(d, [11.4, 20, 0], [10, 20, 0.5], 0, { seed: 1001 }); box(d, [0.4, 21.4, 0], [1.02, 18.6, 0.5], 0, { seed: 1002 });
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) box(d, [s*9.6 + 0.4, 17, 9 + k*11], [1.6, 17 + 6*hash(k + s*5 + 9), 4.6], 0, { seed: 1010 + k + s*20 });     // an alley with no windows at all
    for (const s of [-1, 1]) box(d, [s*11.6 + 0.4, 18, 50], [1, 18, 60], 0, { seed: 1005 + s });
    for (const s of [-1, 1]) box(d, [0.4 + s*0.98, 1.42, 0.45], [0.06, 1.42, 0.14], 2, { seed: 1040 + s }); box(d, [0.4, 2.86, 0.45], [1.04, 0.06, 0.14], 2, { seed: 1042 });
    box(d, [2.15, 1.72, 0.54], [0.42, 0.16, 0.03], 2, { seed: 1043 });                    // the plate where a name should be
    for (const s of [-1, 1]) { box(d, [0.4 + s*2.6, 1.6, -24], [0.1, 2.0, 23.4], 0, { seed: 1045 + s }); for (let k = 0; k < 20; k++) box(d, [0.4 + s*1.85, 1.35, -3.0 - k*2.1], [0.62, 1.35, 0.86], 2, { seed: 1060 + k + s*30 }); }
    box(d, [0.4, 3.5, -24], [2.6, 0.1, 23.4], 0, { seed: 1047 }); box(d, [0.4, 0.0, -24], [2.6, 0.03, 23.4], 0, { seed: 1048 }); chair(d, 0.5, -8.2, 0.4, 1090);        // rows of machines going back a long way, and one empty chair
    for (const [mx, my] of [[-1.7, 1.5], [-2.6, 1.5], [-1.7, 2.3]]) { box(d, [mx, my, 0.60], [0.33, 0.30, 0.10], 5, { seed: 1070 + mx, e: [1.2, 1.2, 1.1, 1] }); box(drums, [mx, my + 0.05, 0.71], [0.13, 0.02, 0.13], 5, { seed: 1071, pitch: Math.PI/2, e: [2.2, 2.2, 2.1, 1] }); slack(d, [mx, my + 0.3, 0.62], [mx - 0.4, 6.4, 0.62], 0.15, 0.022, 4); }     // meters
    for (const px of [-3.8, 4.3, 5.2]) box(drums, [px, 10, 0.66], [0.10, 10, 0.10], 5, { seed: 1075 + px, e: [0.9, 0.9, 0.92, 1] }); for (const [ax, ay] of [[4.8, 6.2], [-3.0, 7.6], [5.6, 9.4]]) box(d, [ax, ay, 0.85], [0.50, 0.32, 0.32], 5, { seed: 1080 + ax, e: [1.5, 1.5, 1.45, 1] });
    box(d, [0.4, 0.07, 0.9], [1.5, 0.07, 0.7], 0, { seed: 1049 });
  });
  function unnamed(S, t) {
    const go = ease((t - 0.5)/3.7), beam = ease((t - 0.1)/2.3);
    S.camera([lerp(-1.6, -0.5, go), lerp(3.0, 1.75, go), lerp(64, 8.2, go)], [lerp(0.2, 0.55, go), lerp(4.6, 2.1, go), 0], 40, { shx: 0.42, drift: 0.5 });
    const pulse = 0.55 + 0.45*Math.pow(Math.max(0, Math.sin(S.L*1.4)), 6), d = [];
    const swing = lerp(0.42, 1.42, ease((t - 2.5)/2.6)); box(d, [-0.50 + 0.88*Math.cos(swing), 1.40, 0.28 - 0.88*Math.sin(swing)], [0.88, 1.38, 0.05], 2, { seed: 1050, yaw: swing });        // it stands ajar; then, with nobody at it, it opens
    for (let k = 0; k < 20; k++) for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { const h = hash(k*11 + q + s*3), z = -3.0 - k*2.1 + (q - 2)*0.32; light(d, [0.4 + s*1.215, 0.55 + 1.9*h, z], [0.008, 0.028, 0.07], h > 0.86 ? [1.0, 0.35, 0.25] : [0.72, 0.88, 1.0], 0.35 + 0.65*(Math.sin(S.L*(1 + 2*h) + k + q*2) > -0.2 ? 1 : 0.2)); }
    const o = { ...STILL, haze: [0.070, 0.083, 0.089], fog: 0.010, thin: 0.035, spread: 9, amb: [0.24, 0.28, 0.29] }, at = lerp(-50, 0, beam), G = [];
    S.lamp([0.4, 2.7, -6.5], 4.2, [0.72, 0.86, 1.0], 0.75 + 0.35*pulse); S.lamp([3.6, 4.4, Math.min(62, -at + 4.2)], lerp(6, 4.2, beam), WARM, 2.3*ramp(t, 0.1, 0.5)); S.lamp([1.0, 1.2, 0.3], 1.3, [0.72, 0.86, 1.0], 0.40*pulse);
    G.push(0.4, 1.6, -20, 0.6, 0.8, 1.0, 0.22, 3.2, 0.4, 0.06, -4, 0.6, 0.8, 1.0, 0.10, -1.8);
    place(S, o, cam => { Sets.boxes(cam, doorWall(), o); Sets.boxes(cam, d, o); }, { wire: [cable(Array.from({ length: 8 }, (_, i) => [2.6, 3.7, 78 - i*11 - (i === 7 ? 0.4 : 0)]), mul(WARM, 0.85), 1, 0.024, 0), { at, k: beam < 1 ? 2.4 : 0, tail: 0.05, lights: 1, colour: [1.0, 0.82, 0.55] }], lights: cam => Sets.glows(cam, G), wet: 0.1, road: [2.4, 2.4, 0, 0] });
    S.post.vig = 0.6;
  }

  /* ---------- solution.5: she asks, and the phone answers ---------- */
  const ANSWERS = [[1.2, 'ask', 'verified'], [3.4, 'verified', 'unverified'], [5.4, 'unverified', 'danger']];
  const ANSWER_LIGHT = { ask: [0.62, 0.66, 0.70], verified: [0.36, 0.85, 0.60], unverified: [1.0, 0.66, 0.24], danger: [1.0, 0.10, 0.06] };
  const COOL = M.norm([-0.70, 0.55, 0.46]);
  function answer(S, t) {
    S.camera([0, 2.6, 25.6 - 0.9*ease(t/7)], [0, 4.4, 0], 38, { drift: 0.6 });
    const SIZE = 3.75, turn = 1 - out((t - 0.15)/1.4), phone = M.model(5.0, SIZE + 0.25, 11, { ry: -0.20 + 1.75*turn, s: SIZE }), at = p => M.point(phone, p);
    const now = ANSWERS.findLast(a => t >= a[0] - 0.12), swap = now ? out((t - now[0] + 0.12)/0.42) : 0;
    const colour = now ? lerp3(ANSWER_LIGHT[now[1]], ANSWER_LIGHT[now[2]], swap) : ANSWER_LIGHT.ask, on = ramp(t, 0.35, 0.8);
    const rows = [0.60, 0.68, 0.77, 0.87], filled = t < 1.0 ? lerp(0.12, 1.0, clamp((t - 0.42)/0.55)) : 1.1;
    const o = { ...DEAD, time: 0 }, P = [], G = [], lit = ramp(t, 0, 0.5)*flicker(S);
    const lamp = carrier(P, G, [1.9, 0, 12.4], 1.55, 3, lit);
    S.lamp(at([0, 0.05, 0.42]), 3.6, colour, on*1.25); S.lamp(lamp, 1.1, WARM, 0.9*lit); S.lamp(at([0, 0.2, -0.6]), 7, colour, 0.35*on);
    street(S, o, { rain: 1, wire: [STEEL, 0.9, {}], front: cam => Sets.phone(cam, { model: phone, key: COOL, time: t, on: on*0.92, screen: now ? now[1] : 'ask', next: now ? now[2] : 'ask', swap, reveal: now ? 2 : rows.findLast(r => filled >= r) ?? Math.min(filled, 0.46), tint: colour }), extra: cam => {
      Sets.people(cam, P, { side: [1, 0.1], light: mul(colour, 0.5*on) }); Sets.glows(cam, G);
    } });
    S.name('phone', at([0, -1, 0]));
    S.post.vig = 0.6;
  }

  /* ---------- solution.2: the pause, a hundred metres tall ---------- */
  function wall100(S, t) {
    const LAND = 2.9, hit = t - LAND, SIZE = 10.6, X = 4.4, Z = -9, fall = ease((t - 0.7)/(LAND - 0.7));      // it comes down slowly; nothing could stop it
    S.camera([0.4, 1.0, 13.0 - 1.2*ease(t/2.8)], [1.6, 7.0, Z], 50, { shx: 0.10, shy: 0.04, drift: 0.6 });
    const ask = ramp(t, 3.15, 3.5), stop = out((t - 5.2)/0.4), lit = stop, walk = ease((t - 0.1)/2.75), herZ = lerp(9.4, -3.4, walk), herX = lerp(0.6, 1.5, walk), tall = 1.45, step = t < 2.75 ? Math.floor(S.L*4.4) % 2 : 3, P = [], G = [], D = [];
    const lamp = carrier(P, G, [herX, 0, herZ], tall, step === 3 ? 3 : step*2, flicker(S));
    S.lamp([X, 7.2, Z + 3.2], 8, lerp3([0.45, 0.52, 0.60], [1.0, 0.58, 0.22], stop), 0.85*Math.max(0.6*ask, lit)); S.lamp(lamp, 1.3, WARM, 1.0);
    const phone = M.model(X, SIZE + (1 - fall)*42, Z, { ry: -0.12, s: SIZE });
    if (hit > -0.1) {                                          // dust: rolls out low along the road, slows, hangs, thins
      const age = Math.max(0, hit), spread = 1 - Math.exp(-age*1.5), thin = Math.exp(-age*0.42)*ramp(age, 0, 0.1), tone = lerp3([0.34, 0.37, 0.40], [0.62, 0.40, 0.20], 0.75*lit);
      for (let i = 0; i < 90; i++) { const a = hash(i)*6.283, r = 3.6 + spread*(3 + 13*hash(i + 70)); D.push(X + Math.cos(a)*r*1.25, 0.25 + spread*(0.3 + 2.4*hash(i + 20)**3), Z + 0.6 + Math.abs(Math.sin(a))*r*0.75, ...tone, 0.045*thin*(0.4 + hash(i + 8)), 0.9 + 1.3*spread*hash(i + 33)); }
    }
    const o = { ...DEAD, time: 0 };
    street(S, o, { rain: 1, wire: null, posts: false, front: cam => Sets.phone(cam, { model: phone, key: COOL, time: t, on: t < 5.2 ? ask : lerp(1, 0.72, stop), fog: lerp(0.15, 0.75, stop), screen: t < 4.7 ? 'question' : 'yes', next: t < 5.2 ? undefined : 'stop', swap: t < 5.2 ? 0 : stop, tint: lerp3([0.6, 0.66, 0.72], [1.0, 0.6, 0.25], stop) }), extra: cam => {
      Sets.wire(cam, cable([[34, 7.2, 6], [22, 5.6, -2], [X + SIZE*0.472, 4.4, Z - 0.6]], STEEL, 0.9, 0.035, 0.03), o);
      Sets.people(cam, P, { side: [0.3, 1], light: mul(WARM, 0.55*lit) }); if (!cam.flip) Sets.glows(cam, D); Sets.glows(cam, G);
    } });
    S.name('money', [herX, 0.35, herZ]); S.name('gate', [X, 14, Z]);
    S.post.vig = 0.6; S.post.glow = 1 - 0.65*Math.max(lit, ask);
  }

  /* ---------- solution.3: a wall in the open, where anyone can read it ---------- */
  const square = () => once('square', d => {
    box(d, [0, 5.4, 0], [9.2, 5.4, 0.8], 0, { seed: 1100 }); box(d, [0, 0.3, 0.8], [10.4, 0.3, 2.2], 0, { seed: 1101 }); box(d, [0, 0.1, 1.4], [11.4, 0.1, 3.2], 0, { seed: 1102 });
    for (const a of [-3.05, 3.05]) box(d, [a, 5.6, 0.82], [0.04, 4.6, 0.04], 2, { seed: 1103 + a });
    for (let k = -7; k < 9; k++) box(d, [k*17, 15 + 12*hash(k + 1120), -46 - 14*hash(k + 1140)], [6.4, 15 + 12*hash(k + 1120), 7], 1, { seed: k + 1160 });
  });
  const LEDGER = [1.0, 1.6, 2.2, 2.8, 3.4];
  function ledger(S, t) {
    S.camera([-2.4 + 0.7*ease(t/8), 2.0, 21.5 - 1.6*ease(t/8)], [0, 5.1, 0], 45, { shx: 0.40 });
    const o = { ...STILL, screen: mul(GLOW, 0.14), occ: 0.35, vary: 0.6 }, d = [], words = [], P = [], G = [], done = LEDGER.reduce((n, a) => n + ramp(t, a, a + 0.6), 0)/5;
    window.WORLD_WORDS.record.forEach((text, c) => { const size = 0.62, x0 = (c - 1)*6.1 - (text.length - 1)*size*0.27, on = ramp(t, 0.3 + c*0.2, 0.9 + c*0.2); [...text].forEach((ch, i) => { if (ch !== ' ') words.push(x0 + i*size*0.54, 9.35, 0.84, size, 0, 0, 0, size, 0, 1.0, 0.80, 0.52, on, Sets.idOf(ch)); }); });
    LEDGER.forEach((at, r) => { const k = clamp((t - at)/0.6)*3; for (let c = 0; c < 3; c++) { const w = clamp(k - c); if (w <= 0) continue;
      for (const [j, full] of [[0, 1.6 + 0.8*hash(r*3 + c)], [1, 0.9 + 1.2*hash(r*3 + c + 40)]]) { const half = full*w; light(d, [(c - 1)*6.1 - 2.45 + half, 8.05 - r*1.32 - j*0.42, 0.84], [half, 0.085, 0.02], [1.0, 0.66, 0.32], j ? 0.42 : 0.80); } } });
    [[-7.4, 5.2, 0], [0.2, 4.4, 9], [2.0, 6.0, 7]].forEach(([x, z, p], i) => carrier(P, G, [x, 0, z], 1.6 + 0.1*i, 6 + p, 0.8*flicker(S, i), i % 2 ? -1 : 1));
    S.lamp([-3.6, 7, 5.5], 5.5, WARM, 0.30 + 0.75*done); S.lamp([3.6, 5.6, 5.5], 5.5, WARM, 0.15 + 0.75*done); S.lamp([0, 1.2, 5.6], 2.4, WARM, 0.6);
    place(S, o, cam => { Sets.boxes(cam, square(), o); Sets.boxes(cam, d, o); Sets.people(cam, P, { side: [0, 1], light: mul(WARM, 0.35*done) }); }, { wire: [crossing(11.7, 0.3, 90, 15, { colour: STEEL, k: 0.9 }), {}], lights: cam => { Sets.glyphs(cam, words); Sets.glows(cam, G); }, wet: 0.08, road: [3, 3, 0, 0] });
    S.post.vig = 0.55;
  }

  /* ---------- solution.4: the three rooms of slide 2, side by side in one wall, and a breaker for each ---------- */
  const SEALS = [{ at: 0.8, x: -11.4 }, { at: 2.4, x: 0 }, { at: 4.0, x: 11.4 }], PIER = -4.1, ROOM = 1.4;      // from the middle of each: its breaker, its room
  /** what was put into d since `from`, made s times larger and set down at p */
  const grown = (d, from, s, p) => { for (let k = from; k < d.length; k += 16) for (let i = 0; i < 3; i++) { d[k + i] = d[k + i]*s + p[i]; d[k + 3 + i] *= s; } };
  const threeRooms = () => once('rooms', d => {
    for (const { x } of SEALS) {
      const c = x + ROOM; box(d, [x + PIER, 4.6, -0.6], [1.6, 4.6, 0.9], 0, { seed: 1200 + x }); box(d, [c, 0.2, -3.0], [4.0, 0.2, 4.2], 0, { seed: 1203 + x }); box(d, [c, 4.6, -7.4], [4.2, 4.6, 0.2], 0, { seed: 1206 + x });
      for (const s of [-1, 1]) box(d, [c + s*4.1, 4.6, -4.0], [0.16, 4.6, 3.4], 0, { seed: 1209 + x + s });
      box(d, [x + 0.05, 9.0, -0.2], [5.75, 0.55, 1.4], 0, { seed: 1212 + x }); box(d, [c, 8.5, -4.2], [4.1, 0.12, 3.4], 0, { seed: 1215 + x }); box(d, [c, 8.33, -0.6], [2.9, 0.06, 0.16], 2, { seed: 1218 + x });
    }
    box(d, [17.6, 4.6, -0.6], [0.75, 4.6, 0.9], 0, { seed: 1221 }); box(d, [0, 14.2, -1.6], [40, 4.7, 2.0], 0, { seed: 1222 }); box(d, [0, 0.1, 1.4], [40, 0.1, 1.4], 0, { seed: 1223 });
    for (const s of [-1, 1]) box(d, [s*29.4, 4.6, -0.6], [11.0, 4.6, 1.6], 0, { seed: 1224 + s });
    { const c = SEALS[0].x + ROOM; box(d, [c, 1.72, -1.7], [2.5, 0.07, 0.8], 0, { seed: 1230 }); for (const a of [-2.35, 2.35]) box(d, [c + a, 1.05, -1.7], [0.06, 0.65, 0.7], 2, { seed: 1231 + a }); box(d, [c, 1.95, -1.9], [0.35, 0.2, 0.2], 2, { seed: 1233 }); for (let r = 0; r < 3; r++) box(d, [c, 0.9 + r*0.75, -3.9 - r*1.1], [3.9, 0.9 + r*0.4, 0.5], 0, { seed: 1234 + r }); }      // the office: a desk, and behind it row over row
    { const c = SEALS[1].x + ROOM; for (let i = -3; i <= 3; i++) for (let r = 0; r < 6; r++) if (Math.abs(i) > 1 || r < 1 || r > 4) box(d, [c + i*1.14, 1.55 + r*1.16, -6.9], [0.52, 0.50, 0.12], 10, { seed: 1240 + i*9 + r, e: [0.5, 0.8, 0.65, 0] });      // the control room: a wall of dark monitors, a console
      for (const a of [-2.2, 0, 2.2]) { box(d, [c + a, 0.85, -3.6], [1.05, 0.45, 0.5], 0, { seed: 1300 + a }); box(d, [c + a, 1.36, -3.65], [1.0, 0.05, 0.42], 2, { seed: 1310 + a, pitch: 0.3 }); } }
    { const c = SEALS[2].x + ROOM; for (const a of [-3.4, 3.4]) for (const z of [-6.6, -3.6]) box(d, [c + a, 4.5, z], [0.16, 4.0, 0.16], 2, { seed: 1320 + a + z }); for (const z of [-6.6, -3.6]) box(d, [c, 7.7, z], [3.6, 0.14, 0.14], 2, { seed: 1330 + z }); }      // the hall: its frames
  });
  const SPREAD = Array.from({ length: 46 }, (_, i) => [0.9 + 2.9*hash(i + 5300), 0.8 + 5.2*Math.pow(hash(i + 5350), 1.3), -6.6 + 5.2*hash(i + 5400), 0.35 + hash(i + 5450)]);
  const TIES = SPREAD.map((p, i) => { let best = 0, near = 99; for (let j = 0; j < i; j++) { const q = SPREAD[j], l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l < near) { near = l; best = j; } } return [p, SPREAD[best]]; });
  function fitted(S, t) {
    const jolt = SEALS.reduce((n, q) => n + kick(t - q.at - 0.32, 0.10), 0), back = ease((t - 4.75)/1.25), f = 540/Math.tan(18*Math.PI/180), ey = 3.0;
    // from room to room as each breaker falls, then back until all three stand in one wall
    const cx = lerp(lerp(lerp(SEALS[0].x + 0.4, SEALS[1].x + 0.4, ease((t - 1.6)/0.8)), SEALS[2].x + 0.2, ease((t - 3.2)/0.8)), 0.45, back), D = lerp(22.4 - 0.5*ease(t/5), 33.8, back);
    S.camera([cx, ey + jolt, D], [cx, ey + jolt, 0], 36, { shy: 1 - 0.76*2 + ey*f/D/540, drift: 0.15 });
    const o = { ...STILL, haze: [0.050, 0.060, 0.064], fog: 0.004, amb: [0.20, 0.235, 0.245] }, d = [], G = [], L = [], D2 = [], P = [], boards = [], wires = [];
    SEALS.forEach(({ at, x }, i) => {
      const c = x + ROOM, shut = Math.pow(clamp((t - at)/0.32), 2.2), alive = 1 - ramp(t, at + 0.28, at + 0.55), held = 1 - alive, stopAt = Math.min(t, at + 0.32);
      const LIT = k => lerp3(mul(GLOW, k), mul(WARM, 1.15*k), held);
      if (i === 0) {                                           // every screen writes the same line, again and again; at the limit they all stop
        box(d, [c, 3.55, -1.9], [2.05, 1.55, 0.09], 11, { seed: 1, e: [...LIT(1.5), 0.30 + 0.70*((stopAt*0.95 + 0.24) % 1)] });
        for (let r = 0; r < 3; r++) for (let q = -2; q <= 2; q++) box(d, [c + q*1.55, 2.75 + r*1.55, -3.9 - r*1.1], [0.68, 0.50, 0.05], 11, { seed: r + q, e: [...LIT(0.95 - 0.15*r), 0.25 + 0.75*((stopAt*1.3 + hash(r*5 + q)) % 1)] });
        const n = d.length; chair(d, 1.05, 0, 0.55, 1250); grown(d, n, 1.75, [c, 0.4, -0.1]);
      }
      if (i === 1) {                                           // the monitor that saw, and its switch; then two people come to it, one from each side
        box(d, [c, 4.45, -6.75], [1.75, 2.25, 0.10], 2, { seed: 3 }); boards.push(['review', [c, 4.45, -6.63], [1.66, 2.16], { on: 1.0 + 0.15*held, paper: 0 }]);
        light(d, [c + 3.42, 7.7, -6.6], [0.22, 0.22, 0.12], lerp3([0.10, 0.02, 0.02], [1.0, 0.10, 0.06], held), 1); G.push(c + 3.42, 7.7, -6.4, ...RED, 0.35*held, 0.5);
        const n = d.length; chair(d, 0, 0, 0.75, 1260); grown(d, n, 1.7, [c - 0.1, 0.4, -2.2]);
        const come = ease((t - at - 0.25)/1.1), walk = come > 0 && come < 1; for (const s of [-1, 1]) if (come > 0) { const px = c + s*lerp(5.0, 2.05, come); P.push(px, 0.4, -1.5, 2.75, walk ? (Math.floor(t*4.4) % 2)*2 : s < 0 ? 7 : 6, 1, -s); G.push(px - s*0.193*2.75, 0.4 + 0.46*2.75, -1.45, ...WARM, 1, 0.11, px - s*0.193*2.75, 0.4 + 0.46*2.75, -1.45, ...WARM, 0.12, 1.0); }
      }
      if (i === 2) {                                           // the sealed box: its door open, its light already outside; then the door shuts, and what was outside goes dark
        const yaw = 0.62, cs = Math.cos(yaw), sn = Math.sin(yaw), q = (a, b, e) => [c - 1.35 + a*cs + e*sn, b, -4.2 + e*cs - a*sn], W3 = 2.05, H = 2.6;
        box(d, q(0, H + 0.4, 0), [W3, H, W3], 5, { seed: 1270, yaw, e: [2.1, 2.05, 1.95, 1] });
        light(d, q(0, H + 0.2, W3 + 0.01), [0.95, 1.75, 0.01], LIT(1.0), 0.75 + 0.45*alive, { yaw });
        for (const a of [-1, 1]) box(d, q(a*(0.57 + 0.75*alive), H + 0.25, W3 + 0.16 + 0.02*a), [0.50, 1.85, 0.12], 2, { seed: 1271 + a, yaw });
        for (const u of [-1/3, 1/3]) { L.push(...q(u*W3, 0.4, W3 + 0.02), ...q(u*W3, 2*H + 0.4, W3 + 0.02), ...LIT(0.8), 0.45, 2, ...q(-W3 - 0.02, 0.4, u*W3), ...q(-W3 - 0.02, 2*H + 0.4, u*W3), ...LIT(0.8), 0.55, 2); }
        for (const u of [1/3, 2/3]) { L.push(...q(-W3, 0.4 + u*2*H, W3 + 0.02), ...q(W3, 0.4 + u*2*H, W3 + 0.02), ...LIT(0.8), 0.45, 2, ...q(-W3 - 0.02, 0.4 + u*2*H, -W3), ...q(-W3 - 0.02, 0.4 + u*2*H, W3), ...LIT(0.8), 0.55, 2); }
        const m = q(0.2, 2.6, W3 + 0.6); G.push(...m, ...LIT(1.0), 0.30*alive, 1.3); const out_ = ramp(t, 0.2, 1.6), left = k => alive*clamp(out_*1.4 - k*0.4);
        SPREAD.forEach(([a, b, e, k], n) => G.push(c + a, b, e, ...(n % 7 ? GLOW : PALE), k*left(hash(n))*(0.85 + 0.15*Math.sin(t*1.7 + n)) + 0.42*k*held, 0.065 + 0.085*k*k)); TIES.forEach(([p, r], n) => L.push(c + p[0], p[1], p[2], c + r[0], r[1], r[2], ...GLOW, 0.42*left(hash(n)) + 0.26*held, 1.6)); L.push(...m, c + SPREAD[0][0], SPREAD[0][1], SPREAD[0][2], ...GLOW, 0.6*alive, 2);
      }
      light(d, [c, 8.24, -0.6], [2.7, 0.04, 0.12], lerp3(mul(GLOW, 0.8), [1.0, 0.68, 0.36], held), 0.6 + 0.4*held); G.push(c, 7.9, -1.4, ...lerp3(GLOW, WARM, held), 0.07, 3.6);
      const b = breaker(d, [x + PIER, 1.15, 0.45], 0.88, 1 - shut, { seed: 1250 + i*40 });
      G.push(b.jaw[0], b.jaw[1] + 0.95, b.jaw[2], ...WARM, 0.10 + 0.90*held + 0.6*Math.exp(-Math.max(0, t - at - 0.3)*3)*held, 0.13, b.jaw[0], b.jaw[1] + 0.8, b.jaw[2], ...WARM, 0.12*held, 1.2);
      dust(D2, x + PIER, 1.8, t - at - 0.32, [0.62, 0.42, 0.22], { n: 26, wide: 2.6 });
      S.lamp([x - (i === 2 ? 0.1 : 0.9), 6.4, 3.4], 6.8, lerp3([0.62, 0.80, 0.86], [1.0, 0.70, 0.40], held), 1.25 + 0.55*held);
      const hot = lerp3(STEEL, mul(WARM, 0.95), held); wires.push(...cable([[x - 10.0, 9.0, 1.5], [x + PIER, 7.0, 1.2], [x + 1.4, 9.0, 1.5]], hot, 0.95, 0.035, 0.10));
      S.name('seal' + (i + 1), [x - 0.1, 0, 2.0]);
    });
    wires.push(...cable([[-60, 9.4, 1.5], [-21.4, 9.0, 1.5]], STEEL, 0.9, 0.035, 0.4), ...cable([[12.8, 9.0, 1.5], [30, 9.4, 1.5], [60, 9.0, 1.5]], lerp3(STEEL, WARM, ramp(t, 4.3, 4.7)), 0.95, 0.035, 0.3));
    place(S, o, cam => { Sets.boxes(cam, threeRooms(), o); Sets.boxes(cam, d, o); for (const [name, p, h, q] of boards) Sets.poster(cam, name, p, h, o, q); if (P.length) Sets.people(cam, P, { side: [0, 1], light: mul(WARM, 0.20) }); }, { wire: [wires, {}], lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); if (!cam.flip) Sets.glows(cam, D2); }, wet: 0.1, road: [4, 4, 0, 0] });
    S.post.vig = 0.4; S.post.soft = 0.6;
  }

  /* ---------- resources.1: ten of them, and all of this ---------- */
  const TEN_AT = [[-3.9, 3.6], [-2.9, 0.4], [-2.2, 5.0], [-1.5, 2.2], [-0.6, -0.8], [0.2, 4.0], [0.9, 1.2], [1.9, 5.2], [2.6, 2.6], [3.6, 0.2]];
  function ten(S, t) {
    const gone = 1.1*t/(1 + t*0.05);
    S.camera([0.4, 1.75, 14.6 - 0.5*ease(t/6)], [0.4, 9.0, -30], 50, { shy: -0.16, drift: 0.5 });
    const o = { ...DEAD, time: 0, haze: [0.42, 0.49, 0.52], amb: [0.28, 0.33, 0.345], screen: mul(GLOW, 0.22) }, P = [], G = [], all = ramp(t, 0.3, 2.6);
    TEN_AT.forEach(([x, z], i) => { const on = ramp(t, 0.3 + i*0.22, 0.7 + i*0.22)*flicker(S, i); carrier(P, G, [x, 0, z - Math.min(gone, 5.2) + 2], 1.62 + 0.16*hash(i + 3), 6 + i, 0.2 + 0.8*on, i % 3 === 1 ? -1 : 1); });
    S.lamp([0, 0.95, 4.4 - Math.min(gone, 5.2)], 4.6, WARM, 1.9*all*flicker(S)); { const climb = ease((t - 3.6)/2.0); S.lamp([0, lerp(3, 26, climb), lerp(-4, -40, climb)], lerp(16, 46, climb), WARM, lerp(0.22, 0.85, climb)*all); }     // ten lamps, and the street answers
    street(S, o, { rain: 1, wire: [STEEL, 0.9, {}], extra: cam => { Sets.people(cam, P, { life: [0.05, 0.02, S.L] }); Sets.glows(cam, G); } });
    S.post.vig = 0.6;
  }

  /* ---------- stakeholders.1: six cables, one breaker ---------- */
  const HOLD = [[-1, 440], [-1, 650], [-1, 860], [1, 440], [1, 650], [1, 860]];             // side, and the height of its cable in the frame: evenly spaced, so are the names
  function six(S, t) {
    const locked = HOLD.reduce((n, _, i) => n + ramp(t, 1.0 + i*0.7, 1.2 + i*0.7), 0)/6;
    const HOME_AT = 4.95, shut = Math.pow(clamp((t - HOME_AT + 0.3)/0.3), 2.4), done = ramp(t, HOME_AT, HOME_AT + 0.4), jolt = kick(t - HOME_AT, 0.17) + HOLD.reduce((n, _, i) => n + kick(t - 1.0 - i*0.7, 0.035), 0);
    S.camera([0, 5.6 + jolt, 20.7], [0, 5.6 + jolt, 0], 40, { shy: -0.07, drift: 0 });
    const o = { ...STILL, haze: [0.050, 0.060, 0.064], fog: 0.008, amb: [0.20, 0.235, 0.24] }, d = [], DR = [], G = [], W2 = [];
    const s = 1.28, foot = [0, 0.9, -0.8], b = breaker(d, foot, s, 1 - shut, { seed: 1300 }), D = [];
    dust(D, 0, 1.4, t - HOME_AT, [0.62, 0.42, 0.22], { n: 60, wide: 5.5 });
    box(d, [0, 0.45, -0.8], [3.2, 0.45, 1.6], 0, { seed: 1301 }); box(d, [0, 13, -6.5], [60, 16, 1], 0, { seed: 1302 });
    for (const side of [-1, 1]) for (let q = 0; q < 4; q++) {   // the switch room behind: cabinets, dials, busbars; each side wakes as its cables lock
      const x = side*(5.6 + q*3.4), n = side < 0 ? 0 : 3, wake = ramp(t, 1.0 + (n + Math.min(q, 2))*0.7, 1.4 + (n + Math.min(q, 2))*0.7);
      box(d, [x, 4.0, -4.9], [1.45, 4.0, 0.6], 2, { seed: 1330 + q + side*10 }); box(d, [x, 8.6, -4.9], [1.5, 0.12, 0.7], 5, { seed: 1331, e: [0.8, 0.8, 0.8, 1] });
      for (let c = -1; c <= 1; c++) { box(DR, [x + c*0.85, 6.4, -4.24], [0.33, 0.04, 0.33], 5, { seed: 1340 + c, pitch: Math.PI/2, e: [1.7, 1.65, 1.5, 1] }); const a = lerp(2.4, 0.7 + 0.5*hash(q + c), wake); bar(d, [x + c*0.85, 6.4, -4.16], [x + c*0.85 + 0.26*Math.cos(a), 6.4 + 0.26*Math.sin(a), -4.16], 0.018, 5, { e: [0.5, 0.05, 0.04, 1] }); light(d, [x + c*0.85, 5.6, -4.27], [0.07, 0.07, 0.02], lerp3([0.10, 0.08, 0.06], WARM, wake), 1); }
      for (let c = 0; c < 4; c++) box(d, [x - 0.9 + c*0.6, 3.2, -4.26], [0.16, 0.85, 0.05], 5, { seed: 1350 + c, e: [0.35, 0.35, 0.36, 1] });
    }
    HOLD.forEach(([side, py], i) => {
      const y = pixel(S, 960, py, 20.7)[1], x = side*24;
      const at = 1.0 + i*0.7, on = ramp(t, at - 0.35, at + 0.05), end = [side*(1.75*s + 0.22), y, 0], from = [x, y, 0], hang = lerp(1.5 + 0.12*Math.sin(t*2 + i), 0.12, on) + (t > at ? 0.25*Math.exp(-(t - at)*5)*Math.cos((t - at)*26) : 0);      // it hangs slack until it locks, then snaps tight
      if (t > at && t < at + 0.9) for (let q = 0; q < 14; q++) { const a = t - at, v = 1.5 + 4*hash(i*20 + q); G.push(end[0] + side*v*a*(0.3 + hash(q)), end[1] + (2.4*hash(q + 7) - 0.3)*a - 4.9*a*a, 0.5 + v*0.3*a, ...WARM, 0.9*(1 - a/0.9)**2, 0.03); }
      box(d, [end[0], end[1], end[2]], [0.30, 0.26, 0.26], 2, { seed: 1310 + i });
      const draw = (colour, k, thick) => { const c = cable([from, end], colour, k, thick, hang, 22); W2.push(...c); };
      draw([0.085, 0.092, 0.098], 1, 0.17);                      // the cable itself
      if (on > 0) { const c = cable([from, end], mul(WARM, 0.95), 1, 0.03, hang, 22), n = Math.ceil(22*on)*12; W2.push(...c.slice(0, n)); }
      if (on >= 1) G.push(...end.slice(0, 2), end[2] + 0.35, ...WARM, 0.55 + 0.45*Math.exp(-(t - at)*3), 0.10, ...end.slice(0, 2), end[2] + 0.35, ...WARM, 0.10, 0.8);
      S.name('holder' + (i + 1), [pixel(S, side < 0 ? 250 : 1670, py, 20.7)[0], y, 0]);
    });
    S.lamp([0, 7.6, 5.4], 5.5, WARM, 0.55 + 0.45*locked + 0.35*done); S.lamp([0, 1.0, 4.6], 3.0, WARM, 0.35 + 0.4*locked); S.lamp([0, 9, 1.5], 13, WARM, 0.06 + 0.10*locked + 0.22*done);
    if (done > 0) G.push(b.jaw[0], b.jaw[1] + 1.05, b.jaw[2], ...WARM, 0.9*done, 0.16, 0, 7, -5.6, ...WARM, 0.05*done, 7);
    place(S, o, cam => { Sets.boxes(cam, d, o); Sets.boxes(cam, DR, { ...o, drums: true }); Sets.poster(cam, 'name', [0, foot[1] + 0.66*s, foot[2] + 0.42*s], [0.86, 0.43], o, { on: 0.10 + 0.85*done, paper: 0.8 }); }, { wire: [W2, {}], lights: cam => { Sets.glows(cam, G); if (!cam.flip) Sets.glows(cam, D); }, wet: 0.1, road: [4, 4, 0, 0] });
    S.post.vig = 0.4; S.post.soft = 0.6;
  }

  /* ---------- regulation: five gates on the wire's road ---------- */
  const GATES = [-16.4, -8.2, 0, 8.2, 16.4], GZ = -6;
  function gate(d, x, shut, seed) {
    for (const s of [-1, 1]) { box(d, [x + s*2.75, 3.6, GZ], [0.62, 3.6, 1.0], 0, { seed: seed + s }); box(d, [x + s*2.75, 0.2, GZ], [0.8, 0.2, 1.2], 0, { seed: seed + s*0.4 }); }
    if (shut === null) return;
    box(d, [x, 7.5, GZ], [3.55, 0.55, 1.1], 0, { seed: seed + 3 });
    const y = 3.35 + (1 - shut)*6.2; for (let i = -4; i <= 4; i++) box(d, [x + i*0.49, y, GZ], [0.075, 3.3, 0.10], 2, { seed: seed + i*0.1 + 4 });
    for (const b of [-2.4, 0, 2.4]) box(d, [x, y + b, GZ + 0.12], [2.14, 0.13, 0.07], 2, { seed: seed + b + 6 });
  }
  function gates(S, t, part) {
    const view = part === 1 ? { x: -17.2, d: 22.6 } : part === 2 ? { x: lerp(-17.2, -1.2, ease((t - 0.1)/1.6)), d: 22.6 } : { x: lerp(-1.2, 14.6, ease((t - 0.1)/1.7)), d: lerp(22.6, 21.6, ease((t - 0.1)/2.2)) };
    const back = part === 3 ? ease((t - 4.2)/1.8) : 0; view.x = lerp(view.x, 0, back); view.d = lerp(view.d, 31.5, back);
    const foot = lerp(758, 735, back), f = 540/Math.tan(22*Math.PI/180);        // where the feet of the gates stand in the frame, clear of the words under them
    const jolt = part === 1 ? kick(t - 0.7, 0.15) + kick(t - 1.6, 0.15) : 0;
    S.camera([view.x, 3.3 + jolt, view.d - 6], [view.x, 3.3 + jolt, GZ], 44, { drift: 0.4, shy: (540 + 3.3*f/(view.d - 1) - foot)/540 });
    const o = { ...STILL, haze: [0.085, 0.10, 0.107], amb: [0.19, 0.22, 0.23], screen: mul(GLOW, 0.22), occ: 0.35, vary: 0.6 }, d = [], L = [], G = [];
    const s1 = part === 1 ? Math.pow(clamp((t - 0.1)/0.6), 2.4) : 1, s2 = part === 1 ? Math.pow(clamp((t - 1.0)/0.6), 2.4) : 1, D = [], lit = part === 1 ? 0 : part === 2 ? ramp(t, 1.7, 2.3) : 1, ghost = part === 1 ? 0 : part === 2 ? ramp(t, 0.5, 2.0) : 1, bare = part === 3 ? ramp(t, 0.6, 1.4) : 0;
    if (part === 1) { dust(D, GATES[0], GZ + 1.4, t - 0.7, [0.40, 0.44, 0.48], { wide: 4.5, k: 0.028 }); dust(D, GATES[1], GZ + 1.4, t - 1.6, [0.40, 0.44, 0.48], { wide: 4.5, k: 0.028 }); }
    const half = view.d*0.404*S.cam.res[0]/S.cam.res[1], whole = x => back > 0.01 || Math.abs(x - view.x) + 3.4 < half;   // never a cut gate
    gate(d, GATES[0], s1, 1400); gate(d, GATES[1], s2, 1420); const up4 = part === 1 ? 1 : part === 2 ? 1 - 0.62*ease((t - 2.0)/1.4) : 0.38; gate(d, GATES[3], up4, 1440); /* the one that works: it is lit, and it opens */ gate(d, GATES[4], null, 1460);
    const x = GATES[2], chalk = (a, b, k = 1) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])/0.42)); for (let i = 0; i < n; i++) { const p = lerp3(a, b, (i + 0.08)/n), q = lerp3(a, b, (i + 0.72)/n), j = 0.02*Math.sin(i*7.3 + a[0]*5); if (part === 2 && (i + 0.5)/n > ghost*1.05) continue; L.push(p[0] + j, p[1], GZ, q[0] - j, q[1], GZ, ...BONE, 0.62*ghost*k*(0.6 + 0.4*hash(i + a[0]*9)), 2.6); } };
    for (const s of [-1, 1]) { chalk([x + s*3.37, 0, 0], [x + s*3.37, 7.0, 0]); chalk([x + s*2.13, 0, 0], [x + s*2.13, 7.0, 0]); }          // the draft: chalk, and nothing behind it
    chalk([x - 3.5, 7.0, 0], [x + 3.5, 7.0, 0]); chalk([x - 3.5, 8.0, 0], [x + 3.5, 8.0, 0]); for (let i = -3; i <= 3; i++) chalk([x + i*0.62, 0.2, 0], [x + i*0.62, 6.8, 0], 0.55);
    S.lamp([GATES[3], 6.4, GZ + 2.6], 4.2, WARM, 1.9*lit); S.lamp([part === 3 ? lerp(view.x - 3, 0, back) : view.x + 4, 9, GZ + 9], lerp(8, 19, back), [0.72, 0.84, 0.94], lerp(2.6, 1.7, back));
    if (part === 3) S.lamp([GATES[4], 1.0, GZ + 1.0], 2.6, RED, 0.9*bare);
    if (lit > 0) { light(d, [GATES[3], 6.72, GZ + 1.12], [0.5, 0.10, 0.06], [1.0, 0.72, 0.42], lit); G.push(GATES[3], 6.7, GZ + 1.3, ...WARM, 0.14*lit, 1.5); }
    if (bare > 0) { light(d, [GATES[4], 0.05, GZ + 0.9], [2.1, 0.05, 0.07], RED, bare); G.push(GATES[4], 0.1, GZ + 1, ...RED, 0.10*bare, -2.2); }
    for (let k = -9; k < 10; k++) box(d, [k*15, 13 + 11*hash(k + 1480), -52 - 12*hash(k + 1500)], [6, 13 + 11*hash(k + 1480), 7], 1, { seed: k + 1520 });
    const plates = [['gate1', GATES[0], 3.7 + (1 - s1)*6.2, 0.22, 1.25], ['gate2', GATES[1], 3.7 + (1 - s2)*6.2, 0.22, 1.25], ['gate3', GATES[2], 3.7, 0, 1.15], ['gate4', GATES[3], 5.95, 1.32, 1.3]];
    if (lit > 0) G.push(GATES[3], 0.1, GZ + 2.4, ...WARM, 0.12*lit, -4.0, GATES[3], 2.2, GZ - 1.6, ...WARM, 0.07*lit*(1 - up4)/0.62, 2.6);
    place(S, o, cam => { Sets.boxes(cam, d, o); plates.forEach(([name, x, y, z, size], i) => { if (i === 2 && ghost < 0.5) return; Sets.poster(cam, name, [x, y, GZ + z], [size, size], o, { on: i === 3 ? 0.10 + 0.75*lit : i === 2 ? 0.35 : 0.30, paper: i === 3 ? 0.05 : 0.7 }); }); }, { wire: [crossing(4.6, GZ + 0.0, 90, 8.2, { colour: STEEL, k: 0.9, drop: 0.05 }), {}], lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); if (!cam.flip) Sets.glows(cam, D); }, road: [4.1, 4.1, 0, 0] });
    GATES.forEach((g, i) => { if (i < 4 && !whole(g)) return; S.name('reg' + (i + 1), [g, 8.4, GZ]); S.name('foot' + (i + 1), [g, 0, GZ + 1]); });
    S.post.vig = 0.4; S.post.soft = 0.55;
  }

  /* ---------- policy.1: five breakers as tall as houses ---------- */
  const SLAM = [0.9, 1.9, 2.9, 3.9, 4.9], LEVER = i => -10.4 + i*6.1;
  function five(S, t) {
    const shut = SLAM.map(at => Math.pow(clamp((t - at + 0.42)/0.42), 2.4));
    let x = LEVER(0) + 0.6, near = 13;
    for (let i = 1; i < 5; i++) { const k = ease((t - SLAM[i] + 0.8)/0.62); x = lerp(x, (LEVER(0) + LEVER(i))/2, k); near = lerp(near, Math.max(13, (i*3.05 + 3.4)/0.72), k); }
    const back = ease((t - 5.3)/1.5);
    const jolt = SLAM.reduce((n, a) => n + kick(t - a, 0.16), 0);
    S.camera([lerp(x*0.8 - 1.4, -1.6, back), lerp(1.5, 2.4, back) + jolt, lerp(near, 24.5, back)], [lerp(x, -1.6, back), lerp(4.9, 2.4, back) + jolt, 0], 46, { drift: 0.4, shx: -0.10*back, shy: -0.25*back });
    const o = { ...STILL, haze: [0.060, 0.070, 0.074], fog: 0.0050 }, d = [], G = [], D = [], done = shut.reduce((a, b) => a + b, 0)/5;
    for (let i = 0; i < 5; i++) {
      const px = LEVER(i), off = ramp(t, SLAM[i], SLAM[i] + 0.35), b = breaker(d, [px, 0.5, 0], 1.0, 1 - shut[i], { seed: 1600 + i*40, yaw: 0.0 });
      box(d, [px, 0.25, 0.2], [2.2, 0.25, 1.4], 0, { seed: 1600 + i*40 + 39 });
      if (off > 0) G.push(b.jaw[0], b.jaw[1] + 0.95, b.jaw[2], ...WARM, off, 0.13, b.jaw[0], b.jaw[1] + 0.9, b.jaw[2], ...WARM, 0.12*off, 1.1);
      // its district behind it: steel-lit until the lever falls; then one row of people's windows
      dust(D, px, 1.2, t - SLAM[i], [0.62, 0.42, 0.22], { n: 34, wide: 3.6 });
      const tone = 0.42*(1 - off);
      for (let k = 0; k < 3; k++) for (let r = 0; r < 11; r++) for (let c = 0; c < 4; c++) { const h = hash(i*200 + k*50 + r*4 + c), amber = r > 1 && r < (i < 2 ? 5 : 99) && h > 0.52; if (!amber && (h < 0.45 || tone < 0.01)) continue; if (amber && off <= 0) continue;
        light(d, [px*2.05 + (k - 1)*3.9 + (c - 1.5)*0.86, 5.2 + r*1.9 + 0.3*k, -21.38 - k*0.4], [0.27, 0.52, 0.02], amber ? [1.0, 0.64, 0.30] : [0.62, 0.72, 0.78], amber ? (i < 3 ? 0.34 : 0.52)*ramp(t, SLAM[i] + 0.10*(r - 2) + 0.5*(h - 0.52), SLAM[i] + 0.35 + 0.10*(r - 2) + 0.5*(h - 0.52)) : tone*(0.35 + 0.65*h)); }
      for (let k = 0; k < 3; k++) box(d, [px*2.05 + (k - 1)*3.9, 14 + 1.5*hash(i*3 + k), -23.4 - k*0.4], [1.85, 14 + 1.5*hash(i*3 + k), 2], 0, { seed: 1800 + i*3 + k });
      S.name('lever' + (i + 1), [px, 7.6, 0]);
      S.name('base' + (i + 1), [px, 0.1, 1.4]);   // under its breaker, so the lever stays in view
    }
    const last = Math.max(0, SLAM.findLastIndex(a => t >= a - 0.6));
    S.lamp([lerp(LEVER(last) - 1.8, -6, back), lerp(8.8, 9.6, back), lerp(5.4, 9, back)], lerp(5, 11, back), [1.0, 0.72, 0.44], lerp(4.4, 3.6, back)); S.lamp([8.5, 9.6, 9], 11, [1.0, 0.72, 0.44], 2.6*done*back);
    place(S, o, cam => Sets.boxes(cam, d, o), { wire: [crossing(7.35, -0.4, 90, 5.6, { colour: lerp3(STEEL, WARM, 0.5*done), k: 0.9, drop: 0.10 }), {}], lights: cam => { Sets.glows(cam, G); if (!cam.flip) Sets.glows(cam, D); }, wet: 0.08, road: [2.8, 2.8, 0, 0] });
    S.post.vig = 0.35; S.post.soft = 0.55;
  }

  /* ---------- impact.2: it was only stopped. Now it starts again ---------- */
  const WAY = (() => { const make = (seed, side) => { const p = [[WIRE_X, WIRE_Y, -26]], wide = 0.55 + 0.75*hash(seed + 90), high = 0.35 + 1.5*hash(seed + 91), deep = 0.5 + 1.1*hash(seed + 92); let [x, y, z] = p[0]; for (let i = 0; i < 26; i++) { const h = hash(seed + i); x += side*(i < 7 ? 2.6 : i < 15 ? 0.7*(h - 0.4) : -2.2)*(0.6 + h)*wide; y += high*( i < 9 ? 3.0*h : 1.8*(h - 0.62)); z -= i < 5 ? 0.4 : 4.6*(0.5 + h)*deep; p.push([Math.max(-24, Math.min(25, x)), Math.max(3, y), z]); } return p; }; return [make(3, 1), make(41, -1), make(77, 1), make(113, -1), make(151, 1)]; })();
  function awake(S, t) {
    const woke = t - window.WORLD_WAKE, on = ramp(woke, 0, 0.9), front = woke <= 0 ? 90 : 60 - 1300*Math.pow(clamp(woke/1.7), 1.5), settle = 1 - Math.exp(-Math.max(0, woke)*1.6);
    S.camera([-3.4, 2.9, 14 - 2.2*settle], [-2.6, 9.5, -40], 50, { shx: 0.38, drift: 0.5 });
    const level = lerp(0, reel(S.T), on), surge = on, d = [], G = [];
    const o = { haze: lerp3(DEAD.haze, mul([0.32, 0.55, 0.44], surge), on), fog: 0.0017, thin: 0.0036, spread: 24, floor: 0.08, sun: [0.02, 0.03, -1], amb: [0.14, 0.18, 0.17], screen: mul(GLOW, 1.3*reel(S.T)), front: woke > 0 ? front : 90, flash: 0.8, street: mul(GLOW, 1.0*level*surge), occ: 0.8, vary: 0.55, play: 1, time: t, glass: 0.4 };        // the power comes back as a wave, block by block, away from us
    const b = breaker(d, [WIRE_X, 0.6, -26], 1.7, 0, { seed: 1900 });
    box(d, [WIRE_X, 0.3, -26], [4.2, 0.3, 2.4], 0, { seed: 1901 });
    G.push(b.jaw[0], b.jaw[1] + 1.5, b.jaw[2], ...WARM, 0.9, 0.24, b.jaw[0], b.jaw[1] + 1.3, b.jaw[2], ...WARM, 0.13, 2.4);
    S.lamp([WIRE_X - 2.6, 10.5, -19], 6, WARM, 1.5); S.lamp([WIRE_X, 9, -24], 4, GLOW, 0.8*on);
    const thin = [], grow = [ramp(t, 1.4, 4.2), ramp(t, 1.7, 4.6), ramp(t, 2.4, 5), ramp(t, 3.0, 5), ramp(t, 3.3, 5)];
    WAY.forEach((p, i) => { const n = (p.length - 1)*grow[i]; if (n <= 0) return; const pts = p.slice(0, Math.floor(n) + 1), f = n - Math.floor(n); if (f > 0) pts.push(lerp3(p[Math.floor(n)], p[Math.floor(n) + 1], f));
      thin.push(...cable(pts, mul(GLOW, 0.8), 0.8, 0.024, 0, 1)); const tip = pts[pts.length - 1]; G.push(...tip, ...PALE, 0.8*on, 0.13, ...tip, ...GLOW, 0.15*on, 0.9); });
    street(S, o, { rain: 1, wire: null, extra: cam => {
      Sets.boxes(cam, d, o);
      Sets.wire(cam, cable([[WIRE_X, WIRE_Y, 40], [WIRE_X, WIRE_Y, 7], [WIRE_X, WIRE_Y, -25.6]], lerp3(STEEL, mul(GLOW, 0.85), on), 1, 0.035, 0.05), o, { at: (woke*46) % 76 - 40, k: on*4, tail: 0.10 });
      Sets.wire(cam, cable([[WIRE_X, WIRE_Y, -26.4], [WIRE_X, WIRE_Y, -400]], STEEL, 0.5, 0.035, 0), o);
      Sets.wire(cam, thin, o); Sets.glows(cam, G);
    } });
    S.post.drain = 1 - on; S.post.vig = 0.55;
  }

  /* ---------- impact.1: people first, then the windows behind them ---------- */
  function advance(S, t) {
    const step = (ease((t - 0.8)/0.9) + ease((t - 2.2)/0.9) + ease((t - 3.6)/0.9)), Z = step < 1 ? lerp(24, -6, step) : step < 2 ? lerp(-6, -46, step - 1) : lerp(-46, -110, step - 2);
    S.camera([-4.5, 5.2, 38], [-3.4, 13.5, -40], 50, { shx: 0.36, drift: 0.5 });
    const o = { ...DEAD, amb: [0.20, 0.235, 0.245], glass: 0.4, time: 0, warm: 0.46, warmZ: Z - 12, warmC: mul(WARM, 0.95) };
    const P = [], G = [], moving = [0.8, 2.2, 3.6].some(a => t > a && t < a + 0.9), pz = lerp(17, -34, clamp(step/3));
    for (let i = 0; i < 10; i++) carrier(P, G, [-9.5 + i*2.7 + 0.9*(hash(i + 60) - 0.5), 0, pz + 2.2*hash(i + 80)], 1.72 + 0.16*hash(i + 90), moving ? (Math.floor(S.L*4 + i) % 2)*2 : 6 + i, flicker(S, i));
    S.lamp([2, 1.6, pz - 0.5], 8, WARM, 1.1); S.lamp([-22, 14, Math.min(20, Z + 26)], 16, WARM, 0.35*clamp(step)); S.lamp([24, 14, Math.min(20, Z + 26)], 16, WARM, 0.45*clamp(step));
    street(S, o, { rain: 1, wire: null, extra: cam => {
      Sets.wire(cam, cable([[WIRE_X, WIRE_Y, 52], [WIRE_X, WIRE_Y, Math.min(48, Z)]], mul(WARM, 0.9), 1, 0.035, 0.05), o); Sets.wire(cam, cable([[WIRE_X, WIRE_Y, Math.min(48, Z)], [WIRE_X, WIRE_Y, -1080]], STEEL, 0.9, 0.035, 0, 24), o);
      Sets.people(cam, P); Sets.glows(cam, G);
    } });
    S.name('m1', [12, 1, -6]); S.name('m2', [12, 1, -46]); S.name('m3', [12, 1, -110]);
    S.post.vig = 0.55;
  }

  /* ---------- estimate: a hundred windows, counted from the ground up: 6, 13, 22 ---------- */
  const COUNTS = [6, 13, 22], TURNS = [[1.0, 1.7], [2.8, 3.6], [4.6, 5.8]], CW = 3.2, CH = 3.4;
  const hundred = () => once('hundred', d => {
    box(d, [0, 5 + 5*CH, -10], [5*CW, 5*CH, 10], 1, { seed: 2000, cell: [CW, CH] }); box(d, [0, 2.4, -10], [5*CW - 1.5, 2.4, 8.5], 0, { seed: 2001 });
    for (let k = 0; k < 4; k++) box(d, [-5*CW + 1 + k*(10*CW - 2)/3, 2.5, -1.3], [0.8, 2.5, 1.2], 0, { seed: 2002 + k });
    for (const s of [-1, 1]) box(d, [s*(5*CW + 1.4), 5 + 5*CH + 1, -7], [1.4, 5 + 5*CH + 1, 6], 0, { seed: 2010 + s }); box(d, [0, 5 + 10*CH + 0.6, -10], [5*CW + 0.4, 0.6, 10.4], 0, { seed: 2012 });
    for (const k of [-3, -2, -1, 1, 2, 3]) box(d, [k*47, 26 + 12*hash(k + 2020), -48 - 9*hash(k + 2030)], [16, 26 + 12*hash(k + 2020), 9], 1, { seed: 2040 + k, cell: [3.2, 3.4] });
  });
  const SCATTER = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => hash(a*3.7 + 5) - hash(b*3.7 + 5)).slice(0, 32).sort((a, b) => a % 10 + a*0.02 - b % 10 - b*0.02);       // 32 people anywhere in the block, answering one after another from left to right
  /** which of the hundred are lit, twenty to a number; order null: from the ground up */
  const litSet = (order, n) => { const l = [0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const c = order ? order[i] : i; l[Math.floor(c/20)] += 2**(c % 20); } return l; };
  function hundredWindows(S, t, gauge) {
    let n = gauge ? 0 : Math.floor(32*ramp(t, 1.2, 2.4)); if (gauge) COUNTS.forEach((c, i) => { const from = i ? COUNTS[i - 1] : 0, [a, b] = TURNS[i]; n = t >= b ? c : t > a ? from + Math.floor((c - from)*(t - a)/(b - a)) : n; });
    const third = gauge ? Math.ceil(32*(1 - ramp(t, 0.2, 0.7))) : n, scattered = !gauge || t < 0.7;                // the third goes dark again before the count begins
    S.camera([0, 22, 59.5 - 1.5*ease(t/5)], [0, 22, 0], 40, { shx: 0.29, drift: 0 });
    const o = { ...STILL, haze: [0.135, 0.16, 0.172], fog: 0.0030, amb: [0.34, 0.39, 0.41], keyC: [0.46, 0.53, 0.56], key: [-0.6, 0.5, 0.6], screen: mul(GLOW, 0.26), occ: 0.35, vary: 0.6, her: [2000, 0, 0, 0], lit: litSet(scattered ? SCATTER : null, scattered ? third : n), warmC: mul(WARM, 1.1), play: 0, time: 0 }, rows = (scattered ? third*1.6 : n)/10;
    S.lamp([0, 6 + rows*CH*0.5, 5], 9, WARM, 0.42*Math.min(1, rows));
    place(S, o, cam => Sets.boxes(cam, hundred(), o), { wire: [crossing(41.2, 1, 130, 26, { colour: mul(WARM, 0.8), k: 0.9, thick: 0.05 }), {}], road: [6, 6, 0, 0], wet: 0.08 });
    const P = []; for (let i = 0; i < (scattered ? third : n); i++) { const c = scattered ? SCATTER[i] : i; P.push(((c % 10) - 4.5)*CW + 0.55*(hash(c + 2100) - 0.5) + (c % 2 ? 0.52 : -0.52), 5 + Math.floor(c/10)*CH + 0.70, 0.12, 1.86 + 0.2*hash(c + 2140), hash(c + 2180) > 0.5 ? 4 : [7, 9, 10, 11, 12, 14][Math.floor(6*hash(c + 2200))], 0, c % 3 ? 0.9 : -0.9); }
    if (P.length) { Sets.people(S.cam, P); }
    if (gauge) [['g20', 0.55], ['g40', 1.55], ['g70', 2.55]].forEach(([name, r]) => S.name(name, [5*CW + 1.9, 5 + r*CH, 0]));   // level with the last lit row of each
    S.post.vig = 0.5; S.post.soft = 0.5;
  }

  /* ---------- end.1: the first shot again. One window, then the one beside it, then the city says the word ---------- */
  const LAST = { ...TOWERS.find(m => m.row === 0 && m.x < 0 && m.z < -10), j: 8 };
  LAST.i = Math.round(LAST.w*2/2.05) - 4;                      // near the corner, where the first shot sees it
  const HERS = [LAST.x - LAST.w + (LAST.i + 0.5)*2.05, 7 + (LAST.j + 0.52)*3, LAST.z + LAST.d + 0.3];
  /** the rest of the city, which only the last camera ever sees: the same blocks, out to the edge of the night */
  const sprawl = () => once('sprawl', (d, drums) => {
    const ROOFS = [[1.5, 1.45, 1.35], [1.1, 1.1, 1.12], [1.0, 1.25, 1.45], [1.5, 1.05, 0.85], [0.8, 0.85, 0.85], [1.35, 1.38, 1.1]];
    const top = (x, y, z, w, l, id) => {                       // a stair-head room and black tanks: all a roof is, from up here
      const s = hash(id) > 0.5 ? 1 : -1; box(d, [x + s*w*0.5, y + 1.7, z - l*0.45], [Math.min(2.8, w*0.32), 1.7, Math.min(3.2, l*0.32)], 5, { seed: id, e: [...pick(ROOFS, id + 2), 1.1] });
      for (let i = 0; i < 1 + Math.floor(3.4*hash(id + 3)); i++) { const c = [x - s*(w*0.62 - i*3.3), y, z + l*(1.3*hash(id + 4) - 0.6)], k = 1.25 + 0.4*hash(id + i); box(d, [c[0], c[1] + 0.8, c[2]], [k*0.9, 0.8, k*0.9], 0, { seed: id }); box(drums, [c[0], c[1] + 1.6 + k*1.1, c[2]], [k, k*1.1, k], 6, { seed: id, e: [0.20, 0.21, 0.22, 1] }); }
      if (hash(id + 6) > 0.6) box(d, [x, y + 1.4, z + l*0.3], [w*0.7, 0.75, 0.05], 5, { seed: id, e: [...pick(CLOTH, id + 8), 0.9] });
    };
    for (const side of [-1, 1]) for (let row = 0; row < 20; row++) for (let k = -12; k < 40; k++) {
      if (row < 3 && k >= -2 && k < 27) continue;
      if (row < 6 && k > 26) continue;                         // the great wall stands here
      const P = M.mul(M.persp(ABOVE.fov, 16/9, ABOVE.shx, ABOVE.shy, 1, 4000), M.look(ABOVE.eye, [ABOVE.eye[0], ABOVE.eye[1] + 100*Math.tan(ABOVE.pitch), ABOVE.eye[2] - 100]));
      const id = 9000 + (side + 2)*3000 + row*60 + k, x = side*(row === 0 ? 37 : 40 + row*50), z = 30 - k*46 - row*19 % 46;
      const inFrame = [0, 100].some(y => { const q = [0, 1, 3].map(i => P[i]*x + P[i + 4]*y + P[i + 8]*z + P[i + 12]); return q[2] > 0 && Math.abs(q[0]/q[2]) < 1.12 && Math.abs(q[1]/q[2]) < 1.15; });
      if (!inFrame && (row > 9 || hash(id + 1) < 0.5)) continue;                     // nobody ever sees it
      if (hash(id + 1) > 0.52) {                               // a tower
        const w = 2.05*(7 + Math.round(3*hash(id + 3))), h = Math.round((44 + 56*hash(id) + (hash(id + 2) > 0.9 ? 70 : 0))/3)*3/2;
        box(d, [x, h, z], [w, h, 17.4], 1, { seed: id, e: [...pick(ROOFS, id + 5), 0.8 + 0.4*hash(id + 9)] }); if (inFrame) top(x, 2*h, z, w, 17.4, id); continue;
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) {      // or four old blocks, no two the same height, one with a floor added
        const n = id + a*0.31 + b*0.17, h = 3.1*(3 + Math.floor(8*hash(n)))/2, w = 9.6 + 1.6*hash(n + 1), l = 9.4 + 1.6*hash(n + 2), c = [x + a*12.2, z + b*11.4], add = hash(n + 3) > 0.6 ? 1.55 : 0;
        box(d, [c[0], h, c[1]], [w, h, l], 1.25, { seed: n, cell: [2.4, 3.1], e: [...pick(ROOFS, n + 5), 1.05] });
        if (add) box(d, [c[0] - w*0.25, 2*h + add, c[1] - l*0.2], [w*0.75, add, l*0.8], 1.25, { seed: n + 0.05, cell: [2.4, 3.1], e: [...pick(ROOFS, n + 7), 1.05] });
        top(add ? c[0] - w*0.25 : c[0], 2*(h + add), add ? c[1] - l*0.2 : c[1], add ? w*0.7 : w, add ? l*0.75 : l, n);
      }
    }
  });
  const ABOVE = { eye: [0, 470, 420], pitch: -0.80, fov: 46, shx: 0.26, shy: 0 };
  const WORD = { x: 0.091, y: 0.07, w: 0.55, h: 0.56 };        // where in the frame of that last camera the word stands
  let word = null;
  /** a wide blur of the green channel, for browsers whose canvas has no filter: three passes of a running mean */
  function soften(d, w, h, reach = 55) {
    const line = new Float32Array(Math.max(w, h)), run = (from, step, n) => { let sum = 0; for (let i = 0; i < n; i++) line[i] = d[from + i*step]; for (let i = -reach; i <= reach; i++) sum += line[Math.max(0, i)]; for (let i = 0; i < n; i++) { d[from + i*step] = sum/(2*reach + 1); sum += line[Math.min(n - 1, i + reach + 1)] - line[Math.max(0, i - reach)]; } };
    for (let pass = 0; pass < 3; pass++) { for (let y = 0; y < h; y++) run((y*w)*4, 4, w); for (let x = 0; x < w; x++) run(x*4, w*4, h); }
  }
  /** the word as the last camera sees it (red), and how much of the city's own light is left around it (green) */
  function wordMap() {
    if (word) return word;
    const face = '"Tiro Devanagari Hindi"', text = window.WORLD_WORDS.name;
    const w = 1600, h = 900, paint = draw => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; draw(g); return g.getImageData(0, 0, w, h).data; };
    const ink = paint(g => {
      g.font = `400 400px ${face}, "Nirmala UI", serif`; g.lineJoin = 'round';
      const m = g.measureText(text), mw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min(WORD.w*w/mw, WORD.h*h/mh);
      g.translate(WORD.x*w + (WORD.w*w - mw*k)/2, WORD.y*h); g.scale(k, k);
      g.lineWidth = 15; g.fillText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent); g.strokeText(text, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(w*0.621, 0, w, h);      // it stops at the street
    });
    const rest = paint(g => {
      g.fillStyle = 'rgb(170,170,170)'; g.fillRect(0, 0, w, h); if ('filter' in g) g.filter = 'blur(60px)'; g.fillStyle = 'rgb(6,6,6)';
      g.fillRect(w*0.68, h*0.10, w*0.25, h*0.62); g.fillStyle = 'rgb(60,60,60)'; g.fillRect(-90, h*0.69, w + 180, h*0.5); g.fillRect(WORD.x*w, WORD.y*h, WORD.w*w, WORD.h*h);
    });
    if (!('filter' in CanvasRenderingContext2D.prototype)) soften(rest, w, h);                     // Safari
    const data = new Uint8Array(w*h*4); for (let i = 0; i < data.length; i += 4) { data[i] = ink[i]; data[i + 1] = rest[i]; data[i + 3] = 255; }
    const map = W.texture(w, h, { data, mips: true }), a = ABOVE, vp = M.mul(M.persp(a.fov, 16/9, a.shx, a.shy, 1, 4000), M.look(a.eye, [a.eye[0], a.eye[1] + 100*Math.tan(a.pitch), a.eye[2] - 100]));
    const made = { map, vp };
    word = made;
    if (!document.fonts.check(`32px ${face}`, text)) document.fonts.addEventListener('loadingdone', () => { word = null; }, { once: true });      // the font is late: once more when it comes, if it ever does
    return made;
  }
  function ending(S, t) {
    const k = ramp(t, 6.6, 11.8), tilt = ramp(k, 0.10, 0.95), eye = [lerp(FIRST.eye[0], ABOVE.eye[0], k), 2.4*Math.pow(ABOVE.eye[1]/2.4, k), lerp(FIRST.eye[2] - 3.5, ABOVE.eye[2], Math.pow(k, 2.2))], pitch = lerp(Math.atan2(22.6, 96.5), ABOVE.pitch, tilt);
    S.camera(eye, [eye[0], eye[1] + 100*Math.tan(pitch), eye[2] - 100], lerp(58, ABOVE.fov, k), { shx: lerp(0, ABOVE.shx, k), shy: lerp(-0.26, ABOVE.shy, k), drift: 0, near: Math.max(0.1, eye[1]*0.01), far: 4000 });
    const up = ramp(t, 0.1, 1.6), level = reel(S.T), dimmed = 1 - 0.35*ramp(t, 3.6, 5.2), on = ramp(t, 5.6, 6.6), m = LAST, high = ramp(k, 0.3, 0.9);
    const o = { haze: mul([0.32, 0.55, 0.44], up*dimmed*lerp(1, 0.25, high)), fog: lerp(0.0019, 0.0011, high), thin: 0.0036, spread: 20, floor: lerp(0.12, 0.28, high), sun: [0.02, 0.03, -1], amb: mul([0.15, 0.20, 0.185], up*dimmed*lerp(1, 1.6, high)), screen: mul(GLOW, 1.45*level*up*dimmed), street: mul(GLOW, 1.4*level*up*dimmed), vary: 0.62, play: 1, time: t, glass: 0.4, warmC: mul(WARM, 1.12), keyC: mul([0.42, 0.55, 0.52], high), key: [-0.55, 0.62, 0.25], her: [m.id, m.i, m.j, 1], herC: mul(WARM, 0.05 + 1.35*on),
      word: { ...wordMap(), at: HERS, reach: t < 7 ? 0 : 2.6*Math.exp((t - 7)*1.95), dim: ramp(t, 7.5, 10.5), melt: ramp(k, 0.05, 0.45)*(1 - ramp(k, 0.955, 1)) } };      // while the camera flies the small windows are one glow; as it settles they come apart, one by one
    const sill = [HERS[0], HERS[1] - 1.0, HERS[2]], G = [...HERS, ...WARM, 0.22*on*(1 - high), 0.42, ...HERS, ...WARM, 0.9*on*high, 5];
    const hers = cable([sill, [sill[0] + 9, sill[1] - 2.0, sill[2] + 1], [WIRE_X, WIRE_Y, sill[2] + 1]], mul(GLOW, 0.8), 0.9*dimmed, 0.026, 0.4);
    if (k > 0) { if (eye[1] > 12) Sets.boxes(S.cam, sprawl(), { ...o, far: true }); }
    street(S, o, { rain: up*dimmed*(1 - high), wire: [mul(GLOW, 0.85*dimmed), up, { at: (t*46) % 420 - 60, k: 3*dimmed, tail: 0.04 }], extra: cam => { Sets.wire(cam, hers, o); if (!cam.flip) Sets.glows(cam, G); } });
    S.lamp(HERS, 2.5, WARM, 0.8*on);
    S.post.exp = lerp(1.4, 1.75, high); S.post.glow = lerp(1, 1.35, high); if (k > 0.05 && k < 0.95) S.post.rush = [0.63, 0.55, 0.045*Math.pow(4*k*(1 - k), 2)];      // the climb is fast: a little drag keeps ten thousand windows from flickering
    S.name('lamp', HERS); S.name('qr', framed(S, 0.80, 0.42, 50));
    S.post.vig = 0.6;
  }

  const STEPS = {};
  const EXPOSE = { 'ruko.1': 1.15, 'solution.2': 1.0, 'solution.5': 1.1, 'solution.6': 1.15, 'solution.4': 1.3, 'gap.6': 1.25, 'gap.3': 1.25, 'gap.4': 1.25, 'gap.5': 1.25, 'policy.1': 1.15, 'regulation.3': 1.15, 'cases.1': 1.2, 'cases.6': 1.35, 'ruko.2': 1.9 };       // the rest: 1.4, in gl.js
  const def = (id, wipe, draw) => { STEPS[id] = { wipe, draw: (t, S) => { S.post.exp = EXPOSE[id]; draw(S, t); } }; };
  def('title.1', 0.8, title);
  def('cases.6', 1.0, reelRoom);
  def('cases.1', 0.8, corridor);
  def('cases.2', 0.8, seventeen);
  def('cases.3', 0.8, control);
  def('cases.4', 0.8, sealed);
  def('cases.5', 0.8, park);
  def('cases.7', 1.0, lookBack);
  def('gap.1', 0.8, drain);
  def('gap.2', 0.6, scale272);
  for (const n of [0, 1, 2, 3]) def('gap.' + (n + 3), n ? 0 : 0.8, (S, t) => breaks(S, t, n));
  def('ruko.1', 0.4, stop);
  def('ruko.2', 0, rewind);
  def('solution.6', 0.8, unguarded);
  def('solution.1', 0.8, unnamed);
  def('solution.5', 0.8, answer);
  def('solution.2', 0.8, wall100);
  def('solution.3', 0.8, ledger);
  def('solution.4', 0.8, fitted);
  def('resources.1', 0.9, ten);
  def('stakeholders.1', 0.8, six);
  for (const n of [1, 2, 3]) def('regulation.' + n, n > 1 ? 0 : 0.8, (S, t) => gates(S, t, n));
  def('policy.1', 0.8, five);
  def('estimate.1', 0.8, (S, t) => hundredWindows(S, t, false));
  def('estimate.2', 0, (S, t) => hundredWindows(S, t, true));
  def('impact.1', 0.8, advance);
  def('impact.2', 0.8, awake);
  def('end.1', 0.9, ending);

  return STEPS;
};
