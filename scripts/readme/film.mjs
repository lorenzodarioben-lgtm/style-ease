/* global window, document, location, requestAnimationFrame, innerHeight, scrollY, scrollTo */
// Films the built site one frame at a time.
//
// The page is given a clock that only moves when it is told to: a sixtieth of a second, then a
// photograph, then another sixtieth. However long a photograph takes, the film never drops a frame.
//
//   npm run build && node scripts/readme/film.mjs <folder> [scene,scene]
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '../..');
const out = path.resolve(process.argv[2]);
const only = process.argv[3]?.split(',');
const [WIDE, TALL, SHARP] = [1600, 900, 1.6]; // photographed at 2560 by 1440, so the edit can move in

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2'
};
const server = createServer((request, response) => {
  let name = new URL(request.url, 'http://localhost').pathname.replace(/^\/style-ease\//, '/');
  if (name === '/') name = '/index.html';
  const file = path.join(root, 'dist', name);
  if (!existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end();
  response.writeHead(200, {
    'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
    'cache-control': 'max-age=3600'
  });
  createReadStream(file).pipe(response);
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
const site = `http://127.0.0.1:${server.address().port}/style-ease/#`;

function clock() {
  const real = { frame: requestAnimationFrame.bind(window), wait: setTimeout.bind(window) };
  let now = 1000;
  let count = 1;
  const start = Date.now();
  let calls = new Map();
  const timers = new Map();
  const seen = new WeakMap();
  performance.now = () => now;
  Date.now = () => start + now;
  Object.defineProperty(Event.prototype, 'timeStamp', { get: () => now });
  window.requestAnimationFrame = (f) => (calls.set(++count, f), count);
  window.cancelAnimationFrame = (id) => calls.delete(id);
  window.setTimeout = (f, ms = 0, ...rest) => (
    timers.set(++count, { f, at: now + ms, rest }),
    count
  );
  window.setInterval = (f, ms = 0, ...rest) => (
    timers.set(++count, { f, at: now + ms, every: Math.max(ms, 1), rest }),
    count
  );
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  const swallow = (animation) => {
    animation.ready?.catch(() => {});
    animation.finished?.catch(() => {});
  };
  window.tick = async (ms) => {
    now += ms;
    for (const [id, t] of [...timers])
      if (t.at <= now) {
        if (t.every) t.at += t.every;
        else timers.delete(id);
        t.f(...t.rest);
      }
    await Promise.resolve();
    const due = calls;
    calls = new Map();
    for (const f of due.values()) f(now);
    await Promise.resolve();
    for (const a of document.getAnimations()) {
      if (a.timeline !== document.timeline) continue;
      if (!seen.has(a)) {
        swallow(a);
        a.pause();
        a.currentTime = 0;
        seen.set(a, 0);
        continue;
      }
      const at = seen.get(a) + ms;
      seen.set(a, at);
      if (at >= a.effect.getComputedTiming().endTime) a.finish();
      else a.currentTime = at;
    }
    const waiting = [...document.images].filter((i) => {
      if (i.complete || !(i.currentSrc || i.src)) return false;
      const b = i.getBoundingClientRect();
      return b.bottom > -50 && b.top < innerHeight + 50 && b.width > 0;
    });
    await Promise.race([
      Promise.all(waiting.map((i) => i.decode().catch(() => {}))),
      new Promise((r) => real.wait(r, 1500))
    ]);
    await new Promise((r) => real.frame(() => real.frame(r)));
    return scrollY;
  };
}

const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--ignore-gpu-blocklist',
    '--use-angle=d3d11',
    '--hide-scrollbars',
    '--force-color-profile=srgb'
  ]
});
const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);

