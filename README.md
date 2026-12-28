# Style Ease

[![CI](https://github.com/lorenzodarioben-lgtm/style-ease/actions/workflows/ci.yml/badge.svg)](https://github.com/lorenzodarioben-lgtm/style-ease/actions/workflows/ci.yml)

An architectural black-and-white fashion flagship storefront built with Vue 3, Vue Router, Vite, and custom zero-dependency WebGL2 shaders.

## Live Demo

**[https://lorenzodarioben-lgtm.github.io/style-ease/](https://lorenzodarioben-lgtm.github.io/style-ease/)**

Deployed automatically from `main` with GitHub Actions and GitHub Pages.

## Screenshots

| Desktop                                                                | Mobile                                                               |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Style Ease home page on desktop](docs/images/style-ease-desktop.png) | ![Style Ease home page on mobile](docs/images/style-ease-mobile.png) |

## Overview

Style Ease is a single-page architectural fashion storefront pairing a 96-piece monochrome catalogue with bespoke WebGL2 visual engines, an interactive outfit composer, textile & editorial studies, and a complete simulated browsing-to-checkout workflow.

All storefront commerce behaviour is **simulated**: the catalogue is bundled static data and checkout does not process real payments. There is no backend, database, authentication, or live inventory. The project focuses on front-end craft, custom GPU shaders with zero heavy 3D libraries, component architecture, typography, accessibility, responsive layout, and an automated verification pipeline.

## Key Features

- **96-Style Architectural Catalogue** across 8 categories (12 styles each) and 4 curated collections — _Tailoring_, _Essentials_, _Utility_, and _Objects_ (24 styles each) — spanning 8 exact paginated shelves of 12, paired with locally served AVIF and WebP dual-grade photography (silver monochrome + colour plates)
- **Layered Parallax Hero & Scroll-Parting Doors**: Three multi-plane parallax cutout walkers layered between monumental Swiss Monolith display typography that parts outward cleanly on scroll
- **Liquid-Cloth Campaign Plates**: Lazy desktop-hover WebGL2 optical dispersion and ripple shader bringing collection plates smoothly from monochrome silver gelatin to full daylight colour
- **96-Slot 3D Spatial Archive Globe (`/archive` & embedded on Home)**: Zero-dependency WebGL2 spherical catalogue (`12 × 8` unique garment plates) with oil-damped drag physics, center-first throttled texture streaming, colour reveal, and direct click-through to every piece
- **Materials Lab (`/materials`)**: Six architectural textile dossiers (_Architectural Wool, Merino & Cashmere Knits, Japanese Selvedge Denim, Italian Calfskin & Hardware, Technical Ripstop & Waxed Canvas, Compact Poplin/Twill/Heavy Jersey_) with mill provenance, weight specs, longevity care protocols, monochrome-to-colour editorial plates, and matching archive styles
- **Interactive Style Studio (`/studio`)**: Full 5-slot outfit composer (Outerwear, Top, Bottom, Footwear, Bag/Accessory) featuring a live dual-layer Colour-Peel Blade, Editorial and freeform Arrange modes, 6 curated house looks, smart shuffle, saved outfits in Wishlist, and shareable URL encoding
- **Interactive Lookbook (`/lookbook` & embedded on Home)** and **The Cut Journal (`/journal` & `/journal/:slug`)**: Drag-to-peel monochrome-to-colour spreads, 4 architectural visual essays with scroll-synced reading hairline, shoppable garment strips, and direct Studio handoff
- **Product Detail Inspection Suite**: Variant-aware size & colour selection, weighted `2.5×` Optical Loupe, opaque full-screen Studio Inspection Lightbox, interactive Fit & Measurement Guide, material-matched care protocol linking to Materials Lab, and local reviews with optional fit-feedback summary (_Runs small · True to size · Runs large_)
- **Commerce & Discovery Utilities**: Attribute-aware search and Quick Find command palette (`Ctrl+K` / `⌘K`), URL-backed filters/sorting/pagination, shareable Compare (`/#/compare?items=...`) and Wishlist (`/#/wishlist?items=...`) workspaces, variant-aware Bag with demo stock enforcement and Save for Later, two-step validated Checkout with print-friendly Demo Receipts, View Transitions, and opt-in stereo Web Audio micro-acoustics
- **Editorial Micro-Craft**: Quiet contextual precision cursor labels (`DRAG`, `PEEL`, `EXPLORE`, `READ`, `ZOOM`) over desktop tactile zones, subtle scroll parallax across `/collections` campaign plates, View Transitions, and print-ready black-on-white `@media print` sheets for Lookbook and Journal
- **Self-Hosted Editorial Typography**: Zero third-party font or CDN requests — self-hosted `Archivo` (Swiss Monolith display), `Syne` (Avant-Garde editorial accents), and `Plus Jakarta Sans` (body & technical metadata)

## Accessibility and Responsive Behaviour

Accessibility practices implemented across the application include:

- Skip link to main content, focusable `<main>` landmark, route-specific document titles, and focus management on navigation
- Visible keyboard focus rings, semantic buttons/forms/fieldsets/radios, and `aria-expanded`, `aria-controls`, `aria-pressed`, and `aria-current` state exposure
- Polite live-region announcements for cart updates, reviews, checkout validation, and empty states
- Predictable focus restoration for filter drawers, Quick Shop, Quick Find, Size Guide, and Lightbox dialogs
- Full `prefers-reduced-motion` support across all WebGL2 shaders, CSS scroll timelines, optical peel transitions, and audio synthesis
- Automated `axe-core` checks and zero horizontal overflow verification from `320px` to `1920px` across all 18 routes

These are deliberate accessibility engineering measures rather than a claim of full WCAG certification with assistive screen-reader testing.

## Technology Stack

- **Vue 3** — Options API components with build-time template compilation (`scripts/compile-templates.js`)
- **Vue Router 4** — Client-side hash history routing across 17 lazy-loaded routes
- **Vite 8** — Development server, asset bundling, and production build
- **Custom WebGL2 & Web Audio** — Zero-dependency GPU shaders (`cloth-plate.js`, `spatial-engine.js`) and procedural stereo sound synthesis (`sound.js`)
- **Vitest** + **Vue Test Utils** + **happy-dom** — Unit and component testing
- **Playwright** + **@axe-core/playwright** — Production-build end-to-end, accessibility, budget, and overflow testing
- **ESLint** & **Prettier** — Linting and formatting
- **GitHub Actions** & **GitHub Pages** — Continuous integration and deployment

## Project Structure

```
.
├── index.html               # Vite HTML entry point & critical font preloads
├── vite.config.js           # Vite + Vitest config and production base path
├── eslint.config.js         # ESLint flat config
├── .github/workflows/       # CI and GitHub Pages deployment workflows
├── docs/                    # Architecture, photograph sources, README screenshots
├── e2e/                     # Production-build Playwright E2E + axe-core suite
├── public/img/              # Locally served monochrome & colour plates (AVIF + WebP)
├── scripts/                 # Template compiler, bundle budget gate, image preparation
└── src/
    ├── main.js              # App bootstrap and self-hosted font imports
    ├── style.css            # Base shell CSS cascade (strictly budgeted < 7 KiB gzip)
    ├── css/                 # Route- and feature-scoped stylesheets
    └── js/
        ├── app.js           # Root component, overlays, and shared storefront state
        ├── router.js        # 17 lazy routes, titles, focus, and scroll restoration
        ├── motion.js        # Parallax motion and reduced-motion utilities
        ├── page-transition.js # View Transitions and travelling product plates
        ├── components/      # Header, Footer, Cards, Quick Find, ClothPlate, Globe
        ├── pages/           # Home, Shop, PDP, Collections, Lookbook, Studio, Archive, Materials, Journal, Bag, Checkout
        ├── data/            # 96-style catalogue, collections, lookbook, studio looks, materials, journal essays
        ├── store/           # Defensive localStorage persistence and cross-tab sync
        ├── utils/           # Search, filtering, fit summaries, share URLs, Web Audio
        └── webgl/           # Zero-dependency WebGL2 engines (cloth plates, 96-slot globe)
```

## Automated Testing and Quality Checks

The unit suite runs **217 tests across 33 test files** using Vitest and Vue Test Utils, covering catalog integrity, attribute search, URL state, defensive storage, variants, Saved Looks, Materials Lab & Journal data integrity, review fit feedback, router recovery, checkout, and image delivery. **13 Playwright E2E scenarios** verify the production build end to end: full purchase flow, URL state, Style Studio & Saved Looks, Materials Lab, The Cut Journal, shareable Compare/Wishlist links, keyboard controls, `axe-core` accessibility across all 18 routes, initial page weight, and `320px–1920px` overflow checks.

`npm run validate` executes formatting check, ESLint, all unit tests, production build, and initial JavaScript (`< 85 KiB` gzip) and CSS (`< 7 KiB` gzip) bundle budgets.

## Local Development

Requirements: Node.js 20 or newer and npm.

```sh
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build

# Preview the production build locally
npm run preview
```

## Available npm Scripts

| Script                 | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Start the Vite development server                     |
| `npm run build`        | Create the production build in `dist/`                |
| `npm run preview`      | Serve the production build locally                    |
| `npm run lint`         | Run ESLint                                            |
| `npm run format`       | Format supported files with Prettier                  |
| `npm run format:check` | Check formatting without writing changes              |
| `npm test`             | Run the test suite in watch mode                      |
| `npm run test:run`     | Run the test suite once                               |
| `npm run test:e2e`     | Run production-build browser and accessibility checks |
| `npm run check:bundle` | Enforce initial JavaScript and CSS gzip budgets       |
| `npm run validate`     | Run format check, lint, tests, build, and budgets     |

## Deployment

Pushes to `main` trigger two GitHub Actions workflows:

- **CI** (`.github/workflows/ci.yml`) runs on pull requests and pushes to `main`, running `npm run validate` and verifying the production build with Playwright.
- **Deploy** (`.github/workflows/deploy.yml`) validates, builds, and publishes `dist/` to GitHub Pages.

The production build targets `/style-ease/` with hash-based URLs (`…/style-ease/#/products`) so direct links and reloads work seamlessly on GitHub Pages without server-side rewrites.

For implementation details and browser-data boundaries, see [Architecture](docs/ARCHITECTURE.md).

## Current Limitations

- Front-end only — no backend, database, authentication, or real payment processing
- Stock levels, order receipts, wishlist, saved looks, comparisons, and product reviews persist only locally in the browser
- Photography pairs original curated Unsplash images ([Photographs](docs/PHOTOGRAPHS.md)) with monochrome-graded architectural studio imagery bundled locally
- URLs use hash routing for GitHub Pages compatibility

## Licence

Released under the [MIT Licence](LICENSE.txt).

Original design: [CodePen](https://codepen.io/Lorenzo-Ben/pen/OPPaqxx).
