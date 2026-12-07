// Compact Cessna-style instrument panel for the pilot camera.
import { eulerFromQuat, RAD, clamp } from '../physics/mathUtils.js';
import { fuelLitres } from '../physics/fuelSystem.js';

const dial = (id, label, unit) => `
  <div class="cockpit-gauge" data-gauge="${id}">
    <div class="gauge-face">
      <span class="gauge-top">${label}</span>
      <span class="gauge-value">---</span>
      <span class="gauge-unit">${unit}</span>
      <i class="gauge-needle"></i>
      <span class="gauge-hub"></span>
    </div>
  </div>`;

export function createCockpitPanel(root, aircraft) {
  root.innerHTML = `
    <div class="cockpit-windscreen-edge"></div>
    <section class="cockpit-dashboard" aria-label="Cessna instrument panel">
      <div class="cockpit-glare-shield"></div>
      <div class="cockpit-instruments">
        ${dial('airspeed', 'AIRSPEED', 'KNOTS')}
        <div class="cockpit-gauge attitude-gauge" data-gauge="attitude">
          <div class="gauge-face"><span class="gauge-top">ATTITUDE</span>
            <div class="attitude-window"><div class="attitude-ball"><span></span></div></div>
            <b class="attitude-aircraft">—◇—</b>
          </div>
        </div>
        ${dial('altitude', 'ALTIMETER', 'FEET')}
        ${dial('heading', 'HEADING', 'DEG')}
        ${dial('vertical', 'VERTICAL SPEED', 'FT/MIN')}
        ${dial('rpm', 'ENGINE RPM', 'RPM')}
        ${dial('fuel', 'FUEL', 'LITRES')}
      </div>
      <div class="cockpit-lower-strip"><span>CESSNA 172S</span><span class="cockpit-status">ENGINE RUNNING</span><span>PRIMARY FLIGHT INSTRUMENTS</span></div>
    </section>
    <div class="cockpit-hint">C — cockpit / external view</div>`;

  const values = Object.fromEntries([...root.querySelectorAll('[data-gauge]')].map((el) => [el.dataset.gauge, {
    value: el.querySelector('.gauge-value'),
    needle: el.querySelector('.gauge-needle'),
  }]));
  const set = (id, value, angle) => {
    values[id].value.textContent = value;
    if (values[id].needle) values[id].needle.style.transform = `rotate(${angle}deg)`;
  };

  return {
    setVisible(visible) { root.hidden = !visible; },
    update(state) {
      const t = state.telemetry || {};
      const speed = (t.cas || 0) * 1.943844;
      const altitude = state.height * 3.28084;
      const vsi = (t.verticalSpeed || 0) * 196.8504;
      const heading = ((eulerFromQuat(state.quat).heading * RAD) % 360 + 360) % 360;
      const { pitch, roll } = eulerFromQuat(state.quat);
      const rpm = t.rpm || 0;
      const fuel = fuelLitres(state.fuelKg ?? aircraft.fuel.usableKg, aircraft.fuel.densityKgL);
      set('airspeed', Math.round(speed), -135 + clamp(speed / 160, 0, 1) * 270);
      set('altitude', Math.round(altitude).toLocaleString('en-GB'), 0);
      set('heading', String(Math.round(heading)).padStart(3, '0'), -heading);
      set('vertical', Math.round(vsi).toLocaleString('en-GB'), clamp(vsi / 2000, -1, 1) * 130);
      set('rpm', Math.round(rpm / 10) * 10, -135 + clamp(rpm / 3000, 0, 1) * 270);
      set('fuel', Math.round(fuel), -135 + clamp(fuel / fuelLitres(aircraft.fuel.usableKg, aircraft.fuel.densityKgL), 0, 1) * 270);
      const ball = root.querySelector('.attitude-ball');
      ball.style.transform = `translateY(${clamp(pitch * RAD * 1.5, -35, 35)}px) rotate(${-roll * RAD}deg)`;
      root.querySelector('.cockpit-status').textContent = state.crashed ? 'AIRCRAFT DAMAGED' : state.fuelKg <= 0 ? 'FUEL EMPTY' : state.landed ? 'ON GROUND' : 'ENGINE RUNNING';
    },
  };
}
