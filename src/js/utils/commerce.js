import { reactive } from 'vue';

export const PREFERENCES_STORAGE_KEY = 'style-ease-preferences-v1';
export const FREE_EXPRESS_THRESHOLD = 300;
export const FREE_STANDARD_THRESHOLD = 200;

export const CURRENCIES = {
  USD: { code: 'USD', label: 'USD $', rate: 1, symbol: '$' },
  AUD: { code: 'AUD', label: 'AUD A$', rate: 1.54, symbol: 'A$' },
  EUR: { code: 'EUR', label: 'EUR €', rate: 0.92, symbol: '€' },
  GBP: { code: 'GBP', label: 'GBP £', rate: 0.79, symbol: '£' }
};

export const PROMO_CODES = {
  THECUT15: {
    code: 'THECUT15',
    description: '15% off your demo order',
    minSubtotal: 0,
    type: 'percent',
    value: 15
  },
  ARCHIVE50: {
    code: 'ARCHIVE50',
    description: '$50 off demo orders over $300',
    minSubtotal: 300,
    type: 'fixed',
    value: 50
  },
  FREESHIP: {
    code: 'FREESHIP',
    description: 'Complimentary demo express courier',
    minSubtotal: 0,
    type: 'shipping',
    value: 0
  }
};

export const SHIPPING_OPTIONS = [
  {
    id: 'standard',
    label: 'Standard Courier',
    eta: '3–5 business days (demo)',
    baseCost: 15,
    freeThreshold: FREE_STANDARD_THRESHOLD
  },
  {
    id: 'express',
    label: 'Express Architectural Courier',
    eta: '1–2 business days (demo)',
    baseCost: 25,
    freeThreshold: FREE_EXPRESS_THRESHOLD
  },
  {
    id: 'atelier',
    label: 'Concept Studio Pickup',
    eta: 'Sydney · Tokyo · Milan (demo)',
    baseCost: 0,
    freeThreshold: 0
  }
];

export const PACKAGING_OPTIONS = [
  {
    id: 'standard',
    label: 'Monolith Recycled Box',
    description: 'Unbleached matte black archival mailer',
    cost: 0
  },
  {
    id: 'garment-bag',
    label: 'Reusable Cotton Garment Bag',
    description: 'Heavyweight unbleached cotton cover with tonal zip',
    cost: 12
  }
];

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

export function readPreferences(storage) {
  var browserStorage = getStorage(storage);

  if (!browserStorage) {
    return { currency: 'USD', sound: false, unit: 'cm' };
  }

  try {
    var saved = JSON.parse(browserStorage.getItem(PREFERENCES_STORAGE_KEY) || '{}');
    var currency = saved && CURRENCIES[saved.currency] ? saved.currency : 'USD';
    var unit = saved && (saved.unit === 'cm' || saved.unit === 'in') ? saved.unit : 'cm';
    var sound = Boolean(saved && saved.sound === true);

    return { currency: currency, sound: sound, unit: unit };
  } catch {
    return { currency: 'USD', sound: false, unit: 'cm' };
  }
}

export function savePreferences(prefs, storage) {
  var browserStorage = getStorage(storage);

  if (!browserStorage || !prefs) {
    return;
  }

  try {
    browserStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        currency: CURRENCIES[prefs.currency] ? prefs.currency : 'USD',
        sound: Boolean(prefs.sound),
        unit: prefs.unit === 'in' ? 'in' : 'cm'
      })
    );
  } catch {
    // Preferences still work in memory if storage is unavailable.
  }
}

var initialPrefs = readPreferences();

export const userPreferences = reactive({
  currency: initialPrefs.currency,
  sound: initialPrefs.sound,
  unit: initialPrefs.unit
});

export function setSoundEnabled(enabled, storage) {
  userPreferences.sound = Boolean(enabled);
  savePreferences(userPreferences, storage);
  return userPreferences.sound;
}

export function setCurrency(code, storage) {
  if (!CURRENCIES[code]) {
    return false;
  }

  userPreferences.currency = code;
  savePreferences(userPreferences, storage);
  return true;
}

export function setMeasurementUnit(unit, storage) {
  if (unit !== 'cm' && unit !== 'in') {
    return false;
  }

  userPreferences.unit = unit;
  savePreferences(userPreferences, storage);
  return true;
}

