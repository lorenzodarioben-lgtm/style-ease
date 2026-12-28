import { products } from '../data/catalog.js';
import { formatMoney } from './commerce.js';

const REVIEW_STORAGE_PREFIX = 'reviews-product-';
const DEFAULT_TRUNCATE_LENGTH = 20;
const MAX_REVIEW_COMMENT_LENGTH = 500;
const MAX_REVIEWS_PER_PRODUCT = 50;
const REVIEW_FIT_OPTIONS = ['small', 'true', 'large'];

export function calculateCartTotal(cart) {
  if (!Array.isArray(cart)) {
    return 0;
  }

  return cart.reduce(function (total, item) {
    var price = Number(item && item.price);

    return Number.isFinite(price) ? total + price * getCartItemQuantity(item) : total;
  }, 0);
}

export function calculateCartQuantity(cart) {
  if (!Array.isArray(cart)) {
    return 0;
  }

  return cart.reduce(function (total, item) {
    return total + getCartItemQuantity(item);
  }, 0);
}

export function cloneProduct(product) {
  return Object.assign({}, product);
}

export function createEmptyFilters() {
  return {
    size: [],
    color: [],
    category: [],
    collection: [],
    fit: [],
    inStock: false,
    priceRange: null
  };
}

export function createEmptyReview() {
  return {
    comment: '',
    fit: '',
    rating: 0
  };
}

function createReviewStorageKey(productId) {
  return REVIEW_STORAGE_PREFIX + productId;
}

function getReviewStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function sanitizeReview(review) {
  var rating = Number(review && review.rating);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return null;
  }

  var sanitizedReview = {
    rating: rating,
    comment:
      typeof review.comment === 'string'
        ? review.comment.trim().slice(0, MAX_REVIEW_COMMENT_LENGTH)
        : ''
  };

  var createdAt = normalizeReviewTimestamp(review.createdAt);

  if (createdAt) {
    sanitizedReview.createdAt = createdAt;
  }

  if (typeof review.fit === 'string' && REVIEW_FIT_OPTIONS.indexOf(review.fit) > -1) {
    sanitizedReview.fit = review.fit;
  }

  return sanitizedReview;
}

function sanitizeReviews(reviews) {
  return Array.isArray(reviews)
    ? reviews.map(sanitizeReview).filter(Boolean).slice(-MAX_REVIEWS_PER_PRODUCT)
    : [];
}

function normalizeReviewTimestamp(value) {
  if (typeof value !== 'string') {
    return '';
  }

  var timestamp = new Date(value);

  return Number.isNaN(timestamp.getTime()) ? '' : timestamp.toISOString();
}

export function createSelectedCartItem(product, selectedSize, selectedColor) {
  return createCartItem(product, selectedSize, selectedColor, 1);
}

export function createCartItem(product, selectedSize, selectedColor, quantity) {
  if (!product) {
    return null;
  }

  return Object.assign(cloneProduct(product), {
    quantity: getCartItemQuantity({ quantity: quantity }),
    selectedColor:
      Array.isArray(product.colors) && product.colors.indexOf(selectedColor) > -1
        ? selectedColor
        : product.colors[0] || '',
    selectedSize:
      Array.isArray(product.sizes) && product.sizes.indexOf(selectedSize) > -1
        ? selectedSize
        : getDefaultSize(product)
  });
}

export function getCartItemQuantity(item) {
  var quantity = Math.floor(Number(item && item.quantity));

  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
}

export function getCartItemVariantKey(item) {
  if (!item || !Number.isInteger(Number(item.id))) {
    return '';
  }

  return [item.id, item.selectedSize || '', item.selectedColor || ''].join(':');
}

export function getCartProductQuantity(cart, productId, excludedIndex) {
  if (!Array.isArray(cart)) {
    return 0;
  }

  return cart.reduce(function (total, item, index) {
    if (index === excludedIndex || !item || item.id !== productId) {
      return total;
    }

    return total + getCartItemQuantity(item);
  }, 0);
}

export function getProductStock(product) {
  var stock = Math.floor(Number(product && product.stock));

  return Number.isFinite(stock) && stock > 0 ? stock : 0;
}

