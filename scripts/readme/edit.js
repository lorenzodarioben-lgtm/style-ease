// The cutting room. Runs in the browser: moves the camera over the filmed pages, draws the pointer,
// the captions and the blade that cuts from one scene to the next.
import { mp4 } from './mp4.js';

const [W, H] = [1920, 1080];
const VIEW = { x: 112, y: 30, w: 1696, h: 954 };
const PAGE = 1600;
const BLADE = 34;

// Camera marks are [frame, centre x, centre y, zoom] in page pixels.
const SCENES = {
  home: { say: 'Point at somebody and they come into colour', camera: [[0, 800, 450, 1]] },
  shop: { say: 'Ninety-six pieces, and every one does it', camera: [[0, 800, 450, 1]] },
  find: {
    say: 'Ctrl K finds anything in the shop',
    camera: [
      [8, 800, 450, 1],
      [60, 800, 300, 1.6]
    ],
    keys: 9
  },
  product: {
    say: 'A size, a colour, into the bag',
    camera: [
      [92, 800, 450, 1],
      [146, 1060, 580, 1.4]
    ]
  },
  studio: {
    say: 'Build a look out of five pieces',
    camera: [
      [0, 800, 450, 1],
      [46, 560, 420, 1.3]
    ]
  },
  lookbook: {
    say: 'Pull the blade: colour one side, silver the other',
    camera: [
      [0, 800, 450, 1],
      [44, 470, 470, 1.34]
    ]
  },
  collections: {
    say: 'Photographs that move like cloth in water',
    camera: [
      [0, 800, 450, 1],
      [58, 470, 500, 1.42]
    ]
  },
  archive: { say: 'The whole archive, hung around a globe', camera: [[0, 800, 450, 1]] },
  materials: { say: 'Six cloths, their weights and their mills', camera: [[0, 800, 450, 1]] },
  receipt: {
    say: 'Checkout goes all the way and charges nothing',
    camera: [
      [4, 800, 450, 1],
      [50, 560, 500, 1.24]
    ]
  }
};
export const CUTS = {
  film: {
    end: 170,
    list: [
      'home',
      'shop',
      'find',
      'product',
      'studio',
      'lookbook',
      'collections',
      'archive',
      'materials',
      'receipt'
    ].map((name) => ({ name }))
  },
  loop: {
    list: [
      { name: 'home', from: 8, to: 236 },
      { name: 'lookbook', from: 30, to: 196 },
      { name: 'archive', from: 138, to: 352 },
      { name: 'studio', from: 88, to: 262 },
      { name: 'find', from: 0, to: 152 },
      { name: 'product', from: 96, to: 300 },
      { name: 'collections', from: 14, to: 170 }
    ]
  }
};

const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
const mix = (a, b, t) => a + (b - a) * t;

function lens(marks, frame) {
  let at = marks[0].slice(1);
  for (let i = 1; i < marks.length; i++) {
    const t = ease((frame - marks[i - 1][0]) / (marks[i][0] - marks[i - 1][0]));
    at = at.map((v, k) => mix(v, marks[i][k + 1], t));
  }
  const [cx, cy, zoom] = at;
  const w = PAGE / zoom;
  const h = 900 / zoom;
  return {
    x: Math.min(Math.max(cx - w / 2, 0), PAGE - w),
    y: Math.min(Math.max(cy - h / 2, 0), 900 - h),
    w,
    h,
    zoom
  };
}

const ARROW = new Path2D('M0 0V21.5L5.6 16.6L9.1 24.6L12.9 22.9L9.5 15.2H16.4Z');

