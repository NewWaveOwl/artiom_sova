import { gsap } from '../config/animation';
export const styles = [
  'Rolling wave',
  'Twin arcs',
  'Pop cascade',
  'Rise and split',
  'Spiral',
];
// Production pairs use the same rise and split, in scaled map coordinates.
export function animateOrbit(row, style, { originY } = {}) {
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let tl;
  const ctx = gsap.context(() => {
    tl = gsap.timeline();
    const anchor = row.parentElement;

    const buttons = Array.from(row.children);
    const middle = (buttons.length - 1) / 2;
    // The anchor is the tile centre. Work in its unscaled HUD coordinates.
    const zoom =
      parseFloat(getComputedStyle(anchor).getPropertyValue('--zoom')) || 1;
    const delays = buttons.map(
      (_, i) =>
        [i * 0.095, Math.abs(i - middle) * 0.145, i * 0.145, 0, i * 0.09][
          style
        ],
    );
    // Keep the active robot above neighboring troops during the lift.
    const robot =
      originY === undefined &&
      anchor.closest('.viewport, .world')?.querySelector('.unit.active');
    if (robot)
      tl.set(robot, { zIndex: 6 }).set(
        robot,
        { zIndex: 3 },
        Math.max(...delays) + 0.24,
      );
    buttons.forEach((button, i) => {
      const icon = button.querySelector('.glyph');
      const x =
        row.clientWidth / 2 - button.offsetLeft - button.offsetWidth / 2;
      const y =
        originY ??
        -row.offsetTop - button.offsetTop - button.offsetHeight / 2 - 34 * zoom;
      const side = i < middle ? -1 : 1;
      const delay = delays[i];
      const roll = [-150, side * -120, side * -30, 0, -250][style];
      // Apply the launch pose before paint. A timeline set waits until the
      // first tick, exposing the full-size icons over the vault shortcut.
      gsap.set(icon, { x, y, scale: 0.095, rotation: roll, opacity: 0 });
      tl.to(icon, { opacity: 1, duration: 0.13 }, delay);
      const via = (props, time, duration, ease = 'sine.inOut') =>
        tl.to(icon, { ...props, duration, ease }, delay + time);
      if (style === 0) {
        via(
          { x: x * 0.78, y: y * 0.34, rotation: -66, scale: 0.58 },
          0,
          0.37,
          'power1.out',
        );
        via({ x: 0, y: 0, rotation: 0, scale: 1 }, 0.37, 0.5, 'back.out(1.45)');
      } else if (style === 1) {
        via(
          { x: -side * 14, y: y * 0.65, scale: 0.48, rotation: -side * 48 },
          0,
          0.38,
          'sine.out',
        );
        via({ x: 0, y: 0, scale: 1, rotation: 0 }, 0.38, 0.48, 'power2.out');
      } else if (style === 2) {
        via(
          { x: 0, y: -8, scale: 1.19, rotation: 5 * side },
          0,
          0.43,
          'power2.out',
        );
        via({ y: 0, scale: 1, rotation: 0 }, 0.43, 0.25);
      } else if (style === 3) {
        via({ x: x * 0.94, y: y - 75, scale: 0.56 }, 0, 0.48, 'power2.out');
        via({ x: 0, y: 0, scale: 1 }, 0.48, 0.54, 'back.out(1.12)');
      } else {
        via(
          { x: x - 45, y: y - 32, rotation: -175, scale: 0.32 },
          0,
          0.24,
          'sine.out',
        );
        via({ x: x + 28, y: y - 82, rotation: -74, scale: 0.62 }, 0.24, 0.34);
        via({ x: 0, y: 0, rotation: 0, scale: 1 }, 0.58, 0.48, 'power2.out');
      }
    });
  }, row);
  return {
    tl,
    dispose() {
      ctx.revert();
    },
  };
}
