import { hasFinePointer } from '../motion.js';

const FALLBACK_IMAGE =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 5"%3E%3Crect width="4" height="5" fill="%23141414"/%3E%3Cpath d="M0 5L4 0v5z" fill="%23222"/%3E%3C/svg%3E';
const IMAGE_ASPECT_RATIO = 5 / 4;
const LOCAL_PREFIX = 'img/';
// Photographs already seen on this visit appear at once instead of fading in again.
const seenPhotos = new Set();

function isLocalImage(source) {
  return typeof source === 'string' && source.indexOf(LOCAL_PREFIX) === 0;
}

function localImage(source, suffix, format) {
  return import.meta.env.BASE_URL + source + '-' + suffix + '.' + format;
}

function localSourceSet(source, widths, format) {
  return widths
    .map(function (width) {
      return localImage(source, width, format) + ' ' + width + 'w';
    })
    .join(', ');
}

function addImageWidth(source, width) {
  if (typeof source !== 'string' || !source) {
    return FALLBACK_IMAGE;
  }

  return (
    source +
    (source.indexOf('?') > -1 ? '&' : '?') +
    'auto=format&fit=crop&w=' +
    width +
    '&h=' +
    Math.round(width * IMAGE_ASPECT_RATIO)
  );
}

export default {
  name: 'ProductImage',
  props: {
    alt: {
      type: String,
      default: ''
    },
    // Shows the original colour photograph over the black-and-white one.
    colour: {
      type: Boolean,
      default: false
    },
    fetchPriority: {
      type: String,
      default: 'auto'
    },
    height: {
      type: Number,
      default: 1200
    },
    imageClass: {
      type: String,
      default: ''
    },
    // Opens the colour from the pointer in a widening circle. Used on the product page.
    iris: {
      type: Boolean,
      default: false
    },
    loading: {
      type: String,
      default: 'lazy'
    },
    // Whether the photograph turns to colour under a pointer or keyboard focus.
    reveal: {
      type: Boolean,
      default: true
    },
    sizes: {
      type: String,
      default: '(max-width: 480px) 100vw, (max-width: 768px) 50vw, 33vw'
    },
    src: {
      type: String,
      default: ''
    },
    width: {
      type: Number,
      default: 960
    },
    widths: {
      type: Array,
      default: function () {
        return [480, 960];
      }
    }
  },
  data: function () {
    return {
      hasError: false,
      isColourReady: false,
      isColourRequested: this.colour,
      isLit: false,
      isShown: this.loading !== 'lazy' || seenPhotos.has(this.src)
    };
  },
  computed: {
    avifSourceSet: function () {
      return !this.hasError && isLocalImage(this.src)
        ? localSourceSet(this.src, this.widths, 'avif')
        : '';
    },
    colourSources: function () {
      return isLocalImage(this.src) && !this.hasError
        ? { avif: localImage(this.src, 'c', 'avif'), webp: localImage(this.src, 'c', 'webp') }
        : null;
    },
    imageSource: function () {
      if (this.hasError) {
        return FALLBACK_IMAGE;
      }

      return isLocalImage(this.src)
        ? localImage(this.src, this.widths[this.widths.length - 1], 'webp')
        : addImageWidth(this.src, 900);
    },
    imageSourceSet: function () {
      if (this.hasError) {
        return undefined;
      }

      if (isLocalImage(this.src)) {
        return localSourceSet(this.src, this.widths, 'webp');
      }

      return (
        addImageWidth(this.src, 480) +
        ' 480w, ' +
        addImageWidth(this.src, 900) +
        ' 900w, ' +
        addImageWidth(this.src, 1440) +
        ' 1440w'
      );
    },
    showsColour: function () {
      return this.isColourReady && (this.colour || this.isLit);
    }
  },
  watch: {
    colour: function (isOn) {
      this.isColourRequested = this.isColourRequested || isOn;
    },
    src: function () {
      this.hasError = false;
      this.isColourReady = false;
      this.isColourRequested = this.colour;
    }
  },
  mounted: function () {
    if (!this.reveal) {
      return;
    }

    // The whole card lights its photograph, including the name and the buttons on it.
    this.host = this.$el.closest('[data-card]') || this.$el.closest('a') || this.$el;
    this.host.addEventListener('pointerenter', this.light);
    this.host.addEventListener('pointerleave', this.dim);
    this.host.addEventListener('focusin', this.lightForKeyboard);
    this.host.addEventListener('focusout', this.dim);

    if (!hasFinePointer() && !this.iris && typeof IntersectionObserver === 'function') {
      this.watchCentre();
    }
  },
  beforeUnmount: function () {
    if (this.centreObserver) {
      this.centreObserver.disconnect();
    }

    if (this.host) {
      this.host.removeEventListener('pointerenter', this.light);
      this.host.removeEventListener('pointerleave', this.dim);
      this.host.removeEventListener('focusin', this.lightForKeyboard);
      this.host.removeEventListener('focusout', this.dim);
    }
  },
  methods: {
    light: function (event) {
      if (event.pointerType !== 'mouse') {
        return;
      }

      this.placeIris(event);
      this.isColourRequested = true;
      this.isLit = true;
    },
    lightForKeyboard: function (event) {
      if (event.target.matches(':focus-visible')) {
        this.isColourRequested = true;
        this.isLit = true;
      }
    },
    dim: function (event) {
      if (event.type === 'pointerleave' && event.pointerType !== 'mouse') {
        return;
      }

      this.placeIris(event);
      this.isLit = false;
    },
    placeIris: function (event) {
      if (!this.iris || event.clientX === undefined) {
        return;
      }

      var box = this.$el.getBoundingClientRect();
      var photo = this.$refs.colourPhoto;
      // A closed circle moves to the pointer at once, so it opens there. One still closing glides.
      var isClosed =
        photo && !this.showsColour && !(photo.getAnimations && photo.getAnimations().length);

      if (isClosed) {
        photo.style.transition = 'none';
      }

      this.$el.style.setProperty('--iris-x', event.clientX - box.left + 'px');
      this.$el.style.setProperty('--iris-y', event.clientY - box.top + 'px');

      if (isClosed) {
        getComputedStyle(photo).clipPath;
        photo.style.transition = '';
      }
    },
    // Without a pointer, the photographs crossing the middle of the screen come into colour.
    watchCentre: function () {
      if (navigator.connection && navigator.connection.saveData) {
        return;
      }

      this.centreObserver = new IntersectionObserver(
        function (entries) {
          this.isLit = entries[entries.length - 1].isIntersecting;
          this.isColourRequested = this.isColourRequested || this.isLit;
        }.bind(this),
        { rootMargin: '-42% -20% -42% -20%' }
      );
      this.centreObserver.observe(this.$el);
    },
    showPhoto: function () {
      seenPhotos.add(this.src);
      this.isShown = true;

      // One large photograph: have its colour ready before the pointer arrives.
      if (this.iris && hasFinePointer()) {
        this.isColourRequested = true;
      }
    },
    useFallback: function () {
      this.hasError = true;
      this.isShown = true;
    }
  },
  template: `
    <span class="photo" :class="{ 'has-iris': iris, 'is-lit': isLit, 'is-waiting': !isShown, 'shows-colour': showsColour }">
      <picture>
        <source v-if="avifSourceSet" type="image/avif" :srcset="avifSourceSet" :sizes="sizes">
        <img
          :sizes="sizes"
          :srcset="imageSourceSet"
          :alt="alt"
          :class="imageClass"
          :loading="loading"
          :fetchpriority="fetchPriority"
          decoding="async"
          :width="width"
          :height="height"
          :src="imageSource"
          @error="useFallback"
          @load="showPhoto"
        >
      </picture>
      <picture v-if="isColourRequested && colourSources" ref="colourPhoto" class="photo-colour" aria-hidden="true">
        <source type="image/avif" :srcset="colourSources.avif">
        <img :src="colourSources.webp" alt="" decoding="async" :width="width" :height="height" @load="isColourReady = true">
      </picture>
    </span>
  `
};

export { FALLBACK_IMAGE, addImageWidth };
