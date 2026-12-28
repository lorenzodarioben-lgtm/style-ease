import '../../css/lookbook.css';
import { colorSwatches, products } from '../data/catalog.js';
import { findCollectionByName } from '../data/collections.js';
import {
  createCartItem,
  formatPrice,
  getDefaultSize,
  getProductStock
} from '../utils/catalog-utils.js';
import { playConfirm, playPeel, playTick } from '../utils/sound.js';
import { buildStudioRoute } from '../utils/studio.js';

function clampPeel(value) {
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

function createSizesForSpread(spread) {
  var map = {};

  if (!spread || !Array.isArray(spread.pins)) {
    return map;
  }

  spread.pins.forEach(function (pin) {
    var product = products.find(function (item) {
      return item.id === pin.productId;
    });

    if (product) {
      map[pin.productId] = getDefaultSize(product);
    }
  });

  return map;
}

export default {
  name: 'LookbookSpread',
  emits: ['add-to-cart', 'add-look-to-cart'],
  props: {
    eager: {
      type: Boolean,
      default: false
    },
    headingTag: {
      type: String,
      default: 'h2'
    },
    peelOverride: {
      type: Number,
      default: null
    },
    showCapsuleLink: {
      type: Boolean,
      default: true
    },
    spread: {
      type: Object,
      required: true
    }
  },
  data: function () {
    return {
      activePin: '',
      colorSwatches: colorSwatches,
      isColourVisible: this.eager,
      isDragging: false,
      lastDragX: 0,
      observer: null,
      peel:
        typeof this.peelOverride === 'number'
          ? clampPeel(this.peelOverride)
          : typeof this.spread.defaultPeel === 'number'
            ? this.spread.defaultPeel
            : 44,
      sizeMap: createSizesForSpread(this.spread)
    };
  },
  computed: {
    capsuleSlug: function () {
      var rec = findCollectionByName(this.spread.capsule);

      return rec ? rec.slug : '';
    },
    resolvedPins: function () {
      return (this.spread.pins || [])
        .map(function (pin) {
          var product = products.find(function (item) {
            return item.id === pin.productId;
          });

          if (!product) {
            return null;
          }

          return Object.assign({}, pin, {
            available: getProductStock(product) > 0,
            defaultColor: product.colors[0] || '',
            product: product
          });
        })
        .filter(Boolean);
    },
    availablePins: function () {
      return this.resolvedPins.filter(function (pin) {
        return pin.available;
      });
    },
    studioRemixRoute: function () {
      return buildStudioRoute(
        this.resolvedPins.map(function (pin) {
          return pin.product.id;
        }),
        this.spread.title
      );
    },
    totalPrice: function () {
      return this.availablePins.reduce(function (sum, pin) {
        return sum + pin.product.price;
      }, 0);
    }
  },
  watch: {
    peelOverride: function (val) {
      if (typeof val === 'number') {
        this.peel = clampPeel(val);
      } else {
        this.peel = typeof this.spread.defaultPeel === 'number' ? this.spread.defaultPeel : 44;
      }
    },
    spread: function (nextSpread) {
      this.activePin = '';
      this.peel =
        typeof this.peelOverride === 'number'
          ? clampPeel(this.peelOverride)
          : typeof nextSpread.defaultPeel === 'number'
            ? nextSpread.defaultPeel
            : 44;
      this.sizeMap = createSizesForSpread(nextSpread);
    }
  },
  mounted: function () {
    if (this.isColourVisible || typeof IntersectionObserver !== 'function' || !this.$refs.stage) {
      this.isColourVisible = true;
      return;
    }

    this.observer = new IntersectionObserver(
      function (entries) {
        if (
          entries.some(function (entry) {
            return entry.isIntersecting;
          })
        ) {
          this.isColourVisible = true;

          if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
          }
        }
      }.bind(this),
      { rootMargin: '400px 0px' }
    );
    this.observer.observe(this.$refs.stage);
  },
  beforeUnmount: function () {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.stopGlobalDrag();
  },
  methods: {
    addFullLook: function () {
      var items = this.availablePins
        .map(
          function (pin) {
            var size = this.getSelectedSize(pin.product);

            return createCartItem(pin.product, size, pin.defaultColor, 1);
          }.bind(this)
        )
        .filter(Boolean);

      if (!items.length) {
        return;
      }

      playConfirm();
      this.$emit('add-look-to-cart', {
        items: items,
        title: 'Look ' + this.spread.number + ' — ' + this.spread.title
      });
    },
    addSinglePiece: function (pin) {
      if (!pin.available) {
        return;
      }

      var size = this.getSelectedSize(pin.product);
      var item = createCartItem(pin.product, size, pin.defaultColor, 1);

      if (item) {
        playConfirm();
        this.$emit('add-to-cart', item);
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    getSelectedSize: function (product) {
      return this.sizeMap[product.id] || getDefaultSize(product);
    },
    imageSourceSet: function (format) {
      var base = import.meta.env.BASE_URL;

      return this.spread.widths
        .map(
          function (width) {
            return base + this.spread.image + '-' + width + '.' + format + ' ' + width + 'w';
          }.bind(this)
        )
        .join(', ');
    },
    imageSrc: function (suffix, format) {
      return import.meta.env.BASE_URL + this.spread.image + '-' + suffix + '.' + format;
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
      this.peel = clampPeel(next);
      playTick(0.9 + (this.peel / 100) * 0.35);
    },
    onGlobalPointerMove: function (event) {
      if (!this.isDragging || !this.$refs.stage) {
        return;
      }

      var rect = this.$refs.stage.getBoundingClientRect();

      if (rect.width <= 0) {
        return;
      }

      var pct = ((event.clientX - rect.left) / rect.width) * 100;
      var speed = Math.min(1, Math.abs(event.clientX - this.lastDragX) / 28);

      this.lastDragX = event.clientX;
      this.peel = clampPeel(pct);

      if (speed > 0.12) {
        playPeel(speed);
      }
    },
    onGlobalPointerUp: function () {
      this.stopGlobalDrag();
    },
    setActivePin: function (pinNumber) {
      if (this.activePin !== pinNumber && pinNumber) {
        playTick(1.05);
      }

      this.activePin = pinNumber;
    },
    setSelectedSize: function (productId, size) {
      this.sizeMap[productId] = size;
    },
    startDrag: function (event) {
      if (event.target && event.target.closest && event.target.closest('.garment-pin')) {
        return;
      }

      if (event.button && event.button !== 0) {
        return;
      }

      if (!this.$refs.stage) {
        return;
      }

      var rect = this.$refs.stage.getBoundingClientRect();

      this.isDragging = true;
      this.lastDragX = event.clientX;

      if (rect.width > 0) {
        this.peel = clampPeel(((event.clientX - rect.left) / rect.width) * 100);
      }

      window.addEventListener('pointermove', this.onGlobalPointerMove);
      window.addEventListener('pointerup', this.onGlobalPointerUp);
      window.addEventListener('pointercancel', this.onGlobalPointerUp);
    },
    stopGlobalDrag: function () {
      this.isDragging = false;
      window.removeEventListener('pointermove', this.onGlobalPointerMove);
      window.removeEventListener('pointerup', this.onGlobalPointerUp);
      window.removeEventListener('pointercancel', this.onGlobalPointerUp);
    },
    swatchHex: function (colorName) {
      return this.colorSwatches[colorName] || '#767676';
    },
    thumbSrc: function (product) {
      return import.meta.env.BASE_URL + product.image + '-480.webp';
    }
  },
  template: `
    <article
      :id="'look-' + spread.id"
      class="lookbook-spread"
      :class="{ 'is-portrait': spread.aspect === 'portrait' }"
    >
      <div
        ref="stage"
        class="peel-stage"
        :class="{ 'is-dragging': isDragging }"
        :style="{ '--peel': peel + '%' }"
        data-cursor="Peel"
        @pointerdown="startDrag"
      >
        <picture class="peel-layer">
          <source type="image/avif" :srcset="imageSourceSet('avif')" sizes="(max-width: 960px) 100vw, 58vw">
          <img
            :src="imageSrc(spread.widths[spread.widths.length - 1], 'webp')"
            :srcset="imageSourceSet('webp')"
            sizes="(max-width: 960px) 100vw, 58vw"
            :alt="spread.title + ' — ' + spread.capsule + ' lookbook editorial plate'"
            :loading="eager ? 'eager' : 'lazy'"
            decoding="async"
            :width="spread.width"
            :height="spread.height"
          >
        </picture>

        <picture v-if="isColourVisible" class="peel-layer peel-colour" aria-hidden="true">
          <source type="image/avif" :srcset="imageSrc('c', 'avif')">
          <img
            :src="imageSrc('c', 'webp')"
            alt=""
            :loading="eager ? 'eager' : 'lazy'"
            decoding="async"
            :width="spread.width"
            :height="spread.height"
          >
        </picture>

        <span class="peel-badge peel-badge-left" aria-hidden="true">
          Colour · {{ Math.round(peel) }}%
        </span>
        <span class="peel-badge peel-badge-right" aria-hidden="true">Silver B&amp;W</span>

        <div class="peel-blade">
          <button
            type="button"
            class="peel-handle"
            role="slider"
            :aria-label="'Peel monochrome to colour for Look ' + spread.number + ': ' + spread.title"
            aria-valuemin="0"
            aria-valuemax="100"
            :aria-valuenow="Math.round(peel)"
            :aria-valuetext="Math.round(peel) + '% colour revealed'"
            @keydown="onBladeKeydown"
          >
            <span aria-hidden="true">‹ ›</span>
          </button>
        </div>

        <button
          v-for="pin in resolvedPins"
          :key="pin.number"
          type="button"
          class="garment-pin"
          :class="{ 'is-active': activePin === pin.number }"
          :style="{ left: pin.x + '%', top: pin.y + '%' }"
          :aria-label="'Highlight garment ' + pin.number + ': ' + pin.product.name"
          :aria-pressed="String(activePin === pin.number)"
          @pointerenter="setActivePin(pin.number)"
          @pointerleave="setActivePin('')"
          @focus="setActivePin(pin.number)"
          @click.stop="setActivePin(activePin === pin.number ? '' : pin.number)"
        >
          {{ pin.number }}
        </button>
      </div>

      <div class="lookbook-rail">
        <div class="lookbook-rail-head">
          <div class="lookbook-meta-row">
            <span class="lookbook-num">Look {{ spread.number }}</span>
            <router-link v-if="showCapsuleLink && capsuleSlug" :to="'/collections/' + capsuleSlug" class="text-button">
              {{ spread.capsule }}
            </router-link>
          </div>
          <component :is="headingTag" class="lookbook-spread-title">{{ spread.title }}</component>
          <p class="lookbook-caption">{{ spread.caption }}</p>
        </div>

        <ol class="look-items">
          <li
            v-for="pin in resolvedPins"
            :key="pin.productId"
            class="look-item-row"
            :class="{ 'is-active': activePin === pin.number }"
            @pointerenter="setActivePin(pin.number)"
            @pointerleave="setActivePin('')"
          >
            <span class="look-item-num">{{ pin.number }}</span>
            <router-link :to="'/product/' + pin.product.id" :aria-label="'View ' + pin.product.name">
              <img
                class="look-item-thumb"
                :src="thumbSrc(pin.product)"
                alt=""
                width="48"
                height="60"
                loading="lazy"
              >
            </router-link>
            <div class="look-item-copy">
              <router-link :to="'/product/' + pin.product.id" class="look-item-name">
                {{ pin.product.name }}
              </router-link>
              <span class="look-item-note">{{ pin.note }}</span>
              <span class="look-item-price">
                <span class="swatch-dot" :style="{ background: swatchHex(pin.defaultColor) }" aria-hidden="true"></span>
                <span>{{ pin.defaultColor }} · {{ formatPrice(pin.product.price) }}</span>
              </span>
            </div>
            <div class="look-item-controls">
              <template v-if="pin.available">
                <select
                  class="look-size-select"
                  :aria-label="'Size for ' + pin.product.name + ' in Look ' + spread.number"
                  :value="getSelectedSize(pin.product)"
                  @change="setSelectedSize(pin.product.id, $event.target.value)"
                >
                  <option v-for="size in pin.product.sizes" :key="size" :value="size">{{ size }}</option>
                </select>
                <button
                  type="button"
                  class="look-add-one"
                  :aria-label="'Add ' + pin.product.name + ' to bag'"
                  @click="addSinglePiece(pin)"
                >
                  + Add
                </button>
              </template>
              <span v-else class="look-sold-out">Sold out</span>
            </div>
          </li>
        </ol>

        <div class="look-summary">
          <div class="look-total-row">
            <span class="look-total-label">
              Full Look ({{ availablePins.length }} of {{ resolvedPins.length }} available)
            </span>
            <span class="look-total-value">{{ formatPrice(totalPrice) }}</span>
          </div>
          <div class="look-actions">
            <button
              type="button"
              class="button look-add-all"
              :disabled="availablePins.length === 0"
              @click="addFullLook"
            >
              Add Full Look to Bag
            </button>
            <router-link :to="studioRemixRoute" class="text-button">
              Open in Studio
            </router-link>
            <router-link v-if="showCapsuleLink && capsuleSlug" :to="'/collections/' + capsuleSlug" class="text-button">
              Explore {{ spread.capsule }}
            </router-link>
          </div>
        </div>
      </div>
    </article>
  `
};
