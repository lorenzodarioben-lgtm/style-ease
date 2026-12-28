import { products } from './catalog.js';

export const materialsArchive = [
  {
    care: 'Steam lightly between wears. Brush vertically with a soft garment brush and dry clean only at season change.',
    drape: 'Sculptural gravity with crisp self-supporting lapels',
    heroProductId: 25,
    match: /wool|melton|flannel|worsted/i,
    name: 'Architectural Wool',
    number: '01',
    origin: 'Biella & Prato Heavyweight Mills',
    searchTerm: 'Wool',
    slug: 'wool',
    summary:
      'From 480 GSM double-faced virgin wool overcoats to 500 GSM melton and razor-creased Italian worsted trousers—dense wools engineered to hold architectural silhouette without stiffness.',
    weather: 'Sub-zero wind resistance & thermal insulation',
    weightRange: '270 – 500 GSM'
  },
  {
    care: 'Air flat after wearing. Hand wash cool with wool detergent, press dry in a towel, and reshape flat away from direct heat.',
    drape: 'Lofty three-dimensional relief with soft shoulder drop',
    heroProductId: 30,
    match: /merino|cashmere|mohair|knit|ponte/i,
    name: 'Merino & Cashmere Knits',
    number: '02',
    origin: '3-Gauge to 7-Gauge Specialty Yarns',
    searchTerm: 'Merino',
    slug: 'knitwear',
    summary:
      'Chunky fisherman ribs, brushed kid mohair, and pure 7-gauge cashmere spun for sculptural surface depth that catches low directional daylight.',
    weather: 'Breathable cold-weather mid-layering',
    weightRange: '3 – 7 Gauge'
  },
  {
    care: 'Wear generously before first wash. Turn inside out, cold soak with mild soap, and hang dry in shade to preserve crease geometry.',
    drape: 'Columnar raw rigidity that molds into personal form',
    heroProductId: 34,
    match: /denim|selvedge/i,
    name: 'Japanese Selvedge Denim',
    number: '03',
    origin: 'Shuttle-Loom Rope-Dyed Cotton',
    searchTerm: 'Denim',
    slug: 'denim',
    summary:
      '12oz to 14.5oz shuttle-loom selvedge, enzyme-washed charcoal barrel denim, and matte resin-coated finishes cut with tailored trouser precision.',
    weather: 'Four-season structural durability',
    weightRange: '12 – 14.5 oz'
  },
  {
    care: 'Wipe with a dry lint-free cloth after wear. Condition sparingly twice a year with neutral matte balm and store stuffed with acid-free tissue.',
    drape: 'Structured matte pebble, supple nappa, and box-calf geometry',
    heroProductId: 26,
    match: /leather|calfskin|suede|nappa|metal|steel|acetate/i,
    name: 'Italian Calfskin & Hardware',
    number: '04',
    origin: 'Tuscany Vegetable & Drum-Dyed Tanneries',
    searchTerm: 'Calfskin',
    slug: 'calfskin',
    summary:
      '1.2 mm matte motorcycle calfskin, rigid pebble-grain totes, split-toe nappa boots, and solid brushed 316L steel hardware finished without loud branding.',
    weather: 'Builds deep tonal patina over years',
    weightRange: '1.2 – 3.5 mm Hide'
  },
  {
    care: 'Wipe mud or rain marks with a cool damp cloth and air dry thoroughly. Re-proof waxed canvas only after extended seasonal wear.',
    drape: 'Crisp matte volume with articulated weather shielding',
    heroProductId: 27,
    match: /ripstop|nylon|waxed|canvas|synthetic|taslan/i,
    name: 'Technical Ripstop & Waxed Canvas',
    number: '05',
    origin: 'High-Density Weather-Sealed Weaves',
    searchTerm: 'Ripstop',
    slug: 'technical',
    summary:
      'Seam-sealed 3-layer waterproof nylon ripstop, 420D ballistic packs, and dry 18oz waxed canvas designed for wet brutalist transit in muted matte tones.',
    weather: 'Water-repellent & windproof utility',
    weightRange: '160 – 380 GSM / 18oz'
  },
  {
    care: 'Machine wash cold on gentle cycle with similar monochrome shades. Reshape collar and hang dry; steam for crisp architectural creases.',
    drape: 'Dry open-end structure and paper-crisp shirting drape',
    heroProductId: 22,
    match: /cotton|poplin|gabardine|twill|jersey|linen|modal/i,
    name: 'Compact Poplin, Twill & Heavy Jersey',
    number: '06',
    origin: 'Long-Staple Combed & Mercerized Mills',
    searchTerm: 'Cotton',
    slug: 'cotton',
    summary:
      '320 GSM dry jersey tees, 310 GSM water-repellent cotton gabardine trenches, and crisp 140 GSM Italian poplin engineered to hold sharp folds all day.',
    weather: 'Year-round architectural foundations',
    weightRange: '115 – 340 GSM'
  }
];

export function getMaterialBySlug(slug) {
  return materialsArchive.find(function (entry) {
    return entry.slug === slug;
  });
}

export function getMaterialForProduct(product) {
  if (!product) {
    return materialsArchive[5];
  }

  var haystack = [product.material, product.weight].filter(Boolean).join(' ');

  if (materialsArchive[1].match.test(haystack)) {
    return materialsArchive[1];
  }

  var found = materialsArchive.find(function (entry) {
    return entry.match.test(haystack);
  });

  return found || materialsArchive[5];
}

export function getProductsForMaterial(materialEntry) {
  if (!materialEntry || !materialEntry.match) {
    return [];
  }

  return products.filter(function (product) {
    var haystack = [product.material, product.weight].filter(Boolean).join(' ');

    return materialEntry.match.test(haystack);
  });
}
