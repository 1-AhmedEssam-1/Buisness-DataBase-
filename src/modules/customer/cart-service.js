const { sql, pool } = require('../../config/database');

// A customer lock serializes simultaneous clicks. A failed addition also rolls back a newly created cart.
async function addItem(customerId, productId, quantity, notes = null, requestedCart = null) {
  const transaction = new sql.Transaction(pool);
  let rolledBack = false;
  transaction.on('rollback', () => { rolledBack = true; });
  await transaction.begin();
  const request = () => new sql.Request(transaction);
  try {
    await request().input('customer', sql.Int, customerId).query('SELECT customer_id FROM Customer WITH (UPDLOCK,HOLDLOCK) WHERE customer_id=@customer');
    let cart = (await request().input('customer', sql.Int, customerId).query('SELECT dbo.h_MyActiveCart(@customer) AS id')).recordset[0].id;
    if (requestedCart && requestedCart !== cart) {
      await transaction.rollback();
      return { code: -4 };
    }
    if (!cart) {
      const created = await request().input('customer_id', sql.Int, customerId).execute('dbo.Create_Cart');
      if (created.returnValue !== 0) { await transaction.rollback(); return { code: created.returnValue }; }
      cart = (await request().input('customer', sql.Int, customerId).query('SELECT dbo.h_MyActiveCart(@customer) AS id')).recordset[0].id;
    }
    const added = await request().input('cart_id', sql.Int, cart).input('product_id', sql.Int, productId)
      .input('quantity', sql.Int, quantity).input('notes', sql.VarChar(255), notes).execute('dbo.Add_To_Cart');
    if (added.returnValue !== 0) { await transaction.rollback(); return { code: added.returnValue }; }
    const summary = (await request().input('cart', sql.Int, cart).query('SELECT COALESCE(SUM(quantity),0) AS count,COALESCE(SUM(line_total),0) AS subtotal FROM dbo.h_CartItems(@cart)')).recordset[0];
    await transaction.commit();
    return { code: 0, cartId: cart, count: summary.count, subtotal: summary.subtotal };
  } catch (error) {
    if (!rolledBack) await transaction.rollback().catch(() => {});
    throw error;
  }
}
module.exports = { addItem };
