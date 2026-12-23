import AppHeader from './components/app-header.js';
import SiteFooter from './components/site-footer.js';
import Toast from './components/toast.js';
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
  getCartItemVariantKey
} from './utils/catalog-utils.js';
import { createCatalogueQuery, readCatalogueQuery } from './utils/catalogue-state.js';
import { retryFailedRoute, routeRecoveryState } from './router.js';

const ADDED_TOAST_DURATION_MS = 4500;

export default {
  name: 'App',
  components: {
    AppHeader,
    SiteFooter,
    Toast
  },
  data: function () {
    var store = createStorefrontStore(readStorefrontState());
    var unsubscribe = store.subscribe(function (state) {
      saveStorefrontState(state);
    });

    return {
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
      return this.store.state.wishlist.length;
    }
  },
  created: function () {
    this.syncSearchQueryFromRoute(this.$route.query.q);

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('storage', this.handleStorageEvent);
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

      if (this.$refs.toast && typeof this.$refs.toast.show === 'function') {
        this.$refs.toast.show(product.name + ' added to your bag.', {
          actionLabel: 'View bag',
          duration: ADDED_TOAST_DURATION_MS,
          onAction: this.goToCart
        });
      }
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
      if (this.$route.path !== '/cart') {
        this.$router.push('/cart');
      }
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
        @open-cart="goToCart"
        @submit-search="performSearch"
        @update-search-input="updateSearchInput"
      />

      <toast ref="toast"></toast>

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
            :orders="store.state.orders"
            :recently-viewed="store.state.recentlyViewed"
            :search-query="store.state.searchQuery"
            :wishlist="store.state.wishlist"
            @add-to-cart="addToCart"
            @add-to-wishlist="addToWishlist"
            @clear-cart="clearCart"
            @clear-demo-data="clearDemoData"
            @complete-order="completeOrder"
            @toggle-comparison="toggleComparison"
            @remove-from-cart="removeFromCart"
            @remove-from-wishlist="removeFromWishlist"
            @move-wishlist-item-to-cart="moveWishlistItemToCart"
            @save-cart-item-for-later="saveCartItemForLater"
            @update-cart-quantity="updateCartQuantity"
            @view-product="recordRecentlyViewed"
          />
        </router-view>
      </main>

      <site-footer></site-footer>
    </div>
  `
};
