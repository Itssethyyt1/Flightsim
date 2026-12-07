// Lightweight canvas flight display: attitude, heading, speed and altitude.
import { eulerFromQuat, RAD } from '../physics/mathUtils.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  let visible = true;
  const width = canvas.width;
  const height = canvas.height;
  const cx = width / 2;
  const cy = 91;
  const radius = 76;

  function text(value, x, y, align = 'center', size = 12) {
    ctx.font = `600 ${size}px system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.fillStyle = '#f4f8ff';
    ctx.fillText(value, x, y);
  }

  function update(state) {
    if (!visible) return;
    const { pitch, roll, heading } = eulerFromQuat(state.quat);
    const telemetry = state.telemetry || {};
    const speed = Math.round((telemetry.cas || 0) * 1.943844);
    const altitude = Math.round(state.height * 3.28084);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(5, 13, 23, .82)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-roll);
    ctx.translate(0, clamp(pitch * RAD * 2.1, -65, 65));

    ctx.fillStyle = '#2879ad';
    ctx.fillRect(-radius - 10, -radius - 100, (radius + 10) * 2, radius + 100);
    ctx.fillStyle = '#9b623b';
    ctx.fillRect(-radius - 10, 0, (radius + 10) * 2, radius + 110);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius - 10, 0);
    ctx.lineTo(radius + 10, 0);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.5;
    for (let degrees = -30; degrees <= 30; degrees += 10) {
      if (degrees === 0) continue;
      const y = -degrees * 2.1;
      const half = degrees % 20 === 0 ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(half, y);
      ctx.stroke();
      text(String(Math.abs(degrees)), -half - 5, y + 4, 'right', 9);
      text(String(Math.abs(degrees)), half + 5, y + 4, 'left', 9);
    }
    ctx.restore();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd34e';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy);
    ctx.lineTo(cx - 5, cy + 4);
    ctx.lineTo(cx, cy + 1);
    ctx.lineTo(cx + 5, cy + 4);
    ctx.lineTo(cx + 18, cy);
    ctx.lineTo(cx + 5, cy - 4);
    ctx.lineTo(cx, cy - 1);
    ctx.lineTo(cx - 5, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd34e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - radius - 1);
    ctx.lineTo(cx - 6, cy - radius + 9);
    ctx.lineTo(cx + 6, cy - radius + 9);
    ctx.closePath();
    ctx.fill();

    const headingDeg = (Math.round(heading * RAD) + 360) % 360;
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    ctx.fillRect(cx - 42, 176, 84, 20);
    text(`${String(headingDeg).padStart(3, '0')}°`, cx, 191, 'center', 13);
    text(`IAS ${speed} kt`, 12, 20, 'left', 12);
    text(`ALT ${altitude.toLocaleString('en-GB')} ft`, width - 12, 20, 'right', 12);
    const vs = Math.round((telemetry.verticalSpeed || 0) * 196.8504);
    text(`VS ${vs.toLocaleString('en-GB')} ft/min`, 12, height - 12, 'left', 11);
    text(`${(telemetry.loadFactor ?? 1).toFixed(1)} G`, width - 12, height - 12, 'right', 11);
  }

  return {
    update,
    toggle() {
      visible = !visible;
      canvas.hidden = !visible;
    },
    get visible() { return visible; },
  };
}
