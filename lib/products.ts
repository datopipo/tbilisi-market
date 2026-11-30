import catalog from "@/data/catalog.json";
import { unsplash } from "./categories";
import { ancestors } from "./taxonomy";
import type { Product, VariantGroup } from "./types";

/*
 * DEMO CATALOG — hand-written sample products, filed into the category tree.
 * Prices are illustrative. Ratings and review counts are DEMO DATA, not real customer reviews.
 */

const colors = (...opts: [string, string, string, string][]): VariantGroup => ({
  id: "color",
  name: { ka: "ფერი", en: "Colour" },
  options: opts.map(([id, ka, en, swatch]) => ({ id, label: { ka, en }, swatch })),
});

const sizes = (list: string[], outOfStock: string[] = []): VariantGroup => ({
  id: "size",
  name: { ka: "ზომა", en: "Size" },
  options: list.map((s) => ({ id: s, label: { ka: s, en: s }, inStock: !outOfStock.includes(s) })),
});

const DEMO_PRODUCTS: Product[] = [
  // ───────────── Phones, computers, audio ─────────────
  {
    id: "p01", slug: "iphone-15-128gb", brand: "Apple", category: "smartphones",
    name: { ka: "iPhone 15, 128 GB", en: "iPhone 15, 128 GB" },
    description: {
      ka: "6.1-ინჩიანი Super Retina ეკრანი, 48 მეგაპიქსელიანი კამერა და USB-C. ოფიციალური გარანტია 1 წელი.",
      en: "6.1-inch Super Retina display, 48 MP camera and USB-C. 1-year official warranty.",
    },
    price: 2899, oldPrice: 3199, rating: 4.8, reviewCount: 214, stock: 12, dispatch: "today",
    image: unsplash("1511707171634-5f897ff02aa9"),
    tags: ["deal", "popular"],
    variants: [
      colors(["black", "შავი", "Black", "#1f2024"], ["blue", "ცისფერი", "Blue", "#cfdbe6"], ["pink", "ვარდისფერი", "Pink", "#f1d6d8"]),
      { id: "storage", name: { ka: "მეხსიერება", en: "Storage" }, options: [
        { id: "128", label: { ka: "128 GB", en: "128 GB" } },
        { id: "256", label: { ka: "256 GB", en: "256 GB" }, priceDelta: 400 },
      ] },
    ],
  },
  {
    id: "p02", slug: "sony-wh-1000xm5", brand: "Sony", category: "headphones",
    name: { ka: "Sony WH-1000XM5 უსადენო ყურსასმენი", en: "Sony WH-1000XM5 Wireless Headphones" },
    description: {
      ka: "ხმაურის აქტიური ჩახშობა, 30 საათი ბატარეა და მსუბუქი, კომფორტული დიზაინი გრძელი მგზავრობისთვის.",
      en: "Active noise cancelling, 30-hour battery and a light, comfortable fit for long trips.",
    },
    price: 1049, oldPrice: 1299, rating: 4.7, reviewCount: 168, stock: 8, dispatch: "today",
    image: unsplash("1505740420928-5e560c06d30e"),
    tags: ["deal", "popular"],
    variants: [colors(["black", "შავი", "Black", "#222"], ["silver", "ვერცხლისფერი", "Silver", "#d9d6cf"])],
  },
  {
    id: "p03", slug: "macbook-air-13-m3", brand: "Apple", category: "laptops",
    name: { ka: "MacBook Air 13\", M3, 8/256 GB", en: "MacBook Air 13\", M3, 8/256 GB" },
    description: {
      ka: "უხმო, მსუბუქი ლეპტოპი 18 საათამდე ბატარეით. იდეალურია სწავლისა და სამუშაოსთვის.",
      en: "A silent, lightweight laptop with up to 18 hours of battery. Ideal for study and work.",
    },
    price: 3799, rating: 4.9, reviewCount: 97, stock: 5, dispatch: "today",
    image: unsplash("1517336714731-489689fd1ca8"),
    tags: ["popular"],
  },
  {
    id: "p04", slug: "galaxy-watch-6", brand: "Samsung", category: "smartwatches",
    name: { ka: "Samsung Galaxy Watch6, 44 მმ", en: "Samsung Galaxy Watch6, 44 mm" },
    description: {
      ka: "ძილის, პულსისა და ვარჯიშის მონიტორინგი, Sapphire მინა და 40 საათამდე ბატარეა.",
      en: "Sleep, heart-rate and workout tracking, sapphire glass and up to 40 hours of battery.",
    },
    price: 699, oldPrice: 849, rating: 4.5, reviewCount: 73, stock: 15, dispatch: "today",
    image: unsplash("1546868871-7041f2a55e12"),
    tags: ["deal"],
  },
  {
    id: "p05", slug: "jbl-flip-6", brand: "JBL", category: "speakers-audio",
    name: { ka: "JBL Flip 6 პორტატული დინამიკი", en: "JBL Flip 6 Portable Speaker" },
    description: {
      ka: "წყალგამძლე (IP67), მძლავრი ბასი და 12 საათი უწყვეტი მუსიკა — წაიღეთ ლისის ტბაზეც.",
      en: "Waterproof (IP67), punchy bass and 12 hours of play — take it to Lisi Lake.",
    },
    price: 349, oldPrice: 399, rating: 4.6, reviewCount: 241, stock: 30, dispatch: "today",
    image: unsplash("1608043152269-423dbba4e7e1"),
    tags: ["popular"],
    variants: [colors(["black", "შავი", "Black", "#1d1d1d"], ["red", "წითელი", "Red", "#b3262f"], ["teal", "ზურმუხტისფერი", "Teal", "#1f7a74"])],
  },
  {
    id: "p07", slug: "delonghi-espresso", brand: "De'Longhi", category: "coffee-machines",
    name: { ka: "De'Longhi Dedica ესპრესოს აპარატი", en: "De'Longhi Dedica Espresso Machine" },
    description: {
      ka: "15 ბარი წნევა, რძის ქაფის მილი და ვიწრო კორპუსი, რომელიც პატარა სამზარეულოშიც ეტევა.",
      en: "15-bar pressure, milk frother and a slim body that fits even a small kitchen.",
    },
    price: 899, oldPrice: 1099, rating: 4.6, reviewCount: 122, stock: 9, dispatch: "today",
    image: unsplash("1495474472287-4d71bcdd2085"),
    tags: ["deal", "popular"],
  },
  {
    id: "p08", madeInGeorgia: true, slug: "georgian-ceramic-mugs", brand: "Tbilisi Clay", category: "kitchen-accessories",
    name: { ka: "ხელნაკეთი კერამიკული ფინჯნები, 4 ცალი", en: "Handmade Ceramic Mugs, set of 4" },
    description: {
      ka: "თბილისელი ოსტატების მიერ გამომწვარი, მქრქალი ჭიქური. ყოველი ფინჯანი უნიკალურია.",
      en: "Kiln-fired by Tbilisi artisans with a matte glaze. Every mug is one of a kind.",
    },
    price: 89, rating: 4.9, reviewCount: 56, stock: 14, dispatch: "today",
    image: unsplash("1514228742587-6b1558fcca3d"),
    tags: ["new", "popular"],
  },
  {
    id: "p09", slug: "cast-iron-skillet", brand: "Lodge", category: "kitchen-accessories",
    name: { ka: "თუჯის ტაფა, 26 სმ", en: "Cast Iron Skillet, 26 cm" },
    description: {
      ka: "იდეალურია მწვადისთვის, ოჯახურისა და ხაჭაპურისთვის. ემსახურება თაობებს.",
      en: "Perfect for mtsvadi, ojakhuri and khachapuri. Built to last for generations.",
    },
    price: 159, rating: 4.8, reviewCount: 88, stock: 22, dispatch: "today",
    image: unsplash("1556911220-bff31c812dba"),
  },
  {
    id: "p10", slug: "linen-bedding-set", brand: "Casa Linen", category: "home-decor",
    name: { ka: "სელის თეთრეულის ნაკრები, ორადგილიანი", en: "Linen Bedding Set, Double" },
    description: {
      ka: "100% რეცხილი სელი — სუნთქავს ზაფხულში და ათბობს ზამთარში. მოიცავს ზეწარს და 2 ბალიშისპირს.",
      en: "100% washed linen — breathable in summer, cosy in winter. Includes duvet cover and 2 pillowcases.",
    },
    price: 239, oldPrice: 299, rating: 4.7, reviewCount: 64, stock: 11, dispatch: "tomorrow",
    image: unsplash("1522771739844-6a9f6d5f14af"),
    tags: ["deal"],
    variants: [colors(["sand", "ქვიშისფერი", "Sand", "#d8c9b1"], ["white", "თეთრი", "White", "#f5f3ee"], ["sage", "ზეთისხილისფერი", "Sage", "#a7b39b"])],
  },
  {
    id: "p11", slug: "oak-lounge-chair", brand: "Nordhaus", category: "armchairs",
    name: { ka: "მუხის სავარძელი", en: "Oak Lounge Chair" },
    description: {
      ka: "მასიური მუხის ჩარჩო და რბილი ქსოვილის საჯდომი. აწყობა 10 წუთში.",
      en: "Solid oak frame with a soft fabric seat. Assembles in 10 minutes.",
    },
    price: 649, rating: 4.4, reviewCount: 21, stock: 4, dispatch: "tomorrow",
    image: unsplash("1503602642458-232111445657"),
  },
  // ───────────── Beauty ─────────────
  {
    id: "p12", slug: "iveri-eau-de-parfum", brand: "Maison Iveri", category: "personal-hygiene",
    name: { ka: "Iveri Eau de Parfum, 50 მლ", en: "Iveri Eau de Parfum, 50 ml" },
    description: {
      ka: "ლეღვის, თეთრი ჩაისა და კედრის ნოტები. ქართული ბრენდი, დამზადებული საფრანგეთში.",
      en: "Notes of fig, white tea and cedar. A Georgian brand, made in France.",
    },
    price: 189, rating: 4.6, reviewCount: 47, stock: 18, dispatch: "today",
    image: unsplash("1541643600914-78b084683601"),
    tags: ["new"],
  },
  {
    id: "p13", slug: "niacinamide-serum", brand: "The Ordinary", category: "skincare",
    name: { ka: "ნიაცინამიდის შრატი 10% + თუთია 1%, 30 მლ", en: "Niacinamide 10% + Zinc 1% Serum, 30 ml" },
    description: {
      ka: "ამცირებს ფორებს და აბალანსებს კანის ცხიმიანობას. შესაფერისია ყოველდღიური გამოყენებისთვის.",
      en: "Refines pores and balances oily skin. Suitable for daily use.",
    },
    price: 39, oldPrice: 45, rating: 4.5, reviewCount: 312, stock: 60, dispatch: "today",
    image: unsplash("1620916566398-39f1143ab7be"),
    tags: ["popular"],
  },
  {
    id: "p14", slug: "cicaplast-balm", brand: "La Roche-Posay", category: "skincare",
    name: { ka: "Cicaplast Baume B5+, 40 მლ", en: "Cicaplast Baume B5+, 40 ml" },
    description: {
      ka: "აღმდგენი ბალზამი მშრალი და გაღიზიანებული კანისთვის. აფთიაქის ხარისხი.",
      en: "Repairing balm for dry, irritated skin. Pharmacy-grade care.",
    },
    price: 52, rating: 4.8, reviewCount: 189, stock: 40, dispatch: "today",
    image: unsplash("1556228578-8c89e6adf883"),
    tags: ["popular"],
  },
  {
    id: "p15", slug: "eyeshadow-palette-nude", brand: "Lumière", category: "beauty-care",
    name: { ka: "ჩრდილების პალიტრა, 12 ფერი", en: "Eyeshadow Palette, 12 shades" },
    description: {
      ka: "თბილი ნიუდ და ბრინჯაოს ტონები, მქრქალი და მბზინავი ტექსტურით.",
      en: "Warm nude and bronze tones in matte and shimmer finishes.",
    },
    price: 79, oldPrice: 99, rating: 4.3, reviewCount: 58, stock: 25, dispatch: "today",
    image: unsplash("1596462502278-27bfdc403348"),
    tags: ["deal"],
  },
  {
    id: "p22", slug: "lego-classic-box", brand: "LEGO", category: "toys",
    name: { ka: "LEGO Classic კრეატიული ყუთი", en: "LEGO Classic Creative Box" },
    description: {
      ka: "790 დეტალი 35 ფერში — უსასრულო იდეები 4+ ასაკის ბავშვებისთვის.",
      en: "790 pieces in 35 colours — endless ideas for ages 4+.",
    },
    price: 169, oldPrice: 199, rating: 4.9, reviewCount: 156, stock: 19, dispatch: "today",
    image: unsplash("1587654780291-39c9404d746b"),
    tags: ["deal", "popular"],
  },
  {
    id: "p23", slug: "plush-teddy-bear", brand: "Dato & Nino", category: "toys",
    name: { ka: "რბილი სათამაშო დათუნია, 40 სმ", en: "Plush Teddy Bear, 40 cm" },
    description: {
      ka: "ჰიპოალერგიული შიგთავსი, რეცხვა შესაძლებელია სარეცხ მანქანაში.",
      en: "Hypoallergenic filling, machine washable.",
    },
    price: 45, rating: 4.8, reviewCount: 64, stock: 35, dispatch: "today",
    image: unsplash("1559454403-b8fb88521f11"),
  },
  {
    id: "p24", slug: "wooden-train-set", brand: "Woodland", category: "toys",
    name: { ka: "ხის მატარებლის ნაკრები", en: "Wooden Train Set" },
    description: {
      ka: "ბუნებრივი წიფელი, არატოქსიკური საღებავი, 32 დეტალი და ხიდი.",
      en: "Natural beech, non-toxic paint, 32 pieces and a bridge.",
    },
    price: 89, rating: 4.6, reviewCount: 22, stock: 8, dispatch: "tomorrow",
    image: unsplash("1596461404969-9ae70f2830c1"),
    tags: ["new"],
  },
  {
    id: "p25", madeInGeorgia: true, slug: "family-board-game", brand: "Tamashi", category: "toys",
    name: { ka: "საოჯახო სამაგიდო თამაში „მოგზაურობა საქართველოში“", en: "Family Board Game “Journey Through Georgia”" },
    description: {
      ka: "2–6 მოთამაშე, 8+ ასაკი. იმოგზაურეთ ბათუმიდან თუშეთამდე და შეაგროვეთ ბარათები.",
      en: "2–6 players, ages 8+. Travel from Batumi to Tusheti collecting cards.",
    },
    price: 69, rating: 4.7, reviewCount: 45, stock: 0, dispatch: "tomorrow",
    image: unsplash("1610890716171-6b1bb98ffd09"),
  },
  // ───────────── Sports ─────────────
  {
    id: "p26", slug: "running-shoes-red", brand: "Nike", category: "fitness",
    name: { ka: "სარბენი ფეხსაცმელი Air Zoom", en: "Air Zoom Running Shoes" },
    description: {
      ka: "მსუბუქი ქსოვილის ზედაპირი და რეაქტიული ძირი — ვაკის პარკის დილის სირბილისთვის.",
      en: "Light mesh upper and a responsive sole — for morning runs in Vake Park.",
    },
    price: 349, oldPrice: 429, rating: 4.6, reviewCount: 118, stock: 14, dispatch: "today",
    image: unsplash("1542291026-7eec264c27ff"),
    tags: ["deal", "popular"],
    variants: [sizes(["39", "40", "41", "42", "43", "44", "45"], ["45"])],
  },
  {
    id: "p27", slug: "adjustable-dumbbells", brand: "IronFit", category: "fitness",
    name: { ka: "რეგულირებადი ჰანტელები, 2 × 10 კგ", en: "Adjustable Dumbbells, 2 × 10 kg" },
    description: {
      ka: "სწრაფი ჩამკეტი და ანტისრიალა სახელური — სრული სავარჯიშო დარბაზი სახლში.",
      en: "Quick-lock collars and anti-slip grips — a home gym in a box.",
    },
    price: 199, rating: 4.5, reviewCount: 52, stock: 12, dispatch: "today",
    image: unsplash("1583454110551-21f2fa2afe61"),
  },
  {
    id: "p28", slug: "mountain-bike-29", brand: "Trek", category: "bikes",
    name: { ka: "მთის ველოსიპედი, 29\"", en: "Mountain Bike, 29\"" },
    description: {
      ka: "ალუმინის ჩარჩო, ჰიდრავლიკური მუხრუჭები და 2×9 გადაცემა — მზადაა მთაწმინდის აღმართებისთვის.",
      en: "Aluminium frame, hydraulic brakes and 2×9 gearing — ready for Mtatsminda climbs.",
    },
    price: 1899, oldPrice: 2199, rating: 4.7, reviewCount: 31, stock: 4, dispatch: "tomorrow",
    image: unsplash("1576435728678-68d0fbf94e91"),
    tags: ["deal"],
    variants: [sizes(["M", "L", "XL"])],
  },
  {
    id: "p29", slug: "camping-tent-3p", brand: "Kazbegi Outdoor", category: "outdoor",
    name: { ka: "სამადგილიანი კარავი", en: "3-Person Camping Tent" },
    description: {
      ka: "ქარგამძლე, წყალგაუმტარი (3000 მმ) და მხოლოდ 2.8 კგ. იდეალურია ყაზბეგისა და თუშეთისთვის.",
      en: "Windproof, waterproof (3000 mm) and just 2.8 kg. Ideal for Kazbegi and Tusheti.",
    },
    price: 459, rating: 4.8, reviewCount: 39, stock: 9, dispatch: "today",
    image: unsplash("1504280390367-361c6d9f38f4"),
    tags: ["popular"],
  },
  {
    id: "p30", slug: "yoga-mat-cork", brand: "Asana", category: "fitness",
    name: { ka: "კორპის იოგის ხალიჩა, 6 მმ", en: "Cork Yoga Mat, 6 mm" },
    description: {
      ka: "ბუნებრივი კორპი და კაუჩუკი, არ სრიალებს და არ იწოვს სუნს.",
      en: "Natural cork and rubber — non-slip and odour-resistant.",
    },
    price: 119, oldPrice: 139, rating: 4.6, reviewCount: 27, stock: 18, dispatch: "today",
    image: unsplash("1601925260368-ae2f83cf8b7f"),
  },
  // ───────────── Groceries ─────────────
];

