// The six cloths of the Materials Lab, woven, knitted and grained in a shader and lit from the side.
// These are drawings of how each cloth is built, not photographs of it.
import { materialsArchive } from '/src/js/data/materials.js';
import { fonts } from './engine.js';

const SHORT = {
  wool: 'Wool',
  knitwear: 'Knit',
  denim: 'Denim',
  calfskin: 'Calfskin',
  technical: 'Ripstop',
  cotton: 'Poplin'
};

export const FPS = 60;
const LENGTH = 9;
export const FRAMES = LENGTH * FPS;
const [W, H] = [1280, 640];

const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform float uTime; uniform vec2 uJog; uniform vec2 uSize; out vec4 o;
const float PI = 3.14159265;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.7)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
float dome(float x) { return sqrt(max(1. - x * x, 0.)); }

// Height in x; what is on top in y: 0 warp, 1 weft, anything else its own.
vec2 weave(vec2 p, int kind) {
  vec2 c = floor(p), f = fract(p) * 2. - 1.;
  float up;
  if (kind == 0) { float d = mod(floor(c.x / 6.), 2.) < .5 ? c.x + c.y : c.y - c.x; up = step(mod(d, 4.), 1.5); }
  else if (kind == 2) up = step(mod(c.x + c.y, 4.), 2.5);
  else up = mod(c.x + c.y, 2.);
  float thick = 1.;
  // How far along its float each thread is decides how high it rides.
  float warp = dome(f.x * 1.02) * (up > .5 ? .72 + .28 * dome(f.y * .8) : .30 * dome(f.x));
  float weft = dome(f.y * 1.02) * (up < .5 ? .72 + .28 * dome(f.x * .8) : .30 * dome(f.y));
  float a = warp > weft ? 0. : 1.;
  float along = a < .5 ? p.y : p.x, side = a < .5 ? f.x : f.y;
  float twist = sin((along * 5.5 + side * 1.5 + h1(a < .5 ? vec2(c.x, 3.) : vec2(c.y, 9.)) * 9.) * PI);
  float slub = noise(a < .5 ? vec2(c.x * 7.3, p.y * .35) : vec2(p.x * .35, c.y * 7.3)) - .5;
  return vec2(max(warp, weft) * (thick + .16 * slub) + twist * .035, a);
}
vec2 cloth(vec2 p, int kind) {
  if (kind == 0) {
    vec2 q = p + .010 * (vec2(fbm(p * 38.), fbm(p * 38. + 5.)) - .5);
    vec2 w = weave(q * 33., 0); float hair = fbm(vec2(p.x + p.y, p.x - p.y) * vec2(46., 150.));
    return vec2(w.x * .0125 + (hair - .5) * .030, w.y);
  }
  if (kind == 1) {
    vec2 q = p * vec2(8., 10.5) + .10 * (vec2(noise(p * 9.), noise(p * 9. + 4.)) - .5);
    float col = floor(q.x), x = fract(q.x) - .5, s = sign(x);
    float y = q.y - abs(x) * 1.75, row = floor(y); vec2 f = vec2(abs(x) * 4. - 1., (fract(y) - .5) * 2.);
    float strand = dome(clamp(f.x * .97, -1., 1.)) * (.28 + .72 * pow(dome(f.y * .97), .8));
    float ply = sin((y * 2.6 - f.x * .55) * PI * 2.) * .055 + (fbm(vec2(q.x * 7. + y * 3. * s, y * 9.) + s * 3.) - .5) * .22;
    return vec2((strand + ply * strand) * .088, h1(vec2(col * 2. + s, row)));
  }
  if (kind == 2) { vec2 w = weave(p * 24., 2); return vec2(w.x * .036, w.y); }
  if (kind == 3) {
    vec2 q = p * 31. + 2.6 * vec2(fbm(p * 4.), fbm(p * 4. + 9.)); vec2 i = floor(q), f = fract(q); float a = 9., b = 9.; vec2 id = i;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y); float d = length(g + .15 + .7 * h2(i + g) - f);
      if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d;
    }
    float e = smoothstep(.0, .24, b - a), soft = smoothstep(.0, .9, b - a);
    return vec2(e * .008 + soft * .013 + .007 * h1(id) + (fbm(p * 90.) - .5) * .009 + .05 * fbm(p * 3.2), e);
  }
  if (kind == 4) {
    vec2 w = weave(p * 44., 4); vec2 g = abs(fract(p * 5.5) - .5); float rib = smoothstep(.45, .475, max(g.x, g.y));
    return vec2(w.x * .013 + rib * .020, w.y + 2. * rib);
  }
  vec2 w = weave(p * 54., 5); float fold = p.x * 1.5 + p.y * .9; return vec2(w.x * .0105 + .055 * pow(.5 + .5 * sin(fold * 5. + 1.2 * noise(p * 2.)), 3.), w.y);
}
vec3 dye(int kind, vec2 s, vec2 p) {
  float m = fbm(p * 60.);
  if (kind == 0) return mix(vec3(.075, .088, .125), vec3(.235, .24, .265), s.y * .8) * (.55 + .9 * m);
  if (kind == 1) return vec3(.80, .66, .47) * (.72 + .22 * s.y + .25 * m);
  if (kind == 2) return s.y < .5 ? vec3(.045, .085, .235) * (.55 + 1.0 * noise(vec2(floor(p.x * 24.) * 3.1, p.y * 9.))) : vec3(.66, .67, .66);
  if (kind == 3) return vec3(.150, .040, .027) * (.75 + .5 * m) * mix(.45, 1., s.y);
  if (kind == 4) return mix(vec3(.105, .128, .062), vec3(.16, .185, .10), step(1.5, s.y));
  return vec3(.62, .63, .64) * (.93 + .1 * m);
}
void main() {
  vec2 px = gl_FragCoord.xy + uJog; px.y = uSize.y - px.y;
  // Three across and two down, each cut with pinking shears.
  vec2 cell = vec2(uSize.x / 3., uSize.y / 2.), id = floor(px / cell), q = px - (id + .5) * cell;
  int kind = int(id.x + id.y * 3.);
  float tilt = (h1(id + 3.) - .5) * .05; q = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * q;
  q.y += 22.;
  vec2 half_ = vec2(196., 124.); const float tooth = 11.;
  vec2 e = half_ - abs(q);
  float zig = tooth * .5 * abs(fract((abs(q.x) > half_.x - 14. && e.x < e.y ? q.y : q.x) / tooth) * 2. - 1.);
  float edge = min(e.x, e.y) - zig;
  float phase = uTime / 9. * 2. * PI;
  vec3 paper = vec3(0.);
  if (edge < 0.) { o = vec4(paper, 1.); return; }
  vec2 p = q / 250.; p.y = -p.y;
  // The cloth is never quite flat.
  float swell = .030 * sin(p.x * 5.1 + p.y * 2.2 + phase + float(kind)) + .018 * sin(p.y * 7.3 - p.x * 2. - phase + float(kind) * 2.);
  float gx = .030 * 5.1 * cos(p.x * 5.1 + p.y * 2.2 + phase + float(kind)) - .018 * 2. * cos(p.y * 7.3 - p.x * 2. - phase + float(kind) * 2.);
  float gy = .030 * 2.2 * cos(p.x * 5.1 + p.y * 2.2 + phase + float(kind)) + .018 * 7.3 * cos(p.y * 7.3 - p.x * 2. - phase + float(kind) * 2.);
  p += vec2(gx, gy) * .02;
  const float E = .0016;
  vec2 s = cloth(p, kind);
  vec3 n = normalize(vec3((cloth(p - vec2(E, 0), kind).x - cloth(p + vec2(E, 0), kind).x) / (2. * E) - gx, (cloth(p - vec2(0, E), kind).x - cloth(p + vec2(0, E), kind).x) / (2. * E) - gy, 1.));
  float turn = phase + .6;
  vec3 L = normalize(vec3(cos(turn) * .9, .55 + .35 * sin(turn), .62)), V = vec3(0, 0, 1), Hf = normalize(L + V);
  float sh = 1.;
  for (int k = 1; k <= 6; k++) { float t = float(k) * .0052; sh = min(sh, 1. - smoothstep(0., .012, cloth(p + L.xy * t, kind).x - s.x - L.z * t)); }
  sh = mix(.25, 1., sh);
  float d = max(dot(n, L), 0.), wrap = max((dot(n, L) + .4) / 1.4, 0.);
  float shiny = kind == 3 ? 24. : kind == 4 ? 26. : kind == 5 ? 14. : 8.;
  float gloss = kind == 3 ? .26 : kind == 4 ? .14 : kind == 5 ? .07 : .035;
  float fuzz = (kind < 2 ? .10 : .02) * pow(1. - n.z, 1.5);
  vec3 base = dye(kind, s, p);
  float grey = dot(base, vec3(.30, .59, .11));
  // Colour comes round with the light, one swatch after another.
  float on = .5 + .5 * cos(phase - PI - (id.x - 1.) * .75 - (id.y - .5) * .5 - q.x / 520.);
  on = smoothstep(.34, .62, on);
  base = mix(vec3(grey), base, on);
  float ao = kind == 1 ? mix(.35, 1., smoothstep(0., .06, s.x)) : kind == 2 ? mix(.55, 1., smoothstep(0., .035, s.x)) : 1.;
  vec3 c = base * (.10 + 1.55 * mix(wrap * wrap, d, .6) * sh) * ao + gloss * pow(max(dot(n, Hf), 0.), shiny) * sh + fuzz * grey;
  c *= smoothstep(-.5, 2.5, edge) * .35 + .65;
  o = vec4(c, 1.);
}`;

export async function make({ samples = 16 }) {
  await fonts();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_float_blend');
  const build = (fs) => {
    const p = gl.createProgram();
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, fs]
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p');
    gl.linkProgram(p);
    return p;
  };
  const loom = build(FRAG);
  const print = build(`#version 300 es
