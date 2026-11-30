# Tbilisi Market — თბილისი მარკეტი

A Georgian-first e-commerce marketplace demo for Tbilisi. **Phase 1: homepage.**

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · no other runtime dependencies.

**Brand: Alfama pastel.** Painted-façade pastels (rose, ochre, mint, sky) on a limestone base, fado-ink text and pill buttons, azulejo blue for links and focus, carmine only for deals. Arched windows frame photos. All tokens live in `app/globals.css` under `@theme`.

## Import products

Products are imported from Excel with `npm run import -- products.xlsx`. The supplier template is `templates/tbilisi-market-product-import.xlsx`, and the full guide is [`docs/IMPORTING.md`](docs/IMPORTING.md). The storefront uses the 12-category tree in `data/taxonomy.json`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
npm run typecheck
```

Requires Node 18.18+ (20+ recommended). Fonts (Noto Sans/Serif Georgian) load through `next/font/google`, and product photos come from `images.unsplash.com` (allowed in `next.config.ts`), so the first run needs internet access.

Tips:
- Add `?simulateError=1` to the URL to see the product-loading error and retry states.
- Clear site data (localStorage keys `tm:*`) to reset the cart, wishlist, recently viewed, language and district.

## What works in this phase

- **Homepage:** rotating promo banners (autoplay with pause, arrows, dots; respects reduced motion), value props, category grid, daily deals with a countdown to Tbilisi midnight, editorial promos, popular products, a delivery-district panel, Georgian brands and recently viewed (with an empty state).
- **Search:** live suggestions that handle Georgian word endings (ყავა → ყავის), keyboard navigation (↑ ↓ Enter Esc), a no-results state, and a `/search?q=` results page.
- **Cart:** add to cart, a mini-cart drawer with quantity controls, removal with undo, subtotal, a delivery fee based on district, a free-delivery progress bar and the total.
- **Product quick view:** variants (colour, size, storage with price changes, sold-out options), quantity, stock status, a delivery estimate for the selected district and wishlist.
- **Wishlist** toggle with a header count.
- **Language:** Georgian (default) / English toggle, saved in the browser; `<html lang>` updates to match.
- **District selector** in the header and in the delivery panel, with fees and delivery windows.
- **States:** loading skeletons, error + retry, empty states, toasts, newsletter form validation.
- **Accessibility:** skip link, focus-trapped dialogs, ARIA combobox/listbox/radiogroup patterns, visible focus rings, AA-contrast colour tokens, `prefers-reduced-motion`.
- Routes planned for later phases (`/category/*`, `/product/*`, `/cart`, `/checkout`, `/account/*`, help pages) show a "coming soon" page instead of a 404.

## Mocked / demo

| Area | Where | Notes |
|---|---|---|
| Demo catalog (23 products) | `lib/products.ts` | Prices illustrative. **Ratings and review counts are demo data.** |
| Imported catalog | `data/catalog.json` | Currently the sample import (18 products); replace it by running the importer on real files. |
| API latency/errors | `lib/api.ts` | Swap for real fetch calls later. |
| Delivery fees, windows, free threshold (₾100), 14:00 cutoff | `lib/delivery.ts` | Configurable demo values. |
| Newsletter | `components/layout/Footer.tsx` | Simulated request, nothing is sent. |
| Support phone / address | `Header.tsx`, `lib/i18n.ts` | Demo values. |

No payments exist yet; checkout (phase 2) will include clearly labelled demo card and cash-on-delivery flows and will never collect real card data.

## Structure

```
app/                 layout (fonts, providers), page, search, catch-all placeholder
components/
  providers/         StoreProvider — cart, wishlist, recent, language, district, toasts (localStorage)
  layout/            Header, SearchBar, DistrictSelector, LanguageToggle, MiniCart, Footer
  home/              HeroBanners, CategoryGrid, DailyDeals, ProductRail, sections
  product/           ProductCard, QuickView, ProductImage (fallback-safe), Price/Rating
  ui/                Overlay (accessible dialog/drawer), Toaster, icons
lib/                 types, products, categories, delivery, i18n, format (₾, +995), api
```

Helpers for later phases already exist in `lib/format.ts`: `formatGeorgianPhone` (+995 5XX XX XX XX) and `isValidGeorgianMobile`.

## Next phases

1. Product listings with filters (category, price, brand, availability, rating) and sorting
2. Product detail page (gallery, reviews, specs, related products)
3. Full cart page + promo codes, guest checkout with Tbilisi address, demo payments
4. Account: profile, saved addresses, wishlist, order history and tracking
