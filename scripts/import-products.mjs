#!/usr/bin/env node
/**
 * Tbilisi Market product importer.
 *
 *   node scripts/import-products.mjs <file.xlsx|file.csv> [--sheet "პროდუქტები"] [--out data/catalog.json] [--strict] [--append]
 *
 * Reads a product sheet in the Spilo / Tbilisi Market import format (25 columns; row 1 Georgian
 * labels, row 2 machine keys such as product_title and retail_price), validates every row, files
 * each product into the category tree in data/taxonomy.json and writes:
 *   - data/catalog.json        products the storefront shows (valid rows only)
 *   - data/import-report.md    every error and warning with its Excel row number
 *   - data/import-report.json  the same, for tools
 *
 * Purchase (cost) prices are checked but never written to catalog.json, which ships to browsers.
 * Rows with errors are skipped; --strict exits with code 1 if any row has an error.
 * --append keeps products already in the output catalog and updates them by SKU.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { readSheet, sheetNames } from "./lib/xlsx.mjs";
import { parseCsv } from "./lib/csv.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const input = args.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--sheet", "--out"].includes(args[i - 1])));
if (!input) {
  console.error("Usage: node scripts/import-products.mjs <file.xlsx|file.csv> [--sheet name] [--out data/catalog.json] [--strict] [--append]");
  process.exit(2);
}
const outPath = resolve(ROOT, opt("out", "data/catalog.json"));
const reportBase = resolve(dirname(outPath), "import-report");
mkdirSync(dirname(outPath), { recursive: true });

// ── Reference data ───────────────────────────────────────────────────────────
const taxonomy = JSON.parse(readFileSync(resolve(ROOT, "data/taxonomy.json"), "utf8"));
const legacy = JSON.parse(readFileSync(resolve(ROOT, "data/legacy-category-map.json"), "utf8")).paths;
const NODES = taxonomy.nodes;
const byId = new Map(NODES.map((n) => [n.id, n]));
const norm = (s) => String(s ?? "").normalize("NFC").replace(/[‐-―]/g, "-").replace(/\s*[›>\/|]\s*/g, " › ").replace(/\s+/g, " ").trim().toLowerCase();
const byPath = new Map();
for (const n of NODES) {
  byPath.set(norm(n.path.ka), n);
  byPath.set(norm(n.path.en), n);
  byPath.set(norm(n.id), n);
}
const legacyByPath = new Map(Object.entries(legacy).map(([k, v]) => [norm(k), { ...v, path: k }]));
const nameCount = new Map();
for (const n of NODES) for (const nm of [n.name.ka, n.name.en]) nameCount.set(norm(nm), [...(nameCount.get(norm(nm)) ?? []), n]);

