import '../../css/product.css';
import {
  createCartItem,
  createEmptyReview,
  createSelectedCartItem,
  findProductById,
  formatPrice,
  getCartProductQuantity,
  getCartItemVariantKey,
  getDefaultSize,
  getFitFeedbackSummary,
  getProductStock,
  getReviewSummary,
  parseProductId,
  readReviews,
  saveReviews,
  sortReviews
} from '../utils/catalog-utils.js';
import { colorSwatches, products } from '../data/catalog.js';
import { findCollectionByName } from '../data/collections.js';
import { getMaterialForProduct } from '../data/materials.js';
import {
  FIT_SCALE,
  formatMeasure,
  getMeasurementTable,
  recommendSize,
  supportsFitFinder
} from '../data/sizing.js';
import { setMeasurementUnit, userPreferences } from '../utils/commerce.js';
import { buildProductStudioRoute } from '../utils/studio.js';
import { createFollower, hasFinePointer, prefersReducedMotion } from '../motion.js';
import { playTick } from '../utils/sound.js';
import { closeDialog } from '../dialog.js';
import HeartButton from '../components/heart-button.js';
import StudioLightbox from '../components/optical-loupe.js';
import RecentlyViewed from '../components/recently-viewed.js';
import ProductImage from '../components/product-image.js';

// Care advice follows the material. One washing instruction for boots and knitwear would be wrong.
const CARE_RULES = [
  {
    material: /leather|calfskin|metal|steel|glass|acetate/i,
    advice: 'Wipe clean with a soft, dry cloth.'
  },
  {
    material: /nylon|synthetic|ripstop|canvas/i,
    advice: 'Wipe clean with a damp cloth and air dry.'
  },
  {
    material: /wool|cashmere|merino/i,
    advice: 'Hand wash cool, or dry clean. Dry flat, away from heat.'
  }
];
const ADDED_MESSAGE_MS = 1800;
const DEFAULT_CARE = 'Machine wash cold with similar colours. Hang to dry.';

