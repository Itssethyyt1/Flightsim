// Flight instruments and system readouts.
import { eulerFromQuat, RAD } from '../physics/mathUtils.js';
import { fuelLitres, fuelEnduranceMinutes } from '../physics/fuelSystem.js';

const KT = 1.943844;
const FT = 3.28084;

export function readoutValues(state, controls, aircraft, groundHeight, geoidOffset, systems = {}) {
  const t = state.telemetry ?? { cas: 0, verticalSpeed: 0, rpm: 0, loadFactor: 1 };
  const { heading, pitch, roll } = eulerFromQuat(state.quat);
  const capacity = aircraft.fuel?.usableKg ?? 144;
  const litres = fuelLitres(state.fuelKg ?? capacity, aircraft.fuel?.densityKgL ?? 0.72);
  const endurance = fuelEnduranceMinutes(state.fuelKg ?? capacity, state.fuelFlowKgS ?? 0);
  return {
    'Airspeed': `${(t.cas * KT).toFixed(0)} kt`,
    'Altitude': `${((state.height - geoidOffset) * FT).toFixed(0)} ft`,
    'Above ground': groundHeight === null ? '—' : `${Math.max((state.height - groundHeight - aircraft.geometry.groundClearance) * FT, 0).toFixed(0)} ft`,
    'Vertical speed': `${(Math.round(t.verticalSpeed * FT * 6) * 10).toFixed(0)} ft/min`,
    'Heading': `${String((Math.round(heading * RAD) + 360) % 360).padStart(3, '0')}°`,
    'Headwind / tailwind': `${Math.abs(t.headwindKt ?? 0).toFixed(0)} kt ${(t.headwindKt ?? 0) >= 0 ? 'HEAD' : 'TAIL'}`,
    'Crosswind': `${Math.abs(t.crosswindKt ?? 0).toFixed(0)} kt ${(t.crosswindKt ?? 0) >= 0 ? 'FROM RIGHT' : 'FROM LEFT'}`,
    'Pitch / bank': `${(pitch * RAD).toFixed(0)}° / ${(roll * RAD).toFixed(0)}°`,
    'Throttle': `${(controls.throttle * 100).toFixed(0)} %`,
    'RPM': `${(Math.round(t.rpm / 10) * 10).toFixed(0)}`,
    'Fuel': `${litres.toFixed(0)} L / ${fuelLitres(capacity, aircraft.fuel?.densityKgL ?? 0.72).toFixed(0)} L`,
    'Fuel endurance': Number.isFinite(endurance) ? `${Math.floor(endurance / 60)}h ${Math.floor(endurance % 60)}m` : '—',
    'Flaps': `${aircraft.flaps.angles[controls.flapIndex]}°`,
    'Ground status': state.landed ? 'LANDED' : t.gearContact ? 'GEAR CONTACT' : 'AIRBORNE',
    'Wheel brakes': `${Math.round((controls.brake || 0) * 100)} %`,
    'Landing light': systems.landing ? 'ON' : 'OFF',
    'Navigation lights': systems.navigation ? 'ON' : 'OFF',
    'Beacon': systems.beacon ? 'ON' : 'OFF',
    'Strobes': systems.strobe ? 'ON' : 'OFF',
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
