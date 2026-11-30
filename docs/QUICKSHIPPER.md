# QuickShipper fulfillment implementation

## Phase 1: local workflow preview

The shop hands parcels directly to a courier arranged through QuickShipper.
There is no marketplace warehouse stage.

Implemented:
- New checkout items snapshot seller ID and SKU alongside selected variants.
- Seller sub-orders retain packing variants, SKU, parent order ID and delivery address,
  including when a product is removed from the catalog.
- Customer orders no longer advance based on elapsed time. Customer order detail and
  history badges read the same per-shop status overrides as the seller/admin boards.
- Shop settings include full pickup address and contact name.
- Confirmed orders require validated pickup details, parcel count and total weight
  before becoming ready for pickup. Prepared details can be corrected.
- Prepared shipments explicitly await QuickShipper integration. Booking is disabled;
  no request, tracking number, carrier acceptance or delivery proof is fabricated.

Everything in this phase remains a browser-local demo, including checkout, seller
identity, notifications and payouts. Generated sample orders still have generated
statuses. Local storage is not an authenticated order service or a shared database.
Legacy catalog items still use category-based seller inference until explicitly
assigned. Existing district-based delivery fees are demo values, not carrier quotes.

## Local review

1. Place a demo order, ideally containing products from two shops.
2. Open /store in the same browser and choose the relevant sample shop.
3. In Settings, save a full pickup address, contact, phone and pickup hours.
4. Confirm the order, enter parcel count and total weight, then mark ready for pickup.
5. Open the customer's order detail. Only that shop's shipment should change.
6. Cancel another shop's new order. The customer should see its cancelled status.
7. Leave the order open: time alone must never mark it delivered.
8. Prepared shipments must say no courier is booked; booking stays disabled.

Run `node scripts/tests/fulfillment.cjs`, `npm run typecheck`, and `npm run build`.

## Shared sandbox checkout and seller access

Set `COMMERCE_MODE=sandbox`, a random `COMMERCE_SESSION_SECRET` of at least 32 characters, and `SELLER_PASSWORDS_JSON` in the server environment. The latter is a JSON object mapping active seller IDs such as `s-digital` to individual random passwords of at least 20 characters. Restart the development server after changing these settings.

Place a test order, then open /store in a separate browser session served by the same app. Sign in as the shop, save its pickup settings, confirm the order and mark the parcel ready. The customer's order page polls for changes every 15 seconds. Payments, rates and delivery windows are simulated. QuickShipper booking still requires a provider connection.

Sandbox checkout validates catalog prices, variants, availability and discounts on the server. Reservations and seller transitions use conditional writes. Development uses .local-data/commerce.json. The Netlify path uses a private Blobs store and requires deployment testing. Guest order access is tied to the customer's cookie. Run `node scripts/tests/commerce-smoke.mjs` for an isolated API workflow using disposable credentials and order storage.

## QuickShipper sandbox quotes

Open /admin/dispatch after admin sign-in. The quote form accepts a pickup and drop-off street and coordinates in Tbilisi, one box's dimensions in centimetres, and weight in kilograms. Set QUICKSHIPPER_TEST_USERNAME and QUICKSHIPPER_TEST_PASSWORD in the staging server environment using the separate QuickShipper test dashboard account. Restart staging after configuring them.

The server exchanges these credentials for an OAuth token, queries the sandbox fee endpoint and shows active providers' final prices. The cash filter requires provider COD support. Automated contract checks use fixture responses: node scripts/tests/quickshipper.cjs.

## QuickShipper sandbox booking

The admin board's "კურიერები" section (/admin/dispatch) lists packed parcels grouped per shop order, pickup address and service. For each group the operator pastes the pickup and drop-off coordinates (copied from a map), enters the parcel weight and size, fetches live sandbox prices and books the chosen provider. The booking is sent to `POST /v1/Order` with `integrationOrderId` set to the shipment id. On success the QuickShipper order number (stored as `QS-<id>`), status, fee and tracking link are saved, the lines move to the booked list, and the customer's order page shows a "Track the courier" link. Pickup coordinates are remembered per pickup address.

Safety rules (lib/quickshipper/booking.ts):
- A shipment is claimed before the request is sent, so a double click or a second operator cannot book it twice. A claim older than 90 seconds counts as unclear.
- Only a clear refusal from QuickShipper releases the claim for an immediate retry.
- After a timeout, network error, 5xx or missing order number, the shipment is marked unclear. The next attempt first looks it up in `GET /v1/Order/list` and accepts only an item whose `externalOrderId` equals the shipment id. If none is found, the operator must check the QuickShipper dashboard and tick "no booking exists" before another booking is sent.
- Booking data comes from the stored order (customer name, phone, address) and shop settings, not from the browser. Tracking links are kept only if they are http(s).
- Cash orders send `cashOnDelivery` with the goods amount. The sandbox schema does not name the `paymentMethod` values; 0 is assumed to mean cash and must be confirmed with QuickShipper before production.

The "QuickShipper-ის სტატუსი" button refreshes status and tracking via `GET /v1/Order`. Bookings made elsewhere can still be recorded by hand. Run `node scripts/tests/quickshipper-booking.cjs` for fixture-based checks of success, refusal, timeout recovery, the operator check and double clicks.

Not yet done: geocoding addresses (coordinates are pasted by hand), webhooks for status changes, cancelling a booking, multi-parcel shipments, and production credentials.

Checkout still uses its sandbox tariff fixtures. Production dispatch requires grouping items per pickup, capturing verified coordinates and contacts, provider-specific required fields and weight bands, persisting fee and booking references, and handling ambiguous create responses before retry. Customer delivery prices stay fixed after checkout.

References: [Delivery API and FAQ](https://app.theneo.io/quickshipper/delivery-en/quickshipper-delivery-api) and [sandbox OpenAPI schema](https://delivery-test.quickshipper.ge/swagger/v1/swagger.json).

## Hosted storage transport (Netlify Blobs)

On the deployed site every Blobs read stalled until the timeout, in both consistency modes, although the Blobs context was present. `lib/blobs.ts` now gives the Blobs client its own HTTPS transport (node:https, one connection per request, 3 s per-request timeout) instead of the global `fetch` that Next.js patches. Order and catalog storage use `blobStore()`, with a 12 s overall limit so one retry fits. After deploying, open `/api/health/storage`: it times a read through the global fetch, Next's original fetch and node:https, so the result shows which transport works on Netlify.
