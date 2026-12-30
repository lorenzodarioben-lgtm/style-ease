// The rails, the drums and the globe, as SVG files that move.
//
// Browsers refresh an animated picture file when they get round to it, but an SVG redraws with the
// page itself, at whatever rate the screen runs. So the motion is worked out here, in advance, and
// written down as CSS keyframes. The photographs travel inside the file.
//
//   node scripts/readme/moving.mjs [rails,reels,globe]
/* global window, document, createImageBitmap */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { products } from '../../src/js/data/catalog.js';
import { CURATED_STUDIO_LOOKS, STUDIO_SLOTS } from '../../src/js/utils/studio.js';
import { text } from './lettering.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const only = process.argv[2]?.split(',') || ['rails', 'reels', 'globe'];
const round = (v, k = 100) => String(Math.round(v * k) / k);
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const smooth = (t) => t * t * (3 - 2 * t);

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

// A photograph from the catalogue, resized.
const raw = (file) => readFileSync(path.join(root, 'public', file)).toString('base64');
const picture = (file, wide, tall, quality = 0.8) =>
  page.evaluate(
    async ({ raw, wide, tall, quality }) => {
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [wide, tall];
      const g = canvas.getContext('2d');
      g.imageSmoothingQuality = 'high';
      window.cover(g, await window.open64(raw), 0, 0, wide, tall);
      return canvas.toDataURL('image/webp', quality);
    },
    { raw: raw(file), wide, tall, quality }
  );
// A whole drum going by too fast to see: every photograph in one strip, smeared along its length.
const streaks = (files, wide, tall, smear) =>
  page.evaluate(
    async ({ files, wide, tall, smear }) => {
      const strip = document.createElement('canvas');
      [strip.width, strip.height] = [wide, tall * files.length];
      const g = strip.getContext('2d');
      for (const [i, raw] of files.entries())
        window.cover(g, await window.open64(raw), 0, i * tall + 1, wide, tall - 2);
      const out = document.createElement('canvas');
      [out.width, out.height] = [strip.width, strip.height];
      const o = out.getContext('2d');
      for (let i = 0; i < 40; i++) {
        o.globalAlpha = 1 / (i + 1);
        const dy = smear * tall * (i / 39 - 0.5);
        o.drawImage(strip, 0, dy);
        o.drawImage(strip, 0, dy > 0 ? dy - strip.height : dy + strip.height);
      }
      return out.toDataURL('image/webp', 0.7);
    },
    { files: files.map(raw), wide, tall, smear }
  );
await page.evaluate(() => {
  window.open64 = (raw) =>
    createImageBitmap(new Blob([Uint8Array.from(atob(raw), (c) => c.charCodeAt(0))]));
  window.cover = (g, bitmap, x, y, wide, tall) => {
    const k = Math.max(wide / bitmap.width, tall / bitmap.height);
    const [w, h] = [wide / k, tall / k];
    g.drawImage(bitmap, (bitmap.width - w) / 2, (bitmap.height - h) / 2, w, h, x, y, wide, tall);
  };
});

// Keeps only the samples that a straight line between their neighbours would get wrong.
function thin(samples, tolerance) {
  const keep = new Set([0, samples.length - 1]);
  const split = (a, b) => {
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const t = (i - a) / (b - a);
      for (let k = 0; k < samples[a].length; k++) {
        const off =
          Math.abs(samples[i][k] - samples[a][k] - (samples[b][k] - samples[a][k]) * t) /
          tolerance[k];
        if (off > worst) [worst, at] = [off, i];
      }
    }
    if (worst > 1) {
      keep.add(at);
      split(a, at);
      split(at, b);
    }
  };
  split(0, samples.length - 1);
  return [...keep].sort((a, b) => a - b);
}
function frames(name, samples, tolerance, write) {
  const last = samples.length - 1;
  let css = `@keyframes ${name}{`;
  for (const i of thin(samples, tolerance))
    css += `${round((100 * i) / last, 1000)}%{${write(samples[i])}}`;
  return css + '}';
}

