import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { products } from '../data/catalog.js';
import BagDrawer from './bag-drawer.js';

describe('BagDrawer component', function () {
  it('renders cart lines with inline variant controls, express threshold and pair-with suggestions', async function () {
    var cartItem = Object.assign({}, products[0], {
      quantity: 1,
      selectedColor: 'Black',
      selectedSize: 'M'
    });
    var wrapper = mount(BagDrawer, {
      global: {
        stubs: { RouterLink: { props: ['to'], template: '<a><slot></slot></a>' } }
      },
      props: {
        cart: [cartItem],
        isOpen: true,
        promoCode: ''
      }
    });

    expect(wrapper.text()).toContain('Shopping Bag (1)');
    expect(wrapper.text()).toContain('Add $225.00 more for complimentary demo express courier.');
    expect(wrapper.text()).toContain('Pair with');

    var selects = wrapper.findAll('.drawer-select select');
    await selects[0].setValue('L');
    expect(wrapper.emitted('update-cart-variant')[0]).toEqual([0, 'L', 'Black']);

    await wrapper.get('.drawer-pair-add').trigger('click');
    expect(wrapper.emitted('add-to-cart')).toHaveLength(1);

    await wrapper.get('.bag-drawer-footer .button').trigger('click');
    expect(wrapper.emitted('go-to-checkout')).toHaveLength(1);
    wrapper.unmount();
  });
});
