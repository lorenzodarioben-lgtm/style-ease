# Drawing the README

Everything that moves on the front page of this repository is made here. None of it is part of the site.

| File                                                             | What it does                                                                                                           |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| [`engine.js`](engine.js)                                         | A small WebGL2 renderer. Each frame is the average of many exposures, which gives soft shadows, focus and motion blur. |
| [`silk.js`](silk.js)                                             | The curtain: points, threads, hooks and air.                                                                           |
| [`hero.js`](hero.js)                                             | The banner, in a dark and a light studio.                                                                              |
| [`cloth.js`](cloth.js)                                           | The six cloths.                                                                                                        |
| [`moving.mjs`](moving.mjs)                                       | The rails, the outfit drums and the globe, as SVG files whose movement is worked out in advance.                       |
| [`render.mjs`](render.mjs)                                       | Runs one of those scenes in Chrome and saves its frames.                                                               |
| [`film.mjs`](film.mjs)                                           | Films the built site one sixtieth of a second at a time.                                                               |
| [`edit.mjs`](edit.mjs), [`edit.js`](edit.js), [`mp4.js`](mp4.js) | Cuts those takes into the film and the short loop.                                                                     |
| [`pack.py`](pack.py)                                             | Turns frames into an AVIF that plays at exactly 60 frames a second, and is easy on slow computers.                     |
| [`drawings.mjs`](drawings.mjs)                                   | The hang tags, the receipt, the pattern and the care label.                                                            |
| [`lettering.mjs`](lettering.mjs)                                 | Letters as outlines, for the SVG files.                                                                                |

You need Chrome with a working GPU, and Python with Pillow 12 or newer. From the root of the repository:

```sh
npm install && npm run build
npm install --prefix scripts/readme

# A scene: render the frames, then pack them
node scripts/readme/render.mjs hero frames/hero-dark look=dark samples=96
python scripts/readme/pack.py frames/hero-dark docs/media/hero-dark.avif still=190 quality=52 width=1280

# The rails, the drums and the globe
node scripts/readme/moving.mjs

# The film and the loop
node scripts/readme/film.mjs frames/film
node scripts/readme/edit.mjs film frames/film public/film/style-ease.mp4 quality=28
node scripts/readme/edit.mjs loop frames/film frames/loop
python scripts/readme/pack.py frames/loop docs/media/film.avif still=150 quality=42 piece=120

# The drawings
node scripts/readme/drawings.mjs
```

The receipt shows a visit to the live site measured on 31 December 2026. If the site gets heavier or lighter, the figures in [`drawings.mjs`](drawings.mjs) have to be measured again.
