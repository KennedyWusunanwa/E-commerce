import { readFile } from "node:fs/promises";

// Shared sample catalog data + seeder, used by both `seed.mjs` and `demo.mjs`.
// Backend-neutral: takes the seed backend from `seed-backend.mjs`.
// An electrical supplies catalog. Products are generic (no brand names): the owner replaces them
// with real stock, photos and brands in the admin. Prices are in pesewas (GHS × 100).

const en = (text) => ({ en: text });

export const CATEGORIES = [
  { slug: "cables-wires", name: en("Cables & Wires"), sort_order: 1 },
  { slug: "switches-sockets", name: en("Switches & Sockets"), sort_order: 2 },
  { slug: "lighting", name: en("Lighting"), sort_order: 3 },
  { slug: "circuit-protection", name: en("Circuit Protection"), sort_order: 4 },
  { slug: "solar-inverters", name: en("Solar & Inverters"), sort_order: 5 },
  { slug: "fans-cooling", name: en("Fans & Cooling"), sort_order: 6 },
  { slug: "tools-testers", name: en("Tools & Testers"), sort_order: 7 },
  { slug: "conduits-accessories", name: en("Conduits & Accessories"), sort_order: 8 },
];

// Product specifications (Settings → Custom data), shown in the product page's specification table.
export const SPEC_FIELDS = [
  { key: "brand", name: en("Brand"), type: "text" },
  { key: "model", name: en("Model"), type: "text" },
  { key: "voltage", name: en("Voltage"), type: "text" },
  { key: "power", name: en("Power"), type: "text" },
  { key: "current", name: en("Current rating"), type: "text" },
  { key: "ip_rating", name: en("IP rating"), type: "text" },
  { key: "material", name: en("Material"), type: "text" },
  { key: "standard", name: en("Standard"), type: "text" },
  { key: "warranty", name: en("Warranty"), type: "text" },
  { key: "datasheet", name: en("Datasheet"), type: "file" },
];

const WARM = { color: "Warm white", color_hex: "#ffd9a0" };
const COOL = { color: "Cool white", color_hex: "#f2f7ff" };
const WHITE = { color: "White", color_hex: "#f7f7f5" };
const RED = { color: "Red", color_hex: "#c8201f" };
const BLACK = { color: "Black", color_hex: "#1c1c1c" };
const EARTH = { color: "Green/yellow", color_hex: "#3f9b3f" };