function pointer(g, track, frame, view) {
  const [x, y] = track[frame];
  const k = VIEW.w / view.w;
  const at = [VIEW.x + (x - view.x) * k, VIEW.y + (y - view.y) * k];
  for (let i = Math.max(1, frame - 26); i <= frame; i++)
    if (track[i][2] && !track[i - 1][2]) {
      const t = (frame - i) / 26;
      const [px, py] = track[i];
      g.beginPath();
      g.arc(
        VIEW.x + (px - view.x) * k,
        VIEW.y + (py - view.y) * k,
        8 + 44 * (1 - (1 - t) ** 3),
        0,
        7
      );
      g.lineWidth = 3.5 * (1 - t);
      g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - t)})`;
      g.shadowColor = 'rgba(0,0,0,.8)';
      g.shadowBlur = 6;
      g.stroke();
      g.shadowBlur = 0;
    }
  let press = 0;
  for (let i = 0; i < 6; i++) press += (track[Math.max(0, frame - i)][2] ? 1 : 0) / 6;
  g.save();
  g.translate(...at);
  g.scale(1.55 - 0.22 * press, 1.55 - 0.22 * press);
  g.shadowColor = 'rgba(0,0,0,.55)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 3;
  g.fillStyle = '#0a0a0a';
  g.fill(ARROW);
  g.shadowColor = 'transparent';
  g.lineWidth = 2;
  g.lineJoin = 'round';
  g.strokeStyle = '#fff';
  g.stroke(ARROW);
  g.restore();
}

function keys(g, since) {
  const show = ease((since + 9) / 10) * (1 - ease((since - 52) / 16));
  if (show <= 0) return;
  g.save();
  g.globalAlpha = show;
  g.font = '800 34px Archivo';
  g.textAlign = 'center';
  for (const [label, x, w] of [
    ['Ctrl', -78, 136],
    ['K', 72, 92]
  ]) {
    const press = since >= 0 && since < 14 ? 1 : 0;
    const [cx, cy] = [VIEW.x + VIEW.w / 2 + x, VIEW.y + VIEW.h - 122 + press * 5];
    g.fillStyle = '#8d8d8d';
    g.fillRect(cx - w / 2, cy - 42 + 10 - press * 5, w, 84);
    g.fillStyle = '#fff';
    g.fillRect(cx - w / 2, cy - 42, w, 82);
    g.fillStyle = '#0a0a0a';
    g.fillText(label, cx, cy + 11);
  }
  g.restore();
}

export async function edit(cut, wide) {
  await Promise.all(
    ['800 40px Archivo', '500 30px Jakarta'].map((f) => document.fonts.load(f, 'Aa'))
  );
  const { list, end = 0 } = CUTS[cut];
  let clock = 0;
  const reel = [];
  for (const { name, from = 0, to } of list) {
    const track = await (await fetch(`/film/${name}.json`)).json();
    const last = Math.min(to ?? track.length, track.length);
    reel.push({ ...SCENES[name], name, track, from, start: clock, length: last - from });
    clock += last - from - BLADE;
  }
  const loops = !end;
  const total = loops ? clock : clock + end;

  const canvas = new OffscreenCanvas(wide, Math.round((wide * H) / W));
  const g = canvas.getContext('2d', { alpha: false });
  g.scale(wide / W, wide / W);
  g.imageSmoothingQuality = 'high';

  const pictures = new Map();
  const picture = (name, i) => {
    const key = `${name}/${String(i).padStart(4, '0')}.jpg`;
    if (!pictures.has(key))
      pictures.set(
        key,
        fetch(`/film/${key}`)
          .then((r) => r.blob())
          .then(createImageBitmap)
      );
    return pictures.get(key);
  };

  function shot(bitmap, scene, i) {
    const view = lens(scene.camera, i);
    const k = bitmap.width / PAGE;
    g.drawImage(
      bitmap,
      view.x * k,
      view.y * k,
      view.w * k,
      view.h * k,
      VIEW.x,
      VIEW.y,
      VIEW.w,
      VIEW.h
    );
    if (scene.keys) keys(g, i - scene.keys);
    else pointer(g, scene.track, i, view);
  }

  function card(frame) {
    g.fillStyle = '#000';
    g.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
    g.textAlign = 'center';
    g.fillStyle = '#fff';
    g.letterSpacing = '-9px';
    g.font = '800 236px Archivo';
    const rise = 1 + 0.035 * (1 - (1 - Math.min(1, frame / end)) ** 2);
    g.save();
    g.translate(W / 2, 520);
    g.scale(rise, rise);
    g.fillText('STYLE EASE', 0, 84);
    g.restore();
    g.letterSpacing = '0px';
    g.globalAlpha = ease((frame - 34) / 26);
    g.font = '500 34px Jakarta';
    g.fillStyle = '#c8c8c8';
    g.fillText('lorenzodarioben-lgtm.github.io/style-ease', W / 2, 736);
    g.globalAlpha = 1;
  }

  async function draw(frame) {
    g.fillStyle = '#000';
    g.fillRect(0, 0, W, H);
    const live = [];
    for (const [n, scene] of reel.entries()) {
      let i = frame - scene.start;
      if (loops && n === reel.length - 1 && frame < BLADE) i = frame + total - scene.start;
      if (i >= 0 && i < scene.length) live.push({ scene, n, i });
    }
    if (loops && frame < BLADE) live.sort((a, b) => b.n - a.n);
    if (end && frame >= clock) live.push({ i: frame - clock });
    for (const { scene, i } of live) {
      const cutting = i < BLADE && !(end && frame < BLADE && scene === reel[0]);
      const edge = cutting ? ease((i + 1) / BLADE) * VIEW.w : VIEW.w;
      const bitmap = scene && (await picture(scene.name, scene.from + i));
      g.save();
      g.beginPath();
      g.rect(VIEW.x, VIEW.y, edge, VIEW.h);
      g.clip();
      if (scene) shot(bitmap, scene, scene.from + i);
      else card(i);
      g.restore();
      if (cutting && edge < VIEW.w - 1) {
        g.fillStyle = '#fff';
        g.fillRect(VIEW.x + edge - 2, VIEW.y, 4, VIEW.h);
      }
    }
    g.strokeStyle = '#333';
    g.lineWidth = 2;
    g.strokeRect(VIEW.x - 1, VIEW.y - 1, VIEW.w + 2, VIEW.h + 2);
    // Captions climb out of the way of the next one.
    g.save();
    g.beginPath();
    g.rect(0, VIEW.y + VIEW.h + 10, W, H);
    g.clip();
    g.textAlign = 'left';
    g.font = '800 38px Archivo';
    g.letterSpacing = '-0.6px';
    for (const { scene, i } of live) {
      if (!scene) continue;
      const first = end && scene === reel[0];
      const come = first ? 1 : ease((i - 15) / 20);
      const go = ease((i - (scene.length - BLADE)) / 18);
      g.globalAlpha = come * (1 - go);
      g.fillStyle = '#fff';
      g.fillText(scene.say, VIEW.x, 1045 + 40 * (1 - come) - 40 * go);
    }
    g.restore();
    g.letterSpacing = '0px';
    const tick = 34;
    const x0 = VIEW.x + VIEW.w - reel.length * (tick + 7) + 7;
    const fade = end ? 1 - ease((frame - clock) / 26) : 1;
    for (const [n, scene] of reel.entries()) {
      const done = Math.min(
        1,
        Math.max(0, (frame - scene.start - BLADE / 2) / (scene.length - BLADE))
      );
      // The loop starts again under the last cut, so its full row of marks fades before the first one fills.
      const old = loops ? 1 - ease(frame / (BLADE / 2)) : 0;
      const mark = (alpha, share) => {
        g.fillStyle = `rgba(255,255,255,${alpha * fade})`;
        g.fillRect(x0 + n * (tick + 7), 1030, tick * share, 4);
      };
      mark(0.22, 1);
      mark(1, done);
      if (old) mark(old, 1);
    }
    // Look ahead, and let go of what has been used.
    for (const { scene, i } of live)
      if (scene)
        for (let a = 1; a < 9; a++)
          if (i + a < scene.length) picture(scene.name, scene.from + i + a);
    if (pictures.size > 60)
      for (const [key, value] of [...pictures].slice(0, pictures.size - 40)) {
        pictures.delete(key);
        value.then((b) => b.close());
      }
  }
  return { canvas, draw, total };
}

export async function film(cut, quality) {
  const { canvas, draw, total } = await edit(cut, W);
  const movie = mp4(W, H, 60);
  const encoder = new VideoEncoder({
    output: movie.add,
    error: (e) => (window.failed = String(e))
  });
  const config = {
    codec: 'avc1.64002a',
    width: W,
    height: H,
    framerate: 60,
    bitrateMode: 'quantizer',
    latencyMode: 'quality',
    avc: { format: 'avc' }
  };
  if (!(await VideoEncoder.isConfigSupported(config)).supported)
    throw new Error('no H.264 at a fixed quality here');
  encoder.configure(config);
  for (let i = 0; i < total; i++) {
    await draw(i);
    const frame = new VideoFrame(canvas, {
      timestamp: Math.round((i * 1e6) / 60),
      duration: Math.round(1e6 / 60)
    });
    encoder.encode(frame, { keyFrame: i % 120 === 0, avc: { quantizer: quality } });
    frame.close();
    while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 2));
    if (window.failed) throw new Error(window.failed);
  }
  await encoder.flush();
  return { blob: movie.finish(), total };
}
