const { rows } = require('../utils/sql-access');
const { invalid } = require('../utils/input');

async function assertOwnership(user, scope, values) {
  if (!scope) return;
  const checks = {
    cart: ['SELECT 1 AS ok FROM Cart WHERE cart_id=@record AND customer_id=@user', values.cart_id],
    order: ['SELECT 1 AS ok FROM Orders o JOIN Cart c ON c.cart_id=o.cart_id WHERE o.order_id=@record AND c.customer_id=@user', values.order_id],
    suborder: ['SELECT 1 AS ok FROM SubOrder s JOIN Orders o ON o.order_id=s.order_id JOIN Cart c ON c.cart_id=o.cart_id WHERE s.suborder_id=@record AND c.customer_id=@user', values.suborder_id],
    business: ['SELECT 1 AS ok FROM Business WHERE business_id=@record AND partner_id=@user', values.business_id],
    product: ['SELECT 1 AS ok FROM Product p JOIN Business b ON b.business_id=p.business_id WHERE p.product_id=@record AND b.partner_id=@user', values.product_id],
    delivery: ['SELECT 1 AS ok FROM Delivery WHERE delivery_id=@record AND rider_id=@user', values.delivery_id],
    address: ['SELECT 1 AS ok FROM Address WHERE address_id=@record AND customer_id=@user', values.address_id]
  };
  if (scope === 'order-address') {
    await assertOwnership(user, 'order', values);
    return assertOwnership(user, 'address', values);
  }
  if (scope === 'business-product') {
    await assertOwnership(user, 'business', values);
    if (values.product_id) await assertOwnership(user, 'product', values);
    return;
  }
  const [statement, record] = checks[scope];
  if (!(await rows(statement, { record, user: user.id })).length) {
    const error = new Error('This record is not available to your account.');
    error.status = 403;
    throw error;
  }
}

function parseField(descriptor, body) {
  const input = require('../utils/input');
  const [name, specification] = descriptor.split(':');
  const optional = specification.endsWith('?');
  const type = specification.replace(/\?$/, '');
  const value = body[name];
  if (optional && (value == null || value === '')) return [name, null];
  if (type.includes('|')) return [name, input.choice(value, type.split('|'))];
  if (type === 'id') return [name, input.integer(value)];
  if (type === 'money') return [name, input.money(value)];
  if (type === 'date') return [name, input.date(value)];
  if (type === 'quantity' || type === 'rating') {
    const number = input.integer(value);
    if (number > (type === 'rating' ? 5 : 10)) invalid('The quantity or rating is outside the allowed range.');
    return [name, number];
  }
  if (type === 'phone') {
    if (typeof value !== 'string' || !/^\d{11}$/.test(value)) invalid('Enter an 11-digit phone number.');
    return [name, value];
  }
  if (type === 'time') {
    if (typeof value !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value)) invalid('Enter a valid time.');
    return [name, value];
  }
  if (type === 'email') {
    const email = input.text(value, 100);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Enter a valid email.');
    return [name, email];
  }
  if (type.startsWith('password')) {
    if (typeof value !== 'string' || !value || value.length > 30) invalid('Enter a password of up to 30 characters.');
    return [name, value];
  }
  return [name, input.text(value, Number(type.replace('text', '')))];
}
module.exports = { assertOwnership, parseField };
