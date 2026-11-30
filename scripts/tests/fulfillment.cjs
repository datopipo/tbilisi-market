const assert = require('node:assert/strict');
const path = require('node:path');
const { load, root } = require('./load-domain.cjs');
const { preparationErrors } = load(path.join(root, 'lib/fulfillment/shipment.ts'));
const { browserOrders, NEXT_STATUS } = load(path.join(root, 'lib/marketplace.ts'));
const { currentStep } = load(path.join(root, 'lib/orders.ts'));
const pickup = { pickupAddress: '37 Chavchavadze Avenue', pickupContact: 'Shop owner', phone: '+995 555 12 34 56', pickupHours: '10:00–19:00' };
const parcel = { count: 1, weightKg: 0.5, notes: '' };
assert.deepEqual(preparationErrors(pickup, parcel), []);
assert.ok(preparationErrors({ ...pickup, pickupAddress: '' }, parcel).includes('pickupAddress'));
for (const count of [0, -1, 1.5, NaN, 101]) assert.ok(preparationErrors(pickup, { ...parcel, count }).includes('count'));
for (const weightKg of [0, -1, NaN, Infinity]) assert.ok(preparationErrors(pickup, { ...parcel, weightKg }).includes('weightKg'));
assert.equal(NEXT_STATUS.packed, undefined, 'Preparation must not imply carrier handover');
const order = {
  id: 'TM-test', createdAt: 1, contact: { name: 'Customer', phone: '+995555123456', email: '' },
  address: { districtId: 'vake', street: 'Street', building: '1' }, payment: 'cash', delivery: 4,
  items: [
    { key: 'a-red', productId: 'removed-product', sellerId: 's-home', sku: 'SKU-A', variant: { color: 'red' }, name: { ka: 'A', en: 'A' }, quantity: 1, unitPrice: 12 },
    { key: 'a-blue', productId: 'removed-product', sellerId: 's-home', sku: 'SKU-A', variant: { color: 'blue' }, name: { ka: 'A', en: 'A' }, quantity: 2, unitPrice: 12 },
    { key: 'b', productId: 'another-removed-product', sellerId: 's-digital', name: { ka: 'B', en: 'B' }, quantity: 1, unitPrice: 20 },
  ],
};
assert.equal(currentStep(order, Date.now() + 365 * 86400000).key, 'placed');
const parts = browserOrders([order], Date.now());
assert.equal(parts.length, 2);
assert.equal(parts[0].parentOrderId, order.id);
assert.equal(parts[0].lines.length, 2, 'Different variants remain separate packing lines');
assert.equal(parts[0].lines[0].variant.color, 'red');
assert.equal(parts[0].lines[1].variant.color, 'blue');
assert.equal(parts[0].lines[0].sku, 'SKU-A');
assert.deepEqual(parts[0].address, order.address);
assert.equal(parts[0].itemsTotal, 36);
assert.ok(parts.every(p => p.status === 'new'));
assert.equal(parts[0].sellerId, 's-home', 'Historical seller survives removal from catalog');
console.log('Fulfillment domain checks passed.');