precision highp float; uniform sampler2D t; uniform float k; out vec4 o;
void main() { vec3 c = texelFetch(t, ivec2(gl_FragCoord.xy), 0).rgb * k; o = vec4(pow(c / (1. + c * .18), vec3(1. / 2.2)), 1.); }`);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const sum = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.viewport(0, 0, W, H);

  const page = document.createElement('canvas');
  [page.width, page.height] = [W, H];
  const x = page.getContext('2d');
  return function draw(f) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(loom);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform2f(gl.getUniformLocation(loom, 'uSize'), W, H);
    gl.uniform1f(gl.getUniformLocation(loom, 'uTime'), f / FPS);
    for (let i = 0; i < samples; i++) {
      gl.uniform2f(
        gl.getUniformLocation(loom, 'uJog'),
        ((0.5 + i * 0.7548776662) % 1) - 0.5,
        ((0.5 + i * 0.5698402909) % 1) - 0.5
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(print);
    gl.uniform1f(gl.getUniformLocation(print, 'k'), 1 / samples);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    x.drawImage(canvas, 0, 0);
    x.fillStyle = '#fff';
    materialsArchive.forEach((m, i) => {
      const left = (i % 3) * (W / 3);
      const line = Math.floor(i / 3) * (H / 2) + 291;
      x.textAlign = 'left';
      x.font = '800 24px Archivo';
      x.letterSpacing = '-0.6px';
      x.fillText(SHORT[m.slug].toUpperCase(), left + 19, line);
      x.textAlign = 'right';
      x.font = '500 17px Jakarta';
      x.letterSpacing = '0px';
      x.fillText(m.weightRange.split(' / ')[0], left + W / 3 - 19, line);
    });
    return page;
  };
}
