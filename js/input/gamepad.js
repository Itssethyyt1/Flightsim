// Reads a gamepad or joystick through the browser Gamepad API.
import { clamp } from '../physics/mathUtils.js';
import { GAMEPAD } from '../config.js';

export function shapeAxis(value, deadzone = GAMEPAD.deadzone, expo = GAMEPAD.expo) {
  const size = Math.abs(value);
  if (size <= deadzone) return 0;
  const x = clamp((size - deadzone) / (1 - deadzone), 0, 1);
  return Math.sign(value) * ((1 - expo) * x + expo * x ** 3);
}

export function createGamepad(getPads = () => navigator.getGamepads?.() ?? []) {
  let previous = [];
  let lastLever = null;

  return {
    describe() {
      const pad = [...getPads()].find(Boolean);
      if (!pad) return 'No gamepad or joystick detected (press a button on it).';
      const axes = pad.axes.map((v, i) => `${i}:${v.toFixed(2)}`).join('  ');
      const buttons = pad.buttons.map((b, i) => (b.pressed ? i : null)).filter((i) => i !== null);
      return `${pad.id}\nlayout: ${pad.mapping === 'standard' ? 'standard' : 'joystick'}\n` +
        `axes ${axes}\nbuttons down: ${buttons.join(', ') || 'none'}`;
    },

    read() {
      const out = { pitch: 0, roll: 0, yaw: 0, throttleRate: 0, trimRate: 0, throttle: null, events: [] };
      const pad = [...getPads()].find(Boolean);
      if (!pad) { previous = []; return out; }

      const standard = pad.mapping === 'standard';
      const map = standard ? GAMEPAD.standard : GAMEPAD.joystick;
      const axis = (i) => shapeAxis(pad.axes[i] ?? 0);
      const button = (i) => pad.buttons[i]?.value ?? 0;
      const pressed = (i) => !!pad.buttons[i]?.pressed;

      out.roll = axis(map.roll);
      out.pitch = axis(map.pitch); // pulling the stick back gives a positive value
      out.yaw = axis(map.yaw);

      if (standard) {
        out.throttleRate = 0.6 * (button(map.throttleUp) - button(map.throttleDown) - axis(map.throttleStick));
      } else if (pad.axes[map.throttleLever] !== undefined) {
        // Only take over the throttle once the lever actually moves.
        const lever = clamp((1 - pad.axes[map.throttleLever]) / 2, 0, 1);
        if (lastLever !== null && Math.abs(lever - lastLever) > 0.01) {
          out.throttle = lever;
          lastLever = lever;
        } else if (lastLever === null) lastLever = lever;
      }

      out.trimRate = 0.12 * ((pressed(map.trimUp) ? 1 : 0) - (pressed(map.trimDown) ? 1 : 0));
      for (const name of ['flapsDown', 'flapsUp', 'reset', 'pause']) {
        const i = map[name];
        if (pressed(i) && !previous[i]) out.events.push(name);
      }
      previous = pad.buttons.map((b) => b.pressed);
      return out;
    },
  };
}
