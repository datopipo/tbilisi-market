import assert from 'node:assert/strict';
const origin = process.env.ADMIN_TEST_ORIGIN || 'http://127.0.0.1:3100';
const password = process.env.ADMIN_TEST_PASSWORD;
if (!password) throw new Error('Set ADMIN_TEST_PASSWORD for the running test server.');
let cookie = '';
async function request(path, method = 'GET', body, extra = {}) {
  const response = await fetch(origin + path, { method, headers: { Origin: origin, Cookie: cookie, 'Content-Type': 'application/json', ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { response, data: await response.json() };
}
assert.equal((await request('/api/admin/catalog')).response.status, 401);
assert.equal((await request('/api/admin/session', 'POST', { password }, { Origin: 'https://other.example' })).response.status, 403);
assert.equal((await request('/api/admin/session', 'POST', { password: 'incorrect' })).response.status, 401);
const login = await request('/api/admin/session', 'POST', { password });
assert.equal(login.response.status, 200);
assert.match(login.response.headers.get('set-cookie'), /HttpOnly/i);
cookie = login.response.headers.get('set-cookie').split(';')[0];
const { data: before } = await request('/api/admin/catalog');
assert.ok(before.document.products.length > 0);
const original = before.document.products[0];
const editable = p => ({ nameEn: p.name.en, nameKa: p.name.ka, brand: p.brand, category: p.category, price: p.price, oldPrice: p.oldPrice ?? null, stock: p.stock });
const body = { id: original.id, revision: before.revision, product: editable(original) };
assert.equal((await request('/api/admin/catalog', 'PATCH', body, { Origin: 'https://other.example' })).response.status, 403);
assert.equal((await request('/api/admin/catalog', 'PATCH', { ...body, product: { ...body.product, stock: -1 } })).response.status, 400);
assert.equal((await request('/api/admin/catalog', 'PATCH', { ...body, product: { ...body.product, price: 0 } })).response.status, 400);
assert.equal((await request('/api/admin/catalog', 'PATCH', { ...body, product: { ...body.product, category: 'unknown' } })).response.status, 400);
const saved = await request('/api/admin/catalog', 'PATCH', { ...body, product: { ...body.product, stock: original.stock + 1 } });
assert.equal(saved.response.status, 200);
try {
  assert.equal(saved.data.document.products[0].stock, original.stock + 1);
  const read = await request('/api/admin/catalog');
  assert.equal(read.data.document.products[0].stock, original.stock + 1);
  assert.equal((await request('/api/admin/catalog', 'PATCH', body)).response.status, 409);
} finally {
  const current = await request('/api/admin/catalog');
  const restored = await request('/api/admin/catalog', 'PATCH', { ...body, revision: current.data.revision });
  assert.equal(restored.response.status, 200);
  assert.equal(restored.data.document.products[0].stock, original.stock);
}
const logout = await request('/api/admin/session', 'DELETE');
assert.equal(logout.response.status, 200);
cookie = '';
assert.equal((await request('/api/admin/catalog')).response.status, 401);
console.log('PASS: authentication, origin protection, input validation, save/read persistence, stale-write protection, restoration, logout.');
