const cloud = process.env.DB_AUTH === 'sql' || process.env.VERCEL === '1';
const sql = cloud ? require('mssql') : require('mssql/msnodesqlv8');

const config = cloud ? {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: 1433,
  options: { encrypt: true, trustServerCertificate: false },
  pool: { min: 0, max: 5, idleTimeoutMillis: 1000 },
  connectionTimeout: 60000,
  requestTimeout: 60000
} : {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  driver: 'ODBC Driver 18 for SQL Server',
  options: {
    instanceName: process.env.DB_INSTANCE,
    trustedConnection: true,
    trustServerCertificate: true,
    encrypt: false
  }
};

const pool = new sql.ConnectionPool(config);
let connecting;
pool.on('error', error => console.error('SQL connection error:', error.code || error.name));

// Reuse one pool per function instance; concurrent requests share the same connection attempt.
async function connect() {
  if (pool.connected) return pool;
  if (!connecting) {
    connecting = pool.connect().catch(error => {
      connecting = null;
      throw error;
    });
  }
  try { return await connecting; }
  finally { if (!pool.connecting) connecting = null; }
}

module.exports = { sql, pool, connect, cloud };
