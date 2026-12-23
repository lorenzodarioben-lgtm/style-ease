# Photographs

Every photograph is served from `public/img/`. The site makes no request to another host.

All of them come from Unsplash, inherited from the original design, and are used under the [Unsplash License](https://unsplash.com/license). They illustrate the demo catalogue. They do not show real Style Ease products.

`scripts/prepare-images.py` turns the source photographs into matching black-and-white versions at 480 and 960 pixels, plus one colour version (`-c`) for hovering and "See it in colour". Each is saved as AVIF with a WebP fallback. `scripts/prepare-layers.py` cuts the campaign photograph into `hero-a`, `hero-b` and `hero-c`, its three figures, each with a colour version. It needs two files: the whole photograph (`assets/images/campaign-1600.webp` on the `overhaul/black-label-go` branch) and a rough cut-out of the figures. Hair is cut strand by strand, by measuring how much of the white wall each pixel hides and then removing the wall's light from it.

| File     | Style                                            | Source                                                       |
| -------- | ------------------------------------------------ | ------------------------------------------------------------ |
| `hero-*` | Home page campaign                               | https://images.unsplash.com/photo-1615222443417-6d76586644a9 |
| `p1`     | Geometric T-Shirt                                | https://images.unsplash.com/photo-1616006897093-5e4635c0de35 |
| `p2`     | Angular Jacket                                   | https://images.unsplash.com/photo-1532332248682-206cc786359f |
| `p3`     | Precision Jeans                                  | https://images.unsplash.com/photo-1578693082747-50c396cacd81 |
| `p4`     | Architectural Boots                              | https://images.unsplash.com/photo-1579121162206-f447748edb50 |
| `p5`     | Structure Hat                                    | https://images.unsplash.com/photo-1517941823-815bea90d291    |
| `p6`     | Contour Sweater                                  | https://images.unsplash.com/photo-1580331451062-99ff652288d7 |
| `p7`     | Vertex Blazer                                    | https://images.unsplash.com/photo-1607033948035-8bc42d817252 |
| `p8`     | Axis Dress Shirt                                 | https://images.unsplash.com/photo-1604695573706-53170668f6a6 |
| `p9`     | Polygon Backpack                                 | https://images.unsplash.com/photo-1606585924795-60ed8d435741 |
| `p10`    | Facet Sunglasses                                 | https://images.unsplash.com/photo-1584036553516-bf83210aa16c |
| `p11`    | Linear Scarf                                     | https://images.unsplash.com/photo-1607198463850-1b682798e6ea |
| `p12`    | Prism Watch                                      | https://images.unsplash.com/photo-1546868871-7041f2a55e12    |
| `p13`    | Vector Leather Belt                              | https://images.unsplash.com/photo-1631160246898-58192f971b5f |
| `p14`    | Grid Pullover                                    | https://images.unsplash.com/photo-1640087976001-2416cbbdfdf6 |
| `p15`    | Angle Running Shoes                              | https://images.unsplash.com/photo-1582898967731-b5834427fd66 |
| `p16`    | Tangent Wallet                                   | https://images.unsplash.com/photo-1627123424574-724758594e93 |
| `p17`    | Facet Earrings                                   | https://images.unsplash.com/photo-1630019852942-f89202989a59 |
| `p18`    | Apex Shoulder Bag                                | https://images.unsplash.com/photo-1598532163257-ae3c6b2524b6 |
| `p19`    | Crest Axio Golden Antique Silmaril Cuff Bracelet | https://images.unsplash.com/photo-1602173574767-37ac01994b2a |
| `p20`    | Drape Front Blouse                               | https://images.unsplash.com/photo-1609493259716-612a700a8d16 |
