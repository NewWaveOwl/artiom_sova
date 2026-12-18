// Leave gameplay clocks independent of the short handoff between screens.
export function exit(element, done) {
  if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches)
    return done();
  if (element.dataset.leaving) return;
  element.dataset.leaving = 'true';
  const motion = element.animate(
    [{ opacity: 1 }, { opacity: 0, translate: '0 8px' }],
    { duration: 190, easing: 'ease-in', fill: 'forwards' },
  );
  motion.onfinish = () => {
    if (element.isConnected) done();
  };
}
