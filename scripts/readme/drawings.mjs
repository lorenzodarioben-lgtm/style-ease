// The drawn pictures: hang tags, the receipt, the pattern sheet and the care label.
// GitHub shows an SVG as an image, so lettering is drawn as outlines and movement is CSS.
//
//   npm install --prefix scripts/readme && node scripts/readme/drawings.mjs
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { exact, n, text } from './lettering.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const media = path.join(root, 'docs/media');
const still = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
function save(name, wide, tall, label, style, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${tall}" width="${wide}" height="${tall}" role="img" aria-label="${label}"><style>${style}${still}</style>${body}</svg>\n`;
  writeFileSync(path.join(media, `${name}.svg`), svg);
  console.log(name, Math.round(svg.length / 102.4) / 10, 'kB');
}

// Three hang tags, each swinging from its own eyelet.
function tag(name, title, note, sku, seconds, late) {
  const bars = [];
  let x = 0;
  for (const c of sku)
    for (let b = 0; b < 4; b++) {
      const w = 1 + ((c.charCodeAt(0) >> b) & 1) * 1.6;
      bars.push(`<rect x="${n(530 + x)}" y="36" width="${w}" height="66" fill="#fff"/>`);
      x += w + 1.6 + ((c.charCodeAt(0) >> (b + 2)) & 1);
    }
  const edge =
    'M62 12H628a8 8 0 0 1 8 8V124a8 8 0 0 1-8 8H62L22 92V52ZM39 72a11 11 0 0 0 22 0a11 11 0 0 0-22 0Z';
  save(
    name,
    640,
    144,
    `${title}. ${note}`,
    `.s{transform-origin:50px 72px;animation:s ${seconds}s cubic-bezier(.45,0,.55,1) ${late}s infinite alternate}@keyframes s{from{transform:rotate(-.55deg)}to{transform:rotate(.55deg)}}`,
    `<path d="M0 40C18 46 30 58 48 71" fill="none" stroke="#8b8b8b" stroke-width="2.5"/><path d="M0 58C20 60 32 66 49 73" fill="none" stroke="#6d6d6d" stroke-width="2.5"/>` +
      `<g class="s"><path d="${edge}" fill-rule="evenodd" fill="#050505" stroke="#5a5a5a" stroke-width="1.5"/><circle cx="50" cy="72" r="11" fill="none" stroke="#a9a9a9" stroke-width="4"/>` +
      text(title.toUpperCase(), 86, 72, 37, { font: 'mono', tracking: -0.03 }) +
      text(note, 87, 103, 20.5, { fill: '#b9b9b9' }) +
      `${bars.slice(0, 26).join('')}</g>`
  );
}
tag('tag-shop', 'Open the shop', 'Nothing to sign up for', 'SE-00-096', 3.1, 0);
tag('tag-film', 'Watch the film', 'The whole site, at 60 fps', 'SE-00-060', 3.5, -1.2);
tag('tag-look', 'Dress somebody', 'Five slots, two million ways', 'SE-00-005', 3.3, -2.1);