async function shoot(name, address, { before, play, wait = 700 }) {
  const context = await browser.newContext({
    viewport: { width: WIDE, height: TALL },
    deviceScaleFactor: SHARP
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error(name, String(e)));
  await page.addInitScript(clock);
  const lens = await context.newCDPSession(page);
  const folder = path.join(out, name);
  mkdirSync(folder, { recursive: true });
  const track = [];
  const mouse = { x: 300, y: 700, down: false };
  let rolling = false;

  const frame = async () => {
    const y = await page.evaluate(() => window.tick(1000 / 60));
    if (!rolling) return;
    const { data } = await lens.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 97,
      optimizeForSpeed: true,
      clip: { x: 0, y, width: WIDE, height: TALL, scale: SHARP }
    });
    writeFileSync(
      path.join(folder, `${String(track.length).padStart(4, '0')}.jpg`),
      Buffer.from(data, 'base64')
    );
    track.push([+mouse.x.toFixed(1), +mouse.y.toFixed(1), mouse.down ? 1 : 0]);
  };
  const rig = {
    page,
    async hold(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) await frame();
    },
    async to(x, y, seconds = 0.8, ease = smooth, bow = 0.06) {
      const from = { ...mouse };
      const n = Math.max(1, Math.round(seconds * 60));
      for (let i = 1; i <= n; i++) {
        const t = ease(i / n);
        const lift = Math.sin(Math.PI * t) * bow;
        mouse.x = from.x + (x - from.x) * t - (y - from.y) * lift;
        mouse.y = from.y + (y - from.y) * t + (x - from.x) * lift;
        await page.mouse.move(mouse.x, mouse.y);
        await frame();
      }
    },
    async find(target) {
      const box = await (
        typeof target === 'string' ? page.locator(target).first() : target
      ).boundingBox();
      if (!box) throw new Error(`${name}: nothing at ${target}`);
      return [box.x + box.width / 2, box.y + box.height / 2, box];
    },
    async over(target, seconds, dx = 0, dy = 0) {
      const [x, y] = await rig.find(target);
      await rig.to(x + dx, y + dy, seconds);
    },
    async press(yes) {
      mouse.down = yes;
      await (yes ? page.mouse.down() : page.mouse.up());
    },
    async click(target, seconds = 0.7, dx = 0, dy = 0) {
      if (target) await rig.over(target, seconds, dx, dy);
      await rig.press(true);
      await rig.hold(0.08);
      await rig.press(false);
      await frame();
    },
    async scroll(y, seconds) {
      const from = await page.evaluate(() => scrollY);
      const n = Math.round(seconds * 60);
      for (let i = 1; i <= n; i++) {
        await page.evaluate(
          (v) => scrollTo({ top: v, behavior: 'instant' }),
          from + (y - from) * smooth(i / n)
        );
        await frame();
      }
    },
    async type(text, gap = 6) {
      for (const letter of text) {
        await page.keyboard.type(letter);
        for (let i = 0; i < gap; i++) await frame();
      }
    }
  };
  await page.goto(site + address);
  await page.waitForLoadState('networkidle');
  await page.mouse.move(mouse.x, mouse.y);
  for (let i = 0; i < wait / 16; i++) await frame();
  if (before) await before(rig);
  rolling = true;
  const began = Date.now();
  await play(rig);
  writeFileSync(path.join(out, `${name}.json`), JSON.stringify(track));
  console.log(
    `${name}: ${track.length} frames, ${(track.length / 60).toFixed(1)} s, filmed in ${Math.round((Date.now() - began) / 1000)} s`
  );
  await context.close();
}

