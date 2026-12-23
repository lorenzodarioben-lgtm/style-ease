import '../../css/commerce.css';
import {
  calculateCartQuantity,
  calculateCartTotal,
  formatPrice,
  getCartProductQuantity,
  getCartItemQuantity,
  getCartItemVariantKey,
  getProductStock
} from '../utils/catalog-utils.js';
import DeliveryProgress from '../components/delivery-progress.js';
import ProductImage from '../components/product-image.js';

export default {
  name: 'CartPage',
  components: {
    DeliveryProgress,
    ProductImage
  },
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  emits: ['remove-from-cart', 'save-cart-item-for-later', 'update-cart-quantity'],
  data: function () {
    return {
      cartStatus: ''
    };
  },
  computed: {
    cartItemCount: function () {
      return calculateCartQuantity(this.cart);
    },
    totalPrice: function () {
      return calculateCartTotal(this.cart);
    }
  },
  methods: {
    cartItemKey: function (item, index) {
      return getCartItemVariantKey(item) || String(index);
    },
    goToCheckout: function () {
      this.$router.push('/checkout');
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

        <div v-else class="cart-content">
          <transition-group tag="div" name="shuffle" class="cart-items" role="list" aria-label="Bag items">
            <div class="cart-item" role="listitem" v-for="(item, index) in cart" :key="cartItemKey(item, index)">
              <div class="cart-item-image-container">
                <router-link :to="'/product/' + item.id" :aria-label="'View ' + item.name + ' details'">
                  <product-image :src="item.image" alt="" sizes="(max-width: 768px) 30vw, 180px"></product-image>
                </router-link>
              </div>

              <div class="cart-item-info">
                <h2><router-link :to="'/product/' + item.id">{{ item.name }}</router-link></h2>
                <p v-if="item.selectedColor">Colour: {{ item.selectedColor }}</p>
                <p v-if="item.selectedSize">Size: {{ item.selectedSize }}</p>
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
            <dl class="summary-lines">
              <div><dt>Items</dt><dd>{{ cartItemCount }}</dd></div>
              <div class="summary-total"><dt>Total</dt><dd><span :key="totalPrice" class="refreshes">{{ formatPrice(totalPrice) }}</span></dd></div>
            </dl>
            <delivery-progress :current-step="1"></delivery-progress>
            <button class="button checkout-btn" type="button" @click="goToCheckout">Proceed to Checkout</button>
          </section>
        </div>
      </div>
    `
};
