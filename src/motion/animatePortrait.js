import { animate } from '../config/animation';
export function animatePortrait(image) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pulse = animate(image, {
    scale: [0.4, 1.12, 1],
    rotate: [-15, 0],
    duration: 850,
  });
  return () => pulse.revert();
}
