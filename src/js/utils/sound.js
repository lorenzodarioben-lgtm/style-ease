import { setSoundEnabled, userPreferences } from './commerce.js';

// Pure synthesized Web Audio micro-acoustics with stereo panning and optional subtle room tone.
// Strictly opt-in (muted by default) and lazily created only after an explicit user gesture.

var audioContext = null;
var noiseBuffer = null;
var lastPeelTime = 0;
var droneNodes = null;
var droneWanted = false;

function getContext() {
  if (typeof window === 'undefined') {
    return null;
  }

  var Ctx = window.AudioContext || window.webkitAudioContext;

  if (!Ctx) {
    return null;
  }

  if (!audioContext) {
    try {
      audioContext = new Ctx();
    } catch {
      return null;
    }
  }

  if (audioContext.state === 'suspended' && typeof audioContext.resume === 'function') {
    audioContext.resume().catch(function () {});
  }

  return audioContext;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }

  var length = Math.floor(ctx.sampleRate * 0.25);
  var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  var data = buffer.getChannelData(0);
  var last = 0;

  // Gently smoothed pink-ish noise so fabric brush feels soft rather than harsh static.
  for (var i = 0; i < length; i += 1) {
    var white = Math.random() * 2 - 1;
    last = (last + 0.08 * white) / 1.08;
    data[i] = last * 2.4;
  }

  noiseBuffer = buffer;
  return buffer;
}

function connectWithPan(ctx, node, panX) {
  if (
    typeof ctx.createStereoPanner === 'function' &&
    typeof panX === 'number' &&
    Number.isFinite(panX)
  ) {
    var panner = ctx.createStereoPanner();
    var normalized = panX >= 0 && panX <= 1 ? (panX - 0.5) * 1.4 : panX;

    panner.pan.setValueAtTime(Math.max(-0.75, Math.min(0.75, normalized)), ctx.currentTime);
    node.connect(panner);
    panner.connect(ctx.destination);
    return;
  }

  node.connect(ctx.destination);
}

function stopDrone() {
  if (!droneNodes) {
    return;
  }

  try {
    var ctx = droneNodes.ctx;
    var now = ctx.currentTime;

    droneNodes.master.gain.cancelScheduledValues(now);
    droneNodes.master.gain.setTargetAtTime(0.0001, now, 0.14);

    var closing = droneNodes;

    setTimeout(function () {
      try {
        closing.oscA.stop();
        closing.oscB.stop();
      } catch {
        // Ignore already-stopped oscillators.
      }
    }, 420);
  } catch {
    // Ignore teardown failures in headless environments.
  }

  droneNodes = null;
}

function syncDrone() {
  if (!droneWanted || !isSoundEnabled() || (typeof document !== 'undefined' && document.hidden)) {
    stopDrone();
    return;
  }

  if (droneNodes) {
    return;
  }

  var ctx = getContext();

  if (!ctx) {
    return;
  }

  try {
    var now = ctx.currentTime;
    var oscA = ctx.createOscillator();
    var oscB = ctx.createOscillator();
    var filter = ctx.createBiquadFilter();
    var master = ctx.createGain();

    oscA.type = 'sine';
    oscB.type = 'triangle';
    oscA.frequency.setValueAtTime(55, now);
    oscB.frequency.setValueAtTime(82.41, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.0085, now + 1.2);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    oscA.start(now);
    oscB.start(now);
    droneNodes = { ctx: ctx, master: master, oscA: oscA, oscB: oscB };
  } catch {
    droneNodes = null;
  }
}

export function isSoundEnabled() {
  return Boolean(userPreferences.sound);
}

export function setAmbientResonance(active) {
  droneWanted = Boolean(active);
  syncDrone();
}

export function toggleAtelierSound() {
  var next = setSoundEnabled(!userPreferences.sound);

  syncDrone();

  if (next) {
    playTick(1.1);
  }

  return next;
}

// Crisp camera-shutter / architectural click with optional stereo X pan (-1..1 or 0..1 ratio).
export function playTick(pitch, panX) {
  if (!isSoundEnabled()) {
    return false;
  }

  var ctx = getContext();

  if (!ctx) {
    return false;
  }

  try {
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    var freq = 1150 * (Number(pitch) || 1);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    connectWithPan(ctx, gain, panX);
    osc.start(now);
    osc.stop(now + 0.036);
    return true;
  } catch {
    return false;
  }
}

// Soft velocity-modulated fabric brush with stereo panning across the screen.
export function playPeel(velocity, panX) {
  if (!isSoundEnabled()) {
    return false;
  }

  var nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  if (nowMs - lastPeelTime < 75) {
    return false;
  }

  lastPeelTime = nowMs;

  var ctx = getContext();

  if (!ctx) {
    return false;
  }

  try {
    var now = ctx.currentTime;
    var speed = Math.min(1, Math.max(0.15, Number(velocity) || 0.35));
    var source = ctx.createBufferSource();
    var filter = ctx.createBiquadFilter();
    var gain = ctx.createGain();

    source.buffer = getNoiseBuffer(ctx);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520 + speed * 900, now);
    filter.Q.setValueAtTime(1.4, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018 * speed, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    source.connect(filter);
    filter.connect(gain);
    connectWithPan(ctx, gain, panX);
    source.start(now);
    source.stop(now + 0.1);
    return true;
  } catch {
    return false;
  }
}

// Subtle minimalist two-note confirmation pulse on Add to Bag / Full-Look Add.
export function playConfirm() {
  if (!isSoundEnabled()) {
    return false;
  }

  var ctx = getContext();

  if (!ctx) {
    return false;
  }

  try {
    var now = ctx.currentTime;

    [440, 659.25].forEach(function (freq, index) {
      var start = now + index * 0.055;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.028, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

      osc.connect(gain);
      connectWithPan(ctx, gain, index === 0 ? -0.18 : 0.18);
      osc.start(start);
      osc.stop(start + 0.17);
    });

    return true;
  } catch {
    return false;
  }
}