const scenes = {
  // The opening: pointing at a walker brings her into colour, scrolling parts the headline.
  async home() {
    await shoot('home', '/', {
      wait: 1600,
      before: (r) => r.to(300, 700, 0.1),
      async play(r) {
        await r.hold(0.3);
        await r.to(515, 470, 0.95);
        await r.hold(0.35);
        await r.to(790, 440, 0.8);
        await r.hold(0.35);
        await r.to(1085, 420, 0.8);
        await r.hold(0.5);
        await r.scroll(900, 1.7);
      }
    });
  },
  async lookbook() {
    await shoot('lookbook', '/lookbook', {
      async before(r) {
        await r.page.evaluate(() =>
          scrollTo({
            top: document.querySelector('.peel-stage').getBoundingClientRect().top + scrollY - 110,
            behavior: 'instant'
          })
        );
        await r.hold(0.5);
      },
      async play(r) {
        const [, , box] = await r.find('.peel-stage');
        const y = box.y + box.height * 0.5;
        await r.to(box.x + box.width * 0.44, y, 0.6);
        await r.press(true);
        await r.to(box.x + box.width * 0.93, y - 30, 1.25);
        await r.to(box.x + box.width * 0.07, y + 20, 1.5);
        await r.to(box.x + box.width * 0.62, y, 1.05);
        await r.press(false);
        await r.hold(0.35);
      }
    });
  },
  async collections() {
    await shoot('collections', '/collections', {
      async before(r) {
        await r.page.evaluate(() =>
          scrollTo({
            top: document.querySelector('.cloth-plate').getBoundingClientRect().top + scrollY - 130,
            behavior: 'instant'
          })
        );
        await r.hold(0.4);
        const [, , box] = await r.find('.cloth-plate');
        await r.to(box.x + box.width * 0.5, box.y + box.height * 0.5, 0.2);
        await r.page.waitForTimeout(900);
        await r.hold(0.3);
        await r.to(1500, 420, 0.2);
        await r.hold(1.2);
      },
      async play(r) {
        const [, , box] = await r.find('.cloth-plate');
        const at = (x, y, s) => r.to(box.x + box.width * x, box.y + box.height * y, s);
        await r.hold(0.15);
        await at(0.82, 0.7, 0.7);
        await at(0.12, 0.78, 1.5);
        await at(0.2, 0.9, 0.5);
        await r.hold(0.5);
      }
    });
  },
  async archive() {
    await shoot('archive', '/archive', {
      wait: 1500,
      async before(r) {
        // Turn the globe once, in colour, so that every photograph has arrived before the camera rolls.
        const colour = r.page.getByRole('button', { name: 'Colour', exact: true });
        await colour.click();
        for (let i = 0; i < 5; i++) {
          await r.to(1300, 520, 0.05);
          await r.press(true);
          await r.to(300, 500, 0.3);
          await r.press(false);
          await r.hold(0.4);
          await r.page.waitForTimeout(900);
        }
        await colour.click();
        await r.to(1240, 600, 0.05);
        await r.hold(2.5);
      },
      async play(r) {
        await r.hold(0.15);
        await r.press(true);
        await r.to(420, 430, 1.35);
        await r.press(false);
        await r.hold(0.45);
        await r.to(560, 330, 0.35);
        await r.press(true);
        await r.to(1080, 610, 1.15);
        await r.press(false);
        await r.hold(0.5);
        await r.click(r.page.getByRole('button', { name: 'Colour', exact: true }), 0.7);
        await r.hold(1.3);
      }
    });
  },
  async shop() {
    await shoot('shop', '/products', {
      async before(r) {
        await r.scroll(130, 0.1);
        await r.hold(0.5);
      },
      async play(r) {
        const cards = r.page.locator('main .photo');
        const y = 380;
        for (let i = 0; i < 4; i++) {
          const box = await cards.nth(i).boundingBox();
          await r.to(box.x + box.width * 0.5, y + (i % 2) * 40, i ? 0.42 : 0.6);
          await r.hold(0.16);
        }
        await r.scroll(780, 1.2);
        await r.hold(0.3);
      }
    });
  },
  async find() {
    await shoot('find', '/products', {
      async before(r) {
        await r.page.keyboard.press('Control+k');
        await r.hold(0.8);
        await r.page.keyboard.type('selvedge');
        await r.page.waitForTimeout(900);
        await r.hold(0.4);
        await r.page.keyboard.press('Control+a');
        await r.page.keyboard.press('Backspace');
        await r.hold(0.4);
        await r.page.waitForTimeout(500);
        await r.page.keyboard.press('Escape');
        await r.hold(1.0);
      },
      async play(r) {
        await r.hold(0.15);
        await r.page.keyboard.press('Control+k');
        await r.hold(0.75);
        await r.type('selvedge', 6);
        await r.hold(0.9);
      }
    });
  },
  async product() {
    await shoot('product', '/product/41', {
      wait: 1200,
      async before(r) {
        await r.page.waitForTimeout(500);
        await r.to(1240, 760, 0.1);
        await r.hold(0.8);
      },
      async play(r) {
        await r.click('.colour-toggle', 0.7);
        await r.hold(0.95);
        await r.click(r.page.locator('.size-buttons button').nth(1), 0.65);
        await r.click(r.page.locator('.color-swatch-btn').nth(2), 0.45);
        await r.click('.add-to-cart-detail', 0.55);
        await r.hold(2.1);
      }
    });
  },
  async studio() {
    await shoot('studio', '/studio', {
      async before(r) {
        await r.page.evaluate(() =>
          scrollTo({
            top: document.querySelector('.studio-stage').getBoundingClientRect().top + scrollY - 92,
            behavior: 'instant'
          })
        );
        // Every look once, so that its photographs are at hand.
        const looks = r.page.locator('.studio-preset-pill');
        for (const i of [1, 2, 4, 0]) {
          await looks.nth(i).click();
          await r.hold(0.3);
          await r.page.waitForTimeout(500);
        }
        await r.page.evaluate(() =>
          scrollTo({
            top: document.querySelector('.studio-stage').getBoundingClientRect().top + scrollY - 92,
            behavior: 'instant'
          })
        );
        await r.hold(0.6);
      },
      async play(r) {
        const [hx, hy] = await r.find('.studio-peel-handle');
        const [, , box] = await r.find('.studio-stage');
        await r.to(hx, hy, 0.6);
        await r.press(true);
        await r.to(box.x + box.width * 0.95, hy, 1.0);
        await r.press(false);
        const looks = r.page.locator('.studio-preset-pill');
        await r.click(looks.nth(2), 0.6);
        await r.hold(0.75);
        await r.click(looks.nth(4), 0.4);
        await r.hold(0.9);
      }
    });
  },
  async materials() {
    await shoot('materials', '/materials', {
      async before(r) {
        await r.scroll(4000, 0.2);
        await r.page.waitForTimeout(600);
        await r.scroll(190, 0.1);
        await r.to(1260, 640, 0.1);
        await r.hold(1.0);
      },
      async play(r) {
        await r.to(430, 480, 0.8);
        await r.hold(0.5);
        await r.scroll(1530, 1.9);
        await r.hold(0.6);
      }
    });
  },
  async receipt() {
    await shoot('receipt', '/product/41', {
      async before(r) {
        const { page } = r;
        await page.locator('.add-to-cart-detail').click();
        await r.hold(0.8);
        await page.keyboard.press('Escape');
        await r.hold(0.6);
        await page.evaluate(() => (location.hash = '#/checkout'));
        await r.hold(1.2);
        for (const [label, value] of [
          ['Full name', 'Ada Shopper'],
          ['Email', 'ada@example.com'],
          ['Street address', '1 Test Street'],
          ['City or suburb', 'Sydney'],
          ['Postcode', '2000']
        ])
          await page.getByLabel(label).fill(value);
        await page.getByRole('button', { name: 'Continue to Review' }).click();
        await r.hold(7); // long enough for the "added to your bag" note to leave
        await r.scroll(120, 0.1);
        await r.to(980, 640, 0.1);
        await r.hold(0.3);
      },
      async play(r) {
        await r.click(r.page.getByRole('button', { name: 'Confirm Demo Order' }), 0.7);
        await r.hold(0.9);
        await r.click(r.page.getByText('View Demo Receipt'), 0.7);
        await r.hold(1.5);
      }
    });
  }
};
for (const name of only || Object.keys(scenes)) await scenes[name]();
await browser.close();
server.close();
