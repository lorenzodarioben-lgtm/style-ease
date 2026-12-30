// The banner: the three walkers from the home page, in a room, and a length of silk that is drawn
// past them. Whatever it has passed is in colour. On the way back it takes the colour with it.
import { M, createEngine, fonts, photo, word } from './engine.js';
import { hang } from './silk.js';

const LENGTH = 10;
export const FPS = 60;
export const FRAMES = LENGTH * FPS;
export const SIZE = [1440, 720];

const LOOKS = {
  dark: {
    exposure: 1,
    room: [0, 0, 0],
    glow: [0.23, 0.23, 0.235],
    floor: [0.022, 0.022, 0.023],
    letters: [0.94, 0.94, 0.94],
    silk: [0.42, 0.42, 0.43],
    silkAlpha: 0.6,
    silkGloss: 1.3,
    ambient: 0.42,
    gloss: 1,
    vignette: 0.35
  },
  light: {
    exposure: 1,
    room: [0.8, 0.8, 0.8],
    glow: [0.1, 0.1, 0.1],
    floor: [0.95, 0.95, 0.95],
    letters: [0.012, 0.012, 0.012],
    silk: [0.018, 0.018, 0.02],
    silkAlpha: 0.78,
    silkGloss: 0.9,
    ambient: 0.62,
    gloss: 0.42,
    vignette: 0.1
  }
};

const glide = (t) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export async function make({ look = 'dark', samples = 64 }) {
  const tone = LOOKS[look];
  const engine = createEngine(...SIZE);
  await fonts();
  const people = await Promise.all(
    [
      ['a', 472, -0.86, -1.704, 1349],
      ['b', 616, -0.09, -0.866, 1560],
      ['c', 712, 0.507, 0, 1860]
    ].map(async ([k, w, x, z, h]) => ({
      kind: 1,
      mesh: engine.sheet(),
      tex: engine.texture(await photo(`/public/img/hero-${k}-${w}.webp`)),
      texB: engine.texture(await photo(`/public/img/hero-${k}-c.webp`)),
      model: M.mul(M.move(x, 0.875, z), M.size((1.75 * w) / h, 1.75, 1)),
      ambient: tone.ambient
    }))
  );
  const set = (text, inkWide, top, z, x = 0) => {
    const w = word(engine, text);
    const cap = inkWide / w.ink;
    return {
      kind: 2,
      mesh: engine.sheet(),
      tex: w.tex,
      ink: tone.letters,
      depth: 0.22,
      ambient: 0.75,
      model: M.mul(M.move(x, top - cap / 2, z), M.size(cap * w.wide, cap * w.tall, 1))
    };
  };
  const back = { ...set('STYLE', 6.25, 2.18, -2.6), noMirror: true };
  const front = set('EASE', 2.86, 0.76, 0.98);

  // Hang the silk, run it once to settle, then keep the second time round, which ends where it began.
  const silk = hang({});
  const OUT = 4.9;
  const lead = (t) => {
    const right = t < 5;
    const p = right ? glide((t - 0.1) / 4.5) : glide((t - 5.1) / 4.5);
    return right ? [-2.6 + p * (OUT + 2.6), true] : [2.6 - p * (OUT + 2.6), false];
  };
  silk.start(-2.6);
  const kept = [];
  for (let f = 0; f < FRAMES * 2 + 1; f++) {
    const [x, right] = lead((f % FRAMES) / FPS);
    silk.step(1 / FPS, f / FPS, x, right);
    if (f >= FRAMES) kept.push(silk.at.slice());
  }
  const cloth = engine.mesh({
    pos: kept[0],
    normal: silk.normals(kept[0]),
    uv: silk.uv,
    index: silk.index
  });
  const middle = kept.map((p) => {
    let s = 0;
    for (let i = 0; i < p.length; i += 3) s += p[i];
    return s / (p.length / 3);
  });

  const items = [
    {
      kind: 7,
      mesh: engine.sheet(),
      model: M.mul(M.move(0, 3, -9), M.size(60, 30, 1)),
      noShadow: true
    },
    {
      kind: 3,
      mesh: engine.sheet(),
      model: M.chain(M.move(0, 0, -4), M.turn('x', -Math.PI / 2), M.size(60, 24, 1)),
      noShadow: true,
      ink: tone.floor,
      gloss: tone.gloss
    },
    back,
    ...people,
    { kind: 4, mesh: cloth, alpha: tone.silkAlpha, ink: tone.silk, gloss: tone.silkGloss },
    front
  ];

  return function draw(f) {
    const t = f / FRAMES;
    const next = kept[Math.min(f + 1, kept.length - 1)];
    // Half a turn of the shutter, as on a film camera.
    const half = new Float32Array(next.length);
    for (let i = 0; i < half.length; i++) half[i] = (kept[f][i] + next[i]) / 2;
    cloth.update({ pos: kept[f], next: half, normal: silk.normals(kept[f]) });
    const eye = [0.34 * Math.sin(2 * Math.PI * t), 1.18 + 0.03 * Math.sin(4 * Math.PI * t), 4.5];
    const edge = (middle[f] - eye[0]) / (4.5 - 0.36);
    const wipe = [(edge * 4.5 + eye[0]) / 2.3, 0.17, 1];
    for (const p of people) p.wipe = wipe;
    engine.render({
      items,
      samples,
      floor: 0,
      fade: 11,
      rough: 0.016,
      room: tone.room,
      glow: tone.glow,
      glowAt: [0, 1.25, -2],
      glowSize: [2.7, 1.7],
      lamp: { at: [-2.2, 5.2, 5.5], to: [0, 0.6, -1], radius: 0.7, wide: 0.55 },
      camera: {
        eye,
        focus: 4.5,
        lens: 0.012,
        frame: [-2.3 - eye[0], 2.3 - eye[0], -1.62 - (eye[1] - 1.18), 0.68 - (eye[1] - 1.18)]
      },
      vignette: tone.vignette,
      exposure: tone.exposure
    });
    return engine.canvas;
  };
}
