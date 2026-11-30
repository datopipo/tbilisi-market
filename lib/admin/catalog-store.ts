import { blobStore } from "@/lib/blobs";
import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { PRODUCTS } from "@/lib/products";
import { getNode } from "@/lib/taxonomy";
import type { Product } from "@/lib/types";
import { withTimeout } from "@/lib/with-timeout";

export type CatalogDocument = { products: Product[]; updatedAt: string | null };
const localFile = path.join(process.env.COMMERCE_LOCAL_DATA_DIR || path.join(process.cwd(), ".local-data"), "admin-catalog.json");
const seed: CatalogDocument = { products: PRODUCTS, updatedAt: null };
const isLocal = () => (process.env.NODE_ENV === "development" || process.env.TM_LOCAL_STAGING === "1") && !process.env.NETLIFY;
const store = () => blobStore("tbilisi-admin-catalog");
const hash = (text: string) => createHash("sha256").update(text).digest("hex");

export async function readCatalog() {
  if (isLocal()) {
    try {
      const raw = await readFile(localFile, "utf8");
      return { document: JSON.parse(raw) as CatalogDocument, revision: hash(raw), storage: "Local JSON" };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      return { document: seed, revision: "new", storage: "Local JSON" };
    }
  }
  const result = await withTimeout(store().getWithMetadata("catalog.json", { type: "json" }), 12000, "Catalog storage read");
  return { document: (result?.data ?? seed) as CatalogDocument, revision: result?.etag ?? "new", storage: "Netlify Blobs" };
}

// Serialise local writes; hosted writes use atomic ETag conditions.
let queue: Promise<unknown> = Promise.resolve();
export async function writeCatalog(document: CatalogDocument, revision: string): Promise<boolean> {
  if (isLocal()) {
    const task = queue.then(async () => {
      if ((await readCatalog()).revision !== revision) return false;
      await mkdir(path.dirname(localFile), { recursive: true });
      await writeFile(`${localFile}.tmp`, JSON.stringify(document), { mode: 0o600 });
      await rename(`${localFile}.tmp`, localFile);
      return true;
    });
    queue = task.catch(() => undefined);
    return task;
  }
  const result = await withTimeout(store().setJSON("catalog.json", document,
    revision === "new" ? { onlyIfNew: true } : { onlyIfMatch: revision }), 12000, "Catalog storage write");
  return result.modified;
}

export function editedProduct(input: unknown, previous: Product): Product {
  if (!input || typeof input !== "object") throw new Error("Product fields are required.");
  const p = input as Record<string, unknown>;
  const text = (key: string, max = 200) => {
    const value = p[key];
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) throw new Error(`Check ${key}.`);
    return value.trim();
  };
  const price = p.price;
  const stock = p.stock;
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 || price > 10000000) throw new Error("Price must be between 0.01 and 10,000,000 GEL.");
  if (typeof stock !== "number" || !Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) throw new Error("Stock must be a whole number between 0 and 1,000,000.");
  const category = text("category");
  if (!getNode(category)) throw new Error("Choose a valid category.");
  const oldPrice = p.oldPrice;
  if (oldPrice !== null && (typeof oldPrice !== "number" || !Number.isFinite(oldPrice) || oldPrice <= price || oldPrice > 10000000)) throw new Error("Original price must be higher than the selling price, or blank.");
  return { ...previous, name: { en: text("nameEn"), ka: text("nameKa") }, brand: text("brand"), category,
    price: Math.round(price * 100) / 100, stock,
    oldPrice: oldPrice === null ? undefined : Math.round((oldPrice as number) * 100) / 100,
    tags: [...(previous.tags ?? []).filter(t => t !== "deal"), ...(oldPrice === null ? [] : ["deal" as const])],
  };
}
