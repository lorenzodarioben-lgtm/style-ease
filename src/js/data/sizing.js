// Per-garment reference measurements (cm) and interactive fit estimation for the Product Dossier.

export const FIT_SCALE = ['Slim', 'Tailored', 'Regular', 'Relaxed', 'Oversized'];

const FIT_OFFSET = {
  Slim: -1,
  Tailored: -0.5,
  Regular: 0,
  Relaxed: 0.75,
  Oversized: 1.5,
  Structured: 0
};

const ALPHA_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const WAIST_SIZES = ['28', '30', '32', '34', '36', '38'];

const TOP_BASE = {
  XS: { chest: 96, shoulder: 44, length: 66, sleeve: 60 },
  S: { chest: 102, shoulder: 46, length: 68, sleeve: 61.5 },
  M: { chest: 108, shoulder: 48, length: 70, sleeve: 63 },
  L: { chest: 114, shoulder: 50, length: 72, sleeve: 64.5 },
  XL: { chest: 120, shoulder: 52, length: 74, sleeve: 66 },
  XXL: { chest: 126, shoulder: 54, length: 76, sleeve: 67.5 }
};

const JACKET_BASE = {
  XS: { chest: 104, shoulder: 45, length: 70, sleeve: 61 },
  S: { chest: 110, shoulder: 47, length: 72, sleeve: 62.5 },
  M: { chest: 116, shoulder: 49, length: 74, sleeve: 64 },
  L: { chest: 122, shoulder: 51, length: 76, sleeve: 65.5 },
  XL: { chest: 128, shoulder: 53, length: 78, sleeve: 67 },
  XXL: { chest: 134, shoulder: 55, length: 80, sleeve: 68.5 }
};

const WAIST_BASE = {
  28: { waist: 74, rise: 28, inseam: 78, hem: 20 },
  30: { waist: 79, rise: 29, inseam: 79, hem: 21 },
  32: { waist: 84, rise: 30, inseam: 80, hem: 22 },
  34: { waist: 89, rise: 31, inseam: 81, hem: 23 },
  36: { waist: 94, rise: 32, inseam: 81.5, hem: 24 },
  38: { waist: 99, rise: 33, inseam: 82, hem: 25 }
};

const TROUSER_ALPHA_MAP = {
  XS: '28',
  S: '30',
  M: '32',
  L: '34',
  XL: '36',
  XXL: '38'
};

const SHOE_TABLE = {
  7: { eu: 40, footCm: 25.0 },
  8: { eu: 41, footCm: 25.8 },
  9: { eu: 42, footCm: 26.6 },
  10: { eu: 43, footCm: 27.4 },
  11: { eu: 44, footCm: 28.2 },
  12: { eu: 45, footCm: 29.0 }
};

function adjust(value, delta) {
  return Math.round((value + delta) * 10) / 10;
}

export function formatMeasure(cmValue, unit) {
  if (typeof cmValue !== 'number') {
    return String(cmValue);
  }

  if (unit === 'in') {
    return (cmValue / 2.54).toFixed(1) + ' in';
  }

  return cmValue.toFixed(1).replace(/\.0$/, '') + ' cm';
}

