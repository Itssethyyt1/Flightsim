// Time-of-day slider, scenery and quality choices, token reset.
import { formatHour } from '../world/sun.js';
import { forgetToken } from './tokenDialog.js';

const read = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private window */ } };

export const savedScenery = () => read('flightsim.scenery', 'google');
export const savedQuality = () => read('flightsim.quality', 'medium');

export function createSettingsBar({ onHour, onQuality }) {
  const slider = document.getElementById('time');
  const label = document.getElementById('time-label');
  const scenery = document.getElementById('scenery');
  const quality = document.getElementById('quality');
  let dragging = false;

  scenery.value = savedScenery();
  quality.value = savedQuality();

  slider.addEventListener('input', () => {
    dragging = true;
    onHour(Number(slider.value));
    label.textContent = formatHour(Number(slider.value));
  });
  // Hand the keyboard back to the aircraft after using a control.
  for (const type of ['change', 'pointerup']) slider.addEventListener(type, () => { dragging = false; slider.blur(); });
  scenery.addEventListener('change', () => { write('flightsim.scenery', scenery.value); location.reload(); });
  quality.addEventListener('change', () => { write('flightsim.quality', quality.value); onQuality(quality.value); quality.blur(); });
  document.getElementById('change-token').addEventListener('click', () => { forgetToken(); location.reload(); });

  return {
    showHour(hour) {
      if (dragging) return;
      slider.value = hour;
      label.textContent = formatHour(hour);
    },
  };
}
