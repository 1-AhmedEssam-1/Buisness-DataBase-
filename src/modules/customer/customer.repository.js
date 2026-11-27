const { sql, pool } = require("../../config/database");

async function getAddresses(customerId) {
  const result = await pool.request()
    .input("customer_id", sql.Int, customerId)
    .query("SELECT * FROM dbo.h_MyAddresses(@customer_id)");

  return result.recordset;
}

async function getZones() {
  const result = await pool.request()
    .query("SELECT * FROM dbo.h_ZoneList");

  return result.recordset;
}

async function getCards(customerId) {
  const result = await pool.request()
    .input("customer_id", sql.Int, customerId)
    .query("SELECT * FROM dbo.h_MyCards(@customer_id)");

  return result.recordset;
}

async function addAddress(customerId, description, zoneId) {
  // This procedure updates old addresses and inserts a new one.
  // A transaction makes those changes succeed together.
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    const result = await new sql.Request(transaction)
      .input("customer_id", sql.Int, customerId)
      .input("description", sql.VarChar(150), description)
      .input("zone_id", sql.Int, zoneId)
      .execute("dbo.Add_Customer_Address");

    if (result.returnValue !== 0) {
      await transaction.rollback();
      return result.returnValue;
    }

    await transaction.commit();
    return 0;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function changeAddress(customerId, addressId, description, zoneId, action) {
  const result = await pool.request()
    .input("customer_id", sql.Int, customerId)
    .input("address_id", sql.Int, addressId)
    .input("description", sql.VarChar(150), description)
    .input("zone_id", sql.Int, zoneId)
    .input("action", sql.VarChar(20), action)
    .execute("dbo.Update_Delete_Customer_Address");

  return result.returnValue;
}

async function activateAddress(customerId, addressId) {
  const result = await pool.request()
    .input("customer_id", sql.Int, customerId)
    .input("new_address_id", sql.Int, addressId)
    .execute("dbo.Change_Active_Address");

  return result.returnValue;
}

async function addCard(customerId, data) {
  const result = await pool.request()
    .input("customer_id", sql.Int, customerId)
    .input("card_no", sql.Char(16), data.card_no)
    .input("card_holder_name", sql.VarChar(100), data.card_holder_name)
    .input("expiration_date", sql.Date, data.expiration_date)
    .execute("dbo.Add_Card");

  return result.returnValue;
}

module.exports = {
  getAddresses,
  getZones,
  getCards,
  addAddress,
  changeAddress,
  activateAddress,
  addCard
};