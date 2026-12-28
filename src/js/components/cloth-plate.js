import '../../css/cloth-plate.css';
import { hasFinePointer, prefersReducedMotion } from '../motion.js';
import ProductImage from './product-image.js';

// Wraps a standard <product-image> campaign plate and upgrades it lazily on desktop hover
// with our WebGL2 Liquid-Cloth Ripple & Silver-to-Colour Dispersion shader.
// Zero WebGL contexts created on initial load; context releases automatically when scrolled away.
export default {
  name: 'ClothPlate',
  components: {
    ProductImage
  },
  props: {
    alt: {
      type: String,
      default: ''
    },
    height: {
      type: Number,
      default: 900
    },
    loading: {
      type: String,
      default: 'lazy'
    },
    sizes: {
      type: String,
      default: '(max-width: 768px) 100vw, 50vw'
    },
    src: {
      type: String,
      required: true
    },
    width: {
      type: Number,
      default: 1200
    },
    widths: {
      type: Array,
      default: function () {
        return [640, 1200];
      }
    }
  },
  data: function () {
    return {
      engine: null,
      isEngaged: false,
      isHovered: false,
      isReady: false,
      loadingEngine: false,
      observer: null
    };
  },
  mounted: function () {
    if (typeof IntersectionObserver === 'function' && this.$refs.host) {
      this.observer = new IntersectionObserver(
        function (entries) {
          var visible = entries.some(function (entry) {
            return entry.isIntersecting;
          });

          if (!visible && this.engine) {
            this.teardownEngine();
          }
        }.bind(this),
        { rootMargin: '240px 0px' }
      );
      this.observer.observe(this.$refs.host);
    }
  },
  beforeUnmount: function () {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    this.teardownEngine();
  },
  methods: {
    initEngine: function (nx, ny) {
      if (this.engine || this.loadingEngine || !hasFinePointer() || prefersReducedMotion()) {
        return;
      }

      this.loadingEngine = true;
      this.isEngaged = true;

      import('../webgl/cloth-plate.js')
        .then(
          function (mod) {
            this.loadingEngine = false;

            if (!this.$refs || !this.$refs.canvas) {
              return;
            }

            var base = import.meta.env.BASE_URL;
            var largest = this.widths[this.widths.length - 1] || 1200;
            var bwUrl = base + this.src + '-' + largest + '.webp';
            var colorUrl = base + this.src + '-c.webp';

            this.engine = mod.createClothPlateEngine(
              this.$refs.canvas,
              bwUrl,
              colorUrl,
              function () {
                this.isReady = true;
              }.bind(this)
            );

            if (this.engine && this.isHovered) {
              this.engine.setHover(true, nx, ny);
            }
          }.bind(this)
        )
        .catch(
          function () {
            this.loadingEngine = false;
          }.bind(this)
        );
    },
    onPointerEnter: function (event) {
      if (event.pointerType !== 'mouse' || !hasFinePointer() || prefersReducedMotion()) {
        return;
      }

      this.isHovered = true;
      var coords = this.relativeCoords(event);

      if (this.engine) {
        this.engine.setHover(true, coords.x, coords.y);
      } else {
        this.initEngine(coords.x, coords.y);
      }
    },
    onPointerLeave: function () {
      this.isHovered = false;

      if (this.engine) {
        this.engine.setHover(false);
      }
    },
    onPointerMove: function (event) {
      if (!this.isHovered || !this.engine || event.pointerType !== 'mouse') {
        return;
      }

      var coords = this.relativeCoords(event);

      this.engine.setHover(true, coords.x, coords.y);
    },
    relativeCoords: function (event) {
      var rect = this.$refs.host ? this.$refs.host.getBoundingClientRect() : null;

      if (!rect || rect.width <= 0 || rect.height <= 0) {
        return { x: 0.5, y: 0.5 };
      }

      return {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height
      };
    },
    teardownEngine: function () {
      if (this.engine) {
        this.engine.destroy();
        this.engine = null;
      }

      this.isReady = false;
      this.isEngaged = false;
    }
  },
  template: `
    <div
      ref="host"
      class="cloth-plate"
      :class="{ 'is-webgl-live': isReady }"
      @pointerenter="onPointerEnter"
      @pointermove="onPointerMove"
      @pointerleave="onPointerLeave"
    >
      <product-image
        :src="src"
        :alt="alt"
        :widths="widths"
        :width="width"
        :height="height"
        :loading="loading"
        :sizes="sizes"
      ></product-image>
      <canvas
        v-if="isEngaged"
        ref="canvas"
        class="cloth-canvas"
        :class="{ 'is-ready': isReady }"
        aria-hidden="true"
      ></canvas>
    </div>
  `
};
