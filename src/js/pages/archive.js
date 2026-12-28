import SpatialGlobe from '../components/spatial-globe.js';

export default {
  name: 'ArchivePage',
  components: {
    SpatialGlobe
  },
  emits: ['add-to-cart'],
  props: {
    cart: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  template: `
    <spatial-globe
      :cart="cart"
      @add-to-cart="$emit('add-to-cart', $event)"
    ></spatial-globe>
  `
};
