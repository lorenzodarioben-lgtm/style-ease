import { calculateCartTotal, createCartItem, findProductById } from '../utils/catalog-utils.js';
import { calculateOrderBreakdown } from '../utils/commerce.js';

export const STOREFRONT_STORAGE_KEY = 'style-ease-storefront-v1';
const STOREFRONT_STORAGE_VERSION = 1;
const MAX_PERSISTED_PRICE = 100_000;
const PAYMENT_METHODS = ['credit', 'paypal', 'applepay'];

function getStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function isKnownOption(product, property, value) {
  return (
    typeof value === 'string' &&
    Array.isArray(product && product[property]) &&
    product[property].indexOf(value) > -1
  );
}

function readPrice(value, fallback) {
  var price = Number(value);

  return Number.isFinite(price) && price > 0 && price <= MAX_PERSISTED_PRICE ? price : fallback;
}

function writeCartItem(item) {
  if (!item || !Number.isInteger(item.id)) {
    return null;
  }

  var product = findProductById(item.id);

  if (!product) {
    return null;
  }

  return {
    id: item.id,
    price: readPrice(item.price, product.price),
    quantity: Number.isFinite(Number(item.quantity)) ? Math.max(1, Math.floor(item.quantity)) : 1,
    selectedColor: typeof item.selectedColor === 'string' ? item.selectedColor : '',
    selectedSize: typeof item.selectedSize === 'string' ? item.selectedSize : ''
  };
}

function readCartItem(item) {
  if (!item || !Number.isInteger(item.id)) {
    return null;
  }

  var product = findProductById(item.id);

  if (!product) {
    return null;
  }

  var cartItem = createCartItem(
    product,
    isKnownOption(product, 'sizes', item.selectedSize) ? item.selectedSize : '',
    isKnownOption(product, 'colors', item.selectedColor) ? item.selectedColor : '',
    item.quantity
  );

  cartItem.price = readPrice(item.price, product.price);

  return cartItem;
}

function readWishlistItem(item) {
  var productId = Number(item && item.id);
  var product = Number.isInteger(productId) ? findProductById(productId) : null;
  var wishlistItem = product ? Object.assign({}, product) : null;

  if (!wishlistItem) {
    return null;
  }

  if (isKnownOption(product, 'sizes', item.selectedSize)) {
    wishlistItem.selectedSize = item.selectedSize;
  }

  if (isKnownOption(product, 'colors', item.selectedColor)) {
    wishlistItem.selectedColor = item.selectedColor;
  }

  return wishlistItem;
}

function writeWishlistItem(item) {
  var productId = Number(item && item.id);
  var product = Number.isInteger(productId) ? findProductById(productId) : null;

  if (!product) {
    return null;
  }

  var wishlistItem = { id: product.id };

  if (isKnownOption(product, 'sizes', item.selectedSize)) {
    wishlistItem.selectedSize = item.selectedSize;
  }

  if (isKnownOption(product, 'colors', item.selectedColor)) {
    wishlistItem.selectedColor = item.selectedColor;
  }

  return wishlistItem;
}

function readRecentItem(item) {
  return readWishlistItem(item);
}

function readSavedLook(look) {
  if (!look || typeof look !== 'object' || !Array.isArray(look.itemIds)) {
    return null;
  }

  var itemIds = [];
  var seen = {};

  look.itemIds.forEach(function (rawId) {
    var id = Number(rawId);

    if (Number.isInteger(id) && !seen[id] && findProductById(id)) {
      seen[id] = true;
      itemIds.push(id);
    }
  });

  if (!itemIds.length) {
    return null;
  }

  var title =
    typeof look.title === 'string' && look.title.trim()
      ? look.title.trim().slice(0, 60)
      : 'Saved Studio Look';

  return {
    createdAt: typeof look.createdAt === 'string' ? look.createdAt : '',
    id:
      typeof look.id === 'string' && look.id.trim() ? look.id.trim() : 'LOOK-' + itemIds.join('-'),
    itemIds: itemIds.slice(0, 5),
    title: title
  };
}

function writeSavedLook(look) {
  return readSavedLook(look);
}

function hasLegacyCustomerData(orders) {
  return (
    Array.isArray(orders) &&
    orders.some(function (order) {
      return order && Object.prototype.hasOwnProperty.call(order, 'customer');
    })
  );
}

function readOrder(item) {
  if (!item || typeof item.id !== 'string' || !Array.isArray(item.items)) {
    return null;
  }

  var items = item.items.map(readCartItem).filter(Boolean);

  if (items.length === 0) {
    return null;
  }

  var subtotal = calculateCartTotal(items);
  var hasMeta = Boolean(
    item.promoCode ||
    item.shippingMethod ||
    item.packagingOption ||
    (typeof item.giftNote === 'string' && item.giftNote.trim())
  );
  var breakdown = hasMeta
    ? calculateOrderBreakdown({
        packagingOption: item.packagingOption || 'standard',
        promoCode: item.promoCode || '',
        shippingMethod: item.shippingMethod || 'standard',
        subtotal: subtotal
      })
    : null;
  var record = {
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    id: item.id,
    items: items,
    paymentMethod: PAYMENT_METHODS.indexOf(item.paymentMethod) > -1 ? item.paymentMethod : 'credit',
    total: breakdown ? breakdown.total : subtotal
  };

  if (breakdown) {
    record.subtotal = breakdown.subtotal;
    record.discount = breakdown.discount;
    record.promoCode = breakdown.promoCode;
    record.shippingCost = breakdown.shippingCost;
    record.shippingMethod = breakdown.shippingMethod;
    record.packagingCost = breakdown.packagingCost;
    record.packagingOption = breakdown.packagingOption;
  }

  if (typeof item.giftNote === 'string' && item.giftNote.trim()) {
    record.giftNote = item.giftNote.trim().slice(0, 160);
  }

  return record;
}

