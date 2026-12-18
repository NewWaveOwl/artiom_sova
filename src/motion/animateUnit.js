import { gsap } from '../config/animation';
export function animateUnit(image) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Bob the sprite while the board interpolates the feet between centers.
  const step = gsap.to(image, {
    y: -6,
    rotation: 3,
    duration: 0.08,
    yoyo: true,
    repeat: 3,
  });
  return () => step.revert();
}
