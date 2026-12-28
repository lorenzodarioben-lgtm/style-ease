import '../../css/catalogue.css';
import '../../css/collections.css';
import { collections, findCollectionBySlug } from '../data/collections.js';
import { lookbookSpreads } from '../data/lookbook.js';
import { colorSwatches, products } from '../data/catalog.js';
import {
  cloneProduct,
  createSelectedCartItem,
  formatPrice,
  getDefaultSize
} from '../utils/catalog-utils.js';
import { closeDialog } from '../dialog.js';
import ClothPlate from '../components/cloth-plate.js';
import HeartButton from '../components/heart-button.js';
import LookbookSpread from '../components/lookbook-spread.js';
import ProductImage from '../components/product-image.js';
import QuickShop from '../components/quick-shop.js';

export default {
  name: 'CollectionsPage',
  components: {
    ClothPlate,
    HeartButton,
    LookbookSpread,
    ProductImage,
    QuickShop
  },
  emits: [
    'add-look-to-cart',
    'add-to-cart',
    'add-to-wishlist',
    'remove-from-wishlist',
    'toggle-comparison'
  ],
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
    },
    wishlist: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    return {
      colorSwatches: colorSwatches,
      quickShopProduct: null,
      quickShopTrigger: null
    };
  },
  computed: {
    activeSlug: function () {
      return this.$route && this.$route.params ? this.$route.params.slug || '' : '';
    },
    activeCollection: function () {
      return this.activeSlug ? findCollectionBySlug(this.activeSlug) || null : null;
    },
    activeCapsuleSpread: function () {
      if (!this.activeCollection) {
        return null;
      }

      var name = this.activeCollection.name;

      return (
        lookbookSpreads.find(function (spread) {
          return spread.capsule === name;
        }) || null
      );
    },
    allCollections: function () {
      return collections.map(function (collection) {
        var pieces = products.filter(function (product) {
          return product.collection === collection.name;
        });

        return Object.assign({}, collection, {
          count: pieces.length,
          previewPieces: pieces.slice(0, 4)
        });
      });
    },
    totalStyleCount: function () {
      return products.length;
    },
    collectionProducts: function () {
      if (!this.activeCollection) {
        return [];
      }

      var name = this.activeCollection.name;

      return products.filter(function (product) {
        return product.collection === name;
      });
    },
    siblingCollections: function () {
      var currentSlug = this.activeSlug;

      return this.allCollections.filter(function (collection) {
        return collection.slug !== currentSlug;
      });
    }
  },
  methods: {
    addToCart: function (product) {
      this.$emit('add-to-cart', cloneProduct(product));
    },
    closeDialog: closeDialog,
    closeQuickShop: function () {
      var trigger = this.quickShopTrigger;

      this.quickShopProduct = null;
      this.quickShopTrigger = null;

      if (trigger && typeof trigger.focus === 'function') {
        this.$nextTick(function () {
          trigger.focus();
        });
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    isCompared: function (product) {
      return this.comparison.some(function (item) {
        return item.id === product.id;
      });
    },
    isSaved: function (product) {
      return this.wishlist.some(function (item) {
        return item.id === product.id;
      });
    },
    openQuickShop: function (product, event) {
      this.quickShopProduct = cloneProduct(product);
      this.quickShopTrigger = event && event.currentTarget ? event.currentTarget : null;
    },
    swatchHex: function (colorName) {
      return this.colorSwatches[colorName] || '#767676';
    },
    toggleSaved: function (product) {
      if (this.isSaved(product)) {
        this.wishlist
          .filter(function (item) {
            return item.id === product.id;
          })
          .forEach(
            function (item) {
              this.$emit('remove-from-wishlist', item);
            }.bind(this)
          );
        return;
      }

      this.$emit(
        'add-to-wishlist',
        createSelectedCartItem(product, getDefaultSize(product), product.colors[0] || '')
      );
    }
  },
  template: `
    <div class="container collections-page">
      <template v-if="!activeSlug">
        <div class="page-heading">
          <h1 class="page-title">Collections</h1>
          <p class="page-count">{{ allCollections.length }} collections · {{ totalStyleCount }} styles</p>
        </div>
        <p class="collections-intro">
          Four architectural editions built around proportion, weight and permanence. Point at any campaign plate to return it to natural colour.
        </p>

        <div class="collections-index">
          <article
            v-for="(collection, index) in allCollections"
            :key="collection.slug"
            class="collection-feature"
            data-card
          >
            <router-link
              :to="'/collections/' + collection.slug"
              class="collection-plate"
              data-cursor="Explore"
            >
              <cloth-plate
                :src="collection.image"
                :alt="collection.name + ' campaign photograph'"
                :widths="[640, 1200]"
                :width="1200"
                :height="900"
                :loading="index < 2 ? 'eager' : 'lazy'"
                sizes="(max-width: 900px) 100vw, 55vw"
              ></cloth-plate>
            </router-link>
            <div class="collection-body">
              <p class="collection-meta">{{ collection.number }} · {{ collection.count }} styles</p>
              <h2>
                <router-link :to="'/collections/' + collection.slug">{{ collection.name }}</router-link>
              </h2>
              <p class="collection-tagline">{{ collection.description }}</p>
              <ul class="collection-materials">
                <li v-for="material in collection.materials" :key="material">{{ material }}</li>
              </ul>
              <div class="collection-palette" aria-label="Capsule colour palette">
                <span
                  v-for="shade in collection.palette"
                  :key="shade"
                  class="palette-chip"
                >
                  <span class="swatch-dot" :style="{ background: swatchHex(shade) }" aria-hidden="true"></span>
                  {{ shade }}
                </span>
              </div>
              <div class="collection-actions">
                <router-link :to="'/collections/' + collection.slug" class="button">
                  Explore {{ collection.name }}
                </router-link>
                <router-link
                  :to="{ path: '/products', query: { collection: collection.name } }"
                  class="text-button"
                >
                  Filter in Shop
                </router-link>
              </div>
            </div>
          </article>
        </div>
      </template>

      <template v-else-if="activeCollection">
        <div class="capsule-hero capsule-hero-editorial">
          <div class="capsule-hero-copy">
            <router-link to="/collections" class="text-button">All collections</router-link>
            <p class="collection-meta">{{ activeCollection.number }} · {{ collectionProducts.length }} styles</p>
            <h1 class="page-title">{{ activeCollection.name }}</h1>
            <p class="collection-tagline">{{ activeCollection.description }}</p>
            <ul class="collection-materials">
              <li v-for="material in activeCollection.materials" :key="material">{{ material }}</li>
            </ul>
            <div class="collection-palette" aria-label="Capsule colour palette">
              <span v-for="shade in activeCollection.palette" :key="shade" class="palette-chip">
                <span class="swatch-dot" :style="{ background: swatchHex(shade) }" aria-hidden="true"></span>
                {{ shade }}
              </span>
            </div>
            <div class="collection-actions">
              <router-link
                :to="{ path: '/products', query: { collection: activeCollection.name } }"
                class="button button-outline"
              >
                Filter {{ activeCollection.name }} in Shop
              </router-link>
              <router-link
                :to="{ path: '/products', query: { collection: activeCollection.name, view: 'globe' } }"
                class="text-button"
              >
                Explore in Gallery
              </router-link>
            </div>
          </div>
        </div>

        <section v-if="activeCapsuleSpread" class="capsule-lookbook-study" aria-label="Interactive capsule lookbook">
          <lookbook-spread
            :spread="activeCapsuleSpread"
            eager
            :show-capsule-link="false"
            heading-tag="h2"
            @add-to-cart="addToCart"
            @add-look-to-cart="$emit('add-look-to-cart', $event)"
          ></lookbook-spread>
        </section>

        <section class="capsule-grid-section" aria-labelledby="capsule-pieces-title">
          <div class="page-heading">
            <h2 id="capsule-pieces-title" class="section-title">Pieces in {{ activeCollection.name }}</h2>
            <p class="page-count">{{ collectionProducts.length }} styles</p>
          </div>

          <div class="product-grid">
            <article class="product-item" data-card v-for="(product, index) in collectionProducts" :key="product.id">
              <div class="product-media">
                <router-link
                  class="product-card-link"
                  :to="'/product/' + product.id"
                  :aria-label="'View details for ' + product.name"
                >
                  <product-image
                    :src="product.image"
                    alt=""
                    :data-photo="product.id"
                    :loading="index < 4 ? 'eager' : 'lazy'"
                    sizes="(max-width: 768px) 50vw, (max-width: 1100px) 33vw, 25vw"
                  ></product-image>
                </router-link>
                <heart-button
                  :is-saved="isSaved(product)"
                  :label="isSaved(product) ? 'Remove ' + product.name + ' from wishlist' : 'Save ' + product.name + ' to wishlist'"
                  @toggle="toggleSaved(product)"
                ></heart-button>
                <button
                  class="quick-add-overlay"
                  type="button"
                  :aria-label="product.stock === 0 ? 'Sold out: ' + product.name : 'Quick add ' + product.name + ' to bag'"
                  :disabled="product.stock === 0"
                  @click.stop="openQuickShop(product, $event)"
                >
                  <span class="quick-add-label">{{ product.stock === 0 ? 'Sold out' : 'Quick add' }}</span>
                  <span v-if="product.stock > 0" class="plus" aria-hidden="true"></span>
                </button>
              </div>
              <div class="product-info">
                <h3 class="product-name">
                  <router-link :to="'/product/' + product.id">{{ product.name }}</router-link>
                </h3>
                <p class="card-price">{{ formatPrice(product.price) }}</p>
                <p class="product-colours">{{ product.weight || product.material }}</p>
                <button
                  class="text-button compare-toggle"
                  type="button"
                  :aria-label="(isCompared(product) ? 'Comparing ' : 'Compare ') + product.name"
                  :aria-pressed="String(isCompared(product))"
                  @click="$emit('toggle-comparison', product)"
                >
                  {{ isCompared(product) ? 'Comparing' : 'Compare' }}
                </button>
              </div>
            </article>
          </div>
        </section>

        <section class="sibling-capsules" aria-labelledby="more-capsules-title">
          <h2 id="more-capsules-title" class="section-title">Other Collections</h2>
          <div class="sibling-grid">
            <router-link
              v-for="sibling in siblingCollections"
              :key="sibling.slug"
              :to="'/collections/' + sibling.slug"
              class="sibling-card"
              data-card
            >
              <product-image
                :src="sibling.image"
                alt=""
                :widths="[640, 1200]"
                :width="1200"
                :height="900"
                sizes="(max-width: 768px) 100vw, 33vw"
              ></product-image>
              <span class="collection-meta">{{ sibling.number }} · {{ sibling.count }} styles</span>
              <span class="card-name">{{ sibling.name }}</span>
            </router-link>
          </div>
        </section>

        <transition :css="false" @leave="closeDialog">
          <quick-shop
            v-if="quickShopProduct"
            :cart="cart"
            :product="quickShopProduct"
            @add-to-cart="addToCart"
            @close="closeQuickShop"
          ></quick-shop>
        </transition>
      </template>

      <div v-else class="empty-state">
        <h1 class="page-title">Collection Not Found</h1>
        <p>This edition is not part of the current archive.</p>
        <router-link to="/collections" class="button">View all collections</router-link>
      </div>
    </div>
  `
};
