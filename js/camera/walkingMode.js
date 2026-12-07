// First-person walk-around mode, available only after a safe, near-stationary landing.
import { movePosition } from '../physics/geodesy.js';
import { clamp } from '../physics/mathUtils.js';

export function createWalkingMode(viewer, root, aircraft, onExit) {
  const walker = { lat: 0, lon: 0, height: 0 };
  const held = new Set();
  let active = false, heading = 0, pitch = -0.04, dragging = false, lastX = 0, lastY = 0;
  const button = root.querySelector('[data-walk-exit]');
  const touchButtons = [...root.querySelectorAll('[data-walk-key]')];
  const hint = root.querySelector('.walk-hint');
  const canvas = viewer.canvas;

  const keydown = (event) => {
    if (!active) return;
    if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)) {
      held.add(event.code);
      event.preventDefault();
    }
    if (event.code === 'Escape' || event.code === 'KeyE') leave();
  };
  const keyup = (event) => held.delete(event.code);
  const pointerDown = (event) => {
    if (!active) return;
    dragging = true; lastX = event.clientX; lastY = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
  };
  const pointerMove = (event) => {
    if (!active || !dragging) return;
    heading -= (event.clientX - lastX) * 0.004;
    pitch = clamp(pitch - (event.clientY - lastY) * 0.003, -1.25, 0.25);
    lastX = event.clientX; lastY = event.clientY;
  };
  const pointerUp = () => { dragging = false; };
  const leave = () => {
    if (!active) return;
    active = false; held.clear(); dragging = false;
    root.hidden = true;
    onExit();
  };
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  button.addEventListener('click', leave);
  for (const touchButton of touchButtons) {
    const code = touchButton.dataset.walkKey;
    touchButton.addEventListener('pointerdown', (event) => { if (active) { held.add(code); touchButton.setPointerCapture?.(event.pointerId); event.preventDefault(); } });
    const releaseTouch = () => held.delete(code);
    touchButton.addEventListener('pointerup', releaseTouch);
    touchButton.addEventListener('pointercancel', releaseTouch);
    touchButton.addEventListener('lostpointercapture', releaseTouch);
  }

  const enter = (pose) => {
    if (active) return false;
    walker.lat = pose.lat;
    walker.lon = pose.lon;
    walker.height = pose.height - aircraft.geometry.groundClearance + 1.7;
    heading = Math.atan2(
      2 * (pose.quat[0] * pose.quat[3] + pose.quat[1] * pose.quat[2]),
      1 - 2 * (pose.quat[2] ** 2 + pose.quat[3] ** 2),
    );
    pitch = -0.04;
    active = true;
    root.hidden = false;
    hint.textContent = 'WASD to walk · drag to look · E / Esc to return to aircraft';
    return true;
  };

  const update = (dt) => {
    if (!active) return;
    const forward = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0) -
      (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0);
    const sideways = (held.has('KeyD') ? 1 : 0) - (held.has('KeyA') ? 1 : 0);
    const speed = 2.2;
    const north = (Math.cos(heading) * forward - Math.sin(heading) * sideways) * speed;
    const east = (Math.sin(heading) * forward + Math.cos(heading) * sideways) * speed;
    const length = Math.hypot(north, east);
    const factor = length > speed ? speed / length : 1;
    movePosition(walker, [north * factor, east * factor, 0], Math.min(dt, 0.05));
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromRadians(walker.lon, walker.lat, walker.height),
      orientation: { heading, pitch, roll: 0 },
    });
  };

  return { enter, leave, update, get active() { return active; } };
}
