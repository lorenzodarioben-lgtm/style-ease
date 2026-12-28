import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectNoAccessibilityViolations(page) {
  // Text that is still fading in would be measured at the wrong contrast.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.timeline === document.timeline)
        .map((animation) => animation.finished.catch(() => {}))
    )
  );

  var results = await new AxeBuilder({ page }).analyze();

  expect(results.violations).toEqual([]);
}

test('completes the demo purchase flow through its saved receipt', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore Collection' }).click();
  await expect(page.getByRole('heading', { name: 'Product Catalogue' })).toBeVisible();

  await page.getByRole('button', { name: 'Quick add Geometric T-Shirt to bag' }).click();
  await expect(page.getByRole('dialog', { name: 'Geometric T-Shirt' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Add to Bag' }).click();
  await page.getByRole('button', { name: /View shopping bag, 1 item/ }).click();
  await page.getByRole('button', { name: 'Proceed to Checkout' }).click();

  await page.getByLabel('Full name').fill('Ada Shopper');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Street address').fill('1 Test Street');
  await page.getByLabel('City or suburb').fill('Sydney');
  await page.getByLabel('Postcode').fill('2000');
  await page.getByRole('button', { name: 'Continue to Review' }).click();
  await page.getByRole('button', { name: 'Confirm Demo Order' }).click();

  await expect(page.getByText(/Demo receipt: DEMO-/)).toBeVisible();
  await page.getByRole('link', { name: 'View Demo Receipt' }).click();
  await expect(page.getByRole('heading', { name: 'Demo Order History' })).toBeVisible();
  await expect(page.locator('details[open]')).toContainText(/DEMO-/);

  await page.reload();

  await expect(page.locator('details[open]')).toContainText(
    'Delivery details are only available in the current session.'
  );
});

test('preserves direct catalogue state and moves a wishlisted style into the bag', async ({
  page
}) => {
  await page.goto('/#/products?category=Jackets&q=angular&sort=price-desc&page=2');

  await expect(page.getByLabel('Search Style Ease')).toHaveValue('angular');
  await page.getByRole('button', { name: 'Search' }).click();

  expect(page.url()).toContain('q=angular');
  expect(page.url()).toContain('category=Jackets');
  expect(page.url()).toContain('sort=price-desc');
  expect(page.url()).not.toContain('page=2');

  await page.goto('/#/product/1');
  await page.getByRole('button', { name: 'Add to wishlist' }).click();
  await page.goto('/#/wishlist');
  await page.getByRole('button', { name: /Move to bag: Geometric T-Shirt, M .* Black/ }).click();

  await expect(page.getByRole('button', { name: 'View shopping bag, 1 item' })).toBeVisible();
  await expect(page.getByText('Your wishlist is ready for inspiration.')).toBeVisible();
});

test('has no automated accessibility violations on primary routes and navigation states', async ({
  page
}) => {
  // Eleven full audits in one test.
  test.slow();

  var routes = [
    '/',
    '/#/products',
    '/#/collections',
    '/#/collections/tailoring',
    '/#/lookbook',
    '/#/studio',
    '/#/archive',
    '/#/materials',
    '/#/journal',
    '/#/journal/weight-and-gravity',
    '/#/product/1',
    '/#/product/25',
    '/#/cart',
    '/#/compare',
    '/#/wishlist',
    '/#/orders',
    '/#/checkout',
    '/#/not-a-page'
  ];

  for (var index = 0; index < routes.length; index += 1) {
    await page.goto(routes[index]);
    await expect(page.locator('main h1')).toBeVisible();
    await expectNoAccessibilityViolations(page);
  }

  await page.goto('/#/products');
  await page.getByRole('button', { name: 'Category filter' }).click();
  await expectNoAccessibilityViolations(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('main h1')).toBeVisible();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expectNoAccessibilityViolations(page);
});

test('renders an accessible not-found recovery route without changing product not-found handling', async ({
  page
}) => {
  await page.goto('/#/not-a-page');

  await expect(page).toHaveTitle('Page Not Found - Style Ease');
  await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
  await expect(page.locator('#main-content')).toBeFocused();
  await page.getByRole('link', { name: 'Browse the Catalogue' }).click();
  await expect(page.getByRole('heading', { name: 'Product Catalogue' })).toBeVisible();

  await page.goto('/#/product/9999');
  await expect(page.getByRole('heading', { name: 'Product Not Found' })).toBeVisible();
});

test('keeps every page within the viewport, from small phones to wide screens', async ({
  page
}) => {
  test.slow();

  var widths = [320, 390, 768, 1024, 1440, 1920];
  var routes = [
    '',
    'products',
    'collections',
    'collections/tailoring',
    'lookbook',
    'studio',
    'archive',
    'materials',
    'journal',
    'journal/weight-and-gravity',
    'product/1',
    'product/19',
    'product/25',
    'cart',
    'compare',
    'checkout',
    'orders'
  ];

  for (var width of widths) {
    await page.setViewportSize({ width: width, height: 850 });
    for (var route of routes) {
      await page.goto('/#/' + route);
      await expect(page.locator('main h1')).toBeVisible();
      expect(
        await page.evaluate(function () {
          return document.documentElement.scrollWidth - document.documentElement.clientWidth;
        }),
        '/' + route + ' at ' + width
      ).toBeLessThanOrEqual(0);
    }
  }
});

test('opens products at the top and returns to the same place', async ({ page }) => {
  await page.goto('/#/products');
  await page.getByRole('link', { name: 'Prism Watch', exact: true }).scrollIntoViewIfNeeded();
  var place = await page.evaluate(() => window.scrollY);

  expect(place).toBeGreaterThan(200);
  await page.getByRole('link', { name: 'Prism Watch', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Prism Watch' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Product Catalogue' })).toBeAttached();
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - place))
    .toBeLessThan(5);
});