export function getReviewSummary(reviews) {
  var safeReviews = sanitizeReviews(reviews);
  var totalRating = safeReviews.reduce(function (total, review) {
    return total + review.rating;
  }, 0);

  return {
    average: safeReviews.length ? totalRating / safeReviews.length : 0,
    count: safeReviews.length
  };
}

export function getFitFeedbackSummary(reviews) {
  var safeReviews = sanitizeReviews(reviews);
  var counts = { large: 0, small: 0, true: 0 };
  var scoreSum = 0;
  var total = 0;

  safeReviews.forEach(function (review) {
    if (review.fit && Object.prototype.hasOwnProperty.call(counts, review.fit)) {
      counts[review.fit] += 1;
      total += 1;
      scoreSum += review.fit === 'small' ? 0 : review.fit === 'large' ? 100 : 50;
    }
  });

  if (!total) {
    return null;
  }

  var position = Math.round(scoreSum / total);
  var label = position < 35 ? 'Runs small' : position > 65 ? 'Runs large' : 'True to size';

  return {
    count: total,
    counts: counts,
    label: label,
    position: position
  };
}

export function filterProducts(productList, searchQuery, filters) {
  if (!Array.isArray(productList)) {
    return [];
  }

  var normalizedQuery = normalizeSearchQuery(searchQuery);
  var activeFilters = filters || createEmptyFilters();

  return productList.filter(function (product) {
    return (
      productMatchesSearch(product, normalizedQuery) &&
      productMatchesFilters(product, activeFilters)
    );
  });
}

export function findProductById(productId) {
  return products.find(function (product) {
    return product.id === productId;
  });
}

export function formatPrice(price) {
  return formatMoney(price);
}

export function getDefaultSize(product) {
  if (!product || !product.sizes.length) {
    return '';
  }

  return product.sizes.indexOf('M') > -1 ? 'M' : product.sizes[0];
}

export function normalizeSearchQuery(searchQuery) {
  return typeof searchQuery === 'string'
    ? searchQuery.trim().toLowerCase().replace(/\s+/g, ' ')
    : '';
}

export function parseProductId(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value > 0 ? value : null;
  }

  return typeof value === 'string' && /^[1-9]\d*$/.test(value) ? Number(value) : null;
}

export function productMatchesFilters(product, filters) {
  if (!product) {
    return false;
  }

  var activeFilters = filters || createEmptyFilters();
  var selectedSizes = Array.isArray(activeFilters.size) ? activeFilters.size : [];
  var selectedColors = Array.isArray(activeFilters.color) ? activeFilters.color : [];
  var selectedCategories = Array.isArray(activeFilters.category) ? activeFilters.category : [];
  var selectedCollections = Array.isArray(activeFilters.collection) ? activeFilters.collection : [];
  var selectedFits = Array.isArray(activeFilters.fit) ? activeFilters.fit : [];
  var inStockOnly = activeFilters.inStock === true;
  var priceRange = activeFilters.priceRange;

  var matchesSize =
    selectedSizes.length === 0 ||
    selectedSizes.some(function (size) {
      return product.sizes.indexOf(size) > -1;
    });

  var matchesColor =
    selectedColors.length === 0 ||
    selectedColors.some(function (color) {
      return product.colors.indexOf(color) > -1;
    });

  var matchesCategory =
    selectedCategories.length === 0 || selectedCategories.indexOf(product.category) > -1;

  var matchesCollection =
    selectedCollections.length === 0 || selectedCollections.indexOf(product.collection) > -1;

  var matchesFit = selectedFits.length === 0 || selectedFits.indexOf(product.fit) > -1;

  var minPrice = priceRange && Number.isFinite(priceRange.min) ? priceRange.min : -Infinity;
  var maxPrice = priceRange && Number.isFinite(priceRange.max) ? priceRange.max : Infinity;
  var matchesPrice = !priceRange || (product.price >= minPrice && product.price <= maxPrice);
  var matchesAvailability = !inStockOnly || getProductStock(product) > 0;

  return (
    matchesSize &&
    matchesColor &&
    matchesCategory &&
    matchesCollection &&
    matchesFit &&
    matchesPrice &&
    matchesAvailability
  );
}

