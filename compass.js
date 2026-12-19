const toRad = (d) => (d * Math.PI) / 180;

/**
 * Heading in degrees from magnetic north (0 to 360) of the direction the phone points,
 * from DeviceOrientation alpha, beta, gamma. Tilt-compensated.
 * Flat (within 45 degrees of horizontal): the top edge. More upright: the back of the phone.
 */
export function compassHeading(alpha, beta, gamma) {
  const z = toRad(alpha || 0);
  const x = toRad(beta || 0);
  const y = toRad(gamma || 0);
  const cX = Math.cos(x), sX = Math.sin(x);
  const cY = Math.cos(y), sY = Math.sin(y);
  const cZ = Math.cos(z), sZ = Math.sin(z);

  let east, north;
  if (Math.abs(cX * cY) >= Math.SQRT1_2) {
    east = -sZ * cX; // top edge of the phone
    north = cZ * cX;
  } else {
    east = -cZ * sY - sZ * sX * cY; // back of the phone
    north = -sZ * sY + cZ * sX * cY;
  }
  const deg = (Math.atan2(east, north) * 180) / Math.PI;
  return (deg + 360) % 360;
}
