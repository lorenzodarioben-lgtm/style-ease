import '../../css/optical-loupe.css';
import { formatPrice } from '../utils/catalog-utils.js';
import { buildProductStudioRoute } from '../utils/studio.js';
import { playPeel, playTick } from '../utils/sound.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export default {
  name: 'StudioLightbox',
  emits: ['close'],
  props: {
    initialColour: {
      type: Boolean,
      default: false
    },
    isOpen: {
      type: Boolean,
      default: false
    },
    items: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    return {
      activeIndex: 0,
      bladeDragging: false,
      lastDragX: 0,
      lastDragY: 0,
      panDragging: false,
      panX: 0,
      panY: 0,
      peel: this.initialColour ? 100 : 0,
      returnFocusEl: null,
      zoom: 1
    };
  },
  computed: {
    activeProduct: function () {
      return this.items[this.activeIndex] || this.items[0] || null;
    },
    plateTransform: function () {
      return (
        'translate3d(' +
        this.panX.toFixed(1) +
        'px, ' +
        this.panY.toFixed(1) +
        'px, 0) scale(' +
        this.zoom +
        ')'
      );
    },
    studioRoute: function () {
      return buildProductStudioRoute(this.activeProduct);
    }
  },
  watch: {
    isOpen: function (open) {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('lightbox-is-open', open);
      }

      if (open) {
        this.returnFocusEl = typeof document !== 'undefined' ? document.activeElement : null;
        this.activeIndex = 0;
        this.zoom = 1;
        this.panX = 0;
        this.panY = 0;
        this.peel = this.initialColour ? 100 : 48;
        this.$nextTick(
          function () {
            var closeBtn = this.$refs && this.$refs.closeBtn;

            if (closeBtn && typeof closeBtn.focus === 'function') {
              closeBtn.focus();
            }
          }.bind(this)
        );
      } else {
        this.stopDrag();
        if (this.returnFocusEl && typeof this.returnFocusEl.focus === 'function') {
          var target = this.returnFocusEl;

          this.returnFocusEl = null;
          this.$nextTick(function () {
            target.focus();
          });
        }
      }
    }
  },
  beforeUnmount: function () {
    this.stopDrag();

    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('lightbox-is-open');
    }
  },
  methods: {
    close: function () {
      this.$emit('close');
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    imageSrc: function (product, suffix) {
      return import.meta.env.BASE_URL + product.image + '-' + suffix + '.webp';
    },
    navigate: function (delta) {
      if (this.items.length < 2) {
        return;
      }

      playTick(1.05);
      this.activeIndex = (this.activeIndex + delta + this.items.length) % this.items.length;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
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
    onKeydown: function (event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      } else if (event.key === 'ArrowLeft' && event.target.getAttribute('role') !== 'slider') {
        event.preventDefault();
        this.navigate(-1);
      } else if (event.key === 'ArrowRight' && event.target.getAttribute('role') !== 'slider') {
        event.preventDefault();
        this.navigate(1);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        this.setZoom(2.5);
      } else if (event.key === '-' || event.key === '0') {
        event.preventDefault();
        this.setZoom(1);
      }
    },
    onPointerMove: function (event) {
      var vp = this.$refs && this.$refs.viewport;

      if (!vp) {
        return;
      }

      var rect = vp.getBoundingClientRect();

      if (this.bladeDragging && rect.width > 0) {
        var pct = ((event.clientX - rect.left) / rect.width) * 100;
        var speed = Math.min(1, Math.abs(event.clientX - this.lastDragX) / 28);

        this.lastDragX = event.clientX;
        this.peel = clamp(Math.round(pct * 10) / 10, 0, 100);

        if (speed > 0.14) {
          playPeel(speed);
        }
        return;
      }

      if (this.panDragging && this.zoom > 1) {
        var dx = event.clientX - this.lastDragX;
        var dy = event.clientY - this.lastDragY;
        var maxPanX = (rect.width * (this.zoom - 1)) / 2;
        var maxPanY = (rect.height * (this.zoom - 1)) / 2;

        this.panX = clamp(this.panX + dx, -maxPanX, maxPanX);
        this.panY = clamp(this.panY + dy, -maxPanY, maxPanY);
        this.lastDragX = event.clientX;
        this.lastDragY = event.clientY;
      }
    },
    onViewportClick: function () {
      if (this.zoom === 1) {
        this.setZoom(2.5);
      }
    },
    selectIndex: function (idx) {
      playTick(1.05);
      this.activeIndex = idx;
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    },
    setPeel: function (val) {
      playTick(1.05);
      this.peel = val;
    },
    setZoom: function (nextZoom) {
      playTick(nextZoom > 1 ? 1.15 : 0.95);
      this.zoom = nextZoom;

      if (nextZoom <= 1) {
        this.panX = 0;
        this.panY = 0;
      }
    },
    startBladeDrag: function (event) {
      if (event.button && event.button !== 0) {
        return;
      }

      this.bladeDragging = true;
      this.lastDragX = event.clientX;
      window.addEventListener('pointermove', this.onPointerMove);
      window.addEventListener('pointerup', this.stopDrag);
      window.addEventListener('pointercancel', this.stopDrag);
    },
    startPanDrag: function (event) {
      if (this.zoom <= 1 || (event.button && event.button !== 0)) {
        return;
      }

      this.panDragging = true;
      this.lastDragX = event.clientX;
      this.lastDragY = event.clientY;
      window.addEventListener('pointermove', this.onPointerMove);
      window.addEventListener('pointerup', this.stopDrag);
      window.addEventListener('pointercancel', this.stopDrag);
    },
    stopDrag: function () {
      this.bladeDragging = false;
      this.panDragging = false;
      window.removeEventListener('pointermove', this.onPointerMove);
      window.removeEventListener('pointerup', this.stopDrag);
      window.removeEventListener('pointercancel', this.stopDrag);
    },
    toggleZoom: function () {
      this.setZoom(this.zoom > 1 ? 1 : 2.5);
    }
  },
  template: `
    <div
      v-if="isOpen && activeProduct"
      class="lightbox-overlay"
      role="dialog"
      aria-modal="true"
      :aria-label="'Studio inspection lightbox: ' + activeProduct.name"
      @keydown="onKeydown"
    >
      <div class="lightbox-head">
        <div class="lightbox-title-group">
          <h2 class="lightbox-title">{{ activeProduct.name }}</h2>
          <span class="lightbox-sub">
            {{ activeProduct.weight || activeProduct.material }} · {{ formatPrice(activeProduct.price) }}
          </span>
        </div>

        <div class="lightbox-controls">
          <button
            type="button"
            class="lightbox-pill"
            :class="{ active: peel === 0 }"
            @click="setPeel(0)"
          >
            B&amp;W
          </button>
          <button
            type="button"
            class="lightbox-pill"
            :class="{ active: peel > 0 && peel < 100 }"
            @click="setPeel(48)"
          >
            Split
          </button>
          <button
            type="button"
            class="lightbox-pill"
            :class="{ active: peel === 100 }"
            @click="setPeel(100)"
          >
            Colour
          </button>
          <button
            type="button"
            class="lightbox-pill"
            :class="{ active: zoom > 1 }"
            :aria-pressed="String(zoom > 1)"
            @click="toggleZoom"
          >
            {{ zoom > 1 ? '1× Fit' : '2.5× Zoom' }}
          </button>
          <button
            ref="closeBtn"
            type="button"
            class="lightbox-close"
            aria-label="Close studio lightbox"
            @click="close"
          >
            <span class="cross" aria-hidden="true"></span>
          </button>
        </div>
      </div>

      <div class="lightbox-stage-wrap">
        <button
          v-if="items.length > 1"
          type="button"
          class="lightbox-nav"
          aria-label="Previous piece"
          @click="navigate(-1)"
        >
          ‹
        </button>
        <span v-else aria-hidden="true"></span>

        <div
          ref="viewport"
          class="lightbox-viewport"
          :class="{ 'is-zoomed': zoom > 1, 'is-panning': panDragging }"
          :style="{ '--lb-peel': peel + '%' }"
          @click="onViewportClick"
          @pointerdown="startPanDrag"
        >
          <div class="lightbox-plate" :style="{ transform: plateTransform }">
            <img :src="imageSrc(activeProduct, '960')" :alt="activeProduct.name" width="960" height="1200">
          </div>
          <div class="lightbox-plate is-colour" :style="{ transform: plateTransform }" aria-hidden="true">
            <img :src="imageSrc(activeProduct, 'c')" alt="" width="720" height="900">
          </div>

          <div v-if="zoom === 1" class="lightbox-blade">
            <button
              type="button"
              class="lightbox-blade-handle"
              role="slider"
              :aria-label="'Peel monochrome to colour for ' + activeProduct.name"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="Math.round(peel)"
              @click.stop
              @pointerdown.stop="startBladeDrag"
              @keydown="onBladeKeydown"
            >
              ‹ › {{ Math.round(peel) }}%
            </button>
          </div>
        </div>

        <button
          v-if="items.length > 1"
          type="button"
          class="lightbox-nav"
          aria-label="Next piece"
          @click="navigate(1)"
        >
          ›
        </button>
        <span v-else aria-hidden="true"></span>
      </div>

      <div class="lightbox-foot">
        <div class="lightbox-thumbs" role="group" aria-label="Companion pieces">
          <button
            v-for="(piece, idx) in items"
            :key="piece.id"
            type="button"
            class="lightbox-thumb"
            :class="{ active: idx === activeIndex }"
            :aria-label="'Inspect ' + piece.name"
            :aria-pressed="String(idx === activeIndex)"
            @click="selectIndex(idx)"
          >
            <img :src="imageSrc(piece, '480')" alt="" width="44" height="54">
          </button>
        </div>

        <div class="lightbox-foot-actions">
          <router-link
            v-if="activeIndex > 0"
            :to="'/product/' + activeProduct.id"
            class="text-button"
            @click="close"
          >
            View {{ activeProduct.name }}
          </router-link>
          <router-link :to="studioRoute" class="text-button" @click="close">
            Style in Studio
          </router-link>
        </div>
      </div>
    </div>
  `
};
