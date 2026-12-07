// Time-of-day, weather and rendering-quality controls.
import { formatHour } from '../world/sun.js';
import { windFrom } from '../world/weather.js';

const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private window */ } };

export const savedScenery = () => 'topographic';
export const savedQuality = () => read('flightsim.quality', 'medium');

export function createSettingsBar({ onHour, onQuality, onWeather = () => {} }) {
  const slider = document.getElementById('time');
  const label = document.getElementById('time-label');
  const quality = document.getElementById('quality');
  const windDirection = document.getElementById('wind-direction');
  const windSpeed = document.getElementById('wind-speed');
  const windLabel = document.getElementById('wind-label');
  let dragging = false;

  quality.value = savedQuality();
  windDirection.value = read('flightsim.windDirection', '270');
  windSpeed.value = read('flightsim.windSpeed', '0');

  const applyWind = () => {
    const direction = Number(windDirection.value);
    const speed = Number(windSpeed.value);
    windLabel.textContent = `${direction}° / ${speed} kt`;
    onWeather(windFrom(direction, speed));
  };
  applyWind();

  slider.addEventListener('input', () => {
    dragging = true;
    onHour(Number(slider.value));
    label.textContent = formatHour(Number(slider.value));
  });
  for (const type of ['change', 'pointerup']) slider.addEventListener(type, () => { dragging = false; slider.blur(); });
  quality.addEventListener('change', () => { write('flightsim.quality', quality.value); onQuality(quality.value); quality.blur(); });
  windDirection.addEventListener('input', applyWind);
  windSpeed.addEventListener('input', applyWind);
  for (const input of [windDirection, windSpeed]) {
    input.addEventListener('change', () => {
      write('flightsim.windDirection', windDirection.value);
      write('flightsim.windSpeed', windSpeed.value);
      input.blur();
    });
  }

  const persistWind = () => {
    write('flightsim.windDirection', windDirection.value);
    write('flightsim.windSpeed', windSpeed.value);
  };
  const setWindSpeed = (value) => {
    windSpeed.value = String(Math.max(0, Math.min(40, value)));
    applyWind();
    persistWind();
  };
  const setHour = (value) => {
    const hour = (value + 24) % 24;
    slider.value = String(hour);
    label.textContent = formatHour(hour);
    onHour(hour);
  };
  const setQuality = (value) => {
    quality.value = value;
    write('flightsim.quality', value);
    onQuality(value);
  };

  return {
    adjustHour(delta) { setHour(Number(slider.value) + delta); },
    adjustWind(delta) { setWindSpeed(Number(windSpeed.value) + delta); },
    cycleQuality() {
      const levels = ['low', 'medium', 'high'];
      setQuality(levels[(levels.indexOf(quality.value) + 1) % levels.length]);
    },
    showHour(hour) {
      if (dragging) return;
      slider.value = hour;
      label.textContent = formatHour(hour);
    },
  };
}
