const { sql, pool } = require("../../config/database");


// The SQL function name comes only from this fixed list.
const loginFunctions = {
  customer: "CustomerLoginValidation",
  partner: "PartnerLoginValidation",
  rider: "RiderLoginValidation",
  admin: "AdminLoginValidation"
};

async function loginUser(username, password, role) {
  const functionName = loginFunctions[role];

  if (!functionName) return null;

  const result = await pool.request()
    .input("username", sql.VarChar(30), username)
    .input("password", sql.VarChar(30), password)
    .query(`
      SELECT user_id, first_name, last_name, username
      FROM dbo.Users
      WHERE username = @username
        AND dbo.${functionName}(@username, @password) = 1
    `);

  return result.recordset[0] || null;
}


async function registerCustomer(data, role = 'customer') {
  const procedures = { customer: 'Customer_Register', partner: 'Partner_Register', rider: 'Rider_Register' };
  if (!Object.hasOwn(procedures, role)) throw new Error('Invalid registration role');
  const request = pool.request()
    .input('first_name', sql.VarChar(30), data.first_name)
    .input('middle_name', sql.VarChar(30), data.middle_name || null)
    .input('last_name', sql.VarChar(30), data.last_name)
    .input('username', sql.VarChar(30), data.username)
    .input('password', sql.VarChar(30), data.password)
    .input('email', sql.VarChar(100), data.email)
    .input('phone', sql.Char(11), data.phone)
    .input('dob', sql.Date, data.dob);
  if (role === 'rider') {
    request.input('vehicle_type', sql.VarChar(30), data.vehicle_type)
      .input('plate_no', sql.VarChar(15), data.plate_no)
      .input('license_no', sql.VarChar(20), data.license_no)
      .input('zone_id', sql.Int, Number(data.zone_id));
  }
  return (await request.execute(`dbo.${procedures[role]}`)).returnValue;
}

module.exports = {  loginUser, registerCustomer };
