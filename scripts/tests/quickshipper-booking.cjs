// Booking flow checks with fixture QuickShipper responses. No network, no real courier.
const assert = require('node:assert/strict');
const path = require('node:path');
const { load, root } = require('./load-domain.cjs');
const { bookShipment, validBooking } = load(path.join(root, 'lib/quickshipper/booking.ts'));
const { dispatchQueue } = load(path.join(root, 'lib/commerce/dispatch.ts'));
const { orderBody, splitPhone } = load(path.join(root, 'lib/quickshipper/sandbox.ts'));
const { PRODUCTS } = load(path.join(root, 'lib/products.ts'));
const { sellerIdFor } = load(path.join(root, 'lib/marketplace.ts'));
process.env.QUICKSHIPPER_TEST_USERNAME = 'test'; process.env.QUICKSHIPPER_TEST_PASSWORD = 'fixture';

const PICKUP = 'თბილისი, ვაჟა-ფშაველას 10';
function freshDb(payment = 'cash') {
  const p = PRODUCTS.find((x) => sellerIdFor(x) === 's-digital' && !x.variants?.length);
  const order = { id: 'TM-test-1', createdAt: Date.now(), demo: true, serverStored: true, service: 'standard', payment,
    items: [{ key: p.id, productId: p.id, sellerId: 's-digital', quantity: 1, name: p.name, image: p.image, unitPrice: 100 }],
    contact: { name: 'ნინო', phone: '+995 599 11 22 33', email: '' }, address: { districtId: 'vake', street: 'ჭავჭავაძე', building: '12', apartment: '5' },
    window: { day: 'tomorrow', slot: '' }, subtotal: 100, discount: 0, delivery: 5, total: 105 };
  const db = { orders: [{ order, owner: 'x', requestId: 'r', fingerprint: 'f' }], statuses: {}, shipments: {}, shops: { 's-digital': { pickupContact: 'ლევანი', phone: '+995 555 12 34 56', pickupHours: '10:00–19:00' } }, events: [] };
  const line = 'TM-test-1/L1';
  db.statuses[line] = 'packed'; db.pickupByOrder = { [line]: PICKUP };
  return db;
}
const store = (db) => ({ read: async () => ({ data: db }), transact: async (fn) => fn(db) });
const input = (db, extra = {}) => {
  const job = dispatchQueue(db)[0];
  return { shipmentId: job.id, pickup: job.pickup, providerId: 7, feeId: 'fee-1', pickupPoint: { latitude: 41.72, longitude: 44.75 }, dropOffPoint: { latitude: 41.71, longitude: 44.76 }, parcel: { weight: 1.5, width: 20, height: 10, length: 30 }, ...extra };
};
const token = () => Response.json({ access_token: 'tok' });

(async () => {
  // Phone and request body
  assert.deepEqual(splitPhone('+995 599 11 22 33'), { phonePrefix: '+995', phone: '599112233' });
  assert.equal(splitPhone('032 2 00 00 00'), null);
  let db = freshDb();
  assert.equal(dispatchQueue(db).length, 1, 'packed line is waiting for a courier');
  const ok = input(db);
  assert.ok(validBooking(ok));
  assert.equal(validBooking({ ...ok, dropOffPoint: { latitude: 40, longitude: 44.7 } }), false, 'points outside Tbilisi are refused');

  // 1. Success: one create call, booking recorded with tracking link, queue empties.
  let sent;
  const r1 = await bookShipment(ok, { ...store(db), fetcher: async (url, o) => {
    if (String(url).includes('connect/token')) return token();
    assert.equal(o.method, 'POST'); sent = JSON.parse(o.body);
    return Response.json({ success: true, orderId: 991, orderStatus: 'ReadyForPickup', trackingUrl: 'https://track.example/991', deliveryFee: 6, providerName: 'Test' });
  } });
  assert.equal(r1.ok, true); assert.equal(r1.reference, 'QS-991');
  assert.equal(sent.integrationOrderId, ok.shipmentId);
  assert.equal(sent.pickUpInfo.phone, '555123456'); assert.equal(sent.dropOffInfo.name, 'ნინო');
  assert.equal(sent.cashOnDelivery.parcelPrice, 100, 'courier collects the goods amount on cash orders');
  assert.equal(db.dispatchRefs['TM-test-1/L1'], 'QS-991');
  assert.equal(db.statuses['TM-test-1/L1'], 'courier', 'a booked line is shown as with the courier');
  assert.equal(db.bookings[ok.shipmentId].quickshipper.trackingUrl, 'https://track.example/991');
  assert.equal(dispatchQueue(db).length, 0);
  assert.deepEqual(db.pickupCoords[PICKUP], ok.pickupPoint, 'pickup coordinates are remembered');
  // Booking again returns the same booking without a second request.
  const again = await bookShipment(ok, { ...store(db), fetcher: async () => { throw new Error('must not call QuickShipper'); } });
  assert.equal(again.ok, true); assert.equal(again.recovered, true);

  // Prepaid orders send no cash collection.
  assert.equal(orderBody({ ...{ shipmentId: 'x', pickup: { address: 'a', comment: '', name: 'n', phone: '599112233', latitude: 41.7, longitude: 44.7 }, dropOff: { address: 'b', comment: '', name: 'm', phone: '599112233', latitude: 41.7, longitude: 44.7 }, providerId: 1, feeId: 'f', parcel: { weight: 1, width: 1, height: 1, length: 1 }, goodsValue: 50, cashDue: 0, comment: '' } }).cashOnDelivery, undefined);

  // 2. Clear refusal: nothing recorded, safe to retry immediately.
  db = freshDb();
  const r2 = await bookShipment(input(db), { ...store(db), fetcher: async (url) => String(url).includes('connect/token') ? token() : Response.json({ success: false, userMessage: 'Provider unavailable' }, { status: 400 }) });
  assert.equal(r2.ok, false); assert.equal(r2.code, 'rejected'); assert.equal(r2.message, 'Provider unavailable');
  assert.equal(db.courierRequests?.[input(db).shipmentId], undefined);
  assert.equal(dispatchQueue(db).length, 1);

  // 3. Timeout: marked unclear. The next attempt looks it up instead of creating another booking.
  const r3 = await bookShipment(input(db), { ...store(db), fetcher: async (url) => { if (String(url).includes('connect/token')) return token(); throw new TypeError('network'); } });
  assert.equal(r3.code, 'unknown');
  assert.equal(db.courierRequests[input(db).shipmentId].state, 'unknown');
  let creates = 0;
  const r4 = await bookShipment(input(db), { ...store(db), fetcher: async (url, o) => {
    if (String(url).includes('connect/token')) return token();
    if (o?.method === 'POST') { creates++; return Response.json({ success: true, orderId: 1 }); }
    assert.equal(url.searchParams.get('IntegrationOrderId'), input(db).shipmentId);
    return Response.json({ success: true, items: [{ id: 555, externalOrderId: input(db).shipmentId, status: 'Accepted', trackingUrl: 'https://track.example/555' }] });
  } });
  assert.equal(creates, 0, 'no second booking after an unclear answer');
  assert.equal(r4.ok, true); assert.equal(r4.reference, 'QS-555'); assert.equal(r4.recovered, true);

  // 4. Unclear answer and the lookup finds nothing: operator must check before booking again.
  db = freshDb('card');
  await bookShipment(input(db), { ...store(db), fetcher: async (url) => String(url).includes('connect/token') ? token() : new Response('oops', { status: 502 }) });
  const listEmpty = async (url, o) => String(url).includes('connect/token') ? token() : o?.method === 'POST' ? Response.json({ success: true, orderId: 77, trackingUrl: 'javascript:alert(1)' }) : Response.json({ success: true, items: [] });
  const r5 = await bookShipment(input(db), { ...store(db), fetcher: listEmpty });
  assert.equal(r5.code, 'check');
  const r6 = await bookShipment(input(db, { confirmNotBooked: true }), { ...store(db), fetcher: listEmpty });
  assert.equal(r6.ok, true); assert.equal(r6.reference, 'QS-77');
  assert.equal(db.bookings[input.length ? Object.keys(db.bookings)[0] : ''].quickshipper.trackingUrl, '', 'unsafe tracking links are dropped');

  // 5. A request still being sent blocks a second click.
  db = freshDb();
  const job = input(db); db.courierRequests = { [job.shipmentId]: { state: 'sending', at: Date.now() } };
  const r7 = await bookShipment(job, { ...store(db), fetcher: async () => { throw new Error('must not call'); } });
  assert.equal(r7.code, 'busy');

  console.log('QuickShipper booking checks passed.');
})().catch((e) => { console.error(e); process.exitCode = 1; });
