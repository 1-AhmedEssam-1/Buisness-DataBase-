const sql = require("mssql/msnodesqlv8");

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  driver: "ODBC Driver 18 for SQL Server",
  options: {
    instanceName: process.env.DB_INSTANCE,
    trustedConnection: true,
    trustServerCertificate: true,
    encrypt: false,
  },
};

const pool = new sql.ConnectionPool(config);

module.exports = { sql, pool };