// variants: each { size, color?, color_hex?, price?, stock? }. `price` overrides the product's.
export const PRODUCTS = [
  {
    slug: "single-core-copper-cable-100m",
    category: "cables-wires",
    title: en("Single-core copper cable, 100 m coil"),
    description: en(
      "PVC-insulated single-core copper cable for fixed wiring in conduit. Sold as a full 100 m coil. Pick the conductor size for your circuit: 1.5 mm² for lighting, 2.5 mm² for sockets, 4 mm² and 6 mm² for cookers, water heaters and air conditioners.",
    ),
    price: 52000,
    is_featured: true,
    tags: ["cable", "copper"],
    variants: [
      ...[RED, BLACK, EARTH].map((colour) => ({ size: "1.5 mm²", ...colour, stock: 40 })),
      ...[RED, BLACK, EARTH].map((colour) => ({ size: "2.5 mm²", ...colour, price: 84000, stock: 35 })),
      ...[RED, BLACK].map((colour) => ({ size: "4 mm²", ...colour, price: 135000, stock: 12 })),
      { size: "6 mm²", ...RED, price: 198000, stock: 6 },
    ],
    specs: { voltage: "450/750 V", material: "Copper, PVC insulation", standard: "BS 6004", warranty: "1 year" },
  },
  {
    slug: "twin-and-earth-cable-50m",
    category: "cables-wires",
    title: en("Twin and earth flat cable, 50 m"),
    description: en(
      "Flat twin and earth cable for surface wiring of lighting and socket circuits. Two insulated cores and a bare earth conductor in a grey PVC sheath.",
    ),
    price: 61000,
    tags: ["cable"],
    variants: [
      { size: "1.5 mm²", stock: 18 },
      { size: "2.5 mm²", price: 92000, stock: 14 },
    ],
    specs: { voltage: "300/500 V", material: "Copper, PVC sheath", standard: "BS 6004", warranty: "1 year" },
  },
  {
    slug: "13a-double-switched-socket",
    category: "switches-sockets",
    title: en("13 A double switched socket"),
    description: en(
      "Two-gang 13 A switched socket outlet with a slim moulded plate and safety shutters. Fits a standard 2-gang box.",
    ),
    price: 5500,
    is_featured: true,
    tags: ["socket"],
    variants: [
      { size: "Standard", ...WHITE, stock: 120 },
      { size: "With 2 USB ports", ...WHITE, price: 9800, stock: 45 },
    ],
    specs: { voltage: "250 V AC", current: "13 A", standard: "BS 1363", warranty: "2 years" },
  },
  {
    slug: "plate-light-switch",
    category: "switches-sockets",
    title: en("10 A plate light switch"),
    description: en(
      "One-way or two-way plate switch for lighting circuits, with a quiet rocker and screw terminals. Choose the number of gangs.",
    ),
    price: 2500,
    tags: ["switch"],
    variants: [
      { size: "1 gang", ...WHITE, stock: 200 },
      { size: "2 gang", ...WHITE, price: 3500, stock: 150 },
      { size: "3 gang", ...WHITE, price: 4800, stock: 80 },
      { size: "4 gang", ...WHITE, price: 6200, stock: 0 },
    ],
    specs: { voltage: "250 V AC", current: "10 A", standard: "BS EN 60669", warranty: "2 years" },
  },
  {
    slug: "extension-board-4-way",
    category: "switches-sockets",
    title: en("4-way extension board with surge protection"),
    description: en(
      "Four individually switched 13 A sockets on a heavy-duty lead, with a surge protector and an overload cut-out.",
    ),
    price: 9500,
    compare_at_price: 11500,
    tags: ["extension"],
    variants: [
      { size: "3 m lead", stock: 60 },
      { size: "5 m lead", price: 12500, stock: 30 },
    ],
    specs: { voltage: "250 V AC", current: "13 A", power: "3,000 W max", warranty: "1 year" },
  },
  {
    slug: "led-bulb",
    category: "lighting",
    title: en("LED bulb, B22 bayonet cap"),
    description: en(
      "Energy-saving LED bulb with a B22 bayonet cap. Instant full brightness, no flicker, and about 15,000 hours of use.",
    ),
    price: 1800,
    is_featured: true,
    tags: ["led", "bulb"],
    variants: [
      ...[WARM, COOL].map((colour) => ({ size: "7 W", ...colour, price: 1500, stock: 300 })),
      ...[WARM, COOL].map((colour) => ({ size: "9 W", ...colour, stock: 400 })),
      ...[WARM, COOL].map((colour) => ({ size: "12 W", ...colour, price: 2400, stock: 250 })),
      { size: "15 W", ...COOL, price: 3000, stock: 120 },
    ],
    specs: { voltage: "220–240 V AC", power: "7–15 W", standard: "B22 cap", warranty: "1 year" },
  },
  {
    slug: "led-floodlight-ip65",
    category: "lighting",
    title: en("LED floodlight, IP65"),
    description: en(
      "Slim die-cast aluminium floodlight for compounds, signs and car parks. Sealed to IP65 against dust and rain, with an adjustable bracket.",
    ),
    price: 14500,
    is_featured: true,
    tags: ["led", "outdoor"],
    variants: [
      { size: "50 W", ...COOL, stock: 45 },
      { size: "100 W", ...COOL, price: 26000, stock: 28 },
      { size: "200 W", ...COOL, price: 48000, stock: 9 },
    ],
    specs: {
      voltage: "220–240 V AC",
      power: "50–200 W",
      ip_rating: "IP65",
      material: "Die-cast aluminium",
      warranty: "2 years",
    },
  },
  {
    slug: "led-panel-light-round",
    category: "lighting",
    title: en("Recessed LED panel light, round"),
    description: en(
      "Slim recessed ceiling panel with a separate driver. Even, glare-free light for homes, shops and offices.",
    ),
    price: 6000,
    tags: ["led", "ceiling"],
    variants: [
      ...[WARM, COOL].map((colour) => ({ size: "12 W", ...colour, price: 4500, stock: 90 })),
      ...[WARM, COOL].map((colour) => ({ size: "18 W", ...colour, stock: 110 })),
      { size: "24 W", ...COOL, price: 8200, stock: 40 },
    ],
    specs: { voltage: "220–240 V AC", power: "12–24 W", ip_rating: "IP20", warranty: "1 year" },
  },
  {
    slug: "mcb-single-pole",
    category: "circuit-protection",
    title: en("Miniature circuit breaker, single pole"),
    description: en(
      "Type C single-pole MCB for final circuits in homes and shops. Clips onto a standard 35 mm DIN rail. Choose the current rating for the circuit.",
    ),
    price: 3800,
    is_featured: true,
    tags: ["breaker", "mcb"],
    variants: ["6 A", "10 A", "16 A", "20 A", "32 A", "40 A", "63 A"].map((size, index) => ({
      size,
      price: index > 4 ? 4600 : 0,
      stock: 80 - index * 8,
    })),
    specs: { voltage: "230/400 V AC", current: "6–63 A", standard: "IEC 60898-1, 6 kA", warranty: "2 years" },
  },
  {
    slug: "rccb-2-pole-30ma",
    category: "circuit-protection",
    title: en("Residual current circuit breaker, 2 pole, 30 mA"),
    description: en(
      "Trips in milliseconds when current leaks to earth, protecting people from electric shock. Fit one ahead of socket and bathroom circuits.",
    ),
    price: 18500,
    tags: ["breaker", "rccb"],
    variants: [
      { size: "40 A", stock: 25 },
      { size: "63 A", price: 21500, stock: 18 },
    ],
    specs: { voltage: "230 V AC", current: "40–63 A", standard: "IEC 61008-1, 30 mA", warranty: "2 years" },
  },
  {
    slug: "consumer-unit-metal",
    category: "circuit-protection",
    title: en("Metal consumer unit with main switch"),
    description: en(
      "Steel distribution board with a 100 A main switch, DIN rail, neutral and earth bars. Breakers are sold separately.",
    ),
    price: 32000,
    compare_at_price: 36500,
    tags: ["distribution"],
    variants: [
      { size: "8 way", stock: 14 },
      { size: "12 way", price: 41000, stock: 9 },
      { size: "16 way", price: 52000, stock: 4 },
    ],
    specs: {
      voltage: "230 V AC",
      current: "100 A",
      ip_rating: "IP40",
      material: "Powder-coated steel",
      warranty: "2 years",
    },
  },
  {
    slug: "solar-panel-mono-550w",
    category: "solar-inverters",
    title: en("Monocrystalline solar panel, 550 W"),
    description: en(
      "Half-cut monocrystalline panel with an anodised aluminium frame and MC4 connectors. For home and commercial rooftop systems.",
    ),
    price: 165000,
    is_featured: true,
    tags: ["solar"],
    variants: [{ size: "550 W", stock: 32 }],
    specs: {
      voltage: "41.9 V (Vmp)",
      power: "550 W",
      current: "13.1 A (Imp)",
      ip_rating: "IP68 junction box",
      warranty: "12 years",
    },
  },
  {
    slug: "hybrid-solar-inverter",
    is_featured: true,
    category: "solar-inverters",
    title: en("Hybrid solar inverter with MPPT charger"),
    description: en(
      "Pure sine wave inverter with a built-in MPPT solar charge controller. Runs from solar, battery or the grid and switches over automatically.",
    ),
    price: 520000,
    tags: ["solar", "inverter"],
    variants: [
      { size: "3 kVA / 24 V", stock: 7 },
      { size: "5 kVA / 48 V", price: 840000, stock: 4 },
    ],
    specs: { voltage: "230 V AC output", power: "3–5 kVA", standard: "Pure sine wave, MPPT", warranty: "2 years" },
  },
  {
    slug: "ceiling-fan-56-inch",
    category: "fans-cooling",
    title: en("Ceiling fan, 56 inch"),
    description: en(
      "Three-blade ceiling fan with a copper-wound motor and a five-speed wall regulator. Quiet enough for bedrooms.",
    ),
    price: 52000,
    tags: ["fan"],
    variants: [
      { size: "56 inch", ...WHITE, stock: 22 },
      { size: "56 inch", color: "Brown", color_hex: "#5b3a24", stock: 10 },
    ],
    specs: { voltage: "220–240 V AC", power: "75 W", warranty: "2 years" },
  },
  {
    slug: "digital-multimeter",
    category: "tools-testers",
    title: en("Digital multimeter with test leads"),
    description: en(
      "Measures AC and DC voltage, current, resistance and continuity, with a backlit display and auto power-off. Supplied with leads and a holster.",
    ),
    price: 16500,
    is_featured: true,
    tags: ["tester"],
    variants: [{ size: "Standard", stock: 35 }],
    specs: { voltage: "Up to 600 V AC/DC", current: "Up to 10 A", standard: "CAT III 600 V", warranty: "1 year" },
  },
  {
    slug: "insulated-screwdriver-set",
    category: "tools-testers",
    title: en("Insulated screwdriver set, 7 piece"),
    description: en(
      "Slotted and Phillips screwdrivers insulated to 1,000 V, with a voltage tester and a storage case.",
    ),
    price: 12000,
    tags: ["tools"],
    variants: [{ size: "7 piece", stock: 48 }],
    specs: { voltage: "Insulated to 1,000 V", standard: "IEC 60900", warranty: "1 year" },
  },
  {
    slug: "pvc-conduit-pipe-3m",
    category: "conduits-accessories",
    title: en("PVC conduit pipe, 3 m length"),
    description: en("Rigid heavy-gauge PVC conduit for concealed and surface wiring. Price is per 3 m length."),
    price: 1200,
    tags: ["conduit"],
    variants: [
      { size: "20 mm", stock: 600 },
      { size: "25 mm", price: 1800, stock: 380 },
      { size: "32 mm", price: 2900, stock: 120 },
    ],
    specs: { material: "Rigid PVC", standard: "BS EN 61386" },
  },
  {
    slug: "pvc-insulation-tape-10-pack",
    category: "conduits-accessories",
    title: en("PVC insulation tape, pack of 10"),
    description: en("Flame-retardant PVC electrical tape, 19 mm wide and 10 m per roll. Ten rolls per pack."),
    price: 4500,
    tags: ["tape"],
    variants: [
      { size: "Pack of 10", ...BLACK, stock: 90 },
      { size: "Pack of 10", color: "Assorted", color_hex: "#c8201f", stock: 60 },
    ],
    specs: { voltage: "Rated to 600 V", material: "PVC" },
  },
];

