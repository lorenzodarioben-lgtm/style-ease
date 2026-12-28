import { products } from '../data/catalog.js';
import { createEmptyFilters, filterProducts, formatPrice } from '../utils/catalog-utils.js';
import {
  CURRENCIES,
  setCurrency,
  setMeasurementUnit,
  setSoundEnabled,
  userPreferences
} from '../utils/commerce.js';
import { playTick } from '../utils/sound.js';

export default {
  name: 'AppHeader',
  props: {
    cartCount: {
      type: Number,
      default: 0
    },
    comparisonCount: {
      type: Number,
      default: 0
    },
    searchValue: {
      type: String,
      default: ''
    },
    wishlistCount: {
      type: Number,
      default: 0
    }
  },
  emits: ['open-cart', 'open-command-palette', 'submit-search', 'update-search-input'],
  data: function () {
    return {
      currencies: Object.keys(CURRENCIES),
      isMenuOpen: false,
      isSearchFieldOpen: false,
      isSearchSuggestionsOpen: false,
      preferences: userPreferences
    };
  },
  computed: {
    cartButtonLabel: function () {
      var itemLabel = this.cartCount === 1 ? 'item' : 'items';

      return 'View shopping bag, ' + this.cartCount + ' ' + itemLabel;
    },
    comparisonLinkLabel: function () {
      var itemLabel = this.comparisonCount === 1 ? 'style selected' : 'styles selected';

      return this.comparisonCount
        ? 'Compare styles, ' + this.comparisonCount + ' ' + itemLabel
        : 'Compare styles';
    },
    hasSearchSuggestions: function () {
      return this.isSearchSuggestionsOpen && this.searchSuggestions.length > 0;
    },
    menuButtonLabel: function () {
      return this.isMenuOpen ? 'Close navigation' : 'Open navigation';
    },
    searchResultCount: function () {
      return this.searchValue.trim()
        ? filterProducts(products, this.searchValue, createEmptyFilters()).length
        : 0;
    },
    searchSuggestionStatus: function () {
      if (!this.searchValue.trim()) {
        return '';
      }

      if (!this.searchResultCount) {
        return 'No matching styles in the catalogue.';
      }

      return (
        'Showing ' +
        this.searchSuggestions.length +
        ' of ' +
        this.searchResultCount +
        ' suggestions. Use the Down Arrow key to browse them.'
      );
    },
    wishlistLinkLabel: function () {
      return this.wishlistCount ? 'Wishlist, ' + this.wishlistCount + ' saved' : 'Wishlist';
    },
    searchSuggestions: function () {
      var query = this.searchValue.trim();

      return query ? filterProducts(products, query, createEmptyFilters()).slice(0, 5) : [];
    }
  },
  watch: {
    '$route.fullPath': function () {
      this.closeMenu();
      this.isSearchFieldOpen = false;
    },
    isMenuOpen: function (isOpen) {
      // The page behind an open menu must not scroll.
      document.documentElement.classList.toggle('menu-is-open', isOpen);
    }
  },
  mounted: function () {
    document.addEventListener('click', this.handleDocumentClick);
  },
  beforeUnmount: function () {
    document.removeEventListener('click', this.handleDocumentClick);
    document.documentElement.classList.remove('menu-is-open');
  },
  methods: {
    closeMenu: function (returnFocus) {
      var wasOpen = this.isMenuOpen;

      this.isMenuOpen = false;

      if (returnFocus && wasOpen && this.$refs) {
        this.$nextTick(
          function () {
            var menuButton = this.$refs.menuButton;

            if (menuButton && typeof menuButton.focus === 'function') {
              menuButton.focus();
            }
          }.bind(this)
        );
      }
    },
    closeSearchSuggestions: function () {
      this.isSearchSuggestionsOpen = false;
    },
    closeMenuWhenFocusLeaves: function (event) {
      var target = event.relatedTarget;

      if (this.isMenuOpen && target && !event.currentTarget.contains(target)) {
        this.closeMenu();
      }
    },
    focusSearchInput: function () {
      var searchInput = this.$refs && this.$refs.searchInput;

      if (searchInput && typeof searchInput.focus === 'function') {
        searchInput.focus();
      }
    },
    handleSearchFocusOut: function () {
      var searchContainer = this.$refs && this.$refs.searchContainer;

      this.$nextTick(
        function () {
          if (
            typeof document !== 'undefined' &&
            searchContainer &&
            !searchContainer.contains(document.activeElement)
          ) {
            this.closeSearchSuggestions();
          }
        }.bind(this)
      );
    },
    focusSuggestion: function (index) {
      if (!this.searchSuggestions.length) {
        return;
      }

      if (index < 0) {
        this.focusSearchInput();
        return;
      }

      var suggestionIndex = Math.min(index, this.searchSuggestions.length - 1);

      this.$nextTick(
        function () {
          var suggestion = this.$refs && this.$refs['search-suggestion-' + suggestionIndex];

          if (Array.isArray(suggestion)) {
            suggestion = suggestion[0];
          }

          if (suggestion && suggestion.$el) {
            suggestion = suggestion.$el;
          }

          if (suggestion && typeof suggestion.focus === 'function') {
            suggestion.focus();
          }
        }.bind(this)
      );
    },
    handleDocumentClick: function (event) {
      var panel = this.$refs && this.$refs.menuPanel;

      if (this.isMenuOpen && panel && !panel.contains(event.target)) {
        this.closeMenu();
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    chooseCurrency: function (code) {
      setCurrency(code);
    },
    chooseUnit: function (unit) {
      setMeasurementUnit(unit);
    },
    chooseSound: function (enabled) {
      var next = setSoundEnabled(enabled);

      if (next) {
        playTick(1.1);
      }
    },
    openCommandPalette: function () {
      this.closeMenu();
      playTick(1.1);
      this.$emit('open-command-palette');
    },
    suggestionThumb: function (product) {
      return import.meta.env.BASE_URL + product.image + '-480.webp';
    },
    openCart: function () {
      this.$emit('open-cart');
    },
    isCurrentRoute: function (path) {
      return this.$route.path === path;
    },
    submitSearch: function () {
      this.closeMenu();
      this.closeSearchSuggestions();
      this.$emit('submit-search');
    },
    toggleSearchField: function () {
      this.isSearchFieldOpen = !this.isSearchFieldOpen;

      if (this.isSearchFieldOpen) {
        this.$nextTick(this.focusSearchInput);
      }
    },
    toggleMenu: function () {
      this.isMenuOpen = !this.isMenuOpen;
    },
    updateSearch: function (event) {
      this.isSearchSuggestionsOpen = true;
      this.$emit('update-search-input', event.target.value);
    }
  },
  template: `
      <header class="site-header" :class="{ 'menu-open': isMenuOpen }" @focusout="closeMenuWhenFocusLeaves">
        <button
          class="menu-icon"
          type="button"
          :aria-label="menuButtonLabel"
          :aria-expanded="String(isMenuOpen)"
          aria-controls="primary-navigation"
          ref="menuButton"
          @click.stop="toggleMenu"
          @keydown.escape.prevent="closeMenu(true)"
        >
          <span aria-hidden="true"></span>
          <span aria-hidden="true"></span>
        </button>

        <transition name="menu">
          <div v-if="isMenuOpen" class="menu-shade"></div>
        </transition>
        <transition name="menu" :duration="{ enter: 760, leave: 260 }">
          <nav
            id="primary-navigation"
            ref="menuPanel"
            class="menu-panel"
            aria-label="Primary navigation"
            v-show="isMenuOpen"
            @keydown.escape.prevent="closeMenu(true)"
          >
            <ul>
              <li :style="{ '--i': 0 }">
                <router-link to="/" :aria-current="isCurrentRoute('/') ? 'page' : null" @click="closeMenu">
                  Home
                </router-link>
              </li>
              <li :style="{ '--i': 1 }">
                <router-link to="/products" :aria-current="isCurrentRoute('/products') ? 'page' : null" @click="closeMenu">
                  Shop
                </router-link>
              </li>
              <li :style="{ '--i': 2 }">
                <router-link to="/collections" :aria-current="$route.path.indexOf('/collections') === 0 ? 'page' : null" @click="closeMenu">
                  Collections
                </router-link>
              </li>
              <li :style="{ '--i': 3 }">
                <router-link to="/lookbook" :aria-current="isCurrentRoute('/lookbook') ? 'page' : null" @click="closeMenu">
                  Lookbook
                </router-link>
              </li>
              <li :style="{ '--i': 4 }">
                <router-link to="/studio" :aria-current="isCurrentRoute('/studio') ? 'page' : null" @click="closeMenu">
                  Studio
                </router-link>
              </li>
              <li :style="{ '--i': 5 }">
                <router-link to="/archive" :aria-current="isCurrentRoute('/archive') ? 'page' : null" @click="closeMenu">
                  Archive
                </router-link>
              </li>
              <li :style="{ '--i': 6 }">
                <router-link to="/materials" :aria-current="isCurrentRoute('/materials') ? 'page' : null" @click="closeMenu">
                  Materials
                </router-link>
              </li>
              <li :style="{ '--i': 7 }">
                <router-link to="/journal" :aria-current="$route.path.indexOf('/journal') === 0 ? 'page' : null" @click="closeMenu">
                  Journal
                </router-link>
              </li>
              <li :style="{ '--i': 8 }">
                <router-link to="/wishlist" :aria-current="isCurrentRoute('/wishlist') ? 'page' : null" @click="closeMenu">
                  Wishlist <span v-if="wishlistCount" class="menu-count">{{ wishlistCount }}</span>
                </router-link>
              </li>
              <li :style="{ '--i': 9 }">
                <router-link to="/compare" :aria-current="isCurrentRoute('/compare') ? 'page' : null" :aria-label="comparisonLinkLabel" @click="closeMenu">
                  Compare <span v-if="comparisonCount" class="menu-count" aria-hidden="true" :data-count="comparisonCount"></span>
                </router-link>
              </li>
              <li :style="{ '--i': 10 }">
                <router-link to="/orders" :aria-current="isCurrentRoute('/orders') ? 'page' : null" @click="closeMenu">
                  Receipts
                </router-link>
              </li>
              <li :style="{ '--i': 11 }">
                <router-link to="/cart" :aria-current="isCurrentRoute('/cart') ? 'page' : null" @click="closeMenu">
                  Bag
                </router-link>
              </li>
            </ul>
            <div class="menu-preferences">
              <div class="pref-row">
                <button type="button" class="button button-outline menu-index-btn" @click="openCommandPalette">
                  Quick Find
                </button>
              </div>
              <div class="pref-row" role="group" aria-label="Display currency">
                <span class="pref-label">Currency</span>
                <div class="pref-pills">
                  <button
                    v-for="code in currencies"
                    :key="code"
                    type="button"
                    :class="{ active: preferences.currency === code }"
                    :aria-pressed="String(preferences.currency === code)"
                    @click="chooseCurrency(code)"
                  >{{ code }}</button>
                </div>
              </div>
              <div class="pref-row" role="group" aria-label="Measurement units">
                <span class="pref-label">Units</span>
                <div class="pref-pills">
                  <button
                    type="button"
                    :class="{ active: preferences.unit === 'cm' }"
                    :aria-pressed="String(preferences.unit === 'cm')"
                    @click="chooseUnit('cm')"
                  >cm</button>
                  <button
                    type="button"
                    :class="{ active: preferences.unit === 'in' }"
                    :aria-pressed="String(preferences.unit === 'in')"
                    @click="chooseUnit('in')"
                  >in</button>
                </div>
              </div>
              <div class="pref-row" role="group" aria-label="Atelier sound effects">
                <span class="pref-label">Sound</span>
                <div class="pref-pills">
                  <button
                    type="button"
                    :class="{ active: !preferences.sound }"
                    :aria-pressed="String(!preferences.sound)"
                    @click="chooseSound(false)"
                  >Off</button>
                  <button
                    type="button"
                    :class="{ active: preferences.sound }"
                    :aria-pressed="String(preferences.sound)"
                    @click="chooseSound(true)"
                  >On</button>
                </div>
              </div>
            </div>
          </nav>
        </transition>

        <router-link to="/" class="wordmark">Style Ease</router-link>
        <router-link to="/products" class="header-link" :aria-current="isCurrentRoute('/products') ? 'page' : null">Shop</router-link>
        <router-link to="/collections" class="header-link" :aria-current="$route.path.indexOf('/collections') === 0 ? 'page' : null">Collections</router-link>
        <router-link to="/lookbook" class="header-link header-link-extra" :aria-current="isCurrentRoute('/lookbook') ? 'page' : null">Lookbook</router-link>
        <router-link to="/studio" class="header-link header-link-extra" :aria-current="isCurrentRoute('/studio') ? 'page' : null">Studio</router-link>
        <router-link to="/archive" class="header-link header-link-extra" :aria-current="isCurrentRoute('/archive') ? 'page' : null">Archive</router-link>
        <router-link to="/wishlist" class="header-link" :aria-current="isCurrentRoute('/wishlist') ? 'page' : null" :aria-label="wishlistLinkLabel">
          Wishlist <span class="header-count" aria-hidden="true"><transition name="count"><span v-if="wishlistCount" :key="wishlistCount">{{ wishlistCount }}</span></transition></span>
        </router-link>

        <form
          ref="searchContainer"
          class="search-container"
          :class="{ 'is-open': isSearchFieldOpen }"
          role="search"
          @submit.prevent="submitSearch"
          @focusout="handleSearchFocusOut"
        >
          <label class="sr-only" for="site-search">Search Style Ease</label>
          <input
            id="site-search"
            type="search"
            role="combobox"
            placeholder="Search"
            class="search-input"
            autocomplete="off"
            aria-autocomplete="list"
            :aria-controls="hasSearchSuggestions ? 'search-suggestions' : null"
            :aria-describedby="searchValue.trim() ? 'search-suggestions-status' : null"
            :aria-expanded="String(hasSearchSuggestions)"
            :value="searchValue"
            ref="searchInput"
            @focus="isSearchSuggestionsOpen = true"
            @input="updateSearch"
            @keydown.down.prevent="focusSuggestion(0)"
            @keydown.escape.prevent="closeSearchSuggestions"
          >
          <button class="search-button" type="submit" aria-label="Search">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </button>
          <p id="search-suggestions-status" class="sr-only" role="status" aria-live="polite">
            {{ searchSuggestionStatus }}
          </p>
          <ul
            v-if="hasSearchSuggestions"
            id="search-suggestions"
            class="search-suggestions"
            aria-label="Search suggestions"
          >
            <li v-for="(product, index) in searchSuggestions" :key="product.id">
              <router-link
                :to="'/product/' + product.id"
                :ref="'search-suggestion-' + index"
                @click="closeSearchSuggestions"
                @keydown.down.prevent="focusSuggestion(index + 1)"
                @keydown.escape.prevent="focusSearchInput"
                @keydown.up.prevent="focusSuggestion(index - 1)"
              >
                <img
                  class="suggestion-thumb"
                  :src="suggestionThumb(product)"
                  alt=""
                  width="36"
                  height="45"
                  loading="lazy"
                />
                <span class="suggestion-copy">
                  <span class="suggestion-name">{{ product.name }}</span>
                  <span class="suggestion-meta">{{ product.category }} · {{ product.collection }}</span>
                </span>
                <strong>{{ formatPrice(product.price) }}</strong>
              </router-link>
            </li>
          </ul>
        </form>

        <button
          class="search-toggle"
          type="button"
          :aria-label="isSearchFieldOpen ? 'Close search field' : 'Open search field'"
          :aria-expanded="String(isSearchFieldOpen)"
          @click="toggleSearchField"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="7"></circle>
            <line x1="21" y1="21" x2="16" y2="16"></line>
          </svg>
        </button>

        <button
          class="palette-trigger"
          type="button"
          @click="openCommandPalette"
        >
          Quick Find
        </button>

        <button class="shopping-bag" type="button" :aria-label="cartButtonLabel" @click="openCart">
          Bag
          <span class="bag-count" aria-hidden="true"><transition name="count"><span :key="cartCount">{{ cartCount }}</span></transition></span>
        </button>
      </header>
  `
};
