# Powermart content kit

Files for filling a new store (they are not served by the apps; upload or import them in the admin).

| Folder | What | Where it goes |
|---|---|---|
| `brand/` | The Powermart logo and mark (SVG) | Settings → Store details (logo), print, social profiles |
| `sample-catalogue/` | `1-categories.csv`, `2-products.csv` (18 sample electrical products; the products file carries photo links) | Products → Import: categories first, then products with "download images" on |
| `product-photos/` | One 1600×1600 PNG per sample product, `hero.png`, and `PHOTO-SOURCES.md` | Product pages (if not imported through the CSV); category pictures |
| `category-photos/` | One WebP per electrical category, named by slug | Products → Categories → category image |
| `brand-logos/` | Logos of the brands the store sells, transparent PNG, and `LOGO-SOURCES.md` | Products → Collections: one collection per brand, the logo as its picture |

The catalog seed uses the category photos when present. The product photos can also be used as category images.

The product photos are stock photos (Unsplash License) of typical items, not the store's exact stock:
replace them with photos of the products on sale. Brand logos are trademarks of their owners: show
only brands the store is an authorised seller of.