/** Products from the last import run (data/catalog.json, written by scripts/import-products.mjs). */
const IMPORTED: Product[] = (catalog.products as unknown as Product[]).map((p) => ({
  ...p,
  source: "import",
  tags: [...(p.oldPrice && p.oldPrice > p.price ? (["deal"] as const) : []), "new"],
}));

/** Demo products plus imported ones. An imported SKU never collides with demo ids. */
export const PRODUCTS: Product[] = [...DEMO_PRODUCTS.map((p) => ({ ...p, source: "demo" as const })), ...IMPORTED];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

/**
 * Photos for the gallery. Imported products bring their own; demo products get
 * close-up crops of the same photo so the gallery can be tried out.
 */
export function productImages(p: Product): string[] {
  if (p.images?.length) return p.images;
  if (!p.image.includes("images.unsplash.com")) return [p.image];
  const base = p.image.replace(/&fit=crop.*$/, "");
  return [
    p.image,
    `${base}&fit=crop&crop=focalpoint&fp-x=0.5&fp-y=0.5&fp-z=1.6&w=800&q=80`,
    `${base}&fit=crop&crop=focalpoint&fp-x=0.35&fp-y=0.6&fp-z=2.2&w=800&q=80`,
  ];
}

/** Products in the same category (then the same top-level category), best first. */
export function relatedProducts(p: Product, limit = 10): Product[] {
  const same = PRODUCTS.filter((x) => x.id !== p.id && x.category === p.category);
  const top = ancestors(p.category)[0]?.id;
  const near = PRODUCTS.filter((x) => x.id !== p.id && x.category !== p.category && top && ancestors(x.category)[0]?.id === top);
  return [...same, ...near].filter((x) => x.stock > 0).slice(0, limit);
}

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

