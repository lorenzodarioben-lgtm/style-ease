import { afterEach, describe, expect, it } from 'vitest';
import { setSoundEnabled } from './commerce.js';
import { isSoundEnabled, playConfirm, playPeel, playTick, toggleAtelierSound } from './sound.js';

describe('opt-in atelier soundscape', function () {
  afterEach(function () {
    setSoundEnabled(false);
  });

  it('starts muted by default and never plays while disabled', function () {
    expect(isSoundEnabled()).toBe(false);
    expect(playTick()).toBe(false);
    expect(playPeel(0.5)).toBe(false);
    expect(playConfirm()).toBe(false);
  });

  it('toggles state cleanly and degrades safely when Web Audio is unavailable', function () {
    expect(toggleAtelierSound()).toBe(true);
    expect(isSoundEnabled()).toBe(true);
    // happy-dom has no AudioContext, so calls fail closed without throwing.
    expect(playTick()).toBe(false);
    expect(playConfirm()).toBe(false);
    expect(toggleAtelierSound()).toBe(false);
    expect(isSoundEnabled()).toBe(false);
  });
});
