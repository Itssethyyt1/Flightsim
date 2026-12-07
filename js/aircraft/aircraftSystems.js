// Independent aircraft exterior-light circuits. These switches are stateful;
// visual light emitters can be attached to the same state in a later rendering pass.
const DEFAULTS = Object.freeze({ landing: false, navigation: true, beacon: true, strobe: false });

export function createAircraftSystems() {
  const state = { ...DEFAULTS };
  return {
    state,
    toggle(name) {
      if (!Object.hasOwn(state, name)) return false;
      state[name] = !state[name];
      return state[name];
    },
    reset() {
      Object.assign(state, DEFAULTS);
    },
  };
}
