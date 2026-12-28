import { colorSwatches, products } from '../data/catalog.js';
import { findProductById, getProductStock, parseProductId } from './catalog-utils.js';

export const STUDIO_SLOTS = [
  {
    categories: ['Jackets', 'Sweaters'],
    defaultPos: { scale: 1.05, x: 4, y: 4, z: 3 },
    key: 'outer',
    label: 'Outerwear & Knit',
    shortLabel: 'Outer'
  },
  {
    categories: ['Tops'],
    defaultPos: { scale: 0.92, x: 38, y: 3, z: 2 },
    key: 'top',
    label: 'Base Layer',
    shortLabel: 'Top'
  },
  {
    categories: ['Trousers', 'Jeans'],
    defaultPos: { scale: 0.96, x: 31, y: 38, z: 4 },
    key: 'bottom',
    label: 'Trousers & Denim',
    shortLabel: 'Bottom'
  },
  {
    categories: ['Shoes'],
    defaultPos: { scale: 0.9, x: 64, y: 41, z: 5 },
    key: 'shoes',
    label: 'Footwear',
    shortLabel: 'Footwear'
  },
  {
    categories: ['Bags', 'Accessories'],
    defaultPos: { scale: 0.88, x: 69, y: 5, z: 1 },
    key: 'object',
    label: 'Bag & Object',
    shortLabel: 'Object'
  }
];

export const CURATED_STUDIO_LOOKS = [
  {
    collection: 'Tailoring',
    id: 'curated-monolith',
    itemIds: [25, 89, 99, 95, 88],
    title: 'Concrete Monolith'
  },
  {
    collection: 'Tailoring',
    id: 'curated-shearline',
    itemIds: [26, 23, 36, 46, 49],
    title: 'Shearline Architecture'
  },
  {
    collection: 'Essentials',
    id: 'curated-courtyard',
    itemIds: [28, 57, 41, 47, 50],
    title: 'Courtyard Gabardine'
  },
  {
    collection: 'Utility',
    id: 'curated-overpass',
    itemIds: [27, 21, 40, 79, 96],
    title: 'Overpass Utility'
  },
  {
    collection: 'Essentials',
    id: 'curated-merino',
    itemIds: [92, 65, 85, 71, 80],
    title: 'Gallery Merino & Indigo'
  },
  {
    collection: 'Tailoring',
    id: 'curated-nocturne',
    itemIds: [83, 100, 62, 55, 74],
    title: 'Nocturne Study'
  }
];

const HARMONY_FAMILIES = {
  Black: ['Black', 'Charcoal', 'Bone', 'White', 'Gray', 'Slate'],
  Blue: ['Blue', 'Indigo', 'Navy', 'White', 'Bone', 'Black', 'Gray'],
  Bone: ['Bone', 'Stone', 'Black', 'Charcoal', 'Espresso', 'White'],
  Charcoal: ['Charcoal', 'Black', 'Gray', 'Bone', 'Stone', 'Slate'],
  Espresso: ['Espresso', 'Stone', 'Bone', 'Black', 'Charcoal'],
  Gray: ['Gray', 'Charcoal', 'Black', 'White', 'Slate', 'Bone'],
  Indigo: ['Indigo', 'Navy', 'Bone', 'White', 'Black', 'Charcoal'],
  Navy: ['Navy', 'Indigo', 'Charcoal', 'Bone', 'White', 'Black'],
  Olive: ['Olive', 'Charcoal', 'Black', 'Stone', 'Bone'],
  Red: ['Red', 'Black', 'Charcoal', 'White'],
  Slate: ['Slate', 'Gray', 'Charcoal', 'Black', 'Bone', 'White'],
  Stone: ['Stone', 'Bone', 'Espresso', 'Black', 'Charcoal', 'Olive'],
  White: ['White', 'Bone', 'Black', 'Charcoal', 'Gray', 'Indigo']
};

const LOOK_TITLES = [
  'Monolith Study',
  'Architectural Silhouette',
  'Concrete Proportion',
  'Nocturne Assembly',
  'Gallery Uniform',
  'Shadow & Weight',
  'Precision Composition',
  'Atelier Edition'
];