// The receipt: what a first visit to the home page weighs, printed line by line.
{
  const lines = [
    ['8', 'scripts', '97.7'],
    ['6', 'stylesheets', '13.8'],
    ['6', 'typeface files', '77.6'],
    ['9', 'photographs', '247.3'],
    ['2', 'page and icon', '2.1']
  ];
  const W = 1280;
  const H = 560;
  const [x0, x1] = [420, 860];
  const mid = 640;
  const ink = '#0a0a0a';
  let p = '';
  let y = 74;
  p += text('STYLE EASE', mid, y, 46, {
    font: 'mono',
    fill: ink,
    anchor: 'middle',
    tracking: -0.03
  });
  p += text('One first visit, desktop, nothing cached', mid, (y += 34), 17, {
    fill: '#555',
    anchor: 'middle'
  });
  const rule = (at) =>
    `<path d="M${x0 + 30} ${at}H${x1 - 30}" stroke="#0a0a0a" stroke-width="1.6" stroke-dasharray="5 5"/>`;
  p += rule((y += 24));
  y += 10;
  for (const [count, what, size] of lines) {
    y += 33;
    p +=
      text(count, x0 + 32, y, 21, { fill: '#777' }) +
      text(what, x0 + 62, y, 21, { fill: ink }) +
      text(size, x1 - 32, y, 21, { fill: ink, anchor: 'end' });
  }
  p += rule((y += 22));
  p += text('TOTAL', x0 + 31, (y += 51), 40, { font: 'mono', fill: ink, tracking: -0.02 });
  p += text('438.5 KiB', x1 - 31, y, 40, {
    font: 'mono',
    fill: ink,
    anchor: 'end',
    tracking: -0.02
  });
  p +=
    text('Requests to anybody else', x0 + 32, (y += 41), 21, { fill: ink }) +
    text('0', x1 - 32, y, 21, { fill: ink, anchor: 'end' });
  p += rule((y += 22));
  p += text('Thank you for not waiting.', mid, (y += 38), 19, {
    font: 'avant',
    fill: ink,
    anchor: 'middle'
  });
  const long = y + 30;
  let teeth = `M${x0} -20H${x1}V${long}`;
  for (let x = x1; x > x0; x -= 11) teeth += `l-5.5 8l-5.5 -8`;
  teeth += 'Z';
  // Paper comes out a line at a time, with a short breath between lines.
  const stops = [0, 0.19, 0.25, 0.33, 0.39, 0.45, 0.51, 0.57, 0.67, 0.75, 0.86, 1];
  const steps = stops
    .map(
      (s, i) => `${exact(3 + i * 2.9)}%{transform:translateY(${n(-long - 20 + s * (long + 20))}px)}`
    )
    .join('');
  save(
    'receipt',
    W,
    H,
    'A receipt. One first visit on a desktop with nothing cached: 8 scripts 97.7, 6 stylesheets 13.8, 6 typeface files 77.6, 9 photographs 247.3, page and icon 2.1. Total 438.5 KiB. Requests to anybody else: 0.',
    `.p{animation:p 13s cubic-bezier(.3,0,.2,1) infinite}@keyframes p{0%,3%{transform:translateY(-${n(long + 20)}px)}${steps}94%{transform:translateY(0);opacity:1}97%{transform:translateY(46px);opacity:0}97.1%,100%{transform:translateY(-${n(long + 20)}px);opacity:0}}`,
    `<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#dcdcdc"/><stop offset=".12" stop-color="#fafafa"/><stop offset=".86" stop-color="#f4f4f4"/><stop offset="1" stop-color="#cfcfcf"/></linearGradient><linearGradient id="d" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-opacity=".55"/><stop offset="1" stop-opacity="0"/></linearGradient><radialGradient id="r" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#2b2b2b"/><stop offset="1" stop-color="#000"/></radialGradient><clipPath id="c"><rect x="0" y="22" width="${W}" height="${H}"/></clipPath></defs>` +
      `<rect width="${W}" height="${H}" fill="url(#r)"/><g clip-path="url(#c)"><g class="p"><path d="${teeth}" fill="url(#g)"/>${p}</g><rect x="${x0}" y="22" width="${x1 - x0}" height="34" fill="url(#d)"/></g>` +
      `<rect x="${x0 - 46}" y="8" width="${x1 - x0 + 92}" height="17" rx="8.5" fill="#0b0b0b" stroke="#5c5c5c" stroke-width="1.5"/><rect x="${x0 - 12}" y="19" width="${x1 - x0 + 24}" height="4" fill="#000"/>`
  );
}

// The pattern: how the shop is cut, drawn the way a dressmaker would, in chalk on black cloth.
{
  const W = 1280;
  const H = 720;
  const chalk = '#f2f2f2';
  const piece = (d, title, note, x, y, size = 27) =>
    `<path d="${d}" fill="#101010" stroke="${chalk}" stroke-width="2.4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#777" stroke-width="1.4" stroke-dasharray="7 6" class="in"/>` +
    text(title, x, y, size, { font: 'mono', anchor: 'middle', tracking: -0.02 }) +
    note
      .map((l, i) => text(l, x, y + 27 + i * 23, 17, { anchor: 'middle', fill: '#c4c4c4' }))
      .join('');
  const arrow = (x, y0, y1) =>
    `<path d="M${x} ${y0}V${y1}M${x - 6} ${y0 + 10}L${x} ${y0}L${x + 6} ${y0 + 10}M${x - 6} ${y1 - 10}L${x} ${y1}L${x + 6} ${y1 - 10}" fill="none" stroke="#8a8a8a" stroke-width="1.6"/>`;
  const seam = (d, k) =>
    `<path d="${d}" fill="none" stroke="#3a3a3a" stroke-width="2"/><path d="${d}" class="t" style="animation-delay:-${k}s" fill="none" stroke="${chalk}" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="11 13"/>`;
  let b = `<rect width="${W}" height="${H}" fill="#050505"/>`;
  for (let x = 40; x < W; x += 40)
    b += `<path d="M${x} 0V${x % 200 ? 7 : 14}M${x} ${H}V${H - (x % 200 ? 7 : 14)}" stroke="#4d4d4d" stroke-width="1.4"/>`;
  for (let y = 40; y < H; y += 40)
    b += `<path d="M0 ${y}H${y % 200 ? 7 : 14}M${W} ${y}H${W - (y % 200 ? 7 : 14)}" stroke="#4d4d4d" stroke-width="1.4"/>`;
  b +=
    seam('M322 176C366 176 380 200 424 214', 0.2) + seam('M322 520C372 520 382 470 430 452', 0.8);
  b +=
    seam('M640 520V578', 1.1) +
    seam('M852 214C900 200 912 170 958 170', 0.4) +
    seam('M852 392C900 392 918 392 958 392', 1.4) +
    seam('M852 470C900 500 912 580 958 588', 0.6);
  b += piece(
    'M60 84H290Q322 130 322 176Q322 226 296 274H60Q80 180 60 84Z',
    'DATA',
    ['96 styles, 8 looks', '6 cloths, 4 essays'],
    186,
    172
  );
  b += piece(
    'M60 420H296Q322 470 322 520Q322 572 290 624H60Q82 520 60 420Z',
    'STORAGE',
    ['Kept in the browser,', 'checked on every read'],
    192,
    514
  );
  b += piece(
    'M470 92H560Q640 150 720 92H810Q826 150 852 190V470Q850 500 834 520H446Q430 500 428 470V190Q454 150 470 92Z',
    'APP + STORE',
    [
      'One place that knows what is in',
      'your bag, wishlist and looks.',
      'Every page is handed what it',
      'needs and answers with events.'
    ],
    640,
    272,
    34
  );
  b += piece(
    'M430 578H850L826 668H454Z',
    'ROUTER',
    ['17 routes, each fetched when opened'],
    640,
    620,
    25
  );
  b += piece(
    'M958 84H1220V256H958Q976 170 958 84Z',
    'PAGES',
    ['Shop, Studio, Lookbook', 'Journal, Bag and the rest'],
    1092,
    158
  );
  b += piece(
    'M958 306H1220V478H958Q976 392 958 306Z',
    'WEBGL2',
    ['A globe and a cloth,', 'written by hand, no library'],
    1092,
    380
  );
  b += piece(
    'M958 528H1220V654H958Q974 590 958 528Z',
    'SOUND',
    ['Made on the spot, off', 'until you ask for it'],
    1092,
    577
  );
  b +=
    arrow(88, 122, 236) +
    arrow(88, 462, 582) +
    arrow(462, 236, 470) +
    arrow(1204, 112, 228) +
    arrow(1204, 334, 450);
  for (const [x, y, r] of [
    [322, 176, 0],
    [322, 520, 0],
    [428, 330, 180],
    [852, 330, 0],
    [958, 170, 180],
    [958, 392, 180],
    [958, 588, 180]
  ])
    b += `<path d="M0 -8L-13 0L0 8Z" transform="translate(${x} ${y}) rotate(${r})" fill="${chalk}"/>`;
  save(
    'pattern',
    W,
    H,
    'The shop drawn as a sewing pattern. Data and storage are stitched to the app and its store. The store is stitched to the router, the pages, the WebGL2 engines and the sound.',
    `.t{animation:t 2.4s linear infinite}@keyframes t{to{stroke-dashoffset:-48}}.in{transform-box:fill-box;transform-origin:center;transform:scale(.95)}`,
    b
  );
}

