// Everything around the Thing: rain in depth, floors and walls of code, lines, lights, glyphs set in space,
// solid shapes, the eye in the sky and the figures. All drawn from arguments; nothing is simulated.
'use strict';
window.WorldSets = function (W, Thing) {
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
    ${W.HASH}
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
      vCol = mix(uInk, uHead, lead)*alpha*(1.0 + 0.8*lead);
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

  /* ---------- floors and walls of code: they can tear, be holed, ripple, flush red and swell ---------- */
  const surfaceProg = W.program(`
    uniform mat4 uVP; uniform vec3 uOrigin, uU, uV; uniform vec4 uPress[4]; uniform float uTearW, uTearLift;
    in vec2 aUv; out vec2 vUv; out vec3 vW;
    void main() {
      vUv = aUv;
      vec3 p = uOrigin + uU*aUv.x + uV*aUv.y, n = normalize(cross(uV, uU));
      for (int i = 0; i < 4; i++) { vec2 d = p.xz - uPress[i].xy; p += n*uPress[i].z*exp(-dot(d, d)/max(uPress[i].w*uPress[i].w, 0.001)); }
      if (uTearW > 0.0) p.y += uTearLift*exp(-max(abs(p.x) - uTearW, 0.0)*0.7);
      vW = p;
      gl_Position = uVP*vec4(p, 1.0);
    }`, `${W.GLSL}
    uniform vec3 uInk, uHeadC, uEdgeC, uCam, uRedC; uniform vec2 uSize; uniform vec4 uHole[4], uRipple; uniform float uUpright;
    uniform float uTime, uCell, uBase, uTrail, uBright, uFog, uEdge, uRed, uTearW, uFront, uCalm, uSeed, uFlow, uGrid, uShift, uAlpha, uShade;
    uniform vec2 uTearZ; uniform vec4 uBreak, uFlash;
    in vec2 vUv; in vec3 vW; out vec4 o;
    float jag(float a) { return h11(floor(a*3.0))*0.6 + h11(floor(a*9.0) + 40.0)*0.4; }
    void main() {
      float rim = 0.0;
      for (int i = 0; i < 4; i++) if (uHole[i].z > 0.0) {          // holes torn through, ragged
        vec2 d = (uUpright > 0.5 ? vW.xy : vW.xz) - uHole[i].xy; float a = atan(d.y, d.x), r = uHole[i].z*(uUpright > 0.5 ? 0.93 + 0.05*sin(a*5.0 + float(i)*2.0) + 0.035*sin(a*11.0 - float(i)) + 0.04*h11(floor(a*23.0) + float(i)*31.0) : 0.75 + 0.5*jag(a + float(i)*2.0)), l = length(d*vec2(1.0, uHole[i].w));
        if (l < r) discard;
        rim = max(rim, exp(-(l - r)*(l - r)*(uUpright > 0.5 ? 60.0 : 14.0)));
      }
      float torn = step(uTearZ.x, vW.z + (jag(vW.x*0.9) - 0.5)*1.2)*step(vW.z + (jag(vW.x*0.9 + 3.0) - 0.5)*1.2, uTearZ.y);
      if (uTearW > 0.0 && torn > 0.5) {                            // the ground torn open along z
        float w = uTearW*(1.0 + 0.0*vW.z) + (jag(vW.z*0.45) - 0.5)*min(uTearW, 1.6);
        float l = abs(vW.x + (jag(vW.z*0.13 + 7.0) - 0.5)*1.4);
        if (l < w) discard;
        rim = max(rim, exp(-(l - w)*(l - w)*9.0));
      }
      vec2 cells = vUv*uSize/uCell + vec2(0.0, uShift);
      vec3 c = code(cells, uTime*uFlow, cellPx(cells), uSeed, 1.0);
      vec3 col = uInk*c.z*(uBase + uTrail*c.x) + uHeadC*c.z*c.y*uTrail*0.9;
      vec2 gline = abs(fract(cells/8.0 - 0.5) - 0.5)*8.0, fw = fwidth(cells);       // faint structure of the world
      col += uInk*uGrid*clamp(max(1.0 - gline.x/max(fw.x*1.6, 1e-4), 1.0 - gline.y/max(fw.y*1.6, 1e-4)), 0.0, 1.0);
      vec2 e = min(vUv, 1.0 - vUv)*uSize; float edge = min(e.x, e.y);
      col += uEdgeC*uEdge*(exp(-edge*edge*500.0) + 0.18*exp(-edge*7.0));
      if (uRipple.w > 0.0) {                                       // a touch: rings spreading, the code stiffening
        float d = length((vUv - uRipple.xy)*uSize), age = uRipple.z;
        float ring = exp(-pow((d - age*3.2)*4.0, 2.0)) + 0.7*exp(-pow((d - age*3.2 + 0.7)*5.0, 2.0));
        col += uEdgeC*uRipple.w*(ring*1.1*exp(-age*1.4) + exp(-d*d*9.0)*exp(-age*3.0)*0.7)*(0.35 + 0.65*c.z);
      }
      col = mix(col, uRedC*(c.z*(0.4 + c.x) + exp(-edge*edge*30.0)*1.2), uRed);
      if (uFlash.z > 0.0) {                                        // refused: the wall burns red where it was touched
        float f = uFlash.z*exp(-pow(length((vUv - uFlash.xy)*uSize)/uFlash.w, 2.0));
        col = mix(col, vec3(1.0, 0.05, 0.03)*(0.10 + c.z*(0.5 + c.x)), min(f, 1.0));
      }
      if (uBreak.z > 0.0) {                                        // the wall taken apart, piece by piece, from one point outward
        vec2 q = vUv*uSize/uBreak.w, id = floor(q), f = fract(q);
        float d = length((id + 0.5)*uBreak.w - uBreak.xy*uSize) + (h21(id + 3.1) - 0.5)*uBreak.w*3.2;
        if (d < uBreak.z) discard;
        float near = exp(-pow((d - uBreak.z)/(uBreak.w*1.8), 2.0));
        float crack = step(min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)), 0.07);
        col = col*(1.0 - 0.5*near) + vec3(1.0, 0.05, 0.03)*near*(crack*1.6 + c.z*0.7);
      }
      col += uInk*rim*1.4 + uHeadC*rim*0.3;
      if (uShade > 0.0) {                                          // swellings catch light and show as shapes
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (n.y < 0.0) n = -n;
        float slope = 1.0 - n.y;
        col = col*(1.0 + uShade*3.0*max(dot(n, normalize(vec3(-0.5, 0.25, 0.83))), 0.0)*slope) + uInk*uShade*pow(slope, 1.5)*0.55;
      }
      if (uFront > -500.0) {                                       // the line of light: behind it the code is calm
        float calm = smoothstep(uFront - 0.6, uFront + 0.6, vW.z)*uCalm;
        col = mix(col, vec3(dot(col, vec3(0.3, 0.6, 0.1)))*0.32, calm);
        col += vec3(0.95, 0.96, 0.90)*(exp(-pow((vW.z - uFront)*5.0, 2.0)) + 0.18*exp(-abs(vW.z - uFront)*0.9))*uCalm;
      }
      o = vec4(col*uBright*exp(-pow(length(vW - uCam)*uFog, 2.0))*uAlpha, uAlpha);
    }`);
  const gridData = [], gridIndex = [];
  {
    const NU = 120, NV = 160;
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) gridData.push(i/NU, j/NV);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j*(NU + 1) + i, b = a + NU + 1; gridIndex.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const gridMesh = W.mesh(surfaceProg, [['aUv', 2]], { data: gridData, index: new Uint32Array(gridIndex) });
  const none = [0, 0, 0, 1], four = list => { const out = new Float32Array(16); (list || []).slice(0, 4).forEach((v, i) => out.set(v, i*4)); for (let i = (list || []).length; i < 4; i++) out.set([0, 0, 0, 1], i*4); return out; };
  /** a plane from origin spanning vectors u and v */
  function surface(cam, o) {
    solidState();
    if ((o.alpha ?? 1) < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    const lu = Math.hypot(...o.u), lv = Math.hypot(...o.v);
    surfaceProg.use({ uVP: cam.vp, uCam: cam.eye, uOrigin: o.origin, uU: o.u, uV: o.v, uSize: [lu, lv], uInk: o.ink, uHeadC: o.head || [0.8, 1, 0.82],
      uEdgeC: o.edgeColour || o.ink, uEdge: o.edge || 0, uRedC: [0.75, 0.02, 0.03], uRed: o.red || 0, uTime: o.time, uCell: o.cell ?? 0.35, uBase: o.base ?? 0.10,
      uTrail: o.trail ?? 0.45, uBright: o.bright ?? 1, uFog: o.fog ?? 0.02, uTearW: o.tear || 0, uTearLift: o.lift || 0, uFront: o.front ?? -1000, uCalm: o.calm ?? 1,
      uSeed: o.seed ?? 2, uFlow: o.flow ?? 1, uShift: o.shift ?? 0, uBreak: o.brk || [0, 0, 0, 1], uFlash: o.flash || [0, 0, 0, 1], uGrid: o.grid ?? 0.05, uAlpha: o.alpha ?? 1, uShade: o.shade ?? 0, uTearZ: o.tearZ || [-1000, 1000], uRipple: o.ripple || [0, 0, 0, 0], uUpright: o.upright ? 1 : 0, uAtlas: W.atlas });
    const holes = four(o.holes), press = four(o.press);
    if (surfaceProg.u.uHole) gl.uniform4fv(surfaceProg.u.uHole.at, holes);
    if (surfaceProg.u.uPress) gl.uniform4fv(surfaceProg.u.uPress.at, press);
    gridMesh.draw();
  }

  /* ---------- the throat: a turning tube of code with the sentence wound round its walls ---------- */
  const tunnelProg = W.program(W.fullVS, `${W.GLSL}
    uniform float uSentence[64]; uniform int uLen; uniform float uAspect, uRoll, uTravel, uTake, uAlpha, uTime, uHeight, uFov;
    uniform vec3 uInk, uHeadC; uniform vec2 uLook;
    in vec2 vUv; out vec4 o;
    const float AROUND = 68.0;
    void main() {
      vec2 p = (vUv*2.0 - 1.0 - uLook)*vec2(uAspect, 1.0)*uFov;
      float c = cos(uRoll), s = sin(uRoll); p = mat2(c, s, -s, c)*p;
      float r = max(length(p), 1e-4), dist = 4.0/r;                     // distance along the tube of radius 4
      float th = atan(p.y, p.x)/6.2831853, th2 = atan(-p.y, -p.x)/6.2831853;
      float z = dist + uTravel;
      float u = th*AROUND, v = -z/0.55;
      float fu = min(fwidth(th), fwidth(th2))*AROUND, fv = fwidth(v);
      float px = 1.0/max(max(fu, fv), 1e-4);
      vec2 cell = floor(vec2(u, v));
      float row = cell.y;
      float words = step(h11(row*1.37 + 5.0), uTake);                   // how much of the wall is the sentence now
      vec2 q = fract(vec2(u, v));
      vec3 col;
      if (words > 0.5) {
        int i = int(mod(cell.x + row*11.0 + AROUND*3.0, float(uLen)));
        float cov = glyph(vec2(q.x*1.16 - 0.08, q.y), uSentence[i], px, 0.0);
        float wave = 0.65 + 0.35*sin(row*0.7 - uTime*2.2);
        col = mix(uInk*1.25, uHeadC, 0.35 + 0.4*uTake)*cov*wave*1.15;
      } else {
        vec3 k = code(vec2(cell.x + q.x, -v*1.0 + q.y*0.0 + q.y), uTime, px, 8.0, 1.2);
        k = code(vec2(u, v), uTime, px, 8.0, 1.2);
        col = uInk*k.z*(0.12 + 0.75*k.x)*(1.0 - 0.6*uTake) + uHeadC*k.z*k.y*0.6;
      }
      // ribs of the throat
      col += uInk*0.10*pow(0.5 + 0.5*sin(z*1.7), 16.0);
      col *= exp(-dist*0.062)*smoothstep(0.6, 3.5, px);
      col += uInk*0.012/(r*r*6.0 + 1.0);
      o = vec4(col*uAlpha, uAlpha);
    }`);
  const sentenceIds = new Float32Array(64);
  function tunnel(cam, o) {
    const text = window.WORLD_WORDS.loop;
    for (let i = 0; i < text.length && i < 64; i++) sentenceIds[i] = idOf(text[i]);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    tunnelProg.use({ uLen: Math.min(64, text.length), uAspect: cam.res[0]/cam.res[1], uRoll: o.roll || 0, uTravel: o.travel, uTake: o.take, uAlpha: o.alpha ?? 1, uTime: o.time,
      uInk: o.ink, uHeadC: [0.82, 1.0, 0.84], uLook: o.look || [0, 0], uFov: o.fov ?? 0.78, uAtlas: W.atlas });
    if (tunnelProg.u.uSentence) gl.uniform1fv(tunnelProg.u.uSentence.at, sentenceIds);
    W.fullscreen();
    gl.depthMask(true);
  }

  /* ---------- lights ---------- */
  const glowProg = W.program(`
    uniform mat4 uView, uProj; in vec3 aP; in vec4 aC; in float aR; out vec4 vC; out vec2 vU; out float vFlat;
    void main() { ${quad} vU = q*2.0 - 1.0; vFlat = aR < 0.0 ? 1.0 : 0.0; vec4 v = uView*vec4(aP, 1.0); v.xy += vU*abs(aR)*3.0*vec2(1.0, 1.0 - 0.7*vFlat); vC = aC; gl_Position = uProj*v; }`, `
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

  /* ---------- solid shapes, written in the same code (pos, normal, cell uv) ---------- */
  function box(out, c, h, { ry = 0, rz = 0, rx = 0, cell = 0.3 } = {}) {
    const m = M.model(c[0], c[1], c[2], { rx, ry, rz });
    const faces = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
      [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
    for (const [n, u, v] of faces) {
      const nn = [m[0]*n[0] + m[4]*n[1] + m[8]*n[2], m[1]*n[0] + m[5]*n[1] + m[9]*n[2], m[2]*n[0] + m[6]*n[1] + m[10]*n[2]];
      const corner = (s, t) => {
        const p = M.point(m, [0, 1, 2].map(k => n[k]*h[k] + u[k]*s*h[k] + v[k]*t*h[k]));
        const w = Math.abs(u[0]*h[0] + u[1]*h[1] + u[2]*h[2]), d = Math.abs(v[0]*h[0] + v[1]*h[1] + v[2]*h[2]);
        out.push(p[0], p[1], p[2], nn[0], nn[1], nn[2], (s + 1)*w/cell, (1 - t)*d/cell);
      };
      corner(-1, -1); corner(1, -1); corner(1, 1); corner(-1, -1); corner(1, 1); corner(-1, 1);
    }
  }
  /** a flat drum: a seal, a pivot */
  function drum(out, c, r, h, axis = [0, 0, 1], cell = 0.2) {
    const a = M.norm(axis), s = M.norm(M.cross(Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], a)), t = M.cross(a, s);
    const at = (ang, rad, k) => [0, 1, 2].map(i => c[i] + (s[i]*Math.cos(ang) + t[i]*Math.sin(ang))*rad + a[i]*k);
    const push = (p, n, u, v) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v);
    for (let i = 0; i < 36; i++) {
      const u = i/36*6.28318, v = (i + 1)/36*6.28318;
      const nu = [0, 1, 2].map(k => s[k]*Math.cos(u) + t[k]*Math.sin(u));
      for (const [ang, k, x, y] of [[u, -h, u, 0], [v, -h, v, 0], [v, h, v, 1], [u, -h, u, 0], [v, h, v, 1], [u, h, u, 1]]) push(at(ang, r, k), nu, x*r/cell, y*2*h/cell);
      for (let ringI = 0; ringI < 3; ringI++) {
        const r0 = r*ringI/3, r1 = r*(ringI + 1)/3;
        const quadPts = [[u, r0], [u, r1], [v, r1], [u, r0], [v, r1], [v, r0]];
        for (const [ang, rad] of quadPts) push(at(ang, rad, h), a, ang*r1/cell, rad/cell);
      }
    }
  }
  const solids = (data, o) => { if (data.length !== 0) Thing.tubes(data, o); };   // a kept mesh has no length

  /* ---------- the eye as wide as the sky ---------- */
  const eyeProg = W.program(`
    uniform mat4 uVP; uniform vec3 uC; uniform vec2 uSize; out vec2 vE;
    void main() { ${quad} vec2 p = q*2.0 - 1.0; vE = p; gl_Position = uVP*vec4(uC + vec3(p*uSize, 0.0), 1.0); }`, `${W.GLSL}
    uniform vec3 uInk; uniform vec2 uGaze, uSize; uniform float uOpen, uTime, uBright, uSplit;
    in vec2 vE; out vec4 o;
    void main() {
      vec2 p = vE*vec2(uSize.x/uSize.y, 1.0);                  // units: half the eye's height
      float aspect = uSize.x/uSize.y, u = p.x/(aspect*0.94);
      float w = max(1.0 - u*u, 0.0);
      float top = w*(0.06 + 0.66*uOpen)*(1.0 - 0.12*u), bottom = -w*(0.04 + 0.46*uOpen) - 0.02*u*u;
      float inside = step(abs(u), 1.0)*smoothstep(0.012, -0.012, p.y - top)*smoothstep(0.012, -0.012, bottom - p.y)*step(0.004, uOpen);
      vec3 col = vec3(0.0);
      // the lids: skin of code, curving, brightest at their edges
      float dTop = p.y - top, dBot = bottom - p.y;
      float lidD = max(dTop, dBot);
      if (inside < 0.5) {
        float curve = p.y > (top + bottom)*0.5 ? p.y - top*1.0 : p.y - bottom;
        vec2 cells = vec2(p.x*(1.0 + 0.12*curve*curve), -curve*1.4 + p.x*p.x*0.02)/0.040;
        vec3 c = code(cells, uTime*0.55, cellPx(cells), 9.0, 0.7);
        float shade = exp(-max(lidD, 0.0)*3.2)*(0.55 + 0.45*w) + 0.05;
        float crease = exp(-pow((dTop - 0.20 - 0.05*w)*18.0, 2.0))*step(0.0, dTop)*w;
        float wet = exp(-max(lidD, 0.0)*70.0)*w;
        col = uInk*c.z*(0.25 + 0.9*c.x)*shade*(1.0 - 0.7*crease) + uInk*(wet*0.9 + crease*0.14) + vec3(0.9, 1.0, 0.9)*c.z*c.y*shade*0.6;
        col *= smoothstep(1.25, 0.75, abs(u))*uSplit;
        col += uInk*exp(-pow(p.y*55.0, 2.0))*(1.0 - smoothstep(0.0, 0.1, uOpen))*uSplit*smoothstep(1.6, 0.2, abs(u))*1.3;   // the horizon splitting
      } else {
        vec2 ic = uGaze;                                       // iris centre
        vec2 d = p - ic; float r = length(d), a = atan(d.y, d.x);
        vec2 cells = vec2(a*16.0, r*26.0 - uTime*1.1);
        vec3 fibres = code(cells, uTime*0.5, max(cellPx(vec2(r*26.0)), 3.0), 4.0, 0.6);
        float iris = smoothstep(0.54, 0.50, r), pupil = smoothstep(0.205, 0.185, r);
        float veins = code(p/0.035, uTime*0.3, cellPx(p/0.035), 6.0, 0.4).z;
        col = uInk*veins*0.050;                                 // the white of the eye is nearly black
        col = mix(col, uInk*(0.07 + fibres.z*(0.25 + 1.1*fibres.x))*(0.45 + 1.0*smoothstep(0.2, 0.5, r))*(1.0 - 0.5*smoothstep(0.46, 0.53, r)), iris);
        col += uInk*exp(-pow((r - 0.52)*40.0, 2.0))*0.8 + uInk*exp(-pow((r - 0.205)*48.0, 2.0))*1.1;
        col *= 1.0 - pupil*0.99;
        col += vec3(0.92, 1.0, 0.92)*(smoothstep(0.055, 0.030, length(d - vec2(-0.085, 0.085))) + 0.6*smoothstep(0.022, 0.008, length(d - vec2(0.07, -0.05))));
        col += vec3(0.85, 1.0, 0.85)*smoothstep(0.030, 0.012, r)*0.9;
        col *= smoothstep(0.0, 0.09, top - p.y)*0.75 + 0.25;     // shadow of the upper lid
      }
      o = vec4(col*uBright, 1.0);
    }`);
  function eye(cam, o) {
    solidState();
    gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    eyeProg.use({ uVP: cam.vp, uC: o.centre, uSize: o.size, uInk: o.ink, uGaze: o.gaze || [0, 0], uOpen: o.open, uTime: o.time, uBright: o.bright ?? 1, uSplit: o.split ?? 1, uAtlas: W.atlas });
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
  }

  /* ---------- people: dark against the light they carry ---------- */
  const POSES = 16;
  // the pilot's ten, seen from behind: [shoulders, hem, head, extra]
  const TEN = [[1.0, 1.0, 'short'], [0.82, 1.1, 'bun'], [1.2, 0.95, 'bald'], [0.9, 1.22, 'sari'], [1.08, 1.0, 'cap'], [0.8, 1.08, 'braid'], [1.24, 1.02, 'turban'], [0.9, 0.96, 'short', 'bag'], [1.0, 1.18, 'bun', 'bag'], [1.14, 1.08, 'sari']];
  function figureAtlas() {
    const w = 256, h = 512, c = document.createElement('canvas');
    c.width = w*POSES; c.height = h;
    const g = c.getContext('2d');
    for (let i = 0; i < POSES; i++) {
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
      limb([[0, 90], [0, 120]], 24);
      blob(0, 66, 27, 35);
      if (head === 'bun') blob(0, 34, 17, 15);
      if (head === 'bald') blob(0, 62, 25, 33);
      if (head === 'cap') { blob(0, 44, 31, 15); limb([[12, 46], [46, 50]], 11); }
      if (head === 'turban') blob(0, 44, 38, 24);
      if (head === 'braid') limb([[0, 80], [6, 160], [2, 214]], 17);
      if (head === 'sari') { g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-48, 36, -40, 110, -52*wide, 140); g.lineTo(34*wide, 150); g.bezierCurveTo(30, 90, 40, 34, 0, 28); g.fill(); limb([[30, 140], [-30, 250], [-44, 330]], 26); }
      if (extra === 'bag') { limb([[-30, 122], [40, 262]], 9); blob(46*wide, 278, 26, 30); }
      const lantern = (x, y) => { g.lineWidth = 5; g.beginPath(); g.arc(x, y, 13, Math.PI, 0); g.stroke(); g.fillRect(x - 15, y, 30, 7); g.fillRect(x - 11, y + 7, 4, 34); g.fillRect(x + 7, y + 7, 4, 34); g.fillRect(x - 15, y + 41, 30, 8); };
      if (lamp === 'side') { limb([[-52, 146], [-64, 226], [-58, 296]], 23); limb([[50, 142], [76, 214], [98/wide, 236]], 22); lantern(99, 254); }
      else if (lamp === 'front') { limb([[-52, 146], [-62, 210], [-20, 238]], 23); limb([[52, 146], [62, 210], [20, 238]], 23); lantern(0, 232); }
      else { limb([[-52, 146], [-66, 226], [-60, 300]], 23); limb([[52, 146], [66, 226], [60, 300]], 23); }
      g.restore();
    };
    still(4, [1, 1, 'short'], 'none'); still(5, [1, 1, 'short'], 'front');
    TEN.forEach((who, k) => still(6 + k, who, 'side'));
    return W.texture(w*POSES, h, { data: new Uint8Array(g.getImageData(0, 0, w*POSES, h).data.buffer), mips: true });
  }
  const figures = figureAtlas();
  const figureProg = W.program(`
    uniform mat4 uView, uProj; uniform vec3 uLife; in vec3 aP; in float aH, aPose, aLit, aW; out vec2 vQ; out float vPose, vLit;
    void main() { ${quad} vec4 v = uView*vec4(aP, 1.0); v.xy += vec2((q.x - 0.5)*aH*0.5*abs(aW) + uLife.x*sin(uLife.z*0.8 + aPose*2.1)*q.y*q.y, q.y*aH); vQ = vec2(aW < 0.0 ? 1.0 - q.x : q.x, 1.0 - q.y); vPose = aPose; vLit = aLit; gl_Position = uProj*v; }`, `
    uniform sampler2D uTex; uniform vec3 uRimC, uLife; in vec2 vQ; in float vPose, vLit; out vec4 o;
    void main() {
      float lift = uLife.y*pow(max(0.0, sin(uLife.z*0.55 + vPose*2.3)), 4.0);          // now and then the lantern is raised
      vec2 uv = vec2((vPose + vQ.x)/16.0, vQ.y + lift*smoothstep(0.72, 0.86, vQ.x));
      float a = texture(uTex, uv).a;
      if (a < 0.5) discard;
      // lit from the lamp in front of them: an edge of warm light, the backs nearly black
      vec2 lamp = vPose > 4.5 && vPose < 5.5 ? vec2(0.5, 0.5) : vec2(0.887, 0.46), to = normalize((lamp - vec2(vQ.x, 1.0 - vQ.y))*vec2(0.5, 1.0) + 1e-4);
      float toward = 1.0 - texture(uTex, uv + vec2(to.x*0.030/16.0, -to.y*0.016)).a;              // the outline that faces the lantern
      float top = 1.0 - texture(uTex, uv + vec2(0.0, -0.012)).a;
      float near = vPose > 3.5 && vPose < 4.5 ? 0.0 : exp(-distance(vec2(vQ.x*0.5, 1.0 - vQ.y), lamp*vec2(0.5, 1.0))*3.4);
      o = vec4(vec3(0.020, 0.024, 0.024) + uRimC*vLit*(toward*(0.22 + 1.6*near) + top*0.14 + near*0.12), 1.0);
    }`);
  const figureMesh = W.mesh(figureProg, [['aP', 3], ['aH', 1], ['aPose', 1], ['aLit', 1], ['aW', 1]], { divisor: 1 });
  function people(cam, data, life = [0, 0, 0]) {   // sway, lantern lift, time
    solidState();
    figureMesh.update(data);
    figureProg.use({ uView: cam.view, uProj: cam.proj, uLife: life, uTex: figures, uRimC: [0.93, 0.92, 0.86] });
    figureMesh.instanced();
  }

  return { rain, surface, tunnel, glows, lines, glyphs, idOf, box, drum, solids, eye, people };
};
