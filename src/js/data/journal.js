export const journalEssays = [
  {
    collection: 'Tailoring',
    date: 'Autumn 2026',
    deck: 'Why dense double-faced wool, 500 GSM melton, and decisive shoulder architecture replace decoration with gravity.',
    heroImage: 'img/col-monolith',
    heroWidths: [640, 1200],
    leadQuote:
      'Weight is the quietest form of structure. When cloth carries its own gravity, ornament becomes unnecessary.',
    number: '01',
    productIds: [25, 59, 83, 99],
    readTime: '4 min read',
    sections: [
      {
        heading: 'The Plane of the Shoulder',
        paragraphs: [
          'Most modern outerwear collapses the moment you step off a hanger because the fabric has been stripped of mass to save shipping weight. Our Tailoring archive works in the opposite direction: 480 GSM double-faced virgin wool and 500 GSM melton cut on wide, calm structural planes that clear the collarbone cleanly.',
          'Photographed against raw cast concrete, a sharp lapel does not compete with its surroundings—it extends them. Every seam is positioned to resolve a vertical line from shoulder point to hem.'
        ]
      },
      {
        heading: 'Proportion Below the Waist',
        paragraphs: [
          'A heavy coat needs counter-weight below. Pairing broad wool outerwear with deep double-pleated Gurkha trousers or razor-creased Italian worsted flannel turns movement into a continuous vertical column rather than two separate halves.'
        ]
      }
    ],
    slug: 'weight-and-gravity',
    spreadId: 'monolith-columns',
    title: 'Weight & Gravity'
  },
  {
    collection: 'Essentials',
    date: 'Autumn 2026',
    deck: 'Removing colour at first glance exposes cut, proportion and light—making the moment colour arrives feel physical.',
    heroImage: 'img/col-line-drape',
    heroWidths: [640, 1200],
    leadQuote:
      'Monochrome strips fashion down to geometry and shadow. Colour should be discovered, not shouted.',
    number: '02',
    productIds: [28, 39, 70, 92],
    readTime: '3 min read',
    sections: [
      {
        heading: 'The Silver Ceiling',
        paragraphs: [
          'Every photograph in the Style Ease archive is baked to a unified silver-monochrome curve where stark studio whites step gently back into cool architectural pewter. On an obsidian background, no tile glares—your eye reads lapel angle, trouser break and knit gauge before pigment ever enters the conversation.',
          'Only when you point, peel the vertical blade, or open a study in colour does natural overcast daylight bloom across stone gabardine, warm bone linen-wool and deep charcoal.'
        ]
      },
      {
        heading: 'Dressing in Tonal Intervals',
        paragraphs: [
          'Rather than seasonal novelty shades, Essentials is built around narrow mineral intervals: Bone, Stone, Slate, Charcoal and Black. Every piece across the 96-style archive pairs cleanly with its neighbours in the Style Studio.'
        ]
      }
    ],
    slug: 'silver-to-daylight',
    spreadId: 'gallery-drape',
    title: 'Silver to Daylight'
  },
  {
    collection: 'Utility',
    date: 'Autumn 2026',
    deck: 'Shuttle-loom Japanese selvedge, articulated barrel knee darts and resin-coated finishes engineered to record years of wear.',
    heroImage: 'img/col-kinetic',
    heroWidths: [640, 1200],
    leadQuote: 'Good denim starts as architecture and finishes as biography.',
    number: '03',
    productIds: [34, 35, 37, 85],
    readTime: '4 min read',
    sections: [
      {
        heading: 'Column, Barrel & Pleat',
        paragraphs: [
          'Denim rarely receives the pattern work reserved for wool suiting. Across our twelve denim silhouettes, we treat 12oz to 14.5oz shuttle-loom cloth as structural sculpture: uninterrupted wide columns, curved outer barrel seams with folded knee darts, and twin-pleat rinse trousers pressed with a sharp front crease.',
          'Each cut resolves differently over footwear—breaking cleanly across cantilevered stacked derbies or turning up in a crisp wide selvedge cuff.'
        ]
      },
      {
        heading: 'Weatherproofing Movement',
        paragraphs: [
          'Alongside raw denim, our Utility collection pairs 3-layer seam-sealed nylon ripstop and dry waxed canvas so wet concrete, overpass wind and long daily transit never interrupt silhouette.'
        ]
      }
    ],
    slug: 'loom-state-sculpture',
    spreadId: 'kinetic-overpass',
    title: '14oz Loom State'
  },
  {
    collection: 'Objects',
    date: 'Autumn 2026',
    deck: 'Rigid pebble calfskin, cantilevered rubber soles, 8 mm Japanese acetate and solid brushed 316L stainless steel with zero logos.',
    heroImage: 'img/col-objects',
    heroWidths: [640, 1200],
    leadQuote:
      'When you remove every crest and monogram, only hide thickness, stitch pitch and silhouette remain.',
    number: '04',
    productIds: [46, 49, 74, 95],
    readTime: '3 min read',
    sections: [
      {
        heading: 'Hardware Reduced to Geometry',
        paragraphs: [
          'Daily objects endure more physical contact than anything else in a wardrobe. Rather than stamping branding across leather or metal, Objects focuses purely on raw tactile permanence: a rigid pebble-grain north-south tote that stands upright on slate, a beveled solid brushed steel signet ring, and split-toe nappa boots balanced on cylindrical heels.'
        ]
      },
      {
        heading: 'Inspecting the Surface',
        paragraphs: [
          'Use Studio Light or the 2.5× Optical Loupe on any Object dossier—or test Italian Calfskin directly inside the Materials Lab—to watch light catch real pebble grain, brushed steel striations and hand-burnished bridle edges.'
        ]
      }
    ],
    slug: 'objects-without-ornament',
    spreadId: 'objects-limestone',
    title: 'Objects Without Ornament'
  }
];

export function findJournalEssay(slug) {
  return journalEssays.find(function (essay) {
    return essay.slug === slug;
  });
}
