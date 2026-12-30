// A small WebGL2 renderer for the pictures in README.md. No libraries, like the site itself.
//
// Every picture is the average of many quick renders. Each one moves the lamp, the lens, the shutter
// and the pixel grid by a hair, so soft shadows, depth of field, motion blur and clean edges all
// come out of the same sum.

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
layout(location=3) in vec3 aNext;
uniform mat4 uModel, uModelNext, uView;
uniform float uShutter;
uniform vec3 uShift;
uniform vec2 uBend;
out vec3 vWorld; out vec3 vNormal; out vec2 vUv; out vec4 vClip;
void main() {
  vec3 p = mix(aPos, aNext, uShutter) + uShift;
  vec3 n = aNormal;
  p.z += uBend.x * p.y * p.y + uBend.y * p.x * p.y;
  n += vec3(-uBend.y * p.y, -2.0 * uBend.x * p.y - uBend.y * p.x, 0.0) * sign(aNormal.z);
  vec4 a = uModel * vec4(p, 1.0), b = uModelNext * vec4(p, 1.0);
  vec4 w = mix(a, b, uShutter);
  vWorld = w.xyz;
  vNormal = mat3(uModel) * n;
  vUv = aUv;
  gl_Position = vClip = uView * w;
}`;

const COMMON = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vWorld; in vec3 vNormal; in vec2 vUv; in vec4 vClip;
uniform int uKind;
uniform float uAlpha, uSeed;
uniform sampler2D uTex, uTexB;
uniform vec4 uCrop;
// A different, evenly spread threshold for every pixel and every pass: transparent things need no sorting.
float dice() {
  vec2 p = floor(gl_FragCoord.xy);
  float ign = fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
  return fract(ign + uSeed);
}
float cover() {
  if (uKind == 1) return smoothstep(0.03, 0.94, texture(uTex, vUv).a);
  if (uKind == 5) return 1.0;
  if (uKind == 2) return step(0.5, texture(uTex, vUv).r);
  return 1.0;
}`;

const DEPTH = `${COMMON}
void main() {
  float a = cover() * uAlpha;
  if (a < 0.02 || a <= dice()) discard;
}`;