export function getMeasurementTable(product) {
  if (!product || !Array.isArray(product.sizes)) {
    return null;
  }

  var fit = product.fit || 'Regular';
  var ease = (FIT_OFFSET[fit] || 0) * 4;

  if (product.category === 'Shoes') {
    return {
      columns: ['US', 'EU', 'Foot length'],
      rows: product.sizes
        .filter(function (size) {
          return Boolean(SHOE_TABLE[size]);
        })
        .map(function (size) {
          return {
            size: size,
            values: ['US ' + size, 'EU ' + SHOE_TABLE[size].eu, SHOE_TABLE[size].footCm]
          };
        })
    };
  }

  if (product.category === 'Jeans' || product.category === 'Trousers') {
    var wideBoost = /wide|barrel|culotte|pleat|cargo/i.test(product.name) ? 4 : 0;

    return {
      columns: ['Size', 'Waist', 'Front rise', 'Inseam', 'Hem width'],
      rows: product.sizes
        .map(function (size) {
          var key = WAIST_BASE[size] ? size : TROUSER_ALPHA_MAP[size];
          var base = WAIST_BASE[key];

          if (!base) {
            return null;
          }

          return {
            size: size,
            values: [
              size,
              adjust(base.waist, ease * 0.5),
              adjust(base.rise, wideBoost * 0.4),
              base.inseam,
              adjust(base.hem, wideBoost + Math.max(0, ease * 0.4))
            ]
          };
        })
        .filter(Boolean)
    };
  }

  if (
    product.category === 'Tops' ||
    product.category === 'Jackets' ||
    product.category === 'Sweaters'
  ) {
    var source = product.category === 'Jackets' ? JACKET_BASE : TOP_BASE;
    var lengthDelta = /cropped/i.test(product.name)
      ? -8
      : /overcoat|trench|parka/i.test(product.name)
        ? 26
        : 0;

    return {
      columns: ['Size', 'Chest', 'Shoulder', 'Length', 'Sleeve'],
      rows: product.sizes
        .filter(function (size) {
          return Boolean(source[size]);
        })
        .map(function (size) {
          var base = source[size];

          return {
            size: size,
            values: [
              size,
              adjust(base.chest, ease),
              adjust(base.shoulder, ease * 0.35),
              adjust(base.length, lengthDelta),
              adjust(base.sleeve, ease * 0.15)
            ]
          };
        })
    };
  }

  return null;
}

export function supportsFitFinder(product) {
  if (!product || !Array.isArray(product.sizes) || product.sizes.length < 2) {
    return false;
  }

  return (
    product.category === 'Tops' ||
    product.category === 'Jackets' ||
    product.category === 'Sweaters' ||
    product.category === 'Jeans' ||
    product.category === 'Trousers'
  );
}

export function recommendSize(product, input) {
  if (!supportsFitFinder(product)) {
    return null;
  }

  var heightCm = Math.max(145, Math.min(210, Number(input && input.heightCm) || 175));
  var weightKg = Math.max(42, Math.min(140, Number(input && input.weightKg) || 70));
  var preference = (input && input.preference) || 'standard';

  // Composite frame index mapped cleanly onto a 0..5 scale (XS..XXL or 28..38).
  var frameScore = (weightKg - 50) / 11.5 + (heightCm - 165) / 28;
  var prefShift = preference === 'close' ? -0.55 : preference === 'generous' ? 0.65 : 0;
  var cutShift =
    product.fit === 'Oversized'
      ? -0.45
      : product.fit === 'Relaxed'
        ? -0.2
        : product.fit === 'Slim'
          ? 0.35
          : 0;

  var rawIndex = Math.round(frameScore + prefShift + cutShift);
  var isWaistScale = product.sizes.some(function (size) {
    return WAIST_SIZES.indexOf(size) > -1;
  });
  var fullScale = isWaistScale ? WAIST_SIZES : ALPHA_SIZES;
  var clampedIndex = Math.max(0, Math.min(fullScale.length - 1, rawIndex));
  var target = fullScale[clampedIndex];

  // Snap to the closest actually available size in this garment.
  var available = product.sizes;
  var recommended = target;

  if (available.indexOf(target) === -1) {
    var bestDistance = Infinity;

    available.forEach(function (candidate) {
      var candidateIndex = fullScale.indexOf(candidate);

      if (candidateIndex > -1 && Math.abs(candidateIndex - clampedIndex) < bestDistance) {
        bestDistance = Math.abs(candidateIndex - clampedIndex);
        recommended = candidate;
      }
    });
  }

  var fitWord = product.fit.toLowerCase();
  var article = /^[aeiou]/.test(fitWord) ? 'an ' : 'a ';
  var note =
    product.fit === 'Oversized' || product.fit === 'Relaxed'
      ? 'Cut in ' +
        article +
        fitWord +
        ' silhouette; ' +
        recommended +
        ' keeps clean architectural drape without overwhelming the shoulder.'
      : product.fit === 'Slim' || product.fit === 'Tailored'
        ? 'Cut in ' +
          article +
          fitWord +
          ' silhouette; ' +
          recommended +
          ' holds a sharp line for your measurements.'
        : 'Cut in a balanced regular silhouette; ' +
          recommended +
          ' matches your measurements and fit preference.';

  return {
    note: note,
    size: recommended
  };
}
