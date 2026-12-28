import '../../css/archive.css';
import { products } from '../data/catalog.js';
import { collections } from '../data/collections.js';
import { cloneProduct, formatPrice } from '../utils/catalog-utils.js';
import { playPeel, playTick, setAmbientResonance } from '../utils/sound.js';
import { prefersReducedMotion } from '../motion.js';
import { createSpatialArchiveEngine } from '../webgl/spatial-engine.js';
import ProductImage from './product-image.js';
import QuickShop from './quick-shop.js';

export default {
  name: 'SpatialGlobe',
  components: {
    ProductImage,
    QuickShop
  },
  emits: ['add-to-cart'],
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    },
    embedded: {
      type: Boolean,
      default: false
    },
    heading: {
      type: String,
      default: 'The Archive'
    },
    highlightIds: {
      type: Array,
      default: null
    },
    showCollectionFilters: {
      type: Boolean,
      default: true
    },
    subtitle: {
      type: String,
      default: 'Drag to explore'
    }
  },
  data: function () {
    return {
      activeCollection: '',
      collections: collections,
      colourAll: false,
      engine: null,
      inspectedProduct: products[0] || null,
      isVisible: !this.embedded,
      observer: null,
      quickShopProduct: null,
      quickShopTrigger: null,
      useFallback: prefersReducedMotion(),
      webglSupported: true
    };
  },
  computed: {
    activePiece: function () {
      return this.inspectedProduct || this.filteredProducts[0] || products[0] || null;
    },
    filteredProducts: function () {
      if (Array.isArray(this.highlightIds)) {
        var allowed = new Set(this.highlightIds);

        return products.filter(function (product) {
          return allowed.has(product.id);
        });
      }

      if (!this.activeCollection) {
        return products;
      }

      return products.filter(
        function (product) {
          return product.collection === this.activeCollection;
        }.bind(this)
      );
    }
  },
  watch: {
    highlightIds: {
      deep: true,
      handler: function (nextIds) {
        if (this.engine) {
          this.engine.setHighlightIds(nextIds);
        }
      }
    }
  },
  mounted: function () {
    if (this.useFallback) {
      return;
    }

    if (this.embedded && typeof IntersectionObserver === 'function' && this.$refs.stageHost) {
      this.observer = new IntersectionObserver(
        function (entries) {
          if (
            entries.some(function (entry) {
              return entry.isIntersecting;
            })
          ) {
            this.isVisible = true;
            if (this.observer) {
              this.observer.disconnect();
              this.observer = null;
            }
            this.$nextTick(this.initEngine);
          }
        }.bind(this),
        { rootMargin: '260px 0px' }
      );
      this.observer.observe(this.$refs.stageHost);
      return;
    }

    this.isVisible = true;
    if (!this.embedded) {
      setAmbientResonance(true);
    }
    this.initEngine();
  },
  beforeUnmount: function () {
    if (!this.embedded) {
      setAmbientResonance(false);
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.destroyEngine();
  },
  methods: {
    addToCart: function (product) {
      this.$emit('add-to-cart', cloneProduct(product));
    },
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
    destroyEngine: function () {
      if (this.engine) {
        this.engine.destroy();
        this.engine = null;
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    handleCanvasKeydown: function (event) {
      if (!this.engine) {
        return;
      }

      var step = 0.08;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.engine.panBy(-step, 0);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.engine.panBy(step, 0);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.engine.panBy(0, step);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.engine.panBy(0, -step);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        this.engine.adjustZoom(0.12);
      } else if (event.key === '-') {
        event.preventDefault();
        this.engine.adjustZoom(-0.12);
      } else if (event.key === '0') {
        event.preventDefault();
        this.engine.resetView();
      }
    },
    initEngine: function () {
      this.destroyEngine();

      var canvas = this.$refs && this.$refs.canvas;

      if (!canvas) {
        this.webglSupported = false;
        this.useFallback = true;
        return;
      }

      var engine = createSpatialArchiveEngine(canvas, products, {
        allowWheelPan: !this.embedded,
        onFling: function (intensity) {
          playPeel(intensity);
        },
        onHover: function (product) {
          if (product && (!this.inspectedProduct || this.inspectedProduct.id !== product.id)) {
            playTick(0.95);
            this.inspectedProduct = product;
          }
        }.bind(this),
        onInitialFocus: function (product) {
          if (product) {
            this.inspectedProduct = product;
          }
        }.bind(this),
        onSelect: function (product) {
          playTick(1.25);
          this.$router.push('/product/' + product.id);
        }.bind(this)
      });

      if (!engine) {
        this.webglSupported = false;
        this.useFallback = true;
        return;
      }

      this.engine = engine;
      this.engine.setCapsule(this.activeCollection);
      this.engine.setColourAll(this.colourAll);

      if (Array.isArray(this.highlightIds)) {
        this.engine.setHighlightIds(this.highlightIds);
      }
    },
    openQuickShop: function (product, event) {
      playTick(1.05);
      this.quickShopProduct = cloneProduct(product);
      this.quickShopTrigger = event && event.currentTarget ? event.currentTarget : null;
    },
    selectCollection: function (name) {
      playTick(1.05);
      this.activeCollection = this.activeCollection === name ? '' : name;

      if (this.engine) {
        this.engine.setCapsule(this.activeCollection);
      }
    },
    thumbSrc: function (product) {
      return import.meta.env.BASE_URL + product.image + '-480.webp';
    },
    toggleColourAll: function () {
      playTick(1.1);
      this.colourAll = !this.colourAll;

      if (this.engine) {
        this.engine.setColourAll(this.colourAll);
      }
    },
    toggleMode: function () {
      playTick(1);

      if (this.useFallback) {
        this.useFallback = false;
        this.isVisible = true;
        this.$nextTick(this.initEngine);
      } else {
        this.destroyEngine();
        this.useFallback = true;
      }
    }
  },
  template: `
    <div ref="stageHost" class="archive-page" :class="{ 'is-embedded': embedded }">
      <section
        v-if="!useFallback"
        class="archive-stage"
        :class="{ 'is-embedded': embedded }"
        aria-label="Interactive archive gallery"
      >
        <canvas
          ref="canvas"
          class="archive-canvas"
          data-cursor="Drag"
          tabindex="0"
          aria-label="Interactive archive gallery. Drag or use arrow keys to browse pieces, hover to reveal colour, or switch to Grid view."
          @keydown="handleCanvasKeydown"
        ></canvas>

        <div class="archive-hud-top">
          <div class="archive-brand-plate">
            <h1 v-if="!embedded" class="archive-title">{{ heading }}</h1>
            <h2 v-else class="archive-title">{{ heading }}</h2>
            <span class="archive-subtitle">{{ subtitle }}</span>
          </div>

          <div class="archive-controls">
            <div
              v-if="showCollectionFilters"
              class="archive-pill-group"
              role="group"
              aria-label="Filter archive by collection"
            >
              <button
                type="button"
                class="archive-chip"
                :class="{ active: activeCollection === '' }"
                :aria-pressed="String(activeCollection === '')"
                @click="selectCollection('')"
              >
                All
              </button>
              <button
                v-for="item in collections"
                :key="item.slug"
                type="button"
                class="archive-chip"
                :class="{ active: activeCollection === item.name }"
                :aria-pressed="String(activeCollection === item.name)"
                @click="selectCollection(item.name)"
              >
                {{ item.name }}
              </button>
            </div>

            <span v-if="showCollectionFilters" class="archive-divider" aria-hidden="true"></span>

            <div class="archive-pill-group" role="group" aria-label="Gallery view options">
              <button
                type="button"
                class="archive-chip"
                :class="{ active: colourAll }"
                :aria-pressed="String(colourAll)"
                @click="toggleColourAll"
              >
                Colour
              </button>
              <button type="button" class="archive-chip" @click="toggleMode">Grid</button>
              <router-link v-if="embedded" to="/archive" class="archive-chip archive-chip-link">
                Expand ↗
              </router-link>
            </div>
          </div>
        </div>

        <div v-if="activePiece" class="archive-dock" role="region" aria-label="Selected piece">
          <div class="archive-dock-lead">
            <img
              class="archive-dock-thumb"
              :src="thumbSrc(activePiece)"
              alt=""
              width="38"
              height="48"
            >
            <div class="archive-dock-meta">
              <span class="archive-dock-sku">{{ activePiece.collection }}</span>
              <p class="archive-dock-name">{{ activePiece.name }}</p>
              <p class="archive-dock-sub">
                {{ formatPrice(activePiece.price) }} · {{ activePiece.weight || activePiece.material }}
              </p>
            </div>
          </div>

          <div class="archive-dock-actions">
            <router-link :to="'/product/' + activePiece.id" class="button button-outline archive-dock-btn">
              View Details
            </router-link>
            <button
              type="button"
              class="button archive-dock-btn"
              :disabled="activePiece.stock === 0"
              @click="openQuickShop(activePiece, $event)"
            >
              {{ activePiece.stock === 0 ? 'Sold out' : 'Quick add' }}
            </button>
          </div>
        </div>
      </section>

      <section v-else class="container archive-fallback" :aria-label="heading + ' grid view'">
        <div class="archive-fallback-head">
          <div>
            <h1 v-if="!embedded" class="page-title">{{ heading }}</h1>
            <h2 v-else class="section-title">{{ heading }}</h2>
            <p class="archive-fallback-note">
              {{ filteredProducts.length }} pieces · Hover or select any garment to view in colour.
            </p>
          </div>
          <div class="action-buttons">
            <button
              type="button"
              class="button button-outline archive-dock-btn"
              :aria-pressed="String(colourAll)"
              @click="toggleColourAll"
            >
              {{ colourAll ? 'Black & White' : 'Show Colour' }}
            </button>
            <button
              v-if="webglSupported"
              type="button"
              class="button archive-dock-btn"
              @click="toggleMode"
            >
              Interactive Gallery
            </button>
          </div>
        </div>

        <div
          v-if="showCollectionFilters"
          class="archive-controls archive-fallback-controls"
          role="group"
          aria-label="Filter archive by collection"
        >
          <button
            type="button"
            class="archive-chip"
            :class="{ active: activeCollection === '' }"
            :aria-pressed="String(activeCollection === '')"
            @click="selectCollection('')"
          >
            All
          </button>
          <button
            v-for="item in collections"
            :key="item.slug"
            type="button"
            class="archive-chip"
            :class="{ active: activeCollection === item.name }"
            :aria-pressed="String(activeCollection === item.name)"
            @click="selectCollection(item.name)"
          >
            {{ item.name }}
          </button>
        </div>

        <div class="archive-fallback-grid">
          <article
            v-for="(product, index) in filteredProducts"
            :key="product.id"
            class="archive-fallback-card"
            data-card
          >
            <router-link :to="'/product/' + product.id" :aria-label="'View ' + product.name">
              <product-image
                :src="product.image"
                :colour="colourAll"
                :loading="index < 4 && !embedded ? 'eager' : 'lazy'"
                alt=""
                sizes="(max-width: 768px) 50vw, 25vw"
              ></product-image>
            </router-link>
            <div class="archive-fallback-info">
              <span class="archive-dock-sku">{{ product.collection }}</span>
              <h3 v-if="embedded">
                <router-link :to="'/product/' + product.id">{{ product.name }}</router-link>
              </h3>
              <h2 v-else>
                <router-link :to="'/product/' + product.id">{{ product.name }}</router-link>
              </h2>
              <div class="archive-fallback-row">
                <span class="card-price">{{ formatPrice(product.price) }}</span>
                <button
                  type="button"
                  class="text-button"
                  :disabled="product.stock === 0"
                  @click="openQuickShop(product, $event)"
                >
                  {{ product.stock === 0 ? 'Sold out' : 'Quick add' }}
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <quick-shop
        v-if="quickShopProduct"
        :cart="cart"
        :product="quickShopProduct"
        @add-to-cart="addToCart"
        @close="closeQuickShop"
      ></quick-shop>
    </div>
  `
};
