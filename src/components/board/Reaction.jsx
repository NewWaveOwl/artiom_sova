import { useContext, useEffect, useRef } from 'react';
import { MapScene } from './MapArt';
import { point } from '../../utils/hexCoordinates';
import './Reaction.css';

const strikes = {
  Breacher: 230,
  Hawk: 190,
  Rebel: 160,
  Engineer: 160,
  Repair: 400,
  Protectors: 340,
  Railgunner: 400,
  Sunlight: 430,
  Shield: 120,
  Displace: 200,
};
export default function Reaction({ event, lane, anchor }) {
  const scene = useContext(MapScene);
  const { from, at, weapon, text, kind, delay } = event;
  const slot = useRef(lane).current;
  const root = useRef(null);
  const end = point(at),
    start = from ? point(from) : end;
  // Shift only labels within the action row. Account for camera scaling
  // because the controls always stay the same size in screen pixels.
  const origin = point(anchor);
  const gap = end.left - origin.left;
  const side = Math.sign(gap) || (slot % 2 ? -1 : 1);
  const nearMenu = Math.abs(end.top - origin.top) < 210;
  const dx = end.left - start.left,
    dy = end.top - start.top;
  const length = Math.hypot(dx, dy);
  const contact = from ? (strikes[weapon] ?? 0) : 0;
  useEffect(() => {
    if (
      !from ||
      !['Breacher', 'Hawk', 'Rebel', 'Engineer', 'Railgunner'].includes(
        weapon,
      ) ||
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
    scene?.track(source, contact * 2 + (delay || 0));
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
          '--flight': length + 'px',
          rotate: Math.atan2(dy, dx) + 'rad',
          '--delay': delay + 'ms',
          '--impact': contact + delay + 'ms',
          '--strength': Math.min(1, 195 / (length || 1)),
        }}
      >
        {from && weapon === 'Repair' && (
          <>
            <i className="part" />
            <i className="part" />
            <i className="part" />
          </>
        )}
        {from && weapon !== 'Repair' && (
          <>
            <i className="launch" />
            <i className="travel" />
          </>
        )}
        {weapon && <i className="contact" />}
      </div>
      <b
        className={'float ' + kind}
        style={{
          ...end,
          '--offset': [0, 54, -54][slot % 3] + 'px',
          '--lane': Math.floor(slot / 3) * -34 + 'px',
          '--side': side,
          '--gap': Math.abs(gap) + 'px',
          '--clearance': (nearMenu ? 138 : 0) + 'px',
          animationDelay: delay + contact + Math.min(750, slot * 165) + 'ms',
        }}
      >
        {text}
      </b>
    </>
  );
}