// Saves the picture, and one moment of it as a still for people who have asked for less movement.
async function save(name, wide, tall, label, style, body, defs, moment) {
  const make = (extra) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${tall}" width="${wide}" height="${tall}" role="img" aria-label="${label}"><style>${style}${extra}</style><defs>${defs}</defs>${body}</svg>\n`;
  const file = path.join(root, 'docs/media', name);
  const svg = make('@media (prefers-reduced-motion:reduce){*{animation:none!important}}');
  writeFileSync(`${file}.svg`, svg);
  const held = make(
    `*{animation-play-state:paused!important;animation-delay:-${moment}s!important}`
  );
  const still = await page.evaluate(
    async ({ held, wide, tall }) => {
      const picture = new window.Image(wide, tall);
      picture.src = window.URL.createObjectURL(new Blob([held], { type: 'image/svg+xml' }));
      document.body.replaceChildren(picture);
      await picture.decode();
      await new Promise((done) => window.setTimeout(done, 500));
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [wide, tall];
      canvas.getContext('2d').drawImage(picture, 0, 0);
      return canvas.toDataURL('image/webp', 0.86);
    },
    { held, wide, tall }
  );
  writeFileSync(`${file}.webp`, Buffer.from(still.split(',')[1], 'base64'));
  console.log(name, Math.round(svg.length / 1024), 'KB');
}

// Twelve pendulums. A hand runs along them, they knock into each other, and colour follows the hand.
function swing(way) {
  const [FPS, LENGTH, ARM, GAP, W] = [60, 8, 0.703, 1, 0.82];
  const prints = [...Array(12).keys()].map((i) => ({
    x: i - 5.5,
    a: 0,
    va: 0,
    t: 0,
    vt: 0,
    dt: 0.92 + 0.16 * ((i * 0.618) % 1),
    run: [],
    lit: []
  }));
  const hand = (time) => {
    const p = clamp((time - 0.35) / 2.9, 0, 1);
    return way * (-7.6 + 15.2 * (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2));
  };
  const total = FPS * LENGTH;
  for (let f = 0; f <= total * 2; f++) {
    for (let k = 0; k < 8; k++) {
      const time = ((f % total) + k / 8) / FPS;
      const dt = 1 / FPS / 8;
      const at = hand(time);
      const pace = (hand(time + dt) - at) / dt;
      prints.forEach((p, i) => {
        const near = Math.exp(-(((p.x - at) / 0.36) ** 2));
        p.va +=
          (-(9.81 / ARM) * 0.62 * p.dt * Math.sin(p.a) - 0.75 * p.va + near * pace * 1.15) * dt;
        p.vt += (-13 * p.dt * p.t - p.vt + near * pace * 1.5) * dt;
        const other = prints[i + 1];
        const squeeze = other ? (p.a - other.a) * ARM - (GAP - W) * 0.95 : 0;
        if (squeeze > 0) {
          p.va -= squeeze * 260 * dt;
          other.va += squeeze * 260 * dt;
        }
      });
      for (const p of prints) {
        p.a += p.va * dt;
        p.t += p.vt * dt;
        const place = way > 0 ? p.x + 5.5 : 5.5 - p.x;
        p.c = smooth(
          clamp((way * (at - p.x) + 0.15) / 0.5, 0, 1) *
            (1 - clamp((time - 5.2 - 0.09 * place) / 1.1, 0, 1))
        );
      }
    }
    if (f >= total)
      for (const p of prints) {
        p.run.push([(-p.a * 180) / Math.PI, Math.cos(p.t)]);
        p.lit.push([p.c]);
      }
  }
  // What little swing is left after eight seconds is let out along the way, so the loop closes.
  for (const p of prints) {
    const [first, last] = [p.run[0], p.run.at(-1)];
    p.run = p.run.map((v, f) => v.map((x, k) => x - (last[k] - first[k]) * smooth(f / total)));
    p.lit[total] = [...p.lit[0]];
  }
  return prints;
}

