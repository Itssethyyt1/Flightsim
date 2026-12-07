// Settings you may want to change.
export const START = {
  name: 'East of London Heathrow',
  lat: 51.4650,          // degrees
  lon: -0.2700,
  altitudeFt: 2000,      // above sea level
  headingDeg: 270,
  speedKt: 100,
  geoidOffset: 46,       // metres between sea level and the GPS ellipsoid near London
  groundElevation: 25,   // metres above sea level, used until the scenery reports a height
};

export const PHYSICS_HZ = 120;

// Shown in the controls panel, so you can tell which version your browser is running.
export const BUILD = '1.3';

export const QUALITY = {
  low:    { screenSpaceError: 32, resolution: 0.8, cacheMB: 384 },
  medium: { screenSpaceError: 20, resolution: 1.0, cacheMB: 512 },
  high:   { screenSpaceError: 12, resolution: 1.0, cacheMB: 1024 },
};

// Gamepad layout. "standard" suits Xbox / PlayStation pads; "joystick" suits flight sticks.
// Press H in the sim to see live axis numbers if your stick needs different ones.
export const GAMEPAD = {
  deadzone: 0.08,
  expo: 0.35,
  standard: { roll: 0, pitch: 1, yaw: 2, throttleStick: 3, throttleUp: 7, throttleDown: 6,
    flapsDown: 5, flapsUp: 4, trimDown: 12, trimUp: 13, reset: 8, pause: 9 },
  joystick: { roll: 0, pitch: 1, yaw: 5, throttleLever: 2,
    flapsDown: 5, flapsUp: 4, trimDown: 2, trimUp: 3, reset: 8, pause: 9 },
};

// "?lat=36.06&lon=-112.1&alt=9000&hdg=90" in the address bar starts you elsewhere.
export function startFromUrl(search, base = START) {
  const params = new URLSearchParams(search);
  const number = (key, fallback) => {
    const v = parseFloat(params.get(key));
    return Number.isFinite(v) ? v : fallback;
  };
  const moved = params.has('lat') || params.has('lon');
  return {
    ...base,
    name: params.has('route') ? (params.get('from') || 'Departure') + ' → ' + (params.get('to') || 'Arrival') : (moved ? 'Custom start' : base.name),
    lat: number('lat', base.lat),
    lon: number('lon', base.lon),
    altitudeFt: number('alt', base.altitudeFt),
    headingDeg: number('hdg', base.headingDeg),
    geoidOffset: moved ? 0 : base.geoidOffset,
    groundElevation: moved ? null : base.groundElevation,
    route: params.get('route') || '',
    departureCode: params.get('from') || '',
    arrivalCode: params.get('to') || '',
    departureName: params.get('fromName') || '',
    arrivalName: params.get('toName') || '',
    passengers: Math.max(0, Math.min(500, Math.round(number('passengers', 0)))),
    destinationLat: params.has('destLat') ? number('destLat', NaN) : null,
    destinationLon: params.has('destLon') ? number('destLon', NaN) : null,
  };
}
