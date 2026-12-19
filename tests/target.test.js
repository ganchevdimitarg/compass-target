import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTarget } from '../target.js';
import { destinationPoint, normalizeBearing } from '../geo.js';
import { declination } from '../declination.js';

const fix = { lat: 47.6, lon: -122.3 };

test('no GPS fix: button not allowed, says Waiting for GPS…, no end point', () => {
  const r = resolveTarget({ fix: null, heading: 100, typedAngle: '40', distance: '30' });
  assert.equal(r.canShow, false);
  assert.equal(r.message, 'Waiting for GPS…');
  assert.equal(r.reason, 'no-gps');
  assert.equal(r.end, null);
});

for (const bad of ['', '0', '-5', 'abc', '   ']) {
  test(`distance "${bad}" is rejected and builds no end point`, () => {
    const r = resolveTarget({ fix, heading: 100, typedAngle: '40', distance: bad });
    assert.equal(r.canShow, false);
    assert.equal(r.reason, 'bad-distance');
    assert.equal(r.end, null);
  });
}

test('typed angle 400 is normalized to 40 and overrides the compass', () => {
  const r = resolveTarget({ fix, heading: 123, typedAngle: '400', distance: '30' });
  assert.equal(r.canShow, true);
  assert.equal(r.bearing, 40);
});

test('typed angle -10 is normalized to 350', () => {
  const r = resolveTarget({ fix, heading: null, typedAngle: '-10', distance: '30' });
  assert.equal(r.bearing, 350);
});

test('compass heading is corrected to true north with the local declination', () => {
  const r = resolveTarget({ fix, heading: 100, typedAngle: '', distance: '30' });
  assert.equal(r.canShow, true);
  assert.ok(Math.abs(r.bearing - normalizeBearing(100 + declination(fix.lat, fix.lon))) < 0.01);
});

test('no compass and no typed angle: not allowed, says the compass is not available', () => {
  const r = resolveTarget({ fix, heading: null, typedAngle: '', distance: '30' });
  assert.equal(r.canShow, false);
  assert.equal(r.reason, 'no-angle');
  assert.equal(r.message, 'Compass not available, type the angle');
});

test('typed angle works when the compass sensor is unavailable', () => {
  const r = resolveTarget({ fix, heading: null, typedAngle: '40', distance: '30' });
  assert.equal(r.canShow, true);
  assert.equal(r.bearing, 40);
});

test('end point is the destination from the fix at the bearing and distance', () => {
  const r = resolveTarget({ fix, heading: null, typedAngle: '40', distance: '30' });
  assert.deepEqual(r.end, destinationPoint(fix.lat, fix.lon, 40, 30));
});

test('a typed angle that is not a number is rejected', () => {
  const r = resolveTarget({ fix, heading: 100, typedAngle: 'north', distance: '30' });
  assert.equal(r.canShow, false);
  assert.equal(r.reason, 'bad-angle');
});

test('the bearing is still reported when the distance is missing, so the live angle can show', () => {
  const r = resolveTarget({ fix, heading: 100, typedAngle: '', distance: '' });
  assert.equal(r.canShow, false);
  assert.equal(r.reason, 'bad-distance');
  assert.ok(Math.abs(r.bearing - normalizeBearing(100 + declination(fix.lat, fix.lon))) < 0.01);
  assert.equal(r.end, null);
});