// Columns: machine key -> Georgian label (template row 1)
const COLUMNS = {
  product_category: "კატეგორია", shop_sku: "SKU", product_title: "პროდუქტის დასახელება", product_image: "მთავარი ფოტო",
  product_description: "პროდუქტის აღწერა", barcode: "ბარკოდი", model_number: "მოდელის ნომერი", product_image_1: "ფოტო - 1",
  product_image_2: "ფოტო - 2", product_image_3: "ფოტო - 3", product_image_4: "ფოტო - 4", brand: "ბრენდი", color: "ფერი",
  model: "მოდელი", number_of_speeds: "სიჩქარეების რაოდენობა", size: "ფიზიკური ზომა", package_contents: "კომპლექტაცია",
  weight: "ფიზიკური წონა", height: "სიმაღლე", country_of_manufacture: "მწარმოებელი ქვეყანა", purchase_price: "ასაღები ფასი",
  retail_price: "გასაყიდი ფასი", discount_price: "ფასდაკლებული ფასი", warranty_months: "გარანტია (თვე)", stock: "მარაგი",
  title_en: "დასახელება (EN)", description_en: "აღწერა (EN)",
};
const LABEL_TO_KEY = new Map(Object.entries(COLUMNS).map(([k, v]) => [norm(v), k]));
const WARRANTY = [0, 3, 6, 12, 24, 36];
const SPEC_LABELS = {
  color: { ka: "ფერი", en: "Colour" }, model: { ka: "მოდელი", en: "Model" }, model_number: { ka: "მოდელის ნომერი", en: "Model number" },
  number_of_speeds: { ka: "სიჩქარეების რაოდენობა", en: "Speeds" }, size: { ka: "ზომა", en: "Dimensions" },
  package_contents: { ka: "კომპლექტაცია", en: "In the box" }, weight: { ka: "წონა", en: "Weight" }, height: { ka: "სიმაღლე", en: "Height" },
  country_of_manufacture: { ka: "მწარმოებელი ქვეყანა", en: "Country of manufacture" },
};
const BRAND_CASE = { jbl: "JBL", lg: "LG", dji: "DJI", asus: "ASUS", zte: "ZTE", oneplus: "OnePlus", gopro: "GoPro", ecoflow: "EcoFlow", "70mai": "70mai", poco: "POCO", hp: "HP", msi: "MSI", aoc: "AOC", tcl: "TCL", hoco: "hoco" };
const GE = { ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k", ლ: "l", მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s", ტ: "t", უ: "u", ფ: "p", ქ: "k", ღ: "gh", ყ: "q", შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h" };

// ── Helpers ──────────────────────────────────────────────────────────────────
const clean = (v) => String(v ?? "").replace(/ /g, " ").trim();
function number(v) {
  const s = clean(v).replace(/[₾\s]/g, "").replace(/,(?=\d{1,2}$)/, ".").replace(/,/g, "");
  if (s === "") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
const slugify = (s) =>
  clean(s).toLowerCase().split("").map((c) => GE[c] ?? c).join("")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const brandName = (b) => {
  const s = clean(b);
  if (!s) return "";
  const k = s.toLowerCase();
  if (BRAND_CASE[k]) return BRAND_CASE[k];
  return s === k ? s.charAt(0).toUpperCase() + s.slice(1) : s; // keep the seller's own casing if they used any
};
const isUrl = (s) => /^https?:\/\/[^\s]+$/i.test(s);
function validBarcode(code) {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  const digits = code.split("").map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
function suggestCategory(text) {
  const words = norm(text).split(/[\s›]+/).filter((w) => w.length > 2);
  let best = null, bestScore = 0;
  for (const n of NODES) {
    const hay = norm(`${n.path.ka} ${n.path.en}`);
    const score = words.filter((w) => hay.includes(w)).length + (n.level > 1 ? 0.1 : 0);
    if (score > bestScore) { best = n; bestScore = score; }
  }
  return bestScore >= 1 ? best : null;
}
/** Resolves the category cell to a taxonomy node. */
function resolveCategory(raw) {
  const key = norm(raw);
  if (!key) return { error: "კატეგორია ცარიელია / Category is empty" };
  const direct = byPath.get(key);
  if (direct) return { node: direct, via: "path" };
  const old = legacyByPath.get(key);
  if (old) {
    if (!old.node) return { error: `ძველი კატეგორია „${old.path}“ ახალ ხეში არ არსებობს / ${old.note}` };
    return { node: byId.get(old.node), via: "legacy", match: old.match, note: old.note, brand: old.brand };
  }
  const named = nameCount.get(key) ?? nameCount.get(norm(String(raw).split("›").pop()));
  if (named?.length === 1) return { node: named[0], via: "name" };
  if (named?.length > 1)
    return { error: `კატეგორია „${raw}“ ორაზროვანია / Ambiguous category; use the full path: ${named.map((n) => n.path.ka).join(" | ")}` };
  const s = suggestCategory(raw);
  return { error: `კატეგორია „${raw}“ ვერ მოიძებნა / Unknown category${s ? `. Did you mean: ${s.path.ka}` : ""}` };
}

// ── Read the file ────────────────────────────────────────────────────────────
const file = resolve(process.cwd(), input);
if (!existsSync(file)) { console.error(`File not found: ${file}`); process.exit(2); }
let rows;
if (extname(file).toLowerCase() === ".csv") rows = parseCsv(readFileSync(file, "utf8"));
else {
  const buf = readFileSync(file);
  const names = sheetNames(buf);
  const sheet = opt("sheet", names.find((n) => ["პროდუქტები", "კონტენტი", "products"].includes(n)) ?? names[0]);
  rows = readSheet(buf, sheet);
  console.log(`Reading sheet “${sheet}” from ${basename(file)}`);
}

// Header: the row holding machine keys (preferred) or Georgian labels.
let headerIdx = rows.findIndex((r) => r.some((c) => clean(c) === "shop_sku" || clean(c) === "product_title"));
let header;
if (headerIdx >= 0) header = rows[headerIdx].map((c) => clean(c));
else {
  headerIdx = rows.findIndex((r) => r.filter((c) => LABEL_TO_KEY.has(norm(c))).length >= 3);
  if (headerIdx < 0) { console.error("Could not find the header row (expected keys like shop_sku, product_title)."); process.exit(2); }
  header = rows[headerIdx].map((c) => LABEL_TO_KEY.get(norm(c)) ?? clean(c));
}
const missingCols = ["product_category", "shop_sku", "product_title", "product_image", "retail_price", "stock"].filter((k) => !header.includes(k));
if (missingCols.length) { console.error(`Missing required columns: ${missingCols.join(", ")}`); process.exit(2); }

// ── Validate and convert ─────────────────────────────────────────────────────
const products = [];
const issues = []; // { row, sku, level, field, message }
const seenSku = new Map();
let considered = 0;

for (let i = headerIdx + 1; i < rows.length; i++) {
  const cells = rows[i] ?? [];
  if (!cells.some((c) => clean(c) !== "")) continue;
  // A second header row (Georgian labels above machine keys) is skipped.
  if (cells.some((c) => LABEL_TO_KEY.has(norm(c))) && cells.filter((c) => LABEL_TO_KEY.has(norm(c))).length >= 3) continue;
  considered++;
  const excelRow = i + 1;
  const r = Object.fromEntries(header.map((k, j) => [k, clean(cells[j])]));
  const sku = r.shop_sku;
  const errs = [], warns = [];
  const err = (field, message) => errs.push({ field, message });
  const warn = (field, message) => warns.push({ field, message });

  if (!sku) err("shop_sku", "SKU ცარიელია / SKU is required");
  else if (seenSku.has(sku)) err("shop_sku", `SKU „${sku}“ მეორდება (იხ. მწკრივი ${seenSku.get(sku)}) / Duplicate SKU, first used on row ${seenSku.get(sku)}`);
  else seenSku.set(sku, excelRow);

  if (!r.product_title) err("product_title", "დასახელება ცარიელია / Title is required");
  else if (r.product_title.length > 150) warn("product_title", `დასახელება გრძელია (${r.product_title.length} სიმბოლო) / Title over 150 characters`);

  const cat = resolveCategory(r.product_category);
  if (cat.error) err("product_category", cat.error);
  else {
    if (cat.via === "legacy") warn("product_category", `ძველი Spilo კატეგორია გადატანილია: ${cat.node.path.ka}${cat.match === "approximate" ? ` (მიახლოებით: ${cat.note})` : ""}`);
    if (cat.node.level === 1 && NODES.some((n) => n.parent === cat.node.id))
      warn("product_category", "მხოლოდ მთავარი კატეგორიაა მითითებული — უმჯობესია ქვეკატეგორია / Top-level only; pick a subcategory");
  }

  if (!r.product_image) err("product_image", "მთავარი ფოტო ცარიელია / Main photo is required");
  else if (!isUrl(r.product_image)) err("product_image", "მთავარი ფოტო უნდა იყოს ბმული (https://…) / Main photo must be an http(s) URL");
  const extraImages = [];
  for (const k of ["product_image_1", "product_image_2", "product_image_3", "product_image_4"]) {
    if (!r[k]) continue;
    if (isUrl(r[k])) extraImages.push(r[k]);
    else warn(k, "ფოტოს ბმული არასწორია და გამოტოვებულია / Not a URL, skipped");
  }

  const retail = number(r.retail_price);
  const discount = number(r.discount_price);
  const purchase = number(r.purchase_price);
  if (retail === null) err("retail_price", "გასაყიდი ფასი ცარიელია / Retail price is required");
  else if (Number.isNaN(retail) || retail <= 0) err("retail_price", `გასაყიდი ფასი არასწორია: „${r.retail_price}“ / Retail price must be a positive number`);
  if (discount !== null) {
    if (Number.isNaN(discount) || discount <= 0) err("discount_price", `ფასდაკლებული ფასი არასწორია: „${r.discount_price}“`);
    else if (retail && discount >= retail) err("discount_price", `ფასდაკლებული ფასი (${discount}) უნდა იყოს გასაყიდზე (${retail}) ნაკლები / Discount must be below retail`);
  }
  if (purchase !== null) {
    if (Number.isNaN(purchase) || purchase < 0) warn("purchase_price", `ასაღები ფასი არასწორია: „${r.purchase_price}“`);
    else {
      const selling = discount && !Number.isNaN(discount) ? discount : retail;
      if (selling && purchase > selling) warn("purchase_price", `იყიდება თვითღირებულებაზე იაფად (${selling} < ${purchase}) / Selling below cost`);
    }
  }

  const stockN = number(r.stock);
  if (stockN === null) err("stock", "მარაგი ცარიელია / Stock is required");
  else if (Number.isNaN(stockN) || stockN < 0 || !Number.isInteger(stockN)) err("stock", `მარაგი უნდა იყოს მთელი რიცხვი ≥ 0: „${r.stock}“`);

  let warranty = null;
  if (r.warranty_months !== undefined && r.warranty_months !== "") {
    warranty = number(r.warranty_months);
    if (!WARRANTY.includes(warranty)) err("warranty_months", `გარანტია უნდა იყოს ${WARRANTY.join(", ")} თვე: „${r.warranty_months}“`);
  }

  if (r.barcode && !validBarcode(r.barcode.replace(/\s/g, ""))) warn("barcode", `ბარკოდი არ გადის EAN/UPC შემოწმებას: „${r.barcode}“`);
  if (!r.product_description) warn("product_description", "აღწერა ცარიელია / No description");

  let brand = brandName(r.brand);
  if (!brand && cat.brand) { brand = brandName(cat.brand); warn("brand", `ბრენდი აღებულია კატეგორიიდან: ${brand}`); }
  if (!brand) warn("brand", "ბრენდი ცარიელია / No brand");

  issues.push(...errs.map((e) => ({ row: excelRow, sku, level: "error", ...e })), ...warns.map((w) => ({ row: excelRow, sku, level: "warning", ...w })));
  if (errs.length) continue;

  const madeInGeorgia = /საქართველო|georgia|^ge$/i.test(r.country_of_manufacture ?? "");
  const specs = Object.entries(SPEC_LABELS)
    .filter(([k]) => r[k])
    .map(([k, label]) => ({ label, value: { ka: r[k], en: r[k] } }));
  if (warranty !== null)
    specs.push({ label: { ka: "გარანტია", en: "Warranty" }, value: warranty === 0 ? { ka: "გარანტიის გარეშე", en: "No warranty" } : { ka: `${warranty} თვე`, en: `${warranty} months` } });

  const titleKa = r.product_title;
  products.push({
    id: `sku-${slugify(sku) || i}`,
    slug: `${slugify(r.title_en || titleKa)}-${slugify(sku)}`.replace(/^-/, ""),
    sku,
    ...(r.barcode ? { barcode: r.barcode.replace(/\s/g, "") } : {}),
    name: { ka: titleKa, en: r.title_en || titleKa },
    brand: brand || "—",
    category: cat.node.id,
    description: { ka: r.product_description || "", en: r.description_en || r.product_description || "" },
    price: discount ?? retail,
    ...(discount ? { oldPrice: retail } : {}),
    stock: stockN,
    image: r.product_image,
    images: [r.product_image, ...extraImages],
    ...(warranty !== null ? { warrantyMonths: warranty } : {}),
    ...(madeInGeorgia ? { madeInGeorgia: true } : {}),
    specs,
    dispatch: stockN > 0 ? "today" : "tomorrow",
    source: "import",
  });
}

// ── Write catalog and report ─────────────────────────────────────────────────
let finalProducts = products;
if (flag("append") && existsSync(outPath)) {
  const prev = JSON.parse(readFileSync(outPath, "utf8")).products ?? [];
  const bySku = new Map(prev.map((p) => [p.sku, p]));
  for (const p of products) bySku.set(p.sku, p);
  finalProducts = [...bySku.values()];
}
writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), source: basename(file), count: finalProducts.length, products: finalProducts }, null, 1));

