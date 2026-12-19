import { compassHeading } from './compass.js';
import { resolveTarget } from './target.js';
import { mapsUrl } from './geo.js';

export function init({ doc, win, geolocation }) {
  const $ = (id) => doc.getElementById(id);
  const els = {
    angle: $('angle'), source: $('source'), typed: $('typed'), distance: $('distance'),
    gps: $('gps'), message: $('message'), show: $('show'),
  };
  const state = { fix: null, accuracy: null, gpsError: null, heading: null, compassTimedOut: false };

  const current = () =>
    resolveTarget({
      fix: state.fix,
      heading: state.heading,
      typedAngle: els.typed.value,
      distance: els.distance.value,
    });

  function render() {
    const r = current();
    els.show.disabled = !r.canShow;
    els.angle.textContent = r.bearing === null ? '—' : `${Math.round(r.bearing)}°`;

    if (els.typed.value.trim() !== '' && r.bearing !== null) {
      els.source.textContent = 'typed angle';
    } else if (r.declination !== null) {
      const d = Math.round(r.declination * 10) / 10;
      els.source.textContent = `compass, true north (correction ${d > 0 ? '+' : ''}${d}°)`;
    } else {
      els.source.textContent = '';
    }

    els.message.textContent =
      r.reason === 'no-angle' && !state.compassTimedOut ? 'Waiting for compass…' : r.message;

    if (state.gpsError) els.gps.textContent = state.gpsError;
    else if (state.fix) els.gps.textContent = `GPS fix, accuracy ±${Math.round(state.accuracy)} m`;
    else els.gps.textContent = 'GPS: waiting…';
  }

  function onOrientation(e) {
    if (e.alpha === null || e.alpha === undefined) return;
    state.heading = compassHeading(e.alpha, e.beta, e.gamma);
    render();
  }
  win.addEventListener('deviceorientationabsolute', onOrientation);
  win.addEventListener('deviceorientation', (e) => {
    if (e.absolute) onOrientation(e);
  });
  win.setTimeout(() => {
    state.compassTimedOut = true;
    render();
  }, 3000);

  geolocation.watchPosition(
    (pos) => {
      state.fix = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      state.accuracy = pos.coords.accuracy;
      state.gpsError = null;
      render();
    },
    (err) => {
      if (err.code === 1) {
        state.fix = null; // permission revoked: never keep using the old position
        state.accuracy = null;
        state.gpsError = 'Location permission denied. Allow location for this page and reload.';
      } else if (err.code === 3 && state.fix) {
        return; // timeout while we already have a fix: keep it
      } else {
        state.gpsError = 'GPS unavailable. Go outside or check that location is on.';
      }
      render();
    },
    { enableHighAccuracy: true, maximumAge: 0 }
  );

  els.typed.addEventListener('input', render);
  els.distance.addEventListener('input', render);
  els.show.addEventListener('click', () => {
    const r = current();
    if (r.canShow) win.location.href = mapsUrl(r.end.lat, r.end.lon);
  });
  render();
}