/** Final unit price including variant price deltas. */
export function unitPrice(product: Product, variant?: Record<string, string>): number {
  if (!variant || !product.variants) return product.price;
  return product.variants.reduce((sum, group) => {
    const opt = group.options.find((o) => o.id === variant[group.id]);
    return sum + (opt?.priceDelta ?? 0);
  }, product.price);
}

export function defaultVariant(product: Product): Record<string, string> | undefined {
  if (!product.variants) return undefined;
  return Object.fromEntries(
    product.variants.map((g) => [g.id, (g.options.find((o) => o.inStock !== false) ?? g.options[0]).id]),
  );
}


/** Lowercase search across both languages, brand and category. */
export function searchProducts(query: string, limit?: number): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  // Georgian nouns inflect at the end (ყავა → ყავის), so also match the stem
  // without a final vowel; English plurals get the same treatment (shoes → shoe).
  const terms = q.split(/\s+/).map((t) => (t.length >= 4 ? t.replace(/[აეიოუ]$|s$/, "") : t));
  const scored = PRODUCTS.map((p) => {
    const hay = `${p.name.ka} ${p.name.en} ${p.brand} ${ancestors(p.category).map((n) => `${n.name.ka} ${n.name.en}`).join(" ")} ${p.description.ka} ${p.description.en}`.toLowerCase();
    const title = `${p.name.ka} ${p.name.en} ${p.brand}`.toLowerCase();
    let score = 0;
    for (const t of terms) {
      if (!hay.includes(t)) return { p, score: -1 };
      score += title.includes(t) ? 3 : 1;
    }
    return { p, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.p);
  return limit ? scored.slice(0, limit) : scored;
}

/** The fields of a product that the admin catalog can change; served by /api/catalog. */
export type CatalogPatch = Pick<Product, "id" | "name" | "brand" | "category" | "price" | "stock" | "tags"> & { oldPrice: number | null };

/**
 * Applies the live catalog (admin edits, available stock) to the shared product list in this
 * browser, so the storefront shows the same prices and stock that checkout validates against.
 * Returns true when anything changed.
 */
export function applyCatalog(patches: CatalogPatch[]): boolean {
  let changed = false;
  for (const patch of patches) {
    const p = PRODUCTS.find((x) => x.id === patch.id);
    if (!p) continue;
    const oldPrice = patch.oldPrice ?? undefined;
    if (p.price !== patch.price || p.stock !== patch.stock || p.oldPrice !== oldPrice || p.brand !== patch.brand || p.category !== patch.category
      || p.name.ka !== patch.name.ka || p.name.en !== patch.name.en || (p.tags ?? []).join() !== (patch.tags ?? []).join()) {
      Object.assign(p, { price: patch.price, stock: patch.stock, oldPrice, brand: patch.brand, category: patch.category, name: patch.name, tags: patch.tags });
      changed = true;
    }
  }
  return changed;
}