export default {
  name: 'ProductDetailPage',
  components: {
    HeartButton,
    ProductImage,
    RecentlyViewed,
    StudioLightbox
  },
  emits: [
    'add-to-cart',
    'add-to-wishlist',
    'remove-from-wishlist',
    'toggle-comparison',
    'view-product'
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
    recentlyViewed: {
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
      fitHeightCm: 176,
      fitPreference: 'standard',
      fitScale: FIT_SCALE,
      fitWeightKg: 70,
      isAdded: false,
      isLightboxOpen: false,
      loupeActive: false,
      loupeArmed: false,
      newReview: createEmptyReview(),
      preferences: userPreferences,
      previewRating: 0,
      product: null,
      reviewStatus: '',
      reviews: [],
      reviewSort: 'newest',
      selectedColor: '',
      selectedQuantity: 1,
      selectedSize: '',
      shareStatus: '',
      showCare: false,
      showShipping: false,
      showSizeGuide: false,
      showsColour: false,
      sizeGuideTrigger: null
    };
  },
  created: function () {
    this.loadProduct();
  },
  computed: {
    availableStock: function () {
      return this.product
        ? Math.max(
            0,
            getProductStock(this.product) - getCartProductQuantity(this.cart, this.product.id)
          )
        : 0;
    },
    bagState: function () {
      var id = this.product ? this.product.id : 0;

      return { id: id, quantity: id ? getCartProductQuantity(this.cart, id) : 0 };
    },
    careAdvice: function () {
      var material = this.product ? this.product.material : '';
      var rule = CARE_RULES.find(function (candidate) {
        return candidate.material.test(material);
      });

      return rule ? rule.advice : DEFAULT_CARE;
    },
    collectionEntry: function () {
      return this.product && this.product.collection
        ? findCollectionByName(this.product.collection) || null
        : null;
    },
    fitIndex: function () {
      return this.product && this.product.fit ? FIT_SCALE.indexOf(this.product.fit) : -1;
    },
    fitFeedbackSummary: function () {
      return getFitFeedbackSummary(this.reviews);
    },
    materialStudy: function () {
      return getMaterialForProduct(this.product);
    },
    fitRecommendation: function () {
      return this.product
        ? recommendSize(this.product, {
            heightCm: this.fitHeightCm,
            preference: this.fitPreference,
            weightKg: this.fitWeightKg
          })
        : null;
    },
    hasFitFinder: function () {
      return supportsFitFinder(this.product);
    },
    measurementTable: function () {
      return getMeasurementTable(this.product);
    },
    isWishlisted: function () {
      var product = this.product;
      var selectedVariant = product
        ? createSelectedCartItem(product, this.selectedSize, this.selectedColor)
        : null;

      return (
        Boolean(selectedVariant) &&
        this.wishlist.some(function (item) {
          return getCartItemVariantKey(item) === getCartItemVariantKey(selectedVariant);
        })
      );
    },
    isCompared: function () {
      var product = this.product;

      return (
        Boolean(product) &&
        this.comparison.some(function (item) {
          return item.id === product.id;
        })
      );
    },
    recentAlternatives: function () {
      var currentProductId = this.product && this.product.id;

      return this.recentlyViewed.filter(function (item) {
        return item.id !== currentProductId;
      });
    },
    styledWithProducts: function () {
      var product = this.product;

      if (!product || !Array.isArray(product.styledWith)) {
        return [];
      }

      return product.styledWith
        .map(function (id) {
          return findProductById(id);
        })
        .filter(Boolean);
    },
    lightboxItems: function () {
      return this.product ? [this.product].concat(this.styledWithProducts) : [];
    },
    studioRoute: function () {
      return buildProductStudioRoute(this.product);
    },
    relatedStyles: function () {
      var product = this.product;

      if (!product) {
        return [];
      }

      var styledIds = Array.isArray(product.styledWith) ? product.styledWith : [];
      var related = products.filter(function (candidate) {
        return (
          candidate.id !== product.id &&
          styledIds.indexOf(candidate.id) === -1 &&
          candidate.category === product.category
        );
      });
      var complementary = products.filter(function (candidate) {
        return (
          candidate.id !== product.id &&
          styledIds.indexOf(candidate.id) === -1 &&
          candidate.category !== product.category
        );
      });

      return related.concat(complementary).slice(0, 4);
    },
    orderedReviews: function () {
      return sortReviews(this.reviews, this.reviewSort);
    },
    reviewSummary: function () {
      return getReviewSummary(this.reviews);
    },
    quantityOptions: function () {
      return Array.from({ length: this.availableStock }, function (_, index) {
        return index + 1;
      });
    },
    reviewCharacterCount: function () {
      return String((this.newReview && this.newReview.comment) || '').length;
    },
    wishlistLabel: function () {
      return this.isWishlisted ? 'Remove from wishlist' : 'Add to wishlist';
    },
    comparisonLabel: function () {
      if (!this.product) {
        return 'Compare style';
      }

      return this.isCompared
        ? 'Remove from comparison: ' + this.product.name
        : 'Add to comparison: ' + this.product.name;
    },
    stockLabel: function () {
      return this.availableStock > 0
        ? this.availableStock + ' available in this demo'
        : 'Out of stock in this demo';
    },
    selectedVariantStatus: function () {
      var size = this.selectedSize || 'not selected';
      var color = this.selectedColor || 'not selected';

      return 'Selected size ' + size + ', colour ' + color + '.';
    }
  },
  mounted: function () {
    if (hasFinePointer() && !prefersReducedMotion()) {
      this.loupeFollower = createFollower(this.renderLoupe, 12);
    }
  },
  beforeUnmount: function () {
    clearTimeout(this.addedTimer);

    if (this.loupeFollower) {
      this.loupeFollower.stop();
      this.loupeFollower = null;
    }
  },
  watch: {
    // Confirms on the button itself, and only once the bag has really accepted the style.
    bagState: function (state, previous) {
      if (state.id === previous.id && state.quantity > previous.quantity) {
        clearTimeout(this.addedTimer);
        this.isAdded = true;
        this.addedTimer = setTimeout(
          function () {
            this.isAdded = false;
          }.bind(this),
          ADDED_MESSAGE_MS
        );
      }
    },
    '$route.params.id': function () {
      this.loadProduct();
    }
  },
  methods: {
    applyRecommendedSize: function () {
      if (this.fitRecommendation) {
        this.selectedSize = this.fitRecommendation.size;
        this.closeSizeGuide();
      }
    },
    formatMeasure: function (value) {
      return formatMeasure(value, this.preferences.unit);
    },
    setMeasureUnit: function (unit) {
      setMeasurementUnit(unit);
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    swatchHex: function (colorName) {
      return this.colorSwatches[colorName] || '#767676';
    },
    handleAddToCart: function () {
      if (!this.product) {
        return;
      }

      this.$emit(
        'add-to-cart',
        createCartItem(this.product, this.selectedSize, this.selectedColor, this.selectedQuantity)
      );
      this.selectedQuantity = 1;
    },
    loadProduct: function () {
      var productId = parseProductId(this.$route.params.id);
      var product = productId ? findProductById(productId) : null;

      this.product = product || null;
      this.isAdded = false;
      this.isLightboxOpen = false;
      this.loupeActive = false;
      this.loupeArmed = false;
      this.previewRating = 0;
      this.reviewStatus = '';
      this.showsColour = false;
      this.newReview = createEmptyReview();
      this.shareStatus = '';
      this.selectedQuantity = 1;

      if (!product) {
        this.reviews = [];
        this.selectedColor = '';
        this.selectedSize = '';
        return;
      }

      this.reviews = readReviews(product.id);
      this.selectedColor = product.colors[0] || '';
      this.selectedSize = getDefaultSize(product);
      this.$emit('view-product', product);
    },
    openLightbox: function () {
      playTick(1.1);
      this.loupeActive = false;
      this.isLightboxOpen = true;
    },
    closeLightbox: function () {
      this.isLightboxOpen = false;
    },
    toggleLoupe: function () {
      playTick(1.08);
      this.loupeArmed = !this.loupeArmed;

      if (!this.loupeArmed) {
        this.loupeActive = false;
      }
    },
    onPhotoClick: function (event) {
      if (event.target && event.target.closest && event.target.closest('.pdp-media-controls')) {
        return;
      }

      if (this.loupeArmed) {
        return;
      }

      this.openLightbox();
    },
    onPhotoPointerMove: function (event) {
      if (!this.loupeArmed || event.pointerType !== 'mouse') {
        return;
      }

      if (event.target && event.target.closest && event.target.closest('.pdp-media-controls')) {
        this.loupeActive = false;
        return;
      }

      var host = this.$refs && this.$refs.photoStage;

      if (!host) {
        return;
      }

      var rect = host.getBoundingClientRect();
      var x = event.clientX - rect.left;
      var y = event.clientY - rect.top;

      this.loupeActive = true;

      if (this.loupeFollower) {
        this.loupeFollower.to(x, y);
      } else {
        this.renderLoupe(x, y);
      }
    },
    onPhotoPointerLeave: function () {
      this.loupeActive = false;
    },
    renderLoupe: function (x, y) {
      var host = this.$refs && this.$refs.photoStage;
      var lens = this.$refs && this.$refs.loupeLens;

      if (!host || !lens || !this.product) {
        return;
      }

      var rect = host.getBoundingClientRect();

      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }

      var zoom = 2.5;
      var half = 108;
      var natRatio = 0.8;
      var boxRatio = rect.width / rect.height;
      var drawW = boxRatio > natRatio ? rect.width : rect.height * natRatio;
      var drawH = boxRatio > natRatio ? rect.width / natRatio : rect.height;
      var offX = (rect.width - drawW) * 0.5;
      var offY = (rect.height - drawH) * 0.5;
      var bgW = drawW * zoom;
      var bgH = drawH * zoom;
      var bgX = half - (x - offX) * zoom;
      var bgY = half - (y - offY) * zoom;
      var suffix = this.showsColour ? '-c.webp' : '-960.webp';
      var url = 'url("' + import.meta.env.BASE_URL + this.product.image + suffix + '")';

      lens.style.backgroundImage = url;
      lens.style.backgroundSize = bgW.toFixed(1) + 'px ' + bgH.toFixed(1) + 'px';
      lens.style.backgroundPosition = bgX.toFixed(1) + 'px ' + bgY.toFixed(1) + 'px';
      lens.style.transform =
        'translate3d(' + (x - half).toFixed(1) + 'px, ' + (y - half).toFixed(1) + 'px, 0)';
    },
    // Only a mouse can hover. A finger would leave the preview stuck on.
    previewStar: function (event, star) {
      if (event.pointerType === 'mouse') {
        this.previewRating = star;
      }
    },
    setRating: function (rating) {
      this.newReview.rating = rating;
      this.reviewStatus = 'Selected ' + rating + ' out of 5 stars.';
    },
    setSelectedColor: function (color) {
      this.selectedColor = color;
    },
    setSelectedSize: function (size) {
      this.selectedSize = size;
    },
    closeDialog: closeDialog,
    closeSizeGuide: function () {
      var trigger = this.sizeGuideTrigger;

      this.showSizeGuide = false;
      this.sizeGuideTrigger = null;

      if (trigger && typeof trigger.focus === 'function') {
        this.$nextTick(function () {
          trigger.focus();
        });
      }
    },
    copyProductLink: function () {
      var browserWindow = typeof window === 'undefined' ? null : window;
      var clipboard =
        typeof navigator !== 'undefined' && navigator.clipboard ? navigator.clipboard : null;

      if (!browserWindow || !clipboard || typeof clipboard.writeText !== 'function') {
        this.shareStatus = 'Copying links is not available in this browser.';
        return Promise.resolve(false);
      }

      return clipboard.writeText(browserWindow.location.href).then(
        function () {
          this.shareStatus = 'Product link copied to your clipboard.';
          return true;
        }.bind(this),
        function () {
          this.shareStatus =
            'We could not copy the link. Please copy it from your browser address bar.';
          return false;
        }.bind(this)
      );
    },
    openSizeGuide: function (event) {
      this.showSizeGuide = true;
      this.sizeGuideTrigger = event && event.currentTarget ? event.currentTarget : null;

      this.$nextTick(
        function () {
          var dialog = this.$refs.sizeGuide;

          if (!dialog || dialog.open) {
            return;
          }

          if (typeof dialog.showModal === 'function') {
            dialog.showModal();
          } else {
            dialog.setAttribute('open', '');
          }
        }.bind(this)
      );
    },
    submitReview: function () {
      if (!this.product || !this.newReview.rating) {
        return;
      }

      var entry = {
        comment: this.newReview.comment,
        createdAt: new Date().toISOString(),
        rating: this.newReview.rating
      };

      if (this.newReview.fit) {
        entry.fit = this.newReview.fit;
      }

      this.reviews = saveReviews(this.product.id, this.reviews.concat(entry));
      this.newReview = createEmptyReview();
      this.reviewStatus = 'Review submitted.';
    },
    fitLabel: function (fitValue) {
      return fitValue === 'small'
        ? 'Runs small'
        : fitValue === 'large'
          ? 'Runs large'
          : fitValue === 'true'
            ? 'True to size'
            : '';
    },
    toggleAccordion: function (section) {
      if (section === 'shipping') {
        this.showShipping = !this.showShipping;
        return;
      }

      if (section === 'care') {
        this.showCare = !this.showCare;
      }
    },
    toggleComparison: function () {
      if (this.product) {
        this.$emit('toggle-comparison', this.product);
      }
    },
    toggleWishlist: function () {
      if (!this.product) {
        return;
      }

      var selectedVariant = createSelectedCartItem(
        this.product,
        this.selectedSize,
        this.selectedColor
      );

      if (this.isWishlisted) {
        this.$emit('remove-from-wishlist', selectedVariant);
        return;
      }

      this.$emit('add-to-wishlist', selectedVariant);
    }
  },
  template: `
      <div class="container product-page" v-if="product">

        <div class="product-detail">
          <div
            ref="photoStage"
            class="product-detail-image"
            :class="{
              'is-loupe-armed': loupeArmed,
              'is-clickable-stage': !loupeArmed
            }"
            :data-cursor="!loupeArmed ? 'Zoom' : null"
            @click="onPhotoClick"
            @pointermove="onPhotoPointerMove"
            @pointerleave="onPhotoPointerLeave"
          >
            <product-image
              :key="product.id"
              :src="product.image"
              :alt="product.name"
              :colour="showsColour"
              iris
              :data-photo="product.id"
              loading="eager"
              fetch-priority="high"
              sizes="(max-width: 768px) 100vw, 50vw"
            ></product-image>

            <div
              ref="loupeLens"
              class="optical-lens"
              :class="{ 'is-visible': loupeArmed && loupeActive }"
              aria-hidden="true"
            >
              <span class="optical-lens-tag">2.5×</span>
            </div>

            <div class="pdp-media-controls">
              <button
                class="colour-toggle"
                type="button"
                :aria-pressed="String(showsColour)"
                @click="showsColour = !showsColour"
              >
                See it in colour
              </button>
              <button
                class="loupe-toggle"
                type="button"
                :aria-pressed="String(loupeArmed)"
                @click="toggleLoupe"
              >
                Inspect 2.5×
              </button>
              <button
                class="lightbox-trigger"
                type="button"
                aria-haspopup="dialog"
                @click="openLightbox"
              >
                Full View
              </button>
            </div>
          </div>

          <div class="product-detail-info">
            <div class="product-breadcrumbs">
              <router-link class="text-button product-category" :to="{ path: '/products', query: { category: product.category } }">
                All {{ product.category }}
              </router-link>
              <template v-if="collectionEntry">
                <span class="crumb-sep" aria-hidden="true">/</span>
                <router-link class="text-button" :to="'/collections/' + collectionEntry.slug">
                  {{ collectionEntry.name }}
                </router-link>
              </template>
              <span v-if="product.sku" class="product-sku">{{ product.sku }}</span>
            </div>

            <h1 class="product-detail-title">{{ product.name }}</h1>

            <div class="product-price-stock">
              <p class="product-detail-price">{{ formatPrice(product.price) }}</p>
              <span class="stock-note" :class="{ 'out-of-stock': availableStock === 0 }">{{ stockLabel }}</span>
            </div>

            <div v-if="product.weight || product.modelNote" class="product-spec-strip">
              <span v-if="product.weight">{{ product.weight }}</span>
              <span v-if="product.modelNote">{{ product.modelNote }}</span>
            </div>

            <div class="product-options">
              <fieldset class="option-group" :aria-describedby="'selected-variant-status-' + product.id">
                <legend>Size</legend>
                <div class="size-buttons">
                  <button
                    v-for="size in product.sizes"
                    :key="size"
                    type="button"
                    :class="{ selected: selectedSize === size }"
                    :aria-pressed="String(selectedSize === size)"
                    @click="setSelectedSize(size)"
                  >
                    {{ size }}
                  </button>
                </div>
                <button
                  class="text-button size-guide-button"
                  type="button"
                  aria-haspopup="dialog"
                  @click="openSizeGuide($event)"
                >
                  Find your size &amp; measurements
                </button>
              </fieldset>

              <fieldset class="option-group color-option-group" :aria-describedby="'selected-variant-status-' + product.id">
                <legend>Colour: <span class="selected-color-label">{{ selectedColor }}</span></legend>
                <div class="color-swatches">
                  <button
                    v-for="color in product.colors"
                    :key="color"
                    type="button"
                    class="color-swatch-btn"
                    :class="{ selected: selectedColor === color }"
                    :aria-pressed="String(selectedColor === color)"
                    @click="setSelectedColor(color)"
                  >
                    <span class="swatch-dot" :style="{ background: swatchHex(color) }" aria-hidden="true"></span>
                    {{ color }}
                  </button>
                </div>
              </fieldset>

              <div v-if="availableStock > 0" class="option-group quantity-option-group">
                <label :for="'product-quantity-' + product.id">Quantity</label>
                <select
                  :id="'product-quantity-' + product.id"
                  v-model.number="selectedQuantity"
                  class="option-select"
                  :aria-describedby="'selected-variant-status-' + product.id"
                >
                  <option v-for="quantity in quantityOptions" :key="quantity" :value="quantity">
                    {{ quantity }}
                  </option>
                </select>
              </div>
            </div>
            <p :id="'selected-variant-status-' + product.id" class="selected-variant-status" role="status" aria-live="polite" aria-atomic="true">
              {{ selectedVariantStatus }}
            </p>

            <div class="action-buttons">
              <button
                class="button add-to-cart-detail"
                :class="{ 'is-added': isAdded }"
                type="button"
                :disabled="availableStock === 0"
                @click="handleAddToCart"
              >
                <span class="add-label">{{ availableStock === 0 && !isAdded ? 'Unavailable' : 'Add to Bag' }}</span>
                <span class="added-label" aria-hidden="true">
                  <svg class="tick" viewBox="0 0 20 20"><path d="M3.5 10.5l4.2 4.2 8.8-9.4" /></svg>
                  Added
                </span>
              </button>

              <heart-button :is-saved="isWishlisted" :label="wishlistLabel" @toggle="toggleWishlist"></heart-button>
            </div>

            <div class="secondary-actions">
              <router-link class="text-button" :to="studioRoute">Style in Studio</router-link>
              <button
                class="text-button compare-toggle"
                type="button"
                :aria-label="comparisonLabel"
                :aria-pressed="String(isCompared)"
                @click="toggleComparison"
              >
                {{ isCompared ? 'Remove from comparison' : 'Add to comparison' }}
              </button>
              <button class="text-button share-product" type="button" @click="copyProductLink">Copy product link</button>
            </div>
            <p class="share-status" role="status" aria-live="polite"><span v-if="shareStatus" class="arrives">{{ shareStatus }}</span></p>

            <transition :css="false" @leave="closeDialog">
            <dialog
              v-if="showSizeGuide"
              ref="sizeGuide"
              class="size-guide-dialog"
              aria-labelledby="size-guide-title"
              @cancel.prevent="closeSizeGuide"
            >
              <div class="size-guide-content">
                <div class="size-guide-heading">
                  <h2 id="size-guide-title">Size guide &amp; fit</h2>
                  <button class="dialog-close" type="button" aria-label="Close size guide" @click="closeSizeGuide"><span class="cross" aria-hidden="true"></span></button>
                </div>
                <p>Start with your usual size. If you are between sizes or prefer a more relaxed drape, choose the next size up.</p>

                <div v-if="hasFitFinder" class="fit-finder">
                  <h3>Find your fit</h3>
                  <div class="fit-finder-inputs">
                    <label>
                      <span>Height (cm)</span>
                      <input type="number" min="145" max="210" v-model.number="fitHeightCm" />
                    </label>
                    <label>
                      <span>Weight (kg)</span>
                      <input type="number" min="42" max="140" v-model.number="fitWeightKg" />
                    </label>
                  </div>
                  <div class="fit-pref-group" role="group" aria-label="Preferred fit">
                    <button
                      v-for="pref in ['close', 'standard', 'generous']"
                      :key="pref"
                      type="button"
                      class="fit-pref-btn"
                      :class="{ selected: fitPreference === pref }"
                      :aria-pressed="String(fitPreference === pref)"
                      @click="fitPreference = pref"
                    >
                      {{ pref === 'close' ? 'Close' : pref === 'generous' ? 'Generous' : 'Standard' }}
                    </button>
                  </div>
                  <div v-if="fitRecommendation" class="fit-result" role="status" aria-live="polite">
                    <p><strong>Suggested size: {{ fitRecommendation.size }}</strong> — {{ fitRecommendation.note }}</p>
                    <button class="button" type="button" @click="applyRecommendedSize">
                      Select size {{ fitRecommendation.size }}
                    </button>
                  </div>
                </div>

                <div v-if="measurementTable" class="measure-section">
                  <div class="measure-header">
                    <h3>Garment measurements</h3>
                    <div class="unit-toggle" role="group" aria-label="Measurement unit">
                      <button type="button" :class="{ selected: preferences.unit === 'cm' }" :aria-pressed="String(preferences.unit === 'cm')" @click="setMeasureUnit('cm')">cm</button>
                      <button type="button" :class="{ selected: preferences.unit === 'in' }" :aria-pressed="String(preferences.unit === 'in')" @click="setMeasureUnit('in')">in</button>
                    </div>
                  </div>
                  <div class="measure-table-wrap">
                    <table class="measure-table">
                      <thead>
                        <tr>
                          <th v-for="col in measurementTable.columns" :key="col" scope="col">{{ col }}</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="row in measurementTable.rows"
                          :key="row.size"
                          :class="{ 'is-selected': row.size === selectedSize }"
                        >
                          <td v-for="(val, idx) in row.values" :key="idx">{{ formatMeasure(val) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <dl v-else class="size-guide-notes">
                  <div>
                    <dt>Scale &amp; dimensions</dt>
                    <dd>{{ product.modelNote || 'Sized for everyday proportion.' }}</dd>
                  </div>
                </dl>

                <p><strong>Available for this style:</strong> {{ product.sizes.join(', ') }}</p>
                <button class="button button-outline" type="button" @click="closeSizeGuide">Done</button>
              </div>
            </dialog>
            </transition>

            <div class="product-description">
              <h2>Description</h2>
              <p>{{ product.details }}</p>

              <div v-if="fitIndex > -1" class="fit-scale" aria-label="Silhouette fit scale">
                <div class="fit-scale-header">
                  <span>Silhouette</span>
                  <strong>{{ product.fit }}</strong>
                </div>
                <ol class="fit-scale-track">
                  <li
                    v-for="(label, idx) in fitScale"
                    :key="label"
                    :class="{ 'is-active': idx === fitIndex }"
                    :aria-current="idx === fitIndex ? 'true' : null"
                  >
                    <span>{{ label }}</span>
                  </li>
                </ol>
              </div>

              <dl class="product-facts">
                <div v-if="product.collection"><dt>Collection</dt><dd>{{ product.collection }}</dd></div>
                <div v-if="product.fit"><dt>Silhouette</dt><dd>{{ product.fit }}</dd></div>
                <div v-if="product.weight"><dt>Weight / Build</dt><dd>{{ product.weight }}</dd></div>
                <div><dt>Material</dt><dd>{{ product.material }}</dd></div>
                <div v-if="product.modelNote"><dt>Scale</dt><dd>{{ product.modelNote }}</dd></div>
                <div><dt>Sizes</dt><dd>{{ product.sizes.join(', ') }}</dd></div>
                <div><dt>Colours</dt><dd>{{ product.colors.join(', ') }}</dd></div>
              </dl>
            </div>

            <div class="accordion-group">
              <div class="accordion-item">
                <button
                  class="accordion-title"
                  type="button"
                  :aria-expanded="String(showShipping)"
                  :aria-controls="'shipping-content-' + product.id"
                  @click="toggleAccordion('shipping')"
                >
                  Delivery and returns
                  <span class="plus" aria-hidden="true"></span>
                </button>
                <div :id="'shipping-content-' + product.id" class="accordion-panel" :class="{ 'is-open': showShipping }"><div class="accordion-content">
                  <p>Style Ease is a demo shop. Orders are not charged or shipped, so there is nothing to return.</p>
                </div></div>
              </div>

              <div class="accordion-item">
                <button
                  class="accordion-title"
                  type="button"
                  :aria-expanded="String(showCare)"
                  :aria-controls="'care-content-' + product.id"
                  @click="toggleAccordion('care')"
                >
                  Care
                  <span class="plus" aria-hidden="true"></span>
                </button>
                <div :id="'care-content-' + product.id" class="accordion-panel" :class="{ 'is-open': showCare }"><div class="accordion-content">
                  <p>{{ careAdvice }}</p>
                  <router-link
                    v-if="materialStudy"
                    class="text-button care-material-link"
                    :to="{ path: '/materials', query: { material: materialStudy.slug } }"
                  >
                    Explore {{ materialStudy.name }} in Materials Lab
                  </router-link>
                </div></div>
              </div>
            </div>

            <div class="review-section">
              <h2>Write a review</h2>

              <form @submit.prevent="submitReview">
                <fieldset class="star-rating" aria-describedby="review-rating-help">
                  <legend>Your rating</legend>
                  <p id="review-rating-help" class="sr-only">Choose a rating from 1 to 5 stars.</p>
                  <div class="star-rating-controls" @pointerleave="previewRating = 0">
                    <template v-for="star in 5" :key="star">
                      <input
                        :id="'review-rating-' + product.id + '-' + star"
                        v-model.number="newReview.rating"
                        class="sr-only rating-radio"
                        type="radio"
                        :name="'review-rating-' + product.id"
                        :value="star"
                        :aria-label="star + ' out of 5 stars'"
                        @change="setRating(star)"
                      >
                      <label
                        :for="'review-rating-' + product.id + '-' + star"
                        class="star"
                        :class="{ filled: star <= (previewRating || newReview.rating), 'is-chosen': star === newReview.rating }"
                        :style="{ '--i': star - 1 }"
                        aria-hidden="true"
                        @pointerenter="previewStar($event, star)"
                      ><span class="star-shape"></span></label>
                    </template>
                  </div>
                </fieldset>

                <fieldset class="option-group">
                  <legend>How does it fit? (optional)</legend>
                  <div class="review-fit-group" role="group" aria-label="Fit feedback">
                    <button
                      v-for="opt in [
                        { key: 'small', label: 'Runs small' },
                        { key: 'true', label: 'True to size' },
                        { key: 'large', label: 'Runs large' }
                      ]"
                      :key="opt.key"
                      type="button"
                      class="review-fit-btn"
                      :class="{ selected: newReview.fit === opt.key }"
                      :aria-pressed="String(newReview.fit === opt.key)"
                      @click="newReview.fit = newReview.fit === opt.key ? '' : opt.key"
                    >
                      {{ opt.label }}
                    </button>
                  </div>
                </fieldset>

                <label :for="'review-comment-' + product.id">Your comments (optional)</label>
                <textarea
                  :id="'review-comment-' + product.id"
                  v-model="newReview.comment"
                  maxlength="500"
                  :aria-describedby="'review-character-count-' + product.id"
                  rows="3"
                ></textarea>
                <p :id="'review-character-count-' + product.id" class="review-character-count">
                  {{ reviewCharacterCount }} of 500 characters used
                </p>

                <button class="button button-outline submit-review-btn" type="submit" :disabled="!newReview.rating">Submit review</button>
              </form>

              <p class="sr-only" role="status" aria-live="polite">{{ reviewStatus }}</p>
            </div>

            <div class="reviews-display" v-if="reviews.length > 0">
              <h2>Reviews</h2>
              <p class="review-summary" :aria-label="'Average rating ' + reviewSummary.average.toFixed(1) + ' out of 5 stars from ' + reviewSummary.count + ' reviews'">
                {{ reviewSummary.count }} review{{ reviewSummary.count === 1 ? '' : 's' }} · Average {{ reviewSummary.average.toFixed(1) }} / 5
              </p>
              <div v-if="fitFeedbackSummary" class="fit-feedback-bar" aria-label="Community fit feedback">
                <div class="fit-feedback-head">
                  <strong>{{ fitFeedbackSummary.label }}</strong>
                  <span>Based on {{ fitFeedbackSummary.count }} fit {{ fitFeedbackSummary.count === 1 ? 'report' : 'reports' }}</span>
                </div>
                <div class="fit-feedback-track" aria-hidden="true">
                  <span class="fit-feedback-marker" :style="{ left: fitFeedbackSummary.position + '%' }"></span>
                </div>
                <div class="fit-feedback-labels" aria-hidden="true">
                  <span>Runs small</span>
                  <span>True to size</span>
                  <span>Runs large</span>
                </div>
              </div>
              <p class="review-local-note">Reviews are browser-local demo entries and are not verified purchases.</p>
              <label :for="'review-sort-' + product.id">
                Order reviews
                <select :id="'review-sort-' + product.id" v-model="reviewSort">
                  <option value="newest">Newest first</option>
                  <option value="highest-rating">Highest rating</option>
                </select>
              </label>
              <transition-group tag="div" name="review">
              <div class="review" v-for="(review, index) in orderedReviews" :key="review.createdAt || index">
                <p class="sr-only">{{ review.rating }} out of 5 stars</p>
                <div class="review-rating">
                  <span
                    v-for="star in 5"
                    :key="star"
                    class="star"
                    :class="{ filled: star <= review.rating }"
                    aria-hidden="true"
                  ><span class="star-shape"></span></span>
                  <span v-if="review.fit" class="review-fit-tag">{{ fitLabel(review.fit) }}</span>
                </div>
                <p class="review-comment" v-if="review.comment">{{ review.comment }}</p>
              </div>
              </transition-group>
            </div>
          </div>
        </div>

        <recently-viewed
          :products="styledWithProducts"
          section-id="styled-with-title"
          title="Styled with"
        ></recently-viewed>

        <recently-viewed
          :products="relatedStyles"
          section-id="related-styles-title"
          title="You may also like"
        ></recently-viewed>

        <recently-viewed
          :products="recentAlternatives"
          section-id="recently-viewed-title"
          title="Recently viewed"
        ></recently-viewed>

        <studio-lightbox
          :initial-colour="showsColour"
          :is-open="isLightboxOpen"
          :items="lightboxItems"
          @close="closeLightbox"
        ></studio-lightbox>
      </div>

      <div class="container empty-state" v-else>
        <h1 class="page-title">Product Not Found</h1>
        <p>This style is not in the catalogue.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </div>
    `
};
