// WebGL2 plumbing, the glyph atlas (a distance field, so characters stay sharp at any size),
// the shared "everything is made of code" shader, matrices, and the final pass.
'use strict';
window.WorldGL = function (canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 is not available');
  const float = !!gl.getExtension('EXT_color_buffer_float');
  // Direct3D takes a flat value from the first corner of a triangle, WebGL from the last, and bridging that costs a whole extra
  // stage for every triangle in the city. Here all corners of a triangle carry the same value, so the first will do
  const flat = gl.getExtension('WEBGL_provoking_vertex');
  flat?.provokingVertexWEBGL(flat.FIRST_VERTEX_CONVENTION_WEBGL);

  // the lamps of the scene being drawn (scene.js fills them): every material that declares uLamp is lit by them
  const lamps = { uLamp: new Float32Array(12), uLampC: new Float32Array(9) };
  const LAMPS = `
    uniform vec4 uLamp[3]; uniform vec3 uLampC[3];               // place and reach; colour
    vec3 lampAt(int i, vec3 p, vec3 n, float wrap) {
      if (uLamp[i].w <= 0.0) return vec3(0.0);
      vec3 l = uLamp[i].xyz - p; float d2 = dot(l, l), r = max(uLamp[i].w, 0.001), f = 1.0/(1.0 + d2/(r*r));
      return uLampC[i]*f*f*max((dot(n, l)/sqrt(max(d2, 1e-4)) + wrap)/(1.0 + wrap), 0.0);
    }
    vec3 lampLight(vec3 p, vec3 n, float wrap) { return lampAt(0, p, n, wrap) + lampAt(1, p, n, wrap) + lampAt(2, p, n, wrap); }`;

  // compile in the background: asking whether a shader is ready makes the page wait for it, so nothing is
  // asked until it is first drawn, and all of them build at once (shortens the first load by seconds)
  const parallel = gl.getExtension('KHR_parallel_shader_compile'), programs = [];
  function program(vs, fs) {
    const make = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n' + src);
      gl.compileShader(s);
      return [s, src];
    };
    const p = gl.createProgram();
    let parts = null;
    // attribute places are fixed here, so vertex data can be set up without waiting either
    const a = {};
    let place = 0;
    for (const [, type, names] of vs.matchAll(/(?:^|[;{}\n])\s*in\s+(\w+)\s+([^;()]+)(?=;)/g))        // the lookahead lets two share a line
      for (const name of names.split(',').map(n => n.trim())) { a[name] = place; place += type === 'mat4' ? 4 : 1; }
    function begin() {
      if (parts) return;
      parts = [make(gl.VERTEX_SHADER, vs), make(gl.FRAGMENT_SHADER, fs)];
      for (const [s] of parts) gl.attachShader(p, s);
      for (const name in a) gl.bindAttribLocation(p, a[name], name);
      gl.linkProgram(p);
    }
    let u = null;
    function ready() {
      if (u) return u;
      begin();
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const why = parts.map(([s, src]) => gl.getShaderParameter(s, gl.COMPILE_STATUS) ? '' : gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 4 + ' ' + l).join('\n'));
        throw new Error(gl.getProgramInfoLog(p) + why.join(''));
      }
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {   // self-check: none left unbound
        const name = gl.getActiveAttrib(p, i).name;
        if (!name.startsWith('gl_') && gl.getAttribLocation(p, name) !== a[name]) throw new Error('attribute not bound: ' + name);
      }
      u = {};
      let unit = 0;
      gl.useProgram(p);
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const info = gl.getActiveUniform(p, i), name = info.name.replace('[0]', '');
        u[name] = { at: gl.getUniformLocation(p, info.name), type: info.type, size: info.size };
        if (info.type === gl.SAMPLER_2D) { u[name].unit = unit; gl.uniform1i(u[name].at, unit++); }
      }
      return u;
    }
    // set({name: value}) picks the right call from the uniform's declared type
    function set(values) {
      ready();
      for (const name in values) {
        const n = u[name], v = values[name];
        if (!n || v === undefined) continue;
        if (n.type !== gl.SAMPLER_2D) {                         // most values are the same as last time: they are not sent again
          const was = n.was;
          if (typeof v === 'number') { if (was === v) continue; n.was = v; }
          else if (was && was.length === v.length) { let i = 0; while (i < v.length && was[i] === v[i]) i++; if (i === v.length) continue; for (; i < v.length; i++) was[i] = v[i]; }
          else n.was = Array.from(v);
        }
        if (n.type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + n.unit); gl.bindTexture(gl.TEXTURE_2D, v); }
        else if (n.type === gl.FLOAT) n.size > 1 ? gl.uniform1fv(n.at, v) : gl.uniform1f(n.at, v);
        else if (n.type === gl.FLOAT_VEC2) gl.uniform2fv(n.at, v);
        else if (n.type === gl.FLOAT_VEC3) gl.uniform3fv(n.at, v);
        else if (n.type === gl.FLOAT_VEC4) gl.uniform4fv(n.at, v);
        else if (n.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(n.at, false, v);
        else if (n.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(n.at, false, v);
        else gl.uniform1i(n.at, v);
      }
    }
    const made = { p, begin, ready, done: () => !!parts && (!parallel || gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)), get u() { return ready(); }, a, use(values) { ready(); gl.useProgram(p); if (u.uLamp) set(lamps); if (u.uGrit) set({ uGrit: grit }); if (values) set(values); return this; }, set };
    programs.push(made);
    return made;
  }
  /** made the first time it is asked for */
  const lazy = make => { let made; return () => made ??= make(); };

  function texture(w, h, { internal = gl.RGBA8, format = gl.RGBA, type = gl.UNSIGNED_BYTE, data = null, filter = gl.LINEAR, mips = false } = {}) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    // a painted canvas goes straight to the GPU: reading it back with getImageData first cost most of a second
    if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, type, data);
    else gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  /** colour target(s), optionally with depth */
  function target(w, h, { depth = false, count = 1, hdr = false, filter = gl.LINEAR } = {}) {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const useFloat = hdr && float;
    const tex = Array.from({ length: count }, (_, i) => {
      const t = texture(w, h, useFloat ? { internal: gl.RGBA16F, type: gl.HALF_FLOAT, filter } : { filter });
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    if (count > 1) gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    let rb = null;
    if (depth) {
      rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    return {
      fbo, tex, w, h,
      bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); },
      dispose() { gl.deleteFramebuffer(fbo); tex.forEach(t => gl.deleteTexture(t)); if (rb) gl.deleteRenderbuffer(rb); },
    };
  }

  /** static or dynamic vertex data: attrs [[location, size]] interleaved; divisor 1 = per instance */
  function mesh(prog, attrs, { data = null, divisor = 0, usage = gl.STATIC_DRAW } = {}) {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(), stride = attrs.reduce((s, a) => s + a[1], 0);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), usage);
    let off = 0;
    for (const [name, size] of attrs) {
      const loc = prog.a[name];
      if (loc !== undefined) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride*4, off*4);
        gl.vertexAttribDivisor(loc, divisor);
      }
      off += size;
    }
    let count = data ? data.length/stride : 0;
    gl.bindVertexArray(null);
    return {
      stride,
      update(next) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, next instanceof Float32Array ? next : new Float32Array(next), gl.DYNAMIC_DRAW);
        count = next.length/stride;
      },
      draw(mode = gl.TRIANGLES) {
        if (!count) return;
        gl.bindVertexArray(vao);
        gl.drawArrays(mode, 0, count);
      },
      instanced(verts = 4, mode = gl.TRIANGLE_STRIP) {
        if (!count) return;
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(mode, 0, verts, count);
      },
    };
  }
  const empty = gl.createVertexArray();
  const fullscreen = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const fullVS = `out vec2 vUv; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p*0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

  const farVS = fullVS.replace('0.0, 1.0); }', '1.0, 1.0); }');       // at the very back, so it is only worked out where nothing stands

  /* ---------- glyph atlas ---------- */
  // ids: 0-9 Devanagari digits, 10-25 hex, 26 rupee, 27-52 a-z, 53-78 A-Z, 79-90 marks, 91-94 notes, 95 blank
  const CHARS = [...'०१२३४५६७८९', ...'0123456789ABCDEF', '₹', ...'abcdefghijklmnopqrstuvwxyz', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    ...'.:-=/+*<>|_\'', ...'♪♫♩♬', ' '];
  const CELL = 64, COLS = 12, ROWS = 8, SPREAD = 8;
  function distanceTransform(f, n, d, v, z) { // Felzenszwalb & Huttenlocher, 1D squared distances
    let k = 0;
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q*q) - (f[v[k]] + v[k]*v[k]))/(2*q - 2*v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q*q) - (f[v[k]] + v[k]*v[k]))/(2*q - 2*v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k])*(q - v[k]) + f[v[k]];
    }
  }
  function edt2(grid, w, h) {
    const n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = grid[y*w + x]; distanceTransform(f, h, d, v, z); for (let y = 0; y < h; y++) grid[y*w + x] = d[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = grid[y*w + x]; distanceTransform(f, w, d, v, z); for (let x = 0; x < w; x++) grid[y*w + x] = d[x]; }
  }
  function atlas() {
    const c = document.createElement('canvas');
    c.width = c.height = CELL;
    const g = c.getContext('2d', { willReadFrequently: true });
    const out = new Uint8Array(COLS*CELL*ROWS*CELL);
    CHARS.forEach((ch, i) => {
      g.clearRect(0, 0, CELL, CELL);
      const deva = ch >= '०' && ch <= '९', note = ch >= '♩' && ch <= '♬';
      g.font = deva ? `700 44px "Nirmala UI", "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif`
        : note ? `44px "Segoe UI Symbol", "Apple Symbols", sans-serif` : `700 46px Consolas, "SF Mono", Menlo, "DejaVu Sans Mono", monospace`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      g.fillText(ch, CELL/2, CELL/2 + 2);
      const a = g.getImageData(0, 0, CELL, CELL).data;
      const outer = new Float64Array(CELL*CELL), inner = new Float64Array(CELL*CELL);
      for (let p = 0; p < CELL*CELL; p++) {
        const al = a[p*4 + 3]/255;
        outer[p] = al === 1 ? 0 : al === 0 ? 1e20 : Math.max(0, 0.5 - al)**2;
        inner[p] = al === 1 ? 1e20 : al === 0 ? 0 : Math.max(0, al - 0.5)**2;
      }
      edt2(outer, CELL, CELL); edt2(inner, CELL, CELL);
      const ox = (i % COLS)*CELL, oy = Math.floor(i/COLS)*CELL;
      for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
        const p = y*CELL + x, signed = Math.sqrt(outer[p]) - Math.sqrt(inner[p]); // negative inside
        out[(oy + y)*COLS*CELL + ox + x] = Math.max(0, Math.min(255, Math.round(255*(0.5 - signed/(2*SPREAD)))));
      }
    });
    return texture(COLS*CELL, ROWS*CELL, { internal: gl.R8, format: gl.RED, data: out, mips: true });
  }
  const glyphAtlas = lazy(atlas);
  const grit = (() => {                            // 256 x 256 fixed random values: smooth noise for the price of one lookup
    const data = new Uint8Array(65536);
    for (let i = 0; i < data.length; i++) { const x = Math.sin(i*12.9898 + (i >> 8)*78.233)*43758.5453; data[i] = 256*(x - Math.floor(x)); }
    const t = texture(256, 256, { internal: gl.R8, format: gl.RED, data });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    return t;
  })();

  /* ---------- the shared code material ---------- */
  // HASH is safe in vertex shaders; GLSL adds what needs the atlas and derivatives (fragment only)
  const HASH = `
    float h11(float p) { p = fract(p*0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
    float h21(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    float codeId(float r) {                       // mostly Devanagari and hex digits, some rupees, letters, marks
      if (r < 0.40) return floor(r*25.0);
      if (r < 0.70) return 10.0 + floor((r - 0.40)*53.3);
      if (r < 0.75) return 26.0;
      if (r < 0.90) return 27.0 + floor((r - 0.75)*173.3);
      return 79.0 + floor((r - 0.90)*120.0);
    }`;
  const GLSL = HASH + `
    uniform sampler2D uAtlas;
    // coverage of glyph id at q (0..1 inside its cell); px = screen pixels per cell; soft = extra blur in pixels
    float glyph(vec2 q, float id, float px, float soft) {
      vec2 cell = vec2(mod(id, 12.0), floor(id/12.0));
      vec2 uv = (cell + clamp(q, 0.03, 0.97))/vec2(12.0, 8.0);
      float d = (textureLod(uAtlas, uv, clamp(log2(64.0/max(px, 1.0)) - 0.6, 0.0, 4.0)).r - 0.5)*16.0*px/64.0;  // signed, screen px
      return clamp(d/(1.0 + soft) + 0.5, 0.0, 1.0);
    }
    // a surface of falling characters. uv in cells, v grows downwards. returns (trail, lead, coverage)
    vec3 code(vec2 uv, float t, float px, float seed, float speed) {
      vec2 cell = floor(uv), q = fract(uv);
      float c = cell.x + seed*37.0;
      float rate = (4.0 + 8.0*h11(c*1.31))*speed;
      float len = 8.0 + 22.0*h11(c*2.17);
      float period = len + 4.0 + 16.0*h11(c*3.7);
      float d = mod(t*rate + h11(c*5.3)*period - cell.y, period);
      float trail = d < len ? pow(1.0 - d/len, 1.4) : 0.0;
      float lead = d < 1.0 ? 1.0 : 0.0;
      float swap = floor(t*(0.3 + 1.6*h11(c + cell.y*7.13)) + h11(cell.y*3.3 + c)*5.0);  // under 3 changes a second
      float cov = glyph(vec2(q.x*1.12 - 0.06, q.y), codeId(h21(vec2(c + swap*17.0, cell.y))), px, 0.0);
      return vec3(trail, lead, mix(0.3, cov, smoothstep(2.5, 5.0, px)));
    }
    float cellPx(vec2 uv) { vec2 f = fwidth(uv); return 1.0/max(max(f.x, f.y), 1e-4); }`;

  /* ---------- matrices ---------- */
  const M = {
    id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    mul(a, b) {
      const o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4 + r] = a[r]*b[c*4] + a[4 + r]*b[c*4 + 1] + a[8 + r]*b[c*4 + 2] + a[12 + r]*b[c*4 + 3];
      return o;
    },
    /** translate, then rotate Y, X, Z, then scale */
    model(x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
      const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
      const Ry = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1], Rx = [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1], Rz = [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      const out = M.mul(M.mul(Ry, Rx), Rz);
      for (let i = 0; i < 12; i++) out[i] *= s;
      out[12] = x; out[13] = y; out[14] = z;
      return out;
    },
    look(eye, at, roll = 0) {
      const f = M.norm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]);
      const s = M.norm(M.cross(f, [Math.sin(roll), Math.cos(roll), 0])), u = M.cross(s, f);
      return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0,
        -(s[0]*eye[0] + s[1]*eye[1] + s[2]*eye[2]), -(u[0]*eye[0] + u[1]*eye[1] + u[2]*eye[2]), f[0]*eye[0] + f[1]*eye[1] + f[2]*eye[2], 1]);
    },
    /** vertical field of view in degrees; shx, shy shift the image (lens shift) in half-screens */
    persp(fov, aspect, shx = 0, shy = 0, near = 0.1, far = 2500) {
      const f = 1/Math.tan(fov*Math.PI/360);
      return new Float32Array([f/aspect, 0, 0, 0, 0, f, 0, 0, -shx, -shy, (far + near)/(near - far), -1, 0, 0, 2*far*near/(near - far), 0]);
    },
    point(m, p) { return [m[0]*p[0] + m[4]*p[1] + m[8]*p[2] + m[12], m[1]*p[0] + m[5]*p[1] + m[9]*p[2] + m[13], m[2]*p[0] + m[6]*p[1] + m[10]*p[2] + m[14]]; },
    cross: (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]],
    norm: v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; },
  };

  /* ---------- the final pass: glow, the dark behind words, colour drain, crossfade ---------- */
  const bright = program(fullVS, `uniform sampler2D uTex; uniform vec2 uPx; in vec2 vUv; out vec4 o;
    void main() {
      vec3 c = 0.25*(texture(uTex, vUv + uPx*vec2(-1.0, -1.0)).rgb + texture(uTex, vUv + uPx*vec2(1.0, -1.0)).rgb + texture(uTex, vUv + uPx*vec2(-1.0, 1.0)).rgb + texture(uTex, vUv + uPx).rgb);
      o = vec4(max(c - 0.22, 0.0)*1.2, 1.0);
    }`);
  const blur = program(fullVS, `uniform sampler2D uTex; uniform vec2 uPx; in vec2 vUv; out vec4 o;
    void main() { o = 0.25*(texture(uTex, vUv + uPx) + texture(uTex, vUv - uPx) + texture(uTex, vUv + vec2(uPx.x, -uPx.y)) + texture(uTex, vUv - vec2(uPx.x, -uPx.y))); }`);
  const compose = program(fullVS, `uniform sampler2D uTex, uGlow, uWide, uOld; uniform vec3 uRush;
    uniform vec2 uRes; uniform float uTime, uDrain, uOldDrain, uMix, uBlack, uGlowAmt, uVig, uWipe, uExp;
    uniform sampler2D uShade; uniform float uSoft;
    in vec2 vUv; out vec4 o;
    // the stopped world: whatever is green turns to steel, and lamplight, skin and warnings keep their colour
    vec3 still(vec3 c, float k) { float l = dot(c, vec3(0.30, 0.62, 0.08)); return mix(c, l*vec3(0.88, 0.97, 1.08), k*smoothstep(0.01, 0.16, (c.g - c.r)/max(c.g, 0.004))); }
    void main() {
      // soften stair-steps, but only on outlines: each kind of solid writes its own number into alpha, so where that
      // number changes there is an edge, and the picture is read along it. Characters are never touched
      vec2 e = 1.0/vec2(textureSize(uTex, 0));
      vec3 mid = texture(uTex, vUv).rgb; vec4 kind = vec4(texture(uTex, vUv + vec2(-1.0, 1.0)*e).a, texture(uTex, vUv + e).a, texture(uTex, vUv - e).a, texture(uTex, vUv + vec2(1.0, -1.0)*e).a);
      if (max(max(kind.x, kind.y), max(kind.z, kind.w)) - min(min(kind.x, kind.y), min(kind.z, kind.w)) > 0.03) {
      const vec3 Y = vec3(0.3, 0.6, 0.1);
      float nw = sqrt(dot(texture(uTex, vUv + vec2(-0.5, 0.5)*e).rgb, Y)), ne = sqrt(dot(texture(uTex, vUv + vec2(0.5, 0.5)*e).rgb, Y)), sw = sqrt(dot(texture(uTex, vUv - 0.5*e).rgb, Y)), se = sqrt(dot(texture(uTex, vUv + vec2(0.5, -0.5)*e).rgb, Y));
      float hi = max(max(nw, ne), max(sw, se)), lo = min(min(nw, ne), min(sw, se));
      if (hi - lo > 0.03) {
        vec2 d = vec2((sw + se) - (nw + ne), (nw + sw) - (ne + se));
        d = clamp(vec2(d.x, d.y)/(min(abs(d.x), abs(d.y)) + max((nw + ne + sw + se)*0.03, 0.01)), -5.0, 5.0)*e;
        mid = 0.25*(texture(uTex, vUv - d*0.1667).rgb + texture(uTex, vUv + d*0.1667).rgb) + 0.25*(texture(uTex, vUv - d*0.5).rgb + texture(uTex, vUv + d*0.5).rgb);
      } }
      if (uRush.z > 0.0) {                                    // speed: the picture is drawn out from the point we fall toward
        vec2 d = (vUv - uRush.xy)*uRush.z; float j = hsh(gl_FragCoord.xy); mid = vec3(0.0);
        for (int i = 0; i < 8; i++) mid += texture(uTex, vUv - d*(float(i) + j)*0.125).rgb*0.125;
      }
      vec3 c = mid + (texture(uGlow, vUv).rgb*0.85 + texture(uWide, vUv).rgb*0.9)*uGlowAmt;
      if (uMix < 1.0) {
        vec3 was = texture(uOld, vUv).rgb;
        was = still(was, uOldDrain);
        if (uWipe > 0.5) {                                   // the new picture rains down over the old
          float n = hsh(vec2(floor(vUv.x*110.0), 7.0)), front = uMix*1.65 - n*0.6, y = 1.0 - vUv.y;
          if (y > front) c = was*(1.0 - 0.6*uMix);
          c += vec3(0.45, 0.95, 0.55)*exp(-abs(y - front)*90.0)*step(0.0, front)*step(front, 1.02)*0.55;
        } else c = mix(was, c, uMix);
      }
      c = still(c, uDrain);
      c = max(c*uExp, 0.0); { float top = max(c.r, max(c.g, c.b)); if (top > 0.6) c *= (0.6 + 0.4*(1.0 - exp((0.6 - top)/0.4)))/top; }      // the brightest roll off together, so amber stays amber
      c = pow(c, vec3(0.84));                       // a projector in a half-lit room swallows the darkest greys: lift them, keep black black
      float dark = texture(uShade, vUv).r;
      c *= 1.0 - (0.66 + 0.24*uSoft)*dark;                        // a tighter dark is also a lighter one, or its edge would show
      vec2 v = (vUv - 0.5)*vec2(1.25, 1.0);
      c *= 1.0 - uVig*smoothstep(0.32, 0.92, length(v));
      c *= 1.0 - uBlack;
      c *= 1.0 - 0.9*(1.0 - smoothstep(0.035, 0.095, vUv.y));      // the footer stays dark behind the slide number
      float grain = hsh(gl_FragCoord.xy + mod(floor(uTime*24.0), 61.0)*7.0) - 0.5;
      c += grain*(0.010 + c*0.07);
      o = vec4(max(c, 0.0), 1.0);
    }`.replace('void main()', 'float hsh(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }\n    void main()'));

  const shade = program(fullVS, `uniform vec2 uRes; uniform int uCount; uniform vec4 uRect[8]; uniform float uAmt[8], uSoft; in vec2 vUv; out vec4 o;
    float hsh(vec2 p) { vec3 q = fract(vec3(p.xyx)*0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
    void main() {
      vec2 p = vec2(vUv.x, 1.0 - vUv.y)*uRes;
      // full black over the words, then a long bell-shaped fall with a wandering rim: nothing to read as an edge
      float dark = 0.0, spread = uRes.y*0.085*uSoft;
      vec2 g = p/(uRes.y*0.17), gi = floor(g), gf = smoothstep(0.0, 1.0, fract(g));
      float wander = mix(mix(hsh(gi), hsh(gi + vec2(1.0, 0.0)), gf.x), mix(hsh(gi + vec2(0.0, 1.0)), hsh(gi + 1.0), gf.x), gf.y) - 0.5;
      for (int i = 0; i < uCount; i++) {
        vec2 h = uRect[i].zw*0.5;
        float round = min(min(h.x, h.y), uRes.y*0.16);
        vec2 q = abs(p - uRect[i].xy - h) - h + round;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round*1.414;       // still covers the corners
        d += wander*uRes.y*0.05*smoothstep(0.0, spread, d);
        dark = 1.0 - (1.0 - dark)*(1.0 - uAmt[i]*exp(-pow(max(d, 0.0)/spread, 2.0)));
      }
      o = vec4(dark);
    }`);
  const rect = new Float32Array(32), amt = new Float32Array(8);
  let shadow = null, shadowOf = '';
  const lite = { on: false };                                  // the light level: no reflections, no blur, fewer far things
  let glowA, glowB, wideA, wideB, gw = 0, gh = 0;
  function post(scene, { out = null, res, time, drain = 0, oldDrain = 0, mix = 1, black = 0, glow = 1, vig = 0.55, darks = [], soft = 1, old = null, wipe = false, rush = [0, 0, 0], exp = 1.4, width, height }) {
    if (lite.on) rush = [0, 0, 0];
    const w = Math.max(2, scene.w >> 2), h = Math.max(2, scene.h >> 2);
    if (w !== gw || h !== gh) {
      for (const t of [glowA, glowB, wideA, wideB]) t && t.dispose();
      gw = w; gh = h;
      glowA = target(w, h); glowB = target(w, h); wideA = target(w >> 1, h >> 1); wideB = target(w >> 1, h >> 1);
    }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const pass = (prog, to, from, px) => { to.bind(); prog.use({ uTex: from, uPx: px }); fullscreen(); };
    pass(bright, glowA, scene.tex[0], [1/scene.w, 1/scene.h]);
    pass(blur, glowB, glowA.tex[0], [1.5/w, 1.5/h]);
    pass(blur, glowA, glowB.tex[0], [2.5/w, 2.5/h]);
    if (!lite.on) {
      pass(blur, wideA, glowA.tex[0], [3/w, 3/h]);
      pass(blur, wideB, wideA.tex[0], [7/w, 7/h]);
      pass(blur, wideA, wideB.tex[0], [11/w, 11/h]);
    }
    const list = darks.slice(0, 8), sw = Math.max(2, width >> 2), sh = Math.max(2, height >> 2);
    list.forEach((d, i) => { rect.set([d.x*res, d.y*res, d.w*res, d.h*res], i*4); amt[i] = d.a ?? 1; });
    let same = `${width} ${height} ${soft} ${list.length}`;
    for (let i = 0; i < list.length; i++) same += ` ${rect[i*4].toFixed(1)} ${rect[i*4 + 1].toFixed(1)} ${rect[i*4 + 2].toFixed(1)} ${rect[i*4 + 3].toFixed(1)} ${amt[i].toFixed(3)}`;
    if (!shadow || shadow.w !== sw || shadow.h !== sh) { shadow?.dispose(); shadow = target(sw, sh); shadowOf = ''; }
    if (same !== shadowOf) { shadowOf = same; shadow.bind(); shade.use({ uRes: [width, height], uCount: list.length, uRect: rect, uAmt: amt, uSoft: soft }); fullscreen(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fbo : null);
    gl.viewport(0, 0, width, height);
    compose.use({ uTex: scene.tex[0], uGlow: glowA.tex[0], uWide: (lite.on ? glowA : wideA).tex[0], uOld: old || scene.tex[0], uRes: [width, height], uTime: time, uDrain: drain, uOldDrain: oldDrain, uMix: old ? mix : 1,
      uBlack: black, uGlowAmt: glow, uVig: vig, uShade: shadow.tex[0], uSoft: soft, uRush: rush, uExp: exp, uWipe: wipe ? 1 : 0 });
    fullscreen();
  }

  return { gl, float, lamps, LAMPS, program, programs, lazy, texture, target, mesh, fullscreen, fullVS, farVS, get atlas() { return glyphAtlas(); }, CHARS, HASH, GLSL, M, post, lite, firsts: [bright, blur, compose, shade] };
};
