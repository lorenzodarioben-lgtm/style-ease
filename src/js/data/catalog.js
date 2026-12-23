const productStock = [8, 3, 6, 4, 12, 5, 2, 7, 9, 0, 4, 3, 6, 5, 8, 10, 4, 3, 1, 7];

export const products = [
  {
    id: 1,
    name: 'Geometric T-Shirt',
    description: 'Modern angular design with bold patterns',
    price: 75.0,
    details: 'The Geometric T-Shirt has clean lines and a bold print in premium cotton.',
    material: '100% Premium Cotton',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Black', 'White', 'Gray'],
    category: 'Tops'
  },
  {
    id: 2,
    name: 'Angular Jacket',
    description: 'Asymmetrical and bold with geometric cuts',
    price: 220.0,
    details:
      'The Angular Jacket combines structured design with functional elements. Features asymmetrical zippers and geometric paneling for a bold statement piece.',
    material: 'Wool Blend',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'Gray'],
    category: 'Jackets'
  },
  {
    id: 3,
    name: 'Precision Jeans',
    description: 'Sleek jeans with angular stitch detailing',
    price: 195.0,
    details:
      'Our Precision Jeans offer meticulous craftsmanship with angular pocket designs and contrast stitching. The slim fit and premium denim create a sophisticated silhouette.',
    material: 'Premium Denim',
    sizes: ['28', '30', '32', '34', '36', '38'],
    colors: ['Black', 'White', 'Gray', 'Blue'],
    category: 'Jeans'
  },
  {
    id: 4,
    name: 'Architectural Boots',
    description: 'Structured leather boots with a modern edge',
    price: 250.0,
    details:
      'The Architectural Boots feature a structured design with geometric cutouts and angular heels. Made from premium leather with a comfortable inner lining.',
    material: '100% Leather',
    sizes: ['7', '8', '9', '10', '11', '12'],
    colors: ['Black', 'Gray'],
    category: 'Shoes'
  },
  {
    id: 5,
    name: 'Structure Hat',
    description: 'Geometric embroidery meets everyday wear',
    price: 65.0,
    details:
      'Our Structure Hat combines modern design with everyday functionality. Features a rigid brim and geometric embroidery for a distinctive look.',
    material: 'Cotton Blend',
    sizes: ['One Size'],
    colors: ['Black', 'White', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 6,
    name: 'Contour Sweater',
    description: 'Knitted precision with geometric motifs',
    price: 185.0,
    details:
      'The Contour Sweater features precise lines and geometric patterns knitted into premium wool. The relaxed fit and modern silhouette make it a versatile staple.',
    material: 'Premium Wool',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colors: ['Black', 'Gray', 'White'],
    category: 'Sweaters'
  },
  {
    id: 7,
    name: 'Vertex Blazer',
    description: 'Clean lines and sharp lapels for impact',
    price: 275.0,
    details:
      'Our Vertex Blazer offers sharp lines and angular lapels for a modern silhouette. Made from premium wool blend with minimal geometric closure design.',
    material: 'Wool Blend',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'Gray'],
    category: 'Jackets'
  },
  {
    id: 8,
    name: 'Axis Dress Shirt',
    description: 'Diagonal precision in a tailored silhouette',
    price: 120.0,
    details:
      'The Axis Dress Shirt features clean diagonal lines across premium cotton fabric. The tailored cut and geometric cuffs create an architectural appearance.',
    material: '100% Cotton',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Black', 'White', 'Blue', 'Gray'],
    category: 'Tops'
  },
  {
    id: 9,
    name: 'Polygon Backpack',
    description: 'Form meets function with sharp paneling',
    price: 155.0,
    details:
      'Our Polygon Backpack combines form and function with its angular panels and geometric compartments. Water-resistant material with angular hardware accents.',
    material: 'Water-Resistant Nylon',
    sizes: ['Standard'],
    colors: ['Black', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 10,
    name: 'Facet Sunglasses',
    description: 'Geometric shades with UV protection',
    price: 95.0,
    details:
      'The Facet Sunglasses feature geometric frames inspired by modern architecture. UV protection with premium polarized lenses and angular temple design.',
    material: 'Acetate + Polycarbonate',
    sizes: ['One Size'],
    colors: ['Black', 'Gray', 'White'],
    category: 'Accessories'
  },
  {
    id: 11,
    name: 'Linear Scarf',
    description:
      'Our Linear Scarf brings geometric patterns to soft luxury. Premium cashmere blend with architectural line work and angular fringe details.',
    price: 85.0,
    details:
      'Our Linear Scarf brings geometric patterns to soft luxury. Premium cashmere blend with architectural line work and angular fringe details.',
    material: 'Cashmere Blend',
    sizes: ['One Size'],
    colors: ['Black', 'White', 'Gray', 'Blue', 'Red'],
    category: 'Accessories'
  },
  {
    id: 12,
    name: 'Prism Watch',
    description:
      'The Prism Watch features faceted glass and angular case design. Swiss movement with a minimalist face and geometric indices for a contemporary look.',
    price: 225.0,
    details:
      'The Prism Watch features faceted glass and angular case design. Swiss movement with a minimalist face and geometric indices for a contemporary look.',
    material: 'Stainless Steel and Glass',
    sizes: ['One Size'],
    colors: ['Black', 'White'],
    category: 'Accessories'
  },
  {
    id: 13,
    name: 'Vector Leather Belt',
    description:
      'Our Vector Belt offers a modern take on a classic accessory. Premium leather with an angular buckle design and precision edge finishing.',
    price: 95.0,
    details:
      'Our Vector Belt offers a modern take on a classic accessory. Premium leather with an angular buckle design and precision edge finishing.',
    material: 'Genuine Leather',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 14,
    name: 'Grid Pullover',
    description:
      'The Grid Pullover features a modern geometric knit pattern. Made from premium cotton blend with a comfortable fit and architectural neckline.',
    price: 145.0,
    details:
      'The Grid Pullover features a modern geometric knit pattern. Made from premium cotton blend with a comfortable fit and architectural neckline.',
    material: 'Cotton Blend',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    colors: ['Black', 'White', 'Gray'],
    category: 'Sweaters'
  },
  {
    id: 15,
    name: 'Angle Running Shoes',
    description:
      'Our Angle Running Shoes combine performance with angular design. Responsive cushioning with geometric outsole pattern and dynamic support structure.',
    price: 195.0,
    details:
      'Our Angle Running Shoes combine performance with angular design. Responsive cushioning with geometric outsole pattern and dynamic support structure.',
    material: 'Synthetic and Mesh',
    sizes: ['7', '8', '9', '10', '11', '12'],
    colors: ['Black', 'White', 'Gray', 'Blue'],
    category: 'Shoes'
  },
  {
    id: 16,
    name: 'Tangent Wallet',
    description:
      'The Tangent Wallet features clean lines and minimal design. Premium leather with RFID protection and unique geometric closure system.',
    price: 85.0,
    details:
      'The Tangent Wallet features clean lines and minimal design. Premium leather with RFID protection and unique geometric closure system.',
    material: 'Genuine Leather',
    sizes: ['One Size'],
    colors: ['Black', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 17,
    name: 'Facet Earrings',
    description:
      'Our Facet Earrings showcase geometric minimal design. Hypoallergenic materials with architectural shape and angular light reflection.',
    price: 65.0,
    details:
      'Our Facet Earrings showcase geometric minimal design. Hypoallergenic materials with architectural shape and angular light reflection.',
    material: 'Hypoallergenic Metal',
    sizes: ['One Size'],
    colors: ['Black', 'White', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 18,
    name: 'Apex Shoulder Bag',
    description:
      'The Apex Shoulder Bag combines form with function. Angular flap design with premium leather and geometric hardware accents.',
    price: 175.0,
    details:
      'The Apex Shoulder Bag combines form with function. Angular flap design with premium leather and geometric hardware accents.',
    material: 'Leather',
    sizes: ['One Size'],
    colors: ['Black', 'White', 'Gray'],
    category: 'Accessories'
  },
  {
    id: 19,
    name: 'Crest Axio Golden Antique Silmaril Cuff Bracelet',
    description:
      'The Crest Cuff Bracelet features a subtly curved design. Crafted from polished metal with an understated elegance.',
    price: 89.0,
    details:
      'The Crest Cuff Bracelet features a subtly curved design. Crafted from polished metal with an understated elegance.',
    material: 'Polished Metal',
    sizes: ['One Size'],
    colors: ['Black', 'White'],
    category: 'Accessories'
  },
  {
    id: 20,
    name: 'Drape Front Blouse',
    description:
      'The Drape Front Blouse offers an elegant, flowing design. Lightweight fabric with a sophisticated neckline.',
    price: 68.0,
    details:
      'The Drape Front Blouse offers an elegant, flowing design. Lightweight fabric with a sophisticated neckline.',
    material: 'Lightweight Fabric',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['Black', 'White', 'Gray', 'Blue', 'Red'],
    category: 'Tops'
  }
].map(function (product, index) {
  return Object.assign({}, product, {
    image: 'img/p' + product.id,
    releasedAt: '2026-01-' + String(index + 1).padStart(2, '0'),
    stock: productStock[index]
  });
});

export const categoryLinks = [
  { name: 'Tops', image: 'img/p1' },
  { name: 'Jackets', image: 'img/p2' },
  { name: 'Jeans', image: 'img/p3' },
  { name: 'Sweaters', image: 'img/p6' },
  { name: 'Shoes', image: 'img/p4' },
  { name: 'Accessories', image: 'img/p5' }
];

function getProductOptions(property) {
  return Array.from(
    new Set(
      products.flatMap(function (product) {
        return product[property];
      })
    )
  );
}

export const filterOptions = {
  sizes: getProductOptions('sizes'),
  colors: getProductOptions('colors'),
  categories: getProductOptions('category'),
  priceRanges: [
    { label: 'Under $100', min: 0, max: 99.99 },
    { label: '$100 to $200', min: 100, max: 200 },
    { label: 'Over $200', min: 200.01, max: Infinity }
  ]
};
