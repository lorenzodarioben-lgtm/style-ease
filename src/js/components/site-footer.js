import { categoryLinks, products } from '../data/catalog.js';
import { collections } from '../data/collections.js';
import {
  CURRENCIES,
  setCurrency,
  setMeasurementUnit,
  setSoundEnabled,
  userPreferences
} from '../utils/commerce.js';
import { playTick } from '../utils/sound.js';

export default {
  name: 'SiteFooter',
  data: function () {
    return {
      categories: categoryLinks,
      collections: collections,
      currencies: Object.values(CURRENCIES),
      preferences: userPreferences,
      styleCount: products.length
    };
  },
  methods: {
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
    }
  },
  template: `
    <footer class="site-footer">
      <div class="footer-body">
        <div class="footer-brand">
          <p class="footer-wordmark">Style Ease</p>
          <p class="footer-note">
            An architectural fashion storefront demo spanning {{ styleCount }} pieces across four curated collections.
            You can browse, fill a bag and place a demo order, but nothing is charged or shipped.
          </p>
          <div class="footer-prefs">
            <div class="pref-row" role="group" aria-label="Footer currency selector">
              <span class="pref-label">Currency (static reference)</span>
              <div class="pref-pills">
                <button
                  v-for="currency in currencies"
                  :key="currency.code"
                  type="button"
                  :class="{ active: preferences.currency === currency.code }"
                  :aria-pressed="String(preferences.currency === currency.code)"
                  @click="chooseCurrency(currency.code)"
                >{{ currency.label }}</button>
              </div>
            </div>
            <div class="pref-row" role="group" aria-label="Footer measurement units">
              <span class="pref-label">Measurements</span>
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
            <div class="pref-row" role="group" aria-label="Footer atelier sound">
              <span class="pref-label">Atelier Sound</span>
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
        </div>

        <nav class="footer-columns" aria-label="Footer">
          <div>
            <h2 class="footer-heading">Shop</h2>
            <ul class="footer-links">
              <li><router-link to="/products">All Styles</router-link></li>
              <li v-for="category in categories" :key="category.name">
                <router-link :to="{ path: '/products', query: { category: category.name } }">{{ category.name }}</router-link>
              </li>
            </ul>
          </div>

          <div>
            <h2 class="footer-heading">Collections</h2>
            <ul class="footer-links">
              <li><router-link to="/collections">All Collections</router-link></li>
              <li><router-link to="/lookbook">The Lookbook</router-link></li>
              <li><router-link to="/studio">Style Studio</router-link></li>
              <li><router-link to="/archive">The Archive</router-link></li>
              <li><router-link to="/materials">Materials Lab</router-link></li>
              <li><router-link to="/journal">The Cut Journal</router-link></li>
              <li v-for="collection in collections" :key="collection.slug">
                <router-link :to="'/collections/' + collection.slug">{{ collection.number }} · {{ collection.name }}</router-link>
              </li>
            </ul>
          </div>

          <div>
            <h2 class="footer-heading">Client</h2>
            <ul class="footer-links">
              <li><router-link to="/wishlist">Wishlist</router-link></li>
              <li><router-link to="/compare">Compare</router-link></li>
              <li><router-link to="/cart">Shopping Bag</router-link></li>
              <li><router-link to="/orders">Demo Receipts</router-link></li>
              <li><a href="https://unsplash.com" rel="noopener">Original Photography (Unsplash)</a></li>
            </ul>
          </div>
        </nav>
      </div>
    </footer>
  `
};
