import { test } from 'node:test';
import assert from 'node:assert/strict';
import { init } from '../app.js';
import { resolveTarget } from '../target.js';
import { mapsUrl } from '../geo.js';

function makeEnv() {
  const ids = ['angle', 'source', 'typed', 'distance', 'gps', 'message', 'show'];
  const els = {};
  for (const id of ids) {
    els[id] = { value: '', textContent: '', disabled: false, handlers: {}, addEventListener(t, f) { this.handlers[t] = f; } };
  }
  const winHandlers = {};
  const timers = [];
  const win = {
    location: { href: '' },
    addEventListener(t, f) { winHandlers[t] = f; },
    setTimeout(f, ms) { timers.push({ f, ms }); },
  };
  const geo = { watch: null, watchPosition(ok, err, opts) { this.watch = { ok, err, opts }; } };
  const doc = { getElementById: (id) => els[id] };
  init({ doc, win, geolocation: geo });
  return {
    els, win, geo, winHandlers, timers,
    fix: (lat, lon, accuracy = 5) => geo.watch.ok({ coords: { latitude: lat, longitude: lon, accuracy } }),
    orient: (type, e) => winHandlers[type](e),
    typeInto: (id, v) => { els[id].value = v; els[id].handlers.input(); },
  };
}

test('before any GPS fix the button is disabled and says Waiting for GPS…', () => {
  const env = makeEnv();
  assert.equal(env.els.show.disabled, true);
  assert.equal(env.els.message.textContent, 'Waiting for GPS…');
});

test('GPS permission denied keeps the button disabled and tells the user', () => {
  const env = makeEnv();
  env.geo.watch.err({ code: 1 });
  assert.equal(env.els.show.disabled, true);
  assert.equal(env.els.message.textContent, 'Waiting for GPS…');
  assert.match(env.els.gps.textContent, /permission/i);
});

test('GPS is requested with high accuracy', () => {
  const env = makeEnv();
  assert.equal(env.geo.watch.opts.enableHighAccuracy, true);
});

test('fix + distance + compass enables the button and opens Google Maps with the end point', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  env.orient('deviceorientationabsolute', { alpha: 0, beta: 0, gamma: 0, absolute: true });
  assert.equal(env.els.show.disabled, false);
  assert.match(env.els.angle.textContent, /°/);
  env.els.show.handlers.click();
  const expected = resolveTarget({ fix: { lat: 47.6, lon: -122.3 }, heading: 0, typedAngle: '', distance: '30' }).end;
  assert.equal(env.win.location.href, mapsUrl(expected.lat, expected.lon));
});

test('the live angle shows before a distance is typed, and the button stays disabled', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.orient('deviceorientationabsolute', { alpha: 90, beta: 0, gamma: 0, absolute: true });
  assert.notEqual(env.els.angle.textContent, '—');
  assert.equal(env.els.show.disabled, true);
});

test('a non-absolute deviceorientation event is ignored', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  env.orient('deviceorientation', { alpha: 10, beta: 0, gamma: 0, absolute: false });
  assert.equal(env.els.show.disabled, true);
});

test('no compass: waits, then after 3 seconds says it is not available, and a typed angle still works', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  assert.equal(env.els.message.textContent, 'Waiting for compass…');
  const timer = env.timers.find((t) => t.ms === 3000);
  assert.ok(timer, 'a 3 second timer is set');
  timer.f();
  assert.equal(env.els.message.textContent, 'Compass not available, type the angle');
  assert.equal(env.els.show.disabled, true);
  env.typeInto('typed', '40');
  assert.equal(env.els.show.disabled, false);
  assert.equal(env.els.angle.textContent, '40°');
});

test('a typed angle of 400 shows as 40° and overrides the compass', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  env.orient('deviceorientationabsolute', { alpha: 200, beta: 0, gamma: 0, absolute: true });
  env.typeInto('typed', '400');
  assert.equal(env.els.angle.textContent, '40°');
  assert.match(env.els.source.textContent, /typed/i);
});

test('clicking while the button is not allowed does nothing', () => {
  const env = makeEnv();
  env.els.show.handlers.click();
  assert.equal(env.win.location.href, '');
});

test('the GPS watch sets no timeout, so a user standing still is not timed out', () => {
  const env = makeEnv();
  assert.equal(env.geo.watch.opts.timeout, undefined);
});

test('a GPS timeout after a fix is ignored: the fix and the button stay', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  env.typeInto('typed', '40');
  env.geo.watch.err({ code: 3 });
  assert.match(env.els.gps.textContent, /GPS fix/);
  assert.equal(env.els.show.disabled, false);
});

test('location permission revoked after a fix drops the old position and disables the button', () => {
  const env = makeEnv();
  env.fix(47.6, -122.3);
  env.typeInto('distance', '30');
  env.typeInto('typed', '40');
  assert.equal(env.els.show.disabled, false);
  env.geo.watch.err({ code: 1 });
  assert.equal(env.els.show.disabled, true);
  assert.equal(env.els.message.textContent, 'Waiting for GPS…');
});