const FRAG = `${COMMON}
uniform vec3 uEye, uLamp, uInk, uRoom, uGlow, uGlowAt;
uniform vec2 uGlowSize;
uniform mat4 uLampView;
uniform sampler2DShadow uShadow;
uniform sampler2D uMirror;
uniform vec2 uPixel, uRough;
uniform float uColour, uShadeSide, uAmbient, uFloorAt, uMirrorPass, uGloss, uFade, uShadowOff, uTall;
uniform vec3 uWipe; // position on screen, softness, side that is in colour
out vec4 o;

float lit(vec3 w, float bias) {
  if (uShadowOff > 0.5) return 1.0;
  vec4 q = uLampView * vec4(w, 1.0);
  vec3 s = q.xyz / q.w * 0.5 + 0.5;
  if (s.x < 0.0 || s.y < 0.0 || s.x > 1.0 || s.y > 1.0 || s.z > 1.0) return 1.0;
  return texture(uShadow, vec3(s.xy, s.z - bias));
}
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
// What the studio looks like from inside: two tall lamps and a soft ceiling. Satin and steel reflect it.
float studio(vec3 d) {
  float tall = smoothstep(0.20, 0.04, abs(d.x - 0.46)) * smoothstep(-0.45, 0.1, d.y) * step(0.0, d.z);
  float back = smoothstep(0.17, 0.02, abs(d.x + 0.68)) * smoothstep(-0.4, 0.2, d.y);
  float top = smoothstep(0.35, 0.95, d.y);
  return 0.03 + 3.4 * tall + 2.2 * back + 1.2 * top;
}
float colourHere(vec2 ndc) {
  if (uWipe.y <= 0.0) return uColour;
  float side = smoothstep(uWipe.x + uWipe.y, uWipe.x - uWipe.y, ndc.x);
  return mix(1.0 - side, side, uWipe.z);
}
vec3 room(vec3 w) {
  vec2 q = (w.xy - uGlowAt.xy) / uGlowSize;
  return uRoom + uGlow * exp(-dot(q, q));
}
void main() {
  if (uMirrorPass > 0.5 && vWorld.y < uFloorAt) discard;
  float a = cover() * uAlpha;
  vec3 V = normalize(uEye - vWorld), N = normalize(vNormal);
  bool back = dot(N, V) < 0.0;
  if (back) N = -N;
  if (uKind == 4) { float g = 1.0 - pow(abs(dot(N, V)), 0.7); a = mix(uAlpha, 1.0, g); }
  if (a < 0.02 || a <= dice()) discard;
  vec3 L = uLamp - vWorld; float far = length(L); L /= far;
  float S = lit(vWorld, 0.0012);
  vec2 ndc = vClip.xy / vClip.w;
  vec3 c = vec3(0.0);

  if (uKind == 0) {                       // painted, plain
    float d = max(dot(N, L), 0.0);
    c = uInk * (uAmbient + (1.0 - uAmbient) * d * S);
  } else if (uKind == 1) {                // a person cut from a photograph
    vec4 g = texture(uTex, vUv), k = texture(uTexB, vUv);
    vec3 grey = lin(g.rgb / max(g.a, 0.001)), full = lin(k.rgb / max(k.a, 0.001));
    c = mix(grey, full, colourHere(ndc));
    c *= mix(uAmbient, 1.0, S) * uInk;
  } else if (uKind == 2) {                // lettering with sides
    if (uShadeSide > 0.5) {
      vec2 t = 1.5 / vec2(textureSize(uTex, 0));
      vec2 g = vec2(texture(uTex, vUv - vec2(t.x, 0.)).r - texture(uTex, vUv + vec2(t.x, 0.)).r,
                    texture(uTex, vUv + vec2(0., t.y)).r - texture(uTex, vUv - vec2(0., t.y)).r);
      vec3 n = normalize(vec3(g + 1e-5, 0.0));
      c = uInk * (0.05 + 0.45 * max(dot(n, L), 0.0) * S);
    } else c = uInk * mix(uAmbient, 1.0, S);
  } else if (uKind == 3) {                // the polished floor
    // Follow the reflected ray up from the floor until it meets something at that height.
    // Whatever stands nearer than this point of the floor cannot be seen in it.
    vec3 m = room(vec3(vWorld.x, 1.2, 0.0));
    float down = (uEye.y - vWorld.y) / (uEye.z - vWorld.z);
    for (int k = 0; k <= 16; k++) {
      float h = 2.4 * float(k * k) / 256.0;
      vec2 jog = uRough * h;
      vec4 q = texture(uMirror, gl_FragCoord.xy * uPixel + jog);
      float slope = max(down - jog.y * uTall, 0.02);
      float z = uEye.z - (uEye.y - vWorld.y + q.a) / slope;
      if (q.a <= h + 0.02 && z < vWorld.z + 0.04) { m = q.rgb; break; }
      if (k == 16 && z < vWorld.z) m = q.rgb;
    }
    float f = 0.10 + 0.9 * pow(1.0 - max(V.y, 0.0), 4.0);
    c = uInk * mix(0.35, 1.0, S) * max(dot(vec3(0,1,0), L), 0.0);
    float glow = exp(-dot((vWorld.xz - uGlowAt.xz) / vec2(uGlowSize.x, 3.0), (vWorld.xz - uGlowAt.xz) / vec2(uGlowSize.x, 3.0)));
    c *= 0.35 + 0.65 * glow;
    c = mix(c, m, f * uGloss);
    float away = smoothstep(2.0, uFade, uEye.z - vWorld.z);
    c = mix(c, room(vec3(vWorld.x, uFloorAt, 0.0)), away);
  } else if (uKind == 4) {                // silk
    vec3 T = normalize(cross(N, vec3(0.0, 0.0, 1.0)) + vec3(1e-4));
    float d = max(dot(N, L), 0.0), through = max(dot(-N, L), 0.0);
    vec3 R = reflect(-V, N);
    float satin = studio(normalize(R + 0.06 * T)) * 0.5 + studio(normalize(R - 0.06 * T)) * 0.5;
    float f = 0.09 + 0.5 * pow(1.0 - abs(dot(N, V)), 3.0);
    c = uInk * (0.10 + 0.62 * d * mix(0.35, 1.0, S) + 0.38 * through) + satin * f * uGloss;
  } else if (uKind == 5) {                // a photograph on paper
    if (back) c = lin(vec3(0.2)) * (0.25 + 0.75 * max(dot(N, L), 0.0) * S);
    else {
      vec2 uv = uCrop.xy + vUv * uCrop.zw;
      vec3 p = mix(lin(texture(uTex, uv).rgb), lin(texture(uTexB, uv).rgb), colourHere(ndc));
      float d = max(dot(N, L), 0.0);
      vec3 R = reflect(-V, N);
      c = p * uInk * (uAmbient + (1.0 - uAmbient) * d * S) + 0.035 * uGloss * studio(R);
    }
  } else if (uKind == 6) {                // steel
    vec3 R = reflect(-V, N);
    c = uInk * (0.10 + 0.75 * studio(R)) * mix(0.6, 1.0, S);
  } else if (uKind == 7) {                // the far wall
    c = room(vWorld);
  }
  o = vec4(c, uMirrorPass > 0.5 ? vWorld.y - uFloorAt : 1.0);
}`;