if (only.includes('rails')) {
  const categories = [
    'Tops',
    'Jackets',
    'Jeans',
    'Shoes',
    'Accessories',
    'Sweaters',
    'Bags',
    'Trousers'
  ];
  const K = 1600 / 12.1;
  const [y, w, h, drop] = [16, 0.82 * K, 1.025 * K, 0.17 * K];
  for (const [n, category] of categories.entries()) {
    const twelve = products.filter((p) => p.category === category);
    const prints = swing(n % 2 ? -1 : 1);
    let css = 'g{animation:8s linear infinite}image{animation:8s linear infinite}';
    let body = `<rect y="${y - 2.6}" width="1600" height="5.2" fill="url(#s)"/>`;
    for (const [i, p] of twelve.entries()) {
      const x = (prints[i].x + 6.05) * K;
      const [grey, colour] = [
        await picture(`${p.image}-480.webp`, 232, 290),
        await picture(`${p.image}-c.webp`, 232, 290)
      ];
      css += `#p${i}{transform-origin:${round(x)}px ${y}px;animation-name:p${i}}#c${i}{animation-name:c${i}}`;
      css += frames(
        `p${i}`,
        prints[i].run,
        [0.05, 0.004],
        ([a, c]) => `transform:rotate(${round(a)}deg) scaleX(${round(c, 1000)})`
      );
      css += frames(`c${i}`, prints[i].lit, [0.012], ([o]) => `opacity:${round(o, 1000)}`);
      const box = `x="${round(x - w / 2)}" y="${round(y + drop)}" width="${round(w)}" height="${round(h)}"`;
      body +=
        `<g id="p${i}"><rect x="${round(x - 3.6)}" y="${y - 5}" width="7.2" height="10" rx="2" fill="url(#h)"/><path d="M${round(x)} ${y + 4}V${round(y + drop)}" stroke="#8d8d8f" stroke-width="1.6"/>` +
        `<image ${box} href="${grey}"/><image id="c${i}" opacity="0" ${box} href="${colour}"/><rect ${box} fill="url(#l)"/>` +
        `<rect x="${round(x - 14)}" y="${round(y + drop - 6)}" width="28" height="9.6" rx="1" fill="#1b1b1c"/><rect x="${round(x - 14)}" y="${round(y + drop - 6)}" width="28" height="1.4" rx=".7" fill="#6b6b6d"/></g>`;
    }
    await save(
      `rail-${category.toLowerCase()}`,
      1600,
      188,
      `A rail of twelve ${category.toLowerCase()}`,
      css,
      body,
      '<linearGradient id="s" x2="0" y2="1"><stop stop-color="#6f6f71"/><stop offset=".3" stop-color="#e9e9ea"/><stop offset=".55" stop-color="#9b9b9d"/><stop offset="1" stop-color="#3c3c3e"/></linearGradient>' +
        '<linearGradient id="h"><stop stop-color="#5a5a5c"/><stop offset=".4" stop-color="#e2e2e4"/><stop offset="1" stop-color="#4a4a4c"/></linearGradient>' +
        '<linearGradient id="l" x2=".35" y2="1"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-opacity=".14"/></linearGradient>',
      2.6
    );
  }
}

