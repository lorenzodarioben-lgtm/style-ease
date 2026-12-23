import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppHeader from './components/app-header.js';
import ProductImage from './components/product-image.js';
import Toast from './components/toast.js';
import { categoryLinks, filterOptions, products } from './data/catalog.js';
import { canTransition } from './page-transition.js';
import CheckoutPage from './pages/checkout.js';
import ComparePage from './pages/compare.js';
import ProductDetailPage from './pages/product-detail.js';
import ProductsPage from './pages/products.js';
import { getScrollPosition } from './router.js';
import { createEmptyFilters, filterProducts } from './utils/catalog-utils.js';

function mountPage(component, route, props) {
  return mount(component, {
    attachTo: document.body,
    global: {
      mocks: {
        $route: Object.assign({ fullPath: '/', params: {}, path: '/', query: {} }, route),
        $router: { push: vi.fn(), replace: vi.fn() }
      },
      stubs: { RouterLink: { props: ['to'], template: '<a><slot></slot></a>' } }
    },
    props: props || {}
  });
}

afterEach(function () {
  document.body.innerHTML = '';
  vi.useRealTimers();
});

describe('storefront regressions', function () {
  it('opens new pages at the top, restores Back, and keeps the place while filtering', function () {
    var saved = { left: 0, top: 640 };

    expect(getScrollPosition({ path: '/product/1' }, { path: '/products' }, null)).toEqual({
      left: 0,
      top: 0
    });
    expect(getScrollPosition({ path: '/products' }, { path: '/product/1' }, saved)).toBe(saved);
    expect(getScrollPosition({ path: '/products' }, { path: '/products' }, null)).toBe(false);
  });

  it('keeps search suggestions closed until the shopper types', async function () {
    var wrapper = mountPage(AppHeader, {}, { searchValue: 'cotton' });

    expect(wrapper.find('#search-suggestions').exists()).toBe(false);
    await wrapper.get('#site-search').trigger('input');
    expect(wrapper.find('#search-suggestions').exists()).toBe(true);
    wrapper.unmount();
  });

  it('closes the menu when the shopper clicks outside it', async function () {
    var wrapper = mountPage(AppHeader);

    await wrapper.get('.menu-icon').trigger('click');
    expect(wrapper.vm.isMenuOpen).toBe(true);
    document.body.click();
    expect(wrapper.vm.isMenuOpen).toBe(false);
    wrapper.unmount();
  });

  it('shows a search as a filter, and clears it with the rest', async function () {
    var wrapper = mountPage(ProductsPage, { path: '/products', query: { q: 'leather' } });

    expect(wrapper.get('.filter-tag').text()).toContain('leather');
    wrapper.vm.clearFilters();
    await wrapper.vm.$nextTick();
    expect(wrapper.vm.searchQuery).toBe('');
    expect(wrapper.vm.processedProducts).toHaveLength(products.length);
    wrapper.unmount();
  });

  it('offers only price ranges that contain a style', function () {
    filterOptions.priceRanges.forEach(function (priceRange) {
      var filters = Object.assign(createEmptyFilters(), { priceRange: priceRange });

      expect(filterProducts(products, '', filters).length).toBeGreaterThan(0);
    });
  });

  it('makes no invented ratings, delivery promises or brand claims', function () {
    var copy = [ProductDetailPage, ProductsPage, ComparePage]
      .map(function (page) {
        return page.template;
      })
      .join(' ');

    expect(products[0].rating).toBeUndefined();
    expect(copy).not.toMatch(/free worldwide|30 days|Sustainable production|product\.rating/i);
  });

  it('gives care advice that suits the material', function () {
    function advice(product) {
      return ProductDetailPage.computed.careAdvice.call({ product: product });
    }

    expect(advice(products[3])).toContain('Wipe clean');
    expect(advice(products[5])).toContain('Hand wash');
    expect(advice(products[0])).toContain('Machine wash');
  });

  it('formats the price and hides quantity for an unavailable product', function () {
    var soldOut = products.find(function (product) {
      return product.stock === 0;
    });
    var wrapper = mountPage(ProductDetailPage, { params: { id: String(soldOut.id) } });

    expect(wrapper.get('.product-detail-price').text()).toBe('$95.00');
    expect(wrapper.find('#product-quantity-' + soldOut.id).exists()).toBe(false);
    wrapper.unmount();
  });

  it('asks for a size before adding a compared style to the bag', async function () {
    var wrapper = mountPage(ComparePage, {}, { comparison: [products[1]] });

    await wrapper.get('[aria-label="Add to Bag: Angular Jacket"]').trigger('click');
    expect(wrapper.emitted('add-to-cart')).toBeUndefined();
    expect(wrapper.find('dialog').exists()).toBe(true);
    wrapper.unmount();
  });

  it('does not ask for an address when the bag is empty', function () {
    var wrapper = mountPage(CheckoutPage, {}, { cart: [] });

    expect(wrapper.find('form').exists()).toBe(false);
    expect(wrapper.text()).toContain('Your bag is empty');
    wrapper.unmount();
  });

  it('leaves Undo on screen long enough to use', function () {
    vi.useFakeTimers();
    var wrapper = mountPage(Toast);

    wrapper.vm.show('Removed.', { actionLabel: 'Undo', onAction: function () {} });
    vi.advanceTimersByTime(7000);
    expect(wrapper.vm.visible).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(wrapper.vm.visible).toBe(false);
    wrapper.unmount();
  });

  it('serves every photograph locally, in modern formats, at more than one size', function () {
    products.concat(categoryLinks).forEach(function (item) {
      var wrapper = mount(ProductImage, { props: { src: item.image } });

      expect(wrapper.get('source').attributes('srcset')).toMatch(
        /-480\.avif 480w.*-960\.avif 960w/
      );
      expect(wrapper.get('img').attributes('src')).toMatch(/^\/.*img\/p\d+-960\.webp$/);
      expect(wrapper.get('img').attributes('width')).toBe('960');
      wrapper.unmount();
    });
  });

  it('loads the colour photograph only when it is asked for', async function () {
    var wrapper = mount(ProductImage, { props: { src: 'img/p1' } });

    expect(wrapper.find('.photo-colour').exists()).toBe(false);
    await wrapper.setProps({ colour: true });
    expect(wrapper.get('.photo-colour img').attributes('src')).toContain('img/p1-c.webp');
    wrapper.unmount();
  });

  it('changes page without a transition where the browser has none', function () {
    expect(canTransition({ path: '/cart' }, { matched: [{}], path: '/' })).toBe(false);
  });
});
