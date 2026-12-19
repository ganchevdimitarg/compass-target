import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = readFileSync(join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'sw.js'), 'utf8');
const ORIGIN = 'https://example.test';

function loadSw({ online, cached = {} }) {
  const store = new Map(Object.entries(cached).map(([u, t]) => [ORIGIN + u, new Response(t)]));
  const cache = {
    match: async (req) => store.get(req.url)?.clone(),
    put: async (req, res) => { store.set(req.url, res); },
  };
  const listeners = {};
  const sandbox = {
    self: { location: { origin: ORIGIN }, addEventListener: (t, f) => { listeners[t] = f; }, skipWaiting() {}, clients: { claim() {} } },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    fetch: async (req) => { if (!online) throw new Error('offline'); return new Response('new ' + new URL(req.url).pathname); },
    Response, URL, Promise,
  };
  vm.runInNewContext(src, sandbox);
  async function request(path, extra = {}) {
    const req = { url: ORIGIN + path, method: 'GET', ...extra };
    const waits = [];
    let responded = null;
    listeners.fetch({ request: req, respondWith: (p) => { responded = p; }, waitUntil: (p) => waits.push(p) });
    if (!responded) return { handled: false };
    const res = await responded;
    await Promise.all(waits);
    return { handled: true, res, text: res.type === 'error' ? null : await res.clone().text() };
  }
  return { request, stored: async (path) => (await cache.match({ url: ORIGIN + path }))?.text() };
}

test('a cached file is served at once and refreshed in the background', async () => {
  const sw = loadSw({ online: true, cached: { '/app.js': 'old' } });
  const r = await sw.request('/app.js');
  assert.equal(r.text, 'old');
  assert.equal(await sw.stored('/app.js'), 'new /app.js');
});

test('offline, a cached file is still served', async () => {
  const sw = loadSw({ online: false, cached: { '/app.js': 'old' } });
  assert.equal((await sw.request('/app.js')).text, 'old');
});

test('an uncached file is fetched from the network and stored', async () => {
  const sw = loadSw({ online: true });
  assert.equal((await sw.request('/geo.js')).text, 'new /geo.js');
  assert.equal(await sw.stored('/geo.js'), 'new /geo.js');
});

test('offline and not cached gives an error response, not a hang', async () => {
  const sw = loadSw({ online: false });
  const r = await sw.request('/missing.js');
  assert.equal(r.res.type, 'error');
});

test('non-GET requests are left alone', async () => {
  const sw = loadSw({ online: true });
  assert.equal((await sw.request('/app.js', { method: 'POST' })).handled, false);
});

test('requests to other origins are left alone', async () => {
  const sw = loadSw({ online: true });
  const r = await sw.request('/x', { url: 'https://other.test/x' });
  assert.equal(r.handled, false);
});
