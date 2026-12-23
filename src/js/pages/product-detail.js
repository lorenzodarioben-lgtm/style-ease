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
  getProductStock,
  getReviewSummary,
  parseProductId,
  readReviews,
  saveReviews,
  sortReviews
} from '../utils/catalog-utils.js';
import { products } from '../data/catalog.js';
import { closeDialog } from '../dialog.js';
import HeartButton from '../components/heart-button.js';
import RecentlyViewed from '../components/recently-viewed.js';
import ProductImage from '../components/product-image.js';

// Care advice follows the material. One washing instruction for boots and knitwear would be wrong.
const CARE_RULES = [
  { material: /leather|metal|steel|glass|acetate/i, advice: 'Wipe clean with a soft, dry cloth.' },
  { material: /nylon|synthetic/i, advice: 'Wipe clean with a damp cloth and air dry.' },
  { material: /wool|cashmere/i, advice: 'Hand wash cool, or dry clean. Dry flat, away from heat.' }
];
const ADDED_MESSAGE_MS = 1800;
const DEFAULT_CARE = 'Machine wash cold with similar colours. Hang to dry.';

export default {
  name: 'ProductDetailPage',
  components: {
    HeartButton,
    ProductImage,
    RecentlyViewed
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
      isAdded: false,
      newReview: createEmptyReview(),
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
    relatedStyles: function () {
      var product = this.product;

      if (!product) {
        return [];
      }

      var related = products.filter(function (candidate) {
        return candidate.id !== product.id && candidate.category === product.category;
      });
      var complementary = products.filter(function (candidate) {
        return candidate.id !== product.id && candidate.category !== product.category;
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
  beforeUnmount: function () {
    clearTimeout(this.addedTimer);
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
    formatPrice: function (price) {
      return formatPrice(price);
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
      var product = findProductById(productId);

      this.product = product || null;
      this.isAdded = false;
      this.previewRating = 0;
      this.showCare = false;
      this.showShipping = false;
      this.showSizeGuide = false;
      this.showsColour = false;
      this.sizeGuideTrigger = null;
      this.newReview = createEmptyReview();
      this.reviewStatus = '';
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

      this.reviews = saveReviews(
        this.product.id,
        this.reviews.concat({
          rating: this.newReview.rating,
          comment: this.newReview.comment,
          createdAt: new Date().toISOString()
        })
      );
      this.newReview = createEmptyReview();
      this.reviewStatus = 'Review submitted.';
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
          <div class="product-detail-image">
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
            <button
              class="colour-toggle"
              type="button"
              :aria-pressed="String(showsColour)"
              @click="showsColour = !showsColour"
            >
              See it in colour
            </button>
          </div>

          <div class="product-detail-info">
            <router-link class="text-button product-category" :to="{ path: '/products', query: { category: product.category } }">
              All {{ product.category }}
            </router-link>
            <h1 class="product-detail-title">{{ product.name }}</h1>

            <div class="product-price-stock">
              <p class="product-detail-price">{{ formatPrice(product.price) }}</p>
              <span class="stock-note" :class="{ 'out-of-stock': availableStock === 0 }">{{ stockLabel }}</span>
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
                  Find your size
                </button>
              </fieldset>

              <div class="option-group">
                <label :for="'product-color-' + product.id">Colour</label>
                <select
                  :id="'product-color-' + product.id"
                  v-model="selectedColor"
                  class="option-select"
                  :aria-describedby="'selected-variant-status-' + product.id"
                >
                  <option v-for="color in product.colors" :key="color" :value="color">
                    {{ color }}
                  </option>
                </select>
              </div>

              <div v-if="availableStock > 0" class="option-group">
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
                  <h2 id="size-guide-title">Size guide</h2>
                  <button class="dialog-close" type="button" aria-label="Close size guide" @click="closeSizeGuide"><span class="cross" aria-hidden="true"></span></button>
                </div>
                <p>Start with your usual size. If you are between sizes or prefer a more relaxed drape, choose the next size up.</p>
                <dl class="size-guide-notes">
                  <div>
                    <dt>Fitted layers</dt>
                    <dd>Choose your usual size for a close, structured fit.</dd>
                  </div>
                  <div>
                    <dt>Outerwear</dt>
                    <dd>Allow room for a knit or base layer when choosing your size.</dd>
                  </div>
                </dl>
                <p><strong>Available for this style:</strong> {{ product.sizes.join(', ') }}</p>
                <button class="button" type="button" @click="closeSizeGuide">Done</button>
              </div>
            </dialog>
            </transition>

            <div class="product-description">
              <h2>Description</h2>
              <p>{{ product.details }}</p>

              <dl class="product-facts">
                <div><dt>Material</dt><dd>{{ product.material }}</dd></div>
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
                </div>
                <p class="review-comment" v-if="review.comment">{{ review.comment }}</p>
              </div>
              </transition-group>
            </div>
          </div>
        </div>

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
      </div>

      <div class="container empty-state" v-else>
        <h1 class="page-title">Product Not Found</h1>
        <p>This style is not in the catalogue.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </div>
    `
};
