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
      differencesOnly: false,
      quickShopProduct: null
    };
  },
  computed: {
    specRows: function () {
      var list = this.comparison;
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
          label: 'Capsule',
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
        <div class="comparison-toolbar">
          <p id="comparison-title">Compare up to three saved styles side by side.</p>
          <button
            v-if="comparison.length > 1"
            type="button"
            class="text-button"
            :aria-pressed="String(differencesOnly)"
            @click="differencesOnly = !differencesOnly"
          >
            {{ differencesOnly ? 'Showing differences only' : 'Show differences only' }}
          </button>
        </div>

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
              <tr v-for="row in specRows" :key="row.key" :class="{ 'is-different': comparison.length > 1 && row.differs }">
                <th scope="row">{{ row.label }}</th>
                <td v-for="(val, idx) in row.values" :key="row.key + '-' + comparison[idx].id">{{ val }}</td>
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

      <section v-if="!comparison.length" class="empty-state" aria-live="polite">
        <p>Choose up to three styles in the catalogue to see them side by side.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </section>
    </div>
  `
};
