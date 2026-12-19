import { normalizeBearing, destinationPoint } from './geo.js';
import { declination } from './declination.js';

const result = (reason, message, extra = {}) => ({
  canShow: reason === null,
  reason,
  message,
  bearing: null,
  end: null,
  declination: null,
  ...extra,
});

/**
 * Decide what the page can show.
 * fix: {lat, lon} or null. heading: magnetic compass heading in degrees or null.
 * typedAngle, distance: the raw input strings.
 */
export function resolveTarget({ fix, heading, typedAngle, distance }) {
  if (!fix) return result('no-gps', 'Waiting for GPS…');

  let bearing = null;
  let decl = null;
  let angleProblem = null;
  if (typedAngle.trim() !== '') {
    const typed = Number(typedAngle);
    if (Number.isFinite(typed)) bearing = normalizeBearing(typed);
    else angleProblem = result('bad-angle', 'Enter the angle as a number');
  } else if (heading !== null) {
    decl = declination(fix.lat, fix.lon);
    bearing = normalizeBearing(heading + decl);
  } else {
    angleProblem = result('no-angle', 'Compass not available, type the angle');
  }

  const metres = distance.trim() === '' ? NaN : Number(distance);
  if (!Number.isFinite(metres) || metres <= 0) {
    return result('bad-distance', 'Enter a distance in metres', { bearing, declination: decl });
  }
  if (angleProblem) return angleProblem;

  return result(null, '', {
    bearing,
    declination: decl,
    end: destinationPoint(fix.lat, fix.lon, bearing, metres),
  });
}
