// Lettering for the SVG pictures. An SVG shown as an image cannot use the page's typefaces, so the
// letters are drawn as outlines.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as fontkit from 'fontkit';

const root = path.resolve(import.meta.dirname, '../..');
const face = (file) =>
  fontkit.create(readFileSync(path.join(root, 'node_modules/@fontsource', file)));
const FACES = {
  mono: face('archivo/files/archivo-latin-800-normal.woff2'),
  avant: face('syne/files/syne-latin-700-normal.woff2'),
  body: face('plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff2'),
  bold: face('plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2')
};
export const n = (v) => String(Math.round(v * 10) / 10);
export const exact = (v) => String(Math.round(v * 1000) / 1000);

export function text(
  string,
  x,
  y,
  size,
  { font = 'body', fill = '#fff', anchor = 'start', tracking = 0, extra = '' } = {}
) {
  const f = FACES[font];
  const k = size / f.unitsPerEm;
  const run = f.layout(string);
  const wide = run.positions.reduce(
    (s, p) => s + p.xAdvance * k + tracking * size,
    -tracking * size
  );
  let at = anchor === 'middle' ? x - wide / 2 : anchor === 'end' ? x - wide : x;
  let d = '';
  run.glyphs.forEach((g, i) => {
    for (const { command, args } of g.path.commands) {
      const points = [];
      for (let j = 0; j < args.length; j += 2)
        points.push(n(at + args[j] * k), n(y - args[j + 1] * k));
      d +=
        { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }[
          command
        ] + points.join(' ');
    }
    at += run.positions[i].xAdvance * k + tracking * size;
  });
  return `<path fill="${fill}" d="${d}"${extra}/>`;
}