export function formatMoney(usdAmount, currencyCode) {
  var code = currencyCode && CURRENCIES[currencyCode] ? currencyCode : userPreferences.currency;
  var currency = CURRENCIES[code] || CURRENCIES.USD;
  var amount = Number(usdAmount);
  var safeAmount = Number.isFinite(amount) ? amount : 0;
  var converted = safeAmount * currency.rate;
  var sign = converted < 0 ? '−' : '';

  return sign + currency.symbol + Math.abs(converted).toFixed(2);
}

export function normalizePromoCode(code) {
  return typeof code === 'string' ? code.trim().toUpperCase() : '';
}

export function validatePromoCode(code, subtotal) {
  var normalized = normalizePromoCode(code);

  if (!normalized) {
    return { ok: false, message: 'Enter a demo promo code.' };
  }

  var promo = PROMO_CODES[normalized];

  if (!promo) {
    return {
      ok: false,
      message: 'Unrecognised code. Try THECUT15, ARCHIVE50 or FREESHIP.'
    };
  }

  var safeSubtotal = Number.isFinite(Number(subtotal)) ? Number(subtotal) : 0;

  if (promo.minSubtotal > 0 && safeSubtotal < promo.minSubtotal) {
    return {
      ok: false,
      message: promo.code + ' applies to orders of ' + formatMoney(promo.minSubtotal) + ' or more.'
    };
  }

  return { ok: true, promo: promo, message: promo.code + ' applied: ' + promo.description + '.' };
}

export function getShippingOption(id) {
  return (
    SHIPPING_OPTIONS.find(function (option) {
      return option.id === id;
    }) || SHIPPING_OPTIONS[0]
  );
}

export function getPackagingOption(id) {
  return (
    PACKAGING_OPTIONS.find(function (option) {
      return option.id === id;
    }) || PACKAGING_OPTIONS[0]
  );
}

export function getExpressThresholdStatus(subtotal, promoCode) {
  var safeSubtotal = Number.isFinite(Number(subtotal)) ? Math.max(0, Number(subtotal)) : 0;
  var hasFreeShipPromo = normalizePromoCode(promoCode) === 'FREESHIP';

  if (hasFreeShipPromo || safeSubtotal >= FREE_EXPRESS_THRESHOLD) {
    return {
      progress: 100,
      remaining: 0,
      unlocked: true
    };
  }

  return {
    progress: Math.min(100, Math.round((safeSubtotal / FREE_EXPRESS_THRESHOLD) * 100)),
    remaining: Math.max(0, FREE_EXPRESS_THRESHOLD - safeSubtotal),
    unlocked: false
  };
}

export function calculateOrderBreakdown(options) {
  var opts = options || {};
  var subtotal = Number.isFinite(Number(opts.subtotal)) ? Math.max(0, Number(opts.subtotal)) : 0;
  var normalizedCode = normalizePromoCode(opts.promoCode);
  var promo = PROMO_CODES[normalizedCode] || null;
  var activePromo = promo && subtotal >= promo.minSubtotal ? promo : null;
  var discount = 0;

  if (activePromo) {
    if (activePromo.type === 'percent') {
      discount = Math.round(subtotal * (activePromo.value / 100) * 100) / 100;
    } else if (activePromo.type === 'fixed') {
      discount = Math.min(subtotal, activePromo.value);
    }
  }

  var shippingOption = opts.shippingMethod ? getShippingOption(opts.shippingMethod) : null;
  var shippingCost = 0;

  if (shippingOption && subtotal > 0) {
    var qualifiesFree =
      shippingOption.baseCost === 0 ||
      subtotal >= shippingOption.freeThreshold ||
      (activePromo && activePromo.type === 'shipping');

    shippingCost = qualifiesFree ? 0 : shippingOption.baseCost;
  }

  var packagingOption = opts.packagingOption ? getPackagingOption(opts.packagingOption) : null;
  var packagingCost = packagingOption && subtotal > 0 ? packagingOption.cost : 0;
  var total = Math.max(
    0,
    Math.round((subtotal - discount + shippingCost + packagingCost) * 100) / 100
  );

  return {
    discount: discount,
    packagingCost: packagingCost,
    packagingOption: packagingOption ? packagingOption.id : 'standard',
    promoCode: activePromo ? activePromo.code : '',
    shippingCost: shippingCost,
    shippingMethod: shippingOption ? shippingOption.id : 'standard',
    subtotal: subtotal,
    total: total
  };
}
