import '../../css/materials.css';
import { findProductById, formatPrice } from '../utils/catalog-utils.js';
import { getProductsForMaterial, materialsArchive } from '../data/materials.js';
import { playTick, setAmbientResonance } from '../utils/sound.js';
import ProductImage from '../components/product-image.js';

export default {
  name: 'MaterialsPage',
  components: {
    ProductImage
  },
  data: function () {
    return {
      activeSlug: '',
      colourMap: {}
    };
  },
  computed: {
    studies: function () {
      return materialsArchive.map(function (entry) {
        var matching = getProductsForMaterial(entry);
        var hero = findProductById(entry.heroProductId) || matching[0];

        return Object.assign({}, entry, {
          count: matching.length,
          heroImage: hero ? hero.image : 'img/p25',
          heroProductId: hero ? hero.id : entry.heroProductId,
          heroProductName: hero ? hero.name : entry.name,
          previewPieces: matching.slice(0, 4)
        });
      });
    },
    visibleStudies: function () {
      if (!this.activeSlug) {
        return this.studies;
      }

      return this.studies.filter(
        function (study) {
          return study.slug === this.activeSlug;
        }.bind(this)
      );
    }
  },
  mounted: function () {
    setAmbientResonance(true);

    if (this.$route && this.$route.query && this.$route.query.material) {
      var requested = String(this.$route.query.material);
      var match = materialsArchive.find(function (entry) {
        return entry.slug === requested;
      });

      if (match) {
        this.activeSlug = match.slug;
      }
    }
  },
  beforeUnmount: function () {
    setAmbientResonance(false);
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    isColour: function (slug) {
      return Boolean(this.colourMap[slug]);
    },
    selectFilter: function (slug) {
      playTick(1.05);
      this.activeSlug = this.activeSlug === slug ? '' : slug;
    },
    toggleColour: function (slug) {
      playTick(1.1);
      this.colourMap = Object.assign(
        {},
        this.colourMap,
        (function (k, v) {
          var patch = {};

          patch[k] = v;
          return patch;
        })(slug, !this.colourMap[slug])
      );
    }
  },
  template: `
    <div class="container materials-page">
      <div class="materials-head">
        <div>
          <h1 class="page-title">Materials Lab</h1>
          <p class="materials-intro">
            Six core textiles across all 96 pieces—mill provenance, cloth weights, structure notes and care protocols.
          </p>
        </div>
        <router-link to="/products" class="text-button">Browse all 96 styles</router-link>
      </div>

      <div class="materials-nav" role="group" aria-label="Filter textile families">
        <button
          type="button"
          class="materials-pill"
          :class="{ active: activeSlug === '' }"
          :aria-pressed="String(activeSlug === '')"
          @click="selectFilter('')"
        >
          All 6 Textiles
        </button>
        <button
          v-for="study in studies"
          :key="study.slug"
          type="button"
          class="materials-pill"
          :class="{ active: activeSlug === study.slug }"
          :aria-pressed="String(activeSlug === study.slug)"
          @click="selectFilter(study.slug)"
        >
          {{ study.number }} · {{ study.name }}
        </button>
      </div>

      <div class="materials-list">
        <article
          v-for="study in visibleStudies"
          :id="'material-' + study.slug"
          :key="study.slug"
          class="material-study"
        >
          <div class="material-stage">
            <div class="material-plate-wrap" data-card>
              <product-image
                :src="study.heroImage"
                :alt="study.name + ' editorial textile study'"
                :colour="isColour(study.slug)"
                iris
                sizes="(max-width: 960px) 100vw, 48vw"
              ></product-image>
              <div class="material-plate-hud">
                <router-link :to="'/product/' + study.heroProductId" class="material-plate-link">
                  Featured: {{ study.heroProductName }}
                </router-link>
                <button
                  type="button"
                  class="material-colour-btn"
                  :class="{ active: isColour(study.slug) }"
                  :aria-pressed="String(isColour(study.slug))"
                  @click="toggleColour(study.slug)"
                >
                  {{ isColour(study.slug) ? 'Silver B&W' : 'Colour' }}
                </button>
              </div>
            </div>
          </div>

          <div class="material-dossier">
            <div class="material-meta-row">
              <span class="material-num">{{ study.number }} / 06</span>
              <span class="card-price">{{ study.count }} styles in archive</span>
            </div>

            <h2 class="material-title">{{ study.name }}</h2>
            <p class="material-summary">{{ study.summary }}</p>

            <dl class="material-specs">
              <div><dt>Weight / Gauge</dt><dd>{{ study.weightRange }}</dd></div>
              <div><dt>Provenance</dt><dd>{{ study.origin }}</dd></div>
              <div><dt>Drape &amp; Structure</dt><dd>{{ study.drape }}</dd></div>
              <div><dt>Climate Role</dt><dd>{{ study.weather }}</dd></div>
            </dl>

            <div class="material-care-box">
              <h3>Longevity Care Protocol</h3>
              <p>{{ study.care }}</p>
            </div>

            <div>
              <div class="material-pieces-head">
                <h3>Made in {{ study.name }}</h3>
                <router-link
                  :to="{ path: '/products', query: { q: study.searchTerm } }"
                  class="text-button"
                >
                  Shop all {{ study.count }} styles
                </router-link>
              </div>
              <div class="material-pieces-grid">
                <router-link
                  v-for="piece in study.previewPieces"
                  :key="piece.id"
                  :to="'/product/' + piece.id"
                  class="material-piece-card"
                >
                  <product-image
                    :src="piece.image"
                    alt=""
                    :data-photo="piece.id"
                    sizes="(max-width: 560px) 46vw, 12vw"
                  ></product-image>
                  <span class="material-piece-name">{{ piece.name }}</span>
                  <span class="material-piece-price">{{ formatPrice(piece.price) }}</span>
                </router-link>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  `
};
