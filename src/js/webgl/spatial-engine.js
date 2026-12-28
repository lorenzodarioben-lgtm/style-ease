// Zero-dependency WebGL2 Giant Globe Archive Engine.
// Projects every garment plate onto the curved surface of a colossal 3D sphere (radius R = 14.5)
// using subdivided 12x12 spherical meshes, exact analytic ray-sphere hit-testing, oil-damped
// target-spring drag physics (zero velocity scale pumping), organic cursor colour-bleed, and grain.

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
layout(location = 1) in vec2 aUv;

uniform vec2 uTileAngle;
uniform vec2 uTileSpan;
uniform float uRadius;
uniform float uCamZ;
uniform float uFocal;
uniform float uAspect;
uniform float uHover;

out vec2 vUv;
out float vHorizon;
out float vFacing;

void main() {
  // Map each vertex of the subdivided card directly onto the colossal spherical surface.
  // aPos.x in [-0.5, 0.5] (west->east), aPos.y in [-0.5, 0.5] (top->bottom, so -aPos.y is north).
  float lon = uTileAngle.x + aPos.x * uTileSpan.x;
  float lat = uTileAngle.y - aPos.y * uTileSpan.y;

  // Hover lifts the tile gently outward along the sphere normal; dragging NEVER scales tiles.
  float r = uRadius + uHover * 0.14;

  float cosLat = cos(lat);
  float sinLat = sin(lat);
  float cosLon = cos(lon);
  float sinLon = sin(lon);

  vec3 sphereNormal = vec3(sinLon * cosLat, sinLat, cosLon * cosLat);
  vec3 worldPos = sphereNormal * r;

  float depth = max(0.6, uCamZ - worldPos.z);
  float persp = uFocal / depth;

  vec2 ndc = vec2(worldPos.x * persp / uAspect, worldPos.y * persp);

  vec3 viewDir = normalize(vec3(0.0, 0.0, uCamZ) - worldPos);
  vUv = aUv;
  vHorizon = clamp(cosLon * cosLat, 0.0, 1.0);
  vFacing = clamp(dot(sphereNormal, viewDir), 0.0, 1.0);

  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in float vHorizon;
in float vFacing;

uniform sampler2D uTexBW;
uniform sampler2D uTexColor;
uniform float uHasBW;
uniform float uHasColor;
uniform float uHover;
uniform float uColourAll;
uniform vec2 uHoverUv;
uniform float uTime;
uniform float uDimmed;

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  // Subtle interior crop zoom only when illuminated on hover.
  vec2 uv = (vUv - 0.5) / (1.0 + uHover * 0.028) + 0.5;

  vec3 bw = uHasBW > 0.5 ? texture(uTexBW, uv).rgb : vec3(0.08);
  vec3 col = uHasColor > 0.5 ? texture(uTexColor, uv).rgb : bw;

  // Fluid organic aperture blooming from the exact 3D-projected pointer position on the card.
  vec2 aspectUv = vec2(vUv.x * 0.8, vUv.y);
  vec2 aspectPtr = vec2(uHoverUv.x * 0.8, uHoverUv.y);
  float dist = length(aspectUv - aspectPtr);
  float ripple = sin(vUv.x * 10.0 + uTime * 2.0) * cos(vUv.y * 12.0 - uTime * 1.6) * 0.018;
  float radius = uHover * 1.48;
  float aperture = 1.0 - smoothstep(radius - 0.16, radius + 0.04, dist + ripple);
  float mixAmt = clamp(max(aperture * step(0.005, uHover), uColourAll), 0.0, 1.0);

  vec3 rgb = mix(bw, col, mixAmt);

  // Subtle spherical shading & refined depth falloff across the colossal globe horizon.
  float horizonFade = smoothstep(0.68, 0.992, vHorizon);
  float surfaceLight = mix(0.76, 1.0, pow(vFacing, 0.7));
  rgb *= surfaceLight * mix(0.42, 1.0, horizonFade);
  rgb *= mix(1.0, 0.22, uDimmed);

  // Delicate 35mm monochrome grain.
  float grain = (hash(vUv * 420.0 + fract(uTime * 0.3)) - 0.5) * 0.022;
  rgb += grain * horizonFade;

  // Crisp 1px architectural perimeter frame that brightens to pure white on hover.
  vec2 edge = min(vUv, 1.0 - vUv);
  float border = 1.0 - smoothstep(0.002, 0.0065, min(edge.x * 0.8, edge.y));
  vec3 frameCol = mix(vec3(0.22), vec3(1.0), uHover) * horizonFade;
  rgb = mix(rgb, frameCol, border * mix(0.65, 1.0, uHover));

  outColor = vec4(rgb, 1.0);
}
`;

function compileShader(gl, type, source) {
  var shader = gl.createShader(type);

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    var info = gl.getShaderInfoLog(shader);

    gl.deleteShader(shader);
    throw new Error('Shader compile failed: ' + info);
  }

  return shader;
}

function createProgram(gl) {
  var vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  var fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  var program = gl.createProgram();

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error('Program link failed: ' + gl.getProgramInfoLog(program));
  }

  return program;
}

function createCardGeometry(gl, segs) {
  var positions = [];
  var uvs = [];
  var indices = [];

  for (var y = 0; y <= segs; y += 1) {
    var v = y / segs;

    for (var x = 0; x <= segs; x += 1) {
      var u = x / segs;

      positions.push(u - 0.5, v - 0.5);
      uvs.push(u, v);
    }
  }

  for (var row = 0; row < segs; row += 1) {
    for (var col = 0; col < segs; col += 1) {
      var a = row * (segs + 1) + col;
      var b = a + 1;
      var c = a + segs + 1;
      var d = c + 1;

      indices.push(a, b, c, b, d, c);
    }
  }

  var vao = gl.createVertexArray();
  var posBuf = gl.createBuffer();
  var uvBuf = gl.createBuffer();
  var idxBuf = gl.createBuffer();

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.bindVertexArray(null);

  return {
    count: indices.length,
    dispose: function () {
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteVertexArray(vao);
    },
    vao: vao
  };
}

function createPlaceholderTexture(gl) {
  var tex = gl.createTexture();

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([18, 18, 18, 255])
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return tex;
}

function wrapMod(value, span) {
  var result = ((value % span) + span) % span;

  return result > span * 0.5 ? result - span : result;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function createSpatialArchiveEngine(canvas, items, callbacks) {
  var gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance'
  });

  if (!gl) {
    return null;
  }

  var cb = callbacks || {};
  var allowWheelPan = cb.allowWheelPan !== false;
  var program;
  var geometry;
  var placeholder;

  try {
    program = createProgram(gl);
    geometry = createCardGeometry(gl, 12);
    placeholder = createPlaceholderTexture(gl);
  } catch {
    return null;
  }

  var uniforms = {
    aspect: gl.getUniformLocation(program, 'uAspect'),
    camZ: gl.getUniformLocation(program, 'uCamZ'),
    colourAll: gl.getUniformLocation(program, 'uColourAll'),
    dimmed: gl.getUniformLocation(program, 'uDimmed'),
    focal: gl.getUniformLocation(program, 'uFocal'),
    hasBW: gl.getUniformLocation(program, 'uHasBW'),
    hasColor: gl.getUniformLocation(program, 'uHasColor'),
    hover: gl.getUniformLocation(program, 'uHover'),
    hoverUv: gl.getUniformLocation(program, 'uHoverUv'),
    radius: gl.getUniformLocation(program, 'uRadius'),
    texBW: gl.getUniformLocation(program, 'uTexBW'),
    texColor: gl.getUniformLocation(program, 'uTexColor'),
    tileAngle: gl.getUniformLocation(program, 'uTileAngle'),
    tileSpan: gl.getUniformLocation(program, 'uTileSpan'),
    time: gl.getUniformLocation(program, 'uTime')
  };

  // Colossal globe geometry: radius 14.5 creates a refined, understated planetary horizon curve
  // that fills wide monitors edge-to-edge without showing a visible sphere boundary.
  // 12x8 = 96 slots gives every single product in the 96-piece archive its own unique tile.
  var RADIUS = 14.5;
  var BASE_CAM_DIST = 3.25;
  var COLS = 12;
  var ROWS = 8;
  var TILE_SPAN_LON = 0.076;
  var TILE_SPAN_LAT = 0.095;
  var CELL_LON = 0.102;
  var CELL_LAT = 0.125;
  var WORLD_LON = COLS * CELL_LON;
  var WORLD_LAT = ROWS * CELL_LAT;
  var TOTAL_SLOTS = COLS * ROWS;

  // Share one GPU texture pair per unique product id across the globe slots.
  var textureMap = {};
  var baseUrl = import.meta.env.BASE_URL;

  function getProductRecord(product) {
    if (!textureMap[product.id]) {
      textureMap[product.id] = {
        bwReady: false,
        bwRequested: false,
        bwTex: placeholder,
        colorReady: false,
        colorRequested: false,
        colorTex: placeholder,
        product: product
      };
    }

    return textureMap[product.id];
  }

  var tiles = [];

  for (var slot = 0; slot < TOTAL_SLOTS; slot += 1) {
    var col = slot % COLS;
    var row = Math.floor(slot / COLS);
    var product = items[slot % items.length];

    tiles.push({
      dimmed: 0,
      hover: 0,
      hoverUvX: 0.5,
      hoverUvY: 0.5,
      id: product.id,
      lat: (row - (ROWS - 1) * 0.5) * CELL_LAT,
      lon: (col - (COLS - 1) * 0.5) * CELL_LON + (row % 2 === 1 ? CELL_LON * 0.5 : 0),
      product: product,
      slotId: slot,
      tex: getProductRecord(product)
    });
  }

  // Start dead-center on a featured garment tile rather than a dark seam.
  var initialTile = tiles[Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2)];
  var startLon = initialTile ? initialTile.lon : 0;
  var startLat = initialTile ? initialTile.lat : 0;

  var state = {
    activeCapsule: '',
    activeIds: null,
    camLat: startLat,
    camLon: startLon,
    colourAll: 0,
    colourAllTarget: 0,
    destroyed: false,
    dragDistance: 0,
    dragging: false,
    dpr: 1,
    height: 1,
    hoveredSlotId: -1,
    lastFrame: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    pointerX: -9999,
    pointerY: -9999,
    raf: 0,
    targetLat: startLat,
    targetLon: startLon,
    velLat: 0,
    velLon: 0,
    width: 1,
    zoom: 1,
    zoomTarget: 1
  };

  function uploadTexture(image) {
    if (state.destroyed) {
      return null;
    }

    var tex = gl.createTexture();

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  // Throttled priority texture queue keeps initial paint instant and avoids flooding
  // mobile decoders/HTTP connections across all 96 archive pieces.
  var MAX_CONCURRENT_LOADS = 6;
  var activeLoads = 0;
  var loadQueue = [];

  function pumpLoadQueue() {
    while (!state.destroyed && activeLoads < MAX_CONCURRENT_LOADS && loadQueue.length > 0) {
      var job = loadQueue.shift();

      activeLoads += 1;
      loadImage(job.src, job.onReady, function () {
        activeLoads = Math.max(0, activeLoads - 1);
        pumpLoadQueue();
      });
    }
  }

  function enqueueImage(src, onReady, urgent) {
    if (state.destroyed) {
      return;
    }

    var job = { onReady: onReady, src: src };

    if (urgent) {
      loadQueue.unshift(job);
    } else {
      loadQueue.push(job);
    }

    pumpLoadQueue();
  }

  function loadImage(src, onReady, onDone) {
    var img = new Image();

    img.decoding = 'async';
    img.onload = function () {
      var tex = uploadTexture(img);

      if (tex) {
        onReady(tex);
        wake();
      }

      if (onDone) {
        onDone();
      }
    };
    img.onerror = function () {
      if (onDone) {
        onDone();
      }
    };
    img.src = src;
  }

  function ensureBWTexture(record, urgent) {
    if (record.bwRequested || state.destroyed) {
      return;
    }

    record.bwRequested = true;
    enqueueImage(
      baseUrl + record.product.image + '-480.webp',
      function (tex) {
        record.bwTex = tex;
        record.bwReady = true;
      },
      urgent
    );
  }

  function ensureColorTexture(record, urgent) {
    if (record.colorRequested || state.destroyed) {
      return;
    }

    record.colorRequested = true;
    enqueueImage(
      baseUrl + record.product.image + '-c.webp',
      function (tex) {
        record.colorTex = tex;
        record.colorReady = true;
      },
      urgent !== false
    );
  }

  // Prioritize downloading visible center-of-globe tiles first so the initial viewport paints immediately.
  var seenLoadIds = {};

  tiles
    .slice()
    .sort(function (a, b) {
      var da = Math.hypot(
        wrapMod(a.lon - startLon, WORLD_LON),
        wrapMod(a.lat - startLat, WORLD_LAT)
      );
      var db = Math.hypot(
        wrapMod(b.lon - startLon, WORLD_LON),
        wrapMod(b.lat - startLat, WORLD_LAT)
      );

      return da - db;
    })
    .forEach(function (tile) {
      if (!seenLoadIds[tile.id]) {
        seenLoadIds[tile.id] = true;
        ensureBWTexture(tile.tex, false);
      }
    });

  function getCameraParams() {
    var aspect = state.width / Math.max(1, state.height);
    var focal = aspect < 1 ? 1.92 * clamp(aspect * 1.16, 0.62, 1.0) : 1.92;
    var camZ = RADIUS + BASE_CAM_DIST / state.zoom;

    return { aspect: aspect, camZ: camZ, focal: focal };
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();

    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = Math.max(1, rect.width);
    state.height = Math.max(1, rect.height);
    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    wake();
  }

  // Exact analytic ray-sphere intersection matching the vertex shader projection.
  function hitTest(px, py) {
    if (px < 0 || py < 0 || px > state.width || py > state.height) {
      return null;
    }

    var cam = getCameraParams();
    var nx = (px / state.width) * 2 - 1;
    var ny = 1 - (py / state.height) * 2;
    var rx = (nx * cam.aspect) / cam.focal;
    var ry = ny / cam.focal;
    var rz = -1;
    var invLen = 1 / Math.hypot(rx, ry, rz);

    rx *= invLen;
    ry *= invLen;
    rz *= invLen;

    // Intersect ray O + t*D from O = (0, 0, camZ) with sphere |P|^2 = RADIUS^2.
    var b = 2 * cam.camZ * rz;
    var c = cam.camZ * cam.camZ - RADIUS * RADIUS;
    var disc = b * b - 4 * c;

    if (disc < 0) {
      return null;
    }

    var t = (-b - Math.sqrt(disc)) * 0.5;

    if (t <= 0) {
      return null;
    }

    var hitX = rx * t;
    var hitY = ry * t;
    var hitZ = cam.camZ + rz * t;
    var hitLat = Math.asin(clamp(hitY / RADIUS, -1, 1));
    var hitLon = Math.atan2(hitX, hitZ);

    var best = null;
    var halfLon = TILE_SPAN_LON * 0.5;
    var halfLat = TILE_SPAN_LAT * 0.5;

    for (var i = 0; i < tiles.length; i += 1) {
      var tile = tiles[i];
      var dLon = wrapMod(tile.lon - state.camLon, WORLD_LON);
      var dLat = wrapMod(tile.lat - state.camLat, WORLD_LAT);

      if (Math.abs(hitLon - dLon) <= halfLon && Math.abs(hitLat - dLat) <= halfLat) {
        best = {
          tile: tile,
          u: (hitLon - dLon) / TILE_SPAN_LON + 0.5,
          v: 0.5 - (hitLat - dLat) / TILE_SPAN_LAT
        };
      }
    }

    return best;
  }

  function reportTelemetry() {
    if (typeof cb.onTelemetry === 'function') {
      var relLonDeg = ((state.camLon - startLon) * 180) / Math.PI;
      var relLatDeg = ((state.camLat - startLat) * 180) / Math.PI;

      cb.onTelemetry({
        lat: Math.round(wrapMod(relLatDeg, 180)),
        lon: Math.round(wrapMod(relLonDeg, 360)),
        zoom: Math.round(state.zoom * 100)
      });
    }
  }

  function isTileDimmed(tile) {
    if (state.activeIds && state.activeIds.size > 0) {
      return !state.activeIds.has(tile.id);
    }

    if (state.activeCapsule) {
      return tile.product.collection !== state.activeCapsule;
    }

    return false;
  }

  function render(now) {
    if (state.destroyed) {
      return;
    }

    var dt = state.lastFrame ? Math.min(0.05, (now - state.lastFrame) / 1000) : 0.016;

    state.lastFrame = now;

    // Refined oil-damped motion: drag shifts targetLon/targetLat, release coasts smoothly,
    // and the camera glides toward the target with weighted exponential damping (zero twitchiness).
    if (!state.dragging) {
      state.targetLon += state.velLon * dt * 60;
      state.targetLat += state.velLat * dt * 60;

      var damping = Math.pow(0.925, dt * 60);

      state.velLon *= damping;
      state.velLat *= damping;

      if (Math.abs(state.velLon) < 0.00003) state.velLon = 0;
      if (Math.abs(state.velLat) < 0.00003) state.velLat = 0;
    }

    var followRate = state.dragging ? 7.2 : 5.0;
    var followAlpha = 1 - Math.exp(-dt * followRate);
    var errLon = state.targetLon - state.camLon;
    var errLat = state.targetLat - state.camLat;

    state.camLon += errLon * followAlpha;
    state.camLat += errLat * followAlpha;

    if (!state.dragging && Math.hypot(errLon, errLat) < 0.00008) {
      state.camLon = state.targetLon;
      state.camLat = state.targetLat;
    }

    state.zoom += (state.zoomTarget - state.zoom) * (1 - Math.exp(-dt * 8));
    state.colourAll += (state.colourAllTarget - state.colourAll) * (1 - Math.exp(-dt * 8));

    var hit = state.dragging ? null : hitTest(state.pointerX, state.pointerY);
    var nextHoveredSlot = hit ? hit.tile.slotId : -1;

    if (nextHoveredSlot !== state.hoveredSlotId) {
      state.hoveredSlotId = nextHoveredSlot;

      if (hit) {
        ensureColorTexture(hit.tile.tex);
      }

      if (typeof cb.onHover === 'function') {
        cb.onHover(hit ? hit.tile.product : null);
      }
    }

    if (hit) {
      hit.tile.hoverUvX = hit.u;
      hit.tile.hoverUvY = hit.v;
    }

    var cam = getCameraParams();

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.bindVertexArray(geometry.vao);
    gl.uniform2f(uniforms.tileSpan, TILE_SPAN_LON, TILE_SPAN_LAT);
    gl.uniform1f(uniforms.radius, RADIUS);
    gl.uniform1f(uniforms.camZ, cam.camZ);
    gl.uniform1f(uniforms.focal, cam.focal);
    gl.uniform1f(uniforms.aspect, cam.aspect);
    gl.uniform1f(uniforms.colourAll, state.colourAll);
    gl.uniform1f(uniforms.time, now * 0.001);
    gl.uniform1i(uniforms.texBW, 0);
    gl.uniform1i(uniforms.texColor, 1);

    var stillMoving =
      state.dragging ||
      Math.hypot(state.targetLon - state.camLon, state.targetLat - state.camLat) > 0.00008 ||
      Math.abs(state.velLon) > 0.00004 ||
      Math.abs(state.velLat) > 0.00004 ||
      Math.abs(state.zoomTarget - state.zoom) > 0.002 ||
      Math.abs(state.colourAllTarget - state.colourAll) > 0.005;

    var drawList = [];

    for (var i = 0; i < tiles.length; i += 1) {
      var tile = tiles[i];
      var hoverTarget = tile.slotId === state.hoveredSlotId ? 1 : 0;
      var dimTarget = isTileDimmed(tile) ? 1 : 0;

      tile.hover += (hoverTarget - tile.hover) * (1 - Math.exp(-dt * 6.8));
      tile.dimmed += (dimTarget - tile.dimmed) * (1 - Math.exp(-dt * 7.2));

      if (
        Math.abs(hoverTarget - tile.hover) > 0.004 ||
        Math.abs(dimTarget - tile.dimmed) > 0.004 ||
        tile.hover > 0.01
      ) {
        stillMoving = true;
      }

      var dLon = wrapMod(tile.lon - state.camLon, WORLD_LON);
      var dLat = wrapMod(tile.lat - state.camLat, WORLD_LAT);

      // Cull tiles well past the visible frustum on the colossal sphere.
      if (Math.abs(dLon) > 0.62 || Math.abs(dLat) > 0.48) {
        continue;
      }

      var depthScore = Math.cos(dLon) * Math.cos(dLat) + tile.hover * 0.5;

      drawList.push({ dLat: dLat, dLon: dLon, score: depthScore, tile: tile });
    }

    drawList.sort(function (a, b) {
      return a.score - b.score;
    });

    for (var j = 0; j < drawList.length; j += 1) {
      var entry = drawList[j];
      var t = entry.tile;

      if (!t.tex.bwRequested) {
        ensureBWTexture(t.tex, true);
      }

      if (state.colourAllTarget > 0.5 && !t.tex.colorRequested) {
        ensureColorTexture(t.tex, true);
      }

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t.tex.bwTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, t.tex.colorTex);

      gl.uniform2f(uniforms.tileAngle, entry.dLon, entry.dLat);
      gl.uniform1f(uniforms.hasBW, t.tex.bwReady ? 1 : 0);
      gl.uniform1f(uniforms.hasColor, t.tex.colorReady ? 1 : 0);
      gl.uniform1f(uniforms.hover, t.hover);
      gl.uniform2f(uniforms.hoverUv, t.hoverUvX, t.hoverUvY);
      gl.uniform1f(uniforms.dimmed, t.dimmed);
      gl.drawElements(gl.TRIANGLES, geometry.count, gl.UNSIGNED_SHORT, 0);
    }

    reportTelemetry();

    if (stillMoving && !document.hidden) {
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

  function onPointerDown(event) {
    if (event.button && event.button !== 0) {
      return;
    }

    var rect = canvas.getBoundingClientRect();

    state.dragging = true;
    state.dragDistance = 0;
    state.lastPointerX = event.clientX - rect.left;
    state.lastPointerY = event.clientY - rect.top;
    state.pointerX = state.lastPointerX;
    state.pointerY = state.lastPointerY;
    state.targetLon = state.camLon;
    state.targetLat = state.camLat;
    state.velLon = 0;
    state.velLat = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
    wake();
  }

  function onPointerMove(event) {
    var rect = canvas.getBoundingClientRect();
    var x = event.clientX - rect.left;
    var y = event.clientY - rect.top;

    state.pointerX = x;
    state.pointerY = y;

    if (state.dragging) {
      var dx = x - state.lastPointerX;
      var dy = y - state.lastPointerY;
      // Balanced oil-damped drag sensitivity: responsive to the hand yet weighted and smooth.
      var scale = Math.max(1380, state.height * 2.38) * state.zoom;
      var dLon = clamp(-dx / scale, -0.038, 0.038);
      var dLat = clamp(dy / scale, -0.038, 0.038);

      state.dragDistance += Math.hypot(dx, dy);
      state.targetLon += dLon;
      state.targetLat += dLat;

      // Balanced release momentum for a natural, composed glide.
      state.velLon = clamp(state.velLon * 0.8 + dLon * 0.2 * 0.48, -0.012, 0.012);
      state.velLat = clamp(state.velLat * 0.8 + dLat * 0.2 * 0.48, -0.012, 0.012);
      state.lastPointerX = x;
      state.lastPointerY = y;

      if (typeof cb.onFling === 'function' && Math.hypot(dx, dy) > 14) {
        cb.onFling(Math.min(0.85, Math.hypot(dx, dy) / 52));
      }
    }

    wake();
  }

  function onPointerUp(event) {
    if (!state.dragging) {
      return;
    }

    state.dragging = false;
    canvas.classList.remove('is-dragging');

    if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    if (state.dragDistance < 8) {
      state.velLon = 0;
      state.velLat = 0;

      var hit = hitTest(state.pointerX, state.pointerY);

      if (hit && typeof cb.onSelect === 'function') {
        cb.onSelect(hit.tile.product);
      }
    }

    wake();
  }

  function onPointerLeave() {
    if (!state.dragging) {
      state.pointerX = -9999;
      state.pointerY = -9999;
      wake();
    }
  }

  function onWheel(event) {
    if (!allowWheelPan) {
      return;
    }

    event.preventDefault();

    if (event.ctrlKey || event.metaKey) {
      state.zoomTarget = clamp(state.zoomTarget - event.deltaY * 0.0014, 0.74, 1.38);
    } else {
      state.targetLon += clamp(event.deltaX * 0.00028, -0.05, 0.05);
      state.targetLat -= clamp(event.deltaY * 0.00028, -0.05, 0.05);
      state.velLon = 0;
      state.velLat = 0;
    }

    wake();
  }

  function onVisibilityChange() {
    if (!document.hidden) {
      wake();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);

  if (allowWheelPan) {
    canvas.addEventListener('wheel', onWheel, { passive: false });
  }

  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibilityChange);

  resize();

  if (initialTile && typeof cb.onInitialFocus === 'function') {
    cb.onInitialFocus(initialTile.product);
  }

  function focusMatchingTile(predicate) {
    var nearest = null;
    var bestDist = Infinity;

    for (var i = 0; i < tiles.length; i += 1) {
      if (!predicate(tiles[i])) {
        continue;
      }

      var dLon = wrapMod(tiles[i].lon - state.camLon, WORLD_LON);
      var dLat = wrapMod(tiles[i].lat - state.camLat, WORLD_LAT);
      var dist = Math.hypot(dLon, dLat);

      if (dist < bestDist) {
        bestDist = dist;
        nearest = { dLat: dLat, dLon: dLon, tile: tiles[i] };
      }
    }

    if (nearest) {
      state.targetLon = state.camLon + nearest.dLon;
      state.targetLat = state.camLat + nearest.dLat;
      state.velLon = 0;
      state.velLat = 0;

      if (typeof cb.onInitialFocus === 'function') {
        cb.onInitialFocus(nearest.tile.product);
      }

      wake();
    }
  }

  return {
    adjustZoom: function (delta) {
      state.zoomTarget = clamp(state.zoomTarget + delta, 0.74, 1.38);
      wake();
    },
    destroy: function () {
      state.destroyed = true;
      loadQueue.length = 0;

      if (state.raf) {
        cancelAnimationFrame(state.raf);
      }

      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);

      if (allowWheelPan) {
        canvas.removeEventListener('wheel', onWheel);
      }

      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      Object.keys(textureMap).forEach(function (key) {
        var rec = textureMap[key];

        if (rec.bwTex && rec.bwTex !== placeholder) gl.deleteTexture(rec.bwTex);
        if (rec.colorTex && rec.colorTex !== placeholder) gl.deleteTexture(rec.colorTex);
      });
      gl.deleteTexture(placeholder);
      geometry.dispose();
      gl.deleteProgram(program);
    },
    panBy: function (dLon, dLat) {
      state.targetLon += dLon;
      state.targetLat += dLat;
      state.velLon = 0;
      state.velLat = 0;
      wake();
    },
    resetView: function () {
      state.targetLon = state.camLon + wrapMod(startLon - state.camLon, WORLD_LON);
      state.targetLat = state.camLat + wrapMod(startLat - state.camLat, WORLD_LAT);
      state.velLon = 0;
      state.velLat = 0;
      state.zoomTarget = 1;

      if (initialTile && typeof cb.onInitialFocus === 'function') {
        cb.onInitialFocus(initialTile.product);
      }

      wake();
    },
    setCapsule: function (capsuleName) {
      state.activeCapsule = capsuleName || '';

      if (state.activeCapsule) {
        focusMatchingTile(function (tile) {
          return tile.product.collection === state.activeCapsule;
        });
      }

      wake();
    },
    setColourAll: function (enabled) {
      state.colourAllTarget = enabled ? 1 : 0;

      if (enabled) {
        tiles
          .slice()
          .sort(function (a, b) {
            var da = Math.hypot(
              wrapMod(a.lon - state.camLon, WORLD_LON),
              wrapMod(a.lat - state.camLat, WORLD_LAT)
            );
            var db = Math.hypot(
              wrapMod(b.lon - state.camLon, WORLD_LON),
              wrapMod(b.lat - state.camLat, WORLD_LAT)
            );

            return da - db;
          })
          .slice(0, 24)
          .forEach(function (tile) {
            ensureColorTexture(tile.tex, false);
          });
      }

      wake();
    },
    setHighlightIds: function (ids) {
      if (Array.isArray(ids) && ids.length > 0 && ids.length < items.length) {
        state.activeIds = new Set(ids);
        focusMatchingTile(function (tile) {
          return state.activeIds.has(tile.id);
        });
      } else {
        state.activeIds = null;
      }

      wake();
    }
  };
}
