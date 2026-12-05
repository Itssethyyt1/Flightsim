// Sun position and time-of-day helpers (pure maths).
import { DEG, RAD, clamp } from '../physics/mathUtils.js';

export function sunElevationDeg(date, latDeg, lonDeg) {
  const d = date.getTime() / 86400000 - 10957.5; // days since J2000
  const g = (357.529 + 0.98560028 * d) * DEG;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const e = (23.439 - 3.6e-7 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const siderealDeg = (18.697374558 + 24.06570982441908 * d) * 15;
  const hourAngle = (siderealDeg + lonDeg) * DEG - ra;
  const lat = latDeg * DEG;
  return Math.asin(clamp(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hourAngle), -1, 1)) * RAD;
}

// Local solar time: the sun is highest at about 12:00 wherever you are.
export function dateForSolarHour(day, hour, lonDeg) {
  const midnight = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
  return new Date(midnight + (hour - lonDeg / 15) * 3600000);
}

export function solarHour(date, lonDeg) {
  const utc = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  return (((utc + lonDeg / 15) % 24) + 24) % 24;
}

export const formatHour = (hour) => {
  const minutes = Math.floor(hour * 60 + 1e-6) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
};