const errorRows = new Set(issues.filter((x) => x.level === "error").map((x) => x.row));
const summary = { file: basename(file), rows: considered, imported: products.length, skipped: errorRows.size, errors: issues.filter((x) => x.level === "error").length, warnings: issues.filter((x) => x.level === "warning").length };
writeFileSync(`${reportBase}.json`, JSON.stringify({ summary, issues }, null, 1));

const perCat = products.reduce((m, p) => m.set(p.category, (m.get(p.category) ?? 0) + 1), new Map());
const md = [
  `# იმპორტის ანგარიში / Import report`,
  ``,
  `ფაილი: **${summary.file}** · ${new Date().toLocaleString("ka-GE")}`,
  ``,
  `| | |`, `|---|---|`,
  `| მწკრივი სულ / Rows read | ${summary.rows} |`,
  `| იმპორტირდა / Imported | ${summary.imported} |`,
  `| გამოტოვდა შეცდომის გამო / Skipped (errors) | ${summary.skipped} |`,
  `| გაფრთხილებები / Warnings | ${summary.warnings} |`,
  ``,
  ...(errorRows.size ? [`## შეცდომები — ეს მწკრივები არ აიტვირთა`, ``, `| მწკრივი | SKU | ველი | პრობლემა |`, `|---|---|---|---|`,
    ...issues.filter((x) => x.level === "error").map((x) => `| ${x.row} | ${x.sku || "—"} | ${x.field} | ${x.message.replace(/\|/g, "/")} |`), ``] : []),
  ...(summary.warnings ? [`## გაფრთხილებები — აიტვირთა, მაგრამ შეამოწმეთ`, ``, `| მწკრივი | SKU | ველი | შენიშვნა |`, `|---|---|---|---|`,
    ...issues.filter((x) => x.level === "warning").map((x) => `| ${x.row} | ${x.sku || "—"} | ${x.field} | ${x.message.replace(/\|/g, "/")} |`), ``] : []),
  `## კატეგორიების მიხედვით / By category`, ``,
  ...[...perCat].sort((a, b) => b[1] - a[1]).map(([id, n]) => `- ${byId.get(id).path.ka} — ${n}`),
  ``,
].join("\n");
writeFileSync(`${reportBase}.md`, md);

console.log(`Rows: ${summary.rows} · imported: ${summary.imported} · skipped: ${summary.skipped} · warnings: ${summary.warnings}`);
console.log(`Catalog → ${outPath}\nReport  → ${reportBase}.md`);
if (flag("strict") && summary.errors) process.exit(1);
