import '../../css/catalogue.css';
import { filterOptions, products } from '../data/catalog.js';
import {
  cloneProduct,
  createEmptyFilters,
  createSelectedCartItem,
  filterProducts,
  formatPrice,
  getDefaultSize,
  sortProducts,
  toggleListValue
} from '../utils/catalog-utils.js';
import { createCatalogueQuery, readCatalogueQuery } from '../utils/catalogue-state.js';
import { closeDialog } from '../dialog.js';
import HeartButton from '../components/heart-button.js';
import ProductImage from '../components/product-image.js';
import QuickShop from '../components/quick-shop.js';

function getTotalPages(searchQuery, filters, itemsPerPage) {
  return Math.max(
    1,
    Math.ceil(filterProducts(products, searchQuery, filters).length / itemsPerPage)
  );
}

function queriesMatch(source, target) {
  var sourceKeys = Object.keys(source || {});
  var targetKeys = Object.keys(target || {});

  return (
    sourceKeys.length === targetKeys.length &&
    sourceKeys.every(function (key) {
      return target[key] === source[key];
    })
  );
}

export default {
  name: 'ProductsPage',
  components: {
    HeartButton,
    ProductImage,
    QuickShop
  },
  emits: ['add-to-cart', 'add-to-wishlist', 'remove-from-wishlist', 'toggle-comparison'],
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
    wishlist: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    return {
      activeFilterDropdown: null,
      currentPage: 1,
      filterOptions: filterOptions,
      filters: createEmptyFilters(),
      itemsPerPage: 12,
      quickShopProduct: null,
      quickShopTrigger: null,
      searchQuery: '',
      sortBy: 'featured'
    };
  },
  created: function () {
    this.applyRouteState();
  },
  mounted: function () {
    document.addEventListener('click', this.handleDocumentClick);
  },
  beforeUnmount: function () {
    document.removeEventListener('click', this.handleDocumentClick);
  },
  computed: {
    hasActiveFilters: function () {
      return Boolean(
        this.searchQuery ||
        this.filters.size.length ||
        this.filters.color.length ||
        this.filters.priceRange ||
        this.filters.category.length ||
        this.filters.inStock
      );
    },
    catalogueStatus: function () {
      if (!this.processedProducts.length) {
        return 'No matching styles.';
      }

      var firstStyle = (this.currentPage - 1) * this.itemsPerPage + 1;
      var lastStyle = Math.min(firstStyle + this.itemsPerPage - 1, this.processedProducts.length);

      return (
        'Showing styles ' +
        firstStyle +
        ' to ' +
        lastStyle +
        ' of ' +
        this.processedProducts.length +
        '.'
      );
    },
    pages: function () {
      return Array.from({ length: this.totalPages }, function (_, index) {
        return index + 1;
      });
    },
    paginatedProducts: function () {
      var start = (this.currentPage - 1) * this.itemsPerPage;

      return this.processedProducts.slice(start, start + this.itemsPerPage);
    },
    processedProducts: function () {
      return sortProducts(filterProducts(products, this.searchQuery, this.filters), this.sortBy);
    },
    noResultsMessage: function () {
      return this.searchQuery
        ? 'No products match your search or selected filters'
        : 'No products match your selected filters';
    },
    paginationStatus: function () {
      if (!this.processedProducts.length) {
        return 'No matching styles.';
      }

      return 'Page ' + this.currentPage + ' of ' + this.totalPages + '.';
    },
    totalPages: function () {
      return Math.ceil(this.processedProducts.length / this.itemsPerPage);
    }
  },
  watch: {
    '$route.query': function () {
      this.applyRouteState();
    },
    processedProducts: function () {
      if (this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages || 1;
      }
    }
  },
  methods: {
    addToCart: function (product) {
      this.$emit('add-to-cart', cloneProduct(product));
    },
    closeDialog: closeDialog,
    closeFilterDropdown: function (restoreFocus) {
      var activeDropdown = this.activeFilterDropdown;

      this.activeFilterDropdown = null;

      if (restoreFocus && activeDropdown && this.$refs) {
        this.$nextTick(function () {
          var trigger = this.$refs['filter-' + activeDropdown];

          if (trigger && typeof trigger.focus === 'function') {
            trigger.focus();
          }
        });
      }
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    applyRouteState: function () {
      var routeState = readCatalogueQuery(this.$route.query);
      var currentPage = Math.min(
        routeState.currentPage,
        getTotalPages(routeState.searchQuery, routeState.filters, this.itemsPerPage)
      );

      this.currentPage = currentPage;
      this.filters = routeState.filters;
      this.searchQuery = routeState.searchQuery;
      this.sortBy = routeState.sortBy;

      var canonicalQuery = createCatalogueQuery({
        currentPage: currentPage,
        filters: routeState.filters,
        searchQuery: routeState.searchQuery,
        sortBy: routeState.sortBy
      });

      if (!queriesMatch(this.$route.query, canonicalQuery)) {
        this.$router.replace({
          path: '/products',
          query: canonicalQuery
        });
      }
    },
    applyPriceFilter: function (range) {
      this.filters.priceRange =
        this.filters.priceRange && this.filters.priceRange.label === range.label ? null : range;
      this.resetPageAndSync();
    },
    clearFilters: function () {
      this.activeFilterDropdown = null;
      this.filters = createEmptyFilters();
      this.searchQuery = '';
      this.resetPageAndSync();
    },
    goToPage: function (page) {
      if (page === this.currentPage) {
        return;
      }

      this.currentPage = page;
      this.syncRoute();
      this.focusProductResults();
    },
    handleDocumentClick: function (event) {
      var filterBar = this.$refs && this.$refs.filterBar;

      if (this.activeFilterDropdown && filterBar && !filterBar.contains(event.target)) {
        this.closeFilterDropdown();
      }
    },
    nextPage: function () {
      if (this.currentPage < this.totalPages) {
        this.goToPage(this.currentPage + 1);
      }
    },
    closeQuickShop: function () {
      var trigger = this.quickShopTrigger;

      this.quickShopProduct = null;
      this.quickShopTrigger = null;

      if (trigger && typeof trigger.focus === 'function') {
        this.$nextTick(function () {
          trigger.focus();
        });
      }
    },
    openQuickShop: function (product, event) {
      this.quickShopProduct = cloneProduct(product);
      this.quickShopTrigger = event && event.currentTarget ? event.currentTarget : null;
    },
    paginationButtonLabel: function (page) {
      return page === this.currentPage ? 'Page ' + page + ', current page' : 'Page ' + page;
    },
    previousPage: function () {
      if (this.currentPage > 1) {
        this.goToPage(this.currentPage - 1);
      }
    },
    removeSearch: function () {
      this.searchQuery = '';
      this.resetPageAndSync();
    },
    removePriceFilter: function () {
      this.filters.priceRange = null;
      this.resetPageAndSync();
    },
    toggleInStockFilter: function () {
      this.filters.inStock = !this.filters.inStock;
      this.resetPageAndSync();
    },
    setSort: function (sortBy) {
      this.sortBy = sortBy;
      this.resetPageAndSync();
    },
    toggleCategoryFilter: function (category) {
      toggleListValue(this.filters.category, category);
      this.resetPageAndSync();
    },
    toggleColorFilter: function (color) {
      toggleListValue(this.filters.color, color);
      this.resetPageAndSync();
    },
    toggleFilterDropdown: function (type) {
      var isOpening = this.activeFilterDropdown !== type;

      this.activeFilterDropdown = isOpening ? type : null;

      if (isOpening) {
        this.$nextTick(
          function () {
            this.focusFirstFilterOption(type);
          }.bind(this)
        );
      }
    },
    filterButtonLabel: function (label, selectedCount) {
      return selectedCount ? label + ', ' + selectedCount + ' selected' : label;
    },
    filterOptionRef: function (type, index) {
      return index === 0 ? 'filter-option-' + type : null;
    },
    focusFirstFilterOption: function (type) {
      var option = this.$refs && this.$refs['filter-option-' + type];

      if (Array.isArray(option)) {
        option = option[0];
      }

      if (option && typeof option.focus === 'function') {
        option.focus();
      }
    },
    focusProductResults: function () {
      this.$nextTick(
        function () {
          var results = this.$refs && this.$refs.productResults;

          if (results && typeof results.focus === 'function') {
            results.focus();
          }
        }.bind(this)
      );
    },
    isFilterValueActive: function (type, value) {
      return this.filters[type].indexOf(value) > -1;
    },
    isCompared: function (product) {
      return this.comparison.some(function (item) {
        return item.id === product.id;
      });
    },
    isSaved: function (product) {
      return this.wishlist.some(function (item) {
        return item.id === product.id;
      });
    },
    // Saves the usual size and first colour. Removing clears every saved version of the style.
    toggleSaved: function (product) {
      if (this.isSaved(product)) {
        this.wishlist
          .filter(function (item) {
            return item.id === product.id;
          })
          .forEach(
            function (item) {
              this.$emit('remove-from-wishlist', item);
            }.bind(this)
          );
        return;
      }

      this.$emit(
        'add-to-wishlist',
        createSelectedCartItem(product, getDefaultSize(product), product.colors[0] || '')
      );
    },
    toggleSizeFilter: function (size) {
      toggleListValue(this.filters.size, size);
      this.resetPageAndSync();
    },
    resetPageAndSync: function () {
      this.currentPage = 1;
      this.syncRoute();
    },
    syncRoute: function () {
      this.$router.replace({
        path: '/products',
        query: createCatalogueQuery({
          currentPage: this.currentPage,
          filters: this.filters,
          searchQuery: this.searchQuery,
          sortBy: this.sortBy
        })
      });
    }
  },
  template: `
      <div class="container catalogue">
        <div class="page-heading">
          <h1 class="page-title">Product Catalogue</h1>
          <p class="page-count" role="status" aria-live="polite">{{ catalogueStatus }}</p>
        </div>

        <div ref="filterBar" class="filter-bar" @keydown.escape.prevent="closeFilterDropdown(true)">
          <div class="filter-dropdown-container">
            <button
              class="filter-button"
              type="button"
              ref="filter-category"
              :aria-expanded="String(activeFilterDropdown === 'category')"
              aria-controls="category-filter-options"
              :aria-label="filterButtonLabel('Category filter', filters.category.length)"
              @click.stop="toggleFilterDropdown('category')"
            >
              Category <span v-if="filters.category.length" class="filter-badge" aria-hidden="true" :data-count="filters.category.length"></span>
            </button>
            <transition name="panel">
            <div v-if="activeFilterDropdown === 'category'" id="category-filter-options" class="filter-dropdown">
              <h2>Category</h2>
              <div class="filter-options">
                <button
                  v-for="(option, index) in filterOptions.categories"
                  :key="option"
                  :ref="filterOptionRef('category', index)"
                  type="button"
                  class="filter-option"
                  :class="{ active: isFilterValueActive('category', option) }"
                  :aria-pressed="String(isFilterValueActive('category', option))"
                  @click="toggleCategoryFilter(option)"
                >
                  {{ option }}
                </button>
              </div>
            </div>
            </transition>
          </div>

          <div class="filter-dropdown-container">
            <button
              class="filter-button"
              type="button"
              ref="filter-size"
              :aria-expanded="String(activeFilterDropdown === 'size')"
              aria-controls="size-filter-options"
              :aria-label="filterButtonLabel('Size filter', filters.size.length)"
              @click.stop="toggleFilterDropdown('size')"
            >
              Size <span v-if="filters.size.length" class="filter-badge" aria-hidden="true" :data-count="filters.size.length"></span>
            </button>
            <transition name="panel">
            <div v-if="activeFilterDropdown === 'size'" id="size-filter-options" class="filter-dropdown">
              <h2>Size</h2>
              <div class="filter-options">
                <button
                  v-for="(option, index) in filterOptions.sizes"
                  :key="option"
                  :ref="filterOptionRef('size', index)"
                  type="button"
                  class="filter-option"
                  :class="{ active: isFilterValueActive('size', option) }"
                  :aria-pressed="String(isFilterValueActive('size', option))"
                  @click="toggleSizeFilter(option)"
                >
                  {{ option }}
                </button>
              </div>
            </div>
            </transition>
          </div>

          <div class="filter-dropdown-container">
            <button
              class="filter-button"
              type="button"
              ref="filter-color"
              :aria-expanded="String(activeFilterDropdown === 'color')"
              aria-controls="color-filter-options"
              :aria-label="filterButtonLabel('Colour filter', filters.color.length)"
              @click.stop="toggleFilterDropdown('color')"
            >
              Colour <span v-if="filters.color.length" class="filter-badge" aria-hidden="true" :data-count="filters.color.length"></span>
            </button>
            <transition name="panel">
            <div v-if="activeFilterDropdown === 'color'" id="color-filter-options" class="filter-dropdown">
              <h2>Colour</h2>
              <div class="filter-options">
                <button
                  v-for="(option, index) in filterOptions.colors"
                  :key="option"
                  :ref="filterOptionRef('color', index)"
                  type="button"
                  class="filter-option"
                  :class="{ active: isFilterValueActive('color', option) }"
                  :aria-pressed="String(isFilterValueActive('color', option))"
                  @click="toggleColorFilter(option)"
                >
                  {{ option }}
                </button>
              </div>
            </div>
            </transition>
          </div>

          <div class="filter-dropdown-container">
            <button
              class="filter-button"
              type="button"
              ref="filter-price"
              :aria-expanded="String(activeFilterDropdown === 'price')"
              aria-controls="price-filter-options"
              :aria-label="filters.priceRange ? 'Price filter, 1 selected' : 'Price filter'"
              @click.stop="toggleFilterDropdown('price')"
            >
              Price <span v-if="filters.priceRange" class="filter-badge" aria-hidden="true" data-count="1"></span>
            </button>
            <transition name="panel">
            <div v-if="activeFilterDropdown === 'price'" id="price-filter-options" class="filter-dropdown">
              <h2>Price</h2>
              <div class="filter-options">
                <button
                  v-for="(range, index) in filterOptions.priceRanges"
                  :key="range.label"
                  :ref="filterOptionRef('price', index)"
                  type="button"
                  class="filter-option"
                  :class="{ active: filters.priceRange && filters.priceRange.label === range.label }"
                  :aria-pressed="String(Boolean(filters.priceRange && filters.priceRange.label === range.label))"
                  @click="applyPriceFilter(range)"
                >
                  {{ range.label }}
                </button>
              </div>
            </div>
            </transition>
          </div>

          <button
            class="filter-button"
            type="button"
            :class="{ active: filters.inStock }"
            :aria-pressed="String(filters.inStock)"
            @click="toggleInStockFilter"
          >
            In stock
          </button>

          <label class="catalogue-sort" for="catalogue-sort">
            <span>Sort by</span>
            <select id="catalogue-sort" :value="sortBy" @change="setSort($event.target.value)">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </label>
        </div>

        <div v-if="hasActiveFilters" class="active-filters" role="group" aria-label="Active filters">
          <button v-if="searchQuery" class="filter-tag" type="button" :aria-label="'Remove keyword ' + searchQuery" @click="removeSearch">
            “{{ searchQuery }}”
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button v-for="category in filters.category" :key="'category-' + category" class="filter-tag" type="button" :aria-label="'Remove category filter ' + category" @click="toggleCategoryFilter(category)">
            {{ category }}
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button v-for="size in filters.size" :key="'size-' + size" class="filter-tag" type="button" :aria-label="'Remove size filter ' + size" @click="toggleSizeFilter(size)">
            Size {{ size }}
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button v-for="color in filters.color" :key="'color-' + color" class="filter-tag" type="button" :aria-label="'Remove colour filter ' + color" @click="toggleColorFilter(color)">
            {{ color }}
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button v-if="filters.priceRange" class="filter-tag" type="button" :aria-label="'Remove price filter ' + filters.priceRange.label" @click="removePriceFilter">
            {{ filters.priceRange.label }}
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button v-if="filters.inStock" class="filter-tag" type="button" :aria-label="'Remove in-stock filter'" @click="toggleInStockFilter">
            In stock
            <span class="cross" aria-hidden="true"></span>
          </button>

          <button class="text-button" type="button" @click="clearFilters">Clear all</button>
        </div>

        <div ref="productResults" class="product-results" tabindex="-1" aria-label="Products" role="region">
          <transition-group tag="div" name="shuffle" class="product-grid">
            <article class="product-item" data-card v-for="(product, index) in paginatedProducts" :key="product.id">
              <div class="product-media">
                <router-link
                  class="product-card-link"
                  :to="'/product/' + product.id"
                  :aria-label="'View details for ' + product.name"
                >
                  <product-image
                    :src="product.image"
                    alt=""
                    :data-photo="product.id"
                    :loading="index < 4 ? 'eager' : 'lazy'"
                    sizes="(max-width: 768px) 50vw, (max-width: 1100px) 33vw, 25vw"
                  ></product-image>
                </router-link>
                <heart-button
                  :is-saved="isSaved(product)"
                  :label="isSaved(product) ? 'Remove ' + product.name + ' from wishlist' : 'Save ' + product.name + ' to wishlist'"
                  @toggle="toggleSaved(product)"
                ></heart-button>
                <button
                  class="quick-add-overlay"
                  type="button"
                  :aria-label="product.stock === 0 ? 'Sold out: ' + product.name : 'Quick add ' + product.name + ' to bag'"
                  :disabled="product.stock === 0"
                  @click.stop="openQuickShop(product, $event)"
                >
                  <span class="quick-add-label">{{ product.stock === 0 ? 'Sold out' : 'Quick add' }}</span>
                  <span v-if="product.stock > 0" class="plus" aria-hidden="true"></span>
                </button>
              </div>
              <div class="product-info">
                <h2 class="product-name">
                  <router-link :to="'/product/' + product.id">{{ product.name }}</router-link>
                </h2>
                <p class="card-price">{{ formatPrice(product.price) }}</p>
                <p class="product-colours">{{ product.colors.join(', ') }}</p>
                <button
                  class="text-button compare-toggle"
                  type="button"
                  :aria-label="(isCompared(product) ? 'Comparing ' : 'Compare ') + product.name"
                  :aria-pressed="String(isCompared(product))"
                  @click="$emit('toggle-comparison', product)"
                >
                  {{ isCompared(product) ? 'Comparing' : 'Compare' }}
                </button>
              </div>
            </article>
          </transition-group>
        </div>

        <div v-if="processedProducts.length === 0" class="empty-state" role="status">
          <p>{{ noResultsMessage }}</p>
          <button class="button" type="button" @click="clearFilters">Show everything</button>
        </div>

        <transition :css="false" @leave="closeDialog">
        <quick-shop
          v-if="quickShopProduct"
          :cart="cart"
          :product="quickShopProduct"
          @add-to-cart="addToCart"
          @close="closeQuickShop"
        ></quick-shop>
        </transition>

        <p class="sr-only" role="status" aria-live="polite">{{ paginationStatus }}</p>
        <nav class="pagination" v-if="totalPages > 1" :aria-label="'Product pages. ' + paginationStatus">
          <button type="button" aria-label="Previous page" :disabled="currentPage === 1" @click="previousPage">Previous</button>
          <button
            type="button"
            v-for="page in pages"
            :key="page"
            :class="{ active: currentPage === page }"
            :aria-current="currentPage === page ? 'page' : null"
            :aria-label="paginationButtonLabel(page)"
            :disabled="currentPage === page"
            @click="goToPage(page)"
          >
            {{ page }}
          </button>
          <button type="button" aria-label="Next page" :disabled="currentPage === totalPages" @click="nextPage">Next</button>
        </nav>
      </div>
  `
};
