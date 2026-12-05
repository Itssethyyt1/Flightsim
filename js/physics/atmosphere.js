// International Standard Atmosphere (valid to 32 km).
export const G = 9.80665;
export const RHO0 = 1.225;
const R = 287.05287;

export function atmosphere(altitude) {
  const h = Math.min(Math.max(altitude, -500), 32000);
  let temperature, pressure;
  if (h <= 11000) {
    temperature = 288.15 - 0.0065 * h;
    pressure = 101325 * Math.pow(temperature / 288.15, G / (R * 0.0065));
  } else if (h <= 20000) {
    temperature = 216.65;
    pressure = 22632.06 * Math.exp((-G * (h - 11000)) / (R * temperature));
  } else {
    temperature = 216.65 + 0.001 * (h - 20000);
    pressure = 5474.889 * Math.pow(temperature / 216.65, -G / (R * 0.001));
  }
  const density = pressure / (R * temperature);
  return { temperature, pressure, density, speedOfSound: Math.sqrt(1.4 * R * temperature) };
}
