require('dotenv').config();
const { pool } = require('../../src/config/database');
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../../src/app");
const pages = require("../../src/ui/pages");
let server;
let base;

before(async () => {
  await pool.connect();
  server = await new Promise(resolve => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { if(server) await new Promise(resolve => server.close(resolve)); await pool.close(); });

const routes = ["/", "/login", "/register", "/login?role=admin", "/register?role=rider",
  ...Object.entries(pages).flatMap(([role, entries]) => Object.keys(entries).map(page => `/preview/${role}${page === "home" ? "" : "/" + page}`))];

for (const route of routes) {
  test(`${route} renders with working internal navigation and assets`, async () => {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<html lang="en">/);
    assert.match(html, /Dashly/);
    if (route.startsWith("/preview/")) assert.match(html, /Design preview/);
    const targets = [...new Set([...html.matchAll(/(?:href|src)="(\/[^"#]*)"/g)].map(match => match[1].replaceAll("&amp;", "&")))];
    for (const target of targets) {
      const linked = await fetch(base + target);
      assert.equal(linked.status, 200, `${route} has a broken link or asset: ${target}`);
    }
  });
}

test("unknown pages return the custom 404", async () => {
  const response = await fetch(base + "/preview/customer/does-not-exist");
  assert.equal(response.status, 404);
  assert.match(await response.text(), /off the beaten path/);
});

test("preview routes reject unknown roles without SQL access", async () => {
  const response = await fetch(base + "/preview/not-a-role");
  assert.equal(response.status, 404);
});
