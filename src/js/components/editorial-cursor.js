import '../../css/editorial-cursor.css';
import { createFollower, hasFinePointer, prefersReducedMotion } from '../motion.js';

// Offset cleanly down-right so the native pointer remains completely crisp and unobstructed.
const OFFSET_X = 18;
const OFFSET_Y = 20;
const SUPPRESS_SELECTOR =
  'button, input, select, textarea, .pdp-media-controls, .archive-hud-top, .archive-dock, .garment-pin, .peel-handle';

export default {
  name: 'EditorialCursor',
  data: function () {
    return {
      enabled: false,
      label: '',
      visible: false
    };
  },
  watch: {
    '$route.fullPath': function () {
      this.hide();
    }
  },
  mounted: function () {
    if (typeof window === 'undefined' || !hasFinePointer() || prefersReducedMotion()) {
      return;
    }

    this.enabled = true;
    this.follower = createFollower(this.renderPosition, 16);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    window.addEventListener('scroll', this.hide, { passive: true });
    document.addEventListener('pointerleave', this.hide);
    window.addEventListener('blur', this.hide);
  },
  beforeUnmount: function () {
    if (this.follower) {
      this.follower.stop();
      this.follower = null;
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', this.onPointerMove);
      window.removeEventListener('pointerdown', this.onPointerDown);
      window.removeEventListener('scroll', this.hide);
      window.removeEventListener('blur', this.hide);
    }

    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerleave', this.hide);
    }
  },
  methods: {
    hide: function () {
      this.visible = false;
    },
    onPointerDown: function () {
      this.visible = false;
    },
    onPointerMove: function (event) {
      if (event.pointerType !== 'mouse') {
        this.hide();
        return;
      }

      var target = event.target;

      if (!target || typeof target.closest !== 'function') {
        this.hide();
        return;
      }

      if (target.closest(SUPPRESS_SELECTOR)) {
        this.hide();
        return;
      }

      var zone = target.closest('[data-cursor]');
      var nextLabel = zone ? zone.getAttribute('data-cursor') : '';

      if (!nextLabel) {
        this.hide();
        return;
      }

      var clampedX = Math.min(window.innerWidth - 116, event.clientX + OFFSET_X);
      var clampedY = Math.min(window.innerHeight - 40, event.clientY + OFFSET_Y);

      this.label = nextLabel;

      if (!this.visible) {
        this.visible = true;

        if (this.follower) {
          this.follower.jump(clampedX, clampedY);
        } else {
          this.renderPosition(clampedX, clampedY);
        }

        return;
      }

      if (this.follower) {
        this.follower.to(clampedX, clampedY);
      }
    },
    renderPosition: function (x, y) {
      var el = this.$refs && this.$refs.pill;

      if (el) {
        el.style.transform =
          'translate3d(' +
          x.toFixed(1) +
          'px, ' +
          y.toFixed(1) +
          'px, 0) scale(' +
          (this.visible ? '1' : '0.92') +
          ')';
      }
    }
  },
  template: `
    <div
      v-if="enabled"
      ref="pill"
      class="editorial-cursor"
      :class="{ 'is-visible': visible && label }"
      aria-hidden="true"
    >
      <span class="editorial-cursor-pip"></span>
      <span>{{ label }}</span>
    </div>
  `
};
