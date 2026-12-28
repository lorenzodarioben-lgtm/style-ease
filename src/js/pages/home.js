import { defineAsyncComponent } from 'vue';
import { categoryLinks, products } from '../data/catalog.js';
import { collections } from '../data/collections.js';
import { lookbookSpreads } from '../data/lookbook.js';
import ClothPlate from '../components/cloth-plate.js';
import LookbookSpread from '../components/lookbook-spread.js';
import ProductImage from '../components/product-image.js';
import RecentlyViewed from '../components/recently-viewed.js';
import StyleRunway from '../components/style-runway.js';
import { createFollower, hasFinePointer, prefersReducedMotion } from '../motion.js';
import { playTick } from '../utils/sound.js';
import '../../css/home.css';

const SpatialGlobe = defineAsyncComponent(function () {
  return import('../components/spatial-globe.js');
});

const FEATURED_STYLE_IDS = [2, 14, 7, 6, 12, 4, 11, 20];
const NEW_EDITION_IDS = [26, 28, 30, 35, 41, 46, 49, 50];

// How far each layer of the opening scene drifts, in pixels, as the pointer crosses the screen.
// Nearer layers travel further, and the far ones lean the other way.
const SCENE_DEPTHS = { back: 16, a: -7, b: -16, c: -30, front: -18 };
const INDEX_TILT = 14;

