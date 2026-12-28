export const collections = [
  {
    slug: 'tailoring',
    number: '01',
    name: 'Tailoring',
    tagline: 'Structured outerwear, sharp blazers, heavy wool and matte leather.',
    description:
      'Built around decisive shoulder lines, dense double-faced wools and architectural outerwear. Tailoring strips cold-weather dressing back to silhouette, weight and shadow.',
    season: 'Edition 01',
    image: 'img/col-monolith',
    palette: ['Black', 'Charcoal', 'Bone', 'Slate'],
    materials: ['480 GSM Double-Faced Wool', 'Full-Grain Calfskin', 'Boiled Merino Wool']
  },
  {
    slug: 'essentials',
    number: '02',
    name: 'Essentials',
    tagline: 'Fluid shirting, pleated wool trousers and everyday proportions.',
    description:
      'Relaxed pieces engineered for daily movement. Deep double pleats, crisp cotton poplin and 14oz raw selvedge turn quiet staples into deliberate architectural lines.',
    season: 'Edition 02',
    image: 'img/col-line-drape',
    palette: ['Bone', 'Stone', 'Black', 'Indigo'],
    materials: ['High-Twist Worsted Wool', 'Crisp Cotton Poplin', '14oz Raw Selvedge Denim']
  },
  {
    slug: 'utility',
    number: '03',
    name: 'Utility',
    tagline: 'Technical ripstop, articulated cargos and heavyweight textured knits.',
    description:
      'Engineered for city weather and constant motion. Articulated seams, water-resistant nylon shells and heavy-gauge knits pair functional volume with monochrome restraint.',
    season: 'Edition 03',
    image: 'img/col-kinetic',
    palette: ['Olive', 'Charcoal', 'Indigo', 'Black'],
    materials: ['3-Layer Technical Ripstop', 'Chunky Ribbed Merino', 'Washed Heavy Denim']
  },
  {
    slug: 'objects',
    number: '04',
    name: 'Objects',
    tagline: 'Geometric bags, sculpted footwear and everyday metalwork.',
    description:
      'The pieces that anchor a wardrobe year after year. Structured calfskin bags, lug-sole Chelsea boots, smoked acetate eyewear and brushed steel finished without ornament.',
    season: 'Edition 04',
    image: 'img/col-objects',
    palette: ['Black', 'Espresso', 'Gray', 'White'],
    materials: ['Pebble-Grain Calfskin', 'Waxed Bridle Canvas', 'Brushed Stainless Steel']
  }
];

export function findCollectionBySlug(slug) {
  return collections.find(function (collection) {
    return collection.slug === slug;
  });
}

export function findCollectionByName(name) {
  return collections.find(function (collection) {
    return collection.name === name;
  });
}
