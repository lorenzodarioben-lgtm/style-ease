import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HeartButton from './components/heart-button.js';
import ProductImage from './components/product-image.js';
import StyleRunway from './components/style-runway.js';
import { products } from './data/catalog.js';
import { closeDialog } from './dialog.js';
import { createFollower } from './motion.js';
import HomePage from './pages/home.js';
import ProductDetailPage from './pages/product-detail.js';
import ProductsPage from './pages/products.js';

const link = { template: '<a><slot></slot></a>' };

function pointer(type, values) {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), values);
}

function mountShop(props) {
  return mount(ProductsPage, {
    props: props,
    global: {
      mocks: { $route: { path: '/products', query: {} }, $router: { replace: vi.fn() } },
      stubs: { RouterLink: link }
    }
  });
}

describe('motion', function () {
  afterEach(function () {
    document.body.innerHTML = '';
  });

  it('eases towards a point at the same pace whatever the frame rate', function () {
    var fast = createFollower(function () {}, 8);
    var slow = createFollower(function () {}, 8);

    [fast, slow].forEach(function (follower) {
      follower.targetX = 100;
    });

    for (var frame = 0; frame < 12; frame += 1) {
      fast.step(8);
    }

    slow.step(48);
    slow.step(48);

    expect(fast.x).toBeCloseTo(slow.x, 5);
    expect(fast.x).toBeGreaterThan(40);
    expect(fast.x).toBeLessThan(100);
  });

  it('beats a heart when a style is saved, but not when it is removed or already saved', async function () {
    var wrapper = mount(HeartButton, { props: { isSaved: true, label: 'Save' } });

    expect(wrapper.classes()).not.toContain('is-beating');
    await wrapper.trigger('click');
    expect(wrapper.classes()).not.toContain('is-beating');
    await wrapper.setProps({ isSaved: false });
    await wrapper.trigger('click');
    expect(wrapper.classes()).toContain('is-beating');
    expect(wrapper.emitted('toggle')).toHaveLength(2);
    await wrapper.trigger('animationend');
    expect(wrapper.classes()).not.toContain('is-beating');
    wrapper.unmount();
  });

  it('shows every product at one size with a single photograph', function () {
    var wrapper = mountShop();
    var sizes = wrapper.findAll('.product-item img').map(function (image) {
      return image.attributes('sizes');
    });

    expect(sizes).toHaveLength(12);
    expect(new Set(sizes).size).toBe(1);
    wrapper.unmount();
  });

  it('saves a style from the shop and removes every saved version of it', async function () {
    var wrapper = mountShop();

    await wrapper.get('[aria-label="Save Geometric T-Shirt to wishlist"]').trigger('click');
    expect(wrapper.emitted('add-to-wishlist')[0][0]).toMatchObject({
      id: 1,
      selectedColor: 'Black',
      selectedSize: 'M'
    });

    var saved = [
      Object.assign({}, products[0], { selectedColor: 'Black', selectedSize: 'M' }),
      Object.assign({}, products[0], { selectedColor: 'White', selectedSize: 'L' })
    ];

    await wrapper.setProps({ wishlist: saved });
    await wrapper.get('[aria-label="Remove Geometric T-Shirt from wishlist"]').trigger('click');
    expect(wrapper.emitted('remove-from-wishlist')).toEqual([[saved[0]], [saved[1]]]);
    wrapper.unmount();
  });

  it('fades a lazy photograph in once, and shows it even when it fails', async function () {
    var first = mount(ProductImage, { props: { src: 'img/p20' } });

    expect(first.classes()).toContain('is-waiting');
    await first.get('img').trigger('load');
    expect(first.classes()).not.toContain('is-waiting');

    var again = mount(ProductImage, { props: { src: 'img/p20' } });
    var broken = mount(ProductImage, { props: { src: 'img/p19' } });

    expect(again.classes()).not.toContain('is-waiting');
    await broken.get('img').trigger('error');
    expect(broken.classes()).not.toContain('is-waiting');
    [first, again, broken].forEach(function (wrapper) {
      wrapper.unmount();
    });
  });

  it('returns a photograph to colour while a mouse is anywhere on its card', async function () {
    var wrapper = mountShop();
    var card = wrapper.get('.product-item');
    var photo = card.get('.photo');

    card.element.dispatchEvent(pointer('pointerenter', { pointerType: 'touch' }));
    await wrapper.vm.$nextTick();
    expect(photo.find('.photo-colour').exists()).toBe(false);

    card.element.dispatchEvent(pointer('pointerenter', { pointerType: 'mouse' }));
    await wrapper.vm.$nextTick();
    expect(photo.classes()).not.toContain('shows-colour');
    await photo.get('.photo-colour img').trigger('load');
    expect(photo.classes()).toContain('shows-colour');

    card.element.dispatchEvent(pointer('pointerleave', { pointerType: 'mouse' }));
    await wrapper.vm.$nextTick();
    expect(photo.classes()).not.toContain('shows-colour');
    wrapper.unmount();
  });

  it('brings one walker at a time into colour in the opening', async function () {
    var wrapper = mount(HomePage, { global: { stubs: { RouterLink: link } } });

    wrapper
      .get('.is-c .hero-hit')
      .element.dispatchEvent(pointer('pointerenter', { pointerType: 'mouse' }));
    await wrapper.vm.$nextTick();
    expect(wrapper.get('.is-c .photo-colour img').attributes('src')).toContain('hero-c-c.webp');
    expect(wrapper.find('.is-a .photo-colour').exists()).toBe(false);
    expect(wrapper.find('.is-b .photo-colour').exists()).toBe(false);
    wrapper.unmount();
  });

  it('opens a style from the runway on a click, but not at the end of a drag', async function () {
    vi.stubGlobal('matchMedia', function (query) {
      return { matches: query.indexOf('hover') > -1 };
    });

    var open = vi.fn();
    var wrapper = mount(StyleRunway, {
      props: { products: products.slice(0, 4), title: 'Featured' },
      global: { stubs: { RouterLink: { template: '<a @click="$attrs.open"><slot></slot></a>' } } }
    });
    var track = wrapper.get('.runway-track').element;
    var card = wrapper.get('.runway-card').element;

    card.addEventListener('click', open);
    track.dispatchEvent(pointer('pointerdown', { button: 0, clientX: 300, pointerType: 'mouse' }));
    window.dispatchEvent(pointer('pointermove', { clientX: 220 }));
    expect(track.scrollLeft).toBe(80);
    window.dispatchEvent(pointer('pointerup', { clientX: 220 }));
    card.dispatchEvent(pointer('click', {}));
    expect(open).not.toHaveBeenCalled();
    card.dispatchEvent(pointer('click', {}));
    expect(open).toHaveBeenCalledOnce();
    wrapper.unmount();
    vi.unstubAllGlobals();
  });

  it('confirms on the button only when the bag accepts the style', async function () {
    var wrapper = mount(ProductDetailPage, {
      props: { cart: [] },
      global: { mocks: { $route: { params: { id: '1' } } }, stubs: { RouterLink: link } }
    });
    var button = wrapper.get('.add-to-cart-detail');

    await button.trigger('click');
    expect(button.classes()).not.toContain('is-added');
    await wrapper.setProps({ cart: [Object.assign({}, products[0], { quantity: 1 })] });
    expect(button.classes()).toContain('is-added');
    wrapper.unmount();
  });

  it('closes a dialog before it leaves the page', function () {
    vi.useFakeTimers();
    var dialog = { close: vi.fn(), open: true };
    var done = vi.fn();

    closeDialog(dialog, done);
    expect(dialog.close).toHaveBeenCalledOnce();
    expect(done).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(done).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });
});
