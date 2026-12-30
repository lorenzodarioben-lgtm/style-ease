/* global window */
// Draws one of the pictures, frame by frame, in Chrome on the graphics card.
//
//   node scripts/readme/render.mjs <scene> <folder> [key=value ...] [only=0,60,120]
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const root = path.resolve(import.meta.dirname, '../..');
const [scene, folder, ...rest] = process.argv.slice(2);
const wish = Object.fromEntries(rest.map((pair) => pair.split('=')));
const out = path.resolve(folder);
mkdirSync(out, { recursive: true });

const TYPES = { '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (request.method === 'PUT') {
    const file = createWriteStream(path.join(out, path.basename(url.pathname)));
    request.pipe(file).on('finish', () => response.end());
    return;
  }
  if (url.pathname === '/') {
    response.setHeader('content-type', 'text/html');
    response.end(
      '<!doctype html><meta charset="utf-8"><title>Studio</title><link rel="icon" href="data:,">' +
        '<script type="importmap">{"imports":{"vue":"/node_modules/vue/dist/vue.runtime.esm-browser.prod.js"}}</script>'
    );
    return;
  }
  const file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream');
  createReadStream(file).pipe(response);
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--force-color-profile=srgb']
});
const page = await browser.newPage();
page.on('console', (message) => console.log(message.text()));
page.on('pageerror', (error) => console.error(error));
await page.goto(`http://127.0.0.1:${server.address().port}/`);

const total = await page.evaluate(
  async ([name, options]) => {
    const made = await import(`/scripts/readme/${name}.js`);
    window.draw = await made.make({ ...options, samples: Number(options.samples || 64) });
    return made.FRAMES;
  },
  [scene, wish]
);
const list = wish.only
  ? wish.only.split(',').map(Number)
  : Array.from({ length: total }, (_, i) => i);
const began = Date.now();
for (const frame of list) {
  await page.evaluate(async (f) => {
    const canvas = await window.draw(f);
    const picture = await new Promise((done) => canvas.toBlob(done, 'image/png'));
    await fetch(`/${String(f).padStart(4, '0')}.png`, { method: 'PUT', body: picture });
  }, frame);
}
console.log(
  `${scene}: ${list.length} of ${total} frames in ${Math.round((Date.now() - began) / 1000)} s`
);
await browser.close();
server.close();