export function getSlotKeyForProduct(product) {
  if (!product || !product.category) {
    return 'object';
  }

  var match = STUDIO_SLOTS.find(function (slot) {
    return slot.categories.indexOf(product.category) > -1;
  });

  return match ? match.key : 'object';
}

export function getProductsForSlot(slotKey) {
  var slot = STUDIO_SLOTS.find(function (candidate) {
    return candidate.key === slotKey;
  });

  if (!slot) {
    return products.slice();
  }

  return products.filter(function (product) {
    return slot.categories.indexOf(product.category) > -1;
  });
}

export function createEmptySlotMap() {
  var map = {};

  STUDIO_SLOTS.forEach(function (slot) {
    map[slot.key] = null;
  });

  return map;
}

export function mapIdsToSlots(itemIds) {
  var map = createEmptySlotMap();

  if (!Array.isArray(itemIds)) {
    return map;
  }

  itemIds.forEach(function (rawId) {
    var id = parseProductId(rawId);
    var product = id ? findProductById(id) : null;

    if (!product) {
      return;
    }

    var primaryKey = getSlotKeyForProduct(product);

    if (!map[primaryKey]) {
      map[primaryKey] = product;
      return;
    }

    // If the same slot already has a garment, place in the first remaining open slot.
    var openSlot = STUDIO_SLOTS.find(function (slot) {
      return !map[slot.key];
    });

    if (openSlot) {
      map[openSlot.key] = product;
    }
  });

  return map;
}

export function slotsToProductList(slotMap) {
  if (!slotMap) {
    return [];
  }

  return STUDIO_SLOTS.map(function (slot) {
    return slotMap[slot.key] || null;
  }).filter(Boolean);
}

export function extractLookPalette(productList) {
  var seen = {};
  var swatches = [];

  (productList || []).forEach(function (product) {
    var primary = product && Array.isArray(product.colors) ? product.colors[0] : '';

    if (primary && !seen[primary]) {
      seen[primary] = true;
      swatches.push({
        hex: colorSwatches[primary] || '#767676',
        name: primary
      });
    }
  });

  return swatches.slice(0, 5);
}

function scoreCandidate(product, anchorColor, anchorCollection, excludeSet) {
  var score = 0;
  var primaryColor = product.colors[0] || 'Black';
  var family = HARMONY_FAMILIES[anchorColor] || HARMONY_FAMILIES.Black;

  if (getProductStock(product) > 0) {
    score += 4;
  }

  if (family.indexOf(primaryColor) > -1) {
    score += 5;
  }

  if (anchorCollection && product.collection === anchorCollection) {
    score += 4;
  }

  if (excludeSet && excludeSet.has(product.id)) {
    score -= 6;
  }

  return score;
}

function pickWeightedCandidate(candidates, anchorColor, anchorCollection, excludeSet, rng) {
  if (!candidates.length) {
    return null;
  }

  var random = typeof rng === 'function' ? rng : Math.random;
  var ranked = candidates
    .map(function (product) {
      return {
        product: product,
        score: scoreCandidate(product, anchorColor, anchorCollection, excludeSet) + random() * 3.5
      };
    })
    .sort(function (a, b) {
      return b.score - a.score;
    });

  return ranked[0].product;
}

export function composeLookFromProduct(seedProduct, rng) {
  var map = createEmptySlotMap();

  if (!seedProduct) {
    return {
      slots: mapIdsToSlots(CURATED_STUDIO_LOOKS[0].itemIds),
      title: CURATED_STUDIO_LOOKS[0].title
    };
  }

  var seedKey = getSlotKeyForProduct(seedProduct);

  map[seedKey] = seedProduct;

  var usedIds = new Set([seedProduct.id]);

  // First pull in curated styledWith companions into their natural slots.
  (seedProduct.styledWith || []).forEach(function (companionId) {
    var companion = findProductById(companionId);

    if (!companion || usedIds.has(companion.id)) {
      return;
    }

    var key = getSlotKeyForProduct(companion);

    if (!map[key]) {
      map[key] = companion;
      usedIds.add(companion.id);
    }
  });

  var anchorColor = seedProduct.colors[0] || 'Black';
  var anchorCollection = seedProduct.collection || '';

  STUDIO_SLOTS.forEach(function (slot) {
    if (map[slot.key]) {
      return;
    }

    var candidates = getProductsForSlot(slot.key).filter(function (candidate) {
      return !usedIds.has(candidate.id) && getProductStock(candidate) > 0;
    });
    var picked = pickWeightedCandidate(candidates, anchorColor, anchorCollection, usedIds, rng);

    if (picked) {
      map[slot.key] = picked;
      usedIds.add(picked.id);
    }
  });

  var shortName = seedProduct.name.split(' ').slice(0, 2).join(' ');

  return {
    slots: map,
    title: shortName + ' Study'
  };
}