if (only.includes('reels')) {
  const [EACH, FACES, FPS] = [3.4, 12, 60];
  const looks = ['curated-courtyard', 'curated-merino', 'curated-monolith'].map((id) =>
    CURATED_STUDIO_LOOKS.find((look) => look.id === id)
  );
  const find = (id) => products.find((p) => p.id === id);
  const total = EACH * looks.length;
  const count = Math.round(total * FPS);
  const [W, H, STEP, X0, Y0] = [244, 292, 298, 18, 160];
  const turn = (d, time) => {
    const n = Math.min(Math.floor(time / EACH + 1e-9), looks.length - 1);
    const t = time - n * EACH;
    const long = 1.15 + d * 0.2;
    const p = clamp((t - 0.12) / long, 0, 1);
    const settle = p > 0.82 ? Math.sin(((p - 0.82) / 0.18) * Math.PI) * 0.05 : 0;
    return (n + 1 - (1 - p) ** 3 * (1 + 3 * p)) * (FACES + 4) + settle;
  };
  let css = 'g,image,path{animation:' + total + 's linear infinite}';
  let body = '<rect width="1280" height="640" fill="#000"/>';
  let defs = '';
  for (const [d, slot] of STUDIO_SLOTS.entries()) {
    const wanted = looks.map((look) => look.itemIds[d]);
    const rest = products.filter(
      (p) => slot.categories.includes(p.category) && !wanted.includes(p.id)
    );
    const faces = [...Array(FACES).keys()].map((i) =>
      i % 4 ? rest[(i * 7 + d * 3) % rest.length] : find(wanted[i / 4])
    );
    const x = X0 + d * 250;
    let sharp = '';
    let fast = '';
    let lit = '';
    for (const [i, p] of faces.entries()) {
      const grey = await picture(`${p.image}-960.webp`, 400, 480, 0.74);
      defs += `<image id="g${d}-${i}" width="${W}" height="${H}" preserveAspectRatio="none" href="${grey}"/>`;
    }
    const blur = await streaks(
      faces.map((p) => `${p.image}-480.webp`),
      122,
      149,
      0.55
    );
    defs += `<image id="b${d}" width="${W}" height="${STEP * FACES}" preserveAspectRatio="none" href="${blur}"/>`;
    // The strip is a whole turn, plus enough of the next one to cover the window.
    for (let i = -1; i < FACES + 2; i++) {
      const k = (i + FACES) % FACES;
      sharp += `<use href="#g${d}-${k}" x="${x}" y="${Y0 + 12 + i * STEP}"/>`;
    }
    for (const i of [-1, 0, 1])
      fast += `<use href="#b${d}" x="${x}" y="${Y0 + 9 + i * FACES * STEP}"/>`;
    for (const n of [0, 1, 2]) {
      const colour = await picture(`${find(wanted[n]).image}-c.webp`, 400, 480, 0.8);
      const shown = [];
      for (let f = 0; f <= count; f++) {
        const time = f / FPS;
        // Look n is on the drum from the end of pull n - 1 to the start of pull n.
        const landing = 0.12 + (1.15 + d * 0.2) * 0.9;
        const stop = ((n + 2) % 3) * EACH + landing;
        const since = (time - stop + total) % total;
        const until = (n * EACH - time + total) % total;
        shown.push([
          since < EACH - landing
            ? smooth(clamp(since / 0.4, 0, 1))
            : until > total - 0.18
              ? 1 - (total - until) / 0.18
              : 0
        ]);
      }
      css +=
        `#l${d}-${n}{animation-name:l${d}-${n}}` +
        frames(`l${d}-${n}`, shown, [0.012], ([o]) => `opacity:${round(o, 1000)}`);
      defs += `<image id="k${d}-${n}" width="${W}" height="${H}" preserveAspectRatio="none" href="${colour}"/>`;
      const uses = (n ? [n * 4] : [0, FACES])
        .map((at) => `<use href="#k${d}-${n}" x="${x}" y="${Y0 + 12 + at * STEP}"/>`)
        .join('');
      lit += `<g id="l${d}-${n}" opacity="${n ? 0 : 1}">${uses}</g>`;
    }
    // Position within one turn of the drum. Where it wraps, two keyframes share an instant.
    const track = [];
    const speed = [];
    for (let f = 0; f <= count; f++) {
      track.push(turn(d, f / FPS));
      speed.push([
        smooth(
          clamp(
            (Math.abs(
              turn(d, Math.min(total, (f + 0.5) / FPS)) - turn(d, Math.max(0, (f - 0.5) / FPS))
            ) -
              0.03) /
              0.11,
            0,
            1
          )
        )
      ]);
    }
    let turns = `@keyframes d${d}{`;
    const write = (time, at) =>
      (turns += `${round((100 * time) / total, 10000)}%{transform:translateY(${round(-at * STEP)}px)}`);
    let from = 0;
    let base = 0;
    const flush = (end) => {
      const part = track.slice(from, end + 1).map((v) => [v]);
      for (const i of thin(part, [0.0025]))
        write((from + i) / FPS, clamp(part[i][0] - base, 0, FACES));
    };
    for (let f = 1; f <= count; f++) {
      if (Math.floor(track[f] / FACES + 1e-9) * FACES > base) {
        const wrap = base + FACES;
        const share = (wrap - track[f - 1]) / (track[f] - track[f - 1]);
        flush(f - 1);
        write((f - 1 + share) / FPS, FACES);
        base = wrap;
        if (f < count) write((f - 1 + share) / FPS + 1e-5, 0);
        from = f;
      }
    }
    if (from < count) flush(count);
    css +=
      turns +
      `}#d${d}{animation-name:d${d}}#f${d}{animation-name:f${d}}` +
      frames(`f${d}`, speed, [0.02], ([o]) => `opacity:${round(o, 1000)}`);
    body += `<g id="d${d}">${sharp}${lit}<g id="f${d}" opacity="0">${fast}</g></g>`;
  }
  body += '<rect width="1280" height="640" fill="url(#v)"/>';
  for (const [n, look] of looks.entries()) {
    const shown = [];
    for (let f = 0; f <= count; f++) {
      const since = (f / FPS - ((n + 2) % 3) * EACH - 1.75 + total) % total;
      const gone = (f / FPS - n * EACH + total) % total;
      const come = 1 - (1 - clamp(since / 0.5, 0, 1)) ** 3;
      const on = since < EACH - 1.75;
      shown.push(
        on
          ? [come, 14 * (1 - come)]
          : gone < 0.25
            ? [1 - gone / 0.25, -10 * (gone / 0.25)]
            : [0, 14]
      );
    }
    css +=
      `#n${n}{animation-name:n${n}}` +
      frames(
        `n${n}`,
        shown,
        [0.012, 0.4],
        ([o, s]) => `opacity:${round(o, 1000)};transform:translateY(${round(s)}px)`
      );
    const sum = look.itemIds.reduce((s, id) => s + find(id).price, 0);
    body += `<g id="n${n}" opacity="${n ? 0 : 1}">${text(look.title.toUpperCase(), 32, 604, 50, { font: 'mono', tracking: -0.032 })}${text('$' + sum.toLocaleString('en-US'), 1248, 604, 50, { font: 'mono', tracking: -0.032, anchor: 'end' })}</g>`;
  }
  defs +=
    '<linearGradient id="v" x2="0" y2="1"><stop/><stop offset=".2" stop-opacity=".45"/><stop offset=".262" stop-opacity="0"/><stop offset=".705" stop-opacity="0"/><stop offset=".76" stop-opacity=".62"/><stop offset=".88" stop-opacity=".94"/><stop offset="1"/></linearGradient>';
  await save(
    'reels',
    1280,
    640,
    'Five drums of clothes spin and stop on three finished looks',
    css,
    body,
    defs,
    3.3
  );
}

