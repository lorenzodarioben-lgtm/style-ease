import '../../css/catalogue.css';
import '../../css/commerce.css';
import { formatPrice, getCartItemVariantKey } from '../utils/catalog-utils.js';
import ProductImage from '../components/product-image.js';

export default {
  name: 'WishlistPage',
  components: {
    ProductImage
  },
  emits: ['move-all-wishlist-to-cart', 'move-wishlist-item-to-cart', 'remove-from-wishlist'],
  props: {
    wishlist: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  computed: {
    availableCount: function () {
      return this.wishlist.filter(function (product) {
        return product && product.stock > 0;
      }).length;
    },
    savedTotal: function () {
      return this.wishlist.reduce(function (sum, product) {
        return sum + (Number(product && product.price) || 0);
      }, 0);
    }
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    moveAllToBag: function () {
      this.$emit('move-all-wishlist-to-cart');
    },
    moveToBag: function (product) {
      this.$emit('move-wishlist-item-to-cart', product);
    },
    removeFromWishlist: function (product) {
      this.$emit('remove-from-wishlist', product);
    },
    wishlistItemKey: function (product) {
      return getCartItemVariantKey(product) || String(product && product.id);
    },
    variantLabel: function (product) {
      return [product && product.selectedSize, product && product.selectedColor]
        .filter(Boolean)
        .join(' · ');
    }
  },
  template: `
    <div class="container">
      <h1 class="page-title">Wishlist</h1>

      <section v-if="wishlist.length" aria-labelledby="wishlist-title">
        <div class="wishlist-toolbar">
          <p id="wishlist-title" class="wishlist-intro">
            {{ wishlist.length }} saved style{{ wishlist.length === 1 ? '' : 's' }} · {{ formatPrice(savedTotal) }}
          </p>
          <button
            v-if="availableCount > 1"
            type="button"
            class="button button-outline"
            @click="moveAllToBag"
          >
            Move all available to bag ({{ availableCount }})
          </button>
        </div>

        <transition-group tag="div" name="shuffle" class="product-grid">
          <article v-for="product in wishlist" :key="wishlistItemKey(product)" class="product-item wishlist-card" data-card>
            <router-link :to="'/product/' + product.id" :aria-label="'View ' + product.name">
              <product-image :src="product.image" alt="" :data-photo="product.id" sizes="(max-width: 768px) 50vw, 25vw"></product-image>
            </router-link>
            <div class="wishlist-card-content">
              <h2 class="product-name"><router-link :to="'/product/' + product.id">{{ product.name }}</router-link></h2>
              <p class="card-price">{{ formatPrice(product.price) }}</p>
              <p v-if="variantLabel(product)" class="wishlist-variant">Saved selection: {{ variantLabel(product) }}</p>
              <div class="wishlist-actions">
                <button type="button" class="button" :disabled="product.stock === 0" :aria-label="(product.stock === 0 ? 'Unavailable: ' : 'Move to bag: ') + product.name + (variantLabel(product) ? ', ' + variantLabel(product) : '')" @click="moveToBag(product)">
                  {{ product.stock === 0 ? 'Unavailable' : 'Move to bag' }}
                </button>
                <button type="button" class="text-button remove-item" :aria-label="'Remove ' + product.name + (variantLabel(product) ? ', ' + variantLabel(product) : '') + ' from wishlist'" @click="removeFromWishlist(product)">
                  Remove
                </button>
              </div>
            </div>
          </article>
        </transition-group>
      </section>

      <section v-else class="empty-state" aria-live="polite">
        <p>Your wishlist is ready for inspiration.</p>
        <router-link to="/products" class="button">Explore the Collection</router-link>
      </section>
    </div>
  `
};
