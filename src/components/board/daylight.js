import { turnSeconds } from '../../actions/startGame.js';

export const cycle = ({ turn, second }) =>
  (((turn - 1) % 4) + second / turnSeconds) / 4;

// One revolution spans four turns. The marker lights come on around dusk.
export function daylight(phase, reduced = false) {
  const angle = 2 * Math.PI * phase;
  const altitude = Math.sin(angle);
  const east = Math.cos(angle);
  return {
    '--sun-x': 50 - 45 * east + '%',
    '--glint': (reduced ? 0 : -east * 44) + 'px',
    '--shadow-x': (reduced ? 0 : east * 10) + 'px',
    '--shadow-y': 7 - 3 * altitude + 'px',
    '--night': Math.max(0, -altitude) * 0.42,
    '--lamps': Math.max(0, Math.min(1, 0.4 - altitude * 2)),
    '--twilight': Math.abs(east) * 0.065,
    '--light': Math.max(0, altitude) * 0.2 + 0.08,
  };
}

// Flatten the two translucent overlays (twilight over night) into one color.
// A phone can paint it on the simulation tick without animating two full screens.
export function mobileTint(light) {
  const dusk = light['--twilight'];
  const night = light['--night'] * (1 - dusk);
  const alpha = dusk + night;
  if (!alpha) return 'transparent';
  const blend = (a, b) => Math.round((a * night + b * dusk) / alpha);
  return `rgba(${blend(18, 255)}, ${blend(44, 192)}, ${blend(103, 173)}, ${alpha})`;
}
