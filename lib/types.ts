export type Lang = "ka" | "en";

/** A string available in both supported languages. */
export type Localized = { ka: string; en: string };

/** Any node id from data/taxonomy.json, e.g. "smartphones" or "computers". */
export type CategoryId = string;

export type Category = {
  id: CategoryId;
  name: Localized;
  tagline: Localized;
  image: string;
  /** Tailwind background class for the tile tint. */
  tint: string;
};

export type VariantOption = {
  id: string;
  label: Localized;
  /** Optional swatch colour for colour variants. */
  swatch?: string;
  /** Price difference against the base price, in lari. */
  priceDelta?: number;
  inStock?: boolean;
};

export type VariantGroup = {
  id: string;
  name: Localized;
  options: VariantOption[];
};

export type Product = {
  id: string;
  slug: string;
  name: Localized;
  brand: string;
  category: CategoryId;
  description: Localized;
  /** Current price in lari. */
  price: number;
  /** Price before discount, in lari. */
  oldPrice?: number;
  /** Demo rating, 0–5. Imported products have none until real reviews exist. */
  rating?: number;
  /** Demo review count. */
  reviewCount?: number;
  stock: number;
  image: string;
  images?: string[];
  variants?: VariantGroup[];
  tags?: ("deal" | "popular" | "new")[];
  /** Shown with the "Made in Georgia" badge (country of manufacture is Georgia). */
  madeInGeorgia?: boolean;
  sellerId?: string;
  sku?: string;
  barcode?: string;
  warrantyMonths?: number;
  /** "import" for products loaded from data/catalog.json. */
  source?: "demo" | "import";
  /** Fastest dispatch: "today" ships same day in Tbilisi. */
  dispatch: "today" | "tomorrow";
  specs?: { label: Localized; value: Localized }[];
};

export type CartItem = {
  /** Unique per product + variant combination. */
  key: string;
  productId: string;
  quantity: number;
  /** Selected option id per variant group id. */
  variant?: Record<string, string>;
};

export type District = {
  id: string;
  name: Localized;
  /** Delivery fee in lari (demo value). */
  fee: number;
  /** Same-day delivery window shown to the customer (demo value). */
  window: Localized;
  /** Whether same-day delivery is available. */
  sameDay: boolean;
};
