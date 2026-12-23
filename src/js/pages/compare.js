import '../../css/commerce.css';
import { formatPrice, getProductStock } from '../utils/catalog-utils.js';
import { closeDialog } from '../dialog.js';
import ProductImage from '../components/product-image.js';
import QuickShop from '../components/quick-shop.js';

export default {
  name: 'ComparePage',
  components: {
    ProductImage,
    QuickShop
  },
  emits: ['add-to-cart', 'toggle-comparison'],
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    comparison: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    return {
      quickShopProduct: null
    };
  },
  methods: {
    closeDialog: closeDialog,
    addToBagLabel: function (product) {
      if (!product) {
        return 'Add style to bag';
      }

      return product.stock === 0
        ? product.name + ' is unavailable in this demo.'
        : 'Add to Bag: ' + product.name;
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    getStockLabel: function (product) {
      return getProductStock(product) > 0 ? getProductStock(product) + ' available' : 'Unavailable';
    },
    removeProduct: function (product) {
      this.$emit('toggle-comparison', product);
    }
  },
  template: `
    <div class="container">
      <h1 class="page-title">Compare Styles</h1>

      <section v-if="comparison.length" class="comparison-workspace" aria-labelledby="comparison-title">
        <p id="comparison-title">Compare up to three saved styles side by side.</p>
        <transition-group tag="div" name="shuffle" class="comparison-products">
          <article v-for="product in comparison" :key="product.id" class="comparison-product">
            <router-link :to="'/product/' + product.id" :aria-label="'View ' + product.name + ' details'">
              <product-image :src="product.image" alt="" sizes="(max-width: 768px) 50vw, 33vw"></product-image>
            </router-link>
            <h2><router-link :to="'/product/' + product.id">{{ product.name }}</router-link></h2>
            <div class="comparison-actions">
              <button class="button" type="button" :disabled="product.stock === 0" :aria-label="addToBagLabel(product)" @click="quickShopProduct = product">
                {{ product.stock === 0 ? 'Unavailable' : 'Add to Bag' }}
              </button>
              <button class="text-button remove-item" type="button" :aria-label="'Remove ' + product.name + ' from comparison'" @click="removeProduct(product)">
                Remove
              </button>
            </div>
          </article>
        </transition-group>
        <div class="comparison-table-wrap" tabindex="0" role="region" aria-label="Comparison table" data-scroller>
          <table class="comparison-table">
            <caption class="sr-only">Product comparison</caption>
            <thead>
              <tr>
                <th scope="col">Details</th>
                <th v-for="product in comparison" :key="'name-' + product.id" scope="col">
                  {{ product.name }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Price</th><td v-for="product in comparison" :key="'price-' + product.id">{{ formatPrice(product.price) }}</td></tr>
              <tr><th scope="row">Category</th><td v-for="product in comparison" :key="'category-' + product.id">{{ product.category }}</td></tr>
              <tr><th scope="row">Material</th><td v-for="product in comparison" :key="'material-' + product.id">{{ product.material }}</td></tr>
              <tr><th scope="row">Sizes</th><td v-for="product in comparison" :key="'sizes-' + product.id">{{ product.sizes.join(', ') }}</td></tr>
              <tr><th scope="row">Colours</th><td v-for="product in comparison" :key="'colors-' + product.id">{{ product.colors.join(', ') }}</td></tr>
              <tr><th scope="row">Demo stock</th><td v-for="product in comparison" :key="'stock-' + product.id">{{ getStockLabel(product) }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Size and colour are chosen here, never picked silently for the shopper. -->
      <transition :css="false" @leave="closeDialog">
      <quick-shop
        v-if="quickShopProduct"
        :cart="cart"
        :product="quickShopProduct"
        @add-to-cart="$emit('add-to-cart', $event)"
        @close="quickShopProduct = null"
      ></quick-shop>
      </transition>

      <section v-if="!comparison.length" class="empty-state" aria-live="polite">
        <p>Choose up to three styles in the catalogue to see them side by side.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </section>
    </div>
  `
};
