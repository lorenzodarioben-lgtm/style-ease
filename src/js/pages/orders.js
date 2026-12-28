import '../../css/commerce.css';
import { formatPrice } from '../utils/catalog-utils.js';
import { getPackagingOption, getShippingOption } from '../utils/commerce.js';

const DEMO_TIMELINE = [
  { id: 'logged', label: 'Order logged' },
  { id: 'prep', label: 'Atelier prep' },
  { id: 'check', label: 'Quality check' },
  { id: 'dispatch', label: 'Demo dispatched' }
];

export default {
  name: 'OrdersPage',
  emits: ['clear-demo-data', 'reorder-order'],
  props: {
    orders: {
      type: Array,
      default: function () {
        return [];
      }
    }
  },
  data: function () {
    return {
      isClearConfirmationVisible: false,
      printingReceiptId: '',
      timelineStages: DEMO_TIMELINE
    };
  },
  mounted: function () {
    this.focusSelectedReceipt();
    window.addEventListener('afterprint', this.clearPrintReceipt);
  },
  beforeUnmount: function () {
    window.removeEventListener('afterprint', this.clearPrintReceipt);
    this.clearPrintReceipt();
  },
  watch: {
    '$route.query.receipt': function () {
      this.focusSelectedReceipt();
    }
  },
  methods: {
    cancelClearDemoData: function () {
      this.isClearConfirmationVisible = false;
    },
    clearPrintReceipt: function () {
      this.printingReceiptId = '';

      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('printing-receipt');
      }
    },
    confirmClearDemoData: function () {
      this.$emit('clear-demo-data');
      this.isClearConfirmationVisible = false;
    },
    formatPrice: function (price) {
      return formatPrice(price);
    },
    packagingLabel: function (order) {
      return order && order.packagingOption ? getPackagingOption(order.packagingOption).label : '';
    },
    shippingLabel: function (order) {
      return order && order.shippingMethod ? getShippingOption(order.shippingMethod).label : '';
    },
    simulatedStageIndex: function (order) {
      if (!order || !order.createdAt) {
        return 1;
      }

      var ageMinutes = Math.max(0, (Date.now() - Date.parse(order.createdAt)) / 60000);

      if (Number.isNaN(ageMinutes) || ageMinutes < 1) {
        return 1;
      }

      if (ageMinutes < 15) {
        return 2;
      }

      return 3;
    },
    openClearDemoData: function () {
      this.isClearConfirmationVisible = true;

      this.$nextTick(
        function () {
          var cancelButton = this.$refs && this.$refs.cancelClearDemoData;

          if (cancelButton && typeof cancelButton.focus === 'function') {
            cancelButton.focus();
          }
        }.bind(this)
      );
    },
    formatDate: function (dateValue) {
      var date = new Date(dateValue);

      return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
    },
    formatDelivery: function (order) {
      var customer = order && order.customer;

      if (!customer || !customer.name) {
        return 'Delivery details are only available in the current session.';
      }

      return [customer.name, customer.address, customer.city, customer.postcode]
        .filter(Boolean)
        .join(', ');
    },
    focusSelectedReceipt: function () {
      var receiptId = this.getSelectedReceiptId();

      if (!receiptId || !this.$refs) {
        return;
      }

      this.$nextTick(function () {
        var summary = this.$refs['receipt-' + receiptId];

        if (Array.isArray(summary)) {
          summary = summary[0];
        }

        if (summary && typeof summary.focus === 'function') {
          summary.focus();
        }
      });
    },
    getSelectedReceiptId: function () {
      return this.$route && this.$route.query && typeof this.$route.query.receipt === 'string'
        ? this.$route.query.receipt
        : '';
    },
    isReceiptOpen: function (order) {
      return Boolean(order && order.id === this.getSelectedReceiptId());
    },
    isPrintingReceipt: function (order) {
      return Boolean(order && order.id === this.printingReceiptId);
    },
    printReceipt: function (order) {
      if (
        !order ||
        !order.id ||
        typeof window === 'undefined' ||
        typeof window.print !== 'function'
      ) {
        return false;
      }

      this.printingReceiptId = order.id;
      this.$nextTick(function () {
        if (document.body) {
          document.body.classList.add('printing-receipt');
        }
        window.print();
      });

      return true;
    },
    reorderItems: function (order) {
      this.$emit('reorder-order', order);
    }
  },
  template: `
    <div class="container">
      <h1 class="page-title">Demo Order History</h1>
      <p class="order-history-note">Receipts are stored only in this browser; delivery details are available only in the current session.</p>

      <section v-if="orders.length" class="order-history" aria-label="Demo order receipts">
        <details
          v-for="order in orders"
          :key="order.id"
          class="order-receipt"
          :class="{ 'is-printing': isPrintingReceipt(order) }"
          :open="isReceiptOpen(order) || isPrintingReceipt(order)"
        >
          <summary :ref="'receipt-' + order.id">
            <span>{{ order.id }}</span>
            <span>{{ formatDate(order.createdAt) }}</span>
            <strong>{{ formatPrice(order.total) }}</strong>
          </summary>
          <div class="receipt-content">
            <h2>Receipt</h2>
            <p>This browser-local record is a demo receipt, not a completed purchase.</p>

            <div class="order-timeline" aria-label="Simulated demo fulfillment timeline">
              <p class="timeline-caption">Simulated demo progress</p>
              <ol>
                <li
                  v-for="(stage, idx) in timelineStages"
                  :key="stage.id"
                  :class="{ complete: idx < simulatedStageIndex(order), active: idx === simulatedStageIndex(order) }"
                >
                  {{ stage.label }}
                </li>
              </ol>
            </div>

            <p>Delivery: {{ formatDelivery(order) }}</p>
            <p v-if="shippingLabel(order)">Courier: {{ shippingLabel(order) }}</p>
            <p v-if="packagingLabel(order)">Packaging: {{ packagingLabel(order) }}</p>
            <p v-if="order.giftNote">Gift note: “{{ order.giftNote }}”</p>
            <ul>
              <li v-for="item in order.items" :key="item.id + item.selectedSize + item.selectedColor">
                {{ item.quantity }} × {{ item.name }} ({{ item.selectedSize }}, {{ item.selectedColor }}) — {{ formatPrice(item.price * item.quantity) }}
              </li>
            </ul>
            <dl v-if="order.subtotal !== undefined" class="summary-lines receipt-breakdown">
              <div><dt>Subtotal</dt><dd>{{ formatPrice(order.subtotal) }}</dd></div>
              <div v-if="order.discount > 0"><dt>Promo ({{ order.promoCode }})</dt><dd>−{{ formatPrice(order.discount) }}</dd></div>
              <div v-if="order.shippingMethod"><dt>{{ shippingLabel(order) }}</dt><dd>{{ order.shippingCost === 0 ? 'Complimentary' : formatPrice(order.shippingCost) }}</dd></div>
              <div v-if="order.packagingCost > 0"><dt>{{ packagingLabel(order) }}</dt><dd>{{ formatPrice(order.packagingCost) }}</dd></div>
              <div class="summary-total"><dt>Total</dt><dd>{{ formatPrice(order.total) }}</dd></div>
            </dl>
            <p v-else><strong>Total: {{ formatPrice(order.total) }}</strong></p>

            <div class="receipt-actions">
              <button class="button button-outline print-receipt" type="button" @click="printReceipt(order)">Print receipt</button>
              <button class="button reorder-receipt" type="button" @click="reorderItems(order)">Reorder items to bag</button>
            </div>
          </div>
        </details>
      </section>

      <section v-else class="empty-state" aria-live="polite">
        <p>Receipts from demo orders will appear here.</p>
        <router-link to="/products" class="button">Browse the Catalogue</router-link>
      </section>

      <section class="clear-demo-data" aria-labelledby="clear-demo-data-title">
        <h2 id="clear-demo-data-title">Saved demo data</h2>
        <p>Remove your bag, wishlist, comparisons, reviews, receipts, and current-session delivery details.</p>
        <button class="button button-outline" type="button" @click="openClearDemoData">Clear saved data</button>
        <div v-if="isClearConfirmationVisible" class="form-error" role="alert">
          <p>This cannot be undone.</p>
          <button ref="cancelClearDemoData" class="button button-outline" type="button" @click="cancelClearDemoData">Cancel</button>
          <button class="button" type="button" @click="confirmClearDemoData">Clear data</button>
        </div>
      </section>
    </div>
  `
};
