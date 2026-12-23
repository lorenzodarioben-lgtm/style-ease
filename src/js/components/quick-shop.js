import '../../css/product.css';
import {
  createCartItem,
  formatPrice,
  getCartProductQuantity,
  getDefaultSize,
  getProductStock
} from '../utils/catalog-utils.js';
import ProductImage from './product-image.js';

export default {
  name: 'QuickShop',
  components: {
    ProductImage
  },
  emits: ['add-to-cart', 'close'],
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    product: {
      type: Object,
      default: null
    }
  },
  data: function () {
    return {
      selectedColor: '',
      selectedQuantity: 1,
      selectedSize: ''
    };
  },
  computed: {
    availableStock: function () {
      return this.product
        ? Math.max(
            0,
            getProductStock(this.product) - getCartProductQuantity(this.cart, this.product.id)
          )
        : 0;
    },
    quantityOptions: function () {
      return Array.from({ length: this.availableStock }, function (_, index) {
        return index + 1;
      });
    },
    selectedVariantStatus: function () {
      if (!this.product) {
        return '';
      }

      return 'Selected size ' + this.selectedSize + ', colour ' + this.selectedColor + '.';
    }
  },
  created: function () {
    this.resetSelection();
  },
  mounted: function () {
    this.openDialog();
  },
  methods: {
    close: function () {
      this.$emit('close');
    },
    closeFromBackdrop: function (event) {
      if (event.target === this.$refs.dialog) {
        this.close();
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    handleAddToCart: function () {
      if (!this.product || this.availableStock === 0) {
        return;
      }

      this.$emit(
        'add-to-cart',
        createCartItem(this.product, this.selectedSize, this.selectedColor, this.selectedQuantity)
      );
      this.close();
    },
    openDialog: function () {
      var dialog = this.$refs.dialog;

      if (!dialog || dialog.open) {
        return;
      }

      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    },
    resetSelection: function () {
      this.selectedColor = (this.product && this.product.colors[0]) || '';
      this.selectedSize = this.product ? getDefaultSize(this.product) : '';
      this.selectedQuantity = 1;
    },
    setSelectedSize: function (size) {
      this.selectedSize = size;
    }
  },
  template: `
    <dialog
      ref="dialog"
      class="quick-shop-dialog"
      aria-labelledby="quick-shop-title"
      @cancel.prevent="close"
      @click="closeFromBackdrop"
    >
      <product-image v-if="product" class="quick-shop-photo" :src="product.image" alt="" loading="eager" sizes="(max-width: 768px) 1px, 360px"></product-image>
      <div v-if="product" class="quick-shop-content">
        <div class="quick-shop-heading">
          <h2 id="quick-shop-title">{{ product.name }}</h2>
          <button class="dialog-close" type="button" aria-label="Close quick shop" @click="close"><span class="cross" aria-hidden="true"></span></button>
        </div>
        <p class="quick-shop-price">{{ formatPrice(product.price) }}</p>
        <p class="quick-shop-stock" :class="{ 'out-of-stock': availableStock === 0 }">
          {{ availableStock > 0 ? availableStock + ' available in this demo' : 'Out of stock in this demo' }}
        </p>

        <fieldset class="quick-shop-options" :aria-describedby="'quick-shop-selection-' + product.id">
          <legend>Size</legend>
          <div class="size-buttons">
            <button
              v-for="size in product.sizes"
              :key="size"
              type="button"
              :class="{ selected: selectedSize === size }"
              :aria-pressed="String(selectedSize === size)"
              @click="setSelectedSize(size)"
            >
              {{ size }}
            </button>
          </div>
        </fieldset>

        <label :for="'quick-shop-color-' + product.id">Colour</label>
        <select
          :id="'quick-shop-color-' + product.id"
          v-model="selectedColor"
          class="option-select"
          :aria-describedby="'quick-shop-selection-' + product.id"
        >
          <option v-for="color in product.colors" :key="color" :value="color">{{ color }}</option>
        </select>

        <label :for="'quick-shop-quantity-' + product.id">Quantity</label>
        <select
          :id="'quick-shop-quantity-' + product.id"
          v-model.number="selectedQuantity"
          class="option-select"
          :disabled="availableStock === 0"
        >
          <option v-for="quantity in quantityOptions" :key="quantity" :value="quantity">{{ quantity }}</option>
        </select>

        <p :id="'quick-shop-selection-' + product.id" class="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {{ selectedVariantStatus }}
        </p>

        <button
          class="button add-to-cart-detail"
          type="button"
          :disabled="availableStock === 0"
          :aria-describedby="'quick-shop-selection-' + product.id"
          @click="handleAddToCart"
        >
          {{ availableStock === 0 ? 'Unavailable' : 'Add to Bag' }}
        </button>
      </div>
    </dialog>
  `
};
