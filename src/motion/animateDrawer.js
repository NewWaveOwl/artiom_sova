import { gsap } from '../config/animation';
export function animateDrawer(element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tween = gsap.from(element, {
    xPercent: 100,
    duration: 0.38,
    ease: 'power3.out',
  });
  // Revert inline transforms if a visitor closes or swaps panels mid-slide.
  return () => tween.revert();
}
