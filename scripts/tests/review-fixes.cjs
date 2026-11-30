// Checks for the 2026-11-30 review fixes: sign-in limiter, live catalog, order numbers, checkout.
const assert = require('node:assert/strict');
const path = require('node:path');
const { load, root } = require('./load-domain.cjs');

// ---- Sign-in limiter: 10 failures per IP in 15 minutes, then a wait; success clears it.
{
  const { retryAfter, recordFailure, clearFailures } = load(path.join(root, 'lib/rate-limit.ts'));
  const keys = ['customer:203.0.113.9'];
  const t0 = 1_000_000;
  for (let i = 0; i < 9; i++) recordFailure(keys, t0 + i);
  assert.equal(retryAfter(keys, t0 + 10), 0, '9 failures are still allowed');
  recordFailure(keys, t0 + 10);
  assert.ok(retryAfter(keys, t0 + 11) > 0, 'the 10th failure starts a wait');
  assert.equal(retryAfter(['customer:198.51.100.1'], t0 + 11), 0, 'other addresses are not affected');
  assert.equal(retryAfter(keys, t0 + 15 * 60_000 + 1), 0, 'the window expires');
  for (let i = 0; i < 10; i++) recordFailure(keys, t0 + i);
  clearFailures(keys);
  assert.equal(retryAfter(keys, t0 + 20), 0, 'a successful sign-in clears the count');
}

// ---- Live catalog: admin edits and available stock reach the shared product list.
const products = load(path.join(root, 'lib/products.ts'));
{
  const { PRODUCTS, applyCatalog, getProduct } = products;
  const p = PRODUCTS[0];
  const patch = { id: p.id, name: p.name, brand: p.brand, category: p.category, price: p.price, oldPrice: p.oldPrice ?? null, tags: p.tags, stock: p.stock };
  assert.equal(applyCatalog([patch]), false, 'identical data changes nothing');
  assert.equal(applyCatalog([{ ...patch, price: p.price + 5, stock: 2, oldPrice: null }]), true);
  assert.equal(getProduct(p.id).price, patch.price + 5);
  assert.equal(getProduct(p.id).stock, 2);
  assert.equal(getProduct(p.id).oldPrice, undefined);
  assert.equal(applyCatalog([{ ...patch, id: 'does-not-exist' }]), false, 'unknown ids are ignored');
  applyCatalog([patch]); // restore for the checks below
}

// ---- Checkout: readable unique order numbers, server-side totals and stock.
{
  const { checkout } = load(path.join(root, 'lib/commerce/checkout.ts'));
  const { shippingOptions } = load(path.join(root, 'lib/shipping.ts'));
  const { getDistrict } = load(path.join(root, 'lib/delivery.ts'));
  const { sellerIdFor } = load(path.join(root, 'lib/marketplace.ts'));
  const { PRODUCTS, unitPrice } = products;
  const p = PRODUCTS.find(x => !x.variants && x.stock >= 3);
  const db = { orders: [], statuses: {}, shipments: {}, shops: {}, events: [] };
  const district = getDistrict('vake');
  const delivery = shippingOptions([{ productId: p.id, sellerId: sellerIdFor(p), quantity: 1 }], district, false).standard;
  const input = (quantity = 1, total = Math.round((unitPrice(p) * quantity + delivery) * 100) / 100) => ({
    contact: { name: 'ნინო', phone: '+995 555 12 34 56', email: '' },
    address: { districtId: 'vake', street: 'ჭავჭავაძის გამზ.', building: '37' },
    payment: 'cash', service: 'standard', items: [{ productId: p.id, quantity }], total,
  });
  const ids = new Set();
  for (let i = 0; i < 200; i++) {
    const order = checkout(input(), PRODUCTS, db);
    assert.match(order.id, /^TM-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/, 'order number is short and unambiguous');
    assert.ok(!ids.has(order.id)); ids.add(order.id);
  }
  assert.throws(() => checkout(input(1, 1), PRODUCTS, db), /Prices changed/, 'a total that does not match the server is refused');
  const full = { ...db, orders: [{ order: checkout(input(), PRODUCTS, db), owner: 'x', requestId: 'r', fingerprint: 'f' }] };
  full.orders[0].order.items[0].quantity = p.stock; // this open order now holds all stock
  assert.throws(() => checkout(input(), PRODUCTS, full), /Stock changed/, 'stock held by open orders is not sold twice');
}

console.log('Review fix checks passed.');
