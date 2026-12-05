// Runs the physics at a fixed rate, independent of the display frame rate.
export function createFixedStepper(step = 1 / 120, maxSteps = 12) {
  let accumulator = 0;
  return {
    step,
    // Returns how far (0..1) we are between the last two physics states.
    advance(frameSeconds, onStep) {
      accumulator += Math.min(Math.max(frameSeconds, 0), maxSteps * step);
      while (accumulator >= step - 1e-9) {
        onStep(step);
        accumulator -= step;
      }
      return Math.max(accumulator / step, 0);
    },
    reset() { accumulator = 0; },
  };
}
