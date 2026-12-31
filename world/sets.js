// What the world is made of: rain in depth, concrete and windows, the sky, the wet ground, the wire, trees,
// lines, lights, glyphs set in space, figures and the phone. All drawn from arguments; nothing is simulated.
'use strict';
window.WorldSets = function (W) {
  const { gl, M } = W;
  const quad = 'vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));';
  const emptyVao = gl.createVertexArray();
  const additive = (depth = true) => { depth ? gl.enable(gl.DEPTH_TEST) : gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); };
  const solidState = () => { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); };

  /* ---------- rain: columns of characters at real depths; near ones soft, the focal ones sharp ---------- */
  const rainProg = W.program(`
    uniform mat4 uView, uProj; uniform vec2 uRes; uniform vec4 uBox, uBend; uniform vec3 uInk, uHead, uClear, uClearR;
    uniform float uTime, uRows, uSize, uSpeed, uTop, uBottom, uRupee, uFocus, uAperture, uFog, uAisle, uBright, uSeed, uLanes, uBendAmt, uFront;
    out vec2 vQ; out vec3 vCol; out float vId, vPx, vSoft;
    ${W.HASH}${W.LAMPS}
    void main() {
      float col = floor(float(gl_InstanceID)/uRows), row = float(gl_InstanceID) - col*uRows;
      float a = h11(col*1.17 + uSeed), b = h11(col*3.31 + uSeed + 7.0), c = h11(col*5.73 + uSeed + 13.0);
      float x = mix(uBox.x, uBox.y, a), z = mix(uBox.z, uBox.w, b);
      if (uLanes > 0.0) { x = mix(uBox.x, uBox.y, (floor(a*uLanes) + 0.5)/uLanes); z = mix(uBox.z, uBox.w, floor(b*26.0)/26.0) + c*0.4; }  // aisles of a cathedral
      if (abs(x) < uAisle) x = sign(x + 0.0001)*(uAisle + abs(x)*0.6 + c);
      float ch = uSize*1.12, H = uTop - uBottom, period = H + uRows*ch + c*H*0.7;
      float y = uTop - mod(uTime*uSpeed*(0.55 + 0.9*c) + a*period*5.0, period) + row*ch;
      vec3 p = vec3(x, y, z);
      if (uBendAmt > 0.0) {                                   // the columns part around something not yet seen
        vec3 d = p - uBend.xyz; float r = length(d.xy*vec2(1.0, 0.72));
        if (r < uBend.w && d.z > -uBend.w) { float push = (uBend.w - r)*uBendAmt; p.x += sign(d.x + 0.0001)*push*0.75; p.z += push*0.35; }
      }
      vec4 v = uView*vec4(p, 1.0);
      float depth = -v.z, size = uSize*(0.8 + 0.4*h11(col*9.1 + uSeed));
      float px = size*uProj[1][1]*uRes.y*0.5/max(depth, 0.1);
      float coc = min(abs(depth - uFocus)/max(depth, 0.6)*uAperture*uRes.y/1080.0, 34.0);
      float full = px + coc*2.0;
      float alpha = uBright*pow(1.0 - row/uRows, 1.7)*exp(-pow(depth*uFog, 2.0))*smoothstep(0.8, 3.0, depth)*pow(px/full, 0.9);
      if (uClearR.x > 0.0) { vec3 e = (p - uClear)/uClearR; if (p.z > uClear.z - uClearR.z && dot(e.xy, e.xy) < 1.0) alpha *= smoothstep(0.55, 1.0, length(e.xy))*0.9 + 0.06; }
      ${quad}
      vec4 cp = uProj*v;
      if (y > uTop || y < uBottom || alpha < 0.005 || depth < 0.2 || (uFront > -500.0 && z > uFront)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      cp.xy += (q - 0.5)*vec2(full)/uRes*2.0*cp.w;
      float lead = step(row, 0.5);
      vCol = mix(uInk, uHead, lead)*alpha*(1.0 + 0.8*lead) + lampLight(p, vec3(0.0), 1.0)*(0.35 + 0.65*alpha)*0.55*smoothstep(0.02, 0.10, alpha)*pow(px/full, 0.9);   // code hanging near a lamp catches it
      float swap = floor(uTime*(0.3 + 2.2*h11(col + row*7.7)) + h11(row + col*2.3)*4.0);
      vId = h11(col*4.4 + row*1.7) < uRupee ? 26.0 : codeId(h11(col*13.7 + row*3.9 + swap*17.3));
      vQ = (vec2(q.x, 1.0 - q.y) - 0.5)*(full/px) + 0.5;
      vPx = px; vSoft = coc*1.4;
      gl_Position = cp;
    }`, `${W.GLSL}
    in vec2 vQ; in vec3 vCol; in float vId, vPx, vSoft; out vec4 o;
    void main() {
      o = vec4(vCol*glyph(vQ, vId, vPx, vSoft)*(1.0 - smoothstep(0.50, 0.70, length(vQ - 0.5))), 0.0);
    }`);
  function rain(cam, o) {
    additive(true);
    rainProg.use({ uView: cam.view, uProj: cam.proj, uRes: cam.res, uBox: o.box, uTop: o.top, uBottom: o.bottom, uRows: o.rows ?? 22, uSize: o.size ?? 0.3,
      uSpeed: o.speed ?? 3, uInk: o.ink, uHead: o.head, uBright: o.bright ?? 1, uRupee: o.rupee ?? 0, uFocus: o.focus ?? 14, uAperture: o.aperture ?? 9,
      uFog: o.fog ?? 0.018, uAisle: o.aisle ?? 0, uSeed: o.seed ?? 1, uLanes: o.lanes ?? 0, uBend: o.bend || [0, 0, 0, 1], uBendAmt: o.bendAmt ?? 0,
      uClear: o.clear || [0, 0, 0], uClearR: o.clearR || [0, 0, 0], uTime: o.time, uFront: o.front ?? -1000, uAtlas: W.atlas });
    gl.bindVertexArray(emptyVao);
    const n = Math.round(o.cols*cam.quality)*(o.rows ?? 22);
    if (n > 0) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  /* ---------- the city: concrete, steel, glass, screens. Everything solid is one instanced box ---------- */
  // one box = C centre, H half size, M [seed, kind, cell width, cell height], E [colour, amount], R [yaw, pitch]
  // kinds: 0 concrete, 1 facade (cells are windows; E = tint, tone), 2 steel, 3 light (E = colour, strength),
  //        5 painted plaster (E = its colour, depth), 4.75 copper and brass (the same), 6 the same with ribs: shutters, tin, tanks; 1.25 a facade whose windows have grilles; 20+n: board n of the signs (E = paint, how lit)
  //        10+n: steel whose front shows picture n (E = tint, how much of it is written)
  const BOX = [['aC', 3], ['aH', 3], ['aM', 4], ['aE', 4], ['aR', 2]];
  const AIR = `
    uniform vec3 uEye, uHaze, uSun; uniform vec4 uAir;           // uAir: density, how fast it thins with height, spread of the glow, its floor
    vec3 hazeCol(vec3 d) { return uHaze*(uAir.w + (1.0 - uAir.w)*pow(max(dot(d, uSun), 0.0), uAir.z))*exp(-max(d.y, 0.0)*2.2); }
    float hazeAmt(vec3 d, float far) { float k = d.y*uAir.y; k = abs(k) < 1e-5 ? 1e-5 : k; return 1.0 - exp(-uAir.x*exp(-max(uEye.y, 0.0)*uAir.y)*(1.0 - exp(-clamp(far*k, -30.0, 30.0)))/k); }`;
  const NOISE = `
    uniform sampler2D uGrit;
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return textureLod(uGrit, (i + f + 0.5)/256.0, 0.0).r; }`;
  const cityVS = `
    uniform mat4 uVP; uniform float uLean, uRound; uniform vec3 uEye; in vec3 aC, aH; in vec4 aM, aE; in vec2 aR;
    out vec3 vW; out vec2 vUv; flat out vec2 vSize; flat out vec4 vM, vE; flat out int vFace; flat out vec3 vN, vT, vB, vC;
    void main() {
      float cy = cos(aR.x), sy = sin(aR.x), cx = cos(aR.y), sx = sin(aR.y);
      mat3 r = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy)*mat3(1, 0, 0, 0, cx, sx, 0, -sx, cx);
      vec3 seen = (uEye - aC)*r;                                // where we stand, as the box sees it: only the three faces turned to us are drawn
      int f = gl_VertexID/6, k = gl_VertexID - f*6;
      if (uRound < 0.5) f = f*2 + (seen[f == 0 ? 2 : f == 1 ? 0 : 1] < 0.0 ? 1 : 0);
      vec2 q = vec2(k == 1 || k == 2 || k == 4 ? 1.0 : 0.0, k == 2 || k == 4 || k == 5 ? 1.0 : 0.0);
      vec3 n = f == 0 ? vec3(0, 0, 1) : f == 1 ? vec3(0, 0, -1) : f == 2 ? vec3(1, 0, 0) : f == 3 ? vec3(-1, 0, 0) : f == 4 ? vec3(0, 1, 0) : vec3(0, -1, 0);
      vec3 u = f == 0 ? vec3(1, 0, 0) : f == 1 ? vec3(-1, 0, 0) : f == 2 ? vec3(0, 0, -1) : f == 3 ? vec3(0, 0, 1) : vec3(1, 0, 0), v = cross(n, u);
      vSize = 2.0*vec2(dot(abs(u), aH), dot(abs(v), aH));
      vUv = q*vSize;
      vec3 p = n*aH + (u*(q.x*2.0 - 1.0) + v*(q.y*2.0 - 1.0))*aH;
      if (uRound > 0.5) {                                      // the same instance as a ten-sided drum standing in the box: tanks, dishes, wheels, pots
        int half_ = int(uRound); float STEP = 3.14159/float(half_);          // uRound: how many sides face us, 5 or 3
        if (f < half_) {
          float a = (floor(atan(seen.z*aH.x, seen.x*aH.z)/STEP + 0.5) + float(f) - floor(float(half_)*0.5))*STEP; n = vec3(cos(a), 0.0, sin(a)); u = vec3(n.z, 0.0, -n.x); v = vec3(0.0, 1.0, 0.0); float r = a - (q.x - 0.5)*STEP;
          p = vec3(cos(r), q.y*2.0 - 1.0, sin(r))*aH; vSize = vec2(6.2832*aH.x, 2.0*aH.y); vUv = vec2(aH.x*STEP*(float(f) + q.x), q.y*vSize.y); f = 2;
        } else {
          int i = gl_VertexID - half_*6, c = i - i/3*3; float r = -float(i/3 + max(c - 1, 0))*STEP; n = vec3(0.0, 1.0, 0.0); u = vec3(1.0, 0.0, 0.0); v = vec3(0.0, 0.0, -1.0);
          p = (c == 0 ? vec3(0.0, 1.0, 0.0) : vec3(cos(r), 1.0, sin(r)))*aH; vSize = 2.0*aH.xz; vUv = p.xz + aH.xz; f = 4;
        }
      }
      vW = aC + r*p; vN = r*n; vT = r*u; vB = r*v; vC = aC; vM = aM; vE = aE; vFace = f;
      if (uLean > 0.0 && abs(vW.x) > 11.0) vW.x -= sign(vW.x)*min(uLean*pow(max(vW.y - 7.0, 0.0)*0.01, 1.6), abs(vW.x) - 3.0);      // ruko.1: the towers lean in over the street
      gl_Position = uVP*vec4(vW, 1.0);
    }`, cityFS = `${W.HASH}${W.LAMPS}${NOISE}${AIR}
    uniform sampler2D uPics, uWord; uniform mat4 uWordVP; uniform vec4 uWordK; uniform vec3 uWordAt, uBeat;   // the word: K = on, how far the light has spread, how dark the rest has gone
    float PLAY = 0.0;
    uniform vec3 uPane, uAmb, uKeyD, uKeyC, uScreen, uStreet, uWarmC, uHerC; uniform vec4 uHer; uniform int uCount, uRough; uniform float uLit[5]; uniform float uVary, uFront, uOff, uRows, uOcc, uWarm, uWarmZ, uPlay, uTime, uFlash, uGlass;
    in vec3 vW; in vec2 vUv; flat in vec2 vSize; flat in vec4 vM, vE; flat in int vFace; flat in vec3 vN, vT, vB, vC; out vec4 o;
    float bar(float x, float w, float a, float b) {               // a row of openings, averaged over one pixel
      float d = b - a, p = x - w*0.5, r = x + w*0.5;
      return (floor(r)*d + clamp(fract(r) - a, 0.0, d) - floor(p)*d - clamp(fract(p) - a, 0.0, d))/w;
    }
    const mat2 TURN = mat2(0.80, 0.60, -0.60, 0.80);                // turned, so the noise never lines up with the walls
    vec4 pic(float n, vec2 q) { return textureGrad(uPics, (vec2(mod(n, 4.0), floor(n/4.0)) + clamp(vec2(q.x, 1.0 - q.y), 0.004, 0.996))/vec2(4.0, 3.0), dFdx(q)/vec2(4.0, 3.0), dFdy(q)/vec2(4.0, 3.0)); }
    /** the last picture: is this place inside the word, as the last camera sees it? x: how lit, y: how much of the city's own light is left */
    vec2 spell(vec3 w, float h) {
      vec4 p = uWordVP*vec4(w, 1.0); if (p.w < 1.0) return vec2(0.0, 1.0);
      vec2 q = p.xy/p.w*vec2(0.5, -0.5) + 0.5, m = q == clamp(q, 0.0, 1.0) ? textureLod(uWord, q, 0.0).rg : vec2(0.0, 0.35);
      float d = distance(w, uWordAt)*(0.65 + 0.7*h);
      // a wave of lamps runs out from her window; it passes everyone, and stays where the word is
      float stays = smoothstep(0.35, 0.65, m.r), here = smoothstep(d, d*1.12 + 1.5, uWordK.y);
      return vec2(here*max(stays, 0.8*(1.0 - smoothstep(d*3.0 + 40.0, d*7.0 + 140.0, uWordK.y))), mix(1.0, m.g, uWordK.z));
    }
    vec2 cellSize() { return vFace == 4 ? vec2(2.4) : vM.zw; }
    /** the light of window id: rgb its colour, a how bright; the whole city shares one flicker */
    vec4 window(vec2 id) {
      if (uCount >= 0 && abs(vM.x - uHer.x) < 0.001) { float bit = mod(floor(uLit[int(id.y*0.5)]/exp2(id.x + 10.0*mod(id.y, 2.0))), 2.0); return vFace == 0 && bit > 0.5 ? vec4(uWarmC, 0.9) : vec4(0.115, 0.134, 0.146, 0.99); }   // a hundred windows; twenty to a number
      float h = h21(id + vM.x*17.3), g = h21(id*1.7 + vM.x*5.1 + 40.0);
      if (uHer.w > 0.0 && abs(vM.x - uHer.x) < 0.001 && vFace == 0 && distance(id, uHer.yz) < 0.1) return vec4(uHerC, 1.0);
      vec2 word = vec2(0.0, 1.0);
      if (uWordK.x > 0.0) {
        vec2 c = cellSize(); word = spell(vW + vT*((id.x + 0.5)*c.x - vUv.x) + vB*((id.y + 0.5)*c.y - vUv.y), g);
        if (word.x > 0.01 && h > (vFace == 4 ? 0.30 : 0.07)) { PLAY = uPlay*(1.0 - word.x); return vec4(mix(uWarmC, uWarmC*vec3(1.0, 1.18, 1.5), h3(id)*h3(id))*(0.35 + 0.95*g)*(vFace == 4 ? 0.62 : 1.0), word.x*0.98); }
        if (vFace == 4) return vec4(0.0);
      }
      float passed = smoothstep(uFront - 3.0, uFront + 3.0, vC.z + (g - 0.5)*34.0), flash = uFlash*passed*exp(-max(vC.z + (g - 0.5)*34.0 - uFront, 0.0)*0.022);
      float off = step(fract(vM.x*0.6180)*0.72 + g*0.28, uOff); if (vFace == 0 && id.y >= uRows) off = 1.0;
      if (vC.z > uWarmZ && h3(id) < uWarm) PLAY = 0.0; if (vC.z > uWarmZ && h3(id) < uWarm) return vec4(uWarmC, (0.55 + 0.45*g)*passed);
      return vec4(uScreen*(1.0 + 1.6*flash), step(h, uOcc)*(0.25 + 0.75*g*g)*(1.0 - uVary*(0.25 + 0.75*fract(vM.x*0.7548)))*passed*(1.0 - off)*word.y*(1.0 - uBeat.y*(0.5 - 0.5*cos(6.2832*(uBeat.x + (1.0 - uBeat.z)*fract(vM.x*0.371) + vC.z*0.0022)))));   // beat: phase, depth, and how far the towers have fallen into step
    }
    void main() {
      vec3 glowing = vec3(0.0);
      vec3 v = vW - uEye; float far = length(v); v /= far;
      vec2 fw = max(fwidth(vUv), 1e-4);
      float kind = vM.y, tone = kind > 0.5 && kind < 1.5 ? vE.a : 1.0, fine = uRough > 0 ? 0.0 : 1.0 - smoothstep(0.04, 0.35, max(fw.x, fw.y)), seed = vM.x*3.7 + float(vFace);
      vec3 n = vN, col; bool steel = kind > 1.5 && (kind < 4.5 || (kind > 7.0 && kind < 19.5)), paint = kind > 4.5 && kind < 7.0, metal = kind > 4.7 && kind < 4.8;
      if (kind > 2.5 && kind < 3.5) {                              // a light: its own colour, a little softer toward its rim
        o = vec4(mix(hazeCol(v), vE.rgb*vE.a, exp(-uAir.x*far*0.8)), 0.95); return;
      }
      // ---- the surface: stains that ran down for years, pour lines, chipped and paler edges
      vec2 at = vUv + seed*7.0;
      bool plain = (steel || paint) && fw.x > 0.045 && kind < 9.5;            // a railing or a wet shirt far down the street: no need to look closely
      float big = plain ? 0.5 : vn(at*0.11), coarse = smoothstep(0.35, 0.95, max(fw.x, fw.y)), mid = plain || coarse > 0.99 ? 0.5 : mix(vn(TURN*at*0.9), 0.5, coarse), small = fine > 0.01 ? mix(0.5, vn(TURN*at.yx*7.0), fine) : 0.5;
      vec2 e = min(vUv, vSize - vUv); float edge = min(e.x, e.y);
      float run = plain || coarse > 0.99 ? 0.5 : mix(vn(vec2(at.x*1.7, at.y*0.06)), 0.5, coarse), low = exp(-vUv.y*0.25);
      if (steel) {
        float brush = fine > 0.01 ? mix(0.5, vn(vec2(at.x*3.0, at.y*46.0)), fine) : 0.5;
        col = vec3(0.052, 0.058, 0.062)*(0.55 + 0.5*mid + 0.4*brush);
        col += vec3(0.10, 0.11, 0.115)*smoothstep(0.03, 0.0, edge + 0.02*small)*step(fw.x, 0.03);
      } else {
        col = vec3(0.118, 0.122, 0.124)*(0.35 + 0.55*big + 0.38*mid + 0.30*small)*(0.55 + 0.75*run);
        vec2 g = vec2(vUv.x/2.4, vUv.y/1.2), l = abs(fract(g + 0.5) - 0.5)*vec2(2.4, 1.2);
        float joint = max(smoothstep(0.035, 0.012, l.x), smoothstep(0.028, 0.010, l.y))*fine;
        vec2 hole = (fract(g*vec2(1.0, 0.5)) - vec2(0.25, 0.5))*2.4;                                      // the marks the moulds left
        joint = max(joint, smoothstep(0.055, 0.035, length(hole))*0.8*fine);
        col *= 1.0 - 0.55*joint;
        col += vec3(0.075, 0.078, 0.080)*smoothstep(0.16, 0.0, edge + 0.22*(small - 0.35) + 0.1*(mid - 0.5))*smoothstep(0.5, 0.05, fw.x);
        col *= (1.0 - 0.35*low*mid);
        float hgt = mix(0.5, small, fine)*0.5 + mid*0.25;
        if (fine > 0.3 && fw.x < 0.1) n = normalize(n - (vT*(vn(TURN*(at.yx + vec2(0.0, 0.05))*7.0) - small) + vB*(vn(TURN*(at.yx + vec2(0.05, 0.0))*7.0) - small))*0.30*(1.0 - smoothstep(0.015, 0.10, max(fw.x, fw.y))));
      }
      col *= tone;
      if (paint) col *= vE.rgb*vE.a; else if (kind < 1.5) col *= vE.rgb;
      if (kind > 5.5 && kind < 7.0) col *= mix(0.80, 0.42 + 0.76*abs(fract(vUv.y/0.13) - 0.5)*2.0, 1.0 - smoothstep(0.02, 0.08, fw.y));
      if (kind > 19.5) {                                        // a painted board, with the light of its own tube on it
        float n = kind - 20.0, t = 0.0; vec2 q = vUv/vSize;
        if (vFace == 0) t = textureGrad(uPics, (vec2(mod(floor(n/4.0), 4.0), 2.0) + vec2(q.x, (mod(n, 4.0) + 1.0 - q.y)*0.25))/vec2(4.0, 3.0), dFdx(q)/vec2(4.0, 12.0), dFdy(q)/vec2(4.0, 12.0)).r;
        col = mix(col*vE.rgb*1.6, vec3(0.16, 0.15, 0.13), t); glowing = vE.a*mix(vE.rgb*0.16, vec3(0.95, 0.90, 0.78), t)*(vFace == 0 ? 0.55 + 0.45*q.y : 0.0);
      }
      vec3 albedo = col;
      // ---- light: a trace of sky, the street of windows, one key, the lamps
      vec3 lit = uAmb*(0.55 + 0.45*n.y) + uStreet*exp(-max(vW.y, 0.0)*0.016)*(1.0 - 0.6*abs(n.z)) + uKeyC*max(dot(n, uKeyD), 0.0);
      vec3 lamps = lampLight(vW, n, 0.12), refl = reflect(v, n);
      col = albedo*(lit + lamps*6.0) + glowing;
      if (metal) { col = col*0.42 + albedo*lamps*2.4*smoothstep(0.05, 0.0, edge); }                 // copper and brass: dark in the flat, bright along the edges and where a lamp is mirrored
      if (steel || metal) for (int i = 0; i < 3; i++) if (uLamp[i].w > 0.0) {
        vec3 l = uLamp[i].xyz - vW; float d2 = dot(l, l), f = 1.0/(1.0 + d2/(uLamp[i].w*uLamp[i].w));
        col += uLampC[i]*f*f*(0.9*pow(max(dot(refl, l/sqrt(d2)), 0.0), metal ? 14.0 : 40.0) + 0.05*pow(max(dot(refl, l/sqrt(d2)), 0.0), 5.0))*(metal ? vE.rgb*(0.28 + 0.36*mid) : vec3(1.0));
      }
      if (uKeyC.g > 0.0) col += uKeyC*(steel ? 0.5 : 0.04)*pow(max(dot(refl, uKeyD), 0.0), steel ? 30.0 : 6.0);
      // ---- windows
      if (kind > 0.5 && kind < 1.5 && (vFace < 4 || (vFace == 4 && uWordK.x > 0.0))) {
        PLAY = uPlay; vec2 cs = cellSize(), g = vUv/cs, w = fw/cs, id = floor(g), q = fract(g);
        const vec2 A = vec2(0.17, 0.20), B = vec2(0.83, 0.86);
        float cov = clamp(bar(g.x, w.x, A.x, B.x)*bar(g.y, w.y, A.y, B.y), 0.0, 1.0), blend = smoothstep(mix(0.45, 0.12, uWordK.w), mix(1.3, 0.45, uWordK.w), max(w.x, w.y));      // climbing fast, small windows melt into their mean, or they would flicker
        if (vFace == 4) cov *= spell(vW, 0.5).x;                       // up here a roof only has lights when the word needs them
        float near = vFace == 4 ? 0.0 : smoothstep(0.075, 0.035, max(w.x, w.y));       // close enough to see into
        if (cov > 0.0 || near > 0.0) {                         // the bare wall between two far windows needs none of this
        vec4 li = window(id);
        vec3 mean = uScreen*uOcc*0.38*(1.0 - uVary*(0.25 + 0.75*fract(vM.x*0.7548)))*smoothstep(uFront - 17.0, uFront + 17.0, vC.z)*(1.0 - smoothstep(0.0, 1.0, (uOff - fract(vM.x*0.618)*0.72)/0.28));
        mean = mix(mean, uWarmC*0.75, max(uWarm, 0.0)*step(uWarmZ, vC.z));
        if (uWordK.x > 0.0 && blend > 0.0) { vec2 s = spell(vW, 0.5); mean = mix(vFace == 4 ? vec3(0.0) : mean*s.y, uWarmC*0.95, s.x); }
        vec3 glass = vec3(0.010, 0.013, 0.014) + hazeCol(refl)*0.35 + li.rgb*li.a*0.85 + uPane*(1.0 - li.a);
        if (near > 0.0 && uRough == 0) {
          vec3 r = vec3(dot(v, vT), dot(v, vB), -dot(v, vN)); r.z = max(r.z, 0.02);
          vec2 m = (q)*vM.zw, in_ = m + r.xy/r.z*0.45, a = A*vM.zw, b = B*vM.zw;       // the opening is set back in the wall
          vec3 room;
          if (in_.x < a.x || in_.x > b.x || in_.y < a.y || in_.y > b.y) {
            float deep = in_.x < a.x || in_.x > b.x ? 0.6 : in_.y < a.y ? 1.25 : 0.35;                      // jamb, sill, head
            room = albedo*(lit*0.35 + li.rgb*li.a*1.7*deep);
          } else if (uHer.w > 1.5 && li.a == 1.0 && li.rgb == uHerC) discard;
          else {
            vec2 c = (in_ - a)/(b - a);                             // the far wall of the room, with the reel thrown across it
            vec3 p = vec3(in_, 0.0); float tz = mix(3.4, 0.55, PLAY)/r.z;
            vec2 hit = in_ + r.xy*tz, rm = (hit - a + 0.55*(1.0 - PLAY))/(b - a + 1.1*(1.0 - PLAY));
            float inside = step(0.0, rm.x)*step(rm.x, 1.0)*step(0.0, rm.y)*step(rm.y, 1.0);
            vec4 reel = pic(0.0, clamp(rm + vec2(0.012*sin(uTime*2.1 + 0.0), 0.0), 0.0, 1.0));
            float bars = step(abs(rm.y - 0.245), 0.050*(0.12 + abs(sin(floor(rm.x*34.0)*1.9 + uTime*9.0)*sin(floor(rm.x*34.0)*0.7 - uTime*5.3)))*smoothstep(0.5, 0.30, abs(rm.x - 0.5)))*step(fract(rm.x*34.0), 0.55);
            vec3 play = mix(vec3(0.42)*exp(-dot(rm - vec2(0.5, 0.55), rm - vec2(0.5, 0.55))*1.6), reel.rgb*1.15 + bars*0.9*step(0.17, rm.y), PLAY);
            vec3 wall = mix(vec3(0.16 + 0.22*exp(-abs(rm.y - 0.5)*2.0))*mix(1.0, 0.5, PLAY), play, inside);
            vec3 idle = vec3(0.10, 0.10, 0.10);
            room = mix(li.rgb, vec3(dot(li.rgb, vec3(0.3, 0.6, 0.1))), 0.30)*(0.25 + 0.75*li.a)*step(0.01, li.a)*mix(1.5, 1.05, PLAY)*wall + vec3(0.006, 0.008, 0.009) + uPane*(1.0 - li.a)*(0.80 + 0.35*c.y);
            float thin = max(0.014, 0.75*fw.x/(b.x - a.x)), bar_ = smoothstep(thin*1.3, thin*0.7, abs(c.x - 0.5))*0.014/thin; room *= 1.0 - 0.92*bar_*(1.0 - PLAY);      // the frame of the window; those that play have one pane
            room += hazeCol(refl)*0.25*uGlass + vec3(0.5, 0.62, 0.6)*0.012*smoothstep(0.35, 0.65, vn(at*0.4 + refl.xy*3.0));
          }
          vec3 wide = mix(col, glass, cov);
          if (kind > 1.1) room *= 1.0 - mix(0.94, 0.30, smoothstep(0.014, 0.045, max(fw.x, fw.y)))*max(smoothstep(0.014, 0.045, max(fw.x, fw.y)), max(smoothstep(0.030, 0.018, abs(fract(m.x/0.22) - 0.5)*0.22), smoothstep(0.034, 0.022, abs(fract(m.y/0.62) - 0.5)*0.62)));      // the grille; from far off only the shade it casts, or it would crawl
          float open = step(A.x, q.x)*step(q.x, B.x)*step(A.y, q.y)*step(q.y, B.y);
          float sill = smoothstep(0.0, 0.14, A.y*vM.w - m.y)*exp(-max(A.y*vM.w - m.y, 0.0)*1.2)*step(A.x - 0.02, q.x)*step(q.x, B.x + 0.02);
          vec3 closeUp = mix(col + albedo*li.rgb*li.a*0.5*sill, room, open);
          col = mix(wide, closeUp, near);
        } else col = mix(col, mix(glass, vec3(0.010, 0.013, 0.014) + mean*0.85, blend), cov);
      } }
      if (kind > 9.5 && kind < 19.5 && vFace == 0) {                                 // a screen: dark glass in a steel rim
        vec2 rim = vec2(min(0.05*min(vSize.x, vSize.y), 0.06)), q = (vUv - rim)/(vSize - 2.0*rim);
        if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
          vec4 p = pic(kind - 10.0, q);
          float line = 1.0 - q.y, shown = smoothstep(vE.a + 0.002, vE.a - 0.006, line), on = min(1.0, vE.a*20.0);
          col = vec3(0.006, 0.008, 0.009) + hazeCol(refl)*0.2 + lamps*0.01 + vE.rgb*(p.rgb*shown + 0.030*on*(1.0 - 0.5*length(q - 0.5)));
          col += vE.rgb*0.7*step(abs(line - vE.a - 0.012), 0.010)*step(q.x, 0.06)*step(vE.a, 0.98)*step(0.001, vE.a);
        }
      }
      float a = hazeAmt(v, far);
      col = mix(col, hazeCol(v), a);
      o = vec4(col, 0.15 + 0.10*float(vFace) + 0.12*fract(vM.x*0.37));
    }`.replace('vec4 window(vec2 id) {', 'float h3(vec2 p) { return h21(p*2.3 + vM.x*9.7 + 11.0); }\n    vec4 window(vec2 id) {');
  // a shader that can cut holes makes the GPU shade what is hidden, so only the wall with her window uses it
  const cityProg = W.program(cityVS, cityFS.replace('discard', 'room = vec3(0.0)')), holeProg = W.program(cityVS, cityFS);
  // the same walls without the insides of the rooms and without the last picture: ready in a third of the time, so the first picture need not wait
  const quickProg = W.program(cityVS, cityFS.replace('discard', 'room = vec3(0.0)').replace('if (near > 0.0 && uRough == 0) {', 'if (false) {').replaceAll('uWordK.x > 0.0', 'false'));
  quickProg.spare = true;
  const wall = () => { if (W.hurry && !cityProg.done()) return quickProg; W.hurry = false; return cityProg; };
  const boxMesh = W.mesh(cityProg, BOX, { divisor: 1 });
  const blank = W.texture(1, 1, { data: new Uint8Array(4) }), NONE = M.id();
  /** solids that never change; `drums` are the same instances drawn as ten-sided drums */
  const keepBoxes = (data, drums) => ({ parts: chunks(data), drums: drums?.length ? chunks(drums) : null });
  /** solids in the order they were laid down, 48 at a time, each lot with the space it fills: what the camera cannot see is never sent */
  const LOT = 48, STRIDE = 16;
  function chunks(data) {
    const all = new Float32Array(data), n = all.length/STRIDE, buf = gl.createBuffer(), lots = [];
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    for (let from = 0; from < n; from += LOT) {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], count = Math.min(LOT, n - from);
      for (let i = from*STRIDE; i < (from + count)*STRIDE; i += STRIDE) { const turned = all[i + 14] || all[i + 15], r = turned ? Math.hypot(all[i + 3], all[i + 4], all[i + 5]) : 0; for (let k = 0; k < 3; k++) { const h = turned ? r : all[i + 3 + k]; b[k] = Math.min(b[k], all[i + k] - h); b[k + 3] = Math.max(b[k + 3], all[i + k] + h); } }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      let off = from*STRIDE*4; for (const [name, size] of BOX) { const loc = cityProg.a[name]; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, STRIDE*4, off); gl.vertexAttribDivisor(loc, 1); off += size*4; }
      lots.push({ b, count, vao });
    }
    gl.bindVertexArray(null);
    return lots;
  }
  const planes = new Float32Array(24);
  /** draws the lots inside the view, neighbours in one go */
  function drawLots(lots, vp, lean, verts) {
    for (let i = 0; i < 6; i++) { const row = i >> 1, sign = i & 1 ? -1 : 1; for (let k = 0; k < 4; k++) planes[i*4 + k] = vp[k*4 + 3] + sign*vp[k*4 + row]; }
    const seen = b => { const x0 = lean && b[0] > 11 ? 3 : b[0], x1 = lean && b[3] < -11 ? -3 : b[3];
      for (let i = 0; i < 24; i += 4) if (planes[i]*(planes[i] > 0 ? x1 : x0) + planes[i + 1]*(planes[i + 1] > 0 ? b[4] : b[1]) + planes[i + 2]*(planes[i + 2] > 0 ? b[5] : b[2]) + planes[i + 3] < 0) return false; return true; };
    for (let i = 0; i < lots.length; i++) { if (!seen(lots[i].b)) continue; const first = lots[i]; let n = first.count; while (i + 1 < lots.length && seen(lots[i + 1].b)) n += lots[++i].count; gl.bindVertexArray(first.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, verts, n); }
  }
  /** how the air and the light of this scene are; every solid, the sky and the ground share it */
  const air = o => ({ uHaze: o.haze || [0.02, 0.03, 0.028], uSun: M.norm(o.sun || [0, 0.02, -1]), uAir: [o.fog ?? 0.004, o.thin ?? 0.012, o.spread ?? 6, o.floor ?? 0.25] });
  function boxes(cam, data, o) {
    const live = Array.isArray(data);
    if (live && !data.length) return;
    solidState();
    if (live) boxMesh.update(data);
    gl.enable(gl.CULL_FACE); gl.cullFace(cam.flip ? gl.FRONT : gl.BACK);
    const cityLast = o.her?.[3] > 1.5 ? holeProg : wall();
    cityLast.use({ ...air(o), uVP: cam.vp, uEye: cam.eye, uPics: pictures(), uWord: o.word?.map || blank, uWordVP: o.word?.vp || NONE, uWordK: o.word ? [1, o.word.reach, o.word.dim, o.word.melt || 0] : [0, 0, 0, 0], uWordAt: o.word?.at || [0, 0, 0], uLean: o.lean ?? 0, uBeat: o.beat || [0, 0, 1], uPane: o.pane || [0, 0, 0], uAmb: o.amb || [0.05, 0.06, 0.06], uKeyD: M.norm(o.key || [-0.4, 0.5, 0.6]), uKeyC: o.keyC || [0, 0, 0], uScreen: o.screen || [0, 0, 0],
      uStreet: o.street || [0, 0, 0], uWarmC: o.warmC || [1.0, 0.62, 0.27], uHerC: o.herC || [1.0, 0.62, 0.27], uHer: o.her || [0, 0, 0, 0], uVary: o.vary ?? 0, uFront: o.front ?? -1e5, uOff: o.off ?? -1, uRows: o.rows ?? 1e5, uOcc: o.occ ?? 0.8,
      uWarm: o.warm ?? -1, uWarmZ: o.warmZ ?? -1e5, uCount: o.lit ? 1 : -1, uLit: o.lit || [0, 0, 0, 0, 0], uPlay: o.play ?? 0, uTime: o.time ?? 0, uFlash: o.flash ?? 0, uGlass: o.glass ?? 1, uRough: cam.flip || W.lite.on && cityLast !== holeProg ? 1 : 0 });
    const run = drum => { cityLast.set({ uRound: drum }); };
    if (o.drums) { run(5); boxMesh.instanced(60, gl.TRIANGLES); gl.disable(gl.CULL_FACE); return; }
    run(0); if (live) boxMesh.instanced(18, gl.TRIANGLES); else drawLots(data.parts, cam.vp, o.lean > 0, 18);
    if (data.drums) { run(o.far ? 3 : 5); drawLots(data.drums, cam.vp, o.lean > 0, o.far ? 36 : 60); }
    gl.disable(gl.CULL_FACE);
  }

  /* ---------- the sky: nothing but the same haze, thinning to black ---------- */
  const skyProg = W.program(W.farVS, `${AIR}${NOISE}
    uniform vec4 uLens; uniform vec3 uR, uU, uF; in vec2 vUv; out vec4 o;
    void main() {
      vec2 p = (vUv*2.0 - 1.0 + uLens.xy)*uLens.zw; vec3 d = normalize(uF + uR*p.x + uU*p.y);
      float cloud = 0.72 + 0.56*vn(d.xy*vec2(5.0, 9.0) + 3.0);
      o = vec4(hazeCol(d)*hazeAmt(d, 4000.0)*cloud, 0.0);
    }`);
  function sky(cam, o) {
    const v = cam.view, p = cam.proj;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.BLEND);
    skyProg.use({ ...air(o), uEye: cam.eye, uLens: [p[8], p[9], 1/p[0], 1/p[5]], uR: [v[0], v[4], v[8]], uU: [v[1], v[5], v[9]], uF: [-v[2], -v[6], -v[10]] });
    W.fullscreen();
    gl.depthMask(true); gl.depthFunc(gl.LESS);
  }

  /* ---------- the wet ground: a real mirror picture, dragged into streaks and broken by dry patches ---------- */
  let glassy = null;
  /** draw(cam) once upside down into a small picture; ground() then lays it on the floor at height y */
  const kept = new Map();                                    // the small pictures of the warm-up do not disturb the real ones
  function mirror(S, y, draw) {
    const cam = S.cam, few = W.lite.on, w = few ? 2 : Math.max(2, Math.round(cam.res[0]*0.4)), h = few ? 2 : Math.max(2, Math.round(cam.res[1]*0.4)), use = S.warming ? 1 : 0;
    glassy = kept.get(use);
    if (!glassy || glassy.w !== w || glassy.h !== h) { glassy?.dispose(); glassy = W.target(w, h, { depth: true }); kept.set(use, glassy); }
    if (few) return void S.bind();
    glassy.bind();
    gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const flip = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2*y, 0, 1]), view = M.mul(cam.view, flip);
    draw({ ...cam, view, vp: M.mul(cam.proj, view), eye: [cam.eye[0], 2*y - cam.eye[1], cam.eye[2]], res: [w, h], flip: true });
    S.bind();
  }
  const groundProg = W.program(`
    uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uGround; out vec3 vW;
    void main() { ${quad} vec2 p = (q*2.0 - 1.0)*uGround.y; vW = vec3(uEye.x + p.x, uGround.x, uEye.z + p.y); gl_Position = uVP*vec4(vW, 1.0); }`, `${W.HASH}${W.LAMPS}${NOISE}${AIR}
    uniform sampler2D uMirror; uniform vec2 uRes; uniform vec4 uGround, uRoad; uniform vec3 uAmb; uniform float uTime, uWet, uDry;
    in vec3 vW; out vec4 o;
    void main() {
      vec3 v = vW - uEye; float far = length(v); v /= far;
      vec2 p = vW.xz; float fine = 1.0 - smoothstep(0.03, 0.4, max(fwidth(p.x), fwidth(p.y)*0.4));
      float big = vn(p*0.13 + 5.0), mid = vn(p*0.55), small = mix(0.5, vn(p*6.0), fine), wet = smoothstep(0.30, 0.62, big*0.62 + mid*0.38 + uWet);
      vec2 tilt = (vec2(vn(p*3.1), vn(p*3.1 + 90.0)) - 0.5)*fine;
      vec2 uv = gl_FragCoord.xy/uRes;
      float rough = mix(0.050, 0.010, wet), k = 1.0/(1.0 + far*0.035);
      uv += tilt*vec2(0.012, 0.05)*(0.35 + 0.65*(1.0 - wet))*(0.4 + k);
      vec3 r = vec3(0.0); float sum = 0.0;
      if (uDry > 0.5) { r = hazeCol(normalize(vec3(v.x, 0.35*abs(v.y), v.z)))*(0.55 + 0.45*mid); sum = 1.0; }      // the light level: the wet road mirrors only the glow of the air
      else for (int i = 0; i < 6; i++) {                                 // what it mirrors, dragged toward us as wet stone does
        float s = (float(i) + h21(gl_FragCoord.xy))/6.0, w = exp(-s*2.6);
        r += texture(uMirror, uv + vec2((h21(gl_FragCoord.yx + float(i)*7.0) - 0.5)*rough*0.35, (s - 0.25)*rough*4.0)).rgb*w; sum += w;
      }
      r /= sum;
      float graze = 0.06 + 0.94*pow(1.0 - clamp(-v.y, 0.0, 1.0), 4.0);
      vec3 albedo = vec3(0.050, 0.053, 0.055)*(0.45 + 0.5*mid + 0.5*small)*mix(1.25, 0.55, wet);
      float seam = 0.0;
      if (uRoad.x > 0.0) { vec2 g = abs(fract(p/uRoad.xy + 0.5) - 0.5)*uRoad.xy; seam = max(smoothstep(0.05, 0.02, g.x), smoothstep(0.05, 0.02, g.y))*fine; }
      vec3 col = albedo*(uAmb + lampLight(vW, vec3(0.0, 1.0, 0.0), 0.0)*6.0)*(1.0 - 0.6*seam) + r*graze*mix(0.35, 1.0, wet)*(1.0 - 0.7*seam);
      for (int i = 0; i < 3; i++) if (uLamp[i].w > 0.0) {            // the lamps themselves, as long streaks
        vec3 l = uLamp[i].xyz - vW, n = normalize(vec3(tilt.x*0.5, 1.0, tilt.y*0.5)), h = normalize(normalize(l) - v); float d2 = dot(l, l), f = 1.0/(1.0 + d2/(uLamp[i].w*uLamp[i].w*4.0));
        col += uLampC[i]*f*pow(max(dot(n, h), 0.0), mix(60.0, 260.0, wet))*0.16*wet;
      }
      col = mix(col, hazeCol(v), hazeAmt(v, far));
      o = vec4(col, 0.05);
    }`);
  function ground(cam, o) {
    solidState();
    groundProg.use({ ...air(o), uVP: cam.vp, uEye: cam.eye, uGround: [o.y ?? 0, o.size ?? 1600, 0, 0], uMirror: glassy.tex[0], uRes: cam.res, uAmb: o.amb || [0.05, 0.06, 0.06], uRoad: o.road || [0, 0, 0, 0], uTime: 0, uWet: o.wet ?? 0, uDry: W.lite.on ? 1 : 0 });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- the wire: a hot core, a soft glow, and a pulse that runs along it ---------- */
  const wireProg = W.program(`
    uniform mat4 uVP; uniform vec2 uRes; uniform float uPx;
    in vec3 aA, aB; in vec4 aC; in vec2 aS; out vec4 vC; out float vD, vH; out vec3 vW; noperspective out float vK;
    void main() {
      vec4 a = uVP*vec4(aA, 1.0), b = uVP*vec4(aB, 1.0); vec3 A = aA, B = aB;
      if (a.w < 0.3 && b.w < 0.3) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (a.w < 0.3) { float k = (0.3 - a.w)/(b.w - a.w); a = mix(a, b, k); A = mix(A, B, k); }
      if (b.w < 0.3) { float k = (0.3 - b.w)/(a.w - b.w); b = mix(b, a, k); B = mix(B, A, k); }
      vec2 d = normalize((b.xy/b.w - a.xy/a.w)*uRes + vec2(1e-4, 0.0));
      float side = float(gl_VertexID & 1)*2.0 - 1.0; bool first = gl_VertexID < 2;
      vec4 p = first ? a : b; vW = first ? A : B;
      float core = max(aS.x*uPx/p.w, 0.9*uRes.y/1080.0), wide = core*9.0 + 3.0;
      p.xy += vec2(-d.y, d.x)*side*wide*2.0/uRes*p.w;
      vC = aC; vD = side*wide; vH = core; vK = 0.0; gl_Position = p;
    }`.replace('; noperspective out float vK', '').replace(' vK = 0.0;', ''), `${AIR}
    uniform vec4 uPulse; uniform vec3 uAlong, uPulseC; in vec4 vC; in float vD, vH; in vec3 vW; out vec4 o;
    void main() {
      vec3 v = vW - uEye; float far = length(v), x = abs(vD)/vH, s = dot(vW, uAlong) - uPulse.x;      // ahead of the pulse: s > 0
      float beat = uPulse.y*(s > 0.0 ? exp(-s*s*0.5) : exp(s*uPulse.z)), lit = uPulse.w > 0.5 ? smoothstep(1.0, -1.0, s) : 1.0;
      vec3 c = vC.rgb*vC.a*lit + uPulseC*beat;
      float shape = smoothstep(1.35, 0.75, x) + (0.20*exp(-x*0.9) + 0.05*exp(-x*0.3))*smoothstep(9.0, 6.0, x);
      o = vec4(c*shape*exp(-uAir.x*far*0.35), 0.0);
    }`);
  const wireMesh = W.mesh(wireProg, [['aA', 3], ['aB', 3], ['aC', 4], ['aS', 2]], { divisor: 1 });
  /** data: [a, b, colour, strength, half thickness, 0]...; pulse: { at, k, tail, lights } measured along `along` */
  function wire(cam, data, o, pulse = {}) {
    if (!data.length) return;
    additive(true);
    wireMesh.update(data);
    wireProg.use({ ...air(o), uEye: cam.eye, uVP: cam.vp, uRes: cam.res, uPx: cam.res[1]*0.5*cam.proj[5], uAlong: pulse.along || [0, 0, -1], uPulse: [pulse.at ?? -1e5, pulse.k ?? 0, pulse.tail ?? 0.12, pulse.lights ? 1 : 0], uPulseC: pulse.colour || [0.8, 1.0, 0.85] });
    wireMesh.instanced();
  }

  /* ---------- flat pictures: two bare trees, a neem and a peepal, painted once ---------- */
  const treePics = W.lazy(() => {
    const c = document.createElement('canvas'); c.width = 4096; c.height = 1024;
    const g = c.getContext('2d'), rnd = n => { const x = Math.sin(n*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
    let n = 0; g.strokeStyle = '#fff'; g.lineCap = 'round';
    const limb = (x, y, a, len, wide, deep) => {
      const x2 = x + Math.cos(a)*len, y2 = y - Math.sin(a)*len, bend = (rnd(n++) - 0.5)*len*0.35;
      g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2)/2 + bend, (y + y2)/2, x2, y2); g.stroke();
      if (deep <= 0) return;
      const kids = 2 + (rnd(n++) > 0.55);
      for (let i = 0; i < kids; i++) limb(x2, y2, a + (i - (kids - 1)/2)*0.62 + (rnd(n++) - 0.5)*0.5, len*(0.66 + 0.2*rnd(n++)), wide*0.62, deep - 1);
    };
    [[512, 1.52, 11], [1536, 1.62, 47]].forEach(([x, a, seed]) => { n = seed; limb(x, 1024, a, 235, 34, 8); });
    [[2560, 1.56, 83, 5200, 9, 16], [3584, 1.50, 131, 2600, 17, 15]].forEach(([x, a, seed, leaves, long, wide]) => {
      n = seed; limb(x, 1024, a, 205, 44, 6);
      g.fillStyle = '#fff';                                     // the crown: clumps of leaves, with sky between them
      for (let i = 0; i < leaves; i++) { const c = Math.floor(rnd(i*3 + seed)*26), ca = rnd(c + seed*7)*6.283, cr = Math.sqrt(rnd(c + seed*9)), cx = x + Math.cos(ca)*cr*330, cy = 395 + Math.sin(ca)*cr*250, b = rnd(i*5 + seed)*6.283, r = Math.pow(rnd(i*7 + seed), 0.6)*118;
        g.beginPath(); g.ellipse(cx + Math.cos(b)*r, cy + Math.sin(b)*r*0.8, long, wide*0.55, rnd(i*11)*6.283, 0, 7); g.fill(); }
    });
    return W.texture(4096, 1024, { data: c, mips: true });
  });
  const cardProg = W.program(`
    uniform mat4 uVP; uniform vec3 uRight; in vec3 aP; in vec3 aS; out vec2 vQ; out vec3 vW; flat out float vI;
    void main() { ${quad} vQ = q; vI = aS.z; vW = aP + uRight*(q.x - 0.5)*aS.x + vec3(0.0, q.y*aS.y, 0.0); gl_Position = uVP*vec4(vW, 1.0); }`, `${W.LAMPS}${AIR}
    uniform sampler2D uTex; in vec2 vQ; in vec3 vW; flat in float vI; out vec4 o;
    void main() {
      vec2 uv = vec2((vI + vQ.x)*0.25, 1.0 - vQ.y);
      if (texture(uTex, uv).a < 0.35) discard;
      vec3 v = vW - uEye; float far = length(v); v /= far;
      o = vec4(mix(vec3(0.004) + lampLight(vW, vec3(0.0, 0.0, 1.0), 0.8)*0.10, hazeCol(v), hazeAmt(v, far)), 0.5);
    }`);
  const cardMesh = W.mesh(cardProg, [['aP', 3], ['aS', 3]], { divisor: 1 });
  function trees(cam, data, o) {                               // [x, y, z, width, height, which]
    if (W.bare) return;                                       // the very first picture is dark: its trees may come a moment later
    solidState();
    cardMesh.update(data);
    cardProg.use({ ...air(o), uEye: cam.eye, uVP: cam.vp, uRight: [cam.view[0], 0, cam.view[8]], uTex: treePics() });
    cardMesh.instanced();
  }

  /* ---------- what the screens show: eight pictures, painted once ---------- */
  const pictures = W.lazy(() => {
    const N = 512, c = document.createElement('canvas'); c.width = N*4; c.height = N*3;
    const g = c.getContext('2d'), say = window.WORLD_WORDS, rnd = n => { const x = Math.sin(n*127.1 + 311.7)*43758.5453; return x - Math.floor(x); };
    const MONO = 'Consolas, "SF Mono", Menlo, monospace', SANS = '"Public Sans", "Segoe UI", sans-serif';
    const cell = (i, draw) => { g.save(); g.translate((i % 4)*N, Math.floor(i/4)*N); g.beginPath(); g.rect(0, 0, N, N); g.clip(); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = '#fff'; draw(); g.restore(); };
    cell(0, () => {                                             // the reel: someone speaking, with nothing where a person would be
      const back = g.createRadialGradient(N/2, N*0.40, 30, N/2, N*0.40, N*0.62);
      back.addColorStop(0, '#d8dcda'); back.addColorStop(0.45, '#7d8481'); back.addColorStop(1, '#1c1f1e');
      g.fillStyle = back; g.fillRect(0, 0, N, N);
      g.fillStyle = '#050606'; g.beginPath(); g.ellipse(N/2, N*0.375, N*0.098, N*0.130, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(N*0.44, N*0.46); g.lineTo(N*0.44, N*0.545); g.bezierCurveTo(N*0.36, N*0.575, N*0.235, N*0.58, N*0.205, N*0.80); g.lineTo(N*0.795, N*0.80);
      g.bezierCurveTo(N*0.765, N*0.58, N*0.64, N*0.575, N*0.56, N*0.545); g.lineTo(N*0.56, N*0.46); g.fill();
      const low = g.createLinearGradient(0, N*0.60, 0, N*0.74); low.addColorStop(0, '#05060600'); low.addColorStop(1, '#050606'); g.fillStyle = low; g.fillRect(0, N*0.60, N, N*0.4);
      g.fillStyle = '#e8ece9'; g.textAlign = 'center'; g.font = `700 31px ${SANS}`; g.fillText(say.phone.reel.caption, N/2, N*0.925);
    });
    cell(1, () => {                                             // cases.1: the reported line, over and over
      g.font = `600 27px ${MONO}`; g.textBaseline = 'top';
      for (let r = 0; r < 15; r++) { g.globalAlpha = 0.72 + 0.28*rnd(r); g.fillText(say.loop.trim(), 16, 14 + r*33, N - 30); }
    });
    cell(2, () => {                                             // cases.2: the task, a chip seen from above
      g.lineWidth = 2; g.globalAlpha = 0.85; g.strokeRect(34, 34, 444, 444);
      for (let i = 0; i < 26; i++) { const x = 50 + 60*Math.floor(rnd(i)*7), y = 50 + 60*Math.floor(rnd(i + 40)*7), w = 24 + 60*Math.floor(rnd(i + 80)*2), h = 24 + 60*Math.floor(rnd(i + 90)*2); g.globalAlpha = 0.25 + 0.5*rnd(i + 5); rnd(i + 9) > 0.5 ? g.fillRect(x, y, w, h) : g.strokeRect(x, y, w, h); }
      g.globalAlpha = 0.6;
      for (let i = 0; i < 40; i++) { let x = 40 + 12*Math.floor(rnd(i + 200)*36), y = 40 + 12*Math.floor(rnd(i + 240)*36); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { k % 2 ? x += (rnd(i*5 + k) - 0.5)*220 : y += (rnd(i*7 + k) - 0.5)*220; x = Math.max(40, Math.min(472, x)); y = Math.max(40, Math.min(472, y)); g.lineTo(x, y); } g.stroke(); }
    });
    const script = (x, y, w, seed) => { g.beginPath(); for (let k = 0; k <= w; k += 3) { const a = k*0.21 + seed; const gap = Math.sin(k*0.035 + seed*3) > 0.86; const yy = y + Math.sin(a*1.9 + Math.sin(a*0.7)*2)*(5 + 5*rnd(Math.floor(k/16) + seed)); k && !gap ? g.lineTo(x + k, yy) : g.moveTo(x + k, yy); } g.stroke(); };
    cell(3, () => { g.lineWidth = 3; g.lineCap = 'round'; [0, 1, 2, 3, 5, 6, 7, 8, 10, 11].forEach((r, i) => { g.globalAlpha = 0.8; script(90 + (r % 2)*26, 62 + r*36, 230 + 110*rnd(i + 3), i*4.1 + 1); }); });   // verses in no language
    cell(4, () => {                                             // music
      for (let s = 0; s < 4; s++) { g.globalAlpha = 0.55; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(36, 60 + s*112 + k*13); g.lineTo(476, 60 + s*112 + k*13); g.stroke(); }
        g.globalAlpha = 1; for (let k = 0; k < 9; k++) { const x = 70 + k*45 + 8*rnd(k + s*9), y = 60 + s*112 + 6.5*Math.floor(rnd(k*3 + s*17)*9), up = y > 86 + s*112 ? -1 : 1; g.beginPath(); g.ellipse(x, y, 9, 6.5, -0.4, 0, 7); g.fill(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - up*8, y); g.lineTo(x - up*8, y + up*40); g.stroke(); } }
    });
    cell(5, () => {                                             // the small models: rows of dots joined to dots
      const at = (l, i, n) => [80 + l*117, 256 + (i - (n - 1)/2)*62], L = [4, 6, 6, 3];
      g.lineWidth = 1.4; g.globalAlpha = 0.4;
      L.forEach((n, l) => { if (l) for (let i = 0; i < n; i++) for (let j = 0; j < L[l - 1]; j++) { g.beginPath(); g.moveTo(...at(l - 1, j, L[l - 1])); g.lineTo(...at(l, i, n)); g.stroke(); } });
      g.globalAlpha = 1; L.forEach((n, l) => { for (let i = 0; i < n; i++) { g.beginPath(); g.arc(...at(l, i, n), 11, 0, 7); g.fill(); } });
    });
    cell(6, () => {                                             // cases.3: a switch that has been turned off, and room for its line above it
      g.globalAlpha = 0.16; g.fillRect(0, 0, N, 46); g.globalAlpha = 0.9;
      g.lineWidth = 7; g.beginPath(); g.roundRect(196, 330, 120, 60, 30); g.stroke(); g.beginPath(); g.arc(228, 360, 17, 0, 7); g.fill();
    });
    cell(7, () => {                                             // solution.3: the public wall, rows of it
      for (let r = 0; r < 9; r++) { g.globalAlpha = 0.25; g.fillRect(24, 40 + r*52, 464, 2); g.globalAlpha = 0.8; let x = 24; for (const w of [70, 150, 120, 70]) { g.fillRect(x, 58 + r*52, w*(0.45 + 0.5*rnd(r*9 + w)), 12); x += w + 18; } }
    });
    say.signs.forEach((text, i) => {                            // the third row: the boards of the street, four to a square
      if (i % 4 === 0) cell(8 + i/4, () => {});
      g.save(); g.translate(Math.floor(i/4)*N, N*2 + (i % 4)*N/4); g.beginPath(); g.rect(2, 2, N - 4, N/4 - 4); g.clip(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '400 84px "Tiro Devanagari Hindi", "Nirmala UI", serif'; const k = Math.min(1.35, (N - 60)/g.measureText(text).width); g.translate(N/2, N/8 + 6); g.scale(k, Math.min(k, 1)); g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillText(text, 0, 0); g.strokeText(text, 0, 0);
      g.restore();
    });
    const t = W.texture(N*4, N*3, { data: c, mips: true }), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  });

  /* ---------- lights ---------- */
  const glowProg = W.program(`
    uniform mat4 uView, uProj; in vec3 aP; in vec4 aC; in float aR; out vec4 vC; out vec2 vU; out float vFlat;
    void main() { ${quad} vU = (q*2.0 - 1.0)*(aC.a < 0.06 ? 0.8 : 1.0); vFlat = aR < 0.0 ? 1.0 : 0.0; vec4 v = uView*vec4(aP, 1.0); v.xy += vU*abs(aR)*3.0*vec2(1.0, 1.0 - 0.7*vFlat); vC = aC; gl_Position = uProj*v; }`, `
    in vec4 vC; in vec2 vU; in float vFlat; out vec4 o;   // a negative radius is light lying on a floor: flat, with no disc in it
    void main() { float d = length(vU)*3.0; o = vec4(vC.rgb*vC.a*mix(smoothstep(1.0, 0.6, d) + 0.34*exp(-d*d*0.7)*smoothstep(3.0, 2.0, d), exp(-d*d*0.8)*smoothstep(3.0, 1.5, d), vFlat), 0.0); }`);
  const glowMesh = W.mesh(glowProg, [['aP', 3], ['aC', 4], ['aR', 1]], { divisor: 1 });
  function glows(cam, data, depth = true) {
    if (!data.length) return;
    additive(depth);
    glowMesh.update(data);
    glowProg.use({ uView: cam.view, uProj: cam.proj });
    glowMesh.instanced();
  }

  /* ---------- gap.1: the money. Tens of thousands of lights, each from its own window to the wire, and away ---------- */
  const floodProg = W.program(`
    uniform mat4 uVP; uniform vec2 uRes; uniform float uTime, uPower, uWireX, uWireY; out vec4 vC; out vec2 vU;
    ${W.HASH}
    vec3 at(float i, float u, vec4 h) {
      float side = h.x < 0.5 ? -1.0 : 1.0, join = min(1.0, u/0.5), e = join*join*(3.0 - 2.0*join), run = max(0.0, u - 0.36)/0.64;
      vec3 from = vec3(side*21.5, 9.0 + 135.0*h.y*h.y, 40.0 - 900.0*pow(h.z, 1.5));
      float a = h.w*6.2832 + u*7.0, r = (1.0 + 6.0*h11(i*1.7))*(1.0 - 0.55*run);
      vec3 to = vec3(uWireX + cos(a)*r, uWireY + sin(a)*r*0.8, from.z);
      return vec3(mix(from.x, to.x, e), mix(from.y, to.y, pow(join, 1.7)) + 9.0*sin(3.1416*join)*(1.0 - join), from.z - 22.0*e - 700.0*run*run);
    }
    void main() {
      float i = float(gl_InstanceID); vec4 h = vec4(h11(i*0.731 + 1.0), h11(i*1.377 + 5.0), h11(i*2.113 + 9.0), h11(i*3.071 + 13.0));
      float life = 3.0 + 2.2*h11(i*0.917 + 3.0), u = fract(uTime/life + h.w), born = uTime - u*life;
      vec4 a = uVP*vec4(at(i, u, h), 1.0), b = uVP*vec4(at(i, max(0.0, u - 0.022 - 0.03*u), h), 1.0);
      if (born < 0.0 || h11(i*4.7) > uPower || a.w < 1.0 || b.w < 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec2 d = (a.xy/a.w - b.xy/b.w)*uRes; float l = length(d); d = l > 0.5 ? d/l : vec2(0.0, 1.0);
      float side = float(gl_VertexID & 1)*2.0 - 1.0, size = clamp(0.16*uRes.y/a.w, 1.1*uRes.y/1080.0, 9.0*uRes.y/1080.0); bool tip = gl_VertexID > 1;
      vec4 p = tip ? a : b; p.xy += (vec2(-d.y, d.x)*side + d*(tip ? 1.0 : -1.0))*size*2.0/uRes*p.w;
      vC = vec4(mix(vec3(0.42, 1.0, 0.67), vec3(0.80, 1.0, 0.88), h11(i*6.1)), (0.35 + 0.65*h.x)*smoothstep(0.0, 0.05, u)*smoothstep(1.0, 0.85, u)*mix(1.0, 0.075, smoothstep(0.30, 0.52, u))); vU = vec2(side, tip ? 1.0 : 0.0); gl_Position = p;
    }`, `in vec4 vC; in vec2 vU; out vec4 o; void main() { o = vec4(vC.rgb*vC.a*exp(-vU.x*vU.x*3.0)*(0.15 + 0.85*vU.y*vU.y), 0.0); }`);
  function flood(cam, { time, power, x, y }) {
    additive(true);
    floodProg.use({ uVP: cam.vp, uRes: cam.res, uTime: time, uPower: power, uWireX: x, uWireY: y });
    gl.bindVertexArray(emptyVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(24000*cam.quality));
  }

  /* ---------- lines ---------- */
  const lineProg = W.program(`
    uniform mat4 uVP; uniform vec2 uRes; uniform float uPx;
    in vec3 aA, aB; in vec4 aC; in float aW; out vec4 vC; out float vD, vH;
    void main() {
      vec4 a = uVP*vec4(aA, 1.0), b = uVP*vec4(aB, 1.0);
      if (a.w < 0.2 && b.w < 0.2) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      if (a.w < 0.2) a = mix(a, b, (0.2 - a.w)/(b.w - a.w));
      if (b.w < 0.2) b = mix(b, a, (0.2 - b.w)/(a.w - b.w));
      vec2 d = normalize((b.xy/b.w - a.xy/a.w)*uRes + vec2(1e-4, 0.0));
      float side = float(gl_VertexID & 1)*2.0 - 1.0;
      vec4 p = gl_VertexID < 2 ? a : b;
      float width = aW >= 0.0 ? aW*uRes.y/1080.0 : -aW*uPx/p.w, half_ = width*0.5 + 1.0;
      p.xy += vec2(-d.y, d.x)*side*half_*2.0/uRes*p.w;
      vC = aC; vD = side*half_; vH = width*0.5; gl_Position = p;
    }`, `in vec4 vC; in float vD, vH; out vec4 o;
    void main() { o = vec4(vC.rgb*vC.a*clamp(vH + 0.5 - abs(vD), 0.0, 1.0), 0.0); }`);
  const lineMesh = W.mesh(lineProg, [['aA', 3], ['aB', 3], ['aC', 4], ['aW', 1]], { divisor: 1 });
  function lines(cam, data, depth = true) {
    if (!data.length) return;
    additive(depth);
    lineMesh.update(data);
    lineProg.use({ uVP: cam.vp, uRes: cam.res, uPx: cam.res[1]*0.5*cam.proj[5] });
    lineMesh.instanced();
  }

  /* ---------- characters placed in space: the sentence, the verses, the records ---------- */
  const textProg = W.program(`
    uniform mat4 uVP; uniform vec2 uRes; uniform float uPx;
    in vec3 aP, aR, aU; in vec4 aC; in float aId; out vec2 vQ; out vec4 vC; out float vId, vPx;
    void main() {
      ${quad}
      vec3 w = aP + aR*(q.x - 0.5) + aU*(q.y - 0.5);
      vQ = vec2(q.x, 1.0 - q.y); vC = aC; vId = aId;
      vec4 c = uVP*vec4(aP, 1.0);
      vPx = length(aU)*uPx/max(c.w, 0.05);
      gl_Position = uVP*vec4(w, 1.0);
    }`, `${W.GLSL}
    in vec2 vQ; in vec4 vC; in float vId, vPx; out vec4 o;
    void main() { o = vec4(vC.rgb*vC.a*glyph(vQ, vId, vPx, 0.0), 0.0); }`);
  const textMesh = W.mesh(textProg, [['aP', 3], ['aR', 3], ['aU', 3], ['aC', 4], ['aId', 1]], { divisor: 1 });
  function glyphs(cam, data, depth = true) {
    if (!data.length) return;
    additive(depth);
    textMesh.update(data);
    textProg.use({ uVP: cam.vp, uRes: cam.res, uPx: cam.res[1]*0.5*cam.proj[5], uAtlas: W.atlas });
    textMesh.instanced();
  }
  const idOf = ch => { const i = W.CHARS.indexOf(ch); return i < 0 ? 95 : i; };

  /* ---------- people: dark against the light they carry ---------- */
  const POSES = 17;
  // the pilot's ten, seen from behind: [shoulders, hem, head, extra]
  const TEN = [[1.0, 1.0, 'short'], [0.82, 1.1, 'bun'], [1.2, 0.95, 'bald'], [0.9, 1.22, 'sari'], [1.08, 1.0, 'cap'], [0.8, 1.08, 'braid'], [1.24, 1.02, 'turban'], [0.9, 0.96, 'short', 'bag'], [1.0, 1.18, 'bun', 'bag'], [1.14, 1.08, 'sari']];
  function figureAtlas() {
    const w = 256, h = 512, c = document.createElement('canvas');
    c.width = w*POSES; c.height = h;
    const g = c.getContext('2d');
    for (let i = 0; i < 4; i++) {
      const ox = i*w + w/2, stride = [26, 9, -24, -6][i], lean = [3, 0, -3, 0][i];
      g.save(); g.translate(ox, 0);
      g.fillStyle = g.strokeStyle = '#fff';
      g.lineCap = 'round'; g.lineJoin = 'round';
      const limb = (pts, width) => { g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
      // head with hair, a neck lost in the collar
      g.beginPath(); g.moveTo(lean - 24, 96); g.bezierCurveTo(lean - 36, 40, lean - 14, 30, lean + 2, 31); g.bezierCurveTo(lean + 30, 32, lean + 34, 64, lean + 24, 96); g.quadraticCurveTo(lean, 110, lean - 24, 96); g.fill();
      limb([[lean, 92], [lean*0.5, 118]], 24);
      // a long coat: sloped shoulders, a waist, a hem that swings with the step
      g.beginPath(); g.moveTo(-16, 112); g.bezierCurveTo(-52, 118, -66, 132, -62, 170); g.bezierCurveTo(-52, 230, -38, 250, -40, 292);
      g.bezierCurveTo(-46, 340, -56 - stride*0.3, 372, -60 - stride*0.45, 398); g.quadraticCurveTo(0, 414, 58 + stride*0.45, 394);
      g.bezierCurveTo(52 + stride*0.3, 366, 42, 336, 38, 292); g.bezierCurveTo(36, 250, 50, 228, 60, 170); g.bezierCurveTo(64, 132, 50, 118, 16, 112); g.fill();
      limb([[-22, 390], [-24 - stride*0.6, 438], [-28 - stride, 492]], 24); limb([[22, 390], [24 + stride*0.5, 438], [26 + stride*0.85, 492]], 24);
      limb([[-28 - stride, 494], [-40 - stride, 498]], 16); limb([[26 + stride*0.85, 494], [39 + stride*0.85, 498]], 16);
      limb([[-52, 146], [-66, 226], [-60 + stride*0.35, 296]], 24);
      // the arm that holds the lantern out to the side, and the lantern
      limb([[50, 142], [76, 214], [98, 236]], 23);
      g.lineWidth = 5; g.beginPath(); g.arc(99, 254, 13, Math.PI, 0); g.stroke();
      g.fillRect(84, 254, 30, 7); g.fillRect(88, 261, 4, 34); g.fillRect(106, 261, 4, 34); g.fillRect(84, 295, 30, 8);
      g.restore();
    }
    // a figure standing still: from behind, or turned to us; the lamp is held out to one side or before the chest
    const still = (i, [wide, hem, head, extra], lamp) => {
      g.save(); g.translate(i*w + w/2, 0);
      g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
      const limb = (pts, width) => { g.lineWidth = width; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x*wide, y) : g.moveTo(x*wide, y)); g.stroke(); };
      const blob = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.3); g.fill(); };
      const foot = Math.min(430, 330*hem);
      limb([[-20, foot - 20], [-22, 492]], 24); limb([[20, foot - 20], [22, 492]], 24); limb([[-22, 494], [-32, 498]], 15); limb([[22, 494], [32, 498]], 15);
      g.beginPath(); g.moveTo(-16*wide, 112); g.bezierCurveTo(-60*wide, 118, -66*wide, 140, -56*wide, 186); g.bezierCurveTo(-44*wide, 250, -38*wide, 270, -44*wide*hem, foot);
      g.quadraticCurveTo(0, foot + 14, 44*wide*hem, foot); g.bezierCurveTo(38*wide, 270, 44*wide, 250, 56*wide, 186); g.bezierCurveTo(66*wide, 140, 60*wide, 118, 16*wide, 112); g.fill();
      g.beginPath(); g.moveTo(-14, 86); g.quadraticCurveTo(-15, 108, -46*wide, 122); g.lineTo(46*wide, 122); g.quadraticCurveTo(15, 108, 14, 86); g.fill();      // the neck runs into the shoulders
      blob(0, 66, 27, 35);
      if (head === 'bun') blob(0, 34, 17, 15);
      if (head === 'bald') blob(0, 62, 25, 33);
      if (head === 'cap') { blob(0, 44, 31, 15); limb([[12, 46], [46, 50]], 11); }
      if (head === 'turban') blob(0, 44, 38, 24);
      if (head === 'braid') { blob(0, 62, 30, 37); blob(2, 98, 19, 20); limb([[2, 96], [5, 150]], 19); limb([[5, 150], [2, 206]], 13); g.beginPath(); g.moveTo(-54*wide, 128); g.bezierCurveTo(-20, 104, 20, 104, 54*wide, 128); g.lineTo(58*wide, 236); g.lineTo(30*wide, 300); g.lineTo(-62*wide, 250); g.fill(); }
      if (head === 'sari') { g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-48, 36, -40, 110, -52*wide, 140); g.lineTo(34*wide, 150); g.bezierCurveTo(30, 90, 40, 34, 0, 28); g.fill(); limb([[30, 140], [-30, 250], [-44, 330]], 26); }
      if (extra === 'bag') { limb([[-30, 122], [40, 262]], 9); blob(46*wide, 278, 26, 30); }
      const lantern = (x, y) => { g.lineWidth = 5; g.beginPath(); g.arc(x, y, 13, Math.PI, 0); g.stroke(); g.fillRect(x - 15, y, 30, 7); g.fillRect(x - 11, y + 7, 4, 34); g.fillRect(x + 7, y + 7, 4, 34); g.fillRect(x - 15, y + 41, 30, 8); };
      if (lamp === 'side') { limb([[-52, 146], [-64, 226], [-58, 296]], 23); limb([[50, 142], [76, 214], [98/wide, 236]], 22); lantern(99, 254); }
      else if (lamp === 'phone') { limb([[-52, 146], [-66, 226], [-58, 300]], 21); limb([[52, 146], [80, 206]], 21); limb([[80, 206], [70, 160]], 17); g.save(); g.translate(62, 146); g.rotate(0.10); g.fillRect(-15, -30, 30, 60); g.restore(); }
      else if (lamp === 'front') { limb([[-52, 146], [-62, 210], [-20, 238]], 23); limb([[52, 146], [62, 210], [20, 238]], 23); lantern(0, 232); }
      else { limb([[-52, 146], [-66, 226], [-60, 300]], 23); limb([[52, 146], [66, 226], [60, 300]], 23); }
      g.restore();
    };
    still(4, [1, 1, 'short'], 'none'); still(5, [1, 1, 'short'], 'front');
    TEN.forEach((who, k) => still(6 + k, who, 'side'));
    // Meera, from behind, in her own colours: the only figure we ever come close to
    g.save(); g.translate(16*w + w/2, 0); g.lineCap = g.lineJoin = 'round';
    const shape = (colour, draw) => { g.fillStyle = colour; g.beginPath(); draw(); g.fill(); }, line = (colour, width, pts) => { g.strokeStyle = colour; g.lineWidth = width; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 4) g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else pts.slice(1).forEach(p => g.lineTo(...p)); g.stroke(); };
    line('#4c5a66', 30, [[-15, 400], [-17, 492]]); line('#4c5a66', 30, [[15, 400], [17, 492]]);
    line('#7c94a4', 21, [[-45, 140], [-62, 190], [-60, 235], [-44, 286]]); line('#8a5c40', 14, [[-46, 280], [-36, 306]]);                                                 // the arm that hangs
    line('#7c94a4', 22, [[45, 140], [62, 176], [66, 206]]); line('#a06c4a', 14, [[66, 206], [74, 184], [64, 160]]); for (const y of [190, 196]) line('#e0b060', 2.5, [[63, y], [79, y - 5]]);      // the arm that holds the phone, two bangles
    shape('#7c94a4', () => { g.moveTo(-13, 110); g.bezierCurveTo(-34, 116, -54, 122, -54, 146); g.bezierCurveTo(-52, 190, -38, 214, -36, 240); g.bezierCurveTo(-40, 300, -52, 350, -58, 412); g.quadraticCurveTo(0, 428, 58, 412); g.bezierCurveTo(52, 350, 40, 300, 36, 240); g.bezierCurveTo(38, 214, 52, 190, 54, 146); g.bezierCurveTo(54, 122, 34, 116, 13, 110); });      // a plain kurta
    line('#64798a', 3, [[-20, 214], [-10, 250], [-14, 300], [-26, 400]]); line('#64798a', 3, [[22, 214], [12, 250], [16, 300], [28, 400]]);
    line('#d8a24c', 17, [[-40, 122], [-22, 146], [18, 146], [38, 121]]); line('#d8a24c', 15, [[-39, 124], [-47, 180], [-42, 240], [-50, 318]]); line('#b8832f', 3, [[-34, 130], [-41, 180], [-36, 240], [-44, 316]]);      // a dupatta over both shoulders
    shape('#8a5c40', () => { g.moveTo(-11, 84); g.lineTo(-13, 118); g.quadraticCurveTo(0, 126, 13, 118); g.lineTo(11, 84); });
    shape('#8a5c40', () => { g.ellipse(27, 72, 5, 9, 0.2, 0, 7); });                                                                  // an ear, turned a little to the screen
    shape('#2c1d17', () => { g.moveTo(4, 27); g.bezierCurveTo(34, 26, 34, 58, 26, 78); g.bezierCurveTo(20, 98, 8, 104, 0, 104); g.bezierCurveTo(-18, 104, -30, 88, -29, 62); g.bezierCurveTo(-28, 36, -14, 27, 4, 27); });
    for (let k = 0; k < 9; k++) line(k % 2 ? '#5a3d2f' : '#432d23', 1.8, [[2 + k*0.8, 29], [-26 + k*5.6, 46], [-23 + k*5, 78], [-3 + k*0.8, 100]]);
    for (let k = 0; k < 11; k++) { const s = 12 - k*0.55; shape(k % 2 ? '#3a261d' : '#523729', () => { g.ellipse(-2 + (k % 2 ? 3 : -3), 104 + k*11.5, s, 9, k % 2 ? 0.55 : -0.55, 0, 7); }); }         // one long plait
    shape('#c0392b', () => { g.ellipse(-2, 233, 7, 5, 0, 0, 7); }); shape('#2c1d17', () => { g.moveTo(-8, 236); g.lineTo(-3, 258); g.lineTo(4, 236); });
    g.save(); g.translate(62, 146); g.rotate(0.10); g.fillStyle = '#20242a'; g.fillRect(-15, -30, 30, 60); g.restore();
    g.restore();
    return W.texture(w*POSES, h, { data: c, mips: true });
  }
  const figures = W.lazy(figureAtlas);
  const figureProg = W.program(`
    uniform mat4 uView, uProj; uniform vec3 uLife; uniform float uUp; in vec3 aP; in float aH, aPose, aLit, aW; out vec2 vQ; out float vPose, vLit;
    void main() { ${quad} vec4 v = uView*vec4(aP, 1.0); v.xy += vec2((q.x - 0.5)*aH*0.5*abs(aW) + uLife.x*sin(uLife.z*0.8 + aPose*2.1)*q.y*q.y, q.y*aH*uUp); vQ = vec2(aW < 0.0 ? 1.0 - q.x : q.x, 1.0 - q.y); vPose = aPose; vLit = aLit; gl_Position = uProj*v; }`, `
    uniform sampler2D uTex; uniform vec3 uRimC, uLife, uSideC; uniform vec2 uSide; in vec2 vQ; in float vPose, vLit; out vec4 o;
    void main() {
      float lift = uLife.y*pow(max(0.0, sin(uLife.z*0.55 + vPose*2.3)), 4.0);          // now and then the lantern is raised
      vec2 uv = vec2((vPose + vQ.x)/17.0, vQ.y + lift*smoothstep(0.72, 0.86, vQ.x));
      if (texture(uTex, uv).a < 0.5) discard;
      // a solid dark shape. What they carry lights only the edge nearest to it; one other light may graze one side
      vec2 lamp = vPose > 15.5 ? vec2(0.74, 0.72) : vPose > 4.5 && vPose < 5.5 ? vec2(0.5, 0.5) : vec2(0.887, 0.46), here = vec2(vQ.x*0.5, 1.0 - vQ.y), to = lamp*vec2(0.5, 1.0) - here;
      float far = length(to), own = 0.0, side = 1.0; to /= max(far, 1e-3);
      for (int i = 1; i <= 4; i++) {                             // how thin the shape is toward each light: a soft edge, not a line
        float r = 0.010*float(i);
        own += 0.25*(1.0 - textureLod(uTex, uv + vec2(to.x*r*2.0/17.0, -to.y*r), 1.5).a);
        side *= 1.0 - textureLod(uTex, uv + vec2(uSide.x*r*2.4/17.0, -uSide.y*r*1.2), 1.0 + float(i)*0.7).a;   // open all the way out: the true outer edge
      }
      float near = vPose > 3.5 && vPose < 4.5 ? 0.0 : exp(-far*far*22.0);
      o = vec4(vec3(0.008, 0.009, 0.010) + uRimC*vLit*near*(own*1.1 + 0.05) + uSideC*side*(0.45 + 0.55*(1.0 - vQ.y)), 1.0);
      if (vPose > 15.5) {                                       // she is seen: the lamp on her left, her phone on the other shoulder, the hair, the arm
        vec3 cloth = pow(texture(uTex, uv).rgb, vec3(1.8)); float x = vQ.x*2.0 - 1.0;
        o.rgb += cloth*(uSideC*(0.16 + 0.75*smoothstep(0.25, -0.35, x)) + uRimC*vLit*(0.80*exp(-far*far*26.0) + 0.12*exp(-far*far*5.0)));
      }
    }`);
  const figureMesh = W.mesh(figureProg, [['aP', 3], ['aH', 1], ['aPose', 1], ['aLit', 1], ['aW', 1]], { divisor: 1 });
  /** data: [x, y, z, tall, pose, own light, width]...; life: sway, lantern lift, time; side, light: where another light grazes them from */
  function people(cam, data, { life = [0, 0, 0], side = [0, 0], light = [0, 0, 0], rim = [1.0, 0.72, 0.42] } = {}) {
    solidState();
    figureMesh.update(data);
    figureProg.use({ uView: cam.view, uProj: cam.proj, uLife: life, uTex: figures(), uRimC: rim, uUp: cam.flip ? -1 : 1, uSide: side, uSideC: light });
    figureMesh.instanced();
  }

  /* ---------- the phone: a slab of glass and dark metal, two units tall, its screen painted once ---------- */
  const PHONE = { w: 0.482, h: 1, d: 0.030, r: 0.125, glass: [0.452, 0.968, 0.098] };   // half sizes; the lit part and its corner
  const SCREEN = [768, 1645];
  function paintScreen(name) {
    const say = window.WORLD_WORDS.phone, [w, h] = SCREEN, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), SANS = '"Public Sans", "Segoe UI", sans-serif', SERIF = 'Gloock, Georgia, serif', WARM = '#ffd9a0', BONE = '#ece8dd', ASH = '#a9a498';
    const round = (x, y, bw, bh, r) => { g.beginPath(); g.roundRect(x, y, bw, bh, r); };
    const put = (text, x, y, size, { font = SANS, weight = 500, colour = BONE, align = 'left', wide = 1e9, lead = 1.25, space = 0 } = {}) => {
      g.font = `${weight} ${size}px ${font}`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'alphabetic'; g.letterSpacing = space + 'px';
      const rows = [''];
      for (const word of text.split(' ')) { const next = (rows[rows.length - 1] + ' ' + word).trim(); if (g.measureText(next).width > wide && rows[rows.length - 1]) rows.push(word); else rows[rows.length - 1] = next; }
      rows.forEach((row, i) => g.fillText(row, x, y + i*size*lead));
      g.letterSpacing = '0px';
      return y + (rows.length - 1)*size*lead;
    };
    const mark = colour => put(say.mark, w/2, h - 52, 38, { weight: 600, align: 'center', colour, space: 1 });
    // a tick, a question or a cross, drawn, so no font can lose it
    const sign = (kind, x, y, r, colour) => {
      g.strokeStyle = colour; g.lineWidth = r*0.24; g.lineCap = g.lineJoin = 'round'; g.beginPath();
      if (kind === 'tick') { g.moveTo(x - r*0.55, y + r*0.05); g.lineTo(x - r*0.12, y + r*0.48); g.lineTo(x + r*0.6, y - r*0.42); }
      if (kind === 'cross') { g.moveTo(x - r*0.45, y - r*0.45); g.lineTo(x + r*0.45, y + r*0.45); g.moveTo(x + r*0.45, y - r*0.45); g.lineTo(x - r*0.45, y + r*0.45); }
      if (kind === 'wait') g.arc(x, y, r*0.5, -1.4, 3.0);
      g.stroke();
      if (kind === 'ask') put('?', x, y + r*0.58, r*1.6, { align: 'center', weight: 700, colour });
    };
    const checks = (y, kinds, step = 122) => say.checks.forEach((text, i) => {
      const kind = kinds[i], colour = kind === 'cross' ? '#ff6a5c' : kind === 'ask' ? '#ffc46b' : kind === 'tick' ? '#9fe3bd' : ASH;
      g.fillStyle = 'rgba(255,255,255,0.055)'; round(48, y + i*step, w - 96, step - 18, 26); g.fill();
      sign(kind, 104, y + i*step + (step - 18)/2, 26, colour);
      put(text, 158, y + i*step + (step - 18)/2 + 14, 41, { colour: kind === 'wait' ? BONE : '#f4f0e6' });
    });
    const head = ground => {
      g.fillStyle = ground; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, w, 196);
      g.fillStyle = WARM; g.beginPath(); g.arc(98, 126, 38, 0, 7); g.fill();
      g.fillStyle = '#17120a'; g.fillRect(84, 106, 9, 40); g.fillRect(103, 106, 9, 40);          // two bars: pause
      put(say.ask.name, 160, 143, 50, { weight: 700, space: 3 });
    };
    if (name === 'reel') {                                     // drawn over the talking face as light, so black is clear
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      const icon = (y, draw) => { g.save(); g.translate(w - 74, y); g.strokeStyle = g.fillStyle = '#e8e6e0'; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; g.beginPath(); draw(); g.stroke(); g.restore(); };
      icon(880, () => { g.moveTo(0, 28); g.bezierCurveTo(-46, -4, -26, -40, 0, -16); g.bezierCurveTo(26, -40, 46, -4, 0, 28); });
      icon(1010, () => { g.roundRect(-30, -26, 60, 44, 14); g.moveTo(-12, 18); g.lineTo(-18, 34); g.lineTo(4, 18); });
      icon(1140, () => { g.moveTo(-30, 22); g.quadraticCurveTo(-22, -12, 12, -12); g.moveTo(-6, -32); g.lineTo(28, -10); g.lineTo(-6, 12); });
      put(say.reel.by, 48, h - 300, 33, { colour: '#c9c5ba' });
      put(say.reel.caption, 48, h - 236, 58, { weight: 700, colour: '#ffffff', wide: w - 210, lead: 1.12 });
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(48, h - 110, w - 96, 6);
      g.fillStyle = '#fff'; g.fillRect(48, h - 110, (w - 96)*0.62, 6); g.beginPath(); g.arc(48 + (w - 96)*0.62, h - 107, 11, 0, 7); g.fill();
      mark('#ffffff');
    }
    if (name === 'ask') {
      head('#0c0e11');
      g.fillStyle = '#20262c'; round(150, 236, w - 198, 520, 34); g.fill();                       // the reel she forwards
      const grad = g.createLinearGradient(0, 260, 0, 620); grad.addColorStop(0, '#39424a'); grad.addColorStop(1, '#12161a');
      g.fillStyle = grad; round(174, 260, w - 246, 366, 22); g.fill();
      g.fillStyle = '#0b0d10'; g.beginPath(); g.ellipse(459, 430, 74, 98, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(459, 640, 168, 122, 0, 3.1416, 0); g.fill();   // no one: only a shape
      g.fillStyle = '#ffffffd9'; g.beginPath(); g.moveTo(436, 404); g.lineTo(436, 470); g.lineTo(492, 437); g.fill();
      put(say.ask.caption, 182, 686, 37, { weight: 600 });
      put(say.ask.from, 182, 732, 28, { colour: ASH });
      g.fillStyle = '#20262c'; round(300, 790, w - 348, 96, 34); g.fill();
      put(say.ask.ask, 334, 852, 40, {});
      checks(960, ['wait', 'wait', 'wait'], 142);
      mark('#ffffff');
    }
    const answer = (ground, colour, [word, why], kinds, size) => {
      head(ground[0]);
      const grad = g.createRadialGradient(w/2, 620, 40, w/2, 620, 900); grad.addColorStop(0, ground[1]); grad.addColorStop(1, ground[0]);
      g.fillStyle = grad; g.fillRect(0, 196, w, h - 196);
      const base = put(word, w/2, word.includes(' ') ? 560 : 640, size, { font: SERIF, weight: 400, colour, align: 'center', wide: w - 60, lead: 1.0 });
      put(why, w/2, base + 108, 48, { align: 'center', colour: '#fff6ea', wide: w - 130, lead: 1.28 });
      checks(1090, kinds, 128);
      mark('#ffffff');
    };
    if (name === 'verified') answer(['#06110c', '#123a28'], '#d9ffe9', say.verified, ['tick', 'tick', 'tick'], 172);
    if (name === 'unverified') answer(['#120d04', '#4a3208'], '#ffdca0', say.unverified, ['tick', 'ask', 'tick'], 196);
    if (name === 'danger') answer(['#2a0304', '#c4140f'], '#fff1ea', say.danger, ['ask', 'ask', 'cross'], 190);
    if (name === 'question' || name === 'yes') {
      head('#0c0e11');
      put(say.question.ask, w/2, 480, 92, { font: SERIF, weight: 400, align: 'center', wide: w - 110, lead: 1.12 });
      [[say.question.yes, 960, name === 'yes'], [say.question.no, 1160, false]].forEach(([text, y, on]) => {
        round(90, y, w - 180, 160, 80); g.fillStyle = on ? '#ffb45e' : 'rgba(255,255,255,0.08)'; g.fill(); g.lineWidth = 5; g.strokeStyle = on ? '#ffb45e' : '#8d887c'; g.stroke();
        put(text, w/2, y + 102, 66, { weight: 700, align: 'center', colour: on ? '#1a0d02' : BONE });
      });
      mark('#ffffff');
    }
    if (name === 'stop') {
      const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#ffd4a4'); grad.addColorStop(1, '#f5ad6c');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      put(say.stop.word, w/2, 660, 268, { weight: 900, colour: '#0d0601', align: 'center', space: -4 });
      put(say.stop.why, w/2, 800, 58, { weight: 700, colour: '#120901', align: 'center', wide: w - 120, lead: 1.25 });
      g.fillStyle = '#140a02'; round(60, 1160, w - 120, 150, 75); g.fill();
      put(say.stop.call, w/2, 1256, 60, { weight: 700, colour: '#ffd08a', align: 'center' });
      g.strokeStyle = '#140a02'; g.lineWidth = 5; round(60, 1344, w - 120, 130, 65); g.stroke();
      put(say.stop.pay, w/2, 1426, 48, { weight: 600, colour: '#140a02', align: 'center' });
      mark('#1d1004');
    }
    const t = W.texture(w, h, { data: c, mips: true }), sharp = gl.getExtension('EXT_texture_filter_anisotropic');
    if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  const SCREENS = ['ask', 'verified', 'unverified', 'danger', 'question', 'yes', 'stop'], painted = new Map(SCREENS.map(name => [name, W.lazy(() => paintScreen(name))]));

  /* ---------- posters: a painted panel of any size standing in the scene, lit by itself and by the lamps ---------- */
  const PAINTED = (() => {
    const say = window.WORLD_WORDS.gap, SANS = '"Public Sans", "Segoe UI", sans-serif', SERIF = 'Gloock, Georgia, serif', made = {};
    const paint = (name, w, h, draw) => { made[name] = W.lazy(() => brush(w, h, draw)); }, brush = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); return W.texture(w, h, { data: c, mips: true }); };
    const put = (g, text, x, y, size, colour, { font = SANS, weight = 600, align = 'left', wide = 1e9 } = {}) => { g.font = `${weight} ${size}px ${font}`; const m = g.measureText(text).width; if (m > wide) g.font = `${weight} ${size*wide/m}px ${font}`; g.fillStyle = colour; g.textAlign = align; g.fillText(text, x, y); };
    const fill = (g, colour, x, y, w, h, r = 0) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
    const someone = (g, x, y, s, colour) => { g.fillStyle = colour; g.beginPath(); g.ellipse(x, y - s*0.42, s*0.27, s*0.34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y + s*0.52, s*0.62, s*0.48, 0, Math.PI, 0); g.fill(); };
    paint('pay', 1024, 768, (g, w, h) => {                     // the payment, as big as a house
      fill(g, '#0d1a16', 0, 0, w, h); fill(g, '#14312a', 0, 0, w, 118); put(g, say.pay.title, 56, 82, 62, '#d9fff0', { weight: 700 }); fill(g, '#7de0b8', w - 104, 38, 44, 44, 22);
      put(g, say.pay.to, w/2, 226, 58, '#ffffff', { align: 'center', wide: w - 110 }); put(g, say.pay.id, w/2, 286, 36, '#8fc7b2', { align: 'center', weight: 500 });
      put(g, say.pay.amount, w/2, 486, 190, '#ffffff', { align: 'center', font: SERIF, weight: 400 }); fill(g, '#64e0ae', 162, 560, w - 324, 116, 58); put(g, say.pay.button, w/2, 638, 58, '#04130d', { align: 'center', weight: 800 });
      put(g, say.pay.mark, w/2, 740, 28, '#8fc7b2', { align: 'center', weight: 500 });
    });
    paint('rule', 1536, 256, (g, w, h) => { fill(g, '#c9d4cf', 0, 0, w, h); fill(g, '#0c1412', 12, 12, w - 24, h - 24); put(g, say.rule[0], 56, 170, 128, '#ffffff', { font: SERIF, weight: 400 }); put(g, say.rule[1], w - 50, 162, 92, '#dff5ea', { align: 'right', weight: 700, wide: w - 620 }); });
    paint('halted', 512, 160, (g, w, h) => { fill(g, '#b8281c', 0, 0, w, h, 14); g.strokeStyle = '#ffe7dc'; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32); put(g, say.halted, w/2, 110, 88, '#fff3ec', { align: 'center', weight: 900 }); });
    paint('chart', 512, 512, (g, w, h) => { fill(g, '#0a1110', 0, 0, w, h); g.strokeStyle = '#38544a'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i*85); g.lineTo(w, i*85); g.stroke(); } let y = 330; for (let i = 0; i < 15; i++) { const n = y + (Math.sin(i*2.7) - 0.25)*52, up = n < y; fill(g, up ? '#5f8f7e' : '#7c4a42', 22 + i*32, Math.min(y, n), 18, Math.abs(n - y) + 6); fill(g, up ? '#5f8f7e' : '#7c4a42', 29 + i*32, Math.min(y, n) - 26, 4, Math.abs(n - y) + 54); y = Math.max(110, Math.min(420, n)); } });
    paint('chat', 512, 1024, (g, w, h) => {                    // an AI chat: a round light, a question, an order to buy
      const back = g.createLinearGradient(0, 0, 0, h); back.addColorStop(0, '#0f5c42'); back.addColorStop(1, '#062a1f'); g.fillStyle = back; g.fillRect(0, 0, w, h);
      fill(g, '#0a3b2b', 0, 0, w, 170); fill(g, '#b9ffe0', 40, 46, 80, 80, 40); fill(g, '#0a3b2b', 62, 68, 36, 36, 18); put(g, say.chat.name, 146, 106, 56, '#ffffff', { weight: 700, wide: w - 176 });
      fill(g, '#1b7f5f', 120, 240, w - 160, 126, 34); put(g, say.chat.ask, 152, 322, 50, '#eafff6', { wide: w - 224 });
      fill(g, '#dcfff0', 40, 430, w - 120, 236, 34); const [a, b] = say.chat.reply.split('. '); put(g, a + '.', 74, 526, 58, '#052218', { weight: 800, wide: w - 190 }); put(g, b, 74, 618, 84, '#052218', { weight: 900, wide: w - 190 });
      for (let i = 0; i < 3; i++) fill(g, '#b9ffe0', 60 + i*46, 740, 26, 26, 13); fill(g, '#0a3b2b', 40, h - 150, w - 80, 96, 48);
    });
    paint('suspects', 1536, 1024, (g, w, h) => {
      fill(g, '#3a2c20', 0, 0, w, h); fill(g, '#1c140e', 0, 0, w, 178); put(g, say.suspects, w/2, 128, 112, '#fff0dc', { align: 'center', font: SERIF, weight: 400 });
      for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { const x = 52 + c*207, y = 214 + r*264, t = ((r*7 + c)*37 % 11 - 5)*0.008; g.save(); g.translate(x + 95, y + 116); g.rotate(t); fill(g, '#e9e0cf', -92, -116, 184, 232, 6); fill(g, '#9fa8a4', -76, -98, 152, 152); g.save(); g.beginPath(); g.rect(-76, -98, 152, 152); g.clip(); someone(g, 0, -4, 92, '#1a1f1d'); g.restore(); fill(g, '#55504a', -76, 70, 118, 12); fill(g, '#55504a', -76, 92, 84, 10); fill(g, '#c23a2a', -9, -124, 18, 18, 9); g.restore();
        if (r*7 + c < 20) { g.strokeStyle = '#a8483a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 95, y); g.lineTo(x + 302 - (c === 6 ? 207 : 0), y + (c === 6 ? 264 : 0)); g.stroke(); } }
    });
    paint('fresh', 512, 720, (g, w, h) => {                    // a card nobody has seen before: a dashed outline where a face would be
      fill(g, '#f3f5ef', 0, 0, w, h, 26); fill(g, '#ffffff', 46, 46, w - 92, 420, 10); g.strokeStyle = '#6e7a75'; g.lineWidth = 9; g.setLineDash([26, 20]); g.beginPath(); g.ellipse(w/2, 196, 74, 92, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(w/2, 460, 158, 138, 0, Math.PI, 0); g.stroke(); g.setLineDash([]);
      put(g, say.fresh, w/2, 560, 66, '#101513', { align: 'center', weight: 800, wide: w - 70 }); fill(g, '#c9cfca', 90, 606, w - 180, 20); fill(g, '#c9cfca', 90, 646, w - 260, 20);
    });
    paint('tag', 320, 180, (g, w, h) => { fill(g, '#ffb03a', 0, 0, w, h, 18); put(g, say.tag, w/2, 132, 118, '#1a0d00', { align: 'center', weight: 900 }); });
    paint('advice', 1024, 640, (g, w, h) => { fill(g, '#070b0a', 0, 0, w, h); fill(g, '#0b1210', 40, 150, w - 80, h - 190, 10); g.strokeStyle = '#2b3a35'; g.lineWidth = 6; g.beginPath(); for (let x = 0; x < 18; x++) g.lineTo(80 + x*50, 430 + (x < 7 ? Math.sin(x*1.3)*70 : 0)); g.stroke(); put(g, say.advice, 60, 108, 82, '#6d7f78', { weight: 700 }); });
    paint('board', 1024, 180, (g, w, h) => { fill(g, '#13201c', 0, 0, w, h); put(g, say.advice, w/2, 128, 116, '#e6f6ee', { align: 'center', font: SERIF, weight: 400 }); });
    paint('online', 512, 160, (g, w, h) => { fill(g, '#0d6b48', 0, 0, w, h, 80); fill(g, '#8dffcb', 52, 50, 60, 60, 30); put(g, say.online, 142, 110, 92, '#ffffff', { weight: 700 }); });
    paint('review', 768, 1000, (g, w, h) => {                 // cases.3 again: the same line, the same switch turned off
      fill(g, '#04110c', 0, 0, w, h); fill(g, '#0d2a20', 0, 0, w, 120); g.font = '500 92px Consolas, "SF Mono", Menlo, monospace'; g.fillStyle = '#d9fff0'; g.textAlign = 'center'; window.WORLD_WORDS.review.forEach((text, i) => g.fillText(text, w/2, 300 + i*112, w - 70));
      g.strokeStyle = g.fillStyle = '#8dffcb'; g.lineWidth = 20; g.beginPath(); g.roundRect(204, 580, 360, 180, 90); g.stroke(); g.beginPath(); g.arc(300, 670, 54, 0, 7); g.fill();
    });
    // the plates on the gates of slide 8, and the one on the breaker
    const plate = (name, text, ground, ink, draw) => paint(name, 512, 512, g => { g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fillStyle = ink; g.fill(); g.beginPath(); g.arc(256, 256, 232, 0, 7); g.fillStyle = ground; g.fill(); g.strokeStyle = g.fillStyle = ink; g.lineWidth = 13; g.lineCap = g.lineJoin = 'round'; draw(g); put(g, text, 256, 432, 84, ink, { align: 'center', weight: 800, wide: 270 }); });
    const [a, b, c, d] = window.WORLD_WORDS.gates;
    plate('gate1', a, '#1b2024', '#e9eef2', g => { g.strokeRect(166, 96, 180, 216); g.lineWidth = 9; for (const y of [140, 176, 212]) { g.beginPath(); g.moveTo(196, y); g.lineTo(316, y); g.stroke(); } g.lineWidth = 11; g.beginPath(); g.moveTo(196, 278); g.bezierCurveTo(220, 236, 236, 300, 258, 262); g.bezierCurveTo(276, 240, 286, 290, 320, 262); g.stroke(); });      // a signed page: the firm answers for its AI
    plate('gate2', b, '#1b2024', '#e9eef2', g => { g.lineWidth = 20; g.beginPath(); g.moveTo(256, 92); g.lineTo(378, 306); g.lineTo(134, 306); g.closePath(); g.stroke(); g.lineWidth = 22; g.beginPath(); g.moveTo(256, 170); g.lineTo(256, 234); g.stroke(); g.beginPath(); g.arc(256, 272, 13, 0, 7); g.fill(); });      // a plain warning: from 2027 it may not be ignored
    plate('gate3', c, '#101314', '#c9c4b6', g => { g.setLineDash([26, 20]); g.strokeRect(166, 96, 180, 210); g.setLineDash([]); g.beginPath(); g.moveTo(206, 268); g.lineTo(330, 118); g.stroke(); });
    plate('gate4', d, '#6a3c0c', '#ffe9c4', g => { g.lineWidth = 34; g.beginPath(); g.moveTo(158, 214); g.lineTo(230, 288); g.lineTo(362, 128); g.stroke(); });
    paint('name', 768, 384, (g, w, h) => { fill(g, '#ffb45e', 0, 0, w, h, 30); fill(g, '#1c1006', 16, 16, w - 32, h - 32, 20); g.font = '400 250px "Tiro Devanagari Hindi", "Nirmala UI", serif'; g.fillStyle = '#ffc67e'; g.textAlign = 'center'; g.fillText(window.WORLD_WORDS.name, w/2, 268); });
    return made;
  })();
  const posterProg = W.program(`
    uniform mat4 uVP; uniform vec3 uAt, uRight, uUp; out vec2 vQ; out vec3 vW;
    void main() { ${quad} vQ = vec2(q.x, 1.0 - q.y); vW = uAt + uRight*(q.x*2.0 - 1.0) + uUp*(q.y*2.0 - 1.0); gl_Position = uVP*vec4(vW, 1.0); }`, `${W.LAMPS}${AIR}
    uniform sampler2D uTex; uniform float uOn, uPaper; uniform vec3 uN, uAmb; in vec2 vQ; in vec3 vW; out vec4 o;
    void main() {
      vec4 t = texture(uTex, vQ); if (t.a < 0.5) discard; vec3 c = pow(t.rgb, vec3(1.6)), v = vW - uEye; float far = length(v); v /= far;
      c = c*uOn + c*uPaper*(uAmb + lampLight(vW, uN, 0.1)*2.0); o = vec4(mix(c, hazeCol(v), hazeAmt(v, far)), 0.33);
    }`);
  /** name: which painting; at: its middle; half: half its width and height; on: its own light; paper: how it takes the light of the lamps */
  function poster(cam, name, at, [w, h], o, { yaw = 0, on = 1, paper = 1 } = {}) {
    solidState(); const c = Math.cos(yaw), s = Math.sin(yaw);
    posterProg.use({ ...air(o), uEye: cam.eye, uVP: cam.vp, uAt: at, uRight: [c*w, 0, -s*w], uUp: [0, h, 0], uN: [s, 0, c], uTex: PAINTED[name](), uOn: on, uPaper: paper, uAmb: o.amb || [0.1, 0.1, 0.1] });
    gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const phoneProg = W.program(`
    uniform mat4 uVP, uModel; uniform vec4 uBulge, uBump; uniform float uLift;
    in vec3 aPos, aNor; in vec2 aPart; out vec3 vL, vN, vW; out vec2 vPart;
    void main() {
      vec3 p = aPos, n = aNor;
      if (aPart.x < 0.5) {                                     // the glass gives way where something leans on it
        vec2 d = (p.xy - uBulge.xy)/uBump.xy, rim = abs(p.xy)/vec2(${PHONE.w}, 1.0);
        float hold = (1.0 - smoothstep(0.86, 1.0, rim.x))*(1.0 - smoothstep(0.93, 1.0, rim.y)), g = exp(-dot(d, d))*hold;
        p.z += uBulge.z*g + uLift;
        n = normalize(vec3(2.0*d/uBump.xy*g*uBulge.z, 1.0));
      }
      vL = p; vPart = aPart; vec4 w = uModel*vec4(p, 1.0); vW = w.xyz; vN = mat3(uModel)*n; gl_Position = uVP*w;
    }`, `${W.HASH}${W.LAMPS}
    uniform sampler2D uA, uB; uniform vec3 uCam, uKey, uTint; uniform vec3 uBack; uniform float uSwap, uOn, uReveal, uMode, uTime, uNoise, uGlassy, uDim, uFogTop; uniform vec4 uCrack;
    in vec3 vL, vN, vW; in vec2 vPart; out vec4 o;
    vec3 room(vec3 r) {                                        // what the glass sees: one long cold window, and the dark
      float a = r.x*0.62 + r.y*0.78;
      return vec3(0.55, 0.72, 0.80)*(smoothstep(0.30, 0.42, a)*smoothstep(0.66, 0.54, a) + 0.45*smoothstep(0.72, 0.76, a)*smoothstep(0.84, 0.80, a))*smoothstep(-0.2, 0.5, r.z) + vec3(0.010, 0.013, 0.015);
    }
    void main() {
      vec3 n = normalize(vN), v = normalize(uCam - vW), r = reflect(-v, n);
      float facing = clamp(dot(n, v), 0.0, 1.0), fres = 0.035 + 0.965*pow(1.0 - facing, 5.0);
      vec3 hv = normalize(uKey + v);
      if (vPart.x > 0.5) {                                     // the frame: dark metal, brushed along its length, and a plain back
        float brush = 0.75 + 0.5*h11(floor(vL.y*420.0)*1.3);
        vec3 col = vec3(0.10, 0.115, 0.125)*(0.10 + 0.8*max(dot(n, uKey), 0.0))*brush + vec3(0.75, 0.86, 0.92)*pow(max(dot(n, hv), 0.0), 26.0)*0.9*brush + room(r)*0.55;
        col += lampLight(vW, n, 0.1)*(0.22 + 0.5*brush*pow(max(dot(n, v), 0.0), 2.0)) + uTint*uOn*0.05*smoothstep(-0.02, 0.03, vL.z);
        o = vec4(uMode > 0.5 ? vec3(0.0) : col*uDim, uMode > 0.5 ? 0.0 : 0.3);
        return;
      }
      vec2 half_ = vec2(${PHONE.glass[0].toFixed(3)}, ${PHONE.glass[1].toFixed(3)}), q = abs(vL.xy) - half_ + ${PHONE.glass[2].toFixed(3)};
      float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${PHONE.glass[2].toFixed(3)}, px = fwidth(d);
      float lit = 1.0 - smoothstep(-px, px*0.5, d);
      vec2 uv = vL.xy/half_*0.5 + 0.5; uv.y = 1.0 - uv.y;
      float tear = uNoise*(h11(floor(uv.y*46.0) + floor(uTime*17.0)*3.1) - 0.5);
      uv.x += tear*0.16*step(0.30, abs(tear));
      float cover = smoothstep(uSwap*1.3 - 0.02, uSwap*1.3 - 0.28, uv.y + 0.0);            // a new screen comes down the glass
      vec3 a = texture(uA, uv, -0.6).rgb, b = texture(uB, uv, -0.6).rgb, s = mix(a, b, uSwap > 0.0 ? cover : 0.0);
      s = pow(s, vec3(1.45));                                                              // to the light the scene works in
      s = mix(texture(uA, vec2(0.02, 0.97)).rgb*0.3, s, 1.0 - smoothstep(uReveal, uReveal + 0.004, uv.y));
      if (uMode < 0.5 && uBack.g > 0.0) {                                                                   // the lit wall behind whoever is talking, and his dark shoulders
        vec2 sh = (vL.xy - vec2(0.0, -0.86))/vec2(0.47, 0.42);
        s += uBack*(uCrack.w > 0.0 ? 0.62 : 0.10 + 0.90*exp(-dot(vL.xy - vec2(0.0, 0.22), vL.xy - vec2(0.0, 0.22))*2.6))*(uCrack.w > 0.0 ? 1.0 : 0.10 + 0.90*smoothstep(0.96, 1.06, length(sh)));
      }
      s += vec3(1.0, 0.85, 0.6)*exp(-pow((uv.y - uSwap*1.3 + 0.14)*16.0, 2.0))*step(0.001, uSwap)*step(uSwap, 0.999)*0.5;
      float snow = h21(floor(vL.xy*190.0) + floor(uTime*21.0)*7.0);
      s = mix(s, vec3(0.55, 0.62, 0.60)*snow*snow, uNoise*0.75);
      s *= (1.0 - 0.16*smoothstep(-0.16, 0.0, d));
      vec3 col = vec3(0.0);
      if (uMode < 0.5) col = s*uOn*lit + vec3(0.004);
      else col = s*uOn*lit;
      // the black eye of its camera
      float eye = length(vL.xy - vec2(0.0, 0.905)) - 0.017;
      if (uMode < 0.5) col = mix(vec3(0.012), col, smoothstep(0.0, px, eye));
      vec3 shine = room(r)*(fres*1.1 + 0.020) + vec3(0.8, 0.9, 1.0)*pow(max(dot(n, hv), 0.0), 220.0)*0.5;
      vec3 warm = lampLight(vW, n, 0.0);
      col += (shine + warm*0.03)*uGlassy;
      if (uMode < 0.5) col += vec3(0.55, 0.65, 0.70)*0.10*smoothstep(0.012, 0.0, abs(d - 0.012));    // the hairline where glass meets metal
      if (uCrack.w > 0.0) {                                    // broken from one point: long splits, and rings between them
        vec2 e = vL.xy - uCrack.xy; float l = length(e), zig = 0.55*abs(fract(l*3.1) - 0.5) + 0.30*abs(fract(l*8.3 + 0.3) - 0.5), an = atan(e.y, e.x)*2.6 + zig, id = floor(an), f = fract(an);
        float reach = uCrack.z*(0.5 + 0.9*h11(id*3.7 + 1.0));
        float line = smoothstep(0.009/max(l, 0.05), 0.0, min(f, 1.0 - f)*0.38)*step(l, reach);
        float ring = smoothstep(0.006, 0.0, abs(l + 0.10*zig - reach*(0.45 + 0.25*h11(id + 9.0))))*step(l, reach);
        col += vec3(0.62, 0.78, 0.80)*max(line, ring*0.6)*uCrack.w*(0.25 + 0.75*h11(id*7.0 + floor(l*14.0)));
      }
      o = vec4(col*uDim*(1.0 - uFogTop*smoothstep(0.50, 1.0, vL.y)), uMode > 0.5 ? 0.0 : 0.3);
    }`);
  const phoneMesh = W.lazy(() => {
    const out = [], { w, h, d, r } = PHONE, e = 0.014, NX = 1, NY = 116;
    const halfAt = (y, hw, hh, rad) => { const over = Math.abs(y) - (hh - rad); return over <= 0 ? hw : hw - rad + Math.sqrt(Math.max(0, rad*rad - over*over)); };
    const flat = (z, nz, part, nx, ny) => {
      const rowY = j => { const t = j/ny*2 - 1; return (h - e)*Math.sign(t)*(1 - Math.pow(1 - Math.abs(t), 1.35)); };      // rows crowd to the round corners
      const at = (i, j) => { const y = rowY(j); return [(i/nx*2 - 1)*halfAt(y, w - e, h - e, r - e), y, z, 0, 0, nz, part, 0]; };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) out.push(...at(i, j), ...at(i + 1, j), ...at(i, j + 1), ...at(i, j + 1), ...at(i + 1, j), ...at(i + 1, j + 1));
    };
    flat(d, 1, 0, NX, NY);
    flat(-d, -1, 2, 4, 40);
    const ring = [];                                           // the outline, then a rounded edge swept round it
    for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, Math.PI/2], [-1, -1, Math.PI], [1, -1, 1.5*Math.PI]])
      for (let k = 0; k <= 12; k++) { const a = a0 + k/12*Math.PI/2; ring.push([sx*(w - r), sy*(h - r), Math.cos(a), Math.sin(a)]); }
    const across = Array.from({ length: 9 }, (_, k) => { const a = (k/8 - 0.5)*Math.PI; return [e*Math.cos(a) + r - e, Math.sin(a)*d, Math.cos(a)*0.9, Math.sin(a)]; });
    const point = (i, k) => { const [cx, cy, nx, ny] = ring[i % ring.length], [rad, z, no, nz] = across[k]; return [cx + nx*rad, cy + ny*rad, z, nx*no, ny*no, nz, 1, 0]; };
    for (let i = 0; i < ring.length; i++) for (let k = 0; k < 8; k++) out.push(...point(i, k), ...point(i + 1, k), ...point(i, k + 1), ...point(i, k + 1), ...point(i + 1, k), ...point(i + 1, k + 1));
    return W.mesh(phoneProg, [['aPos', 3], ['aNor', 3], ['aPart', 2]], { data: out });
  });
  /** mode 'body' draws it whole, 'glass' lays only its reflections and lit marks over what is behind the glass, 'depth' only blocks */
  function phone(cam, o) {
    const mode = o.mode || 'body';
    solidState();
    if (mode === 'glass') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1); }
    if (mode === 'depth') gl.colorMask(false, false, false, false);
    phoneProg.use({ uVP: cam.vp, uModel: o.model, uCam: cam.eye, uKey: o.key, uA: painted.get(o.screen)(), uB: painted.get(o.next || o.screen)(), uSwap: o.swap ?? 0, uOn: o.on ?? 1, uReveal: o.reveal ?? 2,
      uMode: mode === 'glass' ? 1 : 0, uTime: o.time || 0, uNoise: o.noise || 0, uGlassy: o.glassy ?? 1, uDim: o.dim ?? 1, uFogTop: o.fog || 0, uTint: o.tint || [1, 1, 1], uBack: o.back || [0, 0, 0], uCrack: o.crack || [0, 0, 0, 0],
      uBulge: o.bulge || [0, 0, 0, 0], uBump: o.bump || [0.3, 0.3, 0, 0], uLift: o.lift || 0 });
    phoneMesh().draw();
    gl.colorMask(true, true, true, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true);
  }
  /** everything slow to make, one small job at a time, for the quiet moments before it is needed */
  const chores = () => [() => { treePics(); W.bare = false; }, ...W.programs.filter(p => p !== quickProg).map(p => p.begin), () => W.atlas, figures, phoneMesh, ...painted.values(), ...Object.values(PAINTED)];
  const FIRST = [quickProg, skyProg, groundProg, wireProg];   // what the first picture is made with
  return { chores, first: FIRST, boxes, keepBoxes, sky, mirror, ground, wire, flood, trees, phone, poster, rain, glows, lines, glyphs, idOf, people };
};