test('keeps keyboard focus on a filter after using it', async ({ page }) => {
  await page.goto('/#/products');
  await page.getByRole('button', { name: 'Category filter' }).click();
  await page.getByRole('button', { name: 'Tops', exact: true }).press('Enter');
  await expect(page).toHaveURL(/category=Tops/);
  await page.waitForTimeout(200);
  await expect(page.getByRole('button', { name: 'Tops', exact: true })).toBeFocused();
});

test('skip link moves to the content without leaving the page', async ({ page }) => {
  await page.goto('/#/products');
  await expect(page.getByRole('heading', { name: 'Product Catalogue' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await expect(page).toHaveURL(/#\/products$/);
});

test('loads the home page under 600 KB without third-party requests', async ({ page }) => {
  var bytes = 0;
  var hosts = new Set();

  page.on('response', async function (response) {
    hosts.add(new URL(response.url()).host);
    bytes += (await response.body().catch(() => '')).length;
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(hosts.size).toBe(1);
  expect(bytes).toBeLessThan(600 * 1024);
});

test('supports keyboard navigation through search suggestions and opened filters', async ({
  page
}) => {
  await page.goto('/#/products');

  var search = page.getByLabel('Search Style Ease');
  await search.fill('shirt');
  await search.press('ArrowDown');
  await expect(page.locator('#search-suggestions a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(search).toBeFocused();

  await page.getByRole('button', { name: 'Category filter' }).click();
  await expect(page.getByRole('button', { name: 'Tops' })).toBeFocused();
});

test('supports seamless lookbook peel on home, catalogue globe mode, spatial archive and command palette', async ({
  page
}) => {
  await page.goto('/');
  var homeSlider = page.getByRole('slider', { name: /Peel monochrome to colour for Look 01/ });
  await homeSlider.scrollIntoViewIfNeeded();
  await homeSlider.focus();
  await homeSlider.press('End');
  await expect(homeSlider).toHaveAttribute('aria-valuenow', '100');

  await page.getByRole('button', { name: 'Add Full Look to Bag' }).first().click();
  await expect(page.getByRole('dialog', { name: /Shopping Bag/i })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto('/#/products');
  await page.getByRole('button', { name: 'Gallery', exact: true }).click();
  await expect(page).toHaveURL(/view=globe/);
  await expect(page.getByRole('heading', { name: 'Gallery View' })).toBeVisible();

  await page.keyboard.press('Control+k');
  var paletteInput = page.getByLabel('Search garments, collections or pages');
  await expect(paletteInput).toBeVisible();
  await paletteInput.fill('The Archive');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'The Archive' })).toBeVisible();
});

test('composes and saves an outfit in Style Studio into Wishlist Saved Looks and inspects via PDP Lightbox', async ({
  page
}) => {
  await page.goto('/#/product/26');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Shearline Leather Moto' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Full View' }).click();
  var lightbox = page.getByRole('dialog', { name: /Studio inspection lightbox/i });
  await expect(lightbox).toBeVisible();
  await lightbox.getByRole('button', { name: '2.5× Zoom' }).click();
  await expect(lightbox.getByRole('button', { name: '1× Fit' })).toBeVisible();
  await lightbox.getByRole('button', { name: 'Next piece' }).click();
  await page.keyboard.press('Escape');
  await expect(lightbox).toBeHidden();

  await page.getByRole('link', { name: 'Style in Studio' }).click();
  await expect(page.getByRole('heading', { name: 'Style Studio' })).toBeVisible();
  await expect(page).toHaveURL(/#\/studio\?items=/);

  var titleInput = page.getByLabel('Name your look');
  await titleInput.fill('Atelier Moto Study');
  await page.getByRole('button', { name: 'Save Look' }).click();
  await page.goto('/#/wishlist?tab=looks');
  await expect(page.getByRole('link', { name: 'Atelier Moto Study', exact: true })).toBeVisible();
});

test('supports fit feedback reviews, Materials Lab, Journal reading and shared compare URLs', async ({
  page
}) => {
  await page.goto('/#/product/26');
  await page.locator('label[for="review-rating-26-5"]').click();
  await page.getByRole('button', { name: 'True to size' }).click();
  await page.getByRole('button', { name: 'Submit review' }).click();
  await expect(page.getByText(/Based on 1 fit report/)).toBeVisible();

  await page.getByRole('button', { name: 'Care' }).click();
  await page.getByRole('link', { name: /Explore Italian Calfskin/ }).click();
  await expect(page.getByRole('heading', { name: 'Materials Lab' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Italian Calfskin & Hardware', exact: true })
  ).toBeVisible();

  await page.goto('/#/journal');
  await expect(page.getByRole('heading', { name: 'The Cut Journal' })).toBeVisible();
  await page.getByRole('link', { name: 'Read Essay', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Weight & Gravity' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Essay reading progress' })).toBeAttached();

  await page.goto('/#/compare?items=25,26,95');
  await expect(page.getByText('Viewing a shared comparison selection.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Split-Toe Tabi Ankle Boots', exact: true })
  ).toBeVisible();
});
