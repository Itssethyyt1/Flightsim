// Merges keyboard and gamepad into the pilot controls the flight model reads.
import { clamp } from '../physics/mathUtils.js';

export function createControls(keyboard, gamepad, aircraft) {
  const state = { pitch: 0, roll: 0, yaw: 0, trim: 0, throttle: 0, flapIndex: 0, brake: 0 };

  return {
    state,
    reset(initial) { Object.assign(state, initial); },
    // Returns the one-off actions (reset, pause, help...) pressed since the last call.
    update(dt, flying) {
      const k = keyboard.read(dt);
      const g = gamepad.read();
      const events = [...k.events, ...g.events];

      state.pitch = clamp(k.pitch + g.pitch, -1, 1);
      state.roll = clamp(k.roll + g.roll, -1, 1);
      state.yaw = clamp(k.yaw + g.yaw, -1, 1);
      state.brake = k.brake ?? 0;
      if (!flying) return events;

      state.throttle = clamp(g.throttle ?? state.throttle + (k.throttleRate + g.throttleRate) * dt, 0, 1);
      state.trim = clamp(state.trim + (k.trimRate + g.trimRate) * dt, -0.6, 0.6);
      const lastFlap = aircraft.flaps.angles.length - 1;
      for (const e of events) {
        if (e === 'flapsDown') state.flapIndex = Math.min(state.flapIndex + 1, lastFlap);
        if (e === 'flapsUp') state.flapIndex = Math.max(state.flapIndex - 1, 0);
      }
      return events;
    },
  };
}
