import { reactive } from 'vue';
import {
  calculateCartTotal,
  cloneProduct,
  createCartItem,
  findProductById,
  getCartProductQuantity,
  getCartItemVariantKey,
  getCartItemQuantity,
  getProductStock
} from '../utils/catalog-utils.js';
import { calculateOrderBreakdown, normalizePromoCode } from '../utils/commerce.js';

function cloneItems(items) {
  return Array.isArray(items)
    ? items.filter(Boolean).map(function (item) {
        return cloneProduct(item);
      })
    : [];
}

function createWishlistItem(item) {
  var productId = Number(item && item.id);
  var product = Number.isInteger(productId) ? findProductById(productId) : null;

  if (!product) {
    return null;
  }

  var wishlistItem = cloneProduct(product);

  if (Array.isArray(product.sizes) && product.sizes.indexOf(item.selectedSize) > -1) {
    wishlistItem.selectedSize = item.selectedSize;
  }

  if (Array.isArray(product.colors) && product.colors.indexOf(item.selectedColor) > -1) {
    wishlistItem.selectedColor = item.selectedColor;
  }

  return wishlistItem;
}

function getWishlistItemKey(item) {
  return getCartItemVariantKey(item);
}

function restoreCartItems(items) {
  var cart = [];

  cloneItems(items).forEach(function (item) {
    var availableQuantity = getProductStock(item) - getCartProductQuantity(cart, item.id);

    if (availableQuantity > 0) {
      cart.push(
        createCartItem(
          item,
          item.selectedSize,
          item.selectedColor,
          Math.min(getCartItemQuantity(item), availableQuantity)
        )
      );
    }
  });

  return cart;
}

function replaceCollection(collection, nextItems) {
  collection.splice.apply(collection, [0, collection.length].concat(nextItems));
}

function sanitizeSavedLook(look) {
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
      ? look.title.trim().replace(/\s+/g, ' ').slice(0, 60)
      : 'Studio Look';

  return {
    createdAt:
      typeof look.createdAt === 'string' && look.createdAt
        ? look.createdAt
        : new Date().toISOString(),
    id:
      typeof look.id === 'string' && look.id.trim()
        ? look.id.trim()
        : 'LOOK-' + Date.now().toString(36).toUpperCase() + '-' + itemIds[0],
    itemIds: itemIds.slice(0, 5),
    title: title
  };
}

