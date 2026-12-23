import '../../css/commerce.css';
import { formatPrice } from '../utils/catalog-utils.js';

export default {
  name: 'OrdersPage',
  emits: ['clear-demo-data'],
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
      printingReceiptId: ''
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
            <p>Delivery: {{ formatDelivery(order) }}</p>
            <ul>
              <li v-for="item in order.items" :key="item.id + item.selectedSize + item.selectedColor">
                {{ item.quantity }} × {{ item.name }} ({{ item.selectedSize }}, {{ item.selectedColor }}) — {{ formatPrice(item.price * item.quantity) }}
              </li>
            </ul>
            <p><strong>Total: {{ formatPrice(order.total) }}</strong></p>
            <button class="button button-outline print-receipt" type="button" @click="printReceipt(order)">Print receipt</button>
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
