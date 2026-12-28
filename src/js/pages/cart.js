import '../../css/commerce.css';
import { products } from '../data/catalog.js';
import {
  calculateCartQuantity,
  calculateCartTotal,
  findProductById,
  formatPrice,
  getCartProductQuantity,
  getCartItemQuantity,
  getCartItemVariantKey,
  getProductStock
} from '../utils/catalog-utils.js';
import {
  calculateOrderBreakdown,
  getExpressThresholdStatus,
  PROMO_CODES,
  validatePromoCode
} from '../utils/commerce.js';
import DeliveryProgress from '../components/delivery-progress.js';
import ProductImage from '../components/product-image.js';
import RecentlyViewed from '../components/recently-viewed.js';

export default {
  name: 'CartPage',
  components: {
    DeliveryProgress,
    ProductImage,
    RecentlyViewed
  },
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    promoCode: {
      type: String,
      default: ''
    }
  },
  emits: [
    'apply-promo',
    'remove-from-cart',
    'save-cart-item-for-later',
    'update-cart-quantity',
    'update-cart-variant'
  ],
  data: function () {
    return {
      cartStatus: '',
      promoFeedback: '',
      promoHints: Object.keys(PROMO_CODES),
      promoInput: this.promoCode || ''
    };
  },
  watch: {
    promoCode: function (code) {
      this.promoInput = code || '';
    }
  },
  computed: {
    cartItemCount: function () {
      return calculateCartQuantity(this.cart);
    },
    totalPrice: function () {
      return calculateCartTotal(this.cart);
    },
    orderBreakdown: function () {
      return calculateOrderBreakdown({
        promoCode: this.promoCode,
        subtotal: this.totalPrice
      });
    },
    expressStatus: function () {
      return getExpressThresholdStatus(this.totalPrice, this.promoCode);
    },
    companionStyles: function () {
      var inBagIds = this.cart.map(function (item) {
        return item.id;
      });
      var ids = [];

      this.cart.forEach(function (item) {
        var source = findProductById(item.id);

        if (source && Array.isArray(source.styledWith)) {
          source.styledWith.forEach(function (id) {
            if (inBagIds.indexOf(id) === -1 && ids.indexOf(id) === -1) {
              ids.push(id);
            }
          });
        }
      });

      var list = ids
        .map(findProductById)
        .filter(function (product) {
          return product && product.stock > 0;
        })
        .slice(0, 4);

      if (list.length < 4) {
        products.forEach(function (product) {
          if (
            list.length < 4 &&
            product.stock > 0 &&
            inBagIds.indexOf(product.id) === -1 &&
            list.indexOf(product) === -1
          ) {
            list.push(product);
          }
        });
      }

      return list;
    }
  },
  methods: {
    applyPromo: function (candidateCode) {
      var codeToTest = typeof candidateCode === 'string' ? candidateCode : this.promoInput;
      var result = validatePromoCode(codeToTest, this.totalPrice);

      this.promoFeedback = result.message;

      if (!result.ok) {
        return false;
      }

      this.promoInput = result.promo.code;
      this.$emit('apply-promo', result.promo.code);
      return true;
    },
    clearPromo: function () {
      this.promoInput = '';
      this.promoFeedback = 'Promo code removed.';
      this.$emit('apply-promo', '');
    },
    cartItemKey: function (item, index) {
      return getCartItemVariantKey(item) || String(index);
    },
    changeSize: function (index, size) {
      var item = this.cart[index];

      if (item) {
        this.$emit('update-cart-variant', index, size, item.selectedColor);
        this.cartStatus = item.name + ' size updated to ' + size + '.';
      }
    },
    changeColor: function (index, color) {
      var item = this.cart[index];

      if (item) {
        this.$emit('update-cart-variant', index, item.selectedSize, color);
        this.cartStatus = item.name + ' colour updated to ' + color + '.';
      }
    },
    goToCheckout: function () {
      this.$router.push('/checkout');
    },
    productOptions: function (item, field) {
      var source = findProductById(item.id) || item;

      return Array.isArray(source[field]) ? source[field] : [];
    },
    removeFromCart: function (index) {
      var item = this.cart[index];

      if (item) {
        this.cartStatus = item.name + ' removed from your bag.';
      }

      this.$emit('remove-from-cart', index);
      this.focusAfterRemoval(index);
    },
    saveForLater: function (index) {
      var item = this.cart[index];

      if (item) {
        this.$emit('save-cart-item-for-later', index);
      }
    },
    removeButtonLabel: function (item) {
      return 'Remove ' + item.name + ' from bag';
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    focusAfterRemoval: function (removedIndex) {
      this.$nextTick(
        function () {
          var targetIndex = Math.min(removedIndex, this.cart.length - 1);
          var nextAction =
            targetIndex >= 0 && this.$refs
              ? this.$refs['remove-cart-item-' + targetIndex]
              : this.$refs && this.$refs.emptyCart;

          if (Array.isArray(nextAction)) {
            nextAction = nextAction[0];
          }

          if (nextAction && typeof nextAction.focus === 'function') {
            nextAction.focus();
          }
        }.bind(this)
      );
    },
    updateQuantity: function (index, quantity) {
      var item = this.cart[index];

      if (!item) {
        return;
      }

      var quantityLimit = this.quantityLimit(item, index);

      if (quantityLimit < 1) {
        return;
      }

      var nextQuantity = Math.min(getCartItemQuantity({ quantity: quantity }), quantityLimit);
      var nextCart = this.cart.map(function (cartItem, cartIndex) {
        return cartIndex === index
          ? Object.assign({}, cartItem, { quantity: nextQuantity })
          : cartItem;
      });

      this.$emit('update-cart-quantity', index, nextQuantity);
      this.cartStatus =
        item.name +
        ' quantity updated to ' +
        nextQuantity +
        '. Bag total ' +
        formatPrice(calculateCartTotal(nextCart)) +
        '.';
    },
    quantityLimit: function (item, index) {
      return getProductStock(item) - getCartProductQuantity(this.cart, item.id, index);
    },
    availabilityLabel: function (item, index) {
      var quantityLimit = this.quantityLimit(item, index);
      var itemLabel = quantityLimit === 1 ? 'item' : 'items';

      return (
        quantityLimit + ' demo ' + itemLabel + ' can be held across all selections of this style.'
      );
    }
  },
  template: `
      <div class="container">
        <h1 class="page-title">Shopping Bag</h1>
        <p class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ cartStatus }}</p>

        <div v-if="cart.length === 0" ref="emptyCart" class="empty-state" role="status" tabindex="-1">
          <p>Your bag is empty.</p>
          <router-link to="/products" class="button">Explore the Collection</router-link>
        </div>

        <template v-else>
        <div class="cart-content">
          <transition-group tag="div" name="shuffle" class="cart-items" role="list" aria-label="Bag items">
            <div class="cart-item" role="listitem" v-for="(item, index) in cart" :key="cartItemKey(item, index)">
              <div class="cart-item-image-container">
                <router-link :to="'/product/' + item.id" :aria-label="'View ' + item.name + ' details'">
                  <product-image :src="item.image" alt="" sizes="(max-width: 768px) 30vw, 180px"></product-image>
                </router-link>
              </div>

              <div class="cart-item-info">
                <h2><router-link :to="'/product/' + item.id">{{ item.name }}</router-link></h2>
                <div class="cart-variant-editors">
                  <label v-if="productOptions(item, 'sizes').length > 1" class="variant-inline-select">
                    <span>Size</span>
                    <select
                      :aria-label="'Size for ' + item.name"
                      :value="item.selectedSize"
                      @change="changeSize(index, $event.target.value)"
                    >
                      <option v-for="size in productOptions(item, 'sizes')" :key="size" :value="size">{{ size }}</option>
                    </select>
                  </label>
                  <p v-else-if="item.selectedSize">Size: {{ item.selectedSize }}</p>

                  <label v-if="productOptions(item, 'colors').length > 1" class="variant-inline-select">
                    <span>Colour</span>
                    <select
                      :aria-label="'Colour for ' + item.name"
                      :value="item.selectedColor"
                      @change="changeColor(index, $event.target.value)"
                    >
                      <option v-for="color in productOptions(item, 'colors')" :key="color" :value="color">{{ color }}</option>
                    </select>
                  </label>
                  <p v-else-if="item.selectedColor">Colour: {{ item.selectedColor }}</p>
                </div>
                <p class="cart-item-price">{{ formatPrice(item.price) }} each</p>
                <p :id="'cart-availability-' + index" class="cart-item-availability">{{ availabilityLabel(item, index) }}</p>
              </div>

              <div class="quantity-control">
                <button
                  type="button"
                  :aria-label="'Decrease quantity of ' + item.name"
                  :disabled="item.quantity <= 1"
                  @click="updateQuantity(index, item.quantity - 1)"
                >
                  −
                </button>
                <label class="sr-only" :for="'cart-quantity-' + index">Quantity for {{ item.name }}</label>
                <input
                  :id="'cart-quantity-' + index"
                  type="number"
                  min="1"
                  :max="quantityLimit(item, index)"
                  :value="item.quantity"
                  inputmode="numeric"
                  :aria-describedby="'cart-availability-' + index"
                  @change="updateQuantity(index, $event.target.value)"
                >
                <button
                  type="button"
                  :aria-label="'Increase quantity of ' + item.name"
                  :disabled="item.quantity >= quantityLimit(item, index)"
                  @click="updateQuantity(index, item.quantity + 1)"
                >
                  +
                </button>
              </div>

              <p class="cart-item-total"><span :key="item.quantity" class="refreshes">{{ formatPrice(item.price * item.quantity) }}</span></p>

              <div class="cart-item-actions">
                <button
                  class="text-button remove-item"
                  type="button"
                  :ref="'remove-cart-item-' + index"
                  :aria-label="removeButtonLabel(item)"
                  @click="removeFromCart(index)"
                >
                  Remove
                </button>
                <button
                  class="text-button save-for-later"
                  type="button"
                  :aria-label="'Save for later: ' + item.name"
                  @click="saveForLater(index)"
                >
                  Save for later
                </button>
              </div>
            </div>
          </transition-group>

          <section class="cart-summary" aria-labelledby="cart-summary-title">
            <h2 id="cart-summary-title">Order summary</h2>

            <div class="summary-threshold" role="status" aria-live="polite">
              <p v-if="expressStatus.unlocked">Complimentary demo express courier unlocked.</p>
              <p v-else>Add <strong>{{ formatPrice(expressStatus.remaining) }}</strong> more for complimentary demo express courier.</p>
              <div class="express-bar" aria-hidden="true">
                <span class="express-bar-fill" :style="{ transform: 'scaleX(' + expressStatus.progress / 100 + ')' }"></span>
              </div>
            </div>

            <form class="promo-form" @submit.prevent="applyPromo()">
              <label for="cart-promo-code">Demo promo code</label>
              <div class="promo-input-row">
                <input id="cart-promo-code" v-model="promoInput" type="text" placeholder="THECUT15" autocomplete="off" />
                <button class="button button-outline promo-apply-btn" type="submit">Apply</button>
              </div>
              <div class="promo-hints">
                <span>Try:</span>
                <button
                  v-for="code in promoHints"
                  :key="code"
                  type="button"
                  class="promo-hint-chip"
                  @click="applyPromo(code)"
                >{{ code }}</button>
                <button v-if="promoCode" type="button" class="text-button" @click="clearPromo">Remove</button>
              </div>
              <p v-if="promoFeedback" class="promo-feedback" role="status" aria-live="polite">{{ promoFeedback }}</p>
            </form>

            <dl class="summary-lines">
              <div><dt>Items</dt><dd>{{ cartItemCount }}</dd></div>
              <div><dt>Subtotal</dt><dd>{{ formatPrice(orderBreakdown.subtotal) }}</dd></div>
              <div v-if="orderBreakdown.discount > 0">
                <dt>Promo ({{ orderBreakdown.promoCode }})</dt>
                <dd>−{{ formatPrice(orderBreakdown.discount) }}</dd>
              </div>
              <div class="summary-total"><dt>Estimated total</dt><dd><span :key="orderBreakdown.total" class="refreshes">{{ formatPrice(orderBreakdown.total) }}</span></dd></div>
            </dl>
            <delivery-progress :current-step="1"></delivery-progress>
            <button class="button checkout-btn" type="button" @click="goToCheckout">Proceed to Checkout</button>
          </section>
        </div>

        <recently-viewed
          :products="companionStyles"
          section-id="cart-pairings-title"
          title="Pair with your bag"
        ></recently-viewed>
        </template>
      </div>
    `
};
