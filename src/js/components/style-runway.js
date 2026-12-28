import '../../css/runway.css';
import { hasFinePointer, prefersReducedMotion } from '../motion.js';
import { formatPrice } from '../utils/catalog-utils.js';
import ProductImage from './product-image.js';

const CLICK_SLOP_PX = 6;
const FRICTION_PER_MS = 0.0042;

// A curved row of photographs. It is an ordinary sideways scroller underneath, so touch, trackpad
// and keyboard all work as usual, and a mouse can also throw it.
export default {
  name: 'StyleRunway',
  components: {
    ProductImage
  },
  props: {
    products: {
      type: Array,
      default: function () {
        return [];
      }
    },
    sectionId: {
      type: String,
      default: 'style-runway-title'
    },
    title: {
      type: String,
      default: ''
    }
  },
  data: function () {
    return {
      isDragging: false,
      lastScrollLeft: 0,
      lastScrollTime: 0,
      skew: 0,
      skewFrame: 0
    };
  },
  mounted: function () {
    this.centreCard(Math.min(2, this.products.length - 1), 'instant');
    if (this.$refs.track) {
      this.lastScrollLeft = this.$refs.track.scrollLeft;
    }
  },
  beforeUnmount: function () {
    cancelAnimationFrame(this.glideFrame);
    cancelAnimationFrame(this.skewFrame);
    this.letGo();
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    centreCard: function (index, behavior) {
      var track = this.$refs.track;
      var card = track && track.children[index];

      if (card && typeof track.scrollTo === 'function') {
        track.scrollTo({
          behavior: behavior,
          left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2
        });
      }
    },
    step: function (direction) {
      var track = this.$refs.track;
      var middle = track.scrollLeft + track.clientWidth / 2;
      var cards = Array.from(track.children);
      var current = cards.findIndex(function (card) {
        return card.offsetLeft + card.offsetWidth > middle;
      });

      cancelAnimationFrame(this.glideFrame);
      this.isDragging = false;
      this.centreCard(
        Math.max(
          0,
          Math.min(cards.length - 1, (current < 0 ? cards.length - 1 : current) + direction)
        ),
        prefersReducedMotion() ? 'instant' : 'smooth'
      );
    },
    grab: function (event) {
      if (event.pointerType !== 'mouse' || event.button !== 0 || !hasFinePointer()) {
        return;
      }

      cancelAnimationFrame(this.glideFrame);
      this.hold = {
        moved: 0,
        scroll: this.$refs.track.scrollLeft,
        speed: 0,
        time: event.timeStamp,
        x: event.clientX,
        startX: event.clientX
      };
      window.addEventListener('pointermove', this.drag);
      window.addEventListener('pointerup', this.release);
      window.addEventListener('pointercancel', this.release);
    },
    drag: function (event) {
      var hold = this.hold;
      var elapsed = Math.max(1, event.timeStamp - hold.time);

      hold.speed = hold.speed * 0.6 + ((hold.x - event.clientX) / elapsed) * 0.4;
      hold.x = event.clientX;
      hold.time = event.timeStamp;
      hold.moved = Math.max(hold.moved, Math.abs(event.clientX - hold.startX));

      if (hold.moved > CLICK_SLOP_PX) {
        this.isDragging = true;
        this.$refs.track.scrollLeft = hold.scroll + hold.startX - event.clientX;
      }
    },
    letGo: function () {
      window.removeEventListener('pointermove', this.drag);
      window.removeEventListener('pointerup', this.release);
      window.removeEventListener('pointercancel', this.release);
    },
    release: function (event) {
      this.letGo();

      if (!this.isDragging) {
        return;
      }

      var isStill = event.timeStamp - this.hold.time > 80;

      this.glide(isStill || prefersReducedMotion() ? 0 : this.hold.speed);
    },
    // Coasts to a stop, then lets the browser's own snapping take over.
    glide: function (speed) {
      var track = this.$refs.track;
      var last = performance.now();
      var position = track.scrollLeft;
      var step = function (now) {
        var elapsed = Math.min(64, now - last);

        last = now;
        position += speed * elapsed;
        speed *= Math.exp(-FRICTION_PER_MS * elapsed);
        track.scrollLeft = position;

        if (Math.abs(speed) > 0.12) {
          this.glideFrame = requestAnimationFrame(step);
          return;
        }

        this.isDragging = false;
        this.step(0);
      }.bind(this);

      this.glideFrame = requestAnimationFrame(step);
    },
    applySkew: function (value) {
      var track = this.$refs.track;

      if (track) {
        track.style.setProperty('--runway-skew', value.toFixed(2) + 'deg');
      }
    },
    onTrackScroll: function () {
      if (prefersReducedMotion() || !this.$refs.track) {
        return;
      }

      var now = performance.now();
      var left = this.$refs.track.scrollLeft;
      var dt = Math.max(8, now - (this.lastScrollTime || now - 16));
      var velocity = (left - this.lastScrollLeft) / dt;

      this.lastScrollLeft = left;
      this.lastScrollTime = now;
      this.skew = Math.max(-0.7, Math.min(0.7, this.skew * 0.78 - velocity * 0.22));
      this.applySkew(this.skew);

      if (!this.skewFrame) {
        var settle = function () {
          this.skew *= 0.88;

          if (Math.abs(this.skew) < 0.02) {
            this.skew = 0;
            this.applySkew(0);
            this.skewFrame = 0;
            return;
          }

          this.applySkew(this.skew);
          this.skewFrame = requestAnimationFrame(settle);
        }.bind(this);

        this.skewFrame = requestAnimationFrame(settle);
      }
    },
    stopClickAfterDrag: function (event) {
      if (this.hold && this.hold.moved > CLICK_SLOP_PX) {
        event.preventDefault();
        event.stopPropagation();
        this.hold.moved = 0;
      }
    }
  },
  template: `
    <section v-if="products.length" class="runway" :aria-labelledby="sectionId">
      <div class="runway-heading">
        <h2 :id="sectionId" class="section-title">{{ title }}</h2>
        <router-link to="/products" class="text-button">View all styles</router-link>
        <div class="runway-buttons">
          <button type="button" aria-label="Previous styles" @click="step(-1)"><span class="arrow is-back" aria-hidden="true"></span></button>
          <button type="button" aria-label="Next styles" @click="step(1)"><span class="arrow" aria-hidden="true"></span></button>
        </div>
      </div>
      <ul
        ref="track"
        class="runway-track"
        :class="{ 'is-dragging': isDragging }"
        data-scroller
        data-cursor="Drag"
        @pointerdown="grab"
        @scroll.passive="onTrackScroll"
        @dragstart.prevent
        @click.capture="stopClickAfterDrag"
      >
        <li v-for="product in products" :key="product.id" class="runway-item">
          <router-link :to="'/product/' + product.id" class="runway-card">
            <product-image
              :src="product.image"
              alt=""
              :data-photo="product.id"
              sizes="(max-width: 768px) 70vw, 27vw"
            ></product-image>
            <span class="card-name">{{ product.name }}</span>
            <span class="card-price">{{ formatPrice(product.price) }}</span>
          </router-link>
        </li>
      </ul>
    </section>
  `
};
