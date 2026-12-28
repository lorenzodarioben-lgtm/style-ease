import '../../css/catalogue.css';
import '../../css/commerce.css';
import {
  createCartItem,
  findProductById,
  formatPrice,
  getCartItemVariantKey,
  getDefaultSize,
  getProductStock,
  parseProductId
} from '../utils/catalog-utils.js';
import { buildStudioRoute, extractLookPalette } from '../utils/studio.js';
import { playConfirm, playTick } from '../utils/sound.js';
import ProductImage from '../components/product-image.js';

export default {
  name: 'WishlistPage',
  components: {
    ProductImage
  },
  emits: [
    'add-look-to-cart',
    'move-all-wishlist-to-cart',
    'move-wishlist-item-to-cart',
    'remove-from-wishlist',
    'remove-saved-look'
  ],
  props: {
    savedLooks: {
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
      activeTab:
        this.$route && this.$route.query && this.$route.query.tab === 'looks' ? 'looks' : 'styles',
      shareNotice: ''
    };
  },
  watch: {
    '$route.query.tab': function (nextTab) {
      if (nextTab === 'looks' || nextTab === 'styles') {
        this.activeTab = nextTab;
      }
    }
  },
  computed: {
    sharedWishlistItems: function () {
      var raw =
        this.$route && this.$route.query && typeof this.$route.query.items === 'string'
          ? this.$route.query.items
          : '';

      if (!raw) {
        return [];
      }

      var seen = {};

      return raw
        .split(',')
        .map(function (chunk) {
          var id = parseProductId(chunk.trim());

          if (!id || seen[id]) {
            return null;
          }

          seen[id] = true;
          return findProductById(id) || null;
        })
        .filter(Boolean)
        .slice(0, 12);
    },
    displayedWishlist: function () {
      return this.sharedWishlistItems.length ? this.sharedWishlistItems : this.wishlist;
    },
    isViewingSharedStyles: function () {
      return this.sharedWishlistItems.length > 0;
    },
    availableCount: function () {
      return this.displayedWishlist.filter(function (product) {
        return product && product.stock > 0;
      }).length;
    },
    resolvedLooks: function () {
      return (this.savedLooks || [])
        .map(function (look) {
          var pieces = (look.itemIds || [])
            .map(function (id) {
              return findProductById(Number(id));
            })
            .filter(Boolean);

          if (!pieces.length) {
            return null;
          }

          var available = pieces.filter(function (piece) {
            return getProductStock(piece) > 0;
          });
          var total = available.reduce(function (sum, piece) {
            return sum + piece.price;
          }, 0);

          return {
            available: available,
            id: look.id,
            palette: extractLookPalette(pieces),
            pieces: pieces,
            studioRoute: buildStudioRoute(
              pieces.map(function (piece) {
                return piece.id;
              }),
              look.title
            ),
            title: look.title,
            total: total
          };
        })
        .filter(Boolean);
    },
    savedTotal: function () {
      return this.displayedWishlist.reduce(function (sum, product) {
        return sum + (Number(product && product.price) || 0);
      }, 0);
    }
  },
  methods: {
    addLookToBag: function (look) {
      var items = look.available
        .map(function (product) {
          return createCartItem(product, getDefaultSize(product), product.colors[0] || '', 1);
        })
        .filter(Boolean);

      if (!items.length) {
        return;
      }

      playConfirm();
      this.$emit('add-look-to-cart', {
        items: items,
        title: look.title
      });
    },
    copyLookLink: function (look) {
      var resolved = this.$router ? this.$router.resolve(look.studioRoute) : { href: '#/studio' };
      var url =
        typeof window !== 'undefined'
          ? new URL(resolved.href, window.location.href).href
          : resolved.href;

      playTick(1.1);

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        navigator.clipboard
          .writeText(url)
          .then(
            function () {
              this.shareNotice = 'Copied share link for “' + look.title + '”.';
            }.bind(this)
          )
          .catch(
            function () {
              this.shareNotice = 'Open “' + look.title + '” in Style Studio to share its link.';
            }.bind(this)
          );
      } else {
        this.shareNotice = 'Open “' + look.title + '” in Style Studio to share its link.';
      }
    },
    copyWishlistLink: function () {
      var ids = [];
      var seen = {};

      this.displayedWishlist.forEach(function (item) {
        if (item && item.id && !seen[item.id]) {
          seen[item.id] = true;
          ids.push(item.id);
        }
      });

      if (!ids.length) {
        return;
      }

      var route = { path: '/wishlist', query: { items: ids.join(',') } };
      var resolved = this.$router
        ? this.$router.resolve(route)
        : { href: '#/wishlist?items=' + ids.join(',') };
      var url =
        typeof window !== 'undefined'
          ? new URL(resolved.href, window.location.href).href
          : resolved.href;

      playTick(1.1);

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        navigator.clipboard
          .writeText(url)
          .then(
            function () {
              this.shareNotice = 'Shareable wishlist link copied to clipboard.';
            }.bind(this)
          )
          .catch(
            function () {
              this.shareNotice = 'Copy the wishlist URL from your address bar.';
            }.bind(this)
          );
      } else {
        this.shareNotice = 'Copy the wishlist URL from your address bar.';
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    moveAllToBag: function () {
      this.$emit('move-all-wishlist-to-cart');
    },
    moveToBag: function (product) {
      this.$emit('move-wishlist-item-to-cart', product);
    },
    removeFromWishlist: function (product) {
      this.$emit('remove-from-wishlist', product);
    },
    removeLook: function (lookId) {
      playTick(0.9);
      this.$emit('remove-saved-look', lookId);
    },
    setTab: function (tab) {
      playTick(1.05);
      this.activeTab = tab;
      this.shareNotice = '';
    },
    wishlistItemKey: function (product) {
      return getCartItemVariantKey(product) || String(product && product.id);
    },
    variantLabel: function (product) {
      return [product && product.selectedSize, product && product.selectedColor]
        .filter(Boolean)
        .join(' · ');
    }
  },
  template: `
    <div class="container">
      <div class="wishlist-page-head">
        <h1 class="page-title">Wishlist</h1>
        <div class="wishlist-tabs" role="tablist" aria-label="Wishlist sections">
          <button
            type="button"
            role="tab"
            class="wishlist-tab"
            :class="{ active: activeTab === 'styles' }"
            :aria-selected="String(activeTab === 'styles')"
            @click="setTab('styles')"
          >
            Saved Styles ({{ wishlist.length }})
          </button>
          <button
            type="button"
            role="tab"
            class="wishlist-tab"
            :class="{ active: activeTab === 'looks' }"
            :aria-selected="String(activeTab === 'looks')"
            @click="setTab('looks')"
          >
            Saved Looks ({{ resolvedLooks.length }})
          </button>
        </div>
      </div>

      <template v-if="activeTab === 'styles'">
        <p class="share-status wishlist-share-status" role="status" aria-live="polite">{{ shareNotice }}</p>
        <section v-if="displayedWishlist.length" aria-labelledby="wishlist-title">
          <div class="wishlist-toolbar">
            <p id="wishlist-title" class="wishlist-intro">
              {{ isViewingSharedStyles ? 'Shared selection · ' : '' }}{{ displayedWishlist.length }} saved style{{ displayedWishlist.length === 1 ? '' : 's' }} · {{ formatPrice(savedTotal) }}
            </p>
            <div class="action-buttons">
              <button
                v-if="!isViewingSharedStyles && availableCount > 1"
                type="button"
                class="button button-outline"
                @click="moveAllToBag"
              >
                Move all available to bag ({{ availableCount }})
              </button>
              <button type="button" class="text-button" @click="copyWishlistLink">
                Copy wishlist link
              </button>
            </div>
          </div>

          <transition-group tag="div" name="shuffle" class="product-grid">
            <article v-for="product in displayedWishlist" :key="wishlistItemKey(product)" class="product-item wishlist-card" data-card>
              <router-link :to="'/product/' + product.id" :aria-label="'View ' + product.name">
                <product-image :src="product.image" alt="" :data-photo="product.id" sizes="(max-width: 768px) 50vw, 25vw"></product-image>
              </router-link>
              <div class="wishlist-card-content">
                <h2 class="product-name"><router-link :to="'/product/' + product.id">{{ product.name }}</router-link></h2>
                <p class="card-price">{{ formatPrice(product.price) }}</p>
                <p v-if="variantLabel(product)" class="wishlist-variant">Saved selection: {{ variantLabel(product) }}</p>
                <div class="wishlist-actions">
                  <button type="button" class="button" :disabled="product.stock === 0" :aria-label="(product.stock === 0 ? 'Unavailable: ' : 'Move to bag: ') + product.name + (variantLabel(product) ? ', ' + variantLabel(product) : '')" @click="moveToBag(product)">
                    {{ product.stock === 0 ? 'Unavailable' : 'Move to bag' }}
                  </button>
                  <button v-if="!isViewingSharedStyles" type="button" class="text-button remove-item" :aria-label="'Remove ' + product.name + (variantLabel(product) ? ', ' + variantLabel(product) : '') + ' from wishlist'" @click="removeFromWishlist(product)">
                    Remove
                  </button>
                </div>
              </div>
            </article>
          </transition-group>
        </section>

        <section v-else class="empty-state" aria-live="polite">
          <p>Your wishlist is ready for inspiration.</p>
          <router-link to="/products" class="button">Explore the Collection</router-link>
        </section>
      </template>

      <template v-else>
        <p class="share-status wishlist-share-status" role="status" aria-live="polite">{{ shareNotice }}</p>
        <section v-if="resolvedLooks.length" aria-label="Saved Studio Looks">
          <div class="saved-looks-grid">
            <article v-for="look in resolvedLooks" :key="look.id" class="saved-look-card" data-card>
              <router-link :to="look.studioRoute" class="saved-look-collage" :aria-label="'Open ' + look.title + ' in Style Studio'">
                <div
                  v-for="(piece, idx) in look.pieces.slice(0, 5)"
                  :key="piece.id"
                  class="saved-look-tile"
                  :class="{ 'is-lead': idx === 0 }"
                >
                  <product-image :src="piece.image" alt="" sizes="(max-width: 768px) 40vw, 18vw"></product-image>
                </div>
              </router-link>

              <div class="saved-look-body">
                <div class="saved-look-head">
                  <h2 class="saved-look-title">
                    <router-link :to="look.studioRoute">{{ look.title }}</router-link>
                  </h2>
                  <span class="saved-look-price">{{ formatPrice(look.total) }}</span>
                </div>

                <div class="saved-look-palette" aria-label="Look colours">
                  <span v-for="swatch in look.palette" :key="swatch.name" class="saved-look-swatch">
                    <span class="swatch-dot" :style="{ background: swatch.hex }" aria-hidden="true"></span>
                    {{ swatch.name }}
                  </span>
                </div>

                <ul class="saved-look-items">
                  <li v-for="piece in look.pieces" :key="piece.id">
                    <router-link :to="'/product/' + piece.id">{{ piece.name }}</router-link>
                    <span>{{ formatPrice(piece.price) }}</span>
                  </li>
                </ul>

                <div class="saved-look-actions">
                  <button
                    type="button"
                    class="button"
                    :disabled="look.available.length === 0"
                    @click="addLookToBag(look)"
                  >
                    Add Full Look to Bag
                  </button>
                  <div class="saved-look-links">
                    <router-link :to="look.studioRoute" class="text-button">Open in Studio</router-link>
                    <button type="button" class="text-button" @click="copyLookLink(look)">Copy Link</button>
                    <button
                      type="button"
                      class="text-button remove-item"
                      :aria-label="'Remove saved look ' + look.title"
                      @click="removeLook(look.id)"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section v-else class="empty-state" aria-live="polite">
          <p>Compose outfits across all 96 styles in the Style Studio and save them here.</p>
          <router-link to="/studio" class="button">Open Style Studio</router-link>
        </section>
      </template>
    </div>
  `
};
