import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../config/animation';

// The drawer and Atlas keep their focus targets mounted during the short exit.
export function usePanelMotion(ref, close) {
  const animation = useRef(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const dialog = element instanceof HTMLDialogElement;
    if (dialog) element.showModal();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timeline = gsap.timeline();
      animation.current = timeline;
      timeline.fromTo(
        element,
        {
          opacity: 0,
          y: 42,
          scale: 0.94,
          clipPath: 'inset(42% 46% round 18px)',
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          clipPath: 'inset(0% 0% round 0px)',
          duration: 0.46,
          ease: 'power3.out',
        },
      );
      const items = Array.from(
        element.querySelectorAll(
          '.map-control, .atlas-vault, .visited-list button, .index .link, .project nav a, .skills button, .sources button,.war-report button,.planner-tools button',
        ),
      );
      if (items.length) {
        const parent = element.getBoundingClientRect();
        const offsets = items.map((el) => {
          const rect = el.getBoundingClientRect();
          return Math.max(
            -90,
            Math.min(
              90,
              parent.left + parent.width / 2 - rect.left - rect.width / 2,
            ),
          );
        });
        timeline.fromTo(
          items,
          { opacity: 0, y: 28, scale: 0.24, x: (i) => offsets[i] },
          {
            y: 0,
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.36,
            ease: 'back.out(1.35)',
            stagger: { amount: 0.11, from: 'center' },
          },
          0.16,
        );
      }
    }
    return () => {
      animation.current?.revert();
      animation.current = null;
      if (dialog) element.close();
    };
  }, [ref]);
  return () => {
    const tl = animation.current;
    if (!tl?.time()) return close();
    tl.eventCallback('onReverseComplete', close).timeScale(2.8).reverse();
  };
}
