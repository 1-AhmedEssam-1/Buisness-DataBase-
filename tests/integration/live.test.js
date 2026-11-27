require('dotenv').config();
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../../src/config/database');
const app = require('../../src/app');
const pages = require('../../src/ui/pages');
let server, base;
const accounts = {
  customer: ['ahmed.salem', 'Pass@017'], partner: ['tarek.fouad', 'Pass@004'],
  rider: ['ali.ibrahim', 'Pass@012'], admin: ['mona.hassan', 'Pass@001']
};
const sessions = {};

before(async () => {
  await pool.connect();
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  for (const [role, [username, password]] of Object.entries(accounts)) {
    const response = await fetch(base + '/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ username, password, role }) });
    assert.equal(response.status, 302, `${role} login failed`);
    sessions[role] = response.headers.get('set-cookie').split(';')[0];
  }
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  await pool.close();
});

for (const role of Object.keys(accounts)) {
  for (const page of [...Object.keys(pages[role]), 'password']) {
    test(`live ${role}/${page}`, async () => {
      let query = '';
      if (page === 'business-details') query = '?business=1';
      if (page === 'order-details') {
        const result = await pool.request().query('SELECT TOP 1 order_id FROM dbo.My_Order_History(17) ORDER BY order_id');
        if (!result.recordset.length) return;
        query = `?order=${result.recordset[0].order_id}`;
      }
      const response = await fetch(`${base}/${role}/${page === 'home' ? '' : page}${query}`, { headers: { cookie: sessions[role] } });
      assert.equal(response.status, 200, await response.text());
    });
  }
}

test('anonymous visitors cannot open live pages', async () => {
  const response = await fetch(base + '/customer/cart', { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.match(response.headers.get('location'), /login/);
});
test('customer cannot open admin pages', async () => {
  const response = await fetch(base + '/admin', { headers: { cookie: sessions.customer } });
  assert.equal(response.status, 403);
});
test('zone administrator cannot open super-admin management or platform reports', async () => {
  const login = await fetch(base + '/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ role: 'admin', username: 'karim.adel', password: 'Pass@002' }) });
  assert.equal(login.status, 302);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const home = await fetch(base + '/admin', { headers: { cookie } });
  assert.equal(home.status, 200);
  assert.doesNotMatch(await home.text(), /href="\/admin\/admins"/);
  for (const path of ['/admin/admins', '/admin/revenue', '/admin/riders', '/admin/market']) {
    assert.equal((await fetch(base + path, { headers: { cookie } })).status, 403);
  }
});
test('mutations reject missing form token', async () => {
  const response = await fetch(base + '/customer/actions/cancel', { method: 'POST', headers: { cookie: sessions.customer }, body: new URLSearchParams({ order_id: '1' }) });
  assert.equal(response.status, 403);
});
test('checkout shows the place-order form and orders does not', async () => {
  const checkout = await (await fetch(base + '/customer/checkout', { headers: { cookie: sessions.customer } })).text();
  const active = (await pool.request().query('SELECT COUNT(*) AS n FROM dbo.h_CartItems(dbo.h_MyActiveCart(17))')).recordset[0].n;
  if(active){ assert.match(checkout, /action="\/customer\/actions\/checkout"/); assert.match(checkout, /Place order/); }
  else assert.match(checkout, /Your bag is waiting/);
  const orders = await (await fetch(base + '/customer/orders', { headers: { cookie: sessions.customer } })).text();
  assert.doesNotMatch(orders, /action="\/customer\/actions\/checkout"/);
});
test('customer cannot read another customer order', async () => {
  const result = await pool.request().query('SELECT TOP 1 o.order_id FROM Orders o JOIN Cart c ON c.cart_id=o.cart_id WHERE c.customer_id<>17');
  if (!result.recordset.length) return;
  const response = await fetch(`${base}/customer/order-details?order=${result.recordset[0].order_id}`, { headers: { cookie: sessions.customer } });
  assert.equal(response.status, 403);
});
test('ownership guard blocks cancellation before SQL changes', async () => {
  const html = await (await fetch(base + '/customer/password', { headers: { cookie: sessions.customer } })).text();
  const csrf = html.match(/name="_csrf" value="([^"]+)"/)[1];
  const result = await pool.request().query('SELECT TOP 1 o.order_id FROM Orders o JOIN Cart c ON c.cart_id=o.cart_id WHERE c.customer_id<>17');
  if (!result.recordset.length) return;
  const response = await fetch(base + '/customer/actions/cancel', { method: 'POST', headers: { cookie: sessions.customer }, body: new URLSearchParams({ _csrf: csrf, order_id: result.recordset[0].order_id }) });
  assert.equal(response.status, 403);
});
test('invalid quantities are rejected before SQL changes', async () => {
  const html = await (await fetch(base + '/customer/password', { headers: { cookie: sessions.customer } })).text();
  const csrf = html.match(/name="_csrf" value="([^"]+)"/)[1];
  const response = await fetch(base + '/customer/actions/add-item', { method: 'POST', headers: { cookie: sessions.customer }, body: new URLSearchParams({ _csrf: csrf, cart_id: '1', product_id: '1', quantity: '11', notes: '' }) });
  assert.equal(response.status, 400);
});

test('temporary customer can register, manage an address/card, and use a cart', async () => {
  const suffix = Date.now().toString();
  const username = `webtest${suffix}`;
  let customer;
  try {
    const registration = await fetch(base + '/register', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ role: 'customer', first_name: 'Web', last_name: 'Test', username, password: 'Test@123', email: `${username}@example.test`, phone: suffix.slice(-11), dob: '2000-01-01' }) });
    assert.equal(registration.status, 302, await registration.text());
    customer = (await pool.request().input('username', username).query('SELECT user_id FROM Users WHERE username=@username')).recordset[0].user_id;
    const response = await fetch(base + '/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ role: 'customer', username, password: 'Test@123' }) });
    const cookie = response.headers.get('set-cookie').split(';')[0];
    const html = await (await fetch(base + '/customer/password', { headers: { cookie } })).text();
    const csrf = html.match(/name="_csrf" value="([^"]+)"/)[1];
    const post = async (path, data) => {
      const result = await fetch(base + path, { method: 'POST', redirect: 'manual', headers: { cookie }, body: new URLSearchParams({ _csrf: csrf, ...data }) });
      assert.ok([200, 302].includes(result.status), await result.text());
    };
    await post('/customer/addresses', { description: 'Temporary web integration address', zone_id: '1' });
    const address = (await pool.request().input('id', customer).query('SELECT address_id FROM Address WHERE customer_id=@id')).recordset[0];
    assert.ok(address);
    await post(`/customer/addresses/${address.address_id}/update`, { description: 'Temporary updated address', zone_id: '1' });
    await post('/customer/cards', { card_no: '4111111111111111', card_holder_name: 'Web Test', expiration_date: '2035-01-01' });
    assert.equal((await pool.request().input('id', customer).query('SELECT COUNT(*) AS n FROM Card WHERE customer_id=@id')).recordset[0].n, 1);
    const product = (await pool.request().query("SELECT TOP 1 p.product_id FROM Product p JOIN Business b ON b.business_id=p.business_id WHERE b.zone_id=1 AND b.status='Active' AND p.is_available=1")).recordset[0];
    assert.ok(product, 'Seed should have an available product in zone 1');
    const menu = await (await fetch(base + '/customer/business-details?business=1', { headers: { cookie } })).text();
    assert.match(menu, /data-shop-add/);
    assert.match(menu, /Add to cart/);
    assert.doesNotMatch(menu, /<h2>Your account<\/h2>/);
    assert.match(menu, /account-popover/);
    const added = await fetch(base + '/customer/actions/add-item', { method:'POST', headers:{cookie, Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,product_id:String(product.product_id),quantity:'1',notes:'Integration test'}) });
    assert.equal(added.status,200);
    const addition = await added.json(); assert.equal(addition.count,1); assert.equal(addition.message,'Added to your bag.');
    const cart = addition.cartId;
    assert.equal((await pool.request().input('cart', cart).query('SELECT quantity FROM CartItem WHERE cart_id=@cart')).recordset[0].quantity, 1);
    const checkout = await (await fetch(base+'/customer/checkout',{headers:{cookie}})).text();
    assert.match(checkout,/action="\/customer\/actions\/checkout"/);
    assert.match(checkout,/Place order/);
    assert.doesNotMatch(checkout,/Export CSV|<h2>Your account<\/h2>|Start a new cart/);
    const tooMany = await fetch(base+'/customer/actions/add-item',{method:'POST',headers:{cookie,Accept:'application/json'},body:new URLSearchParams({_csrf:csrf,product_id:String(product.product_id),quantity:'10'})});
    assert.equal(tooMany.status,400); assert.equal((await tooMany.json()).code,-6);
    await post('/customer/actions/favorite', { item_id: String(product.product_id), item_type: 'Product' });
    assert.equal((await pool.request().input('id', customer).query('SELECT COUNT(*) AS n FROM Favorite_Product WHERE customer_id=@id')).recordset[0].n, 1);
    await post('/customer/actions/remove-item', { cart_id: String(cart), product_id: String(product.product_id) });
    assert.equal((await pool.request().input('cart', cart).query('SELECT COUNT(*) AS n FROM CartItem WHERE cart_id=@cart')).recordset[0].n, 0);
    const logout = await fetch(base + '/logout', { method: 'POST', redirect: 'manual', headers: { cookie } });
    assert.equal(logout.status, 302);
    const afterLogout = await fetch(base + '/customer', { redirect: 'manual', headers: { cookie } });
    assert.equal(afterLogout.status, 302);
  } finally {
    // Only remove records belonging to the account created by this test.
    if (customer) await pool.request().input('id', customer).query('DELETE FROM Favorite_Product WHERE customer_id=@id; DELETE FROM CartItem WHERE cart_id IN (SELECT cart_id FROM Cart WHERE customer_id=@id); DELETE FROM Cart WHERE customer_id=@id; DELETE FROM Card WHERE customer_id=@id; DELETE FROM Address WHERE customer_id=@id; DELETE FROM Customer WHERE customer_id=@id; DELETE FROM User_Phone WHERE user_id=@id; DELETE FROM Users WHERE user_id=@id;');
  }
});

