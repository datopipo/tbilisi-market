# Importing products

Products come from an Excel (or CSV) file in the Spilo / Tbilisi Market import format. One command validates the file, files every product into the category tree and updates the storefront.

```bash
npm run import -- path/to/products.xlsx          # writes data/catalog.json + data/import-report.md
npm run import -- products.xlsx --strict          # exit code 1 if any row has an error (for CI)
npm run import -- new-stock.xlsx --append         # add to / update the current catalog by SKU
npm run import:sample                             # try it with sample/sample-products.xlsx
```

Restart `npm run dev` (or rebuild) after an import; the catalog is bundled at build time.

## The template

Give suppliers **`templates/tbilisi-market-product-import.xlsx`**. It has:

- **პროდუქტები**: one product per row from row 3. Row 1 holds the Georgian labels and row 2 the machine keys; don't change either. Pink columns are required.
- **კატეგორიები**: all 94 category paths from the new tree. The category cell is a dropdown of these.
- **ცნობარი**: allowed warranty values (0, 3, 6, 12, 24, 36 months).
- **ინსტრუქცია**: how to fill it in, with one example row.

The 25 columns match the old Spilo template exactly, so old files still import. Two optional columns were added at the end: `title_en` and `description_en`.

## What the importer checks

| Errors: the row is skipped | Warnings: imported, but check it |
|---|---|
| Missing category, SKU, title, main photo, retail price or stock | Old Spilo category re-filed (approximate matches say so) |
| Category not in the tree (it suggests the closest match) | Brand blank, so it was taken from the old category |
| Old Spilo category with no place in the new tree | Selling price below purchase (cost) price |
| Duplicate SKU in the file | Barcode fails the EAN/UPC checksum |
| Price not a positive number; discount ≥ retail price | No description; title longer than 150 characters |
| Stock not a whole number ≥ 0; warranty not 0/3/6/12/24/36 | Extra photo that isn't a URL (dropped) |

The report (`data/import-report.md`) lists each problem with its **Excel row number**, in Georgian and English.

## What it produces

- `price` is the discount price when one is set, and the retail price otherwise (that becomes `oldPrice`). Discounted items appear in Daily deals.
- `country_of_manufacture` = საქართველო / Georgia → the **Made in Georgia** badge and rail.
- Colour, model, size, contents, weight, height, country and warranty become the product's specifications.
- Imported products show **no star rating** until real reviews exist; demo ratings belong to demo products only.
- **Purchase prices are never written to `data/catalog.json`**, because that file ships to browsers. They're only used for the below-cost warning.

## Category tree

`data/taxonomy.json` is built from the client's tree (`kategoriis_xe.xlsx`): 12 top-level categories, 66 subcategories and 16 third-level ones. English names and URL slugs were added, and six spelling slips were fixed (listed in `spellingFixes`). The client's note about the "დამზადებულია საქართველოში" badge is implemented as described above.

`data/legacy-category-map.json` maps all 238 distinct category paths of the old Spilo template: 191 exact, 29 approximate and 18 with no place in the new tree. The 18 cover photo / video, car accessories, adult clothing and footwear. Add those categories to the tree if you'll sell them; until then, rows using them are rejected with an explanation.

To change the tree, edit the spreadsheet and rebuild (requires Python with openpyxl):

```bash
python3 scripts/tools/build_taxonomy.py kategoriis_xe.xlsx data/taxonomy.json
python3 scripts/tools/build_legacy_map.py Spilo-product-import.xlsx data/taxonomy.json data/legacy-category-map.json
python3 scripts/tools/build_workbooks.py       # regenerates the template and sample
```

`build_taxonomy.py` holds the English names and slugs in sheet order. Add a line there for every new row.
