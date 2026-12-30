// Cuts the film.
//
//   node scripts/readme/edit.mjs film <filmed folder> public/film/style-ease.mp4 [quality=24]
//   node scripts/readme/edit.mjs loop <filmed folder> <folder for frames> [wide=1200] [only=0,60]
import { createReadStream, createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const [cut, takes, target, ...rest] = process.argv.slice(2);
const want = Object.fromEntries(rest.map((r) => r.split('=')));
const root = path.resolve(import.meta.dirname, '../..');
const fonts = path.join(root, 'node_modules/@fontsource');
const single = target.endsWith('.mp4');
mkdirSync(single ? path.dirname(target) : target, { recursive: true });

const PAGE = `<!doctype html><link rel="icon" href="data:,"><style>
@font-face{font-family:Archivo;font-weight:800;src:url(/font/archivo/files/archivo-latin-800-normal.woff2)}
@font-face{font-family:Jakarta;font-weight:500;src:url(/font/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2)}</style>`;
const TYPES = {
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2'
};
const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  if (request.method === 'PUT') {
    const file = single ? target : path.join(target, path.basename(pathname));
    return request.pipe(createWriteStream(file)).on('finish', () => response.end());
  }
  if (pathname === '/') return response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  const [, shelf, ...name] = pathname.split('/');
  const file = path.join(
    { film: path.resolve(takes), font: fonts, code: import.meta.dirname }[shelf] || root,
    ...name
  );
  if (!existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, {
    'content-type': TYPES[path.extname(file)] || 'application/octet-stream'
  });
  createReadStream(file).pipe(response);
});
await new Promise((ready) => server.listen(0, '127.0.0.1', ready));

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=d3d11', '--force-color-profile=srgb']
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(String(e)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const began = Date.now();
const total = await page.evaluate(
  async ({ cut, single, wide, only, quality }) => {
    const { edit, film } = await import('/code/edit.js');
    if (single) {
      const { blob, total } = await film(cut, quality);
      await fetch('/film.mp4', { method: 'PUT', body: blob });
      return total;
    }
    const { canvas, draw, total } = await edit(cut, wide);
    const frames = only ? only.split(',').map(Number) : [...Array(total).keys()];
    for (const i of frames) {
      await draw(i);
      await fetch(`/${String(i).padStart(4, '0')}.png`, {
        method: 'PUT',
        body: await canvas.convertToBlob()
      });
    }
    return total;
  },
  {
    cut,
    single,
    wide: Number(want.wide || 1200),
    only: want.only,
    quality: Number(want.quality || 24)
  }
);
console.log(
  `${cut}: ${total} frames, ${(total / 60).toFixed(1)} s, cut in ${Math.round((Date.now() - began) / 1000)} s`
);
await browser.close();
server.close();
