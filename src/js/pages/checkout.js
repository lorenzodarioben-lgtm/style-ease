import '../../css/commerce.css';
import { calculateCartTotal, formatPrice } from '../utils/catalog-utils.js';
import DeliveryProgress from '../components/delivery-progress.js';

export default {
  name: 'CheckoutPage',
  components: {
    DeliveryProgress
  },
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    orders: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  emits: ['complete-order'],
  data: function () {
    return {
      address: '',
      city: '',
      email: '',
      fieldErrors: {},
      name: '',
      orderPlaced: false,
      paymentMethod: 'credit',
      postcode: '',
      step: 1,
      validationError: ''
    };
  },
  computed: {
    deliveryAddress: function () {
      return [this.address, this.city, this.postcode]
        .map(function (value) {
          return typeof value === 'string' ? value.trim() : '';
        })
        .filter(Boolean)
        .join(', ');
    },
    latestOrder: function () {
      return this.orders[0] || null;
    },
    totalPrice: function () {
      return calculateCartTotal(this.cart);
    }
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    orderItemDescription: function (item) {
      var selection = [
        item && item.selectedSize ? 'Size ' + item.selectedSize : '',
        item && item.selectedColor ? 'Colour ' + item.selectedColor : ''
      ]
        .filter(Boolean)
        .join(', ');

      return (
        item.quantity +
        ' × ' +
        item.name +
        (selection ? ' (' + selection + ')' : '') +
        ' — ' +
        formatPrice(item.price * item.quantity)
      );
    },
    clearFieldError: function (field) {
      if (!this.fieldErrors[field]) {
        return;
      }

      var errors = Object.assign({}, this.fieldErrors);

      delete errors[field];
      this.fieldErrors = errors;

      if (Object.keys(errors).length === 0) {
        this.validationError = '';
      }
    },
    focusFirstError: function () {
      var firstField = Object.keys(this.fieldErrors)[0];

      if (!firstField || !this.$refs) {
        return;
      }

      this.$nextTick(
        function () {
          var field = this.$refs[firstField];

          if (field && typeof field.focus === 'function') {
            field.focus();
          }
        }.bind(this)
      );
    },
    focusPanel: function (refName) {
      if (!this.$refs) {
        return;
      }

      this.$nextTick(
        function () {
          var panel = this.$refs[refName];

          if (panel && typeof panel.focus === 'function') {
            panel.focus();
          }
        }.bind(this)
      );
    },
    getShippingErrors: function () {
      var errors = {};

      if (!this.name.trim()) {
        errors.name = 'Enter your full name.';
      }
      if (!/^\S+@\S+\.\S+$/.test(this.email.trim())) {
        errors.email = 'Enter a valid email address.';
      }
      if (!this.address.trim()) {
        errors.address = 'Enter your shipping address.';
      }
      if (!this.city.trim()) {
        errors.city = 'Enter your city or suburb.';
      }
      if (!this.postcode.trim()) {
        errors.postcode = 'Enter your postcode.';
      }

      return errors;
    },
    goToPayment: function () {
      this.fieldErrors = this.getShippingErrors();

      if (Object.keys(this.fieldErrors).length) {
        this.validationError = 'Please fix the highlighted shipping details.';
        this.focusFirstError();
        return false;
      }

      this.validationError = '';
      this.step = 2;
      this.focusPanel('reviewHeading');
      return true;
    },
    returnToShipping: function () {
      this.step = 1;
      this.validationError = '';
      this.focusPanel('name');
    },
    placeOrder: function () {
      if (!this.cart.length) {
        this.validationError = 'Your bag is empty. Add a product before checking out.';
        this.focusPanel('checkoutError');
        return false;
      }

      this.validationError = '';
      this.orderPlaced = true;
      this.focusPanel('confirmationHeading');
      this.$emit('complete-order', {
        customer: {
          address: this.address.trim(),
          city: this.city.trim(),
          email: this.email.trim(),
          name: this.name.trim(),
          postcode: this.postcode.trim()
        },
        items: this.cart,
        paymentMethod: this.paymentMethod
      });
      return true;
    }
  },
  template: `
    <div class="container">
      <h1 class="page-title">Checkout</h1>

      <div v-if="orderPlaced" class="order-confirmation" role="status" aria-live="polite">
        <svg class="tick confirmation-tick" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10.5l4.2 4.2 8.8-9.4" /></svg>
        <h2 ref="confirmationHeading" tabindex="-1">Order request received, {{ name }}.</h2>
        <p>This portfolio demonstration does not process payments or create real orders.</p>
        <p>Delivery details: {{ address }}, {{ city }}, {{ postcode }}</p>
        <p v-if="latestOrder"><strong>Demo receipt: {{ latestOrder.id }}</strong></p>
        <router-link
          v-if="latestOrder"
          :to="{ path: '/orders', query: { receipt: latestOrder.id } }"
          class="button"
        >View Demo Receipt</router-link>
        <router-link to="/" class="button button-outline">Return to Home</router-link>
      </div>

      <section v-else-if="cart.length === 0" class="empty-state">
        <p>Your bag is empty. Add a style before you check out.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </section>

      <form v-else class="checkout-form" novalidate @submit.prevent="step === 1 ? goToPayment() : placeOrder()">
        <div class="checkout-steps">
        <delivery-progress :current-step="step + 1"></delivery-progress>

        <p v-if="validationError" id="checkout-error" ref="checkoutError" class="form-error" role="alert" tabindex="-1">{{ validationError }}</p>

        <fieldset v-if="step === 1" class="checkout-fieldset">
          <legend>Shipping details</legend>
          <p class="checkout-note">Made-up details are fine here.</p>

          <div class="form-section">
            <label for="checkout-name">Full name</label>
            <input id="checkout-name" ref="name" v-model="name" type="text" autocomplete="name" :aria-invalid="String(Boolean(fieldErrors.name))" :aria-describedby="fieldErrors.name ? 'checkout-name-error' : null" @input="clearFieldError('name')">
            <p v-if="fieldErrors.name" id="checkout-name-error" class="field-error">{{ fieldErrors.name }}</p>
          </div>

          <div class="form-section">
            <label for="checkout-email">Email</label>
            <input id="checkout-email" ref="email" v-model="email" type="email" autocomplete="email" :aria-invalid="String(Boolean(fieldErrors.email))" :aria-describedby="fieldErrors.email ? 'checkout-email-error' : null" @input="clearFieldError('email')">
            <p v-if="fieldErrors.email" id="checkout-email-error" class="field-error">{{ fieldErrors.email }}</p>
          </div>

          <div class="form-section">
            <label for="checkout-address">Street address</label>
            <textarea id="checkout-address" ref="address" v-model="address" autocomplete="street-address" :aria-invalid="String(Boolean(fieldErrors.address))" :aria-describedby="fieldErrors.address ? 'checkout-address-error' : null" @input="clearFieldError('address')"></textarea>
            <p v-if="fieldErrors.address" id="checkout-address-error" class="field-error">{{ fieldErrors.address }}</p>
          </div>

          <div class="checkout-location-grid">
            <div class="form-section">
              <label for="checkout-city">City or suburb</label>
              <input id="checkout-city" ref="city" v-model="city" type="text" autocomplete="address-level2" :aria-invalid="String(Boolean(fieldErrors.city))" :aria-describedby="fieldErrors.city ? 'checkout-city-error' : null" @input="clearFieldError('city')">
              <p v-if="fieldErrors.city" id="checkout-city-error" class="field-error">{{ fieldErrors.city }}</p>
            </div>
            <div class="form-section">
              <label for="checkout-postcode">Postcode</label>
              <input id="checkout-postcode" ref="postcode" v-model="postcode" type="text" autocomplete="postal-code" :aria-invalid="String(Boolean(fieldErrors.postcode))" :aria-describedby="fieldErrors.postcode ? 'checkout-postcode-error' : null" @input="clearFieldError('postcode')">
              <p v-if="fieldErrors.postcode" id="checkout-postcode-error" class="field-error">{{ fieldErrors.postcode }}</p>
            </div>
          </div>

          <button class="button checkout-btn" type="submit">Continue to Review</button>
        </fieldset>

        <section v-else aria-labelledby="review-order-title">
          <h2 id="review-order-title" ref="reviewHeading" tabindex="-1">Review your request</h2>
          <div class="form-section">
            <label for="checkout-payment">Preferred payment method</label>
            <select id="checkout-payment" v-model="paymentMethod" autocomplete="cc-type">
              <option value="credit">Credit Card</option>
              <option value="paypal">PayPal</option>
              <option value="applepay">Apple Pay</option>
            </select>
          </div>
          <section class="delivery-review" aria-labelledby="delivery-review-title">
            <h3 id="delivery-review-title">Delivery details</h3>
            <dl>
              <div>
                <dt>Recipient</dt>
                <dd>{{ name }}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{{ email }}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{{ deliveryAddress }}</dd>
              </div>
            </dl>
          </section>
          <div class="checkout-navigation">
            <button class="button button-outline" type="button" @click="returnToShipping">Edit shipping details</button>
            <button class="button checkout-btn" type="submit">Confirm Demo Order</button>
          </div>
        </section>
        </div>

        <aside class="order-summary" aria-labelledby="order-summary-title">
          <h2 id="order-summary-title">Order summary</h2>
          <ul>
            <li v-for="item in cart" :key="item.id + item.selectedSize + item.selectedColor">
              {{ orderItemDescription(item) }}
            </li>
          </ul>
          <p><strong>Total: {{ formatPrice(totalPrice) }}</strong></p>
        </aside>
      </form>
    </div>
  `
};
