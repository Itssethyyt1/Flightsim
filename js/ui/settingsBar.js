// Time-of-day slider, weather, scenery and quality choices, token reset.
import { formatHour } from '../world/sun.js';
import { forgetToken } from './tokenDialog.js';
import { windFrom } from '../world/weather.js';

const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private window */ } };

export const savedScenery = () => read('flightsim.scenery', 'google');
export const savedQuality = () => read('flightsim.quality', 'medium');

export function createSettingsBar({ onHour, onQuality, onWeather = () => {} }) {
  const slider = document.getElementById('time');
  const label = document.getElementById('time-label');
  const scenery = document.getElementById('scenery');
  const quality = document.getElementById('quality');
  const windDirection = document.getElementById('wind-direction');
  const windSpeed = document.getElementById('wind-speed');
  const windLabel = document.getElementById('wind-label');
  let dragging = false;

  scenery.value = savedScenery();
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
  scenery.addEventListener('change', () => { write('flightsim.scenery', scenery.value); location.reload(); });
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
  document.getElementById('change-token').addEventListener('click', () => { forgetToken(); location.reload(); });

  return {
    showHour(hour) {
      if (dragging) return;
      slider.value = hour;
      label.textContent = formatHour(hour);
    },
  };
}
