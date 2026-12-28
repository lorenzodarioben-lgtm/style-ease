import '../../css/lookbook.css';
import { collections } from '../data/collections.js';
import { lookbookSpreads } from '../data/lookbook.js';
import { playTick } from '../utils/sound.js';
import LookbookSpread from '../components/lookbook-spread.js';

export default {
  name: 'LookbookPage',
  components: {
    LookbookSpread
  },
  emits: ['add-to-cart', 'add-look-to-cart'],
  data: function () {
    return {
      activeCapsule: '',
      capsules: collections,
      peelOverride: null,
      peelTick: 0
    };
  },
  computed: {
    totalLooks: function () {
      return lookbookSpreads.length;
    },
    visibleSpreads: function () {
      if (!this.activeCapsule) {
        return lookbookSpreads;
      }

      return lookbookSpreads.filter(
        function (spread) {
          return spread.capsule === this.activeCapsule;
        }.bind(this)
      );
    }
  },
  methods: {
    jumpToSpread: function (spreadId) {
      playTick(1.05);

      if (this.activeCapsule) {
        this.activeCapsule = '';
      }

      this.$nextTick(function () {
        var target = document.getElementById('look-' + spreadId);

        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    },
    peelAll: function (target) {
      playTick(target > 50 ? 1.15 : 0.85);
      this.peelOverride = target;
      this.peelTick += 1;
    },
    selectCapsule: function (capsuleName) {
      playTick(1);
      this.activeCapsule = this.activeCapsule === capsuleName ? '' : capsuleName;
    }
  },
  template: `
    <div class="container lookbook-page">
      <header class="lookbook-head">
        <div>
          <p class="lookbook-kicker">AW26 · Shoppable Editorial Study</p>
          <h1 class="page-title">The Lookbook</h1>
          <p class="lookbook-intro">
            Eight architectural silhouettes captured in overcast monochrome and daylight. Drag the vertical blade on any plate to peel silver-gelatin grey into colour, inspect numbered garments, or add a full look to your bag.
          </p>
        </div>

        <div class="action-buttons">
          <button type="button" class="lookbook-pill" @click="peelAll(100)">Show All Colour</button>
          <button type="button" class="lookbook-pill" @click="peelAll(null)">Reset Split</button>
          <router-link to="/archive" class="text-button">Open Archive</router-link>
        </div>
      </header>

      <div class="lookbook-toolbar">
        <div class="lookbook-filters" role="group" aria-label="Filter lookbook by collection">
          <button
            type="button"
            class="lookbook-pill"
            :class="{ active: activeCapsule === '' }"
            :aria-pressed="String(activeCapsule === '')"
            @click="selectCapsule('')"
          >
            All Looks ({{ totalLooks }})
          </button>
          <button
            v-for="capsule in capsules"
            :key="capsule.slug"
            type="button"
            class="lookbook-pill"
            :class="{ active: activeCapsule === capsule.name }"
            :aria-pressed="String(activeCapsule === capsule.name)"
            @click="selectCapsule(capsule.name)"
          >
            {{ capsule.name }}
          </button>
        </div>

        <div class="lookbook-jumps" role="group" aria-label="Jump to look">
          <button
            v-for="spread in visibleSpreads"
            :key="spread.id"
            type="button"
            class="lookbook-pill"
            :aria-label="'Jump to Look ' + spread.number + ': ' + spread.title"
            @click="jumpToSpread(spread.id)"
          >
            {{ spread.number }}
          </button>
        </div>
      </div>

      <div class="lookbook-spreads">
        <lookbook-spread
          v-for="(spread, spreadIndex) in visibleSpreads"
          :key="spread.id + '-' + peelTick"
          :spread="spread"
          :eager="spreadIndex === 0"
          :peel-override="peelOverride"
          @add-to-cart="$emit('add-to-cart', $event)"
          @add-look-to-cart="$emit('add-look-to-cart', $event)"
        ></lookbook-spread>
      </div>
    </div>
  `
};
