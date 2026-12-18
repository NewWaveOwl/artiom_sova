import { useLayoutEffect, useRef, useState } from 'react';
import { animateOrbit } from '../../motion/animateOrbit';
import { point } from '../../utils/hexCoordinates';
import Control from './Control';
import './Orbit.css';
export default function Orbit({
  mode,
  unit,
  select,
  command,
  vault,
  openVault,
  motion = 3,
}) {
  const row = useRef(null),
    animation = useRef(null);
  const open = mode === 'orbit';
  const [leaving, keep] = useState(false);
  const mounted = open || leaving;
  const hasVault = !!vault;
  useLayoutEffect(() => {
    if (!mounted) return;
    animation.current = animateOrbit(row.current, motion);
    return () => {
      animation.current?.dispose();
      animation.current = null;
    };
  }, [mounted, unit.kind, motion, hasVault]);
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
  }, [open, leaving, unit.kind, motion, hasVault]);
  if (!mounted) return null;
  const actions = [
    [
      'Move',
      'walk',
      () => command('move'),
      !!unit.team && (unit.moved || unit.acted),
    ],
    ['Attack', 'attack', () => command('attack'), unit.acted],
    unit.kind === 'Breacher'
      ? ['Displace', 'displace', () => command('displace'), unit.acted]
      : ['Shield', 'shield', () => command('shield'), unit.acted],
    [
      'Switch',
      'swap',
      () => select(unit.kind === 'Breacher' ? 'Protectors' : 'Breacher'),
    ],
  ];
  if (vault) actions.push(['Open vault', 'folder', openVault]);
  return (
    <div className="anchor" style={point(unit.at)}>
      {mounted && (
        <div className="orbit" inert={!open} ref={row}>
          {actions.map(([label, icon, action, disabled]) => (
            <Control
              key={label}
              label={label}
              icon={icon}
              disabled={disabled}
              onClick={action}
            />
          ))}
        </div>
      )}
    </div>
  );
}
