import { gsap } from '../config/animation';

// The owl stays over its map button. Reveal the name horizontally first,
// then unfold the biography under it without scaling the letters.
export function animatePortrait(panel) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const reveal = gsap.timeline({ defaults: { ease: 'power2.out' } });
  reveal.fromTo(
    panel.querySelector('.profile-name'),
    { clipPath: 'inset(0% 100% 0% 0%)' },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32 },
  );
  reveal.fromTo(
    panel.querySelector('.profile-copy'),
    { clipPath: 'inset(0% 0% 100% 0%)' },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.38 },
  );
  return reveal;
}