// Brands the store sells (Products → Collections): one automatic collection per brand, holding the
// products tagged with the brand's slug, with the brand's logo as its picture. `products` are the
// sample products shown under the brand until the owner tags real stock.
export const BRANDS = [
  {
    slug: "schneider-electric",
    name: "Schneider Electric",
    products: ["mcb-single-pole", "13a-double-switched-socket"],
  },
  { slug: "legrand", name: "Legrand", products: ["plate-light-switch", "extension-board-4-way"] },
  { slug: "abb", name: "ABB", products: ["rccb-2-pole-30ma"] },
  { slug: "hager", name: "Hager", products: ["consumer-unit-metal"] },
  { slug: "philips", name: "Philips", products: ["led-bulb", "led-panel-light-round"] },
  { slug: "osram", name: "Osram", products: ["led-floodlight-ip65"] },
  { slug: "jinko-solar", name: "Jinko Solar", products: ["solar-panel-mono-550w"] },
  {
    slug: "tropical-cable",
    name: "Tropical Cable",
    products: ["single-core-copper-cable-100m", "twin-and-earth-cable-50m"],
  },
  { slug: "fluke", name: "Fluke", products: ["digital-multimeter"] },
  { slug: "stanley", name: "Stanley", products: ["insulated-screwdriver-set", "pvc-insulation-tape-10-pack"] },
  { slug: "dewalt", name: "DeWalt", products: ["insulated-screwdriver-set"] },
  { slug: "bosch", name: "Bosch", products: ["insulated-screwdriver-set", "digital-multimeter"] },
];

