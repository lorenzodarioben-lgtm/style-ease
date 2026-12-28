import '../../css/command-palette.css';
import { categoryLinks, products } from '../data/catalog.js';
import { collections } from '../data/collections.js';
import { createEmptyFilters, filterProducts, formatPrice } from '../utils/catalog-utils.js';
import { CURRENCIES, setCurrency, userPreferences } from '../utils/commerce.js';
import { playTick, toggleAtelierSound } from '../utils/sound.js';

export const RECENT_SEARCHES_KEY = 'style-ease-recent-searches-v1';
const DISCOVERY_CHIPS = ['Oversized', 'Wool', 'Selvedge', 'Tailoring', 'Boots', 'Utility'];
const FEATURED_DEFAULT_IDS = [25, 34, 39, 45];
const CURRENCY_CODES = Object.keys(CURRENCIES);

function readRecentSearches() {
  try {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    var raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    var parsed = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed)
      ? parsed
          .filter(function (entry) {
            return typeof entry === 'string' && entry.trim();
          })
          .slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(entries) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(entries.slice(0, 5)));
    }
  } catch {
    // Ignore private-mode storage blocks.
  }
}

function isEditableElement(target) {
  if (!target) {
    return false;
  }

  var tag = target.tagName;

  return (
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable)
  );
}

