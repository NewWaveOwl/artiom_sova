import { useEffect, useRef } from 'react';
import { point } from '../../utils/hexCoordinates';
import './Reaction.css';

const strikes = {
  Breacher: 230,
  Hawk: 190,
  Rebel: 160,
  Protectors: 340,
  Railgunner: 400,
  Sunlight: 430,
  Shield: 120,
  Displace: 200,
};
export default function Reaction({ event }) {
  const { from, at, weapon, text, kind, delay } = event;
  const root = useRef(null);
  const end = point(at),
    start = from ? point(from) : end;
  const dx = end.left - start.left,
    dy = end.top - start.top;
  const length = Math.hypot(dx, dy);
  const contact = from ? (strikes[weapon] ?? 0) : 0;
  useEffect(() => {
    if (
      !from ||
      !['Breacher', 'Hawk', 'Rebel', 'Railgunner'].includes(weapon) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const source = root.current
      .closest('.world')
      ?.querySelector('[data-piece="' + from + '"]');
    if (!source) return;
    const reach =
      weapon === 'Hawk' ? 0.72 : weapon === 'Breacher' ? 0.42 : -0.06;
    const motion = source.animate(
      [
        { translate: '0px 0px' },
        {
          translate:
            dx * reach +
            'px ' +
            (dy * reach - (weapon === 'Hawk' ? 10 : 0)) +
            'px',
          offset: 0.46,
        },
        { translate: '0px 0px' },
      ],
      { duration: contact * 2, delay, easing: 'ease-in-out' },
    );
    return () => motion.cancel();
  }, [event.id]);
  return (
    <>
      <div
        aria-hidden="true"
        ref={root}
        className={'strike ' + (from ? weapon : 'impact-only')}
        style={{
          ...start,
          width: length,
          rotate: Math.atan2(dy, dx) + 'rad',
          '--delay': delay + 'ms',
          '--impact': contact + delay + 'ms',
          '--strength': Math.min(1, 195 / (length || 1)),
        }}
      >
        {from && (
          <>
            <i className="launch" />
            <i className="travel" />
          </>
        )}
        {weapon && <i className="contact" />}
      </div>
      <b
        className={'float ' + kind}
        style={{ ...end, animationDelay: delay + contact + 'ms' }}
      >
        {text}
      </b>
    </>
  );
}
