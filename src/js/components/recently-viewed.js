import '../../css/strip.css';
import { formatPrice } from '../utils/catalog-utils.js';
import ProductImage from './product-image.js';

export default {
  name: 'RecentlyViewed',
  components: {
    ProductImage
  },
  props: {
    products: {
      type: Array,
      default: function () {
        return [];
      }
    },
    sectionId: {
      type: String,
      default: 'recently-viewed-title'
    },
    title: {
      type: String,
      default: 'Recently Viewed'
    }
  },
  methods: {
    formatPrice: function (price) {
      return formatPrice(price);
    }
  },
  template: `
    <section v-if="products.length" class="product-strip" :aria-labelledby="sectionId">
      <h2 :id="sectionId" class="section-title">{{ title }}</h2>
      <ul class="strip-grid" data-scroller>
        <li v-for="product in products" :key="product.id">
          <router-link :to="'/product/' + product.id" class="strip-card">
            <product-image
              :src="product.image"
              alt=""
              :data-photo="product.id"
              sizes="(max-width: 768px) 60vw, 25vw"
            ></product-image>
            <span class="card-name">{{ product.name }}</span>
            <span class="card-price">{{ formatPrice(product.price) }}</span>
          </router-link>
        </li>
      </ul>
    </section>
  `
};
