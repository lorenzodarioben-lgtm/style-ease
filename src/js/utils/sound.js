import { setSoundEnabled, userPreferences } from './commerce.js';

// Pure synthesized Web Audio micro-acoustics. Strictly opt-in (muted by default) and lazily
// created only after an explicit user gesture. Zero audio files downloaded.

var audioContext = null;
var noiseBuffer = null;
var lastPeelTime = 0;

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

export function isSoundEnabled() {
  return Boolean(userPreferences.sound);
}

export function toggleAtelierSound() {
  var next = setSoundEnabled(!userPreferences.sound);

  if (next) {
    playTick(1.1);
  }

  return next;
}

// Crisp camera-shutter / architectural click for button sweeps, pins and switches.
export function playTick(pitch) {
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
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
    return true;
  } catch {
    return false;
  }
}

// Soft velocity-modulated fabric brush for dragging the Colour-Peel Blade or flinging the Archive.
export function playPeel(velocity) {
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
    gain.connect(ctx.destination);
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
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.17);
    });

    return true;
  } catch {
    return false;
  }
}
