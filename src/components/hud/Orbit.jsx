import { useLayoutEffect, useRef, useState } from 'react';
import { animateOrbit } from '../../motion/animateOrbit';
import { point } from '../../utils/hexCoordinates';
import Control from './Control';
import './Orbit.css';
export default function Orbit({
  mode,
  unit,
  swap,
  skip,
  command,
  children,
  hint,
  motion = 3,
}) {
  const row = useRef(null),
    animation = useRef(null);
  const open = mode === 'orbit';
  const [leaving, keep] = useState(false);
  const mounted = open || leaving;
  const canSwap = !!swap;
  useLayoutEffect(() => {
    if (!mounted) return;
    animation.current = animateOrbit(row.current, motion);
    return () => {
      animation.current?.dispose();
      animation.current = null;
    };
  }, [mounted, unit.kind, motion, canSwap]);
  useLayoutEffect(() => {
    const timeline = animation.current?.tl;
    if (open) {
      keep(true);
      timeline?.eventCallback('onReverseComplete', null).timeScale(1).play();
    } else if (leaving) {
      if (!timeline?.time()) keep(false);
      else
        timeline
          .eventCallback('onReverseComplete', () => keep(false))
          .timeScale(2.8)
          .reverse();
    }
  }, [open, leaving, unit.kind, motion, canSwap]);
  if (!mounted && !children) return null;
  const actions = [
    [
      'Move',
      'walk',
      () => command('move'),
      !!unit.team && (unit.moved || unit.acted),
    ],
    ['Attack', 'attack', () => command('attack'), unit.acted],
  ];
  if (unit.kind === 'Breacher')
    actions.push([
      'Displace',
      'displace',
      () => command('displace'),
      unit.acted,
    ]);
  if (unit.kind === 'Protectors')
    actions.push(['Shield', 'shield', () => command('shield'), unit.acted]);
  if (unit.kind === 'Engineer')
    actions.push(['Repair', 'heal', () => command('repair'), unit.acted]);
  if (canSwap) actions.push(['Switch', 'swap', swap]);
  if (skip) actions.push(['Skip unit', 'skip', skip, unit.acted]);
  return (
    <div className="anchor" style={point(unit.at)}>
      {mounted && (
        <div className="orbit" inert={!open} ref={row}>
          {actions.map(([label, icon, action, disabled]) => (
            <Control
              key={label}
              className={label === hint ? 'hint-action' : ''}
              data-hint={label === hint ? label : undefined}
              label={label}
              icon={icon}
              disabled={disabled || (!!hint && label !== hint)}
              onClick={action}
            />
          ))}
        </div>
      )}
      {/* Keep the shortcut outside the reversing, inert abilities row. */}
      {children}
    </div>
  );
}
