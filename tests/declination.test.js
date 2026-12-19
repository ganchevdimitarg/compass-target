import { test } from 'node:test';
import assert from 'node:assert/strict';
import { declination } from '../declination.js';

const DATE = new Date('2026-07-01T00:00:00Z');
const cases = [
  ['London', 51.5, -0.12, 1.5],
  ['Seattle', 47.6, -122.3, 15],
  ['New York', 40.7, -74.0, -12.5],
  ['Sydney', -33.9, 151.2, 12.5],
];
for (const [name, lat, lon, expected] of cases) {
  test(`declination in ${name} is about ${expected} degrees (±2)`, () => {
    const d = declination(lat, lon, DATE);
    assert.ok(Math.abs(d - expected) <= 2, `got ${d}`);
  });
}
