const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('./gateway');

async function listen(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}
async function fixture(t, handler, timeout = 1000) {
  const ai = http.createServer(handler);
  const aiUrl = await listen(ai);
  const server = http.createServer(createApp({ aiUrl, timeout }));
  const url = await listen(server);
  t.after(() => { server.closeAllConnections(); server.close(); ai.closeAllConnections(); ai.close(); });
  return url;
}
test('forwards request and wraps created draft', async t => {
  const url = await fixture(t, (req, res) => {
    assert.equal(req.url, '/blogs/outline');
    let body = ''; req.on('data', chunk => body += chunk);
    req.on('end', () => { assert.equal(JSON.parse(body).topic, 'Solar energy'); res.writeHead(201, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ id: 'saved' })); });
  });
  const result = await fetch(`${url}/api/blogs/outline`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: 'Solar energy' }) });
  assert.equal(result.status, 201); assert.deepEqual(await result.json(), { success: true, data: { id: 'saved' } });
});
test('preserves validation errors without exposing input values', async t => {
  const url = await fixture(t, (_req, res) => { res.writeHead(422, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ detail: [{ loc: ['body', 'topic'], msg: 'Too short', input: 'private input' }] })); });
  const result = await fetch(`${url}/api/blogs`);
  assert.equal(result.status, 422); assert.equal((await result.json()).error, 'topic: Too short');
});
test('timeouts return actionable 504', async t => {
  const url = await fixture(t, () => {}, 20);
  const result = await fetch(`${url}/api/blogs`);
  assert.equal(result.status, 504); assert.match((await result.json()).error, /saved progress/);
});
test('sanitizes unexpected upstream failures', async t => {
  const url = await fixture(t, (_req, res) => { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ detail: 'secret-token traceback' })); });
  const result = await fetch(`${url}/api/blogs`);
  assert.equal(result.status, 500); assert.doesNotMatch(JSON.stringify(await result.json()), /secret-token/);
});
test('keeps legacy chat validation and rejects malformed JSON', async t => {
  const url = await fixture(t, () => { assert.fail('Must not forward invalid input'); });
  const result = await fetch(`${url}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(result.status, 400);
  const malformed = await fetch(`${url}/api/blogs/outline`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(malformed.status, 400);
});
