import '../../css/journal.css';
import { findJournalEssay, journalEssays } from '../data/journal.js';
import { lookbookSpreads } from '../data/lookbook.js';
import { findProductById, formatPrice } from '../utils/catalog-utils.js';
import { buildStudioRoute } from '../utils/studio.js';
import LookbookSpread from '../components/lookbook-spread.js';
import ProductImage from '../components/product-image.js';

export default {
  name: 'JournalPage',
  components: {
    LookbookSpread,
    ProductImage
  },
  emits: ['add-look-to-cart', 'add-to-cart'],
  data: function () {
    return {
      essays: journalEssays,
      readProgress: 0
    };
  },
  computed: {
    activeSlug: function () {
      return this.$route && this.$route.params ? this.$route.params.slug || '' : '';
    },
    activeEssay: function () {
      return this.activeSlug ? findJournalEssay(this.activeSlug) || null : null;
    },
    activeSpread: function () {
      if (!this.activeEssay || !this.activeEssay.spreadId) {
        return null;
      }

      return (
        lookbookSpreads.find(
          function (spread) {
            return spread.id === this.activeEssay.spreadId;
          }.bind(this)
        ) || null
      );
    },
    leadEssay: function () {
      return this.essays[0] || null;
    },
    secondaryEssays: function () {
      return this.essays.slice(1);
    },
    featuredPieces: function () {
      if (!this.activeEssay) {
        return [];
      }

      return (this.activeEssay.productIds || [])
        .map(function (id) {
          return findProductById(id);
        })
        .filter(Boolean);
    },
    studioRoute: function () {
      if (!this.activeEssay) {
        return { path: '/studio' };
      }

      return buildStudioRoute(this.activeEssay.productIds, this.activeEssay.title);
    },
    nextEssay: function () {
      if (!this.activeEssay) {
        return null;
      }

      var idx = this.essays.findIndex(
        function (item) {
          return item.slug === this.activeEssay.slug;
        }.bind(this)
      );

      return this.essays[(idx + 1) % this.essays.length] || null;
    }
  },
  watch: {
    '$route.fullPath': function () {
      this.readProgress = 0;
    }
  },
  mounted: function () {
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', this.updateReadProgress, { passive: true });
      this.updateReadProgress();
    }
  },
  beforeUnmount: function () {
    if (typeof window !== 'undefined') {
      window.removeEventListener('scroll', this.updateReadProgress);
    }
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    },
    updateReadProgress: function () {
      if (!this.activeEssay || typeof document === 'undefined' || typeof window === 'undefined') {
        this.readProgress = 0;
        return;
      }

      var scrollable = document.documentElement.scrollHeight - window.innerHeight;

      this.readProgress =
        scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
    }
  },
  template: `
    <div class="container journal-page">
      <div
        v-if="activeEssay"
        class="journal-progress"
        role="progressbar"
        aria-label="Essay reading progress"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round(readProgress * 100)"
      >
        <span class="journal-progress-fill" :style="{ transform: 'scaleX(' + readProgress.toFixed(4) + ')' }"></span>
      </div>

      <template v-if="!activeSlug">
        <div class="journal-head">
          <div>
            <h1 class="page-title">The Cut Journal</h1>
            <p class="journal-intro">
              Four visual essays on architectural weight, monochrome light, Japanese selvedge and zero-logo permanence.
            </p>
          </div>
          <router-link to="/materials" class="text-button">Explore Materials Lab</router-link>
        </div>

        <article v-if="leadEssay" class="journal-lead" data-card>
          <router-link :to="'/journal/' + leadEssay.slug" class="journal-lead-media" data-cursor="Read">
            <product-image
              :src="leadEssay.heroImage"
              :alt="leadEssay.title"
              :widths="leadEssay.heroWidths"
              :width="1200"
              :height="900"
              loading="eager"
              sizes="(max-width: 960px) 100vw, 56vw"
            ></product-image>
          </router-link>
          <div class="journal-lead-body">
            <span class="journal-meta">{{ leadEssay.number }} · {{ leadEssay.collection }} · {{ leadEssay.readTime }}</span>
            <h2 class="journal-lead-title">
              <router-link :to="'/journal/' + leadEssay.slug">{{ leadEssay.title }}</router-link>
            </h2>
            <p class="journal-deck">{{ leadEssay.deck }}</p>
            <div>
              <router-link :to="'/journal/' + leadEssay.slug" class="button">Read Essay</router-link>
            </div>
          </div>
        </article>

        <div class="journal-grid">
          <article v-for="essay in secondaryEssays" :key="essay.slug" class="journal-card" data-card>
            <router-link :to="'/journal/' + essay.slug" :aria-label="'Read ' + essay.title" data-cursor="Read">
              <product-image
                :src="essay.heroImage"
                alt=""
                :widths="essay.heroWidths"
                :width="1200"
                :height="900"
                sizes="(max-width: 960px) 100vw, 32vw"
              ></product-image>
            </router-link>
            <span class="journal-meta">{{ essay.number }} · {{ essay.collection }} · {{ essay.readTime }}</span>
            <h2><router-link :to="'/journal/' + essay.slug">{{ essay.title }}</router-link></h2>
            <p>{{ essay.deck }}</p>
            <router-link :to="'/journal/' + essay.slug" class="text-button">Read essay</router-link>
          </article>
        </div>
      </template>

      <template v-else-if="activeEssay">
        <article>
          <header class="essay-header">
            <router-link to="/journal" class="text-button">All journal essays</router-link>
            <span class="journal-meta">
              Essay {{ activeEssay.number }} · {{ activeEssay.collection }} · {{ activeEssay.date }} · {{ activeEssay.readTime }}
            </span>
            <h1 class="essay-title">{{ activeEssay.title }}</h1>
            <p class="essay-deck">{{ activeEssay.deck }}</p>
          </header>

          <div class="essay-hero" data-card>
            <product-image
              :src="activeEssay.heroImage"
              :alt="activeEssay.title"
              :widths="activeEssay.heroWidths"
              :width="1200"
              :height="900"
              loading="eager"
              sizes="100vw"
            ></product-image>
          </div>

          <div class="essay-body">
            <blockquote class="essay-quote">“{{ activeEssay.leadQuote }}”</blockquote>
            <section v-for="section in activeEssay.sections" :key="section.heading" class="essay-section">
              <h2>{{ section.heading }}</h2>
              <p v-for="(paragraph, idx) in section.paragraphs" :key="idx">{{ paragraph }}</p>
            </section>
          </div>

          <section v-if="activeSpread" class="essay-spread-band" aria-label="Interactive essay plate">
            <lookbook-spread
              :spread="activeSpread"
              heading-tag="h2"
              @add-to-cart="$emit('add-to-cart', $event)"
              @add-look-to-cart="$emit('add-look-to-cart', $event)"
            ></lookbook-spread>
          </section>

          <section v-if="featuredPieces.length" class="essay-pieces" aria-labelledby="essay-pieces-title">
            <div class="essay-pieces-head">
              <h2 id="essay-pieces-title" class="section-title">Pieces in This Study</h2>
              <router-link :to="studioRoute" class="text-button">Style these pieces in Studio</router-link>
            </div>
            <div class="essay-pieces-grid">
              <router-link
                v-for="piece in featuredPieces"
                :key="piece.id"
                :to="'/product/' + piece.id"
                class="essay-piece-card"
                data-card
              >
                <product-image
                  :src="piece.image"
                  alt=""
                  :data-photo="piece.id"
                  sizes="(max-width: 960px) 48vw, 24vw"
                ></product-image>
                <span class="card-name">{{ piece.name }}</span>
                <span class="card-price">{{ formatPrice(piece.price) }}</span>
              </router-link>
            </div>
          </section>

          <nav v-if="nextEssay" class="essay-next" aria-label="Next essay">
            <div>
              <span class="journal-meta">Next Essay · {{ nextEssay.number }}</span>
              <h2><router-link :to="'/journal/' + nextEssay.slug">{{ nextEssay.title }}</router-link></h2>
            </div>
            <router-link :to="'/journal/' + nextEssay.slug" class="button button-outline">
              Read Next
            </router-link>
          </nav>
        </article>
      </template>

      <div v-else class="empty-state">
        <h1 class="page-title">Essay Not Found</h1>
        <p>This issue is not part of the current journal archive.</p>
        <router-link to="/journal" class="button">Back to The Cut Journal</router-link>
      </div>
    </div>
  `
};
