/* Tests for sync-worker/worker.js (mocked KV) and docs/sync-core.js.
   Run: node tools/test-sync.mjs */
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { handleRequest, syncCodeProblem, progressPayloadProblem } from '../sync-worker/worker.js';

const require = createRequire(import.meta.url);
const syncCore = require('../docs/sync-core.js');

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log('ok -', name);
}

const CODE = 'K7QX-3MNP-9RTW-4HJD-8FGB';
const ORIGIN = 'https://faraz-ibrar.github.io';
const payload = {
  app: 'deutsch-daily-srs', version: 1, exportedAt: '2026-12-30T00:00:00.000Z',
  state: { 'hund|dog': { ease: 2.5, interval: 3, reps: 2, lapses: 0, due: 1, last: 1, updatedAt: 1 } },
  selection: { topics: ['Nature & weather'], direction: 'en-de', size: 20 }
};

function mockEnv() {
  const store = new Map();
  return {
    store,
    SYNC_KV: {
      get: async key => (store.has(key) ? store.get(key) : null),
      put: async (key, value) => { store.set(key, value); }
    }
  };
}
function req(path, { method = 'GET', code, body, origin = ORIGIN } = {}) {
  const headers = {};
  if (origin) headers.Origin = origin;
  if (code) headers['X-Sync-Code'] = code;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request('https://deutsch-daily-sync.example.workers.dev' + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body)
  });
}

await check('health check', async () => {
  const res = await handleRequest(req('/'), mockEnv());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: 'deutsch-daily-sync' });
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});

await check('CORS preflight and origin allowlist', async () => {
  const env = mockEnv();
  const pre = await handleRequest(req('/progress', { method: 'OPTIONS' }), env);
  assert.equal(pre.status, 204);
  assert.match(pre.headers.get('Access-Control-Allow-Headers'), /X-Sync-Code/);
  const local = await handleRequest(req('/', { origin: 'http://localhost:4173' }), env);
  assert.equal(local.headers.get('Access-Control-Allow-Origin'), 'http://localhost:4173');
  const evil = await handleRequest(req('/', { origin: 'https://evil.example' }), env);
  assert.equal(evil.status, 403);
});

await check('GET before first PUT is 404, PUT then GET round-trips', async () => {
  const env = mockEnv();
  const missing = await handleRequest(req('/progress', { code: CODE }), env);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'not found' });

  const put = await handleRequest(req('/progress', { method: 'PUT', code: CODE, body: { payload } }), env);
  assert.equal(put.status, 200);
  const putBody = await put.json();
  assert.equal(putBody.ok, true);
  assert.ok(putBody.updatedAt);

  // Raw code never appears in KV keys or values.
  const [key] = [...env.store.keys()];
  assert.match(key, /^progress:[0-9a-f]{64}$/);
  assert.ok(!key.includes('K7QX'));
  assert.ok(!env.store.get(key).includes(CODE));

  const got = await handleRequest(req('/progress', { code: CODE.toLowerCase() }), env);
  assert.equal(got.status, 200);
  const gotBody = await got.json();
  assert.deepEqual(gotBody.payload, payload);
  assert.equal(gotBody.updatedAt, putBody.updatedAt);

  // A different code sees nothing.
  const other = await handleRequest(req('/progress', { code: 'AAAA-BBBB-CCCC-DDDD-EEEE' }), env);
  assert.equal(other.status, 404);
});

await check('sync code validation', async () => {
  const env = mockEnv();
  assert.equal((await handleRequest(req('/progress'), env)).status, 400); // missing
  assert.equal((await handleRequest(req('/progress', { code: 'short' }), env)).status, 400);
  assert.equal((await handleRequest(req('/progress', { code: 'has spaces and !bad chars!' }), env)).status, 400);
  assert.equal(syncCodeProblem(CODE), null);
  assert.equal(syncCore.syncCodeProblem(CODE), null);
  assert.match(syncCore.syncCodeProblem('abc'), /too short/);
  assert.match(syncCore.syncCodeProblem(''), /Enter a sync code/);
});

await check('payload validation rejects junk and oversize', async () => {
  const env = mockEnv();
  for (const bad of [null, {}, { app: 'other', state: {} },
                     { app: 'deutsch-daily-srs', state: [] },
                     { app: 'deutsch-daily-srs', state: { x: 'nope' } }]) {
    const res = await handleRequest(req('/progress', { method: 'PUT', code: CODE, body: { payload: bad } }), env);
    assert.equal(res.status, 400, JSON.stringify(bad));
  }
  const big = { ...payload, state: { ['x'.repeat(1024 * 1024)]: { reps: 1 } } };
  const res = await handleRequest(req('/progress', { method: 'PUT', code: CODE, body: { payload: big } }), env);
  assert.equal(res.status, 413);
  assert.equal(progressPayloadProblem(payload), null);
  assert.equal(syncCore.progressPayloadProblem(payload), null);
  assert.match(syncCore.progressPayloadProblem({ app: 'x', state: {} }), /not Deutsch Daily/);
  assert.equal(env.store.size, 0); // nothing stored from rejected writes
});

await check('missing KV binding is a clear 500', async () => {
  const res = await handleRequest(req('/progress', { code: CODE }), {});
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /SYNC_KV/);
});

await check('sync code generation format', () => {
  let seed = 42;
  const fakeRandom = n => {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) { seed = (seed * 1103515245 + 12345) % 2147483648; out[i] = seed % 256; }
    return out;
  };
  const code = syncCore.generateSyncCode(fakeRandom);
  assert.match(code, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/);
  assert.ok(!/[01ILO]/.test(code.replace(/-/g, ''))); // unambiguous alphabet
  assert.equal(syncCore.syncCodeProblem(code), null);
  const real = syncCore.generateSyncCode(n => crypto.getRandomValues(new Uint8Array(n)));
  assert.match(real, /^[A-Z2-9]{4}(-[A-Z2-9]{4}){4}$/);
  assert.notEqual(real, syncCore.generateSyncCode(n => crypto.getRandomValues(new Uint8Array(n))));
});

await check('worker URL validation', () => {
  assert.deepEqual(
    syncCore.validateWorkerUrl('https://deutsch-daily-sync.faraz.workers.dev/'),
    { url: 'https://deutsch-daily-sync.faraz.workers.dev' });
  assert.match(syncCore.validateWorkerUrl('').error, /Paste your Worker URL/);
  assert.match(syncCore.validateWorkerUrl('not a url').error, /does not look/);
  assert.match(syncCore.validateWorkerUrl('http://example.com').error, /https/);
  assert.equal(syncCore.validateWorkerUrl('http://localhost:8787').url, 'http://localhost:8787');
});

console.log('\nAll ' + passed + ' sync test groups passed.');