const QUAD = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * 0.5 + 0.5; gl_Position = vec4(p, 0., 1.); }`;
const COPY = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t; uniform float k; out vec4 o;
void main() { o = texture(t, v) * k; }`;
const DEVELOP = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t, ink; uniform float vignette, hasInk, exposure, clear; out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec4 s = texture(t, v);
  vec3 c = s.rgb * exposure;
  if (clear > 0.5) c /= max(s.a, 1e-4);
  c = min(c, c * (1.0 + c / 9.0) / (1.0 + c * 0.42) * 1.28);
  vec2 q = v - 0.5; c *= 1.0 - vignette * dot(q, q);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  if (hasInk > 0.5) { vec4 i = texture(ink, v); c = c * (1.0 - i.a) + i.rgb; }
  c += (h(gl_FragCoord.xy) - 0.5) / 255.0;
  o = vec4(c, clear > 0.5 ? s.a : 1.0);
}`;

export const M = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  size: (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  turn(axis, t) {
    const c = Math.cos(t);
    const s = Math.sin(t);
    if (axis === 'x') return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    if (axis === 'y') return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  },
  chain: (...all) => all.reduce((a, b) => M.mul(a, b)),
  frustum(l, r, b, t, n, f) {
    return new Float32Array([
      (2 * n) / (r - l),
      0,
      0,
      0,
      0,
      (2 * n) / (t - b),
      0,
      0,
      (r + l) / (r - l),
      (t + b) / (t - b),
      -(f + n) / (f - n),
      -1,
      0,
      0,
      (-2 * f * n) / (f - n),
      0
    ]);
  },
  look(eye, at, up = [0, 1, 0]) {
    const sub = (a, b) => a.map((v, i) => v - b[i]);
    const unit = (a) => a.map((v) => v / Math.hypot(...a));
    const cross = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = unit(sub(eye, at));
    const x = unit(cross(up, z));
    const y = cross(z, x);
    return new Float32Array([
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, eye),
      -dot(y, eye),
      -dot(z, eye),
      1
    ]);
  }
};
const SAME = M.move(0, 0, 0);

// Points that fill a square evenly however many are taken.
const spread = (i, a, b) => [(0.5 + i * a) % 1, (0.5 + i * b) % 1];
const disc = ([u, v]) => {
  const r = Math.sqrt(u);
  return [r * Math.cos(6.2831853 * v), r * Math.sin(6.2831853 * v)];
};

export function createEngine(width, height, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
    antialias: false
  });
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_float_blend');
  const soft = gl.getExtension('EXT_texture_filter_anisotropic');

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      at[name] = gl.getUniformLocation(p, name);
    }
    return { p, at };
  }
  const main = program(VERT, FRAG);
  const depth = program(VERT, DEPTH);
  const copy = program(QUAD, COPY);
  const develop = program(QUAD, DEVELOP);

  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  function target(w, h, format, withDepth) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, format === gl.RGBA32F ? gl.NEAREST : gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (withDepth) {
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    return { tex, fb, w, h };
  }
  const one = target(width, height, gl.RGBA16F, true);
  const mirror = target(width, height, gl.RGBA16F, true);
  const sum = target(width, height, gl.RGBA32F, false);
  const SHADOW = 2048;
  const shadow = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, shadow);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const shadowFb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadow, 0);

  function texture(source) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (soft) gl.texParameterf(gl.TEXTURE_2D, soft.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return tex;
  }

  // `next` is where every point will be when the shutter closes.
  function mesh({ pos, normal, uv, index, next }) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = {};
    [
      ['pos', pos, 3],
      ['normal', normal, 3],
      ['uv', uv, 2],
      ['next', next || pos, 3]
    ].forEach(([name, data, size], i) => {
      buffers[name] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {
      vao,
      count: index.length,
      update(data) {
        for (const name in data) {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, data[name]);
        }
      }
    };
  }

  function sheet(cols = 1, rows = 1) {
    const g = { pos: [], normal: [], uv: [], index: [] };
    for (let y = 0; y <= rows; y++)
      for (let x = 0; x <= cols; x++) {
        g.pos.push(x / cols - 0.5, y / rows - 0.5, 0);
        g.normal.push(0, 0, 1);
        g.uv.push(x / cols, y / rows);
      }
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const a = y * (cols + 1) + x;
        g.index.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1);
      }
    return mesh(g);
  }

  function rod(sides = 48) {
    const g = { pos: [], normal: [], uv: [], index: [] };
    for (let e = 0; e < 2; e++)
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * 6.2831853;
        g.pos.push(e - 0.5, Math.cos(t), Math.sin(t));
        g.normal.push(0, Math.cos(t), Math.sin(t));
        g.uv.push(e, i / sides);
      }
    for (let i = 0; i < sides; i++)
      g.index.push(i, i + sides + 1, i + 1, i + 1, i + sides + 1, i + sides + 2);
    return mesh(g);
  }

  function box() {
    const g = { pos: [], normal: [], uv: [], index: [] };
    for (const [n, u, v] of [
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0]
      ],
      [
        [0, 0, -1],
        [-1, 0, 0],
        [0, 1, 0]
      ],
      [
        [1, 0, 0],
        [0, 0, -1],
        [0, 1, 0]
      ],
      [
        [-1, 0, 0],
        [0, 0, 1],
        [0, 1, 0]
      ],
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1]
      ],
      [
        [0, -1, 0],
        [1, 0, 0],
        [0, 0, 1]
      ]
    ]) {
      const at = g.pos.length / 3;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ]) {
        g.pos.push(...n.map((k, i) => (k + u[i] * a + v[i] * b) / 2));
        g.normal.push(...n);
        g.uv.push((a + 1) / 2, (b + 1) / 2);
      }
      g.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    return mesh(g);
  }

  function drawAll(pr, scene, view, s, which) {
    gl.useProgram(pr.p);
    const u = pr.at;
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform1f(u.uShutter, s.shutter);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uTexB, 1);
    scene.items.forEach((it, i) => {
      if (
        it.hidden ||
        (which === 'shadow' && it.noShadow) ||
        (which === 'mirror' && (it.kind === 3 || it.noMirror))
      )
        return;
      gl.uniform1i(u.uKind, it.kind || 0);
      gl.uniform1f(u.uAlpha, it.alpha ?? 1);
      gl.uniform1f(u.uSeed, (s.i * 0.6180339887 + i * 0.37) % 1);
      gl.uniformMatrix4fv(u.uModel, false, it.model || SAME);
      gl.uniformMatrix4fv(u.uModelNext, false, it.next || it.model || SAME);
      gl.uniform2fv(u.uBend, it.bend || [0, 0]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, it.tex || null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, it.texB || it.tex || null);
      if (which !== 'shadow') {
        gl.uniform3fv(u.uInk, it.ink || [1, 1, 1]);
        gl.uniform1f(u.uColour, it.colour ?? 0);
        gl.uniform1f(u.uAmbient, it.ambient ?? 0.3);
        gl.uniform1f(u.uGloss, it.gloss ?? 1);
        gl.uniform4fv(u.uCrop, it.crop || [0, 0, 1, 1]);
        gl.uniform3fv(u.uWipe, it.wipe || [0, 0, 1]);
      }
      gl.bindVertexArray(it.mesh.vao);
      const slices = it.depth ? 14 : 0;
      for (let k = slices; k >= 0; k--) {
        gl.uniform3f(u.uShift, 0, 0, k ? -(it.depth * (k - s.slice)) / slices : 0);
        if (which !== 'shadow') gl.uniform1f(u.uShadeSide, k ? 1 : 0);
        gl.drawElements(gl.TRIANGLES, it.mesh.count, gl.UNSIGNED_INT, 0);
      }
    });
  }

  function fill(pr, set, blend) {
    gl.useProgram(pr.p);
    gl.disable(gl.DEPTH_TEST);
    if (blend) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
    }
    set(pr.at);
    gl.bindVertexArray(quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }

  function render(scene) {
    const cam = scene.camera;
    const n = scene.samples || 64;
    const lamp = scene.lamp;
    gl.enable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < n; i++) {
      const lens = disc(spread(i, 0.7548776662, 0.5698402909));
      const bulb = disc(spread(i, 0.8191725134, 0.6710436067));
      const px = spread(i, 0.4142135623, 0.7320508075);
      const s = { i, shutter: (i + 0.5) / n, slice: (i * 0.6180339887) % 1 };
      const at = lamp.at.map(
        (v, k) => v + (k === 0 ? bulb[0] : k === 1 ? bulb[1] * 0.6 : 0) * lamp.radius
      );
      const lampView = M.mul(
        M.frustum(-lamp.wide, lamp.wide, -lamp.wide, lamp.wide, 1, 40),
        M.look(at, lamp.to)
      );

      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFb);
      gl.viewport(0, 0, SHADOW, SHADOW);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      if (!scene.noShadows) drawAll(depth, scene, lampView, s, 'shadow');

      // The lens moves, and the frame shifts with it so the plane in focus stays put.
      const eye = [cam.eye[0] + lens[0] * cam.lens, cam.eye[1] + lens[1] * cam.lens, cam.eye[2]];
      const near = 0.1;
      const f = cam.focus;
      const jx = ((px[0] - 0.5) * 2) / width;
      const jy = ((px[1] - 0.5) * 2) / height;
      const [l, r, b, t] = cam.frame; // edges of the picture on the plane in focus, relative to the eye
      const k = near / f;
      const dx = eye[0] - cam.eye[0];
      const dy = eye[1] - cam.eye[1];
      const proj = M.frustum((l - dx) * k, (r - dx) * k, (b - dy) * k, (t - dy) * k, near, 60);
      proj[8] += jx;
      proj[9] += jy;
      const view = M.mul(proj, M.move(-eye[0], -eye[1], -eye[2]));

      const shared = (mirrored) => {
        const u = main.at;
        gl.useProgram(main.p);
        gl.uniform3fv(u.uEye, mirrored ? [eye[0], 2 * scene.floor - eye[1], eye[2]] : eye);
        gl.uniform3fv(u.uLamp, at);
        gl.uniformMatrix4fv(u.uLampView, false, lampView);
        gl.uniform3fv(u.uRoom, scene.room || [0, 0, 0]);
        gl.uniform3fv(u.uGlow, scene.glow || [0, 0, 0]);
        gl.uniform3fv(u.uGlowAt, scene.glowAt || [0, 0, 0]);
        gl.uniform2fv(u.uGlowSize, scene.glowSize || [1, 1]);
        gl.uniform1f(u.uFloorAt, scene.floor ?? -99);
        gl.uniform1f(u.uMirrorPass, mirrored ? 1 : 0);
        gl.uniform1f(u.uFade, scene.fade || 12);
        gl.uniform1f(u.uShadowOff, scene.noShadows ? 1 : 0);
        gl.uniform2f(u.uPixel, 1 / width, 1 / height);
        gl.uniform1f(u.uTall, (t - b) / f);
        const rough = scene.rough || 0;
        gl.uniform2f(u.uRough, lens[1] * rough * 0.35, lens[0] * rough);
        gl.uniform1i(u.uShadow, 2);
        gl.uniform1i(u.uMirror, 3);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, shadow);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, mirrored ? null : mirror.tex);
      };
      gl.viewport(0, 0, width, height);
      if (scene.floor !== undefined) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, mirror.fb);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        shared(true);
        const flip = new Float32Array([
          1,
          0,
          0,
          0,
          0,
          -1,
          0,
          0,
          0,
          0,
          1,
          0,
          0,
          2 * scene.floor,
          0,
          1
        ]);
        drawAll(main, scene, M.mul(view, flip), s, 'mirror');
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, one.fb);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      shared(false);
      drawAll(main, scene, view, s, 'main');

      gl.bindFramebuffer(gl.FRAMEBUFFER, sum.fb);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, one.tex);
      fill(copy, (u) => gl.uniform1f(u.k, 1 / n), true);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sum.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, scene.lettering || null);
    fill(develop, (u) => {
      gl.uniform1i(u.t, 0);
      gl.uniform1i(u.ink, 1);
      gl.uniform1f(u.hasInk, scene.lettering ? 1 : 0);
      gl.uniform1f(u.vignette, scene.vignette || 0);
      gl.uniform1f(u.exposure, scene.exposure || 1);
      gl.uniform1f(u.clear, options.clear ? 1 : 0);
    });
  }

  return { canvas, gl, texture, mesh, sheet, rod, box, render };
}

export async function photo(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error('No photograph at ' + url);
  return createImageBitmap(await reply.blob(), {
    premultiplyAlpha: 'premultiply',
    imageOrientation: 'flipY'
  });
}

export async function font(family, weight, file) {
  const face = new FontFace(family, `url(/node_modules/@fontsource/${file})`, {
    weight: String(weight)
  });
  document.fonts.add(await face.load());
}
export const fonts = () =>
  Promise.all([
    font('Archivo', 800, 'archivo/files/archivo-latin-800-normal.woff2'),
    font('Syne', 700, 'syne/files/syne-latin-700-normal.woff2'),
    font('Jakarta', 500, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'),
    font('Jakarta', 700, 'plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2')
  ]);

// A word as a mask. Returns its texture and its shape, so it can be set at any height.
export function word(engine, text, { px = 700, tracking = -0.04 } = {}) {
  const c = document.createElement('canvas');
  const x = c.getContext('2d');
  const set = () => {
    x.font = `800 ${px}px Archivo`;
    x.letterSpacing = `${tracking * px}px`;
  };
  set();
  const m = x.measureText(text);
  const pad = 24;
  const cap = m.actualBoundingBoxAscent;
  const wide = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
  c.width = Math.ceil(wide + pad * 2);
  c.height = Math.ceil(cap + pad * 2);
  set();
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.filter = 'blur(2px)';
  x.fillText(text, pad + m.actualBoundingBoxLeft, pad + cap);
  return { tex: engine.texture(c), wide: c.width / cap, tall: c.height / cap, ink: wide / cap };
}
