import { medals } from '../../actions/startGame';
import { useEffect, useRef, useState } from 'react';

import { Glyph } from './Control';
import './Award.css';

export default function Award({ game }) {
  const { winner, victoryAwards } = game;
  const saved = game.medals.includes('rescue');
  const prior = useRef(saved);
  const [rescue, setRescue] = useState(false);
  useEffect(() => {
    if (!saved || prior.current) return;
    prior.current = true;
    setRescue(true);
    const timer = setTimeout(() => setRescue(false), 4400);
    return () => clearTimeout(timer);
  }, [saved]);
  if (!winner && !rescue) return null;
  return (
    <AwardBanner
      key={winner || 'rescue'}
      winner={winner}
      awards={winner ? victoryAwards : ['rescue']}
    />
  );
}
export function AwardBanner({ winner, awards, variant = 3 }) {
  const title = winner ? winner + ' wins' : 'Healed at a tower';
  return (
    <aside
      className={'award ' + (winner || 'recovery')}
      role="status"
      data-variant={variant}
      data-center={variant >= 2 || undefined}
    >
      <Glyph icon="trophy" />
      <div>
        <small>
          {awards.length === 0
            ? 'Battle complete'
            : awards.length === 1
              ? 'Achievement unlocked'
              : awards.length + ' achievements unlocked'}
        </small>
        <strong>
          <span className="award-title">{title}</span>
          <span aria-hidden="true" className="award-fill">
            {Array.from(title, (letter, i) => (
              <span key={i} style={{ '--i': i }} data-letter={letter}>
                {letter}
              </span>
            ))}
          </span>
        </strong>
        {winner && awards.length > 0 && (
          <p>{awards.map((key) => medals[key]).join(' · ')}</p>
        )}
      </div>
    </aside>
  );
}