export function countFacetMatches(productList, searchQuery, filters, facetKey, candidateValue) {
  var baseFilters = Object.assign(createEmptyFilters(), filters || {});
  var probeFilters = Object.assign({}, baseFilters);

  if (facetKey === 'priceRange') {
    probeFilters.priceRange = candidateValue;
  } else {
    probeFilters[facetKey] = [candidateValue];
  }

  return filterProducts(productList, searchQuery, probeFilters).length;
}

export function productMatchesSearch(product, searchQuery) {
  if (!product) {
    return false;
  }

  var normalizedQuery = normalizeSearchQuery(searchQuery);

  if (!normalizedQuery) {
    return true;
  }

  var searchableValues = [
    product.name,
    product.sku,
    product.description,
    product.details,
    product.category,
    product.collection,
    product.fit,
    product.material,
    product.weight
  ]
    .concat(Array.isArray(product.colors) ? product.colors : [])
    .concat(Array.isArray(product.sizes) ? product.sizes : [])
    .filter(function (value) {
      return typeof value === 'string';
    })
    .map(normalizeSearchQuery)
    .join(' ');

  return normalizedQuery.split(' ').every(function (term) {
    return searchableValues.indexOf(term) > -1;
  });
}

export function sortProducts(productList, sortBy) {
  var productsToSort = Array.isArray(productList) ? productList.slice() : [];

  return productsToSort.sort(function (firstProduct, secondProduct) {
    if (sortBy === 'price-asc') {
      return firstProduct.price - secondProduct.price;
    }

    if (sortBy === 'price-desc') {
      return secondProduct.price - firstProduct.price;
    }

    if (sortBy === 'name') {
      return firstProduct.name.localeCompare(secondProduct.name);
    }

    if (sortBy === 'newest') {
      return String(secondProduct.releasedAt || '').localeCompare(
        String(firstProduct.releasedAt || '')
      );
    }

    return firstProduct.id - secondProduct.id;
  });
}

export function readReviews(productId, storage) {
  var reviewStorage = getReviewStorage(storage);

  if (!reviewStorage) {
    return [];
  }

  try {
    var reviews = JSON.parse(reviewStorage.getItem(createReviewStorageKey(productId)) || '[]');

    if (!Array.isArray(reviews)) {
      return [];
    }

    return sanitizeReviews(reviews);
  } catch {
    return [];
  }
}

export function saveReviews(productId, reviews, storage) {
  var reviewStorage = getReviewStorage(storage);
  var safeReviews = sanitizeReviews(reviews);

  if (!reviewStorage) {
    return safeReviews;
  }

  try {
    reviewStorage.setItem(createReviewStorageKey(productId), JSON.stringify(safeReviews));
  } catch {
    // Reviews still work in memory if storage is unavailable.
  }

  return safeReviews;
}

export function sortReviews(reviews, sortBy) {
  return sanitizeReviews(reviews)
    .map(function (review, index) {
      return { index: index, review: review };
    })
    .sort(function (first, second) {
      if (sortBy === 'highest-rating') {
        return second.review.rating - first.review.rating || second.index - first.index;
      }

      var firstTimestamp = first.review.createdAt ? Date.parse(first.review.createdAt) : 0;
      var secondTimestamp = second.review.createdAt ? Date.parse(second.review.createdAt) : 0;

      return secondTimestamp - firstTimestamp || second.index - first.index;
    })
    .map(function (entry) {
      return entry.review;
    });
}

export function clearReviews(storage) {
  var reviewStorage = getReviewStorage(storage);

  if (!reviewStorage) {
    return false;
  }

  try {
    products.forEach(function (product) {
      reviewStorage.removeItem(createReviewStorageKey(product.id));
    });
    return true;
  } catch {
    return false;
  }
}

export function toggleListValue(list, value) {
  var index = list.indexOf(value);

  if (index === -1) {
    list.push(value);
    return;
  }

  list.splice(index, 1);
}

export function truncateText(text, length) {
  var maxLength = Number.isFinite(Number(length)) ? Number(length) : DEFAULT_TRUNCATE_LENGTH;

  if (typeof text !== 'string' || maxLength <= 0) {
    return '';
  }

  return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
}
