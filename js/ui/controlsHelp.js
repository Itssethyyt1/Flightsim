// On-screen list of controls.
import { BUILD } from '../config.js';
export const CONTROLS = [
  ['↑ / ↓', 'Nose down / up'],
  ['← / →', 'Roll left / right'],
  ['A / D', 'Rudder / nose-wheel steering'],
  ['W / S', 'Throttle up / down'],
  ['B', 'Wheel brakes (on ground)'],
  ['F / V', 'Flaps down / up'],
  ['[ / ]', 'Trim nose down / up'],
  ['P or Space', 'Pause / fly'],
  ['R', 'Restart'],
  ['E', 'Enter / leave walk-around (after parking)'],
  ['J', 'Open / close flight planner'],
  ['N', 'Show / hide navigation display'],
  ['M', 'Show / hide settings'],
  ['Q', 'Cycle graphics quality'],
  ['Page Up / Down', 'Move time forward / back one hour'],
  [', / .', 'Decrease / increase wind speed'],
  ['L', 'Toggle landing light'],
  ['O', 'Toggle navigation lights'],
  ['K', 'Toggle red beacon'],
  [';', 'Toggle strobe lights'],
  ['Mouse wheel', 'Camera distance'],
  ['I', 'Frame rate'],
  ['U', 'Show / hide flight display'],
  ['C', 'Cockpit / external view'],
  ['H', 'Show / hide this list'],
];

const PAD = 'Gamepad: left stick flies, right stick side-to-side is rudder, triggers are throttle, ' +
  'bumpers are flaps, d-pad is trim, Start pauses, Back restarts.';

export function createControlsHelp(panel, gamepad) {
  const rows = CONTROLS.map(([key, action]) => `<dt>${key}</dt><dd>${action}</dd>`).join('');
  panel.innerHTML = `<h2>Controls (version ${BUILD})</h2><dl>${rows}</dl><p>${PAD}</p><pre></pre>`;
  const status = panel.querySelector('pre');
  return {
    toggle() { panel.hidden = !panel.hidden; },
    update() { if (!panel.hidden) status.textContent = gamepad.describe(); },
  };
}
