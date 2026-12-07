// Temporary flight instruments (the full HUD arrives in stage 3).
import { eulerFromQuat, RAD } from '../physics/mathUtils.js';

const KT = 1.943844;
const FT = 3.28084;

export function readoutValues(state, controls, aircraft, groundHeight, geoidOffset) {
  const t = state.telemetry ?? { cas: 0, verticalSpeed: 0, rpm: 0, loadFactor: 1 };
  const { heading, pitch, roll } = eulerFromQuat(state.quat);
  return {
    'Airspeed': `${(t.cas * KT).toFixed(0)} kt`,
    'Altitude': `${((state.height - geoidOffset) * FT).toFixed(0)} ft`,
    'Above ground': groundHeight === null ? '—' : `${Math.max((state.height - groundHeight - aircraft.geometry.groundClearance) * FT, 0).toFixed(0)} ft`,
    'Vertical speed': `${(Math.round(t.verticalSpeed * FT * 6) * 10).toFixed(0)} ft/min`,
    'Heading': `${String((Math.round(heading * RAD) + 360) % 360).padStart(3, '0')}°`,
    'Pitch / bank': `${(pitch * RAD).toFixed(0)}° / ${(roll * RAD).toFixed(0)}°`,
    'Throttle': `${(controls.throttle * 100).toFixed(0)} %`,
    'RPM': `${(Math.round(t.rpm / 10) * 10).toFixed(0)}`,
    'Flaps': `${aircraft.flaps.angles[controls.flapIndex]}°`,
    'Ground status': state.landed ? 'LANDED' : t.gearContact ? 'GEAR CONTACT' : 'AIRBORNE',
    'Wheel brakes': `${Math.round((controls.brake || 0) * 100)} %`,
    'Elevator trim': `${(controls.trim * 100).toFixed(0)}`,
    'Load': `${t.loadFactor.toFixed(1)} g`,
  };
}

export function createReadout(panel) {
  const cells = new Map();
  const warning = document.getElementById('stall-warning');
  return {
    update(values, stallWarning) {
      for (const [label, value] of Object.entries(values)) {
        if (!cells.has(label)) {
          const name = document.createElement('dt');
          const cell = document.createElement('dd');
          name.textContent = label;
          panel.append(name, cell);
          cells.set(label, cell);
        }
        cells.get(label).textContent = value;
      }
      warning.hidden = !stallWarning;
    },
  };
}