export function createStorefrontStore(initialState) {
  var initial = initialState || {};
  var listeners = [];
  var state = reactive({
    cart: restoreCartItems(initial.cart),
    comparison: cloneItems(initial.comparison).slice(0, 3),
    giftNote: typeof initial.giftNote === 'string' ? initial.giftNote : '',
    orders: Array.isArray(initial.orders) ? initial.orders.slice(0, 12) : [],
    packagingOption:
      typeof initial.packagingOption === 'string' ? initial.packagingOption : 'standard',
    promoCode: typeof initial.promoCode === 'string' ? normalizePromoCode(initial.promoCode) : '',
    recentlyViewed: cloneItems(initial.recentlyViewed),
    savedLooks: Array.isArray(initial.savedLooks)
      ? initial.savedLooks.map(sanitizeSavedLook).filter(Boolean).slice(0, 16)
      : [],
    searchInput: typeof initial.searchInput === 'string' ? initial.searchInput : '',
    searchQuery: typeof initial.searchQuery === 'string' ? initial.searchQuery : '',
    shippingMethod:
      typeof initial.shippingMethod === 'string' ? initial.shippingMethod : 'standard',
    wishlist: Array.isArray(initial.wishlist)
      ? initial.wishlist.map(createWishlistItem).filter(Boolean)
      : []
  });

  function notify() {
    listeners.forEach(function (listener) {
      listener(state);
    });
  }

  return {
    state: state,
    addCartItem: function (item) {
      if (!item || !Number.isFinite(Number(item.id))) {
        return false;
      }

      var requestedQuantity = getCartItemQuantity(item);
      var availableQuantity = getProductStock(item) - getCartProductQuantity(state.cart, item.id);

      if (availableQuantity <= 0) {
        return false;
      }

      var cartItem = createCartItem(
        item,
        item.selectedSize,
        item.selectedColor,
        Math.min(requestedQuantity, availableQuantity)
      );
      var itemKey = getCartItemVariantKey(cartItem);
      var matchingItem = state.cart.find(function (existingItem) {
        return getCartItemVariantKey(existingItem) === itemKey;
      });

      if (matchingItem) {
        matchingItem.quantity += getCartItemQuantity(cartItem);
      } else {
        state.cart.push(cartItem);
      }

      notify();
      return true;
    },
    addWishlistItem: function (item) {
      var wishlistItem = createWishlistItem(item);

      if (!wishlistItem) {
        return false;
      }

      var itemKey = getWishlistItemKey(wishlistItem);

      var exists = state.wishlist.some(function (wishlistItem) {
        return getWishlistItemKey(wishlistItem) === itemKey;
      });

      if (exists) {
        return false;
      }

      state.wishlist.push(wishlistItem);
      notify();
      return true;
    },
    clearCart: function () {
      if (state.cart.length === 0) {
        return;
      }

      state.cart.splice(0);
      notify();
    },
    removeCartItem: function (index) {
      if (!Number.isInteger(index) || index < 0 || index >= state.cart.length) {
        return false;
      }

      state.cart.splice(index, 1);
      notify();
      return true;
    },
    removeWishlistItem: function (item) {
      var productId = Number(item && item.id ? item.id : item);
      var itemKey = item && typeof item === 'object' ? getWishlistItemKey(item) : '';
      var index = state.wishlist.findIndex(function (item) {
        return itemKey ? getWishlistItemKey(item) === itemKey : item.id === productId;
      });

      if (index === -1) {
        return false;
      }

      state.wishlist.splice(index, 1);
      notify();
      return true;
    },
    recordRecentlyViewed: function (product) {
      if (!product || !Number.isInteger(Number(product.id))) {
        return false;
      }

      var existingIndex = state.recentlyViewed.findIndex(function (item) {
        return item.id === product.id;
      });

      if (existingIndex > -1) {
        state.recentlyViewed.splice(existingIndex, 1);
      }

      state.recentlyViewed.unshift(cloneProduct(product));
      state.recentlyViewed.splice(6);
      notify();
      return true;
    },
    replaceState: function (nextState) {
      var next = nextState || {};
      var nextWishlist = Array.isArray(next.wishlist)
        ? next.wishlist.map(createWishlistItem).filter(Boolean)
        : [];
      var nextSavedLooks = Array.isArray(next.savedLooks)
        ? next.savedLooks.map(sanitizeSavedLook).filter(Boolean).slice(0, 16)
        : [];

      replaceCollection(state.cart, restoreCartItems(next.cart));
      replaceCollection(state.comparison, cloneItems(next.comparison).slice(0, 3));
      replaceCollection(state.orders, Array.isArray(next.orders) ? next.orders.slice(0, 12) : []);
      replaceCollection(state.recentlyViewed, cloneItems(next.recentlyViewed).slice(0, 6));
      replaceCollection(state.savedLooks, nextSavedLooks);
      replaceCollection(state.wishlist, nextWishlist);
      return true;
    },
    reset: function () {
      state.cart.splice(0);
      state.comparison.splice(0);
      state.giftNote = '';
      state.orders.splice(0);
      state.packagingOption = 'standard';
      state.promoCode = '';
      state.recentlyViewed.splice(0);
      state.savedLooks.splice(0);
      state.searchInput = '';
      state.searchQuery = '';
      state.shippingMethod = 'standard';
      state.wishlist.splice(0);
      notify();
    },
    saveLook: function (look) {
      var sanitized = sanitizeSavedLook(look);

      if (!sanitized) {
        return null;
      }

      var signature = sanitized.title.toLowerCase() + '::' + sanitized.itemIds.join(',');
      var duplicateIdx = state.savedLooks.findIndex(function (existing) {
        return (
          existing.id === sanitized.id ||
          existing.title.toLowerCase() + '::' + existing.itemIds.join(',') === signature
        );
      });

      if (duplicateIdx > -1) {
        state.savedLooks.splice(duplicateIdx, 1);
      }

      state.savedLooks.unshift(sanitized);
      state.savedLooks.splice(16);
      notify();
      return sanitized;
    },
    removeSavedLook: function (lookId) {
      var index = state.savedLooks.findIndex(function (item) {
        return item.id === lookId;
      });

      if (index === -1) {
        return false;
      }

      state.savedLooks.splice(index, 1);
      notify();
      return true;
    },
    createOrder: function (details) {
      if (!details || !Array.isArray(details.items) || details.items.length === 0) {
        return null;
      }

      var customer = details.customer || {};
      var subtotal = calculateCartTotal(details.items);
      var hasExtras = Boolean(
        details.promoCode ||
        details.shippingMethod ||
        details.packagingOption ||
        (typeof details.giftNote === 'string' && details.giftNote.trim())
      );
      var breakdown = hasExtras
        ? calculateOrderBreakdown({
            packagingOption: details.packagingOption || 'standard',
            promoCode: details.promoCode || '',
            shippingMethod: details.shippingMethod || 'standard',
            subtotal: subtotal
          })
        : null;
      var order = {
        createdAt: new Date().toISOString(),
        customer: {
          address: String(customer.address || ''),
          city: String(customer.city || ''),
          email: String(customer.email || ''),
          name: String(customer.name || ''),
          postcode: String(customer.postcode || '')
        },
        id: 'DEMO-' + Date.now().toString(36).toUpperCase(),
        items: cloneItems(details.items),
        paymentMethod: String(details.paymentMethod || 'credit'),
        total: breakdown ? breakdown.total : subtotal
      };

      if (breakdown) {
        order.subtotal = breakdown.subtotal;
        order.discount = breakdown.discount;
        order.promoCode = breakdown.promoCode;
        order.shippingCost = breakdown.shippingCost;
        order.shippingMethod = breakdown.shippingMethod;
        order.packagingCost = breakdown.packagingCost;
        order.packagingOption = breakdown.packagingOption;
      }

      if (typeof details.giftNote === 'string' && details.giftNote.trim()) {
        order.giftNote = details.giftNote.trim().slice(0, 160);
      }

      state.orders.unshift(order);
      state.orders.splice(12);
      state.promoCode = '';
      state.giftNote = '';
      state.packagingOption = 'standard';
      notify();
      return order;
    },
    setGiftNote: function (value) {
      state.giftNote = typeof value === 'string' ? value.slice(0, 160) : '';
      notify();
    },
    setPackagingOption: function (option) {
      state.packagingOption = option === 'garment-bag' ? 'garment-bag' : 'standard';
      notify();
    },
    setPromoCode: function (code) {
      state.promoCode = normalizePromoCode(code);
      notify();
    },
    setShippingMethod: function (method) {
      state.shippingMethod = method === 'express' || method === 'atelier' ? method : 'standard';
      notify();
    },
    updateCartItemVariant: function (index, nextSize, nextColor) {
      if (!Number.isInteger(index) || index < 0 || index >= state.cart.length) {
        return false;
      }

      var current = state.cart[index];
      var product = findProductById(current.id) || current;
      var resolvedSize =
        Array.isArray(product.sizes) && product.sizes.indexOf(nextSize) > -1
          ? nextSize
          : current.selectedSize;
      var resolvedColor =
        Array.isArray(product.colors) && product.colors.indexOf(nextColor) > -1
          ? nextColor
          : current.selectedColor;

      if (resolvedSize === current.selectedSize && resolvedColor === current.selectedColor) {
        return false;
      }

      var updated = Object.assign({}, current, {
        selectedColor: resolvedColor,
        selectedSize: resolvedSize
      });
      var nextKey = getCartItemVariantKey(updated);
      var duplicateIndex = state.cart.findIndex(function (item, candidateIndex) {
        return candidateIndex !== index && getCartItemVariantKey(item) === nextKey;
      });

      if (duplicateIndex > -1) {
        var otherQty =
          getCartProductQuantity(state.cart, current.id, duplicateIndex) - current.quantity;
        var limit = Math.max(1, getProductStock(product) - Math.max(0, otherQty));

        state.cart[duplicateIndex].quantity = Math.min(
          state.cart[duplicateIndex].quantity + current.quantity,
          limit
        );
        state.cart.splice(index, 1);
      } else {
        state.cart.splice(index, 1, updated);
      }

      notify();
      return true;
    },
    toggleComparison: function (product) {
      if (!product || !Number.isInteger(Number(product.id))) {
        return false;
      }

      var existingIndex = state.comparison.findIndex(function (item) {
        return item.id === product.id;
      });

      if (existingIndex > -1) {
        state.comparison.splice(existingIndex, 1);
        notify();
        return true;
      }

      if (state.comparison.length === 3) {
        return false;
      }

      state.comparison.push(cloneProduct(product));
      notify();
      return true;
    },
    setCartItemQuantity: function (index, quantity) {
      if (!Number.isInteger(index) || index < 0 || index >= state.cart.length) {
        return false;
      }

      var item = state.cart[index];
      var quantityLimit =
        getProductStock(item) - getCartProductQuantity(state.cart, item.id, index);

      state.cart[index].quantity = Math.min(
        getCartItemQuantity({ quantity: quantity }),
        Math.max(1, quantityLimit)
      );
      notify();
      return true;
    },
    getCartItemQuantityLimit: function (index) {
      if (!Number.isInteger(index) || index < 0 || index >= state.cart.length) {
        return 0;
      }

      var item = state.cart[index];

      return getProductStock(item) - getCartProductQuantity(state.cart, item.id, index);
    },
    setSearchInput: function (value) {
      state.searchInput = typeof value === 'string' ? value : '';
      notify();
    },
    setSearchQuery: function (value) {
      state.searchQuery = typeof value === 'string' ? value.trim() : '';
      notify();
    },
    subscribe: function (listener) {
      if (typeof listener !== 'function') {
        return function () {};
      }

      listeners.push(listener);

      return function () {
        listeners = listeners.filter(function (registeredListener) {
          return registeredListener !== listener;
        });
      };
    }
  };
}
