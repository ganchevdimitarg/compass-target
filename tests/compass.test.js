import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compassHeading } from '../compass.js';

function angleDiff(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180);
}
function assertHeading(actual, expected) {
  assert.ok(angleDiff(actual, expected) < 1e-6, `heading ${actual}, expected ${expected}`);
}

test('flat phone with alpha 0 points to heading 0', () => {
  assertHeading(compassHeading(0, 0, 0), 0);
});
test('flat phone with alpha 90 points to heading 270', () => {
  assertHeading(compassHeading(90, 0, 0), 270);
});
test('flat phone with alpha 270 points to heading 90', () => {
  assertHeading(compassHeading(270, 0, 0), 90);
});
test('upright phone with alpha 0 points to heading 0', () => {
  assertHeading(compassHeading(0, 90, 0), 0);
});
test('upright phone with alpha 90 points to heading 270', () => {
  assertHeading(compassHeading(90, 90, 0), 270);
});
