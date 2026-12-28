import '../../css/studio.css';
import { collections } from '../data/collections.js';
import {
  createCartItem,
  formatPrice,
  getDefaultSize,
  getProductStock
} from '../utils/catalog-utils.js';
import {
  buildStudioRoute,
  composeHarmonizedLook,
  CURATED_STUDIO_LOOKS,
  extractLookPalette,
  getProductsForSlot,
  mapIdsToSlots,
  parseStudioRouteQuery,
  sanitizeLookTitle,
  slotsToProductList,
  STUDIO_SLOTS
} from '../utils/studio.js';
import { playConfirm, playPeel, playTick, setAmbientResonance } from '../utils/sound.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function createInitialLayout() {
  var layout = {};

  STUDIO_SLOTS.forEach(function (slot) {
    layout[slot.key] = Object.assign({}, slot.defaultPos);
  });

  return layout;
}

function createInitialSizes(slotMap) {
  var sizes = {};

  slotsToProductList(slotMap).forEach(function (product) {
    sizes[product.id] = getDefaultSize(product);
  });

  return sizes;
}

export default {
  name: 'StyleStudioPage',
  emits: ['add-look-to-cart', 'save-look'],
  props: {
    savedLooks: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    var fromRoute = parseStudioRouteQuery(this.$route && this.$route.query);
    var initialSlots = fromRoute ? fromRoute.slots : mapIdsToSlots(CURATED_STUDIO_LOOKS[0].itemIds);
    var initialTitle = fromRoute ? fromRoute.title : CURATED_STUDIO_LOOKS[0].title;

    return {
      activeSlot: 'outer',
      bladeDragging: false,
      collections: collections,
      curatedLooks: CURATED_STUDIO_LOOKS,
      dragCardSlot: '',
      dragOffsetX: 0,
      dragOffsetY: 0,
      lastPeelX: 0,
      layout: createInitialLayout(),
      lookTitle: initialTitle,
      mode: 'editorial',
      peel: 44,
      rackCollection: '',
      rackSearch: '',
      sizeMap: createInitialSizes(initialSlots),
      slotMap: initialSlots,
      slots: STUDIO_SLOTS,
      statusMessage: '',
      topZ: 8
    };
  },
  computed: {
    activeSlotDef: function () {
      return (
        this.slots.find(
          function (slot) {
            return slot.key === this.activeSlot;
          }.bind(this)
        ) || this.slots[0]
      );
    },
    activeProducts: function () {
      return slotsToProductList(this.slotMap);
    },
    availableProducts: function () {
      return this.activeProducts.filter(function (product) {
        return getProductStock(product) > 0;
      });
    },
    activePresetId: function () {
      var sig = this.activeProducts
        .map(function (product) {
          return product.id;
        })
        .join(',');
      var match = this.curatedLooks.find(function (preset) {
        return preset.itemIds.join(',') === sig;
      });

      return match ? match.id : '';
    },
    lookPalette: function () {
      return extractLookPalette(this.activeProducts);
    },
    rackCandidates: function () {
      var q = this.rackSearch.trim().toLowerCase();
      var col = this.rackCollection;

      return getProductsForSlot(this.activeSlot).filter(function (product) {
        if (col && product.collection !== col) {
          return false;
        }

        if (!q) {
          return true;
        }

        return (
          product.name.toLowerCase().indexOf(q) > -1 ||
          product.material.toLowerCase().indexOf(q) > -1 ||
          product.colors.join(' ').toLowerCase().indexOf(q) > -1
        );
      });
    },
    selectedCardProduct: function () {
      return this.slotMap[this.activeSlot] || null;
    },
    totalPrice: function () {
      return this.availableProducts.reduce(function (sum, product) {
        return sum + product.price;
      }, 0);
    }
  },
  watch: {
    '$route.query': function (nextQuery) {
      var parsed = parseStudioRouteQuery(nextQuery);

      if (parsed) {
        this.slotMap = parsed.slots;
        this.lookTitle = parsed.title;
        this.syncSizes();
      }
    }
  },
  mounted: function () {
    setAmbientResonance(true);
  },
  beforeUnmount: function () {
    setAmbientResonance(false);
    this.stopInteractions();
  },
  methods: {
    addFullLook: function () {
      var items = this.availableProducts
        .map(
          function (product) {
            return createCartItem(
              product,
              this.getSelectedSize(product),
              product.colors[0] || '',
              1
            );
          }.bind(this)
        )
        .filter(Boolean);

      if (!items.length) {
        return;
      }

      playConfirm();
      this.$emit('add-look-to-cart', {
        items: items,
        title: sanitizeLookTitle(this.lookTitle) || 'Style Studio Look'
      });
    },
    applyPreset: function (preset) {
      playTick(1.08);
      this.slotMap = mapIdsToSlots(preset.itemIds);
      this.lookTitle = preset.title;
      this.syncSizes();
      this.syncRoute();
      this.announce('Loaded curated look: ' + preset.title + '.');
    },
    announce: function (message) {
      this.statusMessage = message;
    },
    bringSelectedFront: function () {
      var entry = this.layout[this.activeSlot];

      if (!entry) {
        return;
      }

      this.topZ += 1;
      entry.z = this.topZ;
      playTick(1.05);
    },
    cardArrangeStyle: function (slotKey) {
      if (this.mode !== 'arrange') {
        return null;
      }

      var pos = this.layout[slotKey] || { scale: 1, x: 10, y: 10, z: 1 };

      return {
        left: pos.x + '%',
        top: pos.y + '%',
        transform: 'scale(' + pos.scale + ')',
        zIndex: pos.z
      };
    },
    copyLookLink: function () {
      var route = buildStudioRoute(
        this.activeProducts.map(function (item) {
          return item.id;
        }),
        this.lookTitle
      );
      var resolved = this.$router.resolve(route);
      var url =
        typeof window !== 'undefined'
          ? new URL(resolved.href, window.location.href).href
          : resolved.href;

      playTick(1.15);

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        navigator.clipboard
          .writeText(url)
          .then(
            function () {
              this.announce('Shareable look link copied to clipboard.');
            }.bind(this)
          )
          .catch(
            function () {
              this.announce('Look URL updated in your address bar — copy to share.');
            }.bind(this)
          );
      } else {
        this.announce('Look URL updated in your address bar — copy to share.');
      }

      this.syncRoute();
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    getSelectedSize: function (product) {
      return this.sizeMap[product.id] || getDefaultSize(product);
    },
    imageSrc: function (product, variant) {
      return import.meta.env.BASE_URL + product.image + '-' + variant + '.webp';
    },
    onBladeKeydown: function (event) {
      var step = event.shiftKey ? 15 : 5;
      var next;

      if (event.key === 'ArrowLeft') {
        next = this.peel - step;
      } else if (event.key === 'ArrowRight') {
        next = this.peel + step;
      } else if (event.key === 'Home') {
        next = 0;
      } else if (event.key === 'End') {
        next = 100;
      } else {
        return;
      }

      event.preventDefault();
      this.peel = clamp(Math.round(next), 0, 100);
      playTick(0.9 + (this.peel / 100) * 0.35);
    },
    onCardPointerDown: function (slotKey, event) {
      this.selectSlot(slotKey);

      if (this.mode !== 'arrange' || (event.button && event.button !== 0)) {
        return;
      }

      var stage = this.$refs && this.$refs.stage;

      if (!stage) {
        return;
      }

      var rect = stage.getBoundingClientRect();
      var pos = this.layout[slotKey];

      this.topZ += 1;
      pos.z = this.topZ;
      this.dragCardSlot = slotKey;
      this.dragOffsetX = ((event.clientX - rect.left) / rect.width) * 100 - pos.x;
      this.dragOffsetY = ((event.clientY - rect.top) / rect.height) * 100 - pos.y;

      window.addEventListener('pointermove', this.onGlobalPointerMove);
      window.addEventListener('pointerup', this.stopInteractions);
      window.addEventListener('pointercancel', this.stopInteractions);
    },
    onGlobalPointerMove: function (event) {
      var stage = this.$refs && this.$refs.stage;

      if (!stage) {
        return;
      }

      var rect = stage.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }

      if (this.bladeDragging) {
        var pct = ((event.clientX - rect.left) / rect.width) * 100;
        var speed = Math.min(1, Math.abs(event.clientX - this.lastPeelX) / 28);

        this.lastPeelX = event.clientX;
        this.peel = clamp(Math.round(pct * 10) / 10, 0, 100);

        if (speed > 0.14) {
          playPeel(speed);
        }
        return;
      }

      if (this.dragCardSlot && this.layout[this.dragCardSlot]) {
        var nextX = ((event.clientX - rect.left) / rect.width) * 100 - this.dragOffsetX;
        var nextY = ((event.clientY - rect.top) / rect.height) * 100 - this.dragOffsetY;

        this.layout[this.dragCardSlot].x = clamp(Math.round(nextX * 10) / 10, -2, 74);
        this.layout[this.dragCardSlot].y = clamp(Math.round(nextY * 10) / 10, 0, 62);
      }
    },
    resetArrangeLayout: function () {
      playTick(1);
      this.layout = createInitialLayout();
    },
    saveCurrentLook: function () {
      if (!this.activeProducts.length) {
        return;
      }

      var title = sanitizeLookTitle(this.lookTitle) || 'Studio Look';

      this.$emit('save-look', {
        itemIds: this.activeProducts.map(function (item) {
          return item.id;
        }),
        title: title
      });
      this.announce('Saved “' + title + '” to Wishlist → Saved Looks.');
    },
    selectProductForSlot: function (product) {
      playTick(1.1);
      this.slotMap = Object.assign(
        {},
        this.slotMap,
        (function (key, val) {
          var patch = {};

          patch[key] = val;
          return patch;
        })(this.activeSlot, product)
      );
      this.sizeMap[product.id] = getDefaultSize(product);
      this.syncRoute();
    },
    selectSlot: function (slotKey) {
      if (this.activeSlot !== slotKey) {
        playTick(1.0);
      }

      this.activeSlot = slotKey;
      this.rackSearch = '';
    },
    setCardScale: function (scale) {
      var entry = this.layout[this.activeSlot];

      if (!entry) {
        return;
      }

      entry.scale = scale;
      playTick(1.05);
    },
    setMode: function (nextMode) {
      playTick(1.05);
      this.mode = nextMode;
    },
    setPeelQuick: function (value) {
      playTick(1.05);
      this.peel = value;
    },
    setSelectedSize: function (productId, size) {
      this.sizeMap[productId] = size;
    },
    shuffleLook: function () {
      playTick(1.18);
      var currentIds = this.activeProducts.map(function (item) {
        return item.id;
      });
      var composed = composeHarmonizedLook({
        collection: this.rackCollection,
        excludeIds: currentIds
      });

      this.slotMap = composed.slots;
      this.lookTitle = composed.title;
      this.syncSizes();
      this.syncRoute();
      this.announce('Composed new look: ' + composed.title + '.');
    },
    startBladeDrag: function (event) {
      if (event.button && event.button !== 0) {
        return;
      }

      this.bladeDragging = true;
      this.lastPeelX = event.clientX;
      window.addEventListener('pointermove', this.onGlobalPointerMove);
      window.addEventListener('pointerup', this.stopInteractions);
      window.addEventListener('pointercancel', this.stopInteractions);
    },
    stopInteractions: function () {
      this.bladeDragging = false;
      this.dragCardSlot = '';
      window.removeEventListener('pointermove', this.onGlobalPointerMove);
      window.removeEventListener('pointerup', this.stopInteractions);
      window.removeEventListener('pointercancel', this.stopInteractions);
    },
    syncRoute: function () {
      if (!this.$router || typeof this.$router.replace !== 'function') {
        return;
      }

      var route = buildStudioRoute(
        this.activeProducts.map(function (item) {
          return item.id;
        }),
        this.lookTitle
      );

      this.$router.replace(route).catch(function () {});
    },
    syncSizes: function () {
      this.activeProducts.forEach(
        function (product) {
          if (!this.sizeMap[product.id]) {
            this.sizeMap[product.id] = getDefaultSize(product);
          }
        }.bind(this)
      );
    }
  },
  template: `
    <div class="container studio-page">
      <div class="studio-top">
        <div class="studio-heading-block">
          <h1 class="page-title">Style Studio</h1>
          <div class="studio-title-row">
            <label class="sr-only" for="studio-look-title">Name your look</label>
            <input
              id="studio-look-title"
              v-model="lookTitle"
              type="text"
              maxlength="60"
              class="studio-name-input"
              placeholder="Name this look…"
              @change="syncRoute"
            >
            <div class="studio-palette-bar" aria-label="Look tonal palette">
              <span v-for="swatch in lookPalette" :key="swatch.name" class="studio-palette-chip">
                <span class="swatch-dot" :style="{ background: swatch.hex }" aria-hidden="true"></span>
                {{ swatch.name }}
              </span>
            </div>
          </div>
        </div>

        <div class="studio-toolbar">
          <div class="studio-mode-group" role="group" aria-label="Studio layout mode">
            <button
              type="button"
              class="studio-mode-btn"
              :class="{ active: mode === 'editorial' }"
              :aria-pressed="String(mode === 'editorial')"
              @click="setMode('editorial')"
            >
              Editorial
            </button>
            <button
              type="button"
              class="studio-mode-btn"
              :class="{ active: mode === 'arrange' }"
              :aria-pressed="String(mode === 'arrange')"
              @click="setMode('arrange')"
            >
              Arrange
            </button>
          </div>

          <button type="button" class="studio-tool-btn" @click="shuffleLook">Shuffle Look</button>
          <button type="button" class="studio-tool-btn is-primary" @click="saveCurrentLook">Save Look</button>
          <button type="button" class="studio-tool-btn" @click="copyLookLink">Share</button>
        </div>
      </div>

      <p class="studio-status" role="status" aria-live="polite">{{ statusMessage }}</p>

      <div class="studio-workspace">
        <div class="studio-stage-shell">
          <section
            ref="stage"
            class="studio-stage"
            :class="{ 'is-arrange': mode === 'arrange' }"
            :style="{ '--peel': peel + '%' }"
            aria-label="Interactive outfit styling table"
          >
            <!-- Base Monochrome Interactive Layer -->
            <div
              class="studio-stage-layer is-base"
              :class="mode === 'arrange' ? 'studio-board-arrange' : 'studio-board-editorial'"
            >
              <article
                v-for="(slot, idx) in slots"
                :key="'bw-' + slot.key"
                class="studio-card"
                :data-slot="slot.key"
                :class="{
                  'is-selected': activeSlot === slot.key,
                  'is-dragging': dragCardSlot === slot.key
                }"
                :style="cardArrangeStyle(slot.key)"
                tabindex="0"
                :aria-label="'Slot ' + (idx + 1) + ', ' + slot.label + (slotMap[slot.key] ? ': ' + slotMap[slot.key].name : ': empty')"
                @pointerdown="onCardPointerDown(slot.key, $event)"
                @keydown.enter.prevent="selectSlot(slot.key)"
                @keydown.space.prevent="selectSlot(slot.key)"
              >
                <div v-if="slotMap[slot.key]" class="studio-card-media">
                  <img
                    :src="imageSrc(slotMap[slot.key], '480')"
                    :alt="slotMap[slot.key].name"
                    width="480"
                    height="600"
                    decoding="async"
                  >
                </div>
                <div v-else class="studio-card-empty">Select {{ slot.shortLabel }}</div>
                <div class="studio-card-meta">
                  <span class="studio-card-slot">0{{ idx + 1 }} · {{ slot.shortLabel }}</span>
                  <span class="studio-card-name">{{ slotMap[slot.key] ? slotMap[slot.key].name : 'Empty' }}</span>
                </div>
              </article>
            </div>

            <!-- Synchronized Natural Colour Peel Layer (sliced live by the architectural blade) -->
            <div
              class="studio-stage-layer is-colour"
              :class="mode === 'arrange' ? 'studio-board-arrange' : 'studio-board-editorial'"
              aria-hidden="true"
            >
              <div
                v-for="(slot, idx) in slots"
                :key="'col-' + slot.key"
                class="studio-card"
                :data-slot="slot.key"
                :class="{ 'is-selected': activeSlot === slot.key }"
                :style="cardArrangeStyle(slot.key)"
              >
                <div v-if="slotMap[slot.key]" class="studio-card-media">
                  <img
                    :src="imageSrc(slotMap[slot.key], 'c')"
                    alt=""
                    width="480"
                    height="600"
                    decoding="async"
                  >
                </div>
                <div v-else class="studio-card-empty"></div>
                <div class="studio-card-meta">
                  <span class="studio-card-slot">0{{ idx + 1 }} · {{ slot.shortLabel }}</span>
                  <span class="studio-card-name">{{ slotMap[slot.key] ? slotMap[slot.key].name : 'Empty' }}</span>
                </div>
              </div>
            </div>

            <!-- Razor Architectural Colour-Peel Blade -->
            <div class="studio-peel-blade">
              <button
                type="button"
                class="studio-peel-handle"
                role="slider"
                aria-label="Peel styling table between monochrome and colour"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="Math.round(peel)"
                :aria-valuetext="Math.round(peel) + '% colour revealed'"
                @pointerdown.stop="startBladeDrag"
                @keydown="onBladeKeydown"
              >
                <span aria-hidden="true">‹ ›</span>
                <span>{{ Math.round(peel) }}%</span>
              </button>
            </div>

            <!-- Quiet Bottom Stage Strip -->
            <div class="studio-stage-bar">
              <div class="studio-stage-controls" role="group" aria-label="Colour peel presets">
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: peel === 0 }"
                  @click="setPeelQuick(0)"
                >
                  B&amp;W
                </button>
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: peel > 0 && peel < 100 }"
                  @click="setPeelQuick(44)"
                >
                  Split
                </button>
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: peel === 100 }"
                  @click="setPeelQuick(100)"
                >
                  Colour
                </button>
              </div>

              <div
                v-if="mode === 'arrange' && selectedCardProduct"
                class="studio-stage-controls"
                role="group"
                aria-label="Arrange selected piece"
              >
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: layout[activeSlot].scale === 0.85 }"
                  @click="setCardScale(0.85)"
                >
                  S
                </button>
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: layout[activeSlot].scale >= 0.86 && layout[activeSlot].scale <= 1.08 }"
                  @click="setCardScale(1)"
                >
                  M
                </button>
                <button
                  type="button"
                  class="studio-mini-btn"
                  :class="{ active: layout[activeSlot].scale === 1.2 }"
                  @click="setCardScale(1.2)"
                >
                  L
                </button>
                <button type="button" class="studio-mini-btn" @click="bringSelectedFront">Front</button>
                <button type="button" class="studio-mini-btn" @click="resetArrangeLayout">Reset</button>
              </div>
            </div>
          </section>

          <div class="studio-presets" role="group" aria-label="Curated starter looks">
            <span class="studio-presets-label">Curated</span>
            <button
              v-for="preset in curatedLooks"
              :key="preset.id"
              type="button"
              class="studio-preset-pill"
              :class="{ active: activePresetId === preset.id }"
              :aria-pressed="String(activePresetId === preset.id)"
              @click="applyPreset(preset)"
            >
              {{ preset.title }}
            </button>
          </div>
        </div>

        <aside class="studio-sidebar" aria-label="Atelier garment rack and look summary">
          <div class="studio-slot-tabs" role="tablist" aria-label="Choose styling slot">
            <button
              v-for="(slot, idx) in slots"
              :key="slot.key"
              type="button"
              role="tab"
              class="studio-slot-tab"
              :class="{ active: activeSlot === slot.key }"
              :aria-selected="String(activeSlot === slot.key)"
              @click="selectSlot(slot.key)"
            >
              <span>0{{ idx + 1 }}</span>
              <span>{{ slot.shortLabel }}</span>
            </button>
          </div>

          <div class="studio-rack-controls">
            <div class="studio-rack-head">
              <h2 class="studio-rack-title">{{ activeSlotDef.label }}</h2>
              <span class="studio-rack-count">{{ rackCandidates.length }} styles</span>
            </div>
            <label class="sr-only" for="studio-rack-search">Filter garments for this slot</label>
            <input
              id="studio-rack-search"
              v-model="rackSearch"
              type="search"
              class="studio-rack-search"
              :placeholder="'Search ' + activeSlotDef.label.toLowerCase() + '…'"
            >
            <div class="studio-rack-filters" role="group" aria-label="Filter rack by collection">
              <button
                type="button"
                class="studio-mini-btn"
                :class="{ active: rackCollection === '' }"
                @click="rackCollection = ''"
              >
                All
              </button>
              <button
                v-for="col in collections"
                :key="col.slug"
                type="button"
                class="studio-mini-btn"
                :class="{ active: rackCollection === col.name }"
                @click="rackCollection = rackCollection === col.name ? '' : col.name"
              >
                {{ col.name }}
              </button>
            </div>
          </div>

          <div class="studio-rack-grid">
            <button
              v-for="product in rackCandidates"
              :key="product.id"
              type="button"
              class="studio-rack-item"
              :class="{ 'is-active': slotMap[activeSlot] && slotMap[activeSlot].id === product.id }"
              @click="selectProductForSlot(product)"
            >
              <span class="studio-rack-thumb-wrap">
                <img
                  class="studio-rack-thumb"
                  :src="imageSrc(product, '480')"
                  alt=""
                  width="160"
                  height="200"
                  loading="lazy"
                >
                <span
                  v-if="slotMap[activeSlot] && slotMap[activeSlot].id === product.id"
                  class="studio-rack-badge"
                >
                  On Table
                </span>
              </span>
              <span class="studio-rack-item-name">{{ product.name }}</span>
              <span class="studio-rack-item-meta">
                <span>{{ product.collection }}</span>
                <span>{{ formatPrice(product.price) }}</span>
              </span>
            </button>
          </div>

          <div class="studio-manifest">
            <ul class="studio-manifest-list">
              <li v-for="product in activeProducts" :key="product.id" class="studio-manifest-row">
                <router-link :to="'/product/' + product.id" class="studio-manifest-name">
                  {{ product.name }}
                </router-link>
                <span class="studio-manifest-price">{{ formatPrice(product.price) }}</span>
                <select
                  class="studio-manifest-size"
                  :aria-label="'Size for ' + product.name"
                  :value="getSelectedSize(product)"
                  @change="setSelectedSize(product.id, $event.target.value)"
                >
                  <option v-for="size in product.sizes" :key="size" :value="size">{{ size }}</option>
                </select>
              </li>
            </ul>

            <div class="studio-manifest-total">
              <span>Full Look ({{ availableProducts.length }} pieces)</span>
              <strong>{{ formatPrice(totalPrice) }}</strong>
            </div>

            <button
              type="button"
              class="button studio-add-look"
              :disabled="availableProducts.length === 0"
              @click="addFullLook"
            >
              Add Full Look to Bag
            </button>
          </div>
        </aside>
      </div>
    </div>
  `
};
