// Zero-dependency WebGL2 Liquid-Cloth Ripple & Silver-to-Colour Dispersion Shader.
// Activated lazily on desktop hover over Collection campaign plates; auto-pauses 0% GPU at rest.

const VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;

uniform vec2 uPointer;
uniform vec2 uVelocity;
uniform float uHover;
uniform float uTime;

out vec2 vUv;
out float vWave;

void main() {
  vec2 uv = aUv;
  float dist = distance(uv, uPointer);
  float speed = clamp(length(uVelocity), 0.0, 1.5);

  // Weighted silk-and-wool displacement wave radiating softly from cursor motion.
  float falloff = exp(-dist * 4.2);
  float ripple = sin(dist * 22.0 - uTime * 5.2) * falloff * (0.012 * uHover + 0.022 * speed);
  vec2 push = uVelocity * falloff * 0.032;

  vUv = uv;
  vWave = ripple;
  gl_Position = vec4(aPos + push + vec2(0.0, ripple * 0.65), 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in float vWave;

uniform sampler2D uTexBW;
uniform sampler2D uTexColor;
uniform vec2 uPointer;
uniform vec2 uVelocity;
uniform float uHover;
uniform float uTime;
uniform float uHasColor;

out vec4 outColor;

void main() {
  vec2 uv = vUv;
  float dist = distance(uv, uPointer);
  float speed = clamp(length(uVelocity), 0.0, 1.5);
  float falloff = exp(-dist * 4.2);

  // Subtle fabric UV distortion + whisper-fine optical dispersion along wave crest.
  vec2 dir = normalize(uv - uPointer + vec2(0.0001));
  vec2 disp = dir * vWave * 0.55 - uVelocity * falloff * 0.018;
  vec2 sampleUv = clamp((uv - 0.5) / (1.0 + uHover * 0.025) + 0.5 + disp, 0.002, 0.998);

  vec3 bw = texture(uTexBW, sampleUv).rgb;
  vec3 col;

  if (uHasColor > 0.5) {
    float chroma = (abs(vWave) * 0.85 + speed * falloff * 0.007) * uHover;
    float r = texture(uTexColor, clamp(sampleUv + dir * chroma, 0.002, 0.998)).r;
    float g = texture(uTexColor, sampleUv).g;
    float b = texture(uTexColor, clamp(sampleUv - dir * chroma, 0.002, 0.998)).b;
    col = vec3(r, g, b);
  } else {
    col = bw;
  }

  // Fluid organic aperture blooming silver monochrome into full natural colour.
  float organic = sin(uv.x * 9.0 + uTime * 1.4) * cos(uv.y * 8.0 - uTime * 1.2) * 0.025;
  float radius = uHover * 1.45;
  float mask = 1.0 - smoothstep(radius - 0.22, radius + 0.06, dist + organic);
  vec3 rgb = mix(bw, col, clamp(mask * step(0.004, uHover), 0.0, 1.0));

  // Delicate grazing cloth sheen along raised wave ridges.
  float sheen = max(0.0, vWave) * 2.2 * uHover;
  rgb += vec3(0.95, 0.97, 1.0) * sheen;

  outColor = vec4(rgb, 1.0);
}
`;

function compile(gl, type, src) {
  var shader = gl.createShader(type);

  gl.shaderSource(shader, src);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }

  return shader;
}

function createGrid(gl, segs) {
  var pos = [];
  var uv = [];
  var idx = [];

  for (var y = 0; y <= segs; y += 1) {
    var v = y / segs;

    for (var x = 0; x <= segs; x += 1) {
      var u = x / segs;

      pos.push(u * 2 - 1, 1 - v * 2);
      uv.push(u, v);
    }
  }

  for (var row = 0; row < segs; row += 1) {
    for (var col = 0; col < segs; col += 1) {
      var a = row * (segs + 1) + col;
      var b = a + 1;
      var c = a + segs + 1;
      var d = c + 1;

      idx.push(a, b, c, b, d, c);
    }
  }

  var vao = gl.createVertexArray();
  var pBuf = gl.createBuffer();
  var uBuf = gl.createBuffer();
  var iBuf = gl.createBuffer();

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, pBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, uBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  return {
    count: idx.length,
    dispose: function () {
      gl.deleteBuffer(pBuf);
      gl.deleteBuffer(uBuf);
      gl.deleteBuffer(iBuf);
      gl.deleteVertexArray(vao);
    },
    vao: vao
  };
}

export function createClothPlateEngine(canvas, bwUrl, colorUrl, onReady) {
  var gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: false,
    powerPreference: 'high-performance'
  });

  if (!gl) {
    return null;
  }

  var vs = compile(gl, gl.VERTEX_SHADER, VERT);
  var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);

  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  var program = gl.createProgram();

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  var mesh = createGrid(gl, 24);
  var uniforms = {
    hasColor: gl.getUniformLocation(program, 'uHasColor'),
    hover: gl.getUniformLocation(program, 'uHover'),
    pointer: gl.getUniformLocation(program, 'uPointer'),
    texBW: gl.getUniformLocation(program, 'uTexBW'),
    texColor: gl.getUniformLocation(program, 'uTexColor'),
    time: gl.getUniformLocation(program, 'uTime'),
    velocity: gl.getUniformLocation(program, 'uVelocity')
  };

  var state = {
    bwReady: false,
    bwTex: null,
    colorReady: false,
    colorTex: null,
    destroyed: false,
    hover: 0,
    hoverTarget: 0,
    lastFrame: 0,
    ptrX: 0.5,
    ptrY: 0.5,
    raf: 0,
    targetPtrX: 0.5,
    targetPtrY: 0.5,
    velX: 0,
    velY: 0
  };

  function upload(img) {
    if (state.destroyed) {
      return null;
    }

    var tex = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  function loadTex(url, done) {
    var img = new Image();

    img.decoding = 'async';
    img.onload = function () {
      var tex = upload(img);

      if (tex) {
        done(tex);
        wake();
      }
    };
    img.src = url;
  }

  function resize() {
    if (state.destroyed) {
      return;
    }

    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function render(now) {
    if (state.destroyed || document.hidden) {
      state.raf = 0;
      return;
    }

    if (!state.bwReady) {
      state.raf = 0;
      return;
    }

    var dt = state.lastFrame ? Math.min(0.05, (now - state.lastFrame) / 1000) : 0.016;

    state.lastFrame = now;
    resize();

    var follow = 1 - Math.exp(-dt * 9.5);
    var prevX = state.ptrX;
    var prevY = state.ptrY;

    state.ptrX += (state.targetPtrX - state.ptrX) * follow;
    state.ptrY += (state.targetPtrY - state.ptrY) * follow;

    var instantVx = ((state.ptrX - prevX) / Math.max(dt, 0.008)) * 0.14;
    var instantVy = ((state.ptrY - prevY) / Math.max(dt, 0.008)) * 0.14;

    state.velX = state.velX * Math.pow(0.86, dt * 60) + instantVx * 0.3;
    state.velY = state.velY * Math.pow(0.86, dt * 60) + instantVy * 0.3;
    state.hover += (state.hoverTarget - state.hover) * (1 - Math.exp(-dt * 6.5));

    gl.useProgram(program);
    gl.bindVertexArray(mesh.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, state.bwTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, state.colorReady ? state.colorTex : state.bwTex);

    gl.uniform1i(uniforms.texBW, 0);
    gl.uniform1i(uniforms.texColor, 1);
    gl.uniform1f(uniforms.hasColor, state.colorReady ? 1 : 0);
    gl.uniform1f(uniforms.hover, state.hover);
    gl.uniform2f(uniforms.pointer, state.ptrX, state.ptrY);
    gl.uniform2f(uniforms.velocity, state.velX, state.velY);
    gl.uniform1f(uniforms.time, now * 0.001);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);

    var moving =
      state.hoverTarget > 0.5 || state.hover > 0.008 || Math.hypot(state.velX, state.velY) > 0.003;

    if (moving) {
      state.raf = requestAnimationFrame(render);
    } else {
      state.raf = 0;
      state.lastFrame = 0;
    }
  }

  function wake() {
    if (!state.raf && !state.destroyed && !document.hidden) {
      state.raf = requestAnimationFrame(render);
    }
  }

  loadTex(bwUrl, function (tex) {
    state.bwTex = tex;
    state.bwReady = true;

    if (typeof onReady === 'function') {
      onReady();
    }
  });
  loadTex(colorUrl, function (tex) {
    state.colorTex = tex;
    state.colorReady = true;
  });

  return {
    destroy: function () {
      state.destroyed = true;

      if (state.raf) {
        cancelAnimationFrame(state.raf);
        state.raf = 0;
      }

      if (state.bwTex) gl.deleteTexture(state.bwTex);
      if (state.colorTex) gl.deleteTexture(state.colorTex);
      mesh.dispose();
      gl.deleteProgram(program);

      var lose = gl.getExtension('WEBGL_lose_context');

      if (lose) {
        lose.loseContext();
      }
    },
    setHover: function (active, nx, ny) {
      state.hoverTarget = active ? 1 : 0;

      if (typeof nx === 'number' && typeof ny === 'number') {
        state.targetPtrX = Math.max(0, Math.min(1, nx));
        state.targetPtrY = Math.max(0, Math.min(1, ny));
      }

      wake();
    }
  };
}
