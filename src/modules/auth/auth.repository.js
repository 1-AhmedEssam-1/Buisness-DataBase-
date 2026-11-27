const { sql, pool } = require("../../config/database");

async function loginCustomer(username, password) {
  const result = await pool.request()
    .input("username", sql.VarChar(30), username)
    .input("password", sql.VarChar(30), password)
    .query(`
      SELECT user_id, first_name, username
      FROM dbo.Users
      WHERE username = @username
        AND dbo.CustomerLoginValidation(@username, @password) = 1
    `);

  return result.recordset[0];
}

async function registerCustomer(data) {
  const result = await pool.request()
    .input("first_name", sql.VarChar(30), data.first_name)
    .input("middle_name", sql.VarChar(30), data.middle_name || null)
    .input("last_name", sql.VarChar(30), data.last_name)
    .input("username", sql.VarChar(30), data.username)
    .input("password", sql.VarChar(30), data.password)
    .input("email", sql.VarChar(100), data.email)
    .input("phone", sql.Char(11), data.phone)
    .input("dob", sql.Date, data.dob)
    .execute("dbo.Customer_Register");

  return result.returnValue;
}

module.exports = { loginCustomer, registerCustomer };