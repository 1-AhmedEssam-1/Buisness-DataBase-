const { sql, pool } = require('../config/database');

function request(values = {}, connection = pool) {
  const query = new sql.Request(connection);
  for (const [name, value] of Object.entries(values)) {
    query.input(name, Number.isInteger(value) ? sql.Int : sql.NVarChar(1000), value);
  }
  return query;
}

async function rows(statement, values) {
  return (await request(values).query(statement)).recordset;
}

// Keep every procedure's changes atomic, including procedures without their own transaction.
async function procedure(name, parameters) {
  const transaction = new sql.Transaction(pool);
  let rolledBack = false;
  transaction.on('rollback', () => { rolledBack = true; });
  await transaction.begin();
  try {
    const result = await request(parameters, transaction).execute(`dbo.${name}`);
    if (result.returnValue !== 0) {
      if (!rolledBack) await transaction.rollback();
    } else {
      await transaction.commit();
    }
    return result.returnValue;
  } catch (error) {
    if (!rolledBack) await transaction.rollback().catch(() => {});
    throw error;
  }
}

module.exports = { rows, procedure };