if (only.includes('globe')) {
  // The shop wall and the Archive are the same 96 pieces. The wall folds into the globe, turns in
  // front of you, and lies flat again. Whatever faces you is in colour.
  const [LENGTH, FPS, RADIUS, EYE, K] = [12, 60, 2.75, 12, 1280 / 13];
  const ROWS = [5, 11, 15, 17, 17, 15, 11, 5];
  const ease = (v) => clamp(v, 0, 1) ** 3 * (clamp(v, 0, 1) * (6 * clamp(v, 0, 1) - 15) + 10);
  const cards = products.map((p, i) => ({ p, i, col: i % 16, row: Math.floor(i / 16) }));
  let taken = 0;
  ROWS.forEach((n, r) => {
    const row = cards.slice(taken, taken + n).sort((a, b) => a.col - b.col);
    row.forEach(
      (card, i) =>
        (card.seat = [((3.5 - r) * 21 * Math.PI) / 180, ((i + (r % 2) / 2) / n) * 2 * Math.PI])
    );
    taken += n;
  });
  const spread = (time, far) =>
    ease((time - 1 - 0.75 * (1 - far / 1.42)) / 2.1) -
    ease((time - 8.9 - 0.75 * (far / 1.42)) / 2.1);
  const at = (c, time) => {
    const flat = [(c.col - 7.5) * 0.81, (2.5 - c.row) * 1.01, 0];
    const far = Math.hypot(flat[0] / 6.4, flat[1] / 3);
    const k = spread(time, far);
    const [lat, start] = c.seat;
    // Which way round is shorter is settled once for the fold and once for the unfolding.
    const settled = time < 6 ? 2.2 : 9.9;
    const from = start - (settled - 6) * 0.62;
    const lon = Math.atan2(Math.sin(from), Math.cos(from)) - (time - settled) * 0.62;
    const n = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)];
    const lift = RADIUS * (1 + 0.16 * Math.sin(Math.PI * k));
    const spot = flat.map((v, i) => v * (1 - k) + n[i] * lift * k);
    // Part of the way round and part of the way over, by the shorter way.
    const turn = lon * k;
    const tilt = -lat * k;
    const across = [Math.cos(turn), 0, -Math.sin(turn)];
    const up = [Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), Math.cos(turn) * Math.sin(tilt)];
    const face = [
      Math.sin(turn) * Math.cos(tilt),
      -Math.sin(tilt),
      Math.cos(turn) * Math.cos(tilt)
    ];
    const near = EYE / (EYE - spot[2]);
    const [x, y] = [spot[0] * near, spot[1] * near];
    const toward = -spot[0] * face[0] - spot[1] * face[1] + (EYE - spot[2]) * face[2];
    // The slope of the projection at the middle of the card.
    const flatten = (v) => [(v[0] + (x * v[2]) / EYE) * near, (v[1] + (y * v[2]) / EYE) * near];
    const [a, b] = [flatten(across), flatten(up)];
    const place = [640 + x * K, 320 - y * K];
    const facing = clamp((n[2] - 0.72) / 0.2, 0, 1);
    const wave = clamp(
      1 - Math.abs(far * 1.1 - (time < 6 ? time * 1.7 : (12 - time) * 1.7) + 0.35) / 0.5,
      0,
      1
    );
    return {
      shape: toward > 0.05 ? [a[0], -a[1], -b[0], b[1], ...place] : [0.001, 0, 0, 0.001, ...place],
      colour: [Math.max(k * smooth(facing), (1 - k) * smooth(wave))],
      deep: spot[2]
    };
  };
  let css = `g,image,rect,circle{animation:${LENGTH}s linear infinite}#v{animation-name:v}`;
  const [w, h] = [0.78 * K, 0.975 * K];
  const box = `x="${round(-w / 2)}" y="${round(-h / 2)}" width="${round(w)}" height="${round(h)}"`;
  const drawn = [];
  for (const c of cards) {
    const run = [...Array(LENGTH * FPS + 1).keys()].map((f) => at(c, f / FPS));
    // Both ends of the loop are the flat wall, so they agree already.
    css += `#g${c.i}{animation-name:g${c.i}}`;
    css += frames(
      `g${c.i}`,
      run.map((v) => v.shape),
      [0.005, 0.005, 0.005, 0.005, 0.15, 0.15],
      (m) => `transform:matrix(${m.map((v, i) => round(v, i < 4 ? 1000 : 100)).join()})`
    );
    css +=
      `#c${c.i}{animation-name:c${c.i}}` +
      frames(
        `c${c.i}`,
        run.map((v) => v.colour),
        [0.015],
        ([o]) => `opacity:${round(o, 1000)}`
      );
    const [grey, colour] = [
      await picture(`${c.p.image}-480.webp`, 148, 185, 0.78),
      await picture(`${c.p.image}-c.webp`, 148, 185, 0.78)
    ];
    drawn.push(
      `<g id="g${c.i}" transform="translate(${round(run[0].shape[4])} ${round(run[0].shape[5])})"><image ${box} href="${grey}"/><image id="c${c.i}" opacity="0" ${box} href="${colour}"/></g>`
    );
  }
  const shade = [...Array(LENGTH * FPS + 1).keys()].map((f) => [spread(f / FPS, 0.7)]);
  // The inside of the globe, seen through the gaps once the cards have closed round it.
  const inside = shade.map(([k]) => [clamp((k - 0.8) / 0.2, 0, 1)]);
  css += '#b{animation-name:b}' + frames('b', inside, [0.01], ([o]) => `opacity:${round(o, 1000)}`);
  css += frames('v', shade, [0.01], ([o]) => `opacity:${round(o, 1000)}`);
  await save(
    'globe',
    1280,
    640,
    'Ninety-six photographs fold from a wall into a globe, turn, and lie flat again',
    css,
    `<rect width="1280" height="640" fill="#000"/><circle id="b" cx="640" cy="320" r="266" fill="url(#i)" opacity="0"/>${drawn.join('')}<rect id="v" width="1280" height="640" fill="url(#o)" opacity="0"/>`,
    '<radialGradient id="i"><stop stop-color="#1d1d1f"/><stop offset=".7" stop-color="#141415"/><stop offset="1" stop-color="#0a0a0b"/></radialGradient>' +
      '<radialGradient id="o" gradientUnits="userSpaceOnUse" cx="640" cy="320" r="300" fx="600" fy="250"><stop stop-opacity="0"/><stop offset=".45" stop-opacity=".06"/><stop offset=".8" stop-opacity=".42"/><stop offset="1" stop-opacity=".78"/></radialGradient>',
    5
  );
}

await browser.close();
