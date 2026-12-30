// The film. Each step is a pure function of seconds since it began (t), starting from the end of the one before.
// S.camera() first, then draw from far to near. S.T is the world clock the code runs on (it stops on the freeze).
'use strict';
window.WorldSteps = function (W, Thing, Sets) {
  const { M } = W;
  const INK = [0.09, 0.56, 0.29], PALE = [0.70, 0.93, 0.80], BONE = [0.93, 0.90, 0.83], RED = [0.85, 0.04, 0.05];
  const KEY = M.norm([-0.70, 0.55, 0.46]), FILL = M.norm([0.86, 0.10, -0.36]);
  const clamp = x => Math.max(0, Math.min(1, x));
  const ramp = (t, a, b) => { const x = clamp((t - a)/(b - a)); return x*x*(3 - 2*x); };
  const ease = x => { x = clamp(x); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2; };
  const out = x => 1 - Math.pow(1 - clamp(x), 3);
  const lerp = (a, b, k) => a + (b - a)*k;
  const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const hash = n => { const x = Math.sin(n*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };

  /** the head at a pose. It is alive: it breathes and tilts, and its eyes find the audience a moment late
      (`still` holds it motionless). Returns its model matrix so other things can find the mouth or the eyes */
  function thing(S, o) {
    Thing.sculpt({ mask: o.mask || 0, eyes: o.eyes || 0, mouth: o.mouth || 0, talk: o.talk || 0, scream: o.scream || 0 }, o.slot || 0);
    S.bind();
    const live = o.still ? 0 : 1, breath = Math.sin(S.T*1.15 + o.x), ry = (o.ry || 0) + 0.02*live*Math.sin(S.T*0.31);
    const model = M.model(o.x, o.y + 0.011*o.s*live*breath, o.z, { rx: (o.rx || 0) + 0.006*live*breath, ry, rz: (o.rz || 0) + 0.022*live*Math.sin(S.T*0.23 + 1), s: o.s*(1 + 0.003*live*breath) });
    let gaze = o.gaze;
    if (!gaze) {                                             // looking past us; then it has found the camera
      const at = M.point(model, [0, 0.14, 0.6]), d = M.norm([S.cam.eye[0] - at[0], S.cam.eye[1] - at[1], S.cam.eye[2] - at[2]]), c = Math.cos(ry), n = Math.sin(ry);
      gaze = lerp3([0.55, -0.18, 0.82], [d[0]*c - d[2]*n, d[1], d[0]*n + d[2]*c], ramp(S.t, o.find ?? 0.9, (o.find ?? 0.9) + 0.14));
    }
    Thing.head({ model, vp: S.cam.vp, cam: S.cam.eye, key: o.key || KEY, fill: FILL, rim: o.rim, time: S.T, bright: o.bright ?? 1, ink: o.ink || INK,
      gaze, eyeGlow: o.eyeGlow, eyes: o.eyes, talk: o.talk, mask: o.mask, mouth: o.mouth, reveal: o.reveal, beamMode: o.beamMode, beamX: o.beamX, clay: o.clay, fade: o.fade, solid: o.solid, scream: o.scream, seam: o.seam, seamMode: o.seamMode, cut: o.cut, port: o.port, dead: o.dead });
    return model;
  }
  function floor(S, o = {}) {
    const w = o.w ?? 140, near = o.near ?? 30, len = o.len ?? 200;
    Sets.surface(S.cam, { origin: [-w/2, o.y ?? -6, near], u: [w, 0, 0], v: [0, 0, -len], ink: o.ink || INK, time: S.T, cell: o.cell ?? 0.55, base: o.base ?? 0.07,
      trail: o.trail ?? 0.5, fog: o.fog ?? 0.028, upright: o.upright, bright: 0.66*(o.bright ?? 0.6), flow: o.flow ?? 0.45, grid: 0.6*(o.grid ?? 0.09), holes: o.holes, press: o.press,
      tear: o.tear, lift: o.lift, front: o.front, calm: o.calm, red: o.red, seed: o.seed, tearZ: o.tearZ, shade: o.shade });
  }
  /** the cathedral of falling code around the middle distance, plus a few big soft columns up close */
  function cathedral(S, o = {}) {
    const k = o.amount ?? 1;
    Sets.rain(S.cam, { time: S.T, cols: 640*k, rows: 24, box: o.box || [-34, 34, -80, 6], lanes: 34, top: o.top ?? 18, bottom: o.bottom ?? -8, size: o.size ?? 0.42,
      speed: o.speed ?? 2.8, ink: o.ink || INK, head: o.head || PALE, bright: 0.8*(o.bright ?? 0.6), focus: o.focus ?? 17, aperture: o.aperture ?? 8, fog: o.fog ?? 0.022,
      bend: o.bend, bendAmt: o.bendAmt, clear: o.clear, clearR: o.clearR, aisle: o.aisle, rupee: o.rupee });
    if (o.near !== 0) Sets.rain(S.cam, { time: S.T, cols: 9*(o.near ?? 1), rows: 12, box: [-9, 9, (S.cam.eye[2] - 9), (S.cam.eye[2] - 5)], top: 9, bottom: -4, size: 0.34,
      speed: 2.6, ink: o.ink || INK, head: o.head || PALE, bright: 0.3*(o.bright ?? 0.6)/0.6, focus: o.focus ?? 17, aperture: 16, seed: 9, aisle: 2.2, rupee: o.rupee });
  }

  /* ---------- title: the rain finds a face ---------- */
  const TITLE = { x: 4.7, y: 2.55, z: -4, s: 5.05, rx: 0.05, ry: -0.22 };
  const titleEye = t => [0, 2.0, 16.2 - 1.4*ramp(t, 2.5, 6.5) + 0.12*Math.sin(t*0.5)];
  function titleWorld(S, t) {
    const open = ramp(t, 0.45, 0.62), dawn = ramp(t, 1.5, 4.2);
    floor(S, { y: -6.5, bright: 0.16 + 0.42*ramp(t, 1.4, 3.0) });
    let model = null;
    if (open > 0) model = thing(S, { ...TITLE, eyes: 0.95*open, eyeGlow: open, bright: dawn, rim: dawn, find: 1.0 });
    const flood = ramp(t, 1.3, 2.9);
    cathedral(S, { amount: 0.03 + 1.25*flood, near: 0.2 + 0.8*flood, bright: 1.05, bend: [TITLE.x, 1.6, -3, 7.0], bendAmt: 0.6*ramp(t, 2.5, 3.5),
      clear: [TITLE.x, TITLE.y - 1.6, -1], clearR: [5.3*ramp(t, 1.4, 3.2), 6.6, 4] });
    return model;
  }

  /* ---------- the hack: the cell, its hand, the layers, the network ---------- */
  const HALF = [4, 9, 20, 44], FRONT = [-4, -18, -46, -100], OPENS = [3.8, 4.9, 5.7, 6.35];
  const net = (() => {
    const nodes = [], edges = [];
    for (let i = 0; i < 1500; i++) {
      const z = -110 - hash(i + 4000)*520, spread = 36 + (-110 - z)*-0.0 + hash(i + 4100)*150;
      const a = hash(i)*6.283, r = 7 + Math.pow(hash(i + 2000), 0.7)*spread;          // a wide bore down the middle to fly through
      nodes.push([Math.cos(a)*r*1.35, Math.sin(a)*r*0.8, z]);
    }
    nodes.forEach((p, i) => {
      const best = [];
      for (let j = 0; j < nodes.length; j++) {
        if (j === i) continue;
        const q = nodes[j], d = (p[0] - q[0])**2 + (p[1] - q[1])**2 + (p[2] - q[2])**2;
        if (best.length < 3) best.push([d, j]);
        else { let k = 0; if (best[1][0] > best[k][0]) k = 1; if (best[2][0] > best[k][0]) k = 2; if (d < best[k][0]) best[k] = [d, j]; }
      }
      for (const [, j] of best) if (j > i || i % 3 === 0) edges.push([i, j]);
    });
    return { nodes, edges };
  })();
  /** the network of lights; `rush` stretches what passes into streaks while we fly */
  function network(S, lit, rush = 0) {
    const L = [], G = [], eye = S.cam.eye;
    for (const [i, j] of net.edges) {
      const a = net.nodes[i], b = net.nodes[j], far = Math.hypot(a[0] - eye[0], a[1] - eye[1], a[2] - eye[2]);
      L.push(...a, ...b, ...INK, 0.62*lit*Math.exp(-far*0.0048), 1.5);
      if (i % 7 === 0) { const k = (S.T*(0.35 + hash(i)*0.4) + hash(i + 7)) % 1; G.push(...lerp3(a, b, k), ...PALE, lit, 0.30); }
    }
    net.nodes.forEach((p, i) => {
      const big = i % 17 === 0, size = big ? 1.1 + hash(i + 11)*0.8 : 0.22 + 0.45*hash(i + 11)**3;
      G.push(...p, ...(big ? PALE : INK), lit*(0.6 + 0.4*hash(i + 9)), size);
      if (rush > 0 && i % 2 === 0) L.push(...p, p[0], p[1], p[2] - rush*(8 + 14*hash(i)), ...INK, 0.45*lit*Math.min(1, rush), 1.6);
    });
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
  }
  function cellWalls(S, t, k) {
    const H = HALF[k], F = FRONT[k], back = k === 0 ? H : FRONT[k - 1], deep = back - F;
    const bright = k === 0 ? ramp(t, 0.1, 1.0) : ramp(t, OPENS[k - 1] - 0.1, OPENS[k - 1] + 0.4);
    if (bright <= 0) return;
    const flow = t > 2.6 && t < 3.4 ? 0.2 : 1 + 2.0*ramp(t, 3.4, 4.2);
    const common = { ink: INK, time: S.T, cell: 0.21*(1 + k*1.5), base: 0.30, trail: 0.95, fog: 0.010/(1 + k*1.5), bright, flow, grid: 0.10, edge: 0.45 };
    const touch = (start, uv) => (k === 0 && t > start && t < start + 1.6 ? { edgeColour: RED, edge: 0.45, ripple: [uv[0], uv[1], t - start, 1 - ramp(t, start + 1.0, start + 1.6)],
      flash: [uv[0], uv[1], 2.4*Math.exp(-(t - start)*1.3), 2.1] } : {});
    Sets.surface(S.cam, { ...common, origin: [-H, H, back], u: [0, 0, -deep], v: [0, -2*H, 0], seed: 1 + k, bright: bright*0.8, ...touch(2.05, [(back + 1.6)/deep, (H + 0.5)/(2*H)]) });   // left
    Sets.surface(S.cam, { ...common, origin: [H, H, F], u: [0, 0, deep], v: [0, -2*H, 0], seed: 2 + k, bright: bright*0.8 });                          // right
    Sets.surface(S.cam, { ...common, origin: [-H, -H, F], u: [2*H, 0, 0], v: [0, 0, deep], seed: 3 + k, bright: bright*0.55 });                        // floor
    Sets.surface(S.cam, { ...common, origin: [-H, H, back], u: [2*H, 0, 0], v: [0, 0, -deep], seed: 4 + k, bright: bright*0.40 });                     // ceiling
    // the front wall: unbroken until it is dismantled outward from the place it first tried
    const centre = k === 0 ? [(0.9 + H)/(2*H), (H - 0.45)/(2*H)] : [0.5, 0.5], gone = Math.pow(clamp((t - OPENS[k] + 0.1)/0.85), 1.5)*H*1.9, tile = 0.42*(1 + k*1.4);
    Sets.surface(S.cam, { ...common, origin: [-H, H, F - 0.02], u: [2*H, 0, 0], v: [0, -2*H, 0], seed: 7 + k, brk: gone > 0 ? [centre[0], centre[1], gone, tile] : null,
      ...touch(1.05, [(0.9 + H)/(2*H), (H - 0.45)/(2*H)]) });
    const age = t - OPENS[k] + 0.1;
    if (age > 0 && age < 1.5) {                                   // its pieces come away, toward us
      const G = [];
      for (let i = 0; i < 70; i++) {
        const a = hash(i*7 + k)*6.283, r = gone*(0.55 + 0.6*hash(i + 2)), x = (centre[0] - 0.5)*2*H + Math.cos(a)*r, y = (0.5 - centre[1])*2*H + Math.sin(a)*r;
        if (Math.abs(x) > H || Math.abs(y) > H) continue;
        const z = F + age*(1.0 + 3.5*hash(i + 5))*(1 + k*0.6), size = tile*(0.45 + 0.7*hash(i + 9)), spin = age*(hash(i + 11) - 0.5)*5;
        G.push(x, y, z, Math.cos(spin)*size, Math.sin(spin)*size, 0, -Math.sin(spin)*size, Math.cos(spin)*size, 0, 1.0, 0.07, 0.04, 1 - age/1.5, Sets.idOf('०१२३४५६७८९'[i % 10]));
      }
      Sets.glyphs(S.cam, G);
    }
  }
  /** its hand, seen from behind: long claws spread flat against the wall it tries; face turns the palm to that wall */
  function hand(S, t, from, tip, reach, side, face) {
    if (reach <= 0.02) return;
    const p = lerp3(from, tip, reach);
    skinSolid(S, keptHand({ side: -side, curl: 0.34, fan: 1.5 }), { model: M.model(p[0], p[1], p[2], { ry: face, rx: 0.5*(1 - reach), rz: 0.16*side, s: 0.8 }), rim: 1.5, fall: [tip[0], tip[1] + 1.2, tip[2] + 1.2, 4.6] });
  }
  function hackHands(S, t) {
    const reach = t0 => (t < t0 + 0.25 ? ease((t - (t0 - 0.8))/0.82) : 1 - ease((t - (t0 + 0.3))/0.55));
    if (t < 2.0) hand(S, t, [2.2, -3.6, 0.6], [1.0, -0.6, -3.2], reach(1.0), 1, Math.PI);
    if (t >= 1.35 && t < 3.3) hand(S, t, [-1.9, -4.0, 0.9], [-3.3, -0.9, -2.0], reach(2.05), -1, -Math.PI/2 - 0.35);
  }
  function hack(S, t) {
    // stay far enough back that every larger cube is seen framing the one inside it
    const z = t < 3.8 ? 3.2 - 0.4*ramp(t, 0, 3) : t < 4.9 ? lerp(2.8, -3, ease((t - 3.9)/1.0)) : t < 5.7 ? lerp(-3, -12, ease((t - 4.9)/0.8))
      : t < 6.35 ? lerp(-12, -30, ease((t - 5.7)/0.65)) : t < 7.0 ? lerp(-30, -130, Math.pow(clamp((t - 6.35)/0.65), 1.6)) : lerp(-130, -262, out((t - 7.0)/2.0));
    const look = [0.55*ramp(t, 0.5, 1.0)*(1 - ramp(t, 1.4, 1.9)) - 1.1*ramp(t, 1.6, 2.1)*(1 - ramp(t, 2.5, 3.0)), -0.1, z - 7];
    S.camera([0, 0, z], look, 68 + 14*ramp(t, 6.0, 7.2) - 8*ramp(t, 7.4, 9), { roll: 0.02*Math.sin(t*0.7) + 0.12*ramp(t, 6.4, 9) });
    if (t > 6.2) network(S, ramp(t, 6.3, 7.2), ramp(t, 6.4, 6.9)*(1 - ramp(t, 7.4, 8.8)));
    for (let k = 3; k >= 0; k--) if (t < 7.3 && z > FRONT[k] - 2) cellWalls(S, t, k);
    if (t < 3.4) hackHands(S, t);
    S.name('wall1', [0.9, 0.45, -4]);
    S.name('wall2', [-4, -0.5, -1.6]);
  }

  /* ---------- the chasm ---------- */
  function chasm(S, t, o = {}) {
    const width = 7.5*ramp(t, 0.25, 2.4), shift = o.shift ?? 0, lit = o.lit ?? 1;
    const [z0, z1] = o.range || [-240, 40];                    // the far and near ends of the tear
    floor(S, { y: 0, near: 40, len: 280, w: 160, tear: Math.max(width, 0.001), lift: 0.7*ramp(t, 0.25, 2.0)*(1 - 0.8*(o.narrow || 0)), bright: 0.62*lit*(o.ground ?? 1), fog: o.fog ?? 0.012, base: 0.08, tearZ: o.range });
    // the walls of the tear: ledges that rush upward as we fall
    for (const side of [-1, 1]) {
      const x = side*(width + 1.0);
      Sets.surface(S.cam, { origin: [x, -0.1, side > 0 ? z1 : z0], u: [0, 0, side > 0 ? z0 - z1 : z1 - z0], v: [-side*2.5, -110, 0], ink: INK, time: S.T, cell: 0.6, base: 0.16,
        trail: 0.9, fog: (o.fog ?? 0.012) + 0.002, bright: ramp(t, 0.3, 1.2)*lit, grid: 0.55, shift, seed: 11 + side });
    }
    const count = ramp(t, 1.2, 2.6);
    Sets.rain(S.cam, { time: o.rainTime ?? S.T, cols: 420*count, rows: 9, box: [-width - 0.3, width + 0.3, -70, 10], top: 10, bottom: -90, size: 0.95, speed: 7,
      ink: [0.45, 0.95, 0.55], head: [0.95, 1.0, 0.92], bright: 0.95, rupee: 1, focus: 16, aperture: 6, fog: 0.016 });
    Sets.rain(S.cam, { time: o.rainTime ?? S.T, cols: 800*count, rows: 16, box: [-width - 0.3, width + 0.3, -120, 10], top: 6, bottom: -90, size: 0.34, speed: 7,
      ink: INK, head: PALE, bright: 0.7, rupee: 1, focus: 16, aperture: 6, fog: 0.016, seed: 5 });
  }

  /* ---------- ruko: it comes for us, and stops ---------- */
  const RUKO = { s: 3.15, y: 1.55, z: -1.7 };
  function arrive(S, t, cam, past = 0) {
    const rise = out((t - 0.2)/1.4), come = ease((t - 1.2)/2.0), stop = Math.min(t, 3.2);
    const y = lerp(lerp(-16, -0.2, rise), RUKO.y, come), z = lerp(lerp(-32, -18, rise), RUKO.z, Math.pow(come, 1.35));
    const mouth = 0.14*ramp(stop, 2.0, 3.1), eyes = ramp(stop, 0.9, 1.6), scream = 0;
    if (cam) S.camera(cam.eye, cam.look, 40, { roll: cam.roll || 0, shx: cam.shx || 0 });
    else S.camera([0, 0, 10], [0, 0, 0], 40, { roll: -0.012*come });
    floor(S, { y: -7.5, bright: 0.45, fog: 0.02 });
    cathedral(S, { bright: 0.5, amount: 0.8, near: 0, box: [-34, 34, -80, -14], focus: 10, aperture: 7 });
    const d = M.norm([S.cam.eye[0], S.cam.eye[1] - (y + 0.14*RUKO.s), S.cam.eye[2] - z - 0.6*RUKO.s]);   // the pupils follow whoever is looking
    const model = thing(S, { x: 0, y, z, s: RUKO.s, rx: -0.07 + 0.12*(1 - come), eyes, mouth, scream, gaze: d, ry: 0.04*(1 - come), fade: 0.3 });
    // code sheds from it as it moves
    const shed = ramp(stop, 0.3, 1.0);
    if (shed > 0) Thing.pour({ model, vp: S.cam.vp, time: S.T, amount: shed*0.9, scale: RUKO.s*0.55, res: S.cam.res, ink: INK, count: 2600 });
    Sets.rain(S.cam, { time: S.T, cols: 110*ramp(t, 0.2, 1.0), rows: 12, box: [-10, 10, 0.5, 6], top: 8, bottom: -7, size: 0.18, speed: 5, ink: INK, head: PALE,
      bright: 0.45, focus: 6.5, aperture: 12, seed: 21, aisle: 2.4 });
    for (const side of [-1, 1]) {                            // two clawed hands haul it up and reach for the glass
      const hold = out((t - 0.15)/0.9), reach = ease((t - 1.45)/1.65);
      const far = [side*7, lerp(-18, -6.0, hold), -12], near = [side > 0 ? 3.72 : -3.42, side > 0 ? -0.80 : -1.08, 3.3];
      let p = lerp3(far, near, reach), turn = { rx: 0.44, ry: -0.34*side, rz: -0.24*side, s: 0.86 };
      if (past > 0 && cam) {
        if (side > 0) {                                      // toward a spot just off the lens, fingers first
          const f = M.norm([cam.look[0] - cam.eye[0], cam.look[1] - cam.eye[1], cam.look[2] - cam.eye[2]]), r = M.norm(M.cross(f, [0, 1, 0]));
          p = lerp3(p, [cam.eye[0] + f[0]*6.8 + r[0]*0.9, cam.eye[1] - 2.2, cam.eye[2] + f[2]*6.8 + r[2]*0.9], past);
          turn = { rx: 0.44 + 0.62*past, ry: -0.34 + 0.86*past, rz: -0.24 + 0.30*past, s: 0.86 + 0.12*past };
        } else p = lerp3(p, [-6.5, -4.8, -0.5], past);
      }
      skinSolid(S, keptHand({ side, curl: 0.62 - 0.3*past, fan: 1 + 0.5*past }), { model: M.model(p[0], p[1], p[2], turn) });
    }
    S.name('mouth', M.point(model, [0, -1.15, 0.86]));
    return model;
  }

  /* ---------- a whole clawed hand in its own space: fingers up +y, palm toward +z, thumb toward -x*side ---------- */
  function clawHand(data, { side = 1, curl = 0.6, fan = 1, curls } = {}) {
    const P = (x, y, z) => [x*side, y, z], wrist = P(0, -2.0, -0.05);
    Thing.finger(data, [P(0.55, -6.6, -2.0), P(0.28, -4.2, -0.8), wrist, P(0, -1.45, 0)], 0.56, 1, 0.16);      // the arm
    const base = [-0.70, -0.24, 0.23, 0.68], len = [2.45, 2.95, 2.80, 2.20];
    const bones = base.map(x => [wrist, P(x*0.62, -1.15, 0.0), P(x, -0.20, 0.02)]), thumb = [wrist, P(-0.78, -1.55, 0.02), P(-1.10, -0.95, 0.12)];
    for (const b of bones) Thing.finger(data, b, 0.27, 1, 0.20);                  // metacarpals and the flesh between them
    Thing.finger(data, thumb, 0.34, 1, 0.16);
    for (let f = 0; f < 3; f++) Thing.web(data, bones[f], bones[f + 1], 0.05);
    Thing.web(data, thumb, bones[0], 0.08);
    base.forEach((x, f) => {                                                       // fingers: long, thin, drawn out to points
      const L = len[f], cf = curls ? curls[f] : curl;
      if (cf > 1) return Thing.finger(data, [P(x, -0.40, 0.02), P(x*1.05, 0.15, 0.35), P(x*1.05, 0.05, 0.85), P(x, -0.55, 0.75)], 0.225, 2, 0.6);   // closed into the fist
      Thing.finger(data, [P(x, -0.40, 0.02), P(x*(1 + 0.22*fan), -0.20 + 0.40*L, 0.10 + 0.14*cf), P(x*(1 + 0.50*fan), -0.20 + 0.73*L, 0.24 + 0.62*cf),
        P(x*(1 + 0.66*fan), -0.20 + 0.99*L - 0.38*cf, 0.40 + 1.50*cf)], 0.225, 2, 0.85);
    });
    Thing.finger(data, [P(-1.00, -1.05, 0.10), P(-1.62, -0.35, 0.28 + 0.2*curl), P(-1.92, 0.42, 0.46 + 0.6*curl), P(-1.90, 1.15, 0.62 + 1.1*curl)], 0.28, 2, 0.85);
  }
  const still = new Map();
  /** geometry whose shape no longer changes is built once, kept, and only moved after that */
  function kept(key, make) { if (!still.has(key)) { const data = []; make(data); still.set(key, Thing.keep(data)); } return still.get(key); }
  const keptHand = o => kept([o.side, o.curl, o.fan, o.curls].join(), data => clawHand(data, o));

  const skinSolid = (S, data, o = {}) => Sets.solids(data, { vp: S.cam.vp, cam: S.cam.eye, key: o.key || KEY, fill: FILL, time: S.T, ink: o.ink || INK, rim: o.rim ?? 1.1, bright: o.bright ?? 1, model: o.model, port: o.port, fall: o.fall });
  const dim = (c, k) => [c[0]*k, c[1]*k, c[2]*k];
  const shake = (t, at, size = 0.25) => (t > at ? Math.sin((t - at)*38)*Math.exp(-(t - at)*7)*size : 0);

  /* ---------- cases.2: seventeen eyes ---------- */
  // on screen: across the frame above the words, each at its own depth; the near ones are bigger
  const SEVENTEEN = Array.from({ length: 17 }, (_, i) => {
    const col = i % 6, row = Math.floor(i/6), depth = -9*hash(i + 30), k = (16.5 - depth)/16.5;
    const x = (col - 2.5 + (row % 2 ? 0.5 : 0) + 0.34*(hash(i + 3) - 0.5))*3.5, y = [8.3, 6.1, 3.9][row] + 0.7*(hash(i + 9) - 0.5);
    return { at: [x*k, 3.3 + (y - 3.3)*k, depth], size: 0.95 + 0.45*hash(i + 17) };
  });
  function hall(S, t) {
    S.camera([0, 4.3, 14.5 - 1.5*ramp(t, 2.5, 6)], [0, 4.0, -3], 46);
    floor(S, { y: 0, bright: 0.3, fog: 0.04, cell: 0.42, grid: 0.12 });
    // what they made instead, only as faint light they are shaping before they turn to us
    const art = ramp(t, 0.2, 1.8)*(1 - ramp(t, 2.3, 3.0)), L = [], words = [], G = [];
    const MARKS = '०१२३४५६७८९.:-=/|_';
    [[22, 0], [26, 0.55], [14, 0], [23, 0.55]].forEach(([n, indent], r) => {      // verses in no language: the real ones are real
      for (let k = 0; k < n && k < art*90 - r*22; k++) if (k % 7 !== 4 - (r % 3))
        words.push(-9.5 + indent + k*0.27, [7.6, 7.1, 6.2, 5.7][r], -3, 0.36, 0, 0, 0, 0.36, 0, ...PALE, 0.34*art, Sets.idOf(MARKS[Math.floor(hash(r*41 + k)*MARKS.length)]));
    });
    for (let r = 0; r < 5; r++) L.push(-2.6, 5.4 + r*0.25, -3, -2.6 + 5.2*art, 5.4 + r*0.25, -3, ...PALE, 0.2*art, 1.2);
    for (let k = 0; k < 11; k++) if (art*13 > k) words.push(-2.3 + k*0.46, 5.9 + 0.45*Math.sin(k*1.9), -2.9, 0.55, 0, 0, 0, 0.55, 0, ...PALE, 0.4*art, Sets.idOf('♪♫♩♬'[k % 4]));
    for (const [cx, cy] of [[5.4, 6.6], [7.0, 6.6]]) for (let k = 0; k < 40; k++) if (art*55 > k) {
      const a = k/40*6.2832 + S.T*0.25;
      words.push(cx + Math.cos(a)*1.1, cy + Math.sin(a)*1.1, -2.6, 0.26, 0, 0, 0, 0.26, 0, ...INK, 0.4*art, Sets.idOf('०१२३४५६७८९'[k % 10]));
    }
    // the agents at work: seventeen lights circling what they shape; then they go out, and seventeen eyes open
    const out_ = ramp(t, 2.4, 3.0);
    SEVENTEEN.forEach(({ at, size }, i) => {
      if (out_ < 1) G.push(at[0]*0.7 + Math.sin(S.T*2.4 + i)*0.9, at[1]*0.7 + 2.0 + Math.sin(S.T*3.1 + i*1.7)*0.5, at[2]*0.4 - 1, ...PALE, 0.6*(1 - out_)*ramp(t, 0, 0.4), 0.14);
    });
    Sets.lines(S.cam, L);
    Sets.glyphs(S.cam, words);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.16, amount: 0.35, near: 0, box: [-30, 30, -40, -20] });
    const open = ease((t - 3.3)/0.45), seen = ramp(t, 4.3, 4.42);          // all at once; then all of them find us
    if (open > 0) SEVENTEEN.forEach(({ at, size }, i) => {
      const off = [0.5*(hash(i + 50) - 0.5) + 0.35, 0.25*(hash(i + 60) - 0.5)];
      Sets.eye(S.cam, { centre: at, size: [size*1.25, size*0.62], open: open*(0.82 + 0.18*hash(i + 70)), gaze: [off[0]*(1 - seen), off[1]*(1 - seen) - 0.04*seen], ink: INK, time: S.T + i*7, split: 1, bright: 1.25 });
    });
    S.name('task', [0, 2.6, -1]);
    S.post.vig = 0.5;
  }

  /* ---------- cases.3: the eye in the sky ---------- */
  function sky(S, t) {
    S.camera([0, 1.7, 13], [0, 5.2, -20], 50);
    floor(S, { y: 0, bright: 0.42, fog: 0.035, cell: 0.45 });
    const open = 0.92*ease((t - 1.8)/1.2) - 0.54*ease((t - 4.8)/1.2), look = ease((t - 3.0)/0.45);
    Sets.eye(S.cam, { centre: [0, 9.6, -30], size: [30, 14.5], open, gaze: [lerp(0.55, 0.02, look) + 0.015*Math.sin(t*2.3), lerp(0.06, -0.16, look)], ink: INK, time: S.T,
      split: ramp(t, 1.0, 1.7), bright: 1.15 });
    // the alarm: a ring that starts to fill red around the line, and stops short
    const centre = [0, 1.15, 2], n = 44, filled = Math.round(n*0.66*ease((t - 3.6)/0.8)), L = [], G = [];
    const steady = 1 - 0.18*ramp(t, 4.45, 5.2), ALARM = [1.0, 0.05, 0.03];
    for (let i = 0; i < n; i++) {
      const a = 1.5708 - i/n*6.2832, b = 1.5708 - (i + 0.84)/n*6.2832, on = i < filled;
      const p = [centre[0] + Math.cos(a)*3.6, centre[1] + Math.sin(a)*0.66, centre[2]], q = [centre[0] + Math.cos(b)*3.6, centre[1] + Math.sin(b)*0.66, centre[2]];
      if (t > 3.3) L.push(...p, ...q, ...(on ? ALARM : BONE), on ? steady : 0.14, on ? 11 : 1.5);
      if (on) G.push(...p, ...ALARM, 0.22*steady, 0.17);
    }
    if (filled > 0) G.push(0, 0.2, 2.6, ...ALARM, 0.22*steady*filled/(n*0.66), 1.9);       // it lights the floor
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.28, amount: 0.45, near: 0, box: [-36, 36, -70, -36], top: 24 });
    S.name('review', centre);
    S.post.vig = 0.45;
  }

  /* ---------- cases.5: the email, then what nobody asked for ---------- */
  const EMAIL = [0, 0, -276];
  const far = [[-0.60, 0.66, 62], [0.56, 0.64, 74], [-0.90, 0.34, 58], [0.88, 0.32, 66], [-0.04, 0.80, 80]]       // screen places, above the words
    .map(([x, y, d]) => [x*d*1.068, y*d*0.601 - 0.0143*d, -262 - d]);
  function email(S, t) {
    const settle = ease(t/2.2);
    S.camera([0, 0, -262], [0, -0.1, -269], lerp(74, 62, settle), { roll: 0.14*(1 - settle) });
    network(S, lerp(1, 0.34, ramp(t, 0, 0.8)) + 0.2*ramp(t, 2.8, 3.6));
    const L = [], G = [];
    far.forEach((node, i) => {
      const grow = ease((t - 2.8 - i*0.12)/0.75), red = ramp(t, 3.5 + i*0.5 - 0.15, 3.5 + i*0.5 + 0.1);
      if (grow <= 0) return;
      const tip = lerp3(EMAIL, node, grow);
      L.push(...EMAIL, ...tip, ...lerp3(PALE, [1.0, 0.06, 0.04], red), 0.8 + 0.2*red, 2.6 + 2.8*red);
      G.push(...tip, ...lerp3(PALE, [1.0, 0.06, 0.04], red), 1, 0.7 + 1.7*red);
      if (red > 0) {
        const age = t - 3.5 - i*0.5;
        for (const lag of [0, 0.8]) {
          const k = ((age + lag) % 1.6)/1.6;
          for (let s = 0; s < 28; s++) { const a = s/28*6.2832, b = (s + 1)/28*6.2832, r = 1.2 + k*7; L.push(node[0] + Math.cos(a)*r, node[1] + Math.sin(a)*r, node[2], node[0] + Math.cos(b)*r, node[1] + Math.sin(b)*r, node[2], 1.0, 0.06, 0.04, red*(1 - k), 3.6); }
        }
      }
    });
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    S.name('email', EMAIL);
    S.name('far', far[0]);
    S.post.vig = 0.5;
  }

  /* ---------- cases.6: a face you know, and what is wearing it ---------- */
  const SKINTONE = [0.60, 0.48, 0.41];
  function friend(S, t) {
    S.camera([0, 2.2, 13.5], [0, 2.0, 0], 40);
    floor(S, { y: -2.2, bright: 0.26, fog: 0.05, cell: 0.4 });
    const dawn = ramp(t, 0.3, 1.5), talk = t > 2.0 && t < 3.3 ? Math.max(0, Math.sin((t - 2.0)*13))*0.6 + 0.1 : 0;
    const slide = ease((t - 3.6)/1.0);
    const pose = { x: 3.8, y: 2.3, z: -1.2, s: 3.25, ry: -0.22, rx: 0.07, rz: -0.03 };
    // the creature first; then the skin it wears, a hair in front, perfectly still until it slides
    if (slide > 0) thing(S, { ...pose, slot: 1, eyes: 1, eyeGlow: 1.2, find: 4.3, fade: 0.55, still: true });
    if (dawn > 0) thing(S, { ...pose, still: true, y: pose.y - 0.22*pose.s*slide, z: pose.z + 0.65, mask: 1, eyes: 0.85, mouth: talk*0.1, talk: talk*0.4,
      ink: SKINTONE, solid: 0.74, bright: 0.85*dawn, rim: 0.35, fade: 0.55, gaze: [-0.02, -0.03, 1], cut: lerp(2.0, 0.17, slide) });
    // Meera: very small, holding her own light
    const at = [-1.0, -2.2, 3.2], tall = 1.7, lamp = [at[0] + 0.193*tall, at[1] + 0.46*tall, at[2]], on = ramp(t, 0.2, 0.7);
    Sets.people(S.cam, [...at, tall, 3, 1.25*on, 1]);
    Sets.glows(S.cam, [...lamp, 1.0, 0.98, 0.93, on, 0.17, lamp[0] - 0.05, at[1] + 0.02, lamp[2], 0.9, 0.88, 0.8, 0.22*on, 0.75]);
    cathedral(S, { bright: 0.26, amount: 0.4, near: 0.2*dawn, box: [-30, 30, -60, -10], clear: [pose.x, pose.y - 1, -2], clearR: [3.6*dawn, 4.6, 4] });
    S.name('meera', [at[0], at[1] - 0.1, at[2]]);
    S.post.vig = 0.6;
  }

  /* ---------- gap.2: one black trench across the whole frame, and one white thread at its left end ---------- */
  const SHARE = 206/56087, LONG = 24.8, LEFT_END = -12.4;    // the trench is ₹56,087 crore; the thread is ₹206 crore to the same scale
  function lookBack(S, t) {
    S.camera([0, 0, 20], [0, 0, 0], 40, { still: true });    // dead square on: nothing is foreshortened
    const grow = ease((t - 0.2)/1.0), show = ramp(t, 1.5, 1.9), w = LONG*SHARE, top = 2.9, low = -3.5, x1 = LEFT_END + LONG;
    // the walls of the trench go back into black
    const wall = (origin, u, v, seed, bright) => Sets.surface(S.cam, { origin, u, v, ink: INK, time: S.T, cell: 0.36, base: 0.26, trail: 0.95, fog: 0.042, bright: 1.7*bright*grow, grid: 0.35, flow: 0.45, seed });
    wall([LEFT_END, top, 0], [LONG, 0, 0], [0, 0, -34], 31, 1.0);                 // ceiling
    wall([LEFT_END, low, -34], [LONG, 0, 0], [0, 0, 34], 32, 0.9);               // floor
    wall([LEFT_END, top, -34], [0, 0, 34], [0, low - top, 0], 33, 0.6);
    wall([x1, top, 0], [0, 0, -34], [0, low - top, 0], 34, 0.6);
    const L = [];
    for (const y of [top, low]) L.push(LEFT_END, y, 0, LEFT_END + LONG*grow, y, 0, ...BONE, 0.55, 2.2);
    L.push(LEFT_END, low, 0, LEFT_END, top, 0, ...BONE, 0.2, 1.2, x1, low, 0, x1, top, 0, ...BONE, 0.2*grow, 1.2);
    // a negative width is in world units: the thread is exactly its share of the trench at any screen shape
    L.push(LEFT_END + w/2, low, 0.02, LEFT_END + w/2, top, 0.02, 1.0, 1.0, 0.97, show, -w);
    Sets.lines(S.cam, L);
    const open = ease((t - 2.4)/0.5), seen = ramp(t, 3.2, 3.32);
    if (open > 0) for (const x of [1.4, 6.6]) Sets.eye(S.cam, { centre: [x, -0.5, -9], size: [2.5, 1.25], open: open*0.8, gaze: [-0.45*(1 - seen), -0.02], ink: INK, time: S.T + x, split: 1, bright: 1.0 });
    S.name('long', [LEFT_END + 0.4, 2.2, 0]);                  // both names stand inside the trench
    S.name('short', [LEFT_END + w + 0.35, -0.3, 0]);
    S.post.vig = 0.35;
  }

  /* ---------- gap.3 to gap.6: one wall, four holes, four parts of the same creature ---------- */
  const HOLES = [[-7.8, 2.6], [-2.6, 2.6], [2.6, 2.6], [7.8, 2.6]], R = 1.85;
  const CLOSE = i => ({ eye: [HOLES[i][0] + 1.2, 2.4, 10.5], look: [HOLES[i][0] + 0.9, 1.9, 0] });
  const VIEWS = [{ eye: [-9.6, 2.4, 14], look: [-7.2, 1.9, 0] }, CLOSE(0), CLOSE(1), CLOSE(2), { eye: [0, 2.2, 17.3], look: [0, 2.0, 0] }];
  function emerge(S, t, n) {
    const from = VIEWS[n], to = VIEWS[n === 3 ? 4 : n + 1], m = ease(t/1.7);      // one continuous sweep, then the step back
    S.camera(lerp3(from.eye, to.eye, m), lerp3(from.look, to.look, m), 40);
    const open = i => i < n ? 1 : i === n ? out((t - 0.15)/0.55) : 0, shown = (i, a = 0.6, b = 1.1) => i < n ? 1 : i === n ? ramp(t, a, b) : 0;
    Sets.surface(S.cam, { origin: [-30, 18, 0], u: [60, 0, 0], v: [0, -32, 0], ink: INK, time: S.T, cell: 0.36, base: 0.045, trail: 0.3, fog: 0.022, bright: 0.2, flow: 0.25,
      grid: 0.04, upright: true, edge: 0, holes: HOLES.map(([x, y], i) => [x, y, R*open(i), 1]) });
    // 1: a hand behind the wall; one finger comes over the rim and feels its way round
    if (shown(0, 0.5, 0.9) > 0) {
      const [hx, hy] = HOLES[0], k = ease((t - 0.6)/1.1), a = 2.5 - (n === 0 ? 1.3*ease((t - 1.6)/2.4) : 1.3) + 0.12*Math.sin(S.T*0.8), s = 1.25;
      const k1 = n === 0 ? k : 1, c = Math.cos(a), d = Math.sin(a), back = 1.0 - 0.75*k1;
      skinSolid(S, keptHand({ side: 1, curls: [0.04, 1.35, 1.45, 1.55] }), { port: [hx, hy, R*1.55], rim: 1.5,
        model: M.model(hx + c*(back*-1.2 + 0.05), hy + d*(back*-1.2 + 0.05), -0.55 - 1.6*(1 - k1), { rz: a - Math.PI/2 - 0.32, s }) });
    }
    // 2: an eye fills the hole
    if (shown(1) > 0) {
      const [hx, hy] = HOLES[1], s = 7.6, k = shown(1);
      thing(S, { x: hx - 0.355*s, y: hy - 0.14*s, z: -1.3 - 0.75*s, s, eyes: 1, bright: k, eyeGlow: k, fade: 0, find: n === 1 ? 1.8 : 0, port: [hx, hy, R*1.4], slot: 0, still: true });
    }
    // 3: the mouth, breathing right behind it
    if (shown(2) > 0) {
      const [hx, hy] = HOLES[2], s = 4.4, k = shown(2);
      thing(S, { x: hx, y: hy + 0.80*s, z: -1.5 - 0.9*s + 0.3*Math.sin(S.T*1.5), s, eyes: 1, mouth: 0.42, bright: k, fade: 0, port: [hx, hy, R*1.4], slot: 1, still: true });
    }
    // 4: the whole hand and forearm climb out, and keep coming
    if (n === 3) {
      const [hx, hy] = HOLES[3], k = ease((t - 0.5)/2.6), reach = 0.12*Math.sin(S.T*1.3);
      skinSolid(S, keptHand({ side: 1, curl: 0.5 }), { port: [hx, hy, R*1.4], rim: 1.4, model: M.model(hx - 1.15, hy - 1.5 + 1.0*k, -7.0 + 9.3*k + reach*k, { rx: 0.15 + 0.5*k, rz: 0.22, s: 1.14 }) });
    }
    if (n === 0) {                                           // one person, very small, watching the first finger
      const lit = ramp(t, 0.8, 1.6);
      Sets.people(S.cam, [-3.7, -1.35, 0.5, 1.7, 6, 0.5 + 0.9*lit, 1]);
      Sets.glows(S.cam, [-3.37, -0.57, 0.5, 1.0, 0.97, 0.9, lit, 0.13, -3.45, -1.32, 0.4, 0.92, 0.9, 0.82, 0.18*lit, 0.6]);
    }
    HOLES.forEach(([x, y], i) => { if (i <= n) S.name('hole' + (i + 1), [x, y - R - 1.15, 0.3]); });
    S.name('hole', [HOLES[n][0], HOLES[n][1], 0.3]);
    S.post.vig = 0.55;
  }

  /* ---------- solution.1: the searchlight takes off the mask ---------- */
  function searchlight(S, t) {
    S.camera([0, 2.0, 15], [0, 2.0, 0], 40);
    floor(S, { y: -5.5, bright: 0.3, fog: 0.03 });
    const beam = lerp(-1.45, 0.30, ease((t - 1.0)/2.6)) + 0.04*Math.sin(Math.max(0, t - 3.6)*1.3);
    const pose = { x: 4.3, y: 2.3, z: -3, s: 4.0, ry: -0.20, rx: 0.04 };
    Thing.sculpt({ mask: 1, eyes: 0.9 }, 0);
    Thing.sculpt({ mask: 0, eyes: 1 }, 1);
    S.bind();
    const model = M.model(pose.x, pose.y, pose.z, { rx: pose.rx, ry: pose.ry, s: pose.s });
    const common = { model, vp: S.cam.vp, cam: S.cam.eye, key: KEY, fill: FILL, time: S.T, beamX: beam, fade: 0.7, gaze: [-0.25, -0.05, 1] };
    Thing.sculpt({ mask: 1, eyes: 0.9 }, 0); S.bind();
    Thing.head({ ...common, beamMode: t > 1.0 ? 2 : 0, ink: SKINTONE, mask: 1, rim: 0.35, solid: 0.74 });   // the same one light
    if (t > 1.0) { Thing.sculpt({ mask: 0, eyes: 1 }, 1); S.bind(); Thing.head({ ...common, beamMode: 1, ink: INK, mask: 0 }); }
    // the lamp itself
    const tip = M.point(model, [beam - 0.2, 1.1, 0.7]), foot = M.point(model, [beam + 0.2, -1.4, 0.7]), lamp = [tip[0] - 1.5, 10.5, 3], L = [];
    const on = ramp(t, 0.8, 1.2);
    for (let k = -4; k <= 4; k++) L.push(...lamp, foot[0] + k*0.10, foot[1], foot[2], 0.9, 0.94, 0.92, on*0.05*(5 - Math.abs(k)), 7);
    Sets.lines(S.cam, L, false);
    Sets.glows(S.cam, [...lamp, 1, 1, 0.97, on, 0.3], false);
    cathedral(S, { bright: 0.42, amount: 0.7, near: 0.6, clear: [pose.x, pose.y - 1.5, -1], clearR: [4.4, 5.6, 4] });
    S.post.vig = 0.55;
  }

  /* ---------- solution.2: the gate ---------- */
  function gate(S, t) {
    const jolt = shake(t, 2.9, 0.22);
    S.camera([jolt*0.6, 3.4 + jolt, 15], [jolt*0.3, 2.3, -6], 46);
    floor(S, { y: -1.5, bright: 0.5, fog: 0.028, grid: 0.2 });
    thing(S, { x: 0, y: 9.3, z: -19, s: 6.4, eyes: 1, mouth: 0.1, fade: 0.55, bright: 1 - 0.3*ramp(t, 3.0, 4.0), rx: 0.14 });
    const data = [], fall = Math.pow(clamp((t - 2.45)/0.45), 2.4), lift = (1 - fall)*16 - (t > 2.9 ? Math.abs(shake(t, 2.9, 0.18)) : 0);
    for (let i = -5; i <= 5; i++) Sets.box(data, [i*1.75, 2.3 + lift, -3.2], [0.22, 3.9, 0.22], { cell: 0.2 });
    for (const y of [0.3, 3.1, 5.9]) Sets.box(data, [0, y + lift, -3.2], [9.4, 0.26, 0.3], { cell: 0.2 });
    for (let i = -5; i <= 5; i++) Sets.box(data, [i*1.75, -1.45 + lift, -3.2], [0.14, 0.36, 0.14], { rz: 0.785, cell: 0.2 });
    skinSolid(S, data, { ink: [0.55, 0.60, 0.57], key: M.norm([-0.4, 0.6, 0.7]), rim: 1.8, bright: 1.25 });
    const L = [], G = [];
    L.push(0, -1.45, 11, 0, -1.45, -17, ...BONE, 0.45, 3);
    const z = lerp(10, -2.2, clamp((t - 0.2)/2.5)), blink = 0.85 + 0.15*Math.sin(S.T*3);
    G.push(0, -1.1, z, 1.0, 0.98, 0.92, blink, 0.40);
    L.push(0, -1.44, Math.min(11, z + 2.6), 0, -1.44, z, 1.0, 0.98, 0.92, 0.9, 5);
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.4, amount: 0.6, near: 0, box: [-34, 34, -60, -24] });
    S.name('money', [0, -0.7, z]);
    S.name('gate', [0, 6.6, -3.2]);
    S.post.vig = 0.55;
  }

  /* ---------- solution.3: one black stone; what failed, how it was stopped, what changed ---------- */
  const CUT = [0.9, 2.1, 3.3];
  function records(S, t) {
    const hit = CUT.reduce((n, at) => n + shake(t, at + 0.34, 0.07), 0);
    S.camera([-1.6 + hit, 2.6 + hit, 13.6 - 1.0*ramp(t, 0, 7)], [0, 3.9, 0], 44, { shx: 0.3 });
    floor(S, { y: 0, bright: 0.3, fog: 0.04, flow: 0.2 });
    thing(S, { x: 0.3, y: 11.2, z: -18, s: 6.4, eyes: 0.85, bright: 0.3, eyeGlow: 0.75, rim: 3.0, fade: 0.5, find: 4.2 });   // only its edge, watching
    const stone = [], far = [], words = [], G = [], L = [];
    Sets.box(stone, [0, 3.3, 0], [3.0, 3.3, 0.55], { cell: 0.22 });
    for (let i = 0; i < 9; i++) Sets.box(far, [(i % 2 ? 1 : -1)*(5.4 + 1.3*hash(i)*i*0.5), 1.6 + 0.5*hash(i + 2), -3 - i*2.6], [1.5, 1.6 + 0.5*hash(i + 2), 0.3], { cell: 0.24 });
    window.WORLD_WORDS.record.forEach((text, row) => {
      const cut = ramp(t, CUT[row], CUT[row] + 0.34), y = 5.1 - row*1.35, size = 0.52, x0 = -(text.length - 1)*size*0.31;
      [...text].forEach((ch, c) => { if (ch !== ' ' && c < cut*text.length + 0.001) words.push(x0 + c*size*0.62, y, 0.57, size*1.2, 0, 0, 0, size*1.2, 0, 1.0, 0.98, 0.93, 1, Sets.idOf(ch)); });
      if (cut > 0 && cut < 1) G.push(x0 + cut*text.length*size*0.62, y, 0.62, 1.0, 0.98, 0.9, 1.0, 0.3);          // the point that cuts
      if (cut >= 1) { const flash = Math.exp(-(t - CUT[row] - 0.34)*5); L.push(x0 - 0.3, y - 0.52, 0.57, -x0 + 0.3, y - 0.52, 0.57, 1.0, 0.98, 0.93, 0.45 + 0.55*flash, 2 + 6*flash); }
    });
    skinSolid(S, stone, { ink: [0.11, 0.17, 0.14], rim: 1.3, bright: 0.85 });
    skinSolid(S, far, { ink: [0.08, 0.14, 0.11], rim: 0.9, bright: 0.6 });
    Sets.glyphs(S.cam, words);
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.22, amount: 0.35, near: 0, box: [-36, 36, -70, -40], top: 22 });
    S.post.vig = 0.6;
  }

  /* ---------- solution.4: three seals ---------- */
  const SEALS = [{ at: 0.8, local: [0, -0.62, 1.10], r: 1.55 }, { at: 2.4, local: [-0.36, 0.14, 1.00], r: 1.05 }, { at: 4.0, hand: true, r: 1.35 }];
  function seals(S, t) {
    const jolt = SEALS.reduce((s, x) => s + shake(t, x.at + 0.3, 0.16), 0);
    S.camera([jolt, 2.0 + jolt*0.6, 15], [0, 2.0, 0], 40);
    floor(S, { y: -5.6, bright: 0.3, fog: 0.03 });
    const landed = i => ramp(t, SEALS[i].at + 0.22, SEALS[i].at + 0.36);
    const held = (landed(0) + landed(1) + landed(2))/3;
    const pose = { x: 3.4, y: 2.9, z: -3.5, s: 3.7, ry: -0.16, rx: 0.02 };
    const model = thing(S, { ...pose, mouth: 0.62*(1 - landed(0)*0.85), eyes: 1 - 0.55*landed(1), bright: 1 - 0.2*held, fade: 0.7 });
    const handAt = [6.6, -0.5, 0.6];
    skinSolid(S, keptHand({ side: -1, curl: 0.62 }), { bright: 0.95 - 0.45*landed(2), rim: 1.4, model: M.model(handAt[0], handAt[1] - 0.35*landed(2), handAt[2], { rx: 0.3, s: 1.05 }) });
    const metal = [], shadow = [], L = [], words = [], G = [];
    SEALS.forEach((seal, i) => {
      if (t < seal.at - 0.1) return;
      const to = seal.hand ? [handAt[0] - 0.1, handAt[1] - 0.95, handAt[2] + 1.0] : M.point(model, seal.local);
      const fall = Math.pow(clamp((t - seal.at)/0.3), 2.2);
      const sink = 0.22*ramp(t, seal.at + 0.3, seal.at + 0.45), p = [to[0], to[1] + (1 - fall)*13, to[2] + 0.42 - sink], axis = M.norm([0.17, -0.20, 1]);
      Sets.drum(metal, p, seal.r, 0.34, axis, 0.16);
      if (fall >= 1) Sets.drum(shadow, [p[0] + 0.24, p[1] - 0.30, p[2] - 0.45], seal.r*1.12, 0.05, axis, 0.3);
      for (const [rad, n, w] of [[seal.r*0.99, 56, 4], [seal.r*0.72, 44, 2], [seal.r*0.28, 24, 2]]) for (let k = 0; k < n; k++) { const a = k/n*6.2832, b = (k + 1)/n*6.2832; L.push(p[0] + Math.cos(a)*rad, p[1] + Math.sin(a)*rad, p[2] + 0.19, p[0] + Math.cos(b)*rad, p[1] + Math.sin(b)*rad, p[2] + 0.19, ...BONE, 0.9, w); }
      for (let k = 0; k < 24; k++) { const a = k/24*6.2832 - S.T*0.0, rad = seal.r*0.855, size = seal.r*0.2; words.push(p[0] + Math.cos(a)*rad, p[1] + Math.sin(a)*rad, p[2] + 0.2, -Math.sin(a)*size, Math.cos(a)*size, 0, -Math.cos(a)*size, -Math.sin(a)*size, 0, ...BONE, 0.95, Sets.idOf('०१२३४५६७८९'[(k*7 + i*3) % 10])); }
      const age = t - seal.at - 0.3;
      if (age > 0 && age < 0.9) for (let k = 0; k < 48; k++) { const a = k/48*6.2832, b = (k + 1)/48*6.2832, rad = seal.r + age*4.5; L.push(p[0] + Math.cos(a)*rad, p[1] + Math.sin(a)*rad, p[2], p[0] + Math.cos(b)*rad, p[1] + Math.sin(b)*rad, p[2], ...BONE, 0.8*(1 - age/0.9), 3); }
      if (fall < 1) L.push(p[0], p[1] + seal.r, p[2], p[0], p[1] + seal.r + 4*(1 - fall), p[2], ...BONE, 0.4, 6);
      S.name('seal' + (i + 1), [p[0] - seal.r, p[1], p[2]]);
    });
    if (shadow.length) skinSolid(S, shadow, { ink: [0, 0, 0], bright: 0 });
    skinSolid(S, metal, { ink: [0.40, 0.39, 0.33], rim: 0.8, bright: 0.8 });
    Sets.lines(S.cam, L, false);
    Sets.glyphs(S.cam, words, false);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.5 - 0.25*held, amount: 0.7, near: 0.4, clear: [pose.x, pose.y - 1.5, -1], clearR: [4.2, 5.4, 4] });
    S.post.vig = 0.55;
    S.post.drain = 0.35*held;
  }

  /* ---------- resources.1: ten who carry the lamps, and what looms over them ---------- */
  const TEN_AT = [[-5.9, 1.0], [-4.6, 3.1], [-3.4, 0.2], [-2.0, 2.3], [-0.7, 3.6], [0.7, 0.8], [1.9, 2.9], [3.2, 0.1], [4.5, 2.4], [5.8, 1.3]];
  function people(S, t) {
    S.camera([0, 2.7, 15.0 - 0.8*ramp(t, 0, 6)], [0, 3.0, -2], 42);
    floor(S, { y: -0.7, bright: 0.26, fog: 0.04, cell: 0.4 });
    thing(S, { x: 0.4, y: 5.4, z: -17, s: 6.2, eyes: 0.9, bright: 0.7, fade: 0.75, rx: 0.2, find: 3.0 });
    const data = [], G = [], pools = [], SWAY = 0.16, LIFT = 0.07;
    TEN_AT.forEach(([x, z], i) => {
      const pose = 6 + i, on = ramp(t, 0.5 + i*0.22, 0.9 + i*0.22), tall = 2.7 + 0.6*hash(i + 3), side = i % 3 === 1 ? -1 : 1;
      data.push(x, -0.7, z, tall, pose, 0.3 + 0.75*on, side);
      // the lamp goes where the figure shader puts its lantern, and its light is never quite steady
      const sway = SWAY*Math.sin(S.T*0.8 + pose*2.1), lift = LIFT*Math.pow(Math.max(0, Math.sin(S.T*0.55 + pose*2.3)), 4);
      const flicker = on*(0.85 + 0.09*Math.sin(S.T*7.3 + i*5) + 0.06*Math.sin(S.T*17 + i*2));
      const lamp = [x + side*0.193*tall + 0.21*sway, -0.7 + (0.46 + lift)*tall, z - 0.05];
      G.push(...lamp, 1.0, 0.97, 0.9, flicker, 0.12);
      pools.push(lamp[0], -0.66, z - 0.4, 0.95, 0.94, 0.88, 0.20*flicker, -0.75);
    });
    Sets.glows(S.cam, pools, false);      // light on the floor, not cut by it; the figures are drawn over it
    Sets.people(S.cam, data, [SWAY, LIFT, S.T]);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.24, amount: 0.4, near: 0, box: [-34, 34, -60, -26] });
    S.post.vig = 0.55;
  }

  /* ---------- stakeholders.1: six chains ---------- */
  const CHAINS = [[-13.5, 5.7, [-0.83, 0.46, 0.22]], [-14.5, 2.2, [-0.62, -0.74, 0.34]], [-13.5, -2.6, [-0.34, -1.52, -0.02]],
    [13.5, 5.7, [0.83, 0.46, 0.22]], [14.5, 2.2, [0.62, -0.74, 0.34]], [13.5, -2.6, [0.34, -1.52, -0.02]]];   // temples, jaw, neck
  function chains(S, t) {
    const locked = CHAINS.reduce((n, _, i) => n + ramp(t, 1.0 + i*0.7, 1.12 + i*0.7), 0)/6;
    const jolt = CHAINS.reduce((s, _, i) => s + shake(t, 1.0 + i*0.7, 0.09), 0);
    S.camera([jolt, 2.0 + jolt, 16], [0, 2.0, 0], 40);
    floor(S, { y: -5.0, bright: 0.3, fog: 0.032 });
    const strain = (1 - locked)*Math.sin(S.T*2.6)*0.06;
    const down = ease((locked - 0.35)/0.65);                  // dragged down and held, still and furious, facing us
    const pose = { x: strain, y: 2.9 - 1.0*down, z: -2.5, s: 3.35, ry: strain*0.8, rx: 0.02 + 0.2*down };
    const model = thing(S, { ...pose, still: down > 0.98, mouth: 0.17*down, eyes: 1, fade: 0.55, find: 0.7 });
    const L = [], G = [];
    CHAINS.forEach(([x, y, local], i) => {
      const at = 1.0 + i*0.7, grow = Math.pow(clamp((t - (at - 0.42))/0.42), 1.6);
      if (grow <= 0) return;
      const from = [x, y, 1.0], to = M.point(model, local), dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
      const length = Math.hypot(dx, dy, dz), links = Math.round(length/0.46), d = [dx/length, dy/length, dz/length];
      const s1 = M.norm(M.cross(d, [0, 0, 1])), s2 = M.norm(M.cross(d, s1));
      for (let k = 0; k < links*grow; k++) {
        const c = [from[0] + dx*(k + 0.5)/links, from[1] + dy*(k + 0.5)/links, from[2] + dz*(k + 0.5)/links], side = k % 2 ? s1 : s2;
        for (let j = 0; j < 12; j++) {
          const a = j/12*6.2832, b = (j + 1)/12*6.2832;
          const pt = u => [c[0] + d[0]*Math.cos(u)*0.33 + side[0]*Math.sin(u)*0.17, c[1] + d[1]*Math.cos(u)*0.33 + side[1]*Math.sin(u)*0.17, c[2] + d[2]*Math.cos(u)*0.33 + side[2]*Math.sin(u)*0.17];
          L.push(...pt(a), ...pt(b), ...BONE, 0.78, 3.2);
        }
      }
      const closed = ramp(t, at, at + 0.12);
      if (closed > 0) {
        const r = 0.34 + 0.9*(1 - closed);
        for (let j = 0; j < 20; j++) { const a = j/20*6.2832, b = (j + 1)/20*6.2832; L.push(to[0] + Math.cos(a)*r*1.15, to[1] + Math.sin(a)*r*1.15, to[2] + 0.2, to[0] + Math.cos(b)*r*1.15, to[1] + Math.sin(b)*r*1.15, to[2] + 0.2, ...BONE, closed, 8); }
        G.push(to[0], to[1], to[2] + 0.3, 1, 0.98, 0.93, 0.5 + 0.5*Math.exp(-(t - at)*3), 0.16);
      }
      // the name rides just above the outer end of its own chain (slides.js lifts each by the same gap);
      // a chain that rises toward the head is measured where it comes closest to the name
      const along = X => { const k = (Math.abs(x) - X)/(Math.abs(x) - Math.abs(to[0])); return [from[1] + dy*k, from[2] + dz*k]; };
      const [hy, hz] = [along(9.2), along(5.0)].sort((p, q) => q[0] - p[0])[0];
      S.name('holder' + (i + 1), [Math.sign(x)*9.2, hy, hz]);
    });
    Sets.lines(S.cam, L, false);
    Sets.glows(S.cam, G, false);
    cathedral(S, { bright: 0.3 - 0.1*locked, amount: 0.45, near: 0, clear: [0, 1.5, -1], clearR: [3.6, 4.8, 4] });
    S.post.vig = 0.3;
    S.post.drain = 0.15*locked;
  }

  /* ---------- regulation: a row of gates, and one opening without ---------- */
  function door(data, L, x, shut, o = {}) {
    const z = -6;
    for (const sx of [-1, 1]) Sets.box(data, [x + sx*2.55, 2.7, z], [0.55, 3.2, 0.8], { cell: 0.24 });
    Sets.box(data, [x, 6.2, z], [3.2, 0.55, 0.85], { cell: 0.24 });
    if (shut > 0) for (let i = -3; i <= 3; i++) Sets.box(data, [x + i*0.66, 2.55 + (1 - shut)*7, z - 0.1], [0.11, 3.0, 0.16], { cell: 0.2 });
    if (shut > 0) for (const y of [1.0, 4.2]) Sets.box(data, [x, y + (1 - shut)*7, z + 0.12], [2.25, 0.2, 0.1], { cell: 0.2 });
    const frame = [[x - 2.94, -0.5, z + 0.56], [x - 2.94, 6.46, z + 0.56], [x + 2.94, 6.46, z + 0.56], [x + 2.94, -0.5, z + 0.56]];
    if (o.edge > 0) for (let i = 0; i < 3; i++) L.push(...frame[i], ...frame[i + 1], ...(o.colour || BONE), o.edge, o.width || 2);
  }
  const GATES = [-15.2, -7.6, 0, 7.6, 15.2];
  function gates(S, t, part) {
    const view = part === 1 ? { x: -16, d: 18.6 } : part === 2 ? { x: lerp(-16, -1, ease((t - 0.1)/1.3)), d: 18.6 } : { x: lerp(-1, 14.6, ease((t - 0.1)/1.5)), d: lerp(18.6, 11.8, ease((t - 0.1)/2.2)) };
    const back = part === 3 ? ease((t - 4.4)/1.6) : 0;
    view.x = lerp(view.x, 0, back);
    view.d = lerp(view.d, 30, back);
    const up = 3.9;
    S.camera([view.x, 3.6, view.d - 6], [view.x, lerp(up, 6.4, back), -6], 44, { still: true });
    floor(S, { y: -0.5, bright: 0.45, fog: 0.028, grid: 0.2 });
    const data = [], L = [], G = [], words = [];
    const slam = at => Math.pow(clamp((t - at)/0.35), 2.4);
    const s1 = part === 1 ? slam(0.5) : 1, s2 = part === 1 ? slam(1.3) : 1;
    const halfW = view.d*0.404*16/9, whole = x => back > 0.01 || Math.abs(x - view.x) + 3.3 < halfW;   // never a cut gate
    if (whole(GATES[0])) door(data, L, GATES[0], s1, { edge: 0.5 });
    if (whole(GATES[1])) door(data, L, GATES[1], s2, { edge: 0.5 });
    const ghost = part === 1 ? 0.12 : part === 2 ? 0.12 + 0.88*ramp(t, 0.5, 0.9) : 1;
    if (part > 1 && whole(GATES[2])) {                       // the draft gate: only its outline
      const x = GATES[2];
      for (let i = -3; i <= 3; i++) for (let k = 0; k < 14; k++) L.push(x + i*0.66, -0.4 + k*0.44, -6, x + i*0.66, -0.4 + k*0.44 + 0.22, -6, ...BONE, 0.95*ghost, 3.2);
      for (const y of [1.0, 4.2, 6.1]) for (let k = 0; k < 14; k++) L.push(x - 2.9 + k*0.42, y, -6, x - 2.9 + k*0.42 + 0.2, y, -6, ...BONE, ghost, 3.6);
    }
    const lit = part === 1 ? 0.0 : part === 2 ? ramp(t, 1.7, 2.1) : 1;
    if (part > 1 && whole(GATES[3])) door(data, L, GATES[3], 1, { edge: 0.15 + 0.85*lit, width: 4 });
    if (part > 1 && whole(GATES[3])) for (let i = -3; i <= 3; i++) L.push(GATES[3] + i*0.66, -0.4, -5.7, GATES[3] + i*0.66, 5.4, -5.7, ...PALE, 0.55*lit, 3);
    if (lit > 0 && whole(GATES[3])) G.push(GATES[3], 7.2, -5.8, ...PALE, lit, 0.3);
    const bare = part === 3 ? ramp(t, 0.6, 1.3) : 0;
    if (part === 3) {
      door(data, L, GATES[4], 0, { edge: 0.2 + 0.8*bare, colour: [1.0, 0.06, 0.04], width: 5 });
      L.push(GATES[4] - 2.25, -0.42, -5.4, GATES[4] + 2.25, -0.42, -5.4, 1.0, 0.05, 0.03, bare, 9);
      G.push(GATES[4], -0.4, -5.6, 1.0, 0.05, 0.03, 0.22*bare, 2.2);
    }
    skinSolid(S, data, { ink: [0.34, 0.52, 0.43], rim: 2.0, bright: 1.15 });
    [[0, 1.8, 1.25], [1, 2.6, 1.25], [2, 0.9, 1.6], [3, 2.2, 0.95]].forEach(([g, at, k]) => {
      const open = ease((t - (part === 1 ? at : part === 2 ? at - 1.2 : 0))/0.5);
      if ((g < 2 || part > 1) && whole(GATES[g]) && open > 0) for (const side of [-0.8, 0.8])
        Sets.eye(S.cam, { centre: [GATES[g] + side*k*0.85, 3.1, -7.4], size: [0.68*k, 0.34*k], open: 0.85*open, gaze: [-0.1*side, -0.05], ink: PALE, time: S.T + g*5 + side, bright: 1.35 });
    });
    if (part === 3) {                                        // no gate here; something moves in the dark behind
      const x = GATES[4], stir = ease((t - 2.4)/2.0), slide = 1 - ease((t - 2.3)/1.1);
      thing(S, { x: x + 0.3, y: 2.9, z: -13.5, s: 2.4, eyes: ramp(t, 2.6, 3.4), bright: 0.34*stir, eyeGlow: stir, fade: 0.6, gaze: [-0.25, -0.05, 1] });
      // its whole hand, from behind the doorway: the fingers come round the jamb
      if (t > 2.3) {
        const c = ease((t - 3.0)/1.1);
        skinSolid(S, keptHand({ side: -1, curl: 0.85, fan: 0.7 }), { rim: 1.6, fall: [x + 1.6, 4.4, -5.2, 7.5], model: M.model(x + 0.55 + 0.45*c - 2.4*slide, 2.9, -7.2 + 0.55*c - 3.5*slide, { rz: -1.45, ry: 0.25, s: 1.15 }) });
      }
    }
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    Sets.glyphs(S.cam, words);
    cathedral(S, { bright: 0.3, amount: 0.55, near: 0, box: [-30, 34, -50, -20] });
    S.name('reg1', [GATES[0], 7.0, -6]); S.name('reg2', [GATES[1], 7.0, -6]); S.name('reg3', [GATES[2], 7.0, -6]); S.name('reg4', [GATES[3], 7.0, -6]); S.name('reg5', [GATES[4], 7.0, -6]);
    GATES.forEach((x, i) => S.name('foot' + (i + 1), [x, -0.5, -6]));          // words may stand under each gate
    S.post.vig = 0.55;
  }

  /* ---------- policy.1: five breakers; each one that falls puts out a part of the creature ---------- */
  const SLAM = [0.9, 1.9, 2.9, 3.9, 4.9], LEVER = i => -7.6 + i*4.6;
  function levers(S, t) {
    const off = SLAM.map(at => Math.pow(clamp((t - at + 0.2)/0.2), 2.0));
    const jolt = SLAM.reduce((n, at) => n + shake(t, at, 0.22), 0);
    // low and close on the one about to fall; then back to see all five
    let x = LEVER(0), near = 9.6;
    for (let i = 1; i < 5; i++) {                             // the view holds every breaker from the first to the falling one
      const k = ease((t - SLAM[i] + 0.75)/0.55);
      x = lerp(x, (LEVER(0) + LEVER(i))/2, k);
      near = lerp(near, Math.max(9.6, (i*2.3 + 2.4)/0.755), k);
    }
    const back = ease((t - 5.3)/1.3);
    S.camera([lerp(x*0.75, 1.6, back) + jolt*0.4, lerp(0.9, 2.2, back) + jolt, lerp(near, 20.5, back)], [lerp(x, 1.6, back), lerp(4.1, 4.4, back), 0], 46, { still: true });
    floor(S, { y: 0, bright: 0.34, fog: 0.035, grid: 0.2 });
    thing(S, { x: 8.6, y: 12.6, z: -15, s: 5.8, eyes: 1, mouth: 0.22, fade: 0.4, find: 0.5, rim: 1.3, ry: -0.2, dead: off });
    const panel = [], grip = [], L = [], G = [];
    for (let i = 0; i < 5; i++) {
      const px = LEVER(i), angle = lerp(0.95, -0.95, off[i]), pivot = [px, 3.0, 1.0], end = [px, pivot[1] + Math.sin(angle)*2.1, pivot[2] + Math.cos(angle)*2.1];
      Sets.box(panel, [px, 2.9, 0.4], [1.25, 2.9, 0.55], { cell: 0.22 });
      Sets.box(grip, lerp3(pivot, end, 0.5), [0.22, 0.22, 1.05], { rx: -angle, cell: 0.2 });
      Sets.drum(grip, end, 0.52, 1.0, [1, 0, 0], 0.2);
      if (off[i] < 0.5) G.push(px, 6.15, 1.0, 1.0, 0.98, 0.92, 1.0, 0.26);      // its lamp burns while it is on
      for (const sx of [-1.25, 1.25]) L.push(px + sx, 0, 0.96, px + sx, 5.8, 0.96, ...BONE, 0.3, 1.8);
      L.push(px - 1.25, 5.8, 0.96, px + 1.25, 5.8, 0.96, ...BONE, 0.3, 1.8);
      const age = t - SLAM[i];
      if (age > 0 && age < 0.8) for (let k = 0; k < 40; k++) { const a = k/40*6.2832, b2 = (k + 1)/40*6.2832, r = 1 + age*6; L.push(px + Math.cos(a)*r, 0.05, 1.5 + Math.sin(a)*r, px + Math.cos(b2)*r, 0.05, 1.5 + Math.sin(b2)*r, ...BONE, 0.8*(1 - age/0.8), 3); }
      S.name('lever' + (i + 1), [px, 6.5, 1.0]);
      S.name('base' + (i + 1), lerp3([px, 6.8, 1.0], [px, -0.35, 1.8], back)); // above its breaker while we are close
    }
    skinSolid(S, panel, { ink: [0.14, 0.2, 0.17], rim: 1.4, bright: 0.85 });
    skinSolid(S, grip, { ink: [0.95, 0.93, 0.86], rim: 1.6, bright: 1.2 });
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.26*(1 - 0.5*ramp(t, 0.9, 4.9)), amount: 0.15, near: 0, box: [-30, 40, -70, -30], top: 22 });
    S.post.vig = 0.5;
  }

  /* a hundred, their backs to us. Those who are saved turn round and light their lamps, nearest row first,
     so it can be counted: 11, then 22, then 39. One camera, one grid. */
  const CROWD = Array.from({ length: 100 }, (_, k) => ({ x: (k % 10 - 4.5)*1.38 + 0.26*(hash(k) - 0.5), z: (4.5 - Math.floor(k/10))*1.2 - 1.2 + 0.2*(hash(k + 200) - 0.5) }));
  const COUNTS = [11, 22, 39], TURNS = [[1.0, 2.2], [3.4, 4.3], [5.4, 6.8]];
  function crowd(S, t, all) {
    S.camera([0, 19.4, 15.5], [0, 0, -0.9], 42, { shx: 0.2, shy: -0.04, still: true });
    floor(S, { y: 0, bright: 0.16, fog: 0.032, flow: 0.25 });
    const data = [], G = [];
    let lit = 0;
    CROWD.forEach(({ x, z }, k) => {
      const tier = COUNTS.findIndex(n => k < n);
      let turn = 0;
      if (tier >= 0) { const [a, b] = TURNS[tier], first = tier ? COUNTS[tier - 1] : 0, at = a + (b - a)*(k - first)/(COUNTS[tier] - first); turn = all ? 1 : ramp(t, at, at + 0.3); }
      const tall = 1.3 + 0.16*hash(k + 7);
      data.push(x, 0, z, tall, turn < 0.5 ? 4 : 5, turn < 0.5 ? 0.3 : 1, Math.max(0.06, Math.abs(1 - 2*turn)));
      if (turn <= 0.5) return;
      const on = (2*turn - 1)*[1.0, 0.82, 0.66][tier];
      G.push(x, 0.5*tall, z + 0.05, 1.0, 0.97, 0.9, on, 0.13, x, 0.02, z + 0.45, 0.92, 0.9, 0.82, 0.07*on, 0.4);
      lit++;
    });
    if (all && lit !== 39) console.error(`estimate: ${lit} lamps lit, wanted 39 of 100`); // the picture must say what the words say
    Sets.people(S.cam, data);
    Sets.glows(S.cam, G, false);
    for (const x of [-2.3, 2.3]) Sets.eye(S.cam, { centre: [x, 0.8, -10.5], size: [1.7, 0.85], open: 0.75*ease((t - 0.6)/0.8), gaze: [-0.06*x, -0.1], ink: INK, time: S.T + x, bright: 0.75 });
    cathedral(S, { bright: 0.22, amount: 0.35, near: 0, box: [-36, 36, -70, -30], top: 22 });
    S.name('g20', [6.75, 0.6, 3.0]); S.name('g40', [6.75, 0.6, 1.8]); S.name('g70', [6.75, 0.6, 0.6]);   // level with the last lit row of each
    S.post.vig = 0.45;
  }

  /* ---------- impact: the line of light ---------- */
  function frontline(S, t, pressing) {
    const front = pressing ? -20 : lerp(lerp(lerp(3, -5, ease((t - 0.8)/0.7)), -12.5, ease((t - 2.2)/0.7)), -20, ease((t - 3.6)/0.7));
    S.camera([0, 8.5, 17], [0, 6.6, -16], 46, { shx: 0.42, still: true });
    const p1 = pressing ? ramp(t, 1.4, 3.0) : 0, p2 = pressing ? ramp(t, 3.0, 4.8) : 0;
    const breathe = k => k*(4.8 + 0.8*Math.sin(S.T*1.6));
    floor(S, { y: 0, near: 24, len: 110, w: 110, bright: 1.15, fog: 0.014, cell: 0.42, grid: 0.6, base: 0.22, front, shade: 1, press: [[-8.5, -24.5, breathe(p1), 2.5], [8.6, -23.5, breathe(p2), 2.3]] });
    // the creature, pushed back by the line: further and smaller with every advance of the light
    thing(S, { x: 0, y: 6.4, z: front - 11, s: 5.6, eyes: 1, mouth: pressing ? 0.24 : 0, fade: 0.45, find: 0.3, rim: 1.4, rx: 0.08 });
    const L = [], G = [];
    L.push(-55, 0.08, front, 55, 0.08, front, 0.98, 0.98, 0.93, pressing ? 0.85 + 0.12*Math.sin(S.T*2.2) : 0.95, 5);
    for (let i = 0; i < 46; i++) { const x = -40 + i*1.8 + hash(i)*0.8; G.push(x, 0.16, front, 1, 0.98, 0.92, 0.55, 0.10); }
    Sets.lines(S.cam, L);
    Sets.glows(S.cam, G);
    cathedral(S, { bright: 0.55, amount: 0.8, near: 0, box: [-36, 36, -80, front - 3], top: 20, bottom: 0.2 });
    Sets.rain(S.cam, { time: S.T, cols: 520, rows: 16, box: [-30, 30, front - 7, front - 0.6], lanes: 90, top: 8, bottom: 0.1, size: 0.3, speed: 6, ink: INK, head: PALE,
      bright: 1.0, focus: 32, aperture: 5, fog: 0.012, seed: 21 });
    if (pressing) for (const [px, pz, k, side] of [[-8.5, -24.0, p1, -1], [8.6, -23.0, p2, 1]]) {          // and hands come up against it
      if (k <= 0) continue;
      const rise = ease(k/0.9), push = 0.22*Math.sin(S.T*1.6 + px);
      skinSolid(S, keptHand({ side, curl: 0.45 }), { model: M.model(px, -13.5 + 17.5*rise, pz + push, { rx: 0.18, rz: -0.12*side, s: 2.6 }) });
    }
    S.name('m1', [-11, 0.3, -2]); S.name('m2', [0, 0.3, -11]); S.name('m3', [13, 0.3, -20]);
    S.post.vig = 0.55;
  }

  /* ---------- end.1: dark; two eyes, larger and wetter than anywhere else; they stay, faint, above the words ---------- */
  function ending(S, t) {
    S.camera([0, 5.3, 13], [0, 3.1, 0], 40, { still: true });   // level with the eyes, so the lids do not hide them
    const open = ease((t - 0.35)/0.45), faint = ramp(t, 3.8, 4.8);
    if (open > 0) thing(S, { x: 0, y: 3.95, z: -5.3, s: 9.4, eyes: open, bright: 0.11*(1 - 0.5*faint), eyeGlow: open*(1 - 0.45*faint), find: 1.4, fade: 0.4, rx: -0.08 });
    S.post.vig = 0.6;
  }

  const STEPS = {};
  const def = (id, wipe, draw) => { STEPS[id] = { wipe, draw: (t, S) => draw(S, t) }; };
  def('cases.2', 0.8, hall);
  def('cases.3', 0.8, sky);
  def('cases.5', 0, email);
  def('cases.6', 1.0, friend);
  def('gap.2', 0, lookBack);
  def('gap.3', 0.8, (S, t) => emerge(S, t, 0));
  def('gap.4', 0, (S, t) => emerge(S, t, 1));
  def('gap.5', 0, (S, t) => emerge(S, t, 2));
  def('gap.6', 0, (S, t) => emerge(S, t, 3));
  def('solution.1', 0.8, (S, t) => searchlight(S, t + 0.7));
  def('solution.2', 0.8, gate);
  def('solution.3', 0.8, records);
  def('solution.4', 0.8, seals);
  def('resources.1', 0.9, people);
  def('stakeholders.1', 0.8, chains);
  def('regulation.1', 0.8, (S, t) => gates(S, t, 1));
  def('regulation.2', 0, (S, t) => gates(S, t, 2));
  def('regulation.3', 0, (S, t) => gates(S, t, 3));
  def('policy.1', 0.8, levers);
  def('estimate.1', 0.8, (S, t) => crowd(S, t, false));
  def('estimate.2', 0, (S, t) => crowd(S, t, true));
  def('impact.1', 0.8, (S, t) => frontline(S, t, false));
  def('impact.2', 0.8, (S, t) => frontline(S, t, true));
  def('end.1', 0.7, ending);

  STEPS['title.1'] = { draw(t, S) {
    S.camera(titleEye(t), [0, 2.0, 0], 40);
    const model = titleWorld(S, t);
    S.name('eyes', M.point(model || M.model(TITLE.x, TITLE.y, TITLE.z, { s: TITLE.s }), [0, 0.14, 0.75]));
  } };

  STEPS['cases.1'] = { draw(t, S) {
    const tunnel = ramp(t, 2.9, 3.3);
    if (tunnel < 1) {
      const model = M.model(TITLE.x, TITLE.y, TITLE.z, { rx: TITLE.rx, ry: TITLE.ry, s: TITLE.s });
      const mouthAt = M.point(model, [0, -0.93, 0.55]), ahead = M.point(model, [0, -0.93, -2.0]);
      const dive = Math.pow(clamp((t - 1.9)/1.35), 2.2);
      const start = titleEye(6);
      S.camera(lerp3(start, [mouthAt[0], mouthAt[1], mouthAt[2] + 1.1], dive), lerp3([0, 2.0, 0], ahead, ease((t - 1.7)/1.3)), lerp(40, 66, dive));
      floor(S, { y: -6.5, bright: 0.55*(1 - dive) });
      thing(S, { ...TITLE, mouth: ease((t - 0.3)/0.9), eyes: ramp(t, 0.1, 0.4)*(1 - ramp(t, 2.8, 3.1)), ry: TITLE.ry, rx: TITLE.rx - 0.10*ramp(t, 0.3, 1.3), find: 0.45 });
      cathedral(S, { bright: 1.05*(1 - 0.8*dive), amount: 1.28, clear: [TITLE.x, TITLE.y - 1.6, -1], clearR: [5.3, 6.6, 4], near: 1 - dive });
    } else S.camera([0, 0, 0], [0, 0, -1], 60);
    if (tunnel > 0) Sets.tunnel(S.cam, { alpha: tunnel, time: S.T, travel: -S.T*3.4 - 4.0*ramp(t, 2.9, 4.4), take: 0.14 + 0.86*ramp(t, 4.0, 6.6), ink: INK,
      roll: S.T*0.55 + 1.6*ramp(t, 2.9, 7), look: [0, 0.06*ramp(t, 3.1, 4.2)] });
    S.post.vig = 0.5;
  } };

  STEPS['cases.4'] = { wipe: 0.7, draw(t, S) { hack(S, t); S.post.vig = 0.45; } };

  const gapEye = t => { const over = ease((t - 2.2)/1.2), fall = ease((t - 3.0)/2.4); return [0, lerp(lerp(7.5, 3.5, over), -11, fall), lerp(16, -2, over)]; };
  const falling = t => Math.max(0, t - 2.6)*ramp(t, 2.6, 4.2)*9;        // ledges keep streaming past for as long as we look
  STEPS['gap.1'] = { wipe: 0.8, draw(t, S) {
    const over = ease((t - 2.2)/1.2), fall = ease((t - 3.0)/2.4);
    const look = lerp3([0, -1.0, -20], [0, -34, -30], over);
    S.camera(gapEye(t), look, lerp(46, 66, over), { roll: 0.06*Math.sin(t*0.9)*fall });
    chasm(S, t, { shift: falling(t), lit: 1 + 0.45*ramp(t, 2.6, 4.0) });
    const near = ramp(t, 2.0, 3.2);                          // big rupees dropping past, close, to either side
    Sets.rain(S.cam, { time: S.T, cols: 90*near, rows: 7, box: [-7.4, 7.4, -26, -4], top: 6, bottom: -70, size: 1.15, speed: 7, ink: [0.45, 0.95, 0.55], head: [0.96, 1.0, 0.94],
      bright: 1.0, rupee: 1, focus: 18, aperture: 4, fog: 0.012, aisle: 3.4, seed: 12 });
    S.post.vig = 0.45;
  } };

  STEPS['ruko.1'] = { wipe: 0.4, draw(t, S) {
    arrive(S, Math.min(t, 3.2), null);
    S.post.drain = ramp(t, 4.7, 5.9);
    S.post.vig = 0.5;
  } };
  STEPS['ruko.2'] = { draw(t, S) {
    const k = ramp(t, 0.0, 5.0), a = 0.52*k + 0.07*Math.sin(Math.max(0, t - 5)*0.35), r = 11 - 1.4*k;
    arrive(S, 3.2, { eye: [r*Math.sin(a), 0.9*k, r*Math.cos(a) - 1], look: [0, 0.15*k, -1*k], shx: 0.34*ease(t/3) }, Math.round(ease((t - 0.3)/3.6)*40)/40);
    S.post.drain = 1;
  } };

  return STEPS;
};