export default {
  name: 'HomePage',
  components: {
    ClothPlate,
    LookbookSpread,
    ProductImage,
    RecentlyViewed,
    SpatialGlobe,
    StyleRunway
  },
  emits: ['add-to-cart', 'add-look-to-cart'],
  props: {
    cart: {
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
    }
  },
  data: function () {
    return {
      activeCategory: 0,
      activeSpreadIndex: 0,
      categories: categoryLinks.map(function (category) {
        return Object.assign({}, category, {
          count: products.filter(function (product) {
            return product.category === category.name;
          }).length
        });
      }),
      capsules: collections.map(function (collection) {
        return Object.assign({}, collection, {
          count: products.filter(function (product) {
            return product.collection === collection.name;
          }).length
        });
      }),
      homeSpreads: lookbookSpreads.slice(0, 4),
      isGlobeMounted: false,
      isIndexLive: false,
      litFigure: ''
    };
  },
  computed: {
    activeHomeSpread: function () {
      return this.homeSpreads[this.activeSpreadIndex] || this.homeSpreads[0];
    },
    featuredStyles: function () {
      return FEATURED_STYLE_IDS.map(function (productId) {
        return products.find(function (product) {
          return product.id === productId;
        });
      }).filter(Boolean);
    },
    newEditions: function () {
      return NEW_EDITION_IDS.map(function (productId) {
        return products.find(function (product) {
          return product.id === productId;
        });
      }).filter(Boolean);
    },
    recentStyles: function () {
      var seen = {};

      return this.recentlyViewed
        .map(function (item) {
          return products.find(function (product) {
            return product.id === Number(item && item.id);
          });
        })
        .filter(function (product) {
          if (!product || seen[product.id]) {
            return false;
          }

          seen[product.id] = true;
          return true;
        })
        .slice(0, 6);
    }
  },
  mounted: function () {
    if (typeof IntersectionObserver === 'function' && this.$refs.globeBand) {
      this.globeObserver = new IntersectionObserver(
        function (entries) {
          if (
            entries.some(function (entry) {
              return entry.isIntersecting;
            })
          ) {
            this.isGlobeMounted = true;
            if (this.globeObserver) {
              this.globeObserver.disconnect();
              this.globeObserver = null;
            }
          }
        }.bind(this),
        { rootMargin: '500px 0px' }
      );
      this.globeObserver.observe(this.$refs.globeBand);
    } else {
      this.isGlobeMounted = true;
    }

    if (!hasFinePointer() || prefersReducedMotion()) {
      return;
    }

    this.sceneLayers = Object.keys(SCENE_DEPTHS).map(
      function (name) {
        return { depth: SCENE_DEPTHS[name] / 100, element: this.$refs[name], position: '' };
      }.bind(this)
    );
    this.sceneFollower = createFollower(this.moveScene, 4);
    this.photoFollower = createFollower(this.moveIndexPhoto, 7);
  },
  beforeUnmount: function () {
    if (this.globeObserver) {
      this.globeObserver.disconnect();
      this.globeObserver = null;
    }

    [this.sceneFollower, this.photoFollower].forEach(function (follower) {
      if (follower) {
        follower.stop();
      }
    });
  },
  methods: {
    // Pointing at one of the walkers brings her back into colour.
    lightFigure: function (name, event) {
      if (event.pointerType === 'mouse') {
        this.litFigure = name;
      }
    },
    selectHomeSpread: function (index) {
      playTick(1.05);
      this.activeSpreadIndex = index;
    },
    followIndex: function (event) {
      if (event.pointerType !== 'mouse') {
        return;
      }

      this.isIndexLive = true;

      if (this.photoFollower) {
        var box = this.$refs.index.getBoundingClientRect();

        this.photoFollower.to(
          event.clientX - box.left - box.width * 0.76,
          event.clientY - box.top - box.height * 0.54
        );
      }
    },
    leaveIndex: function () {
      this.isIndexLive = false;

      if (this.photoFollower) {
        this.photoFollower.to(0, 0);
      }
    },
    // The photograph trails the pointer and leans slightly into the direction it travels.
    moveIndexPhoto: function (x, y, speedX) {
      var tilt = Math.max(-7, Math.min(7, speedX * INDEX_TILT));

      this.$refs.photo.style.transform =
        'translate(' +
        (x * 0.5).toFixed(1) +
        'px, ' +
        (y * 0.55).toFixed(1) +
        'px) rotate(' +
        tilt.toFixed(2) +
        'deg)';
    },
    followScene: function (event) {
      if (this.sceneFollower && event.pointerType === 'mouse') {
        this.sceneFollower.to(
          (event.clientX / window.innerWidth - 0.5) * 200,
          (event.clientY / window.innerHeight - 0.5) * 200
        );
      }
    },
    moveScene: function (x, y) {
      this.sceneLayers.forEach(function (layer) {
        var position =
          (x * layer.depth).toFixed(1) + 'px ' + (y * layer.depth * 0.48).toFixed(1) + 'px';

        // The far layers move less than a tenth of a pixel in many frames.
        if (position !== layer.position) {
          layer.position = position;
          layer.element.style.translate = position;
        }
      });
    }
  },
  template: `
      <div>
        <section class="hero" @pointermove="followScene">
          <div class="hero-stage">
            <div class="hero-light" aria-hidden="true"></div>
            <h1 class="hero-title">
              <span class="sr-only">Angular Fashion</span>
              <span ref="back" class="hero-word is-back" aria-hidden="true">
                <span class="hero-line">Angular</span>
              </span>
              <span ref="front" class="hero-word is-front" aria-hidden="true">
                <span class="hero-line">Fashion</span>
              </span>
            </h1>
            <div ref="a" class="hero-figure is-a">
              <product-image src="img/hero-a" :reveal="false" :colour="litFigure === 'a'" :widths="[360, 472]" :width="472" :height="1349" alt="" loading="eager" sizes="(max-width: 768px) 36vw, 16vw"></product-image>
              <span class="hero-hit" @pointerenter="lightFigure('a', $event)" @pointerleave="lightFigure('', $event)"></span>
            </div>
            <div ref="b" class="hero-figure is-b">
              <product-image src="img/hero-b" :reveal="false" :colour="litFigure === 'b'" :widths="[360, 616]" :width="616" :height="1560" alt="" loading="eager" fetch-priority="high" sizes="(max-width: 768px) 46vw, 20vw"></product-image>
              <span class="hero-hit" @pointerenter="lightFigure('b', $event)" @pointerleave="lightFigure('', $event)"></span>
            </div>
            <div ref="c" class="hero-figure is-c">
              <product-image src="img/hero-c" :reveal="false" :colour="litFigure === 'c'" :widths="[360, 712]" :width="712" :height="1860" alt="Three models walking in black and grey sweats and trousers" loading="eager" fetch-priority="high" sizes="(max-width: 768px) 54vw, 24vw"></product-image>
              <span class="hero-hit" @pointerenter="lightFigure('c', $event)" @pointerleave="lightFigure('', $event)"></span>
            </div>
            <div class="hero-floor" aria-hidden="true"></div>
            <router-link to="/products" class="button hero-cta">Explore Collection</router-link>
          </div>
        </section>

        <style-runway :products="featuredStyles" section-id="featured-styles-title" title="Featured Styles"></style-runway>

        <section class="home-cut-study" aria-labelledby="home-cut-title">
          <div class="section-heading-row home-cut-head">
            <div>
              <p class="home-cut-kicker">Drag the line to reveal colour</p>
              <h2 id="home-cut-title" class="section-title">The Lookbook</h2>
            </div>
            <div class="home-cut-controls">
              <div class="home-cut-tabs" role="group" aria-label="Choose lookbook spread">
                <button
                  v-for="(spread, index) in homeSpreads"
                  :key="spread.id"
                  type="button"
                  class="lookbook-pill"
                  :class="{ active: activeSpreadIndex === index }"
                  :aria-pressed="String(activeSpreadIndex === index)"
                  @click="selectHomeSpread(index)"
                >
                  {{ spread.capsule }}
                </button>
              </div>
              <router-link to="/lookbook" class="text-button">View all 8 looks</router-link>
            </div>
          </div>

          <lookbook-spread
            v-if="activeHomeSpread"
            :spread="activeHomeSpread"
            heading-tag="h3"
            @add-to-cart="$emit('add-to-cart', $event)"
            @add-look-to-cart="$emit('add-look-to-cart', $event)"
          ></lookbook-spread>
        </section>

        <section class="home-capsules" aria-labelledby="home-capsules-title">
          <div class="section-heading-row">
            <h2 id="home-capsules-title" class="section-title">Collections</h2>
            <router-link to="/collections" class="text-button">View all</router-link>
          </div>
          <div class="capsules-grid">
            <router-link
              v-for="capsule in capsules"
              :key="capsule.slug"
              :to="'/collections/' + capsule.slug"
              class="capsule-card"
              data-card
              data-cursor="Explore"
            >
              <cloth-plate
                :src="capsule.image"
                alt=""
                :widths="[640, 1200]"
                :width="1200"
                :height="900"
                sizes="(max-width: 768px) 100vw, 50vw"
              ></cloth-plate>
              <div class="capsule-card-meta">
                <span class="capsule-number">{{ capsule.number }}</span>
                <h3>{{ capsule.name }}</h3>
                <span class="card-price">{{ capsule.count }} styles</span>
              </div>
              <p class="capsule-card-tagline">{{ capsule.tagline }}</p>
            </router-link>
          </div>
        </section>

        <section ref="globeBand" class="home-globe-band" aria-label="The Archive gallery">
          <spatial-globe
            v-if="isGlobeMounted"
            :cart="cart"
            embedded
            :show-collection-filters="false"
            heading="The Archive"
            subtitle="Drag to explore"
            @add-to-cart="$emit('add-to-cart', $event)"
          ></spatial-globe>
          <div v-else class="home-globe-placeholder" aria-hidden="true"></div>
        </section>

        <recently-viewed
          :products="newEditions"
          section-id="new-editions-title"
          title="New Editions"
        ></recently-viewed>

        <section
          ref="index"
          class="categories"
          :class="{ 'is-live': isIndexLive }"
          aria-labelledby="categories-title"
          @pointermove="followIndex"
          @pointerleave="leaveIndex"
        >
          <h2 id="categories-title" class="section-title">Shop by Category</h2>
          <ul class="category-list">
            <li v-for="(category, index) in categories" :key="category.name">
              <router-link
                class="category-link"
                :to="{ path: '/products', query: { category: category.name } }"
                @pointerenter="activeCategory = index"
                @focus="activeCategory = index"
              >
                <product-image :src="category.image" alt="" sizes="(max-width: 768px) 50vw, 33vw"></product-image>
                <h3>{{ category.name }}</h3>
                <span class="card-price">{{ category.count }} {{ category.count === 1 ? 'style' : 'styles' }}</span>
              </router-link>
            </li>
          </ul>
          <div ref="photo" class="category-photo" aria-hidden="true">
            <div class="category-reel" :style="{ transform: 'translateY(' + (activeCategory * -100) / categories.length + '%)' }">
              <product-image
                v-for="(category, index) in categories"
                :key="category.name"
                :src="category.image"
                alt=""
                :colour="isIndexLive && index === activeCategory"
                :reveal="false"
                sizes="22vw"
              ></product-image>
            </div>
          </div>
        </section>

        <p class="statement">
          Precision-crafted style that cuts through the ordinary. Embrace geometric elegance and bold architectural design.
        </p>

        <section class="home-house-band" aria-label="Editorial house studies">
          <router-link to="/journal" class="home-house-door" data-cursor="Read">
            <span class="home-house-meta">04 Visual Essays</span>
            <h2>The Cut Journal</h2>
            <p>Studies on architectural wool weight, silver-to-daylight photography, raw Japanese selvedge and quiet metalwork.</p>
            <span class="text-button">Read the journal</span>
          </router-link>
          <router-link to="/materials" class="home-house-door" data-cursor="Explore">
            <span class="home-house-meta">06 Textile Dossiers</span>
            <h2>Materials Lab</h2>
            <p>Mill provenance, weight specifications, care protocols and archive pieces across wool, merino, selvedge, calfskin and ripstop.</p>
            <span class="text-button">Enter Materials Lab</span>
          </router-link>
        </section>

        <recently-viewed
          :products="recentStyles"
          section-id="home-recently-viewed-title"
          title="Recently Viewed"
        ></recently-viewed>
      </div>
  `
};
