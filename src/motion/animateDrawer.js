import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../config/animation';
import { compactScreen } from '../utils/useCompactScreen';

// The drawer and Atlas keep their focus targets mounted during the short exit.
export function usePanelMotion(ref, close) {
  const animation = useRef(null),
    slide = useRef(null),
    leaving = useRef(false);
  useLayoutEffect(() => {
    const element = ref.current;
    const dialog = element instanceof HTMLDialogElement;
    if (dialog) element.showModal();
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (motion && dialog && compactScreen()) {
      // One composited layer. Avoid measuring and animating each gallery control.
      slide.current = element.animate(
        [
          { opacity: 0, transform: 'translateY(18px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 180, easing: 'ease-out', fill: 'both' },
      );
    } else if (motion) {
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
          [
            '.map-control',
            '.atlas-vault',
            '.visited-list button',
            '.index h1',
            '.index h2',
            '.index .link',
            '.project > h1',
            '.project > small',
            '.project > .stack',
            '.project > p',
            '.project nav a',
            '.skills button',
            '.sources button',
            // Keep the two team buttons apart during the entire entrance.
            '.join-teams',
            '.planner-tools button',
          ].join(', '),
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
        timeline
          .fromTo(
            items,
            { opacity: 0, y: 32, scale: 0.15, x: (i) => offsets[i] },
            {
              opacity: 1,
              y: 3,
              scale: 0.56,
              duration: 0.24,
              ease: 'power2.out',
            },
            0.09,
          )
          .to(
            items,
            { y: 0, x: 0, scale: 1, duration: 0.27, ease: 'back.out(1.12)' },
            0.33,
          );
      }
    }
    return () => {
      if (dialog) element.close();
      slide.current?.cancel();
      slide.current = null;
      animation.current?.revert();
      animation.current = null;
    };
  }, [ref]);
  return (next) => {
    if (leaving.current) return;
    leaving.current = true;
    const finish = () => {
      // Remove the modal from the top layer before React swaps panels and
      // GSAP restores the original visibility of the title and links.
      if (ref.current instanceof HTMLDialogElement) ref.current.close();
      if (typeof next === 'function') next();
      else close();
    };
    if (slide.current) {
      const anim = slide.current;
      if (!anim.currentTime) return finish();
      anim.onfinish = finish;
      anim.playbackRate = -1.6;
      anim.play();
      return;
    }
    const tl = animation.current;
    if (!tl?.time()) return finish();
    tl.eventCallback('onReverseComplete', finish).timeScale(2.4).reverse();
  };
}
