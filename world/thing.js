// The Thing: one signed-distance sculpt of an inhuman head, ray-marched into a face map, then a mesh
// displaced by that map and skinned in falling code. Hands are tubes with the same skin. Never a real person.
'use strict';
window.WorldThing = function (W) {
  const { gl, M } = W;
  const X0 = -1.4, X1 = 1.4, Y0 = -2.35, Y1 = 1.45, MW = 448, MH = 600;   // room for a jaw that drops too far

  const SDF = `
    uniform float uMask, uEyes, uMouth, uTalk, uScream;
    float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5*(b - a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0 - h); }
    float smax(float a, float b, float k) { return -smin(-a, -b, k); }
    float ell(vec3 p, vec3 r) { float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
    float cap(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - mix(ra, rb, h); }
    vec3 eyeC() { return vec3(0.355, 0.14, 0.555 - 0.075*uScream); }          // eyes can sink back into the skull

    vec3 jawShift() { return vec3(0.0, -uMouth*(0.52 + 0.40*uScream) - uTalk*0.07, -uMouth*0.06); }
    float cavity(vec3 p) {
      float open = uMouth + uTalk*0.16;
      return ell(p - vec3(0.0, -0.64 - open*(0.26 + 0.22*uScream), 0.82), vec3(mix(0.33, 0.24, uMask) + open*(0.14*(1.0 - uMask) - 0.08*uScream), 0.02 + open*(0.43 + 0.15*uScream), 0.50));
    }
    float lips(vec3 q) {
      if (uMask > 0.5) {                              // the mask: a soft, shut, smiling mouth (corners bent up)
        vec3 b = q - vec3(0.0, 0.10*q.x*q.x, -0.55*q.x*q.x);
        return smin(ell(b - vec3(0.0, -0.606, 0.800), vec3(0.255, 0.034, 0.070)), ell(b - vec3(0.0, -0.664, 0.790), vec3(0.215, 0.044, 0.068)), 0.030);
      }
      float corner = mix(0.035, 0.085, uMask), wide = mix(0.43, 0.25, uMask);
      float thin = 1.0 - 0.42*uMask;
      float up = min(cap(q, vec3(0.0, -0.562, 0.850), vec3(0.17, -0.560, 0.820), 0.030*thin, 0.037*thin),
                     cap(q, vec3(0.17, -0.560, 0.820), vec3(wide, -0.600 + corner, 0.600), 0.037*thin, 0.004));
      vec3 j = jawShift() + vec3(0.0, 0.036*uMask, 0.0);              // the mask's lips meet
      float low = min(cap(q, vec3(0.0, -0.682, 0.835) + j, vec3(0.17, -0.672, 0.805) + j*0.92, 0.046*thin, 0.040*thin),
                      cap(q, vec3(0.17, -0.672, 0.805) + j*0.92, vec3(wide, -0.605 + corner, 0.600) + j*0.30, 0.040*thin, 0.004));
      return min(up, low);
    }
    float mouthLine(vec3 q) {                        // the long, faint smile of a shut mouth
      if (uMask > 0.5)                                // the mask's: short, its corners turned gently up
        return min(cap(q, vec3(0.0, -0.634, 0.866), vec3(0.135, -0.634, 0.854), 0.007, 0.006), cap(q, vec3(0.135, -0.634, 0.854), vec3(0.265, -0.630, 0.768), 0.006, 0.003));
      float corner = mix(0.035, 0.085, uMask), wide = mix(0.45, 0.26, uMask);
      return min(cap(q, vec3(0.0, -0.618, 0.880), vec3(0.22, -0.616, 0.845), 0.012, 0.011),
             min(cap(q, vec3(0.22, -0.616, 0.845), vec3(wide, -0.595 + corner, 0.660), 0.011, 0.006),
                 cap(q, vec3(wide, -0.595 + corner, 0.660), vec3(wide + 0.07, -0.545 + corner, 0.575), 0.006, 0.001) + uMask*0.05));
    }
    float eyeball(vec3 q) { return length(q - eyeC()) - 0.19; }
    float aperture(vec3 q) {                         // negative inside the long almond between the lids
      vec3 e = q - eyeC();
      float w = clamp(1.0 - pow(e.x/0.200, 2.0), 0.0, 1.0);
      float tilt = e.x*mix(0.16, 0.03, uMask);
      float top = uEyes*mix(0.072, 0.050, uMask)*w + tilt, bottom = -uEyes*mix(0.048, 0.044, uMask)*w + tilt;
      return max(max(e.y - top, bottom - e.y), abs(e.x) - 0.198);
    }
    float seam(vec3 q) {
      return min(cap(q, vec3(0.178, 0.142, 0.692), vec3(0.282, 0.100, 0.762), 0.006, 0.013),
             min(cap(q, vec3(0.282, 0.100, 0.762), vec3(0.418, 0.096, 0.766), 0.013, 0.013), cap(q, vec3(0.418, 0.096, 0.766), vec3(0.532, 0.150, 0.694), 0.013, 0.004)));
    }
    float head(vec3 p) {
      vec3 q = vec3(abs(p.x), p.y, p.z);
      // a tall skull and the mass of the face
      float d = smin(ell(p - vec3(0.0, 0.32, -0.36), vec3(0.89 - 0.09*uScream, 1.13, 0.98)), ell(p - vec3(0.0, -0.14, 0.05), vec3(0.71 - 0.10*uScream, 0.86, 0.68)), 0.24);
      // jaw and chin drop together when the mouth gapes; the skin of the cheeks stretches to follow
      vec3 j = p - jawShift(), jq = vec3(abs(j.x), j.y, j.z);
      float jaw = cap(jq, vec3(0.58 - 0.08*uScream, -0.50, 0.02), vec3(0.14, -1.04, 0.46), 0.16 - 0.07*uScream - 0.02*uMask, 0.14 - 0.04*uScream - 0.02*uMask);
      jaw = smin(jaw, ell(j - vec3(0.0, -1.08, 0.46), vec3(0.19, mix(0.21, 0.16, uMask), 0.21)), 0.14);
      jaw = smin(jaw, ell(j - vec3(0.0, -0.82, 0.30), vec3(0.42, 0.30, 0.42)), 0.20);
      d = smin(d, jaw, 0.20);
      float open = uMouth + uTalk*0.16;
      if (open > 0.02) d = smin(d, ell(p - vec3(0.0, -0.80 - open*(0.24 + 0.22*uScream), 0.26), vec3(0.50 - 0.12*uScream, 0.26 + open*0.34, 0.46)), 0.22);
      d = smin(d, cap(p, vec3(0.0, -0.8, -0.35), vec3(0.0, -2.2, -0.55), 0.38, 0.48), 0.25);   // neck
      // high cheekbones; hollow cheeks and temples (the mask is fuller)
      d = smin(d, ell(q - vec3(0.51 - 0.04*uScream, -0.085, 0.42), vec3(0.27, 0.13, 0.22)*(1.0 - 0.22*uMask - 0.10*uScream)), 0.22);
      d = smin(d, ell(q - vec3(0.39, -0.33, 0.49 - 0.14*uScream), vec3(0.23, 0.24, 0.20)*(1.0 - 0.55*uScream)), 0.22);
      d = smax(d, -ell(q - vec3(0.62 - 0.07*uScream, -0.53 - 0.12*uScream, 0.74), vec3(0.21 + 0.06*uScream, 0.37 + 0.20*uScream, mix(0.23, 0.02, uMask) + 0.10*uScream)), 0.16);
      d = smax(d, -ell(q - vec3(1.00, 0.46, 0.26), vec3(0.23, 0.40, 0.46)*(1.0 - 0.5*uMask)), 0.24);
      // the brow: one heavy shelf, lowest at the middle, which reads as intent
      float lift = uMask*0.06;
      float brow = smin(ell(q - vec3(0.12, 0.315 + lift, 0.795), vec3(0.17, 0.085, 0.13)), ell(q - vec3(0.37, 0.400 + lift*0.6, 0.725), vec3(0.25, 0.095, 0.17)), 0.10);
      brow = smin(brow, ell(q - vec3(0.55, 0.355, 0.545), vec3(0.17, 0.070, 0.18)), 0.14);
      d = mix(smin(d, brow, 0.13), d, uMask);                               // the mask has no brow shelf
      // deep sockets
      d = smax(d, -ell(q - vec3(0.355, 0.130, mix(0.815, 0.975, uMask) - 0.055*uScream), vec3(0.262, 0.165, 0.28) + vec3(0.02, 0.025, 0.0)*uScream), mix(0.075, 0.14, uMask));
      if (uMask > 0.0) d = smin(d, ell(q - vec3(0.36, -0.36, 0.46), vec3(0.28, 0.28, 0.24)) + (1.0 - uMask)*0.4, 0.24);   // full cheeks
      // eyeballs behind lids
      float lid = max(length(q - eyeC()) - 0.220 + 0.015*uMask, -aperture(q));
      d = smin(d, min(eyeball(q) + 0.012*uMask, lid), mix(0.022, 0.085, uMask));
      // a shut eye is a long curved seam, with the fold of the lid above it
      d = smax(d, -(seam(q) + uEyes*0.06), 0.008);
      float fold = min(cap(q, vec3(0.19, 0.195, 0.730), vec3(0.34, 0.250, 0.752), 0.004, 0.009), cap(q, vec3(0.34, 0.250, 0.752), vec3(0.53, 0.212, 0.690), 0.009, 0.004));
      d = smax(d, -fold, 0.02);
      // long narrow nose
      float tipY = mix(-0.300, -0.235, uMask), tipZ = mix(1.040, 0.975, uMask);
      float nose = cap(p, vec3(0.0, 0.28, 0.79), vec3(0.0, tipY + 0.02, tipZ - 0.005), 0.040, 0.066);
      nose = smin(nose, length(p - vec3(0.0, tipY, tipZ - 0.012)) - 0.072, 0.05);
      nose = smin(nose, ell(q - vec3(0.072, tipY - 0.032, tipZ - 0.10), vec3(0.062, 0.050, 0.075)), 0.06);
      d = smin(d, nose, 0.085);
      d = smax(d, -ell(q - vec3(0.052, tipY - 0.075, tipZ - 0.050), vec3(0.030, 0.020, 0.07)), 0.016);
      // forehead furrows, philtrum
      d = smax(d, -(cap(q, vec3(0.055, 0.395, 0.885), vec3(0.088, 0.66, 0.785), 0.005, 0.001) + uMask*0.05), 0.035);
      d = smax(d, -cap(p, vec3(0.0, -0.41, 0.955), vec3(0.0, -0.53, 0.915), 0.010, 0.022), 0.035);
      // the mouth: a wide thin smile when shut, a long black void when open
      d = smin(d, lips(q), mix(0.038, 0.060, uMask));
      d = smax(d, -(mouthLine(q) - 0.001*uMask + smoothstep(0.0, 0.25, open)*0.12*(1.0 - 0.6*uMask)), 0.010);
      if (open > 0.02) d = smax(d, -cavity(p), 0.035);
      return d;
    }`;

  // Direct3D inlines every call and unrolls fixed loops, so the sculpt is called from just two places,
  // both in loops whose length it cannot know: that is half a minute of load time saved.
  const mapProg = W.program(W.fullVS, `${SDF}
    uniform int uSteps, uSamples;
    in vec2 vUv;
    out vec4 o;                                  // depth, material + occlusion/2, normal x, normal y
    void main() {
      vec2 xy = mix(vec2(${X0}, ${Y0}), vec2(${X1}, ${Y1}), vUv);
      float z = 1.45, d = 1.0, hit = 0.0;
      for (int i = 0; i < uSteps; i++) {
        d = head(vec3(xy, z));
        if (d < 0.0016) { hit = 1.0; break; }
        z -= max(d*0.82, 0.002);
        if (z < -0.7) break;
      }
      vec3 p = vec3(xy, z), n = vec3(0.0, 0.0, 1.0);
      float ao = 1.0, mat = 0.0;
      if (hit > 0.5) {
        // samples 0-3 give the normal (tetrahedron), 4-6 step out along it for the occlusion
        vec3 grad = vec3(0.0);
        float occ = 0.0;
        for (int i = 0; i < uSamples; i++) {
          vec3 k = i == 0 ? vec3(1.0, -1.0, -1.0) : i == 1 ? vec3(-1.0, -1.0, 1.0) : i == 2 ? vec3(-1.0, 1.0, -1.0) : vec3(1.0);
          float reach = i == 4 ? 0.04 : i == 5 ? 0.11 : 0.24;
          float v = head(i < 4 ? p + k*0.006 : p + n*reach);
          if (i < 4) { grad += k*v; if (i == 3) n = normalize(grad); }
          else occ += (reach - v)*(i == 4 ? 5.0 : i == 5 ? 2.2 : 0.9);
        }
        ao = clamp(1.0 - occ, 0.06, 1.0);
        vec3 q = vec3(abs(p.x), p.y, p.z);
        mat = 1.0;
        if (lips(q) < 0.012) mat = 4.0;
        if (eyeball(q) < 0.008 && aperture(q) < 0.0) mat = 2.0;
        if (uMouth + uTalk > 0.02 && cavity(p) < 0.03 && p.z < 0.80) mat = 3.0;
        if (uMouth < 0.05 && mouthLine(q) < mix(0.012, 0.0045, uMask)) mat = mix(3.0, 4.0, uMask);   // the mask's smile is only a shade
        if (uEyes > 0.12 && abs(aperture(q)) < 0.011 && length(q - eyeC()) < 0.245) mat = 5.0;
        if (uEyes <= 0.12 && seam(q) < 0.019) mat = 3.0;
      }
      o = vec4(z, mat + ao*0.5, n.x, n.y);
    }`);

  // two faces can be alive at once (a mask and what is under it); each has a sharp map and a quick one for while it moves
  const pair = () => ({ sharp: W.target(MW, MH, { hdr: true }), quick: W.target(MW >> 1, MH >> 1, { hdr: true }), done: '', asked: '' });
  const faces = [pair(), pair()];
  let map = faces[0].sharp;
  /** (re)carve the face: quickly while the shape is changing, sharply as soon as it holds still */
  function sculpt({ mask = 0, eyes = 0, mouth = 0, talk = 0, scream = 0 }, slot = 0) {
    const k = [mask, eyes, mouth, talk, scream].map(v => v.toFixed(3)).join(), face = faces[slot];
    if (k === face.done) { map = face.sharp; return; }
    const holds = k === face.asked;
    face.asked = k;
    if (holds) face.done = k;
    map = holds ? face.sharp : face.quick;
    const bound = gl.getParameter(gl.FRAMEBUFFER_BINDING), port = gl.getParameter(gl.VIEWPORT);
    map.bind();
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    mapProg.use({ uMask: mask, uEyes: eyes, uMouth: mouth, uTalk: talk, uScream: scream, uSteps: 90, uSamples: 7 });
    W.fullscreen();
    gl.bindFramebuffer(gl.FRAMEBUFFER, bound);
    gl.viewport(port[0], port[1], port[2], port[3]);
  }

  /* the skin, the same on the head and the hands: one cold key from the upper left that falls fast to black,
     a thin green rim, and characters lit by that light so the form reads as flesh */
  const SKIN = `${W.GLSL}
    uniform vec3 uKey, uFill, uCam, uInk;
    uniform float uTime, uBright, uClay, uRim;
    const vec3 COLD = vec3(0.72, 0.95, 0.90);
    vec3 skin(vec2 cells, vec3 n, vec3 v, float ao, vec3 ink, float fall, float soft) {
      float key = max(dot(n, uKey), 0.0), fill = max(dot(n, uFill), 0.0);
      float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0);
      float light = (3.1*key*key + 0.07*fill + 0.008)*ao*sqrt(ao)*fall;
      if (uClay > 0.5) return vec3(light*0.75);
      vec3 c = code(cells, uTime, cellPx(cells)*(1.0 - soft), 3.0, 1.0);
      vec3 lit = mix(ink, COLD*dot(ink, vec3(0.3, 0.9, 0.2))*1.5, clamp(light*0.4, 0.0, 0.7));
      vec3 col = lit*light*c.z*(0.45 + 1.15*c.x) + COLD*c.z*c.y*light*0.8 + lit*light*0.2;
      return col + ink*uRim*rim*(0.25 + 0.75*ao)*(0.45 + 0.55*c.z)*1.1;
    }`;

  const NX = 240, NY = 352;                        // about one row every other texel of the map: enough, and much lighter
  const grid = [];
  const index = new Uint32Array(NX*NY*6);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) grid.push(i/NX, j/NY);
  for (let j = 0, n = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j*(NX + 1) + i, b = a + NX + 1;
    index.set([a, a + 1, b, a + 1, b + 1, b], n); n += 6;
  }
  const headProg = W.program(`
    uniform sampler2D uMap; uniform mat4 uModel, uVP;
    in vec2 aUv;
    out vec3 vP, vN, vW; out float vHit, vAo, vNz; flat out float vMat;
    void main() {
      vec2 uv = aUv;
      vec4 m = texture(uMap, uv);
      // material ids must not blend between texels
      float tag = texelFetch(uMap, ivec2(uv*vec2(textureSize(uMap, 0) - 1) + 0.5), 0).y, mat = floor(tag + 0.001), hit = step(0.5, mat);
      vec3 n = vec3(m.zw, sqrt(max(0.0, 1.0 - dot(m.zw, m.zw))));
      vec3 p = vec3(mix(${X0}, ${X1}, uv.x), mix(${Y0}, ${Y1}, uv.y), hit > 0.5 ? m.x : -0.75);
      vP = p; vHit = hit; vAo = fract(tag + 0.001)*2.0; vMat = mat;
      vN = mat3(uModel)*n; vNz = n.z;
      vec4 w = uModel*vec4(p, 1.0);
      vW = w.xyz;
      gl_Position = uVP*w;
    }`, `${SKIN}
    uniform vec3 uGaze; uniform float uMask, uMouth, uTalk, uEyes, uEyeGlow, uReveal, uBeamMode, uBeamX, uFade, uSolid, uScream, uSeam, uSeamMode, uCut, uDead[5]; uniform vec3 uPort;
    in vec3 vP, vN, vW; in float vHit, vAo, vNz; flat in float vMat;
    out vec4 o;
    void main() {
      if (vHit < 0.80) discard;
      if (uPort.z > 0.0 && distance(mix(uCam.xy, vW.xy, uCam.z/(uCam.z - vW.z)), uPort.xy) > uPort.z) discard;
      float edge = uCut + 0.04*sin(vP.x*11.0 + 1.0) + 0.045*h11(floor(vP.x*13.0)) - vP.y;   // where the worn skin ends
      if (edge < 0.0) discard;
      // the rain reaching the face writes it from the crown down
      float order = (${Y1} - vP.y)/3.4 + 0.22*h11(floor(vP.x/0.05)*7.3);
      if (order > uReveal*1.35) discard;
      float swept = uBeamX - (vP.x + vP.y*0.16);              // > 0 where the searchlight has passed
      if (uBeamMode > 1.5 && swept > 0.0) discard;
      if (uBeamMode > 0.5 && uBeamMode < 1.5 && swept <= 0.0) discard;
      // the seam: one clean line down through the right eye; mode 1 draws what is inside it, mode 2 the rest
      float line = abs(vP.x - (0.34 + 0.085*sin(vP.y*2.1 + 0.5)));
      float gap = uSeam*smoothstep(-1.25, -0.55, vP.y)*(1.0 - smoothstep(0.75, 1.30, vP.y));
      if (uSeamMode > 1.5 && line < gap) discard;
      if (uSeamMode > 0.5 && uSeamMode < 1.5 && line >= gap) discard;
      vec3 n = normalize(vN), v = normalize(uCam - vW);
      vec3 gx = dFdx(vP), gy = dFdy(vP);                  // drop the stretched skirt at the edge of the relief
      bool nose = uMask > 0.5 && abs(vP.x) < 0.24 && vP.y > -0.45 && vP.y < 0.34;   // its steep flanks are face, not skirt
      if (!nose && (vNz < 0.09 || abs(gx.z) + abs(gy.z) > 4.5*(length(gx.xy) + length(gy.xy)))) discard;
      // columns run down the face and part around what sticks out
      vec2 cells = vec2((vP.x + n.x*0.040 + 0.004*sin(vP.y*9.0))/0.031, (${Y1} - vP.y + n.y*0.012)/0.037);
      // the lids are cut from the sculpt's own formula, not from the face map, so they stay crisp however close we come
      float mat = vMat;
      vec2 ev = vec2(abs(vP.x) - 0.355, vP.y - 0.14);
      if (uEyes > 0.12 && dot(ev, ev) < 0.06 && ((mat > 1.5 && mat < 2.5) || mat > 4.5)) {
        float w = clamp(1.0 - pow(ev.x/0.200, 2.0), 0.0, 1.0), tilt = ev.x*mix(0.16, 0.03, uMask);
        float d = max(max(ev.y - uEyes*mix(0.072, 0.050, uMask)*w - tilt, tilt - uEyes*mix(0.048, 0.044, uMask)*w - ev.y), abs(ev.x) - 0.198);
        mat = d < -0.006 ? 2.0 : d < 0.011 ? 5.0 : 1.0;
      }
      vec3 ink = uInk;
      float fall = smoothstep(2.85, 0.75, distance(vP, vec3(-0.80, 0.80, 1.30)));   // the key sits just off the upper left
      vec3 col = skin(cells, n, v, vAo, ink, fall, 0.0);
      if (uSolid > 0.0 && uClay < 0.5) col = mix(col, ink*(0.003 + 0.85*pow(max(dot(n, uKey), 0.0), 3.0))*fall*fall*vAo, uSolid) + col*uSolid*0.12;
      if (mat > 3.5 && mat < 4.5) col = col*mix(vec3(0.6), vec3(0.95, 0.80, 0.78), uSolid) + COLD*pow(max(dot(reflect(-uKey, n), v), 0.0), 30.0)*0.35;   // wet lips
      if (mat > 4.5 && uClay < 0.5) col = col*0.5 + mix(ink, COLD, 0.4)*(0.05 + 0.30*max(dot(n, uKey), 0.0))*fall;       // wet rim of the lid
      // the mouth: depth, a few characters far inside, and two ragged rows of teeth
      if (mat > 2.5 && mat < 3.5) {
        float open = uMouth + uTalk*0.16, drop = uMouth*(0.52 + 0.40*uScream) + uTalk*0.07;
        vec3 c = code(cells*1.6, uTime*0.6, cellPx(cells*1.6), 11.0, 0.6);
        col = uClay > 0.5 ? vec3(0.02) : ink*c.z*c.x*0.045*smoothstep(0.2, 0.7, open);
        float tx = vP.x/0.058, id = floor(tx), side = abs(fract(tx) - 0.5)*2.0;
        float len = 0.050 + 0.055*h11(id*3.1 + 4.0) + 0.045*(1.0 - smoothstep(0.0, 0.035, abs(abs(id + 0.5)*0.058 - 0.17)));
        float fromTop = (-0.615 - 0.10*vP.x*vP.x*4.0 - vP.y)/len, fromBottom = (vP.y - (-0.700 - drop*0.93 + 0.08*vP.x*vP.x*4.0))/(len*0.8);
        float tooth = max(step(0.0, fromTop)*step(fromTop, 1.0)*step(side, 0.86 - 0.62*fromTop), step(0.0, fromBottom)*step(fromBottom, 1.0)*step(side, 0.80 - 0.6*fromBottom));
        tooth *= step(abs(vP.x), 0.29)*smoothstep(0.10, 0.30, open);
        col = mix(col, COLD*(0.05 + 0.34*smoothstep(0.35, -0.35, vP.x))*(0.55 + 0.45*(1.0 - min(min(abs(fromTop), abs(fromBottom)), 1.0))), tooth);
      }
      // the eyes are the brightest thing in the frame: a wet black ball, a cold burning iris, the upper lid's shadow
      // across it, and one hard highlight
      if (mat > 1.5 && mat < 2.5) {
        vec3 e = vec3(sign(vP.x)*0.355, 0.14, 0.555 - 0.075*uScream), s = normalize(vP - e), g = normalize(uGaze);
        float a = acos(clamp(dot(s, g), -1.0, 1.0));
        float pupil = 1.0 - smoothstep(0.11, 0.15, a), iris = (1.0 - smoothstep(0.43, 0.51, a))*(1.0 - pupil);
        vec3 c = code(vec2(atan(s.y - g.y, s.x - g.x)*9.0, a*30.0), uTime, 6.0, 5.0, 0.5);
        vec3 glow = mix(ink, vec3(0.86, 1.0, 0.92), 0.62);
        vec3 ball = vec3(0.004, 0.009, 0.007) + COLD*0.06*max(dot(n, uKey), 0.0);
        ball += glow*(iris*(0.45 + 0.9*c.z*(0.3 + c.x))*(1.0 - 0.6*smoothstep(0.33, 0.48, a))*1.5 + exp(-pow((a - 0.175)*24.0, 2.0)))*uEyeGlow;
        vec3 mask = mix(vec3(0.20, 0.185, 0.16)*(0.25 + 0.75*max(dot(n, uKey), 0.0)), vec3(0.075, 0.045, 0.03), 1.0 - smoothstep(0.27, 0.34, a))*(1.0 - 0.75*pupil);
        ball = mix(ball, mask, uMask);
        float w = clamp(1.0 - pow((abs(vP.x) - 0.355)/0.2, 2.0), 0.0, 1.0);
        ball *= 0.22 + 0.78*smoothstep(-0.004, 0.052, uEyes*mix(0.072, 0.050, uMask)*w - (vP.y - e.y));
        float one = 1.0 - smoothstep(0.052, 0.088, acos(clamp(dot(s, normalize(g + vec3(-0.21, 0.17, 0.03))), -1.0, 1.0)));
        float two = 1.0 - smoothstep(0.022, 0.042, acos(clamp(dot(s, normalize(g + vec3(0.13, -0.12, 0.03))), -1.0, 1.0)));
        ball += vec3(1.7, 1.85, 1.75)*(one + 0.45*two)*max(uEyeGlow, 0.3);
        col = uClay > 0.5 ? vec3(0.25 + pupil*0.7 - iris*0.1) : ball;
      }
      if (uBeamMode > 0.5) col = col*(1.0 + 1.6*exp(-abs(swept)*9.0)) + vec3(0.85, 0.88, 0.86)*exp(-abs(swept)*38.0)*(0.25 + 0.75*vAo);
      // light running along the edge of the reveal
      col += uInk*1.6*smoothstep(0.07, 0.0, uReveal*1.35 - order)*step(uReveal, 0.999);
      if (uSeamMode > 1.5) col += vec3(0.30, 1.0, 0.45)*exp(-(line - gap)*60.0)*step(0.001, gap)*1.3;   // light spills from the cut
      col *= (mat > 1.5 && mat < 2.5 ? max(uBright, uEyeGlow) : uBright)*smoothstep(-1.80 - 0.55*uScream, -1.10 - 0.55*uScream, vP.y);   // the neck goes into the dark
      col *= 1.0 - uFade*smoothstep(0.55, 1.42, vP.y);    // the crown dissolves up into the rain
      float dead = max(uDead[0]*(1.0 - smoothstep(0.16, 0.36, length(vP.xy - vec2(-0.36, 0.14)))), uDead[1]*(1.0 - smoothstep(0.16, 0.36, length(vP.xy - vec2(0.36, 0.14)))));
      dead = max(dead, uDead[2]*(1.0 - smoothstep(0.30, 0.55, length((vP.xy - vec2(0.0, -0.66))*vec2(1.0, 1.4)))));
      dead = max(dead, max(uDead[3]*smoothstep(0.38, 0.62, vP.y), uDead[4]*smoothstep(-0.78, -1.05, vP.y)));
      col *= 1.0 - 0.96*dead;
      col *= 0.12 + 0.88*smoothstep(0.0, 0.07, edge);     // the torn edge curls into shadow
      o = vec4(col, 1.0);
    }`);
  const headMesh = W.mesh(headProg, [['aUv', 2]], { data: grid, index });

  function head(o) {
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    headProg.use({ uMap: map.tex[0], uModel: o.model, uVP: o.vp, uCam: o.cam, uKey: o.key, uFill: o.fill, uRim: o.rim ?? 1.1,
      uTime: o.time, uBright: o.bright ?? 1, uClay: o.clay ? 1 : 0, uInk: o.ink, uAtlas: W.atlas, uGaze: o.gaze || [0, 0, 1], uMask: o.mask || 0,
      uMouth: o.mouth || 0, uEyeGlow: o.eyeGlow ?? 1, uReveal: o.reveal ?? 1, uBeamMode: o.beamMode || 0, uBeamX: o.beamX || 0, uFade: o.fade ?? 0.85, uSolid: o.solid || 0, uScream: o.scream || 0, uSeam: o.seam || 0, uSeamMode: o.seamMode || 0, uEyes: o.eyes || 0, uTalk: o.talk || 0, uCut: o.cut ?? 9, uPort: o.port || [0, 0, 0], uDead: o.dead || [0, 0, 0, 0, 0] });
    headMesh.draw();
  }

  /* code that sloughs off the surface and falls: start points come from the face map, so it leaves the skin exactly */
  const pourProg = W.program(`
    uniform sampler2D uMap; uniform mat4 uModel, uVP; uniform float uTime, uPour, uScale; uniform vec2 uRes; uniform vec3 uInk;
    ${W.HASH}
    out vec2 vQ; out vec4 vC; out float vId, vPx;
    void main() {
      int id = gl_InstanceID;
      float a = h11(float(id)*1.37), b = h11(float(id)*2.11 + 3.0);
      vec2 uv = vec2(mix(0.10, 0.90, a), mix(0.22, 0.98, b));
      vec4 m = texture(uMap, uv);
      vec3 p = vec3(mix(${X0}, ${X1}, uv.x), mix(${Y0}, ${Y1}, uv.y), m.x + 0.02);
      float life = 1.3 + 1.5*h11(float(id)*3.3), age = mod(uTime + h11(float(id)*4.7)*life, life);
      vec3 w = (uModel*vec4(p, 1.0)).xyz;
      w.y -= (0.55*age + 1.25*age*age)*uScale;
      w.z += 0.25*age*uScale;
      vec4 c = uVP*vec4(w, 1.0);
      float size = 0.040*uScale;
      vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
      vPx = size*uRes.y*0.5/max(c.w, 0.05)*1.9;
      c.xy += (q - 0.5)*vec2(vPx)/uRes*2.0*c.w;
      vQ = vec2(q.x, 1.0 - q.y);
      float fade = smoothstep(0.0, 0.15, age)*(1.0 - age/life);
      vC = vec4(uInk*1.3, fade*uPour*step(1.0, m.y));                // material 0 means the ray hit nothing
      vId = codeId(h11(float(id)*9.1 + floor(uTime*1.5 + a*3.0)));
      gl_Position = vC.a > 0.002 ? c : vec4(2.0, 2.0, 2.0, 1.0);
    }`, `${W.GLSL}
    in vec2 vQ; in vec4 vC; in float vId, vPx; out vec4 o;
    void main() { o = vec4(vC.rgb*glyph(vQ, vId, vPx, 0.0)*vC.a, 0.0); }`);
  function pour(o) {
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    pourProg.use({ uMap: map.tex[0], uModel: o.model, uVP: o.vp, uTime: o.time, uPour: o.amount, uScale: o.scale, uRes: o.res, uInk: o.ink, uAtlas: W.atlas });
    gl.bindVertexArray(emptyVao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(o.count || 4000));
    gl.depthMask(true);
  }
  const emptyVao = gl.createVertexArray();

  /* ---------- hands ---------- */
  /** a membrane between two curves of points: the flesh of a palm */
  function web(out, a, b, bulge = 0.12) {
    const at = (pts, t) => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t*n)), f = t*n - i; return pts[i].map((v, k) => v + (pts[i + 1][k] - v)*f); };
    const N = 12, K = 6, p = (i, j) => {
      const u = i/N, w = j/K, l = at(a, u), r = at(b, u), ax = [r[0] - l[0], r[1] - l[1], r[2] - l[2]];
      const along = at(a, Math.min(1, u + 0.05)).map((v, k) => v - at(a, Math.max(0, u - 0.05))[k]);
      const n = M.norm(M.cross(ax, along)), h = Math.sin(w*3.14159)*bulge*Math.hypot(...ax);
      return [l[0] + ax[0]*w + n[0]*h, l[1] + ax[1]*w + n[1]*h, l[2] + ax[2]*w + n[2]*h, n[0], n[1], n[2], w*Math.hypot(...ax)/0.085, u*30.0];
    };
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) for (const v of [p(i, j), p(i + 1, j), p(i, j + 1), p(i, j + 1), p(i + 1, j), p(i + 1, j + 1)]) out.push(...v);
  }

  const tubeProg = W.program(`
    uniform mat4 uVP, uModel;
    in vec3 aPos, aNor; in vec2 aCell;
    out vec3 vN, vW; out vec2 vCell;
    void main() { vW = (uModel*vec4(aPos, 1.0)).xyz; vN = mat3(uModel)*aNor; vCell = aCell; gl_Position = uVP*vec4(vW, 1.0); }`, `${SKIN}
    uniform vec4 uFall; uniform vec3 uPort;
    in vec3 vN, vW; in vec2 vCell; out vec4 o;
    void main() {
      if (uPort.z > 0.0 && vW.z < 0.0 && distance(mix(uCam.xy, vW.xy, uCam.z/(uCam.z - vW.z)), uPort.xy) > uPort.z) discard;
      vec3 n = normalize(vN), v = normalize(uCam - vW);
      if (dot(n, v) < -0.15) n = -n;                        // a membrane is lit from whichever side we see
      float fall = uFall.w > 0.0 ? smoothstep(uFall.w, uFall.w*0.3, distance(vW, uFall.xyz)) : 1.0;
      o = vec4(skin(vCell, n, v, 1.0, uInk, fall, smoothstep(8.0, 4.0, distance(uCam, vW)))*uBright*mix(1.0, fall, 0.7), 1.0);
    }`);
  const tubeMesh = W.mesh(tubeProg, [['aPos', 3], ['aNor', 3], ['aCell', 2]], { usage: gl.DYNAMIC_DRAW });

  /** append one finger: a tapered tube along a smooth path through `pts`, swelling at the joints */
  function finger(out, pts, radius, joints = 3, taper = 0.34) {
    const at = t => { // Catmull-Rom through pts
      const n = pts.length - 1, i = Math.min(n - 1, Math.floor(t*n)), f = t*n - i;
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
      return [0, 1, 2].map(k => 0.5*((2*p1[k]) + (-p0[k] + p2[k])*f + (2*p0[k] - 5*p1[k] + 4*p2[k] - p3[k])*f*f + (-p0[k] + 3*p1[k] - 3*p2[k] + p3[k])*f*f*f));
    };
    const RINGS = 26, SIDES = 12, rows = [];
    const path = [];
    let length = 0, prev = at(0);
    for (let r = 0; r <= RINGS; r++) {                              // rings crowd toward the tip, where the shape turns
      const t = 1 - Math.pow(1 - r/RINGS, 1.5), c = at(t);
      length += Math.hypot(c[0] - prev[0], c[1] - prev[1], c[2] - prev[2]); prev = c;
      path.push({ t, c, length });
    }
    const cap = radius*(1 - taper)*1.1 + 0.015;                     // the tip is rounded off, never a cut end
    let nx = [1, 0, 0];
    for (const { t, c, length: s } of path) {
      const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01));
      const tan = M.norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const dot = nx[0]*tan[0] + nx[1]*tan[1] + nx[2]*tan[2];
      nx = M.norm([nx[0] - tan[0]*dot, nx[1] - tan[1]*dot, nx[2] - tan[2]*dot]); // carry the frame along the path
      let knuckle = 1;
      for (let j = 1; j < pts.length - 1 && j <= joints; j++) {
        const tj = j/(pts.length - 1);
        knuckle += 0.34*Math.exp(-Math.pow((t - tj)*20, 2)) - 0.20*Math.exp(-Math.pow((t - tj - 0.5/(pts.length - 1))*8, 2));
      }
      const x = Math.max(0, Math.min(1, (s - (length - cap))/cap));
      rows.push({ c, tan, nx, ny: M.cross(tan, nx), rad: radius*(1 - taper*t)*knuckle*Math.sqrt(1 - 0.998*x*x), length: s });
    }
    rows.forEach((row, i) => {                                      // how fast the girth changes, for the normals
      const a = rows[Math.max(0, i - 1)], b = rows[Math.min(RINGS, i + 1)];
      row.slope = Math.max(-6, Math.min(6, (b.rad - a.rad)/Math.max(1e-4, b.length - a.length)));
    });
    const cos = [], sin = [];
    for (let s = 0; s <= SIDES; s++) { cos.push(Math.cos(s/SIDES*6.28318)); sin.push(Math.sin(s/SIDES*6.28318)); }
    const vertex = (row, s) => {
      const ca = cos[s], sa = sin[s], x = row.nx[0]*ca + row.ny[0]*sa, y = row.nx[1]*ca + row.ny[1]*sa, z = row.nx[2]*ca + row.ny[2]*sa;
      const mx = x - row.tan[0]*row.slope, my = y - row.tan[1]*row.slope, mz = z - row.tan[2]*row.slope, l = Math.sqrt(mx*mx + my*my + mz*mz) || 1;
      out.push(row.c[0] + x*row.rad, row.c[1] + y*row.rad, row.c[2] + z*row.rad, mx/l, my/l, mz/l, s/SIDES*radius*6.28/0.085, row.length/0.10);
    };
    for (let r = 0; r < RINGS; r++) for (let s = 0; s < SIDES; s++) {
      vertex(rows[r], s); vertex(rows[r + 1], s); vertex(rows[r], s + 1);
      vertex(rows[r], s + 1); vertex(rows[r + 1], s); vertex(rows[r + 1], s + 1);
    }
  }
  /** geometry that does not change shape is built once and only moved after that */
  const keep = data => W.mesh(tubeProg, [['aPos', 3], ['aNor', 3], ['aCell', 2]], { data });
  function tubes(data, o) {
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    const built = !Array.isArray(data);
    if (!built) tubeMesh.update(data);
    tubeProg.use({ uVP: o.vp, uModel: o.model || M.id(), uCam: o.cam, uKey: o.key, uFill: o.fill, uRim: o.rim ?? 1.0, uTime: o.time, uBright: o.bright ?? 1, uClay: o.clay ? 1 : 0, uInk: o.ink, uAtlas: W.atlas, uFall: o.fall || [0, 0, 0, 0], uPort: o.port || [0, 0, 0] });
    (built ? data : tubeMesh).draw();
  }

  return { sculpt, head, pour, finger, web, tubes, keep, DOMAIN: { X0, X1, Y0, Y1 } };
};
