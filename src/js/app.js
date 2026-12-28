import { defineAsyncComponent } from 'vue';
import AppHeader from './components/app-header.js';
import BagDrawer from './components/bag-drawer.js';
import CommandPalette from './components/command-palette.js';
import SiteFooter from './components/site-footer.js';
import Toast from './components/toast.js';
import { hasFinePointer, prefersReducedMotion } from './motion.js';
import { createStorefrontStore } from './store/storefront.js';
import {
  clearStorefrontState,
  readStorefrontState,
  saveStorefrontState,
  STOREFRONT_STORAGE_KEY
} from './store/storage.js';
import {
  calculateCartQuantity,
  clearReviews,
  createCartItem,
  getCartItemVariantKey
} from './utils/catalog-utils.js';
import { createCatalogueQuery, readCatalogueQuery } from './utils/catalogue-state.js';
import { playConfirm } from './utils/sound.js';
import { retryFailedRoute, routeRecoveryState } from './router.js';

const ADDED_TOAST_DURATION_MS = 4500;
const EditorialCursor = defineAsyncComponent(function () {
  return import('./components/editorial-cursor.js');
});

export default {
  name: 'App',
  components: {
    AppHeader,
    BagDrawer,
    CommandPalette,
    EditorialCursor,
    SiteFooter,
    Toast
  },
  data: function () {
    var store = createStorefrontStore(readStorefrontState());
    var unsubscribe = store.subscribe(function (state) {
      saveStorefrontState(state);
    });

    return {
      isBagDrawerOpen: false,
      isCommandPaletteOpen: false,
      mountEditorialCursor: false,
      routeRecovery: routeRecoveryState,
      store: store,
      storeSubscription: unsubscribe
    };
  },
  computed: {
    cartCount: function () {
      return calculateCartQuantity(this.store.state.cart);
    },
    comparisonCount: function () {
      return this.store.state.comparison.length;
    },
    wishlistCount: function () {
      return this.store.state.wishlist.length + this.store.state.savedLooks.length;
    }
  },
  created: function () {
    this.syncSearchQueryFromRoute(this.$route.query.q);

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', this.handleStorageEvent);
    }
  },
  mounted: function () {
    if (hasFinePointer() && !prefersReducedMotion()) {
      this.mountEditorialCursor = true;
    }
  },
  beforeUnmount: function () {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('storage', this.handleStorageEvent);
    }

    if (typeof this.storeSubscription === 'function') {
      this.storeSubscription();
    }
  },
  methods: {
    addToCart: function (product) {
      if (!this.store.addCartItem(product)) {
        if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
          this.$refs.toast.show(product.name + ' is no longer available in the selected quantity.');
        }
        return;
      }

      playConfirm();

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(product.name + ' added to your bag.', {
          actionLabel: 'View bag',
          duration: ADDED_TOAST_DURATION_MS,
          onAction: this.goToCart
        });
      }
    },
    addLookToCart: function (payload) {
      var items = payload && Array.isArray(payload.items) ? payload.items : [];
      var added = 0;

      items.forEach(
        function (item) {
          if (this.store.addCartItem(item)) {
            added += 1;
          }
        }.bind(this)
      );

      if (!added) {
        if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
          this.$refs.toast.show('No remaining pieces from this look could be added to your bag.');
        }
        return 0;
      }

      playConfirm();
      this.openBagDrawer();
      return added;
    },
    addToWishlist: function (product) {
      this.store.addWishlistItem(product);
    },
    clearCart: function () {
      this.store.clearCart();
    },
    clearDemoData: function () {
      this.store.reset();
      clearStorefrontState();
      clearReviews();

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show('Saved demo data has been cleared.');
      }
    },
    handleStorageEvent: function (event) {
      if (!event || event.key !== STOREFRONT_STORAGE_KEY || !this.store) {
        return;
      }

      if (event.newValue === null) {
        this.store.replaceState({});
        return;
      }

      if (typeof event.newValue !== 'string') {
        return;
      }

      var nextState = readStorefrontState({
        getItem: function () {
          return event.newValue;
        }
      });

      if (Object.prototype.hasOwnProperty.call(nextState, 'cart')) {
        this.store.replaceState(nextState);
      }
    },
    completeOrder: function (details) {
      if (this.store.createOrder(details)) {
        this.store.clearCart();
      }
    },
    focusMainContent: function () {
      var mainContent = document.getElementById('main-content');

      if (mainContent) {
        mainContent.focus();
      }
    },
    goToCart: function () {
      this.isBagDrawerOpen = false;

      if (this.$route.path !== '/cart') {
        this.$router.push('/cart');
      }
    },
    goToCheckoutFromDrawer: function () {
      this.isBagDrawerOpen = false;

      if (this.$route.path !== '/checkout') {
        this.$router.push('/checkout');
      }
    },
    openBagDrawer: function () {
      if (this.$route.path === '/cart') {
        return;
      }

      if (this.$refs && this.$refs.toast && typeof this.$refs.toast.dismiss === 'function') {
        this.$refs.toast.dismiss();
      }

      this.isBagDrawerOpen = true;
    },
    closeBagDrawer: function () {
      this.isBagDrawerOpen = false;
    },
    openCommandPalette: function () {
      this.isBagDrawerOpen = false;
      this.isCommandPaletteOpen = true;
    },
    closeCommandPalette: function () {
      this.isCommandPaletteOpen = false;
    },
    openBagDrawerFromPalette: function () {
      this.isCommandPaletteOpen = false;
      this.openBagDrawer();
    },
    applyPromoCode: function (code) {
      this.store.setPromoCode(code);
    },
    setShippingMethod: function (method) {
      this.store.setShippingMethod(method);
    },
    setPackagingOption: function (option) {
      this.store.setPackagingOption(option);
    },
    setGiftNote: function (note) {
      this.store.setGiftNote(note);
    },
    moveAllWishlistToCart: function () {
      var moved = 0;

      this.store.state.wishlist.slice().forEach(
        function (item) {
          if (this.store.addCartItem(item)) {
            this.store.removeWishlistItem(item);
            moved += 1;
          }
        }.bind(this)
      );

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(
          moved
            ? moved + (moved === 1 ? ' style moved' : ' styles moved') + ' to your bag.'
            : 'No saved styles could be added to your bag.',
          moved
            ? {
                actionLabel: 'View bag',
                duration: ADDED_TOAST_DURATION_MS,
                onAction: this.openBagDrawer
              }
            : undefined
        );
      }

      return moved;
    },
    reorderOrder: function (order) {
      if (!order || !Array.isArray(order.items)) {
        return 0;
      }

      var added = 0;

      order.items.forEach(
        function (item) {
          var cartItem = createCartItem(item, item.selectedSize, item.selectedColor, item.quantity);

          if (cartItem && this.store.addCartItem(cartItem)) {
            added += 1;
          }
        }.bind(this)
      );

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(
          added
            ? 'Added ' +
                added +
                (added === 1 ? ' line' : ' lines') +
                ' from ' +
                order.id +
                ' to your bag.'
            : 'Those styles are currently unavailable in demo stock.',
          added
            ? {
                actionLabel: 'View bag',
                duration: ADDED_TOAST_DURATION_MS,
                onAction: this.openBagDrawer
              }
            : undefined
        );
      }

      return added;
    },
    updateCartVariant: function (index, size, color) {
      this.store.updateCartItemVariant(index, size, color);
    },
    performSearch: function () {
      this.store.setSearchQuery(this.store.state.searchInput);

      if (this.$route.path === '/products') {
        var catalogueState = readCatalogueQuery(this.$route.query);

        this.$router.push({
          path: '/products',
          query: createCatalogueQuery({
            currentPage: 1,
            filters: catalogueState.filters,
            searchQuery: this.store.state.searchQuery,
            sortBy: catalogueState.sortBy
          })
        });
        return;
      }

      this.$router.push({
        path: '/products',
        query: this.store.state.searchQuery ? { q: this.store.state.searchQuery } : {}
      });
    },
    removeFromCart: function (index) {
      var item = this.store.state.cart[index];

      if (!item || !this.store.removeCartItem(index)) {
        return false;
      }

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(item.name + ' removed from your bag.', {
          actionLabel: 'Undo',
          onAction: function () {
            if (!this.store.addCartItem(item)) {
              return;
            }

            this.$refs.toast.show(item.name + ' restored to your bag.');
          }.bind(this)
        });
      }

      return true;
    },
    removeFromWishlist: function (productId) {
      this.store.removeWishlistItem(productId);
    },
    saveLook: function (look) {
      var saved = this.store.saveLook(look);

      if (saved && this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        playConfirm();
        this.$refs.toast.show('“' + saved.title + '” saved to Wishlist.', {
          actionLabel: 'View Looks',
          duration: ADDED_TOAST_DURATION_MS,
          onAction: function () {
            this.$router.push({ path: '/wishlist', query: { tab: 'looks' } });
          }.bind(this)
        });
      }

      return saved;
    },
    removeSavedLook: function (lookId) {
      return this.store.removeSavedLook(lookId);
    },
    saveCartItemForLater: function (index) {
      var item = this.store.state.cart[index];

      if (!item) {
        return false;
      }

      var itemKey = getCartItemVariantKey(item);
      var alreadySaved = this.store.state.wishlist.some(function (wishlistItem) {
        return getCartItemVariantKey(wishlistItem) === itemKey;
      });
      var saved = alreadySaved || this.store.addWishlistItem(item);

      if (!saved) {
        if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
          this.$refs.toast.show(
            'We could not save ' + item.name + ' for later. Your bag is unchanged.'
          );
        }
        return false;
      }

      if (!this.store.removeCartItem(index)) {
        return false;
      }

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(item.name + ' saved for later.');
      }

      return true;
    },
    moveWishlistItemToCart: function (product) {
      if (!this.store.addCartItem(product)) {
        if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
          this.$refs.toast.show(product.name + ' is no longer available in the selected quantity.');
        }
        return false;
      }

      this.store.removeWishlistItem(product);

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(product.name + ' moved to your bag.');
      }

      return true;
    },
    syncSearchQueryFromRoute: function (query) {
      var searchQuery = typeof query === 'string' ? query : '';

      this.store.setSearchInput(searchQuery);
      this.store.setSearchQuery(searchQuery);
    },
    toggleComparison: function (product) {
      var changed = this.store.toggleComparison(product);

      if (!changed && this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show('You can compare up to three styles at a time.');
      }
    },
    recordRecentlyViewed: function (product) {
      this.store.recordRecentlyViewed(product);
    },
    retryRouteLoad: function () {
      retryFailedRoute(this.$router);
    },
    updateCartQuantity: function (index, quantity) {
      this.store.setCartItemQuantity(index, quantity);
    },
    updateSearchInput: function (value) {
      this.store.setSearchInput(value);
    }
  },
  watch: {
    '$route.fullPath': function () {
      this.isBagDrawerOpen = false;
      this.isCommandPaletteOpen = false;
    },
    '$route.query.q': function (query) {
      this.syncSearchQueryFromRoute(query);
    }
  },
  template: `
    <div>
      <a class="skip-link" href="#main-content" @click.prevent="focusMainContent">Skip to main content</a>

      <app-header
        :cart-count="cartCount"
        :comparison-count="comparisonCount"
        :search-value="store.state.searchInput"
        :wishlist-count="wishlistCount"
        @open-cart="openBagDrawer"
        @open-command-palette="openCommandPalette"
        @submit-search="performSearch"
        @update-search-input="updateSearchInput"
      />

      <command-palette
        :cart-count="cartCount"
        :is-open="isCommandPaletteOpen"
        @close="closeCommandPalette"
        @open="openCommandPalette"
        @open-cart="openBagDrawerFromPalette"
      />

      <bag-drawer
        :cart="store.state.cart"
        :is-open="isBagDrawerOpen"
        :promo-code="store.state.promoCode"
        @add-to-cart="addToCart"
        @close="closeBagDrawer"
        @go-to-cart="goToCart"
        @go-to-checkout="goToCheckoutFromDrawer"
        @remove-from-cart="removeFromCart"
        @save-cart-item-for-later="saveCartItemForLater"
        @update-cart-quantity="updateCartQuantity"
        @update-cart-variant="updateCartVariant"
      />

      <toast ref="toast"></toast>
      <editorial-cursor v-if="mountEditorialCursor"></editorial-cursor>

      <main id="main-content" tabindex="-1">
        <section v-if="routeRecovery.hasError" class="container empty-state" role="alert" aria-labelledby="route-recovery-title">
          <h1 id="route-recovery-title" class="page-title">We could not load this page</h1>
          <p>A browser update or connection problem may have interrupted this route.</p>
          <button class="button" type="button" @click="retryRouteLoad">Retry</button>
        </section>
        <router-view v-slot="{ Component }">
          <component
            v-if="!routeRecovery.hasError"
            :is="Component"
            :cart="store.state.cart"
            :comparison="store.state.comparison"
            :gift-note="store.state.giftNote"
            :orders="store.state.orders"
            :packaging-option="store.state.packagingOption"
            :promo-code="store.state.promoCode"
            :recently-viewed="store.state.recentlyViewed"
            :saved-looks="store.state.savedLooks"
            :search-query="store.state.searchQuery"
            :shipping-method="store.state.shippingMethod"
            :wishlist="store.state.wishlist"
            @add-look-to-cart="addLookToCart"
            @add-to-cart="addToCart"
            @add-to-wishlist="addToWishlist"
            @apply-promo="applyPromoCode"
            @clear-cart="clearCart"
            @clear-demo-data="clearDemoData"
            @complete-order="completeOrder"
            @move-all-wishlist-to-cart="moveAllWishlistToCart"
            @move-wishlist-item-to-cart="moveWishlistItemToCart"
            @remove-from-cart="removeFromCart"
            @remove-from-wishlist="removeFromWishlist"
            @remove-saved-look="removeSavedLook"
            @reorder-order="reorderOrder"
            @save-cart-item-for-later="saveCartItemForLater"
            @save-look="saveLook"
            @set-gift-note="setGiftNote"
            @set-packaging="setPackagingOption"
            @set-shipping="setShippingMethod"
            @toggle-comparison="toggleComparison"
            @update-cart-quantity="updateCartQuantity"
            @update-cart-variant="updateCartVariant"
            @view-product="recordRecentlyViewed"
          />
        </router-view>
      </main>

      <site-footer></site-footer>
    </div>
  `
};