export default {
  name: 'CommandPalette',
  props: {
    cartCount: {
      type: Number,
      default: 0
    },
    isOpen: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close', 'open', 'open-cart'],
  data: function () {
    return {
      activeIndex: 0,
      discoveryChips: DISCOVERY_CHIPS,
      preferences: userPreferences,
      query: '',
      recentSearches: readRecentSearches(),
      returnFocusEl: null
    };
  },
  computed: {
    trimmedQuery: function () {
      return this.query.trim();
    },
    lowerQuery: function () {
      return this.trimmedQuery.toLowerCase();
    },
    matchedProducts: function () {
      if (!this.trimmedQuery) {
        return FEATURED_DEFAULT_IDS.map(function (id) {
          return products.find(function (product) {
            return product.id === id;
          });
        }).filter(Boolean);
      }

      var q = this.lowerQuery;

      return filterProducts(products, this.trimmedQuery, createEmptyFilters())
        .slice()
        .sort(function (a, b) {
          var aName = a.name.toLowerCase().indexOf(q) > -1 ? 1 : 0;
          var bName = b.name.toLowerCase().indexOf(q) > -1 ? 1 : 0;

          return bName - aName;
        })
        .slice(0, 6);
    },
    matchedCapsules: function () {
      var q = this.lowerQuery;

      return collections.filter(function (capsule) {
        return (
          !q ||
          capsule.name.toLowerCase().indexOf(q) > -1 ||
          capsule.tagline.toLowerCase().indexOf(q) > -1
        );
      });
    },
    matchedCategories: function () {
      var q = this.lowerQuery;

      if (!q) {
        return [];
      }

      return categoryLinks.filter(function (category) {
        return category.name.toLowerCase().indexOf(q) > -1;
      });
    },
    matchedActions: function () {
      var q = this.lowerQuery;
      var actions = [
        {
          action: 'route',
          badge: 'ST',
          id: 'action-studio',
          meta: 'Compose outfits across all 96 pieces',
          right: 'Atelier',
          title: 'Style Studio',
          to: '/studio'
        },
        {
          action: 'route',
          badge: 'AR',
          id: 'action-archive',
          meta: 'Full-screen interactive garment gallery',
          right: 'Gallery',
          title: 'The Archive',
          to: '/archive'
        },
        {
          action: 'route',
          badge: 'LB',
          id: 'action-lookbook',
          meta: 'Eight seasonal shoppable spreads',
          right: 'Editorial',
          title: 'The Lookbook',
          to: '/lookbook'
        },
        {
          action: 'route',
          badge: 'ML',
          id: 'action-materials',
          meta: 'Six architectural textile, provenance & care dossiers',
          right: 'Craft',
          title: 'Materials Lab',
          to: '/materials'
        },
        {
          action: 'route',
          badge: 'JN',
          id: 'action-journal',
          meta: 'Four essays on architectural weight & light',
          right: 'Reading',
          title: 'The Cut Journal',
          to: '/journal'
        },
        {
          action: 'cart',
          badge: 'BG',
          id: 'action-cart',
          meta: 'View items currently in your bag',
          right: this.cartCount + (this.cartCount === 1 ? ' item' : ' items'),
          title: 'Shopping Bag'
        },
        {
          action: 'sound',
          badge: 'AU',
          id: 'action-sound',
          meta: 'Subtle interface sound effects',
          right: this.preferences.sound ? 'On' : 'Off',
          title: 'Sound Effects'
        },
        {
          action: 'currency',
          badge: this.preferences.currency,
          id: 'action-currency',
          meta: 'Switch display currency (USD / AUD / EUR / GBP)',
          right: this.preferences.currency,
          title: 'Display Currency'
        }
      ];

      return actions.filter(function (item) {
        return (
          !q || item.title.toLowerCase().indexOf(q) > -1 || item.meta.toLowerCase().indexOf(q) > -1
        );
      });
    },
    sections: function () {
      var list = [];

      if (this.matchedProducts.length) {
        list.push({
          id: 'styles',
          items: this.matchedProducts.map(function (product) {
            return {
              action: 'route',
              id: 'product-' + product.id,
              meta: product.sku + ' · ' + product.collection + ' · ' + product.fit,
              right: formatPrice(product.price),
              thumb: import.meta.env.BASE_URL + product.image + '-480.webp',
              title: product.name,
              to: '/product/' + product.id
            };
          }),
          label: this.trimmedQuery ? 'Styles' : 'Featured Editions'
        });
      }

      if (this.matchedCapsules.length) {
        list.push({
          id: 'capsules',
          items: this.matchedCapsules.map(function (capsule) {
            return {
              action: 'route',
              badge: capsule.number,
              id: 'capsule-' + capsule.slug,
              meta: capsule.tagline,
              right: 'Collection',
              title: capsule.name,
              to: '/collections/' + capsule.slug
            };
          }),
          label: 'Collections'
        });
      }

      if (this.matchedCategories.length) {
        list.push({
          id: 'categories',
          items: this.matchedCategories.map(function (category) {
            return {
              action: 'route',
              badge: 'CT',
              id: 'category-' + category.name,
              meta: 'Filter catalogue by ' + category.name,
              right: 'Category',
              title: category.name,
              to: { path: '/products', query: { category: category.name } }
            };
          }),
          label: 'Categories'
        });
      }

      if (this.matchedActions.length) {
        list.push({
          id: 'actions',
          items: this.matchedActions,
          label: 'Pages & Settings'
        });
      }

      return list;
    },
    flatItems: function () {
      var items = [];

      this.sections.forEach(function (section) {
        section.items.forEach(function (item) {
          items.push(item);
        });
      });

      return items;
    }
  },
  watch: {
    isOpen: function (open) {
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('palette-is-open', open);
      }

      if (open) {
        this.returnFocusEl = typeof document !== 'undefined' ? document.activeElement : null;
        this.activeIndex = 0;
        this.$nextTick(
          function () {
            var input = this.$refs && this.$refs.input;

            if (input && typeof input.focus === 'function') {
              input.focus();
              if (typeof input.select === 'function') {
                input.select();
              }
            }
          }.bind(this)
        );
      } else if (this.returnFocusEl && typeof this.returnFocusEl.focus === 'function') {
        var target = this.returnFocusEl;

        this.returnFocusEl = null;
        this.$nextTick(function () {
          target.focus();
        });
      }
    },
    query: function () {
      this.activeIndex = 0;
    }
  },
  mounted: function () {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleGlobalKeydown);
    }
  },
  beforeUnmount: function () {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleGlobalKeydown);
    }

    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('palette-is-open');
    }
  },
  methods: {
    applyChip: function (term) {
      playTick(1.05);
      this.query = term;
      this.$nextTick(
        function () {
          var input = this.$refs && this.$refs.input;

          if (input && typeof input.focus === 'function') {
            input.focus();
          }
        }.bind(this)
      );
    },
    clearRecent: function () {
      this.recentSearches = [];
      writeRecentSearches([]);
    },
    close: function () {
      this.$emit('close');
    },
    executeItem: function (item) {
      if (!item) {
        if (this.trimmedQuery) {
          this.saveRecent(this.trimmedQuery);
          this.$router.push({ path: '/products', query: { q: this.trimmedQuery } });
          this.close();
        }
        return;
      }

      playTick(1.15);

      if (this.trimmedQuery) {
        this.saveRecent(this.trimmedQuery);
      }

      if (item.action === 'route') {
        this.$router.push(item.to);
        this.close();
      } else if (item.action === 'cart') {
        this.close();
        this.$emit('open-cart');
      } else if (item.action === 'sound') {
        toggleAtelierSound();
      } else if (item.action === 'currency') {
        var idx = CURRENCY_CODES.indexOf(this.preferences.currency);
        var next = CURRENCY_CODES[(idx + 1) % CURRENCY_CODES.length];

        setCurrency(next);
      }
    },
    flatIndexOf: function (itemId) {
      return this.flatItems.findIndex(function (entry) {
        return entry.id === itemId;
      });
    },
    handleGlobalKeydown: function (event) {
      if ((event.metaKey || event.ctrlKey) && String(event.key).toLowerCase() === 'k') {
        event.preventDefault();

        if (this.isOpen) {
          this.close();
        } else {
          playTick(1.1);
          this.$emit('open');
        }
        return;
      }

      if (
        !this.isOpen &&
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) {
          return;
        }

        event.preventDefault();
        playTick(1.1);
        this.$emit('open');
      }
    },
    handleInputKeydown: function (event) {
      var total = this.flatItems.length;

      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      } else if (event.key === 'ArrowDown' && total > 0) {
        event.preventDefault();
        this.activeIndex = (this.activeIndex + 1) % total;
      } else if (event.key === 'ArrowUp' && total > 0) {
        event.preventDefault();
        this.activeIndex = (this.activeIndex - 1 + total) % total;
      } else if (event.key === 'Enter') {
        event.preventDefault();
        this.executeItem(this.flatItems[this.activeIndex] || null);
      }
    },
    saveRecent: function (term) {
      var cleaned = String(term || '').trim();

      if (!cleaned) {
        return;
      }

      var next = [cleaned].concat(
        this.recentSearches.filter(function (item) {
          return item.toLowerCase() !== cleaned.toLowerCase();
        })
      );

      this.recentSearches = next.slice(0, 5);
      writeRecentSearches(this.recentSearches);
    }
  },
  template: `
    <div v-if="isOpen" class="palette-backdrop" @click.self="close">
      <div
        class="palette-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-palette-title"
        @keydown.escape.prevent="close"
      >
        <h2 id="command-palette-title" class="sr-only">Quick Find</h2>

        <div class="palette-head">
          <label class="sr-only" for="command-palette-input">Search garments, collections or pages</label>
          <input
            id="command-palette-input"
            ref="input"
            v-model="query"
            type="search"
            class="palette-input"
            placeholder="Search garments, collections or pages…"
            autocomplete="off"
            @keydown="handleInputKeydown"
          >
          <button type="button" class="palette-esc" aria-label="Close quick find" @click="close">
            <span class="cross" aria-hidden="true"></span>
          </button>
        </div>

        <div class="palette-body">
          <div v-if="!trimmedQuery && recentSearches.length" class="palette-chips-wrap">
            <div class="palette-group-head">
              <span class="palette-group-label">Recent</span>
              <button type="button" class="text-button" @click="clearRecent">Clear</button>
            </div>
            <div class="palette-chips">
              <button
                v-for="term in recentSearches"
                :key="term"
                type="button"
                class="palette-chip"
                @click="applyChip(term)"
              >
                {{ term }}
              </button>
            </div>
          </div>

          <div v-if="!trimmedQuery" class="palette-chips-wrap">
            <span class="palette-group-label">Explore</span>
            <div class="palette-chips">
              <button
                v-for="chip in discoveryChips"
                :key="chip"
                type="button"
                class="palette-chip"
                @click="applyChip(chip)"
              >
                {{ chip }}
              </button>
            </div>
          </div>

          <template v-if="sections.length">
            <section v-for="section in sections" :key="section.id" :aria-label="section.label">
              <div class="palette-group-head">
                <span class="palette-group-label">{{ section.label }}</span>
              </div>
              <ul class="palette-list">
                <li v-for="item in section.items" :key="item.id">
                  <button
                    type="button"
                    class="palette-item"
                    :class="{ 'is-active': flatIndexOf(item.id) === activeIndex }"
                    @pointerenter="activeIndex = flatIndexOf(item.id)"
                    @click="executeItem(item)"
                  >
                    <img
                      v-if="item.thumb"
                      class="palette-thumb"
                      :src="item.thumb"
                      alt=""
                      width="34"
                      height="42"
                    >
                    <span v-else class="palette-badge" aria-hidden="true">{{ item.badge }}</span>
                    <span class="palette-item-copy">
                      <span class="palette-item-title">{{ item.title }}</span>
                      <span class="palette-item-meta">{{ item.meta }}</span>
                    </span>
                    <span class="palette-item-right">{{ item.right }}</span>
                  </button>
                </li>
              </ul>
            </section>
          </template>
          <p v-else class="palette-empty">
            No matching styles or commands for “{{ trimmedQuery }}”. Press Enter to search the full catalogue.
          </p>
        </div>

        <div class="palette-foot">
          <span>Select any item or press Enter to search the catalogue</span>
        </div>
      </div>
    </div>
  `
};
