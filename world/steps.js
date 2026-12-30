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
  const once = (key, make) => { if (!keptBoxes.has(key)) { const d = []; make(d); keptBoxes.set(key, Sets.keepBoxes(d)); } return keptBoxes.get(key); };

  /** for a camera that looks straight ahead: the point `dist` in front of it that stands at pixel (px, py) of a 1920 x 1080 frame */
  const pixel = (S, px, py, dist) => { const { proj: p, eye: e } = S.cam; return [e[0] + (px/960 - 1 + p[8])/p[0]*dist, e[1] + (1 - py/540 + p[9])/p[5]*dist, e[2] - dist]; };

  const WIRE_Y = 9, WIRE_X = 5.2;
  /** the city: two walls of the same tower, over and over, and at the end something far too large */
  const TOWERS = [];
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) for (let k = -2; k < 27; k++) {
    const id = (side + 2)*1000 + row*100 + k + 2, tall = row === 0 ? 74 + 66*hash(id) : row === 1 ? 110 + 80*hash(id) : 150 + 120*hash(id);
    TOWERS.push({ id, x: side*(row === 0 ? 37 : 40 + row*50), z: 30 - k*46 - row*19, w: 2.05*(7 + Math.round(3*hash(id + 3))), d: 2.05*8, h: Math.round(tall/3)*3/2, row });
  }
  TOWERS.sort((a, b) => b.z - a.z);
  const MONOLITH = -1180;
  const city = () => once('city', d => {
    for (const { id, x, z, w, d: deep, h, row } of TOWERS) {
      const s = Math.sign(x), tone = 0.8 + 0.4*hash(id + 9);
      box(d, [x, h + 7, z], [w, h, deep], 1, { seed: id, e: [1, 1, 1, tone] });
      box(d, [x, 3.5, z], [w - 2.2, 3.5, deep - 2.2], 0, { seed: id + 0.3 });                              // it stands on a dark undercroft
      if (row < 2) for (const a of [-1, 0, 1]) box(d, [x - s*(w - 0.9), 3.5, z + a*(deep - 1.2)], [0.9, 3.5, 1.2], 0, { seed: id + a*0.1 });
      box(d, [x + s*w*0.2, 2*h + 7 + 4, z - deep*0.3], [w*0.35, 6, deep*0.4], 0, { seed: id + 0.7 });                 // plant on the roof
      if (row < 2) box(d, [x - s*(w + 1.6), h + 9, z + deep*0.62], [1.7, h + 5, 2.6], 0, { seed: id + 0.5 });             // a windowless shaft on the street side
    }
    for (const z of [-205, -481, -757]) box(d, [0, 44, z], [30, 5.5, 5], 1, { seed: -z, cell: [2.5, 3.6], e: [1, 1, 1, 1] });     // bridges over the street
    for (const s of [-1, 1]) box(d, [s*225, 330, MONOLITH], [212, 330, 60], 1, { seed: 7000 + s, cell: [4.6, 6], e: [1, 1, 1, 1.2] });
    box(d, [0, 420, MONOLITH + 1], [14, 240, 58], 0, { seed: 7003 });
    for (const s of [-1, 1]) box(d, [s*20.6, 0.12, -560], [1.0, 0.24, 640], 0, { seed: s + 20 });                 // kerbs
  });
  /** the frames that carry the wire, one every 46 m */
  const posts = () => once('posts', d => {
    for (let k = -1; k < 24; k++) {
      const z = 7 - k*46;
      box(d, [WIRE_X + 3.4, 5.6, z], [0.22, 5.6, 0.32], 2, { seed: k });
      box(d, [WIRE_X + 1.2, 10.6, z], [2.6, 0.16, 0.2], 2, { seed: k + 0.4 });
      box(d, [WIRE_X, 9.85, z], [0.07, 0.75, 0.07], 2, { seed: k + 0.6 });
      box(d, [WIRE_X + 3.4, 0.35, z], [0.7, 0.35, 0.8], 0, { seed: k + 0.8 });
    }
  });
  const sag = (x, z0, z1, deep) => { const l = [], n = 12, f = k => WIRE_Y - deep*4*k*(1 - k); for (let i = 0; i < n; i++) l.push([[x, f(i/n), lerp(z0, z1, i/n)], [x, f((i + 1)/n), lerp(z0, z1, (i + 1)/n)]]); return l; };
  /** the wire down the street, hanging from post to post */
  function streetWire(cam, o, colour, k, pulse) {
    const d = [];
    for (let i = -2; i < 24; i++) for (const [a, b] of sag(WIRE_X, 7 - i*46, 7 - (i + 1)*46, 0.10)) d.push(...a, ...b, ...colour, k, 0.035, 0);
    d.push(WIRE_X, WIRE_Y, 7 - 24*46, WIRE_X, WIRE_Y, MONOLITH - 100, ...colour, k, 0.035, 0);
    Sets.wire(cam, d, o, pulse);
  }
  /** green weather, far away only */
  const weather = (S, k = 1, box_ = [-260, 260, -900, -260], o = {}) => Sets.rain(S.cam, { time: S.T, cols: Math.round(420*k), rows: 26, box: box_, top: 190, bottom: 2, size: 3.4, speed: 16, ink: INK, head: PALE,
    bright: 0.30*Math.min(1, k)*(S.stopped ? 1.6 : 1), focus: 420, aperture: 0, fog: 0.0016, ...o });

  /** the street, as seen by S.cam: o is the air and the light (see Sets.boxes); extra(cam) draws what else stands in it */
  function street(S, o, { extra, wire = [mul(GLOW, 0.8), 1, {}], rain = 1, posts: up = true } = {}) {
    Sets.mirror(S, 0, cam => { Sets.sky(cam, o); Sets.boxes(cam, city(), o); if (up) Sets.boxes(cam, posts(), o); extra?.(cam, true); if (wire) streetWire(cam, o, ...wire); });
    Sets.sky(S.cam, o);
    Sets.boxes(S.cam, city(), o);
    if (up) Sets.boxes(S.cam, posts(), o);
    Sets.ground(S.cam, { ...o, road: [9.2, 5.75, 0, 0] });
    if (rain) weather(S, rain);
    extra?.(S.cam, false);
    if (wire) streetWire(S.cam, o, ...wire);
  }

  /* ---------- title.1: the wire lights, and the city is there ---------- */
  const FIRST = { eye: [-5.5, 2.4, 40], look: [-5.2, 25, -60], shx: 0.30 };
  function title(S, t) {
    const run = Math.pow(clamp((t - 0.25)/4.4), 2.1), front = lerp(40, -1320, run), dawn = ramp(t, 1.0, 5.2), rise = ease((t - 1.6)/4.2);
    S.camera([FIRST.eye[0], FIRST.eye[1], FIRST.eye[2] - 3.5*rise], [FIRST.look[0], lerp(4.5, FIRST.look[1], rise), FIRST.look[2]], 58, { shx: FIRST.shx });
    const level = reel(S.T), o = { haze: mul([0.32, 0.55, 0.44], 0.03 + 0.97*dawn), fog: 0.0017, thin: 0.0036, spread: 26, floor: 0.07, sun: [0.02, 0.03, -1],
      amb: mul([0.15, 0.20, 0.185], 0.15 + 0.85*dawn), screen: mul(GLOW, 1.25*level), street: mul(GLOW, 1.0*level*dawn), front, flash: 1, vary: 0.62, time: S.T, play: 1, glass: 0.4 };
    S.lamp([WIRE_X, WIRE_Y - 0.5, Math.max(front, -400)], 9, GLOW, 2.2*(t > 0.25 ? 1 : 0)*(1 - ramp(t, 3.6, 4.6)));
    street(S, o, { rain: dawn, wire: [mul(GLOW, 0.85), 1, { at: -front, k: 5*(run < 1 ? 1 : 0), tail: 0.05, lights: 1 }] });
    S.name('eyes', [WIRE_X, WIRE_Y, -60]);
    S.post.vig = 0.6;
  }

  /* ---------- Meera's tower: 16 windows across, 17 up. One of them is hers ---------- */
  const HER = { seed: 777, i: 10, j: 9, w: 3.2, h: 3.4, base: 9 };          // the window, its cell, and how high the first row stands
  const TW = 16*HER.w/2, TH = 17*HER.h/2, HX = (HER.i + 0.5)*HER.w - TW, HY = HER.base + HER.j*HER.h;   // the front of the tower is z = 0; HX, HY is the foot of her window
  const herTower = () => once('her', d => {
    box(d, [0, HER.base + TH, -14], [TW, TH, 14], 1, { seed: HER.seed, cell: [HER.w, HER.h], e: [1, 1, 1, 0.95] });
    box(d, [0, HER.base/2 - 0.2, -14], [TW - 2, HER.base/2 - 0.2, 12], 0, { seed: 5 });
    for (let k = 0; k < 5; k++) box(d, [-TW + 1 + k*(2*TW - 2)/4, HER.base/2, -1.6], [0.9, HER.base/2, 1.4], 0, { seed: k + 30 });
    for (const s of [-1, 1]) box(d, [s*(TW + 1.8), HER.base + TH + 1.5, -9], [1.8, HER.base + TH + 1.5, 7], 0, { seed: s + 40 });
    box(d, [0, HER.base + 2*TH + 0.7, -14], [TW + 0.5, 0.7, 14.5], 0, { seed: 44 });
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
    for (const [k, w] of [[-0.62, 0.05], [0.0, 0.06], [0.62, 0.05]]) box(d, [x + k*HER.w*0.50, y + 1.80, -0.42], [w*0.45, 1.15, 0.03], 2, { seed: 69 + k });   // the frame of the window
    const tall = 1.72, her = [x + 0.32 + sway, y + 0.04, -0.95], at = [her[0] + 0.121*tall, her[1] + 0.715*tall, her[2] + 0.03];
    if (phone > 0) box(d, at, [0.047, 0.098, 0.006], 10, { e: [...mul([0.82, 1.0, 0.90], 1.5*phone), 1], yaw: 0 });
    Sets.boxes(cam, d, { ...o, amb: [0.03, 0.03, 0.03], street: [0, 0, 0], her: null, fog: 0, play: 0 });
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
    const d = [], y = HY + 0.10, z = 0.42;                       // held by a bracket at every third window
    for (let i = 0; i < 160; i++) { const a = -80 + i, b = a + 1, f = x => { const k = (((x - HX)/9.6 % 1) + 1) % 1; return y - 0.35*k*(1 - k); }; d.push(a, f(a), z, b, f(b), z, ...mul(GLOW, 0.8), 1, 0.022, 0); }
    return d;
  };

  /* ---------- cases.6: one window among hundreds, and then all of them ---------- */
  function reelRoom(S, t) {
    const near = ease((t - 0.1)/3.3), away = ease((t - 4.35)/2.4), dist = lerp(lerp(74, 7.0, near), 13.6, away), up = lerp(lerp(-15, 0.2, near), 1.6, away);
    S.camera([HX + lerp(-9, 0.6, near), HY + 1.75 + up, dist], [HX + lerp(lerp(-2, 0.05, near), -0.4, away), HY + 1.75 + lerp(lerp(3, 0, near), 0.3, away), 0], 40, { shx: 0.46 });
    const level = reel(S.T), wake = ramp(t, 0.0, 0.7), all = ramp(t, 4.35, 5.4), phone = ramp(t, 0.5, 0.9)*level;
    const o = { haze: mul([0.055, 0.095, 0.078], wake), fog: 0.0026, thin: 0.004, spread: 3, floor: 0.35, sun: [-0.5, 0.05, -1], amb: mul([0.26, 0.31, 0.30], wake), screen: mul(GLOW, level*wake*lerp(0.42, 1.0, all)),
      street: mul(GLOW, 0.35*level*all), keyC: mul([0.32, 0.42, 0.39], wake), key: [-0.7, 0.55, 0.45], her: [HER.seed, HER.i, HER.j, 2], herC: [1.0, 0.62, 0.27], occ: lerp(0.62, 0.97, all), play: all, time: t };
    herLamps(S, wake, phone);
    Sets.sky(S.cam, o);
    Sets.boxes(S.cam, herTowerRow(), o);
    Sets.boxes(S.cam, herTower(), o);
    const at = herRoom(S, S.cam, o, { warm: wake, phone, sway: 0.012*Math.sin(S.L*0.9) });
    Sets.wire(S.cam, herWire(), o, { along: [1, 0, 0], at: -70 + (t*26) % 160, k: 1.6, tail: 0.10 });
    S.name('meera', [HX - 0.2, HY + 0.05, 0.5]);
    S.name('phone', at);
    S.post.vig = 0.62;
  }
  /** its neighbours, all the same */
  const herTowerRow = () => once('row', d => { for (const k of [-3, -2, -1, 1, 2, 3]) {
    box(d, [k*(2*TW + 19), HER.base + TH + 4, -14 - 5*Math.abs(k)], [TW, TH + 4, 14], 1, { seed: 777 + k*3, cell: [HER.w, HER.h], e: [1, 1, 1, 0.9] });
    box(d, [k*(2*TW + 19), HER.base/2, -14 - 5*Math.abs(k)], [TW - 2, HER.base/2, 12], 0, { seed: 80 + k });
  } });

  /** any place that is not the street: draw(cam, inMirror) puts up its solids; wire is [data, pulse] */
  function place(S, o, draw, { wire, road = [3, 3, 0, 0], wet = 0, y = 0, lights } = {}) {
    Sets.mirror(S, y, cam => { Sets.sky(cam, o); draw(cam, true); if (wire) Sets.wire(cam, wire[0], o, wire[1]); lights?.(cam); });
    Sets.sky(S.cam, o);
    draw(S.cam, false);
    Sets.ground(S.cam, { ...o, y, road, wet });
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
    const o = { haze: lerp3(mul(GLOW, 0.05*on), [0.09, 0.012, 0.01], alarm*0.7), fog: 0.009, thin: 0.02, spread: 3, floor: 0.5, sun: [0, 0.1, -1], amb: mul([0.13, 0.17, 0.16], wake), street: mul(GLOW, 0.10*on), time: t };
    S.lamp([0, 6.6, -11.5], 8, GLOW, 1.1*on); S.lamp([-3.6, 3.2, 5.0], 2.4, GLOW, 2.6*on); S.lamp([7.32, 9.5, -13.2], 7, [1.0, 0.05, 0.03], 2.3*alarm);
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
  const nodes = Array.from({ length: 420 }, (_, i) => { const a = -0.72 + 1.0*hash(i + 500), r = 150 + 420*Math.pow(hash(i + 900), 0.8); return [B + 60 + Math.cos(a)*r, 1.5 + 34*Math.pow(hash(i + 1300), 2.2), Math.sin(a)*r - 20, 0.35 + hash(i + 1700)]; });
  const links = (() => { const l = []; nodes.forEach((p, i) => { let best = -1, near = 9000; for (let j = 0; j < i; j++) { const q = nodes[j], d = (p[0] - q[0])**2 + 4*(p[1] - q[1])**2 + (p[2] - q[2])**2; if (d < near) { near = d; best = j; } } if (best >= 0) l.push([p, nodes[best]]); }); return l; })();
  function sealed(S, t) {
    const follow = ease((t - 6.7)/2.0), push = ease(t/6);
    S.camera([lerp(15.5, 13.6, push) + 4*follow, 3.4 + 1.6*follow, lerp(24, 21, push) - 3*follow], lerp3([2.4, 4.6, 0], [92, 11, -46], follow), 45, { shy: 0.20 });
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
    const walk = lerp(1.0, 210, Math.pow(gone, 1.7)), spot = [walk, 5.2, 0], G = [], L = [], net = ramp(t, 7.2, 8.6);
    const o = { haze: mul(GLOW, 0.040 + 0.03*spill), fog: 0.0038, thin: 0.012, spread: 3, floor: 0.35, sun: [1, 0.02, -0.4], amb: mul([0.17, 0.21, 0.20], ramp(t, 0, 0.9)), keyC: mul([0.10, 0.13, 0.125], ramp(t, 0, 0.9)), key: [0.2, 0.9, 0.35], time: t };
    S.lamp([Math.max(1.0, Math.min(walk, 40)), 5.0, 0], 3.4 + 3*free, GLOW, (0.5 + 3.4*spill)*power*(1 - 0.5*ramp(t, 7.6, 8.6)));
    S.lamp([5, 21, 9], 15, [0.72, 0.92, 0.86], 1.5*ramp(t, 0, 0.9)*(1 - 0.75*follow));                  // one cold lamp, high under the roof
    if (spill > 0.01) G.push(...spot, ...PALE, 0.9*Math.min(1, spill*3), 0.24 + 0.2*gone, ...spot, ...GLOW, 0.20*spill, 1.7);
    if (net > 0) {
      nodes.forEach(([x, y, z, k], i) => G.push(x, y, z, ...(i % 9 ? GLOW : PALE), net*k*(0.55 + 0.15*Math.sin(S.L*0.7 + i)), 0.30 + 0.5*k*k));
      links.forEach(([q, r], i) => L.push(...q.slice(0, 3), ...r.slice(0, 3), ...INK, 0.42*net*clamp((t - 7.5 - hash(i)*0.8)/0.5), 1.3));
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
    const o = { haze: [0.062, 0.088, 0.080], fog: 0.012, thin: 0.075, spread: 9, floor: 0.30, sun: [0, 0.03, -1], amb: [0.06, 0.075, 0.075], time: t };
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
    const o = { haze: mul([0.075, 0.125, 0.10], 1), fog: 0.0030, thin: 0.020, spread: 4, floor: 0.45, sun: [0, 0.05, -1], amb: [0.26, 0.32, 0.30], screen: mul(GLOW, 0.32*reel(S.T)), occ: 0.35, vary: 0.8, time: t, her: [777.5, 3, 6, 1], herC: mul(WARM, 1.35) };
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
  const COINS = 2600;
  function drain(S, t) {
    const pull = ease((t - 0.2)/5.6), level = reel(S.T), left = ramp(t, 0.8, 5.4);
    S.camera([-6, 62 - 8*pull, 74 - 30*pull], [2, 31 - 4*pull, -190], 52);
    const o = { haze: [0.19, 0.33, 0.265], fog: 0.0019, thin: 0.0052, spread: 16, floor: 0.10, sun: [0.02, -0.02, -1], amb: [0.13, 0.17, 0.16], screen: mul(GLOW, 1.15*level*(1 - 0.75*left)), street: mul(GLOW, 0.8*level*(1 - 0.7*left)), vary: 0.5, occ: lerp(0.8, 0.30, left), time: S.T };
    const G = [], k0 = ramp(t, 0.4, 1.8);
    for (let i = 0; i < COINS; i++) {                          // from a window, out over the street, down to the wire, and away
      const life = 3.4 + 2.2*hash(i + 11), u = (t/life + hash(i + 5)) % 1, born = t - u*life;
      if (born < 0.2) continue;
      const m = TOWERS[Math.floor(hash(i + 1)*TOWERS.length*0.62)], s = Math.sign(m.x), from = [m.x - s*m.w, 12 + hash(i + 2)*m.h*1.7, m.z + (hash(i + 3) - 0.5)*2*m.d];
      if (m.row) from[0] = s*24;
      const join = Math.min(1, u/0.55), e = join*join*(3 - 2*join), run = Math.max(0, u - 0.42)/0.58, z = from[2] - 25*e - 640*run*run;
      const p = [lerp(from[0], WIRE_X, e) + 1.2*(1 - e)*Math.sin(i + u*9), lerp(from[1], WIRE_Y, Math.pow(join, 1.6)) + 10*Math.sin(Math.PI*join)*(1 - join), z];
      G.push(...p, ...(i % 4 ? GLOW : PALE), k0*0.95*Math.min(1, u*9)*(1 - run*run*0.8), 0.20 + 0.16*hash(i + 8));
    }
    street(S, o, { rain: 0.6, wire: [mul(GLOW, 0.9), 1.2, { at: (t*120) % 1100, k: 3, tail: 0.02 }], extra: cam => { if (!cam.flip) Sets.glows(cam, G); } });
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
    S.camera([0, mid, D], [0, mid, 0], 47, { shx: 0.458, shy: 0.028 });
    const seed0 = (610*0.618) % 1*0.72, gone = ramp(t, 0.6, 1.8), show = ramp(t, 1.5, 2.1), HIGH = pixel(S, 960, 100, D + 32)[1];           // the wire goes behind the tower, over the words
    const o = { haze: [0.045, 0.070, 0.060], fog: 0.0016, thin: 0.012, spread: 5, floor: 0.5, sun: [0, -0.1, -1], amb: [0.26, 0.31, 0.295], keyC: [0.40, 0.48, 0.45], key: [-0.6, 0.45, 0.65], pane: mul([0.106, 0.148, 0.131], ramp(t, 0.0, 0.6)), screen: mul(GLOW, 1.15*reel(S.T)), occ: 1, off: gone > 0 ? seed0 - 0.01 + 0.30*gone : -1,
      her: show > 0 ? [610, ONE.i, ONE.j, 1] : null, herC: mul(BONE, 1.7*Math.max(show, 0.001)), play: 0, time: t };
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

  /* ---------- gap.3 to gap.6: four things that should stand on this road ---------- */
  const STAND = i => -13.5 + i*9;
  const broken = () => once('broken', d => {
    const x = STAND(0);                                        // 1: a signal that tells no one anything
    box(d, [x, 3.0, 0], [0.13, 3.0, 0.13], 2, { seed: 700 }); box(d, [x, 0.25, 0], [0.55, 0.25, 0.55], 0, { seed: 701 }); box(d, [x, 6.0, 0.05], [0.72, 1.75, 0.35], 2, { seed: 702 });
    for (const k of [-1, 0, 1]) { box(d, [x, 6.0 + k*1.08 + 0.42, 0.72], [0.46, 0.05, 0.36], 2, { seed: 703 + k, pitch: 0.12 }); box(d, [x, 6.0 + k*1.08, 0.42], [0.36, 0.36, 0.03], 10, { seed: 706 + k, e: [0, 0, 0, 0] }); }
    const f = STAND(1);                                        // 2: shelves for reports, with no reports, and a clock that cannot say when
    for (const a of [-1, 0, 1]) box(d, [f + a*2.7, 2.5, -0.6], [0.08, 2.5, 0.9], 2, { seed: 710 + a });
    for (let r = 0; r < 6; r++) box(d, [f, 0.12 + r*0.95, -0.6], [2.75, 0.05, 0.9], 2, { seed: 714 + r });
    box(d, [f, 2.5, -1.6], [2.8, 2.6, 0.06], 0, { seed: 721 }); box(d, [f, 5.3, -0.3], [0.07, 0.22, 0.07], 2, { seed: 722 });
    const g = STAND(2);                                        // 3: a fence that stops in the air
    for (let k = 0; k < 7; k++) { const over = k > 3, px = g - 3.6 + k*0.95; box(d, [px, over ? 3.3 : 2.3, 0], [0.06, over ? 1.3 : 2.3, 0.06], 2, { seed: 730 + k }); }
    for (const y of [2.15, 3.3, 4.45]) box(d, [g - 0.95, y, 0], [y > 4 ? 2.95 : y > 3 ? 2.7 : 2.4, 0.035, 0.035], 2, { seed: 740 + y });
    for (let k = 0; k < 34; k++) { const px = g - 3.6 + k*0.165; if (px < g + 1.9 - 0.9*hash(k)*(k > 26 ? 1 : 0)) box(d, [px, 3.3, 0], [0.011, 1.15, 0.011], 2, { seed: 750 + k }); }
    const h = STAND(3);                                        // 4: help, lit, facing where nobody walks
    box(d, [h, 1.9, 0], [0.62, 1.9, 0.42], 2, { seed: 790 }); box(d, [h, 4.05, -0.15], [0.85, 0.12, 0.75], 2, { seed: 791 }); box(d, [h, 0.12, 0], [0.95, 0.12, 0.7], 0, { seed: 792 });
    box(d, [h, 6.0, -7.4], [4.2, 6.0, 0.4], 0, { seed: 793 });
    for (let k = -9; k < 10; k++) { box(d, [k*13, 11 + 9*hash(k + 800), -44 - 8*hash(k + 820)], [5.6, 11 + 9*hash(k + 800), 6], 1, { seed: k + 840 }); }
    for (let k = -7; k < 8; k++) { box(d, [k*9, 4.1, -3.4], [0.12, 4.1, 0.16], 2, { seed: 870 + k }); box(d, [k*9, 8.0, -3.0], [0.07, 0.07, 0.6], 2, { seed: 880 + k }); }
  });
  function breaks(S, t, n) {
    const view = [[STAND(0) - 1.5, 18.5], [STAND(0) + 1, 18.0], [STAND(1) + 0.6, 18.0], [STAND(2) + 0.4, 18.0], [0, 22.8]], from = view[n], to = view[n + 1], m = ease(t/2.0), back = n === 3 ? ease((t - 1.9)/2.2) : 0;
    const spot3 = [STAND(3) - 1.5, 18.0], a = n === 3 ? [lerp(lerp(from[0], spot3[0], m), 0, back), lerp(lerp(from[1], spot3[1], m), to[1], back)] : [lerp(from[0], to[0], m), lerp(from[1], to[1], m)];
    S.camera([a[0], 2.7, a[1]], [a[0], 3.7, 0], 43, { shy: -0.10 });
    const shown = i => i < n ? 1 : i === n ? ramp(t, 0.9, 1.7) : 0, o = { haze: [0.055, 0.090, 0.075], fog: 0.0075, thin: 0.030, spread: 2, floor: 0.6, sun: [0, 0, -1], amb: [0.10, 0.125, 0.12], keyC: [0, 0, 0], screen: mul(GLOW, 0.34*reel(S.T)), occ: 0.38, vary: 0.7, time: t };
    // the light comes to each as we do; what we have passed stays, dimmer
    const cold = [0.70, 0.95, 0.86], here = STAND(n), wide = back;
    S.lamp([lerp(here + 2.2, -9.5, wide), 8.2, 4.6], lerp(5.2, 9.5, wide), cold, Math.max(7.0*shown(n)*(1 - wide), 3.2*wide));
    if (n && n < 3) S.lamp([STAND(n - 1) + 1.5, 8.2, 4.6], 5.0, cold, 3.0);
    else if (n === 3) S.lamp([lerp(STAND(2) + 1.5, 6.5, wide), 8.2, 4.6], lerp(5, 9.5, wide), cold, lerp(3.0, 3.2, wide));
    if (n === 3 || n === 2) S.lamp([STAND(3), 3.3, -2.2], 3.4, WARM, 1.8*(n === 3 ? 1 : 0.7));
    const d = [], L = [], G = [], hx = STAND(3), fx = STAND(1), face = shown(1);
    if (n >= 2) light(d, [hx, 3.62, -0.46], [0.5, 0.14, 0.05], [1.0, 0.72, 0.42], 1);
    if (n >= 2) G.push(hx, 3.5, -0.9, ...WARM, 0.12, 1.3);
    for (let k = 0; k < 48; k++) { const a0 = k/48*6.2832, a1 = (k + 1)/48*6.2832, r = 1.02; L.push(fx + Math.cos(a0)*r, 6.55 + Math.sin(a0)*r, 0.02, fx + Math.cos(a1)*r, 6.55 + Math.sin(a1)*r, 0.02, ...cold, 0.55*face, 3); }
    for (let k = 0; k < 12; k++) { const q = k/12*6.2832, r = k % 3 ? 0.85 : 0.74; L.push(fx + Math.cos(q)*r, 6.55 + Math.sin(q)*r, 0.02, fx + Math.cos(q)*0.93, 6.55 + Math.sin(q)*0.93, 0.02, ...cold, 0.7*face, 3); }
    place(S, o, cam => { Sets.boxes(cam, broken(), o); Sets.boxes(cam, d, o); }, { wire: [crossing(7.95, -2.45, 90, 9, { drop: 0.08 }), { along: [1, 0, 0], at: -30 + (t*13 + n*17) % 70, k: 1.8, tail: 0.14 }], lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); }, wet: 0.05, road: [4.5, 4.5, 0, 0] });
    for (let i = 0; i <= n; i++) S.name('hole' + (i + 1), [STAND(i), 0.2, 1.2]);
    S.name('hole', [here, 3, 0]);
    S.post.vig = 0.55;
  }

  /* ---------- the breaker: the one thing in this city made to stop it ---------- */
  /** a knife switch at [x, y, z] (its foot), s its size; open 1 = lever thrown out toward us, 0 = driven home */
  function breaker(d, [x, y, z], s, open, { seed = 900, yaw = 0 } = {}) {
    const c = Math.cos(yaw), k = Math.sin(yaw), at = (a, b, e) => [x + (a*c + e*k)*s, y + b*s, z + (e*c - a*k)*s], put = (p, h, kind, n, o = {}) => box(d, at(...p), mul(h, s), kind, { seed: seed + n, yaw, ...o });
    put([0, 3.2, 0], [1.75, 3.2, 0.30], 0, 0); put([0, 3.2, 0.33], [1.42, 2.85, 0.06], 2, 1);
    for (const a of [-1.52, 1.52]) for (const b of [0.35, 6.05]) put([a, b, 0.34], [0.09, 0.09, 0.07], 2, 2 + a + b);
    for (const a of [-0.72, 0.72]) {                           // two poles: a jaw above, a hinge below
      put([a, 5.05, 0.55], [0.24, 0.34, 0.16], 2, 10 + a);
      for (const e of [-0.13, 0.13]) put([a + e, 5.05, 0.92], [0.045, 0.36, 0.30], 2, 12 + a + e);
      put([a, 1.45, 0.62], [0.26, 0.32, 0.24], 2, 16 + a);
    }
    const ang = open*1.32, blade = l => [0, 1.45 + Math.cos(ang)*l, 0.92 + Math.sin(ang)*l];
    for (const a of [-0.72, 0.72]) { const m = blade(1.95); put([a, m[1], m[2]], [0.055, 2.0, 0.17], 2, 20 + a, { pitch: ang }); }
    const bar = blade(3.35), grip = blade(4.15); put([0, bar[1], bar[2]], [0.98, 0.16, 0.15], 2, 24, { pitch: ang });
    put([0, grip[1], grip[2]], [0.16, 0.86, 0.16], 2, 25, { pitch: ang });
    return { grip: at(...blade(4.9)), jaw: at(0, 5.05, 1.0), foot: at(0, 1.45, 0.9) };
  }

  /* ---------- ruko.1: faster, and faster, and then nothing ---------- */
  function stop(S, t) {
    const T = Math.min(t, 3.2), rush = Math.pow(clamp(T/3.2), 2.2), off = ramp(t, 4.1, 5.0);
    if (t < 5.05) {
      S.camera([FIRST.eye[0] + 5.5*rush, FIRST.eye[1] + 1.2*rush, FIRST.eye[2] - 8 - 95*rush], [lerp(FIRST.look[0], 4.4, rush), 20 + 2*rush, -60 - 95*rush], 58 + 8*rush, { shx: 0.30*(1 - rush) });
      const phase = 1.2*T + 0.42*T*T, level = 0.60 + 0.70*Math.abs(Math.sin(phase*2.2)), lit = 1 - off;     // one heartbeat for every window, quicker and quicker, but never three a second
      const o = { haze: mul([0.32, 0.55, 0.44], (0.75 + 0.35*rush)*lit), fog: 0.0017, thin: 0.0036, spread: 26, floor: 0.07, sun: [0.02, 0.03, -1], amb: mul([0.15, 0.20, 0.185], lit*lit), screen: mul(GLOW, 1.35*level), street: mul(GLOW, 1.1*level*lit), off: off > 0 ? off*1.02 : -1, vary: 0.45, play: 1, time: T, glass: 0.4 };
      const run = (T*60 + 380*rush*T) % 420;
      street(S, o, { rain: lit, wire: [mul(GLOW, 0.85*lit), 1 + rush, { at: run - 40, k: 6*lit, tail: 0.03 }] });
      S.name('mouth', [0, 1.1, 1.2]);
    } else {                                                   // in the dark, the switch. It is thrown, and we fall with it to the wire it has cut
      const HIT = 5.66, D = 16, thrown = Math.pow(clamp((t - HIT + 0.17)/0.17), 2.6), fall = ease((t - HIT - 0.04)/0.46), lit = ramp(t, 5.08, 5.34), age = Math.max(0, t - HIT), jolt = t > HIT ? 0.16*Math.exp(-age*9)*Math.cos(age*46) : 0, d = [], G = [];
      S.camera([0, lerp(8.5, 3.0, fall) + jolt*(1 - fall), D], [0, lerp(8.5, 3.0, fall) + jolt*(1 - fall), 0], 44);
      const o = { haze: mul([0.050, 0.034, 0.018], lit), fog: 0.010, thin: 0.03, spread: 1.5, floor: 0.6, sun: [0, 0, -1], amb: mul([0.050, 0.050, 0.055], lit) };
      breaker(d, [0, 6.35, -0.9], 1.12, 1.12*thrown, { seed: 900 });
      box(d, [0, 9, -2.4], [60, 14, 1], 0, { seed: 960 });
      S.lamp([-4.6, 9.8, 5.6], 7.2, WARM, 1.9*lit); S.lamp([2.6, 9.0, 6.0], 4.8, WARM, 2.6*lit*(1 - 0.55*fall)); S.lamp([0, 2.6, 5.4], 5.0, WARM, 0.60*lit*fall);
      // the wire: dead straight across the frame. When we have come to rest its height and its two ends stand at fixed pixels, where the bar of रुको goes
      const f = 540/Math.tan(22*Math.PI/180), y = 3.0 + (540 - 452)/f*D, aspect = S.cam.res[0]/S.cam.res[1], reach = (1320 - 960)/960*Math.tan(22*Math.PI/180)*Math.max(aspect, 16/9)*(aspect < 16/9 ? aspect/(16/9) : 1)*D;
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
    S.post.drain = t > 5.0 ? 1 : ramp(t, 4.1, 5.0);
    S.post.vig = 0.6;
  }

  /* ---------- ruko.2: the windows come back in reverse, and it stands still before she has sent anything ---------- */
  const back = t => 1 - Math.pow(1 - clamp((t - 0.35)/1.9), 2.6);                 // the same curve as the clock in scene.js
  function rewind(S, t) {
    const k = back(t), near = ease(t/5);
    S.camera([HX - lerp(10, -0.6, near), HY + lerp(-3, 1.9, near), lerp(66, 11.5, near)], [HX + lerp(-1, 0.1, near), HY + lerp(3, 1.85, near), 0], 40, { shx: 0.42, drift: 0.5 });
    const level = reel(3.2 - 3*k)*lerp(1, 0.8, k), warm = ramp(t, 1.9, 2.6), o = { haze: mul([0.055, 0.075, 0.075], 0.2 + 0.8*k), fog: 0.0026, thin: 0.004, spread: 3, floor: 0.35, sun: [-0.5, 0.05, -1], amb: mul([0.24, 0.28, 0.28], 0.15 + 0.85*k), keyC: mul([0.28, 0.34, 0.34], k), key: [-0.7, 0.55, 0.45],
      screen: mul(GLOW, 0.36*level), occ: 0.62, off: 1.02 - 1.04*k, her: [HER.seed, HER.i, HER.j, 2], herC: WARM, time: 3.2 - 3*k };
    herLamps(S, warm, 0.8*warm);
    Sets.sky(S.cam, o); Sets.boxes(S.cam, herTowerRow(), o); Sets.boxes(S.cam, herTower(), o);
    herRoom(S, S.cam, o, { warm: Math.max(0.02, warm), phone: 0.8*warm, sway: 0.008*Math.sin(S.L*0.7) });
    Sets.wire(S.cam, herWire(), o, { along: [1, 0, 0], at: lerp(HX + 46, HX, k), k: 3*(1 - ramp(t, 2.0, 3.2)), tail: 0.05, colour: [1.0, 0.85, 0.62] });
    S.post.vig = 0.6;
  }

  /* ---------- after the stop: grey, still, and only people carry light ---------- */
  const STILL = { haze: [0.050, 0.060, 0.064], fog: 0.0045, thin: 0.010, spread: 6, floor: 0.35, sun: [0, 0.02, -1], amb: [0.14, 0.165, 0.17] };
  const DEAD = { ...STILL, haze: [0.20, 0.235, 0.25], fog: 0.0017, thin: 0.0036, spread: 22, floor: 0.10, screen: mul(GLOW, 0.10), occ: 0.30, vary: 0.6 };     // the city with its power cut
  const STEEL = [0.30, 0.33, 0.35];                            // the wire with nothing running in it
  /** someone with a lamp: draws the figure and returns its lamp */
  const flicker = (S, i = 0) => 0.93 + 0.05*Math.sin(S.L*7.3 + i*5) + 0.02*Math.sin(S.L*17 + i*2);
  function carrier(list, G, [x, y, z], tall, pose, on, flip = 1) {
    const lamp = [x + flip*0.193*tall, y + 0.46*tall, z + 0.02];
    list.push(x, y, z, tall, pose, on, flip); G.push(...lamp, ...WARM, on, 0.042*tall, ...lamp, ...WARM, 0.10*on, 0.36*tall);
    return lamp;
  }

  /* ---------- solution.1: who is at the other end ---------- */
  const doorWall = () => once('door', d => {
    box(d, [-10.6, 20, 0], [10, 20, 0.5], 0, { seed: 1000 }); box(d, [11.4, 20, 0], [10, 20, 0.5], 0, { seed: 1001 }); box(d, [0.4, 21.4, 0], [1.02, 18.6, 0.5], 0, { seed: 1002 });
    for (const s of [-1, 1]) for (let k = 0; k < 9; k++) box(d, [s*9.6 + 0.4, 17, 9 + k*11], [1.6, 17 + 6*hash(k + s*5 + 9), 4.6], 0, { seed: 1010 + k + s*20 });     // an alley with no windows at all
    for (const s of [-1, 1]) box(d, [s*11.6 + 0.4, 18, 50], [1, 18, 60], 0, { seed: 1005 + s });
    for (const s of [-1, 1]) box(d, [0.4 + s*0.98, 1.42, 0.45], [0.06, 1.42, 0.14], 2, { seed: 1040 + s }); box(d, [0.4, 2.86, 0.45], [1.04, 0.06, 0.14], 2, { seed: 1042 });
    box(d, [2.15, 1.72, 0.54], [0.42, 0.16, 0.03], 2, { seed: 1043 });                    // the plate where a name should be
    box(d, [0.4, 1.4, -4.2], [3, 2.6, 0.2], 0, { seed: 1044 }); for (const s of [-1, 1]) box(d, [0.4 + s*2.2, 1.4, -2.2], [0.1, 2.6, 2], 0, { seed: 1045 + s });
    box(d, [0.9, 0.95, -3.2], [0.42, 0.95, 0.4], 2, { seed: 1048 });                       // a machine, and nobody we can see
    box(d, [0.4, 0.07, 0.9], [1.5, 0.07, 0.7], 0, { seed: 1049 });
  });
  function unnamed(S, t) {
    const go = ease((t - 0.5)/3.7), beam = ease((t - 0.1)/2.3);
    S.camera([lerp(-1.6, -0.5, go), lerp(3.0, 1.75, go), lerp(64, 9.4, go)], [lerp(0.2, 0.55, go), lerp(4.6, 2.1, go), 0], 40, { shx: 0.42, drift: 0.5 });
    const pulse = 0.55 + 0.45*Math.pow(Math.max(0, Math.sin(S.L*1.4)), 6), d = [];
    box(d, [0.4 - 0.62, 1.40, 0.10], [0.70, 1.38, 0.05], 2, { seed: 1050, yaw: 0 });        // it stands ajar
    light(d, [1.02, 1.52, -2.79], [0.045, 0.025, 0.01], [0.80, 0.90, 1.0], pulse); light(d, [0.80, 1.52, -2.79], [0.045, 0.025, 0.01], [0.80, 0.90, 1.0], 0.5);
    const o = { ...STILL, haze: [0.070, 0.083, 0.089], fog: 0.010, thin: 0.035, spread: 9, amb: [0.24, 0.28, 0.29] }, at = lerp(-50, 0, beam), G = [];
    S.lamp([1.15, 1.6, -2.3], 1.15, [0.72, 0.86, 1.0], 1.3*pulse); S.lamp([3.6, 4.4, Math.min(62, -at + 4.2)], lerp(6, 4.2, beam), WARM, 2.3*ramp(t, 0.1, 0.5)); S.lamp([1.0, 1.2, 0.3], 1.3, [0.72, 0.86, 1.0], 0.40*pulse);
    G.push(1.02, 1.52, -2.7, 0.7, 0.85, 1.0, 0.18*pulse, 0.3);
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
    street(S, o, { rain: 1, wire: [STEEL, 0.9, {}], extra: cam => {
      Sets.phone(cam, { model: phone, key: COOL, time: t, on: on*0.92, screen: now ? now[1] : 'ask', next: now ? now[2] : 'ask', swap, reveal: now ? 2 : rows.findLast(r => filled >= r) ?? Math.min(filled, 0.46), tint: colour });
      Sets.people(cam, P, { side: [1, 0.1], light: mul(colour, 0.5*on) }); Sets.glows(cam, G);
    } });
    S.name('phone', at([0, -1, 0]));
    S.post.vig = 0.6;
  }

  /* ---------- solution.2: the pause, a hundred metres tall ---------- */
  function wall100(S, t) {
    const LAND = 2.9, hit = t - LAND, SIZE = 10.6, X = 4.4, Z = -9, fall = ease((t - 0.7)/(LAND - 0.7));      // it comes down slowly; nothing could stop it
    S.camera([0.4, 1.0, 13.0 - 1.2*ease(t/2.8)], [1.6, 7.0, Z], 50, { shx: 0.10, shy: 0.04, drift: 0.6 });
    const lit = ramp(t, 3.15, 3.7), walk = ease((t - 0.1)/2.75), herZ = lerp(9.4, -3.4, walk), herX = lerp(0.6, 1.5, walk), tall = 1.45, step = t < 2.75 ? Math.floor(S.L*4.4) % 2 : 3, P = [], G = [], D = [];
    const lamp = carrier(P, G, [herX, 0, herZ], tall, step === 3 ? 3 : step*2, flicker(S));
    S.lamp([X, 7.2, Z + 3.2], 8, [1.0, 0.58, 0.22], 0.85*lit); S.lamp(lamp, 1.3, WARM, 1.0);
    const phone = M.model(X, SIZE + (1 - fall)*42, Z, { ry: -0.12, s: SIZE });
    if (hit > -0.1) {                                          // dust: rolls out low along the road, slows, hangs, thins
      const age = Math.max(0, hit), spread = 1 - Math.exp(-age*1.5), thin = Math.exp(-age*0.42)*ramp(age, 0, 0.1), tone = lerp3([0.34, 0.37, 0.40], [0.62, 0.40, 0.20], 0.75*lit);
      for (let i = 0; i < 90; i++) { const a = hash(i)*6.283, r = 3.6 + spread*(3 + 13*hash(i + 70)); D.push(X + Math.cos(a)*r*1.25, 0.25 + spread*(0.3 + 2.4*hash(i + 20)**3), Z + 0.6 + Math.abs(Math.sin(a))*r*0.75, ...tone, 0.045*thin*(0.4 + hash(i + 8)), 0.9 + 1.3*spread*hash(i + 33)); }
    }
    const o = { ...DEAD, time: 0 };
    street(S, o, { rain: 1, wire: null, extra: cam => {
      Sets.phone(cam, { model: phone, key: COOL, time: t, on: lit*0.72, fog: 0.75, screen: 'stop', tint: [1.0, 0.6, 0.25] });
      Sets.wire(cam, cable([[34, 7.2, 6], [22, 5.6, -2], [X + SIZE*0.472, 4.4, Z - 0.6]], STEEL, 0.9, 0.035, 0.03), o);
      Sets.people(cam, P, { side: [0.3, 1], light: mul(WARM, 0.55*lit) }); if (!cam.flip) Sets.glows(cam, D); Sets.glows(cam, G);
    } });
    S.name('money', [herX, 0.35, herZ]); S.name('gate', [X, 14, Z]);
    S.post.vig = 0.6; S.post.glow = 1 - 0.65*lit;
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

  /* ---------- solution.4: a breaker on each of the three rooms ---------- */
  const SEALS = [{ at: 0.8, x: 2.0, y: 9.4 }, { at: 2.4, x: 5.4, y: 5.0 }, { at: 4.0, x: 8.8, y: 0.6 }];
  const threeRooms = () => once('rooms', d => {
    for (const { x, y } of SEALS) {                            // each room is a lit hole in one great wall
      box(d, [x + 4.4, y + 3.55, 0], [3.4, 0.35, 1.2], 0, { seed: 1200 + y }); box(d, [x + 4.4, y - 0.1, 0], [3.4, 0.3, 1.2], 0, { seed: 1203 + y });
      box(d, [x + 0.3, y + 1.7, 0], [0.75, 2.2, 1.2], 0, { seed: 1206 + y }); box(d, [x + 7.9, y + 1.7, 0], [0.35, 2.2, 1.2], 0, { seed: 1209 + y }); box(d, [x + 4.4, y + 1.7, -5.5], [3.6, 2, 0.2], 0, { seed: 1212 + y });
      for (const s of [-1, 1]) box(d, [x + 4.3 + s*3.4, y + 1.7, -3], [0.1, 2, 2.6], 0, { seed: 1215 + y + s }); box(d, [x + 4.4, y + 0.1, -3], [3.5, 0.1, 2.8], 0, { seed: 1218 + y });
    }
    box(d, [5.4, 6, -7], [40, 14, 0.5], 0, { seed: 1221 });
  });
  function fitted(S, t) {
    S.camera([3.0 + 0.5*ease(t/7), 6.4, 26.2 - 1.2*ease(t/7)], [3.0, 6.4, 0], 36, { shy: -0.02 });
    const o = { ...STILL, haze: [0.030, 0.036, 0.038], fog: 0.004, amb: [0.26, 0.30, 0.31] }, d = [], G = [], L = [];
    SEALS.forEach(({ at, x, y }, i) => {
      const shut = Math.pow(clamp((t - at)/0.32), 2.2), alive = 1 - ramp(t, at + 0.28, at + 0.55), held = 1 - alive;
      if (i === 0) for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { box(d, [x + 2.0 + c*1.5, y + 1.0 + r*0.12, -0.6 - r*1.2], [0.52, 0.36, 0.04], 11, { seed: r + c, e: [...mul(GLOW, 1.7*alive), 1] }); box(d, [x + 2.0 + c*1.5, y + 0.45, -0.7 - r*1.2], [0.6, 0.03, 0.3], 0, { seed: r + c }); }
      if (i === 1) { box(d, [x + 4.3, y + 1.9, -4.6], [2.0, 1.15, 0.08], 16, { seed: 3, e: [...mul(GLOW, 1.7*alive), 1] }); chair(d, x + 3.4, -1.4, 2.4, 1230); for (let k = d.length - 7*16; k < d.length; k += 16) d[k + 1] += y + 0.15; }
      if (i === 2) { box(d, [x + 4.3, y + 1.35, -3.2], [1.15, 1.15, 1.15], 0, { seed: 1240, yaw: 0.5 }); G.push(x + 4.75, y + 1.35, -1.75, ...GLOW, 0.9*alive, 0.16); L.push(x + 4.75, y + 0.3, -1.85, x + 4.75, y + 2.4, -1.85, ...GLOW, 0.9*alive, 3); }
      light(d, [x + 4.4, y + 3.12, 0.4], [2.6, 0.035, 0.10], lerp3(mul(GLOW, 0.9), [1.0, 0.68, 0.36], held), 0.55 + 0.35*held); G.push(x + 4.4, y + 2.6, -1.5, ...lerp3(GLOW, WARM, held), 0.09, 3.4);
      const b = breaker(d, [x + 0.3, y + 0.15, 1.25], 0.52, 1 - shut, { seed: 1250 + i*40 });
      G.push(b.jaw[0], b.jaw[1] + 0.8, b.jaw[2], ...WARM, 0.12 + 0.88*held + 0.6*Math.exp(-Math.max(0, t - at - 0.3)*3)*held, 0.10, b.jaw[0], b.jaw[1] + 0.6, b.jaw[2], ...WARM, 0.12*held, 0.9);
      S.lamp([x + 1.4, y + 2.6, 2.8], 2.0, lerp3(mul(GLOW, 0.7), WARM, held), 0.7 + 0.9*held);
      S.name('seal' + (i + 1), [x - 0.7, y + 1.8, 1.4]);
    });
    place(S, o, cam => { Sets.boxes(cam, threeRooms(), o); Sets.boxes(cam, d, o); }, { y: -1.2, wire: [cable([[-60, 9.0, 1.7], [-20, 9.0, 1.7], [2.3, 12.9, 1.7], [5.7, 8.5, 1.7], [9.1, 4.1, 1.7], [22, 9.0, 1.7], [60, 9.0, 1.7]], lerp3(STEEL, WARM, 0.75*ramp(t, 0.9, 4.6)), 0.9, 0.03, 0.15), {}], lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); }, road: [4, 4, 0, 0] });
    S.post.vig = 0.55;
  }

  /* ---------- resources.1: ten of them, and all of this ---------- */
  const TEN_AT = [[-3.9, 3.6], [-2.9, 0.4], [-2.2, 5.0], [-1.5, 2.2], [-0.6, -0.8], [0.2, 4.0], [0.9, 1.2], [1.9, 5.2], [2.6, 2.6], [3.6, 0.2]];
  function ten(S, t) {
    const gone = 1.1*t/(1 + t*0.05);
    S.camera([0.4, 1.75, 14.6 - 0.5*ease(t/6)], [0.4, 9.0, -30], 50, { shy: -0.16, drift: 0.5 });
    const o = { ...DEAD, time: 0, haze: [0.33, 0.385, 0.41], amb: [0.22, 0.26, 0.27], screen: mul(GLOW, 0.16) }, P = [], G = [], all = ramp(t, 0.3, 2.6);
    TEN_AT.forEach(([x, z], i) => { const on = ramp(t, 0.3 + i*0.22, 0.7 + i*0.22)*flicker(S, i); carrier(P, G, [x, 0, z - Math.min(gone, 5.2) + 2], 1.62 + 0.16*hash(i + 3), 6 + i, 0.2 + 0.8*on, i % 3 === 1 ? -1 : 1); });
    S.lamp([0, 0.95, 4.4 - Math.min(gone, 5.2)], 4.2, WARM, 1.35*all*flicker(S)); S.lamp([0, 3.0, -4], 16, WARM, 0.22*all);
    street(S, o, { rain: 1, wire: [STEEL, 0.9, {}], extra: cam => { Sets.people(cam, P, { life: [0.05, 0.02, S.L] }); Sets.glows(cam, G); } });
    S.post.vig = 0.6;
  }

  /* ---------- stakeholders.1: six cables, one breaker ---------- */
  const HOLD = [[-1, 440], [-1, 650], [-1, 860], [1, 440], [1, 650], [1, 860]];             // side, and the height of its cable in the frame: evenly spaced, so are the names
  function six(S, t) {
    const locked = HOLD.reduce((n, _, i) => n + ramp(t, 1.0 + i*0.7, 1.2 + i*0.7), 0)/6;
    S.camera([0, 5.6, 20.7], [0, 5.6, 0], 40, { shy: -0.07, drift: 0 });
    const o = { ...STILL, haze: [0.030, 0.036, 0.038], fog: 0.008 }, d = [], G = [], W2 = [];
    const s = 1.28, foot = [0, 0.9, -0.8], b = breaker(d, foot, s, 0.0, { seed: 1300 });
    box(d, [0, 0.45, -0.8], [3.2, 0.45, 1.6], 0, { seed: 1301 }); box(d, [0, 13, -6.5], [60, 16, 1], 0, { seed: 1302 });
    HOLD.forEach(([side, py], i) => {
      const y = pixel(S, 960, py, 20.7)[1], x = side*24;
      const at = 1.0 + i*0.7, on = ramp(t, at - 0.35, at + 0.05), end = [side*(1.75*s + 0.22), y, 0], from = [x, y, 0], hang = 0.12;
      box(d, [end[0], end[1], end[2]], [0.30, 0.26, 0.26], 2, { seed: 1310 + i });
      const draw = (colour, k, thick) => { const c = cable([from, end], colour, k, thick, hang, 22); W2.push(...c); };
      draw([0.050, 0.054, 0.058], 1, 0.13);                      // the cable itself
      if (on > 0) { const c = cable([from, end], mul(WARM, 0.95), 1, 0.03, hang, 22), n = Math.ceil(22*on)*12; W2.push(...c.slice(0, n)); }
      if (on >= 1) G.push(...end.slice(0, 2), end[2] + 0.35, ...WARM, 0.55 + 0.45*Math.exp(-(t - at)*3), 0.10, ...end.slice(0, 2), end[2] + 0.35, ...WARM, 0.10, 0.8);
      S.name('holder' + (i + 1), [pixel(S, side < 0 ? 250 : 1670, py, 20.7)[0], y, 0]);
    });
    S.lamp([0, 7.6, 5.4], 5.5, WARM, 0.55 + 1.35*locked); S.lamp([0, 1.0, 4.6], 3.0, WARM, 0.35 + 0.5*locked);
    if (locked > 0.99) G.push(b.jaw[0], b.jaw[1] + 1.05, b.jaw[2], ...WARM, 0.9, 0.16);
    place(S, o, cam => Sets.boxes(cam, d, o), { wire: [W2, {}], lights: cam => Sets.glows(cam, G), wet: 0.1, road: [4, 4, 0, 0] });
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
    S.camera([view.x, 3.3, view.d - 6], [view.x, 3.3, GZ], 44, { drift: 0.4, shy: (540 + 3.3*f/(view.d - 1) - foot)/540 });
    const o = { ...STILL, screen: mul(GLOW, 0.12), occ: 0.35, vary: 0.6 }, d = [], L = [], G = [];
    const s1 = part === 1 ? Math.pow(ease((t - 0.1)/0.75), 1.6) : 1, s2 = part === 1 ? Math.pow(ease((t - 0.9)/0.75), 1.6) : 1, lit = part === 1 ? 0 : part === 2 ? ramp(t, 1.7, 2.3) : 1, ghost = part === 1 ? 0 : part === 2 ? ramp(t, 0.5, 1.2) : 1, bare = part === 3 ? ramp(t, 0.6, 1.4) : 0;
    const half = view.d*0.404*S.cam.res[0]/S.cam.res[1], whole = x => back > 0.01 || Math.abs(x - view.x) + 3.4 < half;   // never a cut gate
    gate(d, GATES[0], s1, 1400); gate(d, GATES[1], s2, 1420); gate(d, GATES[3], 1, 1440); gate(d, GATES[4], null, 1460);
    const x = GATES[2], chalk = (a, b, k = 1) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])/0.42)); for (let i = 0; i < n; i++) { const p = lerp3(a, b, (i + 0.08)/n), q = lerp3(a, b, (i + 0.72)/n), j = 0.02*Math.sin(i*7.3 + a[0]*5); L.push(p[0] + j, p[1], GZ, q[0] - j, q[1], GZ, ...BONE, 0.62*ghost*k*(0.6 + 0.4*hash(i + a[0]*9)), 2.6); } };
    for (const s of [-1, 1]) { chalk([x + s*3.37, 0, 0], [x + s*3.37, 7.0, 0]); chalk([x + s*2.13, 0, 0], [x + s*2.13, 7.0, 0]); }          // the draft: chalk, and nothing behind it
    chalk([x - 3.5, 7.0, 0], [x + 3.5, 7.0, 0]); chalk([x - 3.5, 8.0, 0], [x + 3.5, 8.0, 0]); for (let i = -3; i <= 3; i++) chalk([x + i*0.62, 0.2, 0], [x + i*0.62, 6.8, 0], 0.55);
    S.lamp([GATES[3], 6.4, GZ + 2.6], 4.2, WARM, 1.9*lit); S.lamp([part === 3 ? lerp(view.x - 3, 0, back) : view.x + 4, 9, GZ + 9], lerp(8, 19, back), [0.72, 0.84, 0.94], lerp(2.6, 1.7, back));
    if (part === 3) S.lamp([GATES[4], 1.0, GZ + 1.0], 2.6, RED, 0.9*bare);
    if (lit > 0) { light(d, [GATES[3], 6.72, GZ + 1.12], [0.5, 0.10, 0.06], [1.0, 0.72, 0.42], lit); G.push(GATES[3], 6.7, GZ + 1.3, ...WARM, 0.14*lit, 1.5); }
    if (bare > 0) { light(d, [GATES[4], 0.05, GZ + 0.9], [2.1, 0.05, 0.07], RED, bare); G.push(GATES[4], 0.1, GZ + 1, ...RED, 0.10*bare, -2.2); }
    for (let k = -9; k < 10; k++) box(d, [k*15, 13 + 11*hash(k + 1480), -52 - 12*hash(k + 1500)], [6, 13 + 11*hash(k + 1480), 7], 1, { seed: k + 1520 });
    place(S, o, cam => Sets.boxes(cam, d, o), { wire: [crossing(4.6, GZ + 0.0, 90, 8.2, { colour: STEEL, k: 0.9, drop: 0.05 }), {}], lights: cam => { Sets.lines(cam, L); Sets.glows(cam, G); }, road: [4.1, 4.1, 0, 0] });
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
    S.camera([lerp(x*0.8 - 1.4, -1.6, back), lerp(1.5, 2.4, back), lerp(near, 24.5, back)], [lerp(x, -1.6, back), lerp(4.9, 2.4, back), 0], 46, { drift: 0.4, shx: -0.10*back, shy: -0.25*back });
    const o = { ...STILL, haze: [0.060, 0.070, 0.074], fog: 0.0050 }, d = [], G = [], done = shut.reduce((a, b) => a + b, 0)/5;
    for (let i = 0; i < 5; i++) {
      const px = LEVER(i), off = ramp(t, SLAM[i], SLAM[i] + 0.35), b = breaker(d, [px, 0.5, 0], 1.0, 1 - shut[i], { seed: 1600 + i*40, yaw: 0.0 });
      box(d, [px, 0.25, 0.2], [2.2, 0.25, 1.4], 0, { seed: 1600 + i*40 + 39 });
      if (off > 0) G.push(b.jaw[0], b.jaw[1] + 0.95, b.jaw[2], ...WARM, off, 0.13, b.jaw[0], b.jaw[1] + 0.9, b.jaw[2], ...WARM, 0.12*off, 1.1);
      // its district behind it: steel-lit until the lever falls; then one row of people's windows
      const tone = 0.42*(1 - off);
      for (let k = 0; k < 3; k++) for (let r = 0; r < 11; r++) for (let c = 0; c < 4; c++) { const h = hash(i*200 + k*50 + r*4 + c), amber = r === 4; if (!amber && (h < 0.45 || tone < 0.01)) continue; if (amber && off <= 0) continue;
        light(d, [px*2.05 + (k - 1)*3.9 + (c - 1.5)*0.86, 5.2 + r*1.9 + 0.3*k, -21.38 - k*0.4], [0.27, 0.52, 0.02], amber ? [1.0, 0.64, 0.30] : [0.62, 0.72, 0.78], amber ? 0.80*off : tone*(0.35 + 0.65*h)); }
      for (let k = 0; k < 3; k++) box(d, [px*2.05 + (k - 1)*3.9, 14 + 1.5*hash(i*3 + k), -23.4 - k*0.4], [1.85, 14 + 1.5*hash(i*3 + k), 2], 0, { seed: 1800 + i*3 + k });
      S.name('lever' + (i + 1), [px, 7.6, 0]);
      S.name('base' + (i + 1), [px, 0.1, 1.4]);   // under its breaker, so the lever stays in view
    }
    const last = Math.max(0, SLAM.findLastIndex(a => t >= a - 0.6));
    S.lamp([lerp(LEVER(last) - 1.8, -6, back), lerp(8.8, 9.6, back), lerp(5.4, 9, back)], lerp(5, 11, back), [1.0, 0.72, 0.44], lerp(3.0, 3.6, back)); S.lamp([8.5, 9.6, 9], 11, [1.0, 0.72, 0.44], 2.6*done*back);
    place(S, o, cam => Sets.boxes(cam, d, o), { wire: [crossing(7.35, -0.4, 90, 5.6, { colour: lerp3(STEEL, WARM, 0.5*done), k: 0.9, drop: 0.10 }), {}], lights: cam => Sets.glows(cam, G), wet: 0.08, road: [2.8, 2.8, 0, 0] });
    S.post.vig = 0.35; S.post.soft = 0.55;
  }

  /* ---------- impact.2: it was only stopped. Now it starts again ---------- */
  const WAY = (() => { const make = (seed, side) => { const p = [[WIRE_X, WIRE_Y, -26]], wide = 0.55 + 0.75*hash(seed + 90), high = 0.35 + 1.5*hash(seed + 91), deep = 0.5 + 1.1*hash(seed + 92); let [x, y, z] = p[0]; for (let i = 0; i < 26; i++) { const h = hash(seed + i); x += side*(i < 7 ? 2.6 : i < 15 ? 0.7*(h - 0.4) : -2.2)*(0.6 + h)*wide; y += high*( i < 9 ? 3.0*h : 1.8*(h - 0.62)); z -= i < 5 ? 0.4 : 4.6*(0.5 + h)*deep; p.push([Math.max(-24, Math.min(25, x)), Math.max(3, y), z]); } return p; }; return [make(3, 1), make(41, -1), make(77, 1), make(113, -1), make(151, 1)]; })();
  function awake(S, t) {
    const woke = t - window.WORLD_WAKE, on = ramp(woke, 0, 0.10), settle = 1 - Math.exp(-Math.max(0, woke)*1.6);
    S.camera([-3.4, 2.9, 14 - 2.2*settle], [-2.6, 9.5, -40], 50, { shx: 0.38, drift: 0.5 });
    const level = lerp(0, reel(S.T), on), surge = on*(1 + 0.9*Math.exp(-Math.max(0, woke)*2.4)), d = [], G = [];
    const o = { haze: lerp3(DEAD.haze, mul([0.32, 0.55, 0.44], surge), on), fog: 0.0017, thin: 0.0036, spread: 24, floor: 0.08, sun: [0.02, 0.03, -1], amb: [0.14, 0.18, 0.17], screen: lerp3(DEAD.screen, mul(GLOW, 1.3*level*surge), on), street: mul(GLOW, 1.0*level*surge), occ: lerp(0.30, 0.8, on), vary: 0.55, play: 1, time: t, glass: 0.4 };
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
    const level = reel(S.T), o = { haze: [0.20, 0.31, 0.26], fog: 0.0017, thin: 0.0036, spread: 22, floor: 0.09, sun: [0.02, 0.03, -1], amb: [0.13, 0.16, 0.155], screen: mul(GLOW, 0.85*level), street: mul(GLOW, 0.4*level), occ: 0.7, vary: 0.6, play: 1, glass: 0.4, time: t, warm: 0.46, warmZ: Z - 12, warmC: mul(WARM, 0.95) };
    const P = [], G = [], moving = [0.8, 2.2, 3.6].some(a => t > a && t < a + 0.9), pz = lerp(17, -34, clamp(step/3));
    for (let i = 0; i < 10; i++) carrier(P, G, [-9.5 + i*2.7 + 0.9*(hash(i + 60) - 0.5), 0, pz + 2.2*hash(i + 80)], 1.72 + 0.16*hash(i + 90), moving ? (Math.floor(S.L*4 + i) % 2)*2 : 6 + i, flicker(S, i));
    S.lamp([2, 1.6, pz - 0.5], 8, WARM, 1.1); S.lamp([-22, 14, Math.min(20, Z + 26)], 16, WARM, 0.35*clamp(step)); S.lamp([24, 14, Math.min(20, Z + 26)], 16, WARM, 0.45*clamp(step));
    street(S, o, { rain: 1, wire: null, extra: cam => {
      Sets.wire(cam, cable([[WIRE_X, WIRE_Y, 52], [WIRE_X, WIRE_Y, Math.min(48, Z)]], mul(WARM, 0.9), 1, 0.035, 0.05), o); Sets.wire(cam, cable([[WIRE_X, WIRE_Y, Math.min(48, Z)], [WIRE_X, WIRE_Y, -1080]], mul(GLOW, 0.8), 1, 0.035, 0, 24), o, { at: (t*90) % 900 - Z, k: 2, tail: 0.03 });
      Sets.people(cam, P); Sets.glows(cam, G);
    } });
    S.name('m1', [12, 1, -6]); S.name('m2', [12, 1, -46]); S.name('m3', [12, 1, -110]);
    S.post.vig = 0.55;
  }

  /* ---------- estimate: a hundred windows, counted from the ground up: 11, 22, 39 ---------- */
  const COUNTS = [11, 22, 39], TURNS = [[1.0, 2.2], [3.4, 4.3], [5.4, 6.8]], CW = 3.2, CH = 3.4;
  const hundred = () => once('hundred', d => {
    box(d, [0, 5 + 5*CH, -10], [5*CW, 5*CH, 10], 1, { seed: 2000, cell: [CW, CH] }); box(d, [0, 2.4, -10], [5*CW - 1.5, 2.4, 8.5], 0, { seed: 2001 });
    for (let k = 0; k < 4; k++) box(d, [-5*CW + 1 + k*(10*CW - 2)/3, 2.5, -1.3], [0.8, 2.5, 1.2], 0, { seed: 2002 + k });
    for (const s of [-1, 1]) box(d, [s*(5*CW + 1.4), 5 + 5*CH + 1, -7], [1.4, 5 + 5*CH + 1, 6], 0, { seed: 2010 + s }); box(d, [0, 5 + 10*CH + 0.6, -10], [5*CW + 0.4, 0.6, 10.4], 0, { seed: 2012 });
    for (const k of [-3, -2, -1, 1, 2, 3]) box(d, [k*47, 26 + 12*hash(k + 2020), -48 - 9*hash(k + 2030)], [16, 26 + 12*hash(k + 2020), 9], 1, { seed: 2040 + k, cell: [3.2, 3.4] });
  });
  function hundredWindows(S, t, all) {
    let n = 0; COUNTS.forEach((c, i) => { const from = i ? COUNTS[i - 1] : 0, [a, b] = TURNS[i]; n = all || t >= b ? c : t > a ? from + Math.floor((c - from)*(t - a)/(b - a)) : n; });
    if (all && n !== 39) console.error(`estimate: ${n} windows lit, wanted 39 of 100`);   // the picture must say what the words say
    S.camera([-0.8, 14, 88], [0, 21, 0], 40, { shx: 0.175, drift: 0.4 });
    const o = { ...STILL, haze: [0.050, 0.060, 0.064], fog: 0.0024, amb: [0.17, 0.20, 0.205], keyC: [0.17, 0.20, 0.21], key: [-0.6, 0.5, 0.6], screen: mul(GLOW, 0.14), occ: 0.35, vary: 0.6, her: [2000, 0, 0, 0], count: n, warmC: mul(WARM, 1.1), play: 0, time: 0 }, rows = n/10;
    S.lamp([0, 6 + rows*CH*0.5, 5], 9, WARM, 0.42*Math.min(1, rows));
    place(S, o, cam => Sets.boxes(cam, hundred(), o), { wire: [crossing(24.0, 5, 130, 26, { colour: mul(WARM, 0.8), k: 0.9, thick: 0.05 }), {}], road: [6, 6, 0, 0], wet: 0.08 });
    [['g20', 1.05], ['g40', 2.35], ['g70', 3.75]].forEach(([name, r]) => S.name(name, [5*CW + 8, 5 + r*CH - 1.2, 0]));   // level with the last lit row of each
    S.post.vig = 0.5;
  }

  /* ---------- end.1: the first shot again. Nothing has changed, except one window ---------- */
  function ending(S, t) {
    S.camera([FIRST.eye[0], FIRST.eye[1], FIRST.eye[2] - 3.5], FIRST.look, 58, { shx: 0.0, shy: -0.26, drift: 0 });
    const up = ramp(t, 0.1, 1.6), level = reel(S.T), dimmed = 1 - 0.45*ramp(t, 3.6, 5.2), on = ramp(t, 5.6, 6.6), m = LAST;
    const o = { haze: mul([0.32, 0.55, 0.44], up*dimmed), fog: 0.0017, thin: 0.0036, spread: 26, floor: 0.07, sun: [0.02, 0.03, -1], amb: mul([0.15, 0.20, 0.185], up*dimmed), screen: mul(GLOW, 1.25*level*up*dimmed), street: mul(GLOW, level*up*dimmed), vary: 0.62, play: 1, time: t, glass: 0.4, her: [m.id, m.i, m.j, 1], herC: mul(WARM, 0.05 + 1.35*on) };
    const lamp = [m.x - m.w + (m.i + 0.5)*2.05, 7 + (m.j + 0.52)*3, m.z + m.d + 0.3], sill = [lamp[0], lamp[1] - 1.0, lamp[2]];
    const hers = cable([sill, [sill[0] - 9, sill[1] - 2.0, sill[2] + 1], [WIRE_X, WIRE_Y, sill[2] + 1]], mul(GLOW, 0.8), 0.9*dimmed, 0.026, 0.4);
    street(S, o, { rain: up*dimmed, wire: [mul(GLOW, 0.85*dimmed), up, { at: (t*46) % 420 - 60, k: 3*dimmed, tail: 0.04 }], extra: cam => { Sets.wire(cam, hers, o); Sets.glows(cam, [...lamp, ...WARM, 0.34*on, 1.7]); } });
    S.lamp(lamp, 2.5, WARM, 0.8*on);
    S.name('lamp', lamp);
    S.post.vig = 0.6;
  }
  const LAST = { ...TOWERS.find(m => m.row === 0 && m.x > 0 && m.z < -10), i: 0, j: 8 };

  const STEPS = {};
  const def = (id, wipe, draw) => { STEPS[id] = { wipe, draw: (t, S) => draw(S, t) }; };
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
