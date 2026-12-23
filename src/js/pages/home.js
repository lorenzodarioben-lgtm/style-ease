import { categoryLinks, products } from '../data/catalog.js';
import ProductImage from '../components/product-image.js';
import RecentlyViewed from '../components/recently-viewed.js';
import StyleRunway from '../components/style-runway.js';
import { createFollower, hasFinePointer, prefersReducedMotion } from '../motion.js';
import '../../css/home.css';

const FEATURED_STYLE_IDS = [2, 14, 7, 6, 12, 4, 11, 20];

// How far each layer of the opening scene drifts, in pixels, as the pointer crosses the screen.
// Nearer layers travel further, and the far ones lean the other way.
const SCENE_DEPTHS = { back: 9, a: -4, b: -9, c: -18, front: -11 };
const INDEX_TILT = 14;

export default {
  name: 'HomePage',
  components: {
    ProductImage,
    RecentlyViewed,
    StyleRunway
  },
  props: {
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
      categories: categoryLinks.map(function (category) {
        return Object.assign({}, category, {
          count: products.filter(function (product) {
            return product.category === category.name;
          }).length
        });
      }),
      isIndexLive: false,
      litFigure: ''
    };
  },
  computed: {
    featuredStyles: function () {
      return FEATURED_STYLE_IDS.map(function (productId) {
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
          (x * layer.depth).toFixed(1) + 'px ' + (y * layer.depth * 0.4).toFixed(1) + 'px';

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

        <recently-viewed
          :products="recentStyles"
          section-id="home-recently-viewed-title"
          title="Recently Viewed"
        ></recently-viewed>
      </div>
  `
};