function writeOrder(order) {
  if (!order || typeof order.id !== 'string' || !Array.isArray(order.items)) {
    return null;
  }

  var items = order.items.map(writeCartItem).filter(Boolean);

  if (items.length === 0) {
    return null;
  }

  var subtotal = calculateCartTotal(items);
  var hasMeta = Boolean(
    order.promoCode ||
    order.shippingMethod ||
    order.packagingOption ||
    (typeof order.giftNote === 'string' && order.giftNote.trim())
  );
  var breakdown = hasMeta
    ? calculateOrderBreakdown({
        packagingOption: order.packagingOption || 'standard',
        promoCode: order.promoCode || '',
        shippingMethod: order.shippingMethod || 'standard',
        subtotal: subtotal
      })
    : null;
  var serialized = {
    createdAt: typeof order.createdAt === 'string' ? order.createdAt : '',
    id: order.id,
    items: items,
    paymentMethod:
      PAYMENT_METHODS.indexOf(order.paymentMethod) > -1 ? order.paymentMethod : 'credit',
    total: breakdown ? breakdown.total : subtotal
  };

  if (breakdown) {
    serialized.subtotal = breakdown.subtotal;
    serialized.discount = breakdown.discount;
    serialized.promoCode = breakdown.promoCode;
    serialized.shippingCost = breakdown.shippingCost;
    serialized.shippingMethod = breakdown.shippingMethod;
    serialized.packagingCost = breakdown.packagingCost;
    serialized.packagingOption = breakdown.packagingOption;
  }

  if (typeof order.giftNote === 'string' && order.giftNote.trim()) {
    serialized.giftNote = order.giftNote.trim().slice(0, 160);
  }

  return serialized;
}

export function readStorefrontState(storage) {
  var browserStorage = getStorage(storage);

  if (!browserStorage) {
    return {};
  }

  try {
    var saved = JSON.parse(browserStorage.getItem(STOREFRONT_STORAGE_KEY) || '{}');

    if (!saved || saved.version !== STOREFRONT_STORAGE_VERSION) {
      return {};
    }

    var state = {
      cart: Array.isArray(saved.cart) ? saved.cart.map(readCartItem).filter(Boolean) : [],
      comparison: Array.isArray(saved.comparison)
        ? saved.comparison.map(readRecentItem).filter(Boolean).slice(0, 3)
        : [],
      orders: Array.isArray(saved.orders)
        ? saved.orders.map(readOrder).filter(Boolean).slice(0, 12)
        : [],
      recentlyViewed: Array.isArray(saved.recentlyViewed)
        ? saved.recentlyViewed.map(readRecentItem).filter(Boolean).slice(0, 6)
        : [],
      savedLooks: Array.isArray(saved.savedLooks)
        ? saved.savedLooks.map(readSavedLook).filter(Boolean).slice(0, 16)
        : [],
      wishlist: Array.isArray(saved.wishlist)
        ? saved.wishlist.map(readWishlistItem).filter(Boolean)
        : []
    };

    if (hasLegacyCustomerData(saved.orders)) {
      saveStorefrontState(state, browserStorage);
    }

    return state;
  } catch {
    return {};
  }
}

export function saveStorefrontState(state, storage) {
  var browserStorage = getStorage(storage);

  if (!browserStorage || !state) {
    return;
  }

  var cart = Array.isArray(state.cart) ? state.cart.map(writeCartItem).filter(Boolean) : [];
  var wishlist = Array.isArray(state.wishlist)
    ? state.wishlist.map(writeWishlistItem).filter(Boolean)
    : [];
  var recentlyViewed = Array.isArray(state.recentlyViewed)
    ? state.recentlyViewed
        .filter(function (item) {
          return item && Number.isInteger(item.id);
        })
        .slice(0, 6)
        .map(function (item) {
          return { id: item.id };
        })
    : [];
  var comparison = Array.isArray(state.comparison)
    ? state.comparison
        .filter(function (item) {
          return item && Number.isInteger(item.id);
        })
        .slice(0, 3)
        .map(function (item) {
          return { id: item.id };
        })
    : [];
  var orders = Array.isArray(state.orders)
    ? state.orders.map(writeOrder).filter(Boolean).slice(0, 12)
    : [];
  var savedLooks = Array.isArray(state.savedLooks)
    ? state.savedLooks.map(writeSavedLook).filter(Boolean).slice(0, 16)
    : [];

  try {
    browserStorage.setItem(
      STOREFRONT_STORAGE_KEY,
      JSON.stringify({
        version: STOREFRONT_STORAGE_VERSION,
        cart: cart,
        comparison: comparison,
        orders: orders,
        recentlyViewed: recentlyViewed,
        savedLooks: savedLooks,
        wishlist: wishlist
      })
    );
  } catch {
    // The storefront remains usable when browser storage is unavailable.
  }
}

export function clearStorefrontState(storage) {
  var browserStorage = getStorage(storage);

  if (!browserStorage) {
    return false;
  }

  try {
    browserStorage.removeItem(STOREFRONT_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