// Which product photo stands for each category.
const CATEGORY_PHOTOS = {
  "cables-wires": "single-core-copper-cable-100m",
  "switches-sockets": "13a-double-switched-socket",
  lighting: "led-bulb",
  "circuit-protection": "mcb-single-pole",
  "solar-inverters": "solar-panel-mono-550w",
  "fans-cooling": "ceiling-fan-56-inch",
  "tools-testers": "digital-multimeter",
  "conduits-accessories": "pvc-conduit-pipe-3m",
};

// The content kit (content/README.md): product photos and brand logos and category photos. null = no such file.
const CONTENT = new URL("../content/", import.meta.url);

async function contentImage(folder, name, extension = "png") {
  const filename = `${name}.${extension}`;
  try {
    const bytes = await readFile(new URL(`${folder}/${filename}`, CONTENT));
    return new File([bytes], filename, { type: `image/${extension}` });
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

// Demo photos for the public template demo (scripts/demo.mjs): scripts/demo-assets/<name>.webp.
const ASSETS = new URL("./demo-assets/", import.meta.url);

export async function demoAsset(name) {
  const bytes = await readFile(new URL(name, ASSETS));
  return new File([bytes], name, { type: "image/webp" });
}

// Safe to re-run: existing slugs are skipped, and pictures are only added where there are none.
// Returns { category_ids, created, images, brands, tagged }.
export async function seedCatalog(backend) {
  let images = 0;
  const category_ids = {};
  for (const category of CATEGORIES) {
    const category_id = await backend.upsertCategory(category);
    category_ids[category.slug] = category_id;
    if (typeof backend.setCategoryImage === "function") {
      const photo =
        (await contentImage("category-photos", category.slug, "webp")) ??
        (await contentImage("product-photos", CATEGORY_PHOTOS[category.slug]));
      if (photo && (await backend.setCategoryImage(category_id, photo))) images++;
    }
  }

  // Specification fields (SQL backends; on PocketBase add them in Settings → Custom data).
  const has_specs = typeof backend.upsertMetafieldDefinition === "function";
  if (has_specs) {
    for (const [position, field] of SPEC_FIELDS.entries()) {
      await backend.upsertMetafieldDefinition({ owner: "product", position, is_storefront: true, ...field });
    }
  }

  let created = 0;
  const product_ids = {};
  for (const product of PRODUCTS) {
    const { variants, specs, category, ...fields } = product;
    const { id, is_new } = await backend.upsertProduct({
      ...fields,
      category_id: category_ids[category],
      status: "active",
    });
    product_ids[product.slug] = id;
    if (is_new) {
      for (const [sort_order, variant] of variants.entries()) {
        const { size, color = "", color_hex = "", price = 0, stock = 0 } = variant;
        const sku = `${product.slug}-${size}-${color}`
          .toUpperCase()
          .replace(/²/g, "2")
          .replace(/[^A-Z0-9]+/g, "-")
          .replace(/-+$/, "");
        await backend.upsertVariant({
          product_id: id,
          sku,
          size,
          color,
          color_hex,
          price_override: price,
          stock,
          sort_order,
        });
      }
      if (has_specs && specs) {
        const values = Object.fromEntries(Object.entries(specs).map(([key, value]) => [key, { en: value }]));
        await backend.setMetafieldValues({ owner: "product", owner_key: id, data: values });
      }
      created++;
    }
    if (!(await backend.productHasImages(id))) {
      const photo = await contentImage("product-photos", product.slug);
      if (photo) {
        await backend.addProductImage(id, photo);
        images++;
      }
    }
  }

  // Brand collections (SQL backends; on PocketBase create them in Products → Collections).
  let brands = 0;
  let tagged = 0;
  if (typeof backend.upsertCollection === "function") {
    // Sample products get their brands' tags once: a product that already has a brand tag is the
    // owner's to manage.
    const brand_slugs = BRANDS.map((brand) => brand.slug);
    for (const product of PRODUCTS) {
      const tags = BRANDS.filter((brand) => brand.products.includes(product.slug)).map((brand) => brand.slug);
      if (tags.length > 0 && (await backend.addProductTags(product_ids[product.slug], tags, brand_slugs))) tagged++;
    }
    for (const [sort_order, brand] of BRANDS.entries()) {
      const existing = await backend.findCollection(brand.slug);
      if (existing?.image_url) continue;
      const logo = await contentImage("brand-logos", brand.slug);
      const image_url = logo
        ? await backend.uploadMedia(new File([logo], `${brand.slug}-logo.png`, { type: logo.type }))
        : "";
      await backend.upsertCollection({
        slug: brand.slug,
        title: { en: brand.name },
        image_url,
        rules: { match: "all", conditions: [{ field: "tag", operator: "is", value: brand.slug }] },
        sort_order,
      });
      if (!existing) brands++;
    }
  }

  return { category_ids, created, images, brands, tagged };
}
