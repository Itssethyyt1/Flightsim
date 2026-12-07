// Keyboard state. Stick keys ramp in smoothly and spring back when released.
import { clamp } from '../physics/mathUtils.js';

const AXES = {
  pitch: { plus: ['ArrowDown'], minus: ['ArrowUp'], rise: 1.4, fall: 3.5 },
  roll:  { plus: ['ArrowRight'], minus: ['ArrowLeft'], rise: 2.2, fall: 4.0 },
  yaw:   { plus: ['KeyD'], minus: ['KeyA'], rise: 2.0, fall: 4.0 },
};

const PRESSES = {
  KeyF: 'flapsDown', KeyV: 'flapsUp', KeyR: 'reset', KeyP: 'pause', Space: 'pause',
  KeyH: 'help', KeyI: 'stats', KeyU: 'hud', KeyC: 'cockpit', KeyE: 'walk',
  KeyM: 'settings', KeyJ: 'routes', KeyN: 'navigation', KeyQ: 'quality',
  PageUp: 'timeForward', PageDown: 'timeBack', Comma: 'windDown', Period: 'windUp',
  KeyL: 'landingLights', KeyO: 'navigationLights', KeyK: 'beaconLights', Semicolon: 'strobeLights',
};

export function createKeyboard(target = null) {
  const held = new Set();
  let presses = [];
  const values = { pitch: 0, roll: 0, yaw: 0 };

  const down = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (e.code.startsWith('Arrow') || ['Space', 'PageUp', 'PageDown'].includes(e.code)) e.preventDefault?.();
    if (!held.has(e.code) && PRESSES[e.code]) presses.push(PRESSES[e.code]);
    held.add(e.code);
  };
  const up = (e) => held.delete(e.code);
  const release = () => held.clear();

  target?.addEventListener('keydown', down);
  target?.addEventListener('keyup', up);
  target?.addEventListener('blur', release);

  return {
    down, up, release,
    read(dt) {
      for (const [name, axis] of Object.entries(AXES)) {
        const want = (axis.plus.some((k) => held.has(k)) ? 1 : 0) - (axis.minus.some((k) => held.has(k)) ? 1 : 0);
        const reversing = want !== 0 && Math.sign(values[name]) === -want;
        const rate = want === 0 || reversing ? axis.fall : axis.rise;
        values[name] += clamp(want - values[name], -rate * dt, rate * dt);
      }
      const events = presses;
      presses = [];
      return {
        ...values,
        throttleRate: (held.has('KeyW') ? 0.5 : 0) - (held.has('KeyS') ? 0.5 : 0),
        trimRate: (held.has('BracketRight') ? 0.12 : 0) - (held.has('BracketLeft') ? 0.12 : 0),
        brake: held.has('KeyB') ? 1 : 0,
        events,
      };
    },
  };
}
