require('dotenv').config();
const { test } = require('node:test');
const assert = require('node:assert/strict');
const database = require('../../src/config/database');

test('liveness endpoint responds without opening SQL or creating a session', async () => {
  const original = database.connect;
  let calls = 0;
  database.connect = async () => { calls++; throw new Error('Unexpected SQL call during liveness check'); };
  let server;
  try {
    const app = require('../../src/app');
    server = app.listen(0,'127.0.0.1');
    await new Promise(resolve=>server.once('listening',resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/healthz`);
    assert.equal(response.status,200);
    assert.deepEqual(await response.json(),{status:'ok'});
    assert.equal(response.headers.get('set-cookie'),null);
    assert.equal(calls,0);
  } finally {
    database.connect = original;
    if(server) await new Promise(resolve=>server.close(resolve));
  }
});
