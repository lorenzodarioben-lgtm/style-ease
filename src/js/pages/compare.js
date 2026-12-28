import '../../css/commerce.css';
import {
  findProductById,
  formatPrice,
  getProductStock,
  parseProductId
} from '../utils/catalog-utils.js';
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
      differencesOnly: false,
      quickShopProduct: null,
      shareStatus: ''
    };
  },
  computed: {
    sharedItems: function () {
      var raw =
        this.$route && this.$route.query && typeof this.$route.query.items === 'string'
          ? this.$route.query.items
          : '';

      if (!raw) {
        return [];
      }

      var seen = {};

      return raw
        .split(',')
        .map(function (chunk) {
          var id = parseProductId(chunk.trim());

          if (!id || seen[id]) {
            return null;
          }

          seen[id] = true;
          return findProductById(id) || null;
        })
        .filter(Boolean)
        .slice(0, 3);
    },
    activeItems: function () {
      return this.sharedItems.length ? this.sharedItems : this.comparison;
    },
    isViewingShared: function () {
      return this.sharedItems.length > 0;
    },
    specRows: function () {
      var list = this.activeItems;
      var self = this;
      var definitions = [
        {
          key: 'price',
          label: 'Price',
          value: function (p) {
            return self.formatPrice(p.price);
          }
        },
        {
          key: 'category',
          label: 'Category',
          value: function (p) {
            return p.category;
          }
        },
        {
          key: 'collection',
          label: 'Collection',
          value: function (p) {
            return p.collection || 'Core';
          }
        },
        {
          key: 'fit',
          label: 'Silhouette',
          value: function (p) {
            return p.fit || 'Regular';
          }
        },
        {
          key: 'weight',
          label: 'Weight / Build',
          value: function (p) {
            return p.weight || p.material;
          }
        },
        {
          key: 'material',
          label: 'Material',
          value: function (p) {
            return p.material;
          }
        },
        {
          key: 'scale',
          label: 'Scale',
          value: function (p) {
            return p.modelNote || 'Standard proportion';
          }
        },
        {
          key: 'sizes',
          label: 'Sizes',
          value: function (p) {
            return p.sizes.join(', ');
          }
        },
        {
          key: 'colors',
          label: 'Colours',
          value: function (p) {
            return p.colors.join(', ');
          }
        },
        {
          key: 'stock',
          label: 'Demo stock',
          value: function (p) {
            return self.getStockLabel(p);
          }
        }
      ];

      return definitions
        .map(function (row) {
          var values = list.map(row.value);
          var differs = new Set(values).size > 1;

          return {
            differs: differs,
            key: row.key,
            label: row.label,
            values: values
          };
        })
        .filter(function (row) {
          return !self.differencesOnly || list.length < 2 || row.differs;
        });
    }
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
    copyCompareLink: function () {
      var ids = this.activeItems.map(function (item) {
        return item.id;
      });

      if (!ids.length) {
        return;
      }

      var route = { path: '/compare', query: { items: ids.join(',') } };
      var resolved = this.$router
        ? this.$router.resolve(route)
        : { href: '#/compare?items=' + ids.join(',') };
      var url =
        typeof window !== 'undefined'
          ? new URL(resolved.href, window.location.href).href
          : resolved.href;

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        navigator.clipboard
          .writeText(url)
          .then(
            function () {
              this.shareStatus = 'Comparison link copied to your clipboard.';
            }.bind(this)
          )
          .catch(
            function () {
              this.shareStatus = 'Copy the comparison URL from your address bar.';
            }.bind(this)
          );
      } else {
        this.shareStatus = 'Copy the comparison URL from your address bar.';
      }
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

      <section v-if="activeItems.length" class="comparison-workspace" aria-labelledby="comparison-title">
        <div class="comparison-toolbar">
          <p id="comparison-title">
            {{ isViewingShared ? 'Viewing a shared comparison selection.' : 'Compare up to three saved styles side by side.' }}
          </p>
          <div class="action-buttons">
            <button
              v-if="activeItems.length > 1"
              type="button"
              class="text-button"
              :aria-pressed="String(differencesOnly)"
              @click="differencesOnly = !differencesOnly"
            >
              {{ differencesOnly ? 'Showing differences only' : 'Show differences only' }}
            </button>
            <button type="button" class="text-button" @click="copyCompareLink">
              Copy comparison link
            </button>
          </div>
        </div>
        <p class="share-status" role="status" aria-live="polite">{{ shareStatus }}</p>

        <transition-group tag="div" name="shuffle" class="comparison-products">
          <article v-for="product in activeItems" :key="product.id" class="comparison-product">
            <router-link :to="'/product/' + product.id" :aria-label="'View ' + product.name + ' details'">
              <product-image :src="product.image" alt="" sizes="(max-width: 768px) 50vw, 33vw"></product-image>
            </router-link>
            <h2><router-link :to="'/product/' + product.id">{{ product.name }}</router-link></h2>
            <div class="comparison-actions">
              <button class="button" type="button" :disabled="product.stock === 0" :aria-label="addToBagLabel(product)" @click="quickShopProduct = product">
                {{ product.stock === 0 ? 'Unavailable' : 'Add to Bag' }}
              </button>
              <button v-if="!isViewingShared" class="text-button remove-item" type="button" :aria-label="'Remove ' + product.name + ' from comparison'" @click="removeProduct(product)">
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
                <th v-for="product in activeItems" :key="'name-' + product.id" scope="col">
                  {{ product.name }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in specRows" :key="row.key" :class="{ 'is-different': activeItems.length > 1 && row.differs }">
                <th scope="row">{{ row.label }}</th>
                <td v-for="(val, idx) in row.values" :key="row.key + '-' + activeItems[idx].id">{{ val }}</td>
              </tr>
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

      <section v-if="!activeItems.length" class="empty-state" aria-live="polite">
        <p>Choose up to three styles in the catalogue to see them side by side.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </section>
    </div>
  `
};
