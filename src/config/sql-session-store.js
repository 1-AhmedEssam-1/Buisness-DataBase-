const session = require('express-session');
const { createHash } = require('node:crypto');
const { sql, connect } = require('./database');

const hash = id => createHash('sha256').update(id).digest('hex');
function expiration(data) {
  const value = data.cookie?.expires;
  const time = value ? new Date(value).getTime() : Date.now() + 60 * 60 * 1000;
  return new Date(Number.isFinite(time) ? time : Date.now() + 60 * 60 * 1000);
}

// Stateless hosts share sessions through SQL instead of keeping them in process memory.
class SqlSessionStore extends session.Store {
  async query(id) {
    return (await connect()).request().input('hash', sql.Char(64), hash(id));
  }

  get(id, callback) {
    this.query(id).then(request => request.query(`
      SELECT session_data FROM dbo.WebSessions
      WHERE session_hash=@hash AND expires_at>SYSUTCDATETIME()
    `)).then(result => callback(null, result.recordset[0] ? JSON.parse(result.recordset[0].session_data) : null))
      .catch(callback);
  }

  set(id, data, callback = () => {}) {
    this.query(id).then(request => request
      .input('data', sql.NVarChar(sql.MAX), JSON.stringify(data))
      .input('expires', sql.DateTime2(3), expiration(data))
      .query(`
        SET XACT_ABORT ON;
        BEGIN TRANSACTION;
        UPDATE dbo.WebSessions WITH (UPDLOCK,SERIALIZABLE)
        SET session_data=@data,expires_at=@expires WHERE session_hash=@hash;
        IF @@ROWCOUNT=0
          INSERT dbo.WebSessions(session_hash,session_data,expires_at) VALUES(@hash,@data,@expires);
        DELETE TOP (100) FROM dbo.WebSessions WHERE expires_at<=SYSUTCDATETIME();
        COMMIT TRANSACTION;
      `)).then(() => callback()).catch(callback);
  }

  touch(id, data, callback = () => {}) {
    this.query(id).then(request => request.input('expires', sql.DateTime2(3), expiration(data)).query(`
      UPDATE dbo.WebSessions SET expires_at=@expires WHERE session_hash=@hash
    `)).then(() => callback()).catch(callback);
  }

  destroy(id, callback = () => {}) {
    this.query(id).then(request => request.query('DELETE FROM dbo.WebSessions WHERE session_hash=@hash'))
      .then(() => callback()).catch(callback);
  }
}

module.exports = SqlSessionStore;