// The care label: what this shop is not.
{
  const W = 1280;
  const H = 400;
  const ink = '#111';
  const line = `fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  const cross = `<path d="M-46 -42L46 42M46 -42L-46 42" ${line}/>`;
  const signs = [
    [
      `<path d="M-44 -14H44V30H-44ZM-44 2H44" ${line}/>${cross}`,
      'Do not pay',
      'Checkout is a rehearsal'
    ],
    [
      `<path d="M-46 24V-18H8V24ZM8 -4H28L44 10V24H8" ${line}/><circle cx="-24" cy="27" r="8" fill="#f3f1ec" stroke="${ink}" stroke-width="5"/><circle cx="26" cy="27" r="8" fill="#f3f1ec" stroke="${ink}" stroke-width="5"/>${cross}`,
      'Do not wait in',
      'Nothing will be delivered'
    ],
    [
      `<path d="M-48 -30H48V32H-48ZM-48 -14H48" ${line}/><circle cx="-37" cy="-22" r="2.6" fill="${ink}"/><circle cx="-27" cy="-22" r="2.6" fill="${ink}"/>`,
      'Keep in one browser',
      'Your bag lives there only'
    ],
    [
      `<path d="M-36 -34H36V-12H-36ZM-36 -12H36V10H-36ZM-36 10H36V32H-36Z" ${line}/>${cross}`,
      'No server',
      'No accounts, no database'
    ],
    [`<path d="M0 -36L40 32H-40Z" ${line}/>`, 'Any reviews are yours', 'Stored on your own machine']
  ];
  let b = `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="3" fill="#f3f1ec"/>`;
  for (let y = 10; y < H - 8; y += 4)
    b += `<path d="M6 ${y}H${W - 6}" stroke="#e6e3dc" stroke-width="1"/>`;
  b += `<rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#b5b0a6" stroke-width="2.4" stroke-dasharray="13 8"/>`;
  b += text('STYLE EASE', W / 2, 92, 44, {
    font: 'mono',
    fill: ink,
    anchor: 'middle',
    tracking: -0.03
  });
  signs.forEach(([mark, a, c], i) => {
    const x = 164 + i * 238;
    b +=
      `<g transform="translate(${x} 188)">${mark}</g>` +
      text(a, x, 284, 21, { font: 'bold', fill: ink, anchor: 'middle' }) +
      text(c, x, 312, 17, { fill: '#4a4a4a', anchor: 'middle' });
  });
  b += text('100% front end', W / 2, 356, 17, { fill: '#4a4a4a', anchor: 'middle' });
  save(
    'care',
    W,
    H,
    'A care label. Do not pay: checkout is a rehearsal. Do not wait in: nothing will be delivered. Keep in one browser: your bag lives there only. No server: no accounts, no database. Any reviews are yours: stored on your own machine.',
    '',
    b
  );
}
