import '../../css/bag-drawer.css';
import { products } from '../data/catalog.js';
import {
  calculateCartQuantity,
  calculateCartTotal,
  createCartItem,
  findProductById,
  formatPrice,
  getCartItemQuantity,
  getCartItemVariantKey,
  getCartProductQuantity,
  getDefaultSize,
  getProductStock
} from '../utils/catalog-utils.js';
import { calculateOrderBreakdown, getExpressThresholdStatus } from '../utils/commerce.js';
import ProductImage from './product-image.js';

export default {
  name: 'BagDrawer',
  components: {
    ProductImage
  },
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    isOpen: {
      type: Boolean,
      default: false
    },
    promoCode: {
      type: String,
      default: ''
    }
  },
  emits: [
    'add-to-cart',
    'close',
    'go-to-cart',
    'go-to-checkout',
    'remove-from-cart',
    'save-cart-item-for-later',
    'update-cart-quantity',
    'update-cart-variant'
  ],
  watch: {
    isOpen: function (open) {
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.classList.toggle('drawer-is-open', open);
      }

      if (open) {
        this.$nextTick(
          function () {
            var closeButton = this.$refs && this.$refs.closeButton;

            if (closeButton && typeof closeButton.focus === 'function') {
              closeButton.focus();
            }
          }.bind(this)
        );
      }
    }
  },
  beforeUnmount: function () {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.classList.remove('drawer-is-open');
    }
  },
  computed: {
    itemCount: function () {
      return calculateCartQuantity(this.cart);
    },
    subtotal: function () {
      return calculateCartTotal(this.cart);
    },
    breakdown: function () {
      return calculateOrderBreakdown({
        promoCode: this.promoCode,
        subtotal: this.subtotal
      });
    },
    expressStatus: function () {
      return getExpressThresholdStatus(this.subtotal, this.promoCode);
    },
    pairWithProducts: function () {
      var inBagIds = this.cart.map(function (item) {
        return item.id;
      });
      var candidates = [];

      this.cart.forEach(function (item) {
        var source = findProductById(item.id);

        if (source && Array.isArray(source.styledWith)) {
          source.styledWith.forEach(function (id) {
            if (inBagIds.indexOf(id) === -1 && candidates.indexOf(id) === -1) {
              candidates.push(id);
            }
          });
        }
      });

      var curated = candidates
        .map(findProductById)
        .filter(function (product) {
          return product && product.stock > 0;
        })
        .slice(0, 2);

      if (curated.length >= 2) {
        return curated;
      }

      products.forEach(function (product) {
        if (
          curated.length < 2 &&
          product.stock > 0 &&
          inBagIds.indexOf(product.id) === -1 &&
          curated.indexOf(product) === -1
        ) {
          curated.push(product);
        }
      });

      return curated;
    }
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    itemKey: function (item, index) {
      return getCartItemVariantKey(item) || String(index);
    },
    productOptions: function (item, field) {
      var source = findProductById(item.id) || item;

      return Array.isArray(source[field]) ? source[field] : [];
    },
    quantityLimit: function (item, index) {
      return getProductStock(item) - getCartProductQuantity(this.cart, item.id, index);
    },
    changeQuantity: function (index, nextQty) {
      var item = this.cart[index];

      if (!item) {
        return;
      }

      var limit = this.quantityLimit(item, index);
      var safeQty = Math.min(getCartItemQuantity({ quantity: nextQty }), Math.max(1, limit));

      this.$emit('update-cart-quantity', index, safeQty);
    },
    changeSize: function (index, size) {
      var item = this.cart[index];

      if (item) {
        this.$emit('update-cart-variant', index, size, item.selectedColor);
      }
    },
    changeColor: function (index, color) {
      var item = this.cart[index];

      if (item) {
        this.$emit('update-cart-variant', index, item.selectedSize, color);
      }
    },
    quickAddCompanion: function (product) {
      this.$emit(
        'add-to-cart',
        createCartItem(product, getDefaultSize(product), product.colors[0] || '', 1)
      );
    }
  },
  template: `
    <transition name="drawer">
      <div
        v-if="isOpen"
        class="bag-drawer-layer"
        @keydown.escape.prevent="$emit('close')"
      >
        <div class="bag-drawer-shade" @click="$emit('close')"></div>
        <aside
          class="bag-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bag-drawer-title"
        >
          <div class="bag-drawer-header">
            <h2 id="bag-drawer-title">Shopping Bag <span class="drawer-count">({{ itemCount }})</span></h2>
            <button
              ref="closeButton"
              class="dialog-close"
              type="button"
              aria-label="Close shopping bag"
              @click="$emit('close')"
            >
              <span class="cross" aria-hidden="true"></span>
            </button>
          </div>

          <div v-if="cart.length" class="express-meter" role="status" aria-live="polite">
            <p v-if="expressStatus.unlocked">Complimentary demo express courier unlocked.</p>
            <p v-else>Add <strong>{{ formatPrice(expressStatus.remaining) }}</strong> more for complimentary demo express courier.</p>
            <div class="express-bar" aria-hidden="true">
              <span class="express-bar-fill" :style="{ transform: 'scaleX(' + expressStatus.progress / 100 + ')' }"></span>
            </div>
          </div>

          <div class="bag-drawer-body">
            <div v-if="!cart.length" class="drawer-empty">
              <p>Your bag is currently empty.</p>
              <router-link to="/products" class="button" @click="$emit('close')">Explore the Collection</router-link>
            </div>

            <template v-else>
              <ul class="drawer-items">
                <li v-for="(item, index) in cart" :key="itemKey(item, index)" class="drawer-item">
                  <router-link :to="'/product/' + item.id" class="drawer-thumb" @click="$emit('close')">
                    <product-image :src="item.image" alt="" sizes="88px"></product-image>
                  </router-link>
                  <div class="drawer-item-body">
                    <div class="drawer-item-top">
                      <h3>
                        <router-link :to="'/product/' + item.id" @click="$emit('close')">{{ item.name }}</router-link>
                      </h3>
                      <span class="drawer-item-price">{{ formatPrice(item.price * item.quantity) }}</span>
                    </div>

                    <div class="drawer-variants">
                      <label v-if="productOptions(item, 'sizes').length > 1" class="drawer-select">
                        <span class="sr-only">Size for {{ item.name }}</span>
                        <select :value="item.selectedSize" @change="changeSize(index, $event.target.value)">
                          <option v-for="size in productOptions(item, 'sizes')" :key="size" :value="size">{{ size }}</option>
                        </select>
                      </label>
                      <span v-else class="drawer-static-variant">{{ item.selectedSize }}</span>

                      <label v-if="productOptions(item, 'colors').length > 1" class="drawer-select">
                        <span class="sr-only">Colour for {{ item.name }}</span>
                        <select :value="item.selectedColor" @change="changeColor(index, $event.target.value)">
                          <option v-for="color in productOptions(item, 'colors')" :key="color" :value="color">{{ color }}</option>
                        </select>
                      </label>
                      <span v-else class="drawer-static-variant">{{ item.selectedColor }}</span>
                    </div>

                    <div class="drawer-item-controls">
                      <div class="drawer-qty">
                        <button
                          type="button"
                          :aria-label="'Decrease quantity of ' + item.name"
                          :disabled="item.quantity <= 1"
                          @click="changeQuantity(index, item.quantity - 1)"
                        >−</button>
                        <span>{{ item.quantity }}</span>
                        <button
                          type="button"
                          :aria-label="'Increase quantity of ' + item.name"
                          :disabled="item.quantity >= quantityLimit(item, index)"
                          @click="changeQuantity(index, item.quantity + 1)"
                        >+</button>
                      </div>
                      <button
                        type="button"
                        class="text-button"
                        @click="$emit('save-cart-item-for-later', index)"
                      >Save</button>
                      <button
                        type="button"
                        class="text-button"
                        :aria-label="'Remove ' + item.name + ' from bag'"
                        @click="$emit('remove-from-cart', index)"
                      >Remove</button>
                    </div>
                  </div>
                </li>
              </ul>

              <section v-if="pairWithProducts.length" class="drawer-pairings" aria-labelledby="drawer-pairings-title">
                <h3 id="drawer-pairings-title">Pair with</h3>
                <ul>
                  <li v-for="companion in pairWithProducts" :key="companion.id" class="drawer-pair-item">
                    <router-link :to="'/product/' + companion.id" class="drawer-pair-thumb" @click="$emit('close')">
                      <product-image :src="companion.image" alt="" sizes="56px"></product-image>
                    </router-link>
                    <div class="drawer-pair-info">
                      <router-link :to="'/product/' + companion.id" @click="$emit('close')">{{ companion.name }}</router-link>
                      <span class="card-price">{{ formatPrice(companion.price) }}</span>
                    </div>
                    <button
                      type="button"
                      class="button button-outline drawer-pair-add"
                      :aria-label="'Add ' + companion.name + ' to bag'"
                      @click="quickAddCompanion(companion)"
                    >Add</button>
                  </li>
                </ul>
              </section>
            </template>
          </div>

          <div v-if="cart.length" class="bag-drawer-footer">
            <dl class="drawer-totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{{ formatPrice(breakdown.subtotal) }}</dd>
              </div>
              <div v-if="breakdown.discount > 0">
                <dt>Promo ({{ breakdown.promoCode }})</dt>
                <dd>−{{ formatPrice(breakdown.discount) }}</dd>
              </div>
            </dl>
            <p class="drawer-note">Demo bag · promo codes &amp; shipping options available in Bag &amp; Checkout.</p>
            <div class="drawer-actions">
              <button type="button" class="button" @click="$emit('go-to-checkout')">Proceed to Checkout</button>
              <button type="button" class="button button-outline" @click="$emit('go-to-cart')">View Full Bag</button>
            </div>
          </div>
        </aside>
      </div>
    </transition>
  `
};
