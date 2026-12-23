const HEART =
  'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z';

// The heart fills from its centre and gives one soft beat when a style is saved. It never beats
// on arrival, only in answer to the shopper.
export default {
  name: 'HeartButton',
  emits: ['toggle'],
  props: {
    isSaved: {
      type: Boolean,
      default: false
    },
    label: {
      type: String,
      required: true
    }
  },
  data: function () {
    return {
      heart: HEART,
      isBeating: false
    };
  },
  methods: {
    toggle: function () {
      this.isBeating = !this.isSaved;
      this.$emit('toggle');
    }
  },
  template: `
    <button
      class="heart"
      type="button"
      :class="{ 'is-saved': isSaved, 'is-beating': isBeating }"
      :aria-label="label"
      :aria-pressed="String(isSaved)"
      @click.stop="toggle"
      @animationend="isBeating = false"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path class="heart-line" :d="heart" />
        <path class="heart-fill" :d="heart" />
      </svg>
    </button>
  `
};