export function composeHarmonizedLook(options) {
  var settings = options || {};
  var rng = typeof settings.rng === 'function' ? settings.rng : Math.random;
  var excludeSet = new Set(Array.isArray(settings.excludeIds) ? settings.excludeIds : []);
  var preferredCollection = settings.collection || '';

  // Pick a fresh outerwear/knit anchor first so every shuffled look has a distinct silhouette.
  var outerPool = getProductsForSlot('outer').filter(function (product) {
    return (
      getProductStock(product) > 0 &&
      (!preferredCollection || product.collection === preferredCollection)
    );
  });

  if (!outerPool.length) {
    outerPool = getProductsForSlot('outer');
  }

  var anchor = pickWeightedCandidate(outerPool, 'Black', preferredCollection, excludeSet, rng);
  var anchorColor = anchor && anchor.colors[0] ? anchor.colors[0] : 'Black';
  var anchorCollection = preferredCollection || (anchor ? anchor.collection : 'Tailoring');
  var map = createEmptySlotMap();
  var usedIds = new Set();

  if (anchor) {
    map.outer = anchor;
    usedIds.add(anchor.id);
  }

  STUDIO_SLOTS.forEach(function (slot) {
    if (map[slot.key]) {
      return;
    }

    var candidates = getProductsForSlot(slot.key).filter(function (product) {
      return !usedIds.has(product.id) && getProductStock(product) > 0;
    });
    var picked = pickWeightedCandidate(candidates, anchorColor, anchorCollection, excludeSet, rng);

    if (picked) {
      map[slot.key] = picked;
      usedIds.add(picked.id);
    }
  });

  var titleIndex = Math.floor(rng() * LOOK_TITLES.length);
  var title = preferredCollection
    ? preferredCollection + ' · ' + LOOK_TITLES[titleIndex]
    : LOOK_TITLES[titleIndex];

  return {
    slots: map,
    title: title
  };
}

export function buildStudioRoute(itemIds, title) {
  var ids = (itemIds || [])
    .map(function (id) {
      return parseProductId(id);
    })
    .filter(Boolean);
  var query = {};

  if (ids.length) {
    query.items = ids.join(',');
  }

  var cleanedTitle = sanitizeLookTitle(title);

  if (cleanedTitle) {
    query.title = cleanedTitle;
  }

  return { path: '/studio', query: query };
}

export function buildProductStudioRoute(product) {
  if (!product) {
    return { path: '/studio' };
  }

  var composed = composeLookFromProduct(product, function () {
    return 0.25;
  });
  var ids = slotsToProductList(composed.slots).map(function (item) {
    return item.id;
  });

  return buildStudioRoute(ids, composed.title);
}

export function sanitizeLookTitle(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().replace(/\s+/g, ' ').slice(0, 60);
}

export function parseStudioRouteQuery(query) {
  var rawItems = query && typeof query.items === 'string' ? query.items : '';
  var title = sanitizeLookTitle(query && query.title);
  var ids = rawItems
    ? rawItems
        .split(',')
        .map(function (chunk) {
          return parseProductId(chunk.trim());
        })
        .filter(Boolean)
    : [];

  if (!ids.length) {
    return null;
  }

  var slots = mapIdsToSlots(ids);
  var resolved = slotsToProductList(slots);

  if (!resolved.length) {
    return null;
  }

  return {
    slots: slots,
    title: title || 'Custom Atelier Look'
  };
}
