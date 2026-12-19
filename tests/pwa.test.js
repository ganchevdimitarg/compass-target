import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, f), 'utf8');

function cachedAssets() {
  const sw = read('sw.js');
  const block = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  assert.ok(block, 'sw.js defines const ASSETS = [...]');
  return [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}
const asFile = (u) => (u === './' ? 'index.html' : u.replace(/^\.\//, ''));

function importGraph(entry, seen = new Set()) {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  for (const m of read(entry).matchAll(/from\s+'\.\/([^']+)'/g)) importGraph(m[1], seen);
  return seen;
}

test('manifest.json is valid and installable', () => {
  const m = JSON.parse(read('manifest.json'));
  assert.ok(m.name && m.short_name);
  assert.equal(m.start_url, './');
  assert.equal(m.display, 'standalone');
  for (const size of ['192x192', '512x512']) {
    const icon = m.icons.find((i) => i.sizes === size && i.type === 'image/png');
    assert.ok(icon, `icon ${size}`);
    assert.ok(existsSync(join(root, icon.src)), `${icon.src} exists`);
  }
});

test('every file in the offline list exists', () => {
  for (const u of cachedAssets()) assert.ok(existsSync(join(root, asFile(u))), `${u} exists`);
});

test('every module the page loads is in the offline list', () => {
  const cached = cachedAssets().map(asFile);
  const needed = ['index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', ...importGraph('app.js')];
  for (const f of needed) assert.ok(cached.includes(f), `${f} is cached`);
});

test('the page links the manifest and registers the service worker', () => {
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="manifest\.json">/);
  assert.match(html, /serviceWorker\.register\('sw\.js'\)/);
});
