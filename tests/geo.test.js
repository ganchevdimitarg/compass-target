import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBearing, destinationPoint, mapsUrl } from '../geo.js';

const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;
function haversine(lat1, lon1, lat2, lon2) {
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

test('normalizeBearing wraps 400 to 40', () => {
  assert.equal(normalizeBearing(400), 40);
});
test('normalizeBearing wraps -10 to 350', () => {
  assert.equal(normalizeBearing(-10), 350);
});
test('normalizeBearing wraps 360 to 0', () => {
  assert.equal(normalizeBearing(360), 0);
});
test('destinationPoint heading east along the equator moves longitude about 1 degree', () => {
  const p = destinationPoint(0, 0, 90, 111195);
  assert.ok(Math.abs(p.lat) < 0.001, `lat ${p.lat}`);
  assert.ok(Math.abs(p.lon - 1.0) < 0.001, `lon ${p.lon}`);
});
test('destinationPoint heading north moves latitude about 1 degree', () => {
  const p = destinationPoint(0, 0, 0, 111195);
  assert.ok(Math.abs(p.lat - 1.0) < 0.001, `lat ${p.lat}`);
  assert.ok(Math.abs(p.lon) < 0.001, `lon ${p.lon}`);
});
test('destinationPoint at 40 degrees and 30 m lands 30 m away', () => {
  const p = destinationPoint(50, 10, 40, 30);
  const d = haversine(50, 10, p.lat, p.lon);
  assert.ok(Math.abs(d - 30) < 0.5, `distance ${d}`);
});
test('destinationPoint wraps longitude across 180', () => {
  const p = destinationPoint(0, 179.9999, 90, 100);
  assert.ok(p.lon >= -180 && p.lon <= 180, `lon ${p.lon}`);
  assert.ok(p.lon < 0, `lon ${p.lon}`);
});
test('mapsUrl builds a Google Maps search link with 6 decimals', () => {
  assert.equal(mapsUrl(52.5, 13.4), 'https://www.google.com/maps/search/?api=1&query=52.500000,13.400000');
});
