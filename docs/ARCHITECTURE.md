# Storefront Architecture

Style Ease is a static Vue 3 storefront designed for GitHub Pages. It is intentionally front-end only: customer information, orders, catalogue stock, reviews, and saved looks are simulated in the browser and never transmitted to a backend.

## Application shape

- `src/js/app.js` owns the shared storefront instance, global overlays (Quick Find, Bag Drawer, Toast, and desktop Editorial Cursor), and connects route pages through explicit props and events.
- `src/js/store/storefront.js` is the single source of truth for cart lines, wishlist variants, saved Studio looks, comparisons, recently viewed styles, and demo receipts. It can replace synchronized collections without re-emitting a persistence write.
- `src/js/store/storage.js` reads and writes a versioned browser-storage snapshot. It validates malformed, outdated, unknown, and invalid-option values before they reach the interface.
- `src/js/data/` holds the static 96-style catalogue (`catalog.js`), four seasonal collections (`collections.js`), eight lookbook spreads (`lookbook.js`), sizing tables (`sizing.js`), six textile dossiers (`materials.js`), and four editorial essays (`journal.js`).
- `src/js/pages/` contains 17 lazy-loaded route modules so the initial bundle remains focused on the shell and entry view.
- `src/js/webgl/` holds two zero-dependency WebGL2 visual engines: the 96-slot spherical Archive Globe (`spatial-engine.js`) and desktop hover liquid-cloth campaign plates (`cloth-plate.js`).
- `src/js/utils/catalogue-state.js` turns catalogue search, filters, sort order, view mode, and pagination into compact URL query state.

## Storefront data rules

Cart and wishlist entries are identified by product, size, and colour. Matching cart variants merge quantities, while the central store caps quantities across all variants at the static product stock value. Product prices are copied onto cart lines so a demo receipt preserves the price shown at selection time.

Browser storage is a convenience, not a user account. A saved snapshot may contain cart, compact wishlist variants, saved looks, comparison items, recently viewed products, and receipt data, but never checkout delivery details; legacy receipts are stripped of personal fields on read. Reading the snapshot is defensive: invalid JSON, obsolete versions, unknown products, and unsupported product options are ignored safely. A `storage` event synchronizes collections across open tabs without write loops. Reviews are browser-local records (capped at 50 per product) supporting optional fit feedback (`small`, `true`, `large`) and explicitly labelled as non-verified demo entries.

## Routing and deployment

The app uses hash routing (`createWebHashHistory`) so bookmarked routes, shared URLs (`/#/studio?items=...`, `/#/compare?items=...`, `/#/wishlist?items=...`), and refreshes work natively on a GitHub Pages project site. Catalogue URLs preserve `q`, `category`, `collection`, `size`, `color`, `price`, `inStock`, `sort`, `view`, and `page` query values. Unknown routes render an accessible recovery screen, while invalid product IDs retain a product-specific recovery state. Lazy-route failures surface a Retry UI with a single session-guarded reload guard. The Vite production base targets `/style-ease/`.

GitHub Actions installs dependencies with `npm ci`, runs `npm run validate` (formatting, lint, unit tests, production build, and initial JS/CSS gzip budgets), runs the Playwright E2E suite in CI, and deploys `dist/` automatically from `main`.

## Typography, look and motion

The storefront uses self-hosted editorial typography with zero third-party font or CDN requests: **Archivo 800** for monumental Swiss Monolith display titles, **Syne** for Avant-Garde editorial headings and navigation rhythm, and **Plus Jakarta Sans** for clean technical metadata and body copy.

- **Photographs** (`components/product-image.js`): Dual-grade local AVIF and WebP plates keep the archive in high-contrast monochrome until pointer hover, keyboard focus, or colour toggle reveals the daylight colour plate on demand.
- **Opening scene** (`pages/home.js`): Three layered cutout walkers drift across depth planes with pointer parallax while `ANGULAR` and `FASHION` part cleanly on scroll via CSS `view-timeline`.
- **Liquid-Cloth plates** (`webgl/cloth-plate.js`): Desktop hover initializes a lightweight WebGL2 ripple and dispersion pass across the four collection campaign plates, pausing automatically at rest and releasing WebGL contexts when scrolled off-screen.
- **96-Slot Archive Globe** (`webgl/spatial-engine.js`): A custom zero-dependency WebGL2 sphere mapping all 96 garments 1-to-1 across `12 × 8` tiles with center-first throttled texture streaming, oil-damped inertia, and an accessible Grid fallback.
- **Editorial craft** (`components/editorial-cursor.js`, `css/collections.css`, `css/lookbook.css`, `css/journal.css`): Quiet contextual precision cursor labels (`DRAG`, `PEEL`, `EXPLORE`, `READ`, `ZOOM`) over desktop tactile surfaces, subtle scroll parallax on collection plates, View Transitions between shop and product pages, and clean black-on-white `@media print` sheets for Lookbook and Journal.

Performance guardrails: pointer followers share a single idle-sleeping RAF loop (`motion.js`); scroll effects rely on CSS scroll timelines rather than scroll listeners; `scripts/compile-templates.js` precompiles component templates at build time so the browser never downloads Vue's runtime template compiler; route styles load lazily so initial CSS stays strictly under `7.00 KiB` gzip.

## Verification approach

The automated suite contains **217 unit and component tests across 33 files** (Vitest + Vue Test Utils + happy-dom) and **13 production-build Playwright E2E scenarios** covering checkout, URL state, Style Studio & Saved Looks, Materials Lab, The Cut Journal, shareable Compare/Wishlist links, keyboard shopping, `< 600 KB` initial Home payload with zero third-party requests, `axe-core` accessibility across all 18 routes, and `320px–1920px` overflow checks.
