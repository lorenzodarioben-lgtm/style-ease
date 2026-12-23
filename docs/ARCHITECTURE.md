# Storefront Architecture

Style Ease is a static Vue storefront designed for GitHub Pages. It is intentionally front-end only: customer information, orders, catalogue stock, and saved products are simulated in the browser and never sent to a service.

## Application shape

- `src/js/app.js` owns the shared storefront instance and connects route pages through explicit props and events.
- `src/js/store/storefront.js` is the single source of truth for cart lines, wishlist variants, comparisons, recently viewed products, and demo receipts. It can replace synchronized collections without re-emitting a persistence write.
- `src/js/store/storage.js` reads and writes a versioned browser-storage snapshot. It validates malformed, outdated, unknown, and invalid-option values before they reach the interface.
- `src/js/data/catalog.js` contains the static catalogue, release dates, and fixed demonstration stock values.
- `src/js/pages/` contains route-level page modules. Routes are loaded on demand to keep the initial bundle focused on the app shell.
- `src/js/utils/catalogue-state.js` turns catalogue search, filters, sort order, and pagination into compact URL query state.

## Storefront data rules

Cart and wishlist entries are identified by product, size, and colour. Matching cart variants merge quantities, while the central store caps quantities across all variants at the static product stock value. Product prices are copied onto cart lines so a demo receipt keeps the price shown at the time of selection. The UI retains those selected options in the wishlist, cart, and the product-page toggle state, so removing one saved variant never affects another.

Browser storage is a convenience, not a user account. A saved snapshot may contain cart, compact wishlist variants, comparison, recently viewed, and receipt data, but never checkout delivery details; legacy receipts are rewritten without them when read. Reading the snapshot is defensive: invalid JSON, obsolete versions, unknown products, and unsupported product options are ignored safely. A `storage` event updates those synchronized collections in other tabs without causing write loops. Reviews are separate browser-local records, capped at 50 per product and explicitly described as non-verified demo entries.

## Routing and deployment

The app uses hash routing so bookmarked routes and refreshes work on a GitHub Pages project site. Catalogue URLs can include `q`, `category`, `size`, `color`, `price`, `inStock`, `sort`, and `page` query values. Unknown routes render an accessible recovery screen, while invalid product IDs keep their product-specific screen. Lazy-route failures surface a Retry UI and allow one session-guarded reload before relying on an explicit retry. The Vite production base remains `/style-ease/`, matching the GitHub Pages project path.

GitHub Actions installs with `npm ci`, runs `npm run validate` (including the initial JavaScript and CSS gzip budgets), builds the site, and deploys only the generated `dist/` output from `main`.

## Look and motion

The page is black, headings are white uppercase Inter, and photography is black and white. The shop comes first: every product photograph has the same 4:5 shape, and motion stays quiet and answers something the shopper did.

- **Photographs** (`components/product-image.js`): lazy ones fade in once. Under a mouse or keyboard focus a photograph returns to colour and eases three percent closer, and anywhere on its card (`data-card`) counts. On touch screens the photographs crossing the middle of the screen do the same, unless the visitor asked to save data. The colour file downloads on first use. The product page never enlarges its photograph: colour opens in a circle from the pointer (`iris`), and "See it in colour" keeps it on.
- **Home page** (`pages/home.js`, `components/style-runway.js`): pointing at one of the three walkers brings that figure into colour. Featured styles sit on a curved row that is an ordinary sideways scroller underneath, so touch, trackpad and keyboard work as usual and a mouse can throw it. With a mouse the categories read as an index with one trailing photograph; elsewhere they are equal tiles.
- **Opening scene** (`pages/home.js`): one headline word hangs behind the three figures and the other stands in front. The layers drift a few pixels with the pointer, and the far ones lag slightly on scroll.
- **Saving, rating and buying**: the heart (`components/heart-button.js`) fills and beats once, stars fill in order, Add to Bag turns into a drawn tick once the bag accepts the style, and the counts in the header roll.
- **Lists** (`shuffle` in `css/base.css`): when filters, sorting or a removal change a list, what stays glides to its new place and what is new fades in.
- **Dialogs** (`dialog.js`): a dialog is closed first, which returns focus and the page at once, and then fades out.
- **Page changes** (`page-transition.js`): pages cross-fade, and a product's photograph travels between the shop and its page.

Rules that keep it smooth: pointer motion goes through the one frame loop in `motion.js`, which sleeps when nothing moves; scroll motion uses CSS scroll timelines rather than scroll listeners; and moving parts change `transform`, `translate` or `opacity` wherever they can. Browsers without scroll timelines or View Transitions show the finished layout, and visitors who prefer reduced motion get still pages.

`scripts/compile-templates.js` turns each `template` string into a render function during the build, so the browser does not download Vue's template compiler. Unit tests use Vue's full build and read the strings directly.

Styles load with the page that needs them. `base` and `shell` are the only two loaded everywhere.

## Verification approach

The suite contains 192 unit tests across 25 files, including mounted Vue component interactions through Vue Test Utils. Ten Playwright scenarios cover the production build's purchase, deep-link, route accessibility, keyboard shopping controls, and mobile flows. `npm run validate` is the local and CI quality gate: formatting, linting, tests, a production build, and bundle budgets; CI follows it with the Playwright suite.