test('isolated partner/admin/customer/rider flow checks out, refunds, delivers and rates', async () => {
  const suffix = Date.now().toString();
  const zoneName = `Web integration ${suffix}`;
  const users = [];
  let zone, business;
  async function login(role, username, password = 'Test@123') {
    const response = await fetch(base + '/login', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ role, username, password }) });
    assert.equal(response.status, 302, await response.text());
    const cookie = response.headers.get('set-cookie').split(';')[0];
    const html = await (await fetch(`${base}/${role}/password`, { headers: { cookie } })).text();
    return { cookie, csrf: html.match(/name="_csrf" value="([^"]+)"/)[1], role };
  }
  async function submit(session, path, values = {}) {
    const response = await fetch(base + path, { method: 'POST', redirect: 'manual', headers: { cookie: session.cookie }, body: new URLSearchParams({ _csrf: session.csrf, ...values }) });
    assert.ok([200, 302].includes(response.status), `${path}: ${await response.text()}`);
  }
  async function scalar(statement, values = {}) {
    const request = pool.request();
    for (const [key, value] of Object.entries(values)) request.input(key, value);
    return (await request.query(statement)).recordset[0];
  }
  async function register(role, index, extra = {}) {
    const username = `flow${index}${suffix}`;
    const response = await fetch(base + '/register', { method: 'POST', redirect: 'manual', body: new URLSearchParams({ role, first_name: 'Integration', last_name: role, username, password: 'Test@123', email: `${username}@example.test`, phone: `${index}${suffix.slice(-10)}`, dob: '2000-01-01', ...extra }) });
    assert.equal(response.status, 302, await response.text());
    const user = await scalar('SELECT user_id FROM Users WHERE username=@name', { name: username });
    assert.ok(user);
    users.push(user.user_id);
    return { ...await login(role, username), id: user.user_id };
  }
  try {
    const admin = await login('admin', ...accounts.admin);
    await submit(admin, '/admin/actions/zone', { zone_name: zoneName, delivery_fee: '10' });
    zone = (await scalar('SELECT zone_id FROM Zone WHERE zone_name=@name', { name: zoneName })).zone_id;
    await submit(admin, '/admin/actions/fee', { zone_id: zone, new_fee: '12' });
    const partner = await register('partner', '7');
    const rider = await register('rider', '8', { vehicle_type: 'Bicycle', plate_no: `T${suffix}`, license_no: `L${suffix}`, zone_id: zone });
    const customer = await register('customer', '9');
    await submit(partner, '/partner/actions/register', { name: `Test business ${suffix}`, description: 'Temporary integration business', link_website: '', zone_id: zone, opening_hour: '00:00', closing_hour: '00:00', expected_delivery_time: '20', phone: '', business_type: 'Restaurant', cuisine_type: 'Test', food_category: 'Test', pharmacy_type: '' });
    business = (await scalar('SELECT business_id FROM Business WHERE partner_id=@id', { id: partner.id })).business_id;
    await submit(admin, '/admin/actions/approve', { business_id: business });
    assert.equal((await scalar('SELECT status FROM Business WHERE business_id=@id', { id: business })).status, 'Active');
    await submit(partner, '/partner/actions/product', { business_id: business, product_id: '', name: 'Test bowl', description: 'Temporary product', category: 'Test', price: '100', is_available: '1' });
    const product = (await scalar('SELECT product_id FROM Product WHERE business_id=@id', { id: business })).product_id;
    await submit(partner, '/partner/actions/promotion', { product_id: product, discount_amount: '10' });
    await submit(customer, '/customer/addresses', { description: 'Temporary flow address', zone_id: zone });
    const address = (await scalar('SELECT address_id FROM Address WHERE customer_id=@id', { id: customer.id })).address_id;
    await submit(customer, '/customer/cards', { card_no: '4111111111111111', card_holder_name: 'Integration Test', expiration_date: '2035-01-01' });
    const card = (await scalar('SELECT card_id FROM Card WHERE customer_id=@id', { id: customer.id })).card_id;
    await submit(admin, '/admin/actions/voucher', { customer_id: customer.id, promo_code: `TEST${suffix}`, is_percentage: '1', amount: '10', expiry_date: '2035-01-01' });
    const voucher = (await scalar('SELECT voucher_id FROM Voucher WHERE customer_id=@id', { id: customer.id })).voucher_id;
    await submit(customer, '/customer/actions/create-cart');
    const cart = (await scalar('SELECT cart_id FROM Cart WHERE customer_id=@id', { id: customer.id })).cart_id;
    await submit(customer, '/customer/actions/add-item', { cart_id: cart, product_id: product, quantity: '1', notes: '' });
    await submit(customer, '/customer/actions/checkout', { cart_id: cart, voucher_id: voucher, payment_method: 'Card', card_id: card });
    const first = await scalar('SELECT order_id,total_amount FROM Orders WHERE cart_id=@id', { id: cart });
    assert.ok(first, 'Checkout must create an order');
    assert.equal(Number(first.total_amount), 93);
    await submit(customer, '/customer/actions/cancel', { order_id: first.order_id });
    assert.equal((await scalar('SELECT status FROM Orders WHERE order_id=@id', { id: first.order_id })).status, 'Cancelled');
    assert.equal(Number((await scalar('SELECT wallet_balance FROM Customer WHERE customer_id=@id', { id: customer.id })).wallet_balance), 93);
    await submit(customer, '/customer/actions/reorder', { order_id: first.order_id, address_id: address });
    const nextCart = (await scalar("SELECT cart_id FROM Cart WHERE customer_id=@id AND status='Active'", { id: customer.id })).cart_id;
    await submit(customer, '/customer/actions/checkout', { cart_id: nextCart, voucher_id: voucher, payment_method: 'Wallet', card_id: '' });
    const second = await scalar('SELECT order_id FROM Orders WHERE cart_id=@id', { id: nextCart });
    assert.ok(second);
    const delivery = await scalar('SELECT d.delivery_id,d.suborder_id,d.rider_id FROM Delivery d JOIN SubOrder s ON s.suborder_id=d.suborder_id WHERE s.order_id=@id', { id: second.order_id });
    assert.equal(delivery.rider_id, rider.id);
    await submit(rider, '/rider/actions/pickup', { delivery_id: delivery.delivery_id });
    await submit(rider, '/rider/actions/delivered', { delivery_id: delivery.delivery_id });
    assert.equal((await scalar('SELECT status FROM Orders WHERE order_id=@id', { id: second.order_id })).status, 'Delivered');
    await submit(customer, '/customer/actions/feedback', { suborder_id: delivery.suborder_id, headline: 'Test feedback', description: 'Temporary integration feedback', rating: '5' });
    await submit(customer, '/customer/actions/rate-rider', { suborder_id: delivery.suborder_id, rider_rating: '5' });
    assert.equal((await scalar('SELECT rider_rating FROM Delivery WHERE delivery_id=@id', { id: delivery.delivery_id })).rider_rating, 5);
    await submit(admin, '/admin/actions/suspend', { business_id: business, reason: 'Temporary test' });
    await submit(admin, '/admin/actions/reinstate', { business_id: business });
    await submit(admin, '/admin/actions/blacklist', { customer_id: customer.id, reason: 'Temporary test' });
    await submit(admin, '/admin/actions/lift', { customer_id: customer.id });
    assert.equal((await scalar('SELECT account_status FROM Users WHERE user_id=@id', { id: customer.id })).account_status, 'Active');
  } finally {
    // All affected rows are restricted to this test's newly created accounts/zone.
    const request = pool.request();
    const names = users.map((id, index) => { request.input(`id${index}`, id); return `@id${index}`; });
    if (names.length) {
      const list = names.join(',');
      await request.query(`
        DECLARE @orders TABLE (id INT); INSERT @orders SELECT o.order_id FROM Orders o JOIN Cart c ON c.cart_id=o.cart_id WHERE c.customer_id IN (${list});
        DELETE FROM Feedback WHERE suborder_id IN (SELECT suborder_id FROM SubOrder WHERE order_id IN (SELECT id FROM @orders));
        DELETE FROM Delivery WHERE suborder_id IN (SELECT suborder_id FROM SubOrder WHERE order_id IN (SELECT id FROM @orders));
        DELETE FROM Payment WHERE order_id IN (SELECT id FROM @orders);
        DELETE FROM SubOrder WHERE order_id IN (SELECT id FROM @orders);
        DELETE FROM Orders WHERE order_id IN (SELECT id FROM @orders);
        DELETE FROM CartItem WHERE cart_id IN (SELECT cart_id FROM Cart WHERE customer_id IN (${list}));
        DELETE FROM Cart WHERE customer_id IN (${list});
        DELETE FROM Voucher WHERE customer_id IN (${list}); DELETE FROM Blacklist WHERE customer_id IN (${list});
        DELETE FROM Favorite_Product WHERE customer_id IN (${list}); DELETE FROM Favorite_Business WHERE customer_id IN (${list});
        DELETE FROM Card WHERE customer_id IN (${list}); DELETE FROM Address WHERE customer_id IN (${list});
        DELETE FROM Product WHERE business_id IN (SELECT business_id FROM Business WHERE partner_id IN (${list}));
        DELETE FROM Business_Phone WHERE business_id IN (SELECT business_id FROM Business WHERE partner_id IN (${list}));
        DELETE FROM Restaurant WHERE business_id IN (SELECT business_id FROM Business WHERE partner_id IN (${list}));
        DELETE FROM Pharmacy WHERE business_id IN (SELECT business_id FROM Business WHERE partner_id IN (${list}));
        DELETE FROM Business WHERE partner_id IN (${list});
        DELETE FROM Rider WHERE rider_id IN (${list}); DELETE FROM Partner WHERE partner_id IN (${list}); DELETE FROM Customer WHERE customer_id IN (${list});
        DELETE FROM User_Phone WHERE user_id IN (${list}); DELETE FROM Users WHERE user_id IN (${list});
      `);
    }
    if (zone) await pool.request().input('zone', zone).query('DELETE FROM Zone WHERE zone_id=@zone');
  }
});
