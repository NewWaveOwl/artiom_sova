import { useEffect, useState, useRef } from 'react';
import { Glyph } from '../hud/Control';
import { thumb } from './vaultMedia';

const loadGame = () => import('./Tonkk');
const loadPlanner = () => import('./PlannerPreview');

export default function VaultDemo({ game, mobile }) {
  const [Demo, mount] = useState(null);
  const [state, set] = useState('ready');
  const startButton = useRef(null);
  function start() {
    if (state === 'loading' || Demo) return;
    set('loading');
    (game ? loadGame : loadPlanner)().then(
      (module) => mount(() => module.default),
      () => set('retry'),
    );
  }
  useEffect(() => {
    if (!game || Demo) return;
    function key(e) {
      if (
        !e.repeat &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        ['KeyY', 'KeyP'].includes(e.code)
      ) {
        e.preventDefault();
        startButton.current?.click();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [game, Demo]);
  if (Demo) return <Demo />;
  const label =
    state === 'loading'
      ? 'Loading…'
      : state === 'retry'
        ? 'Retry'
        : game
          ? 'Play'
          : 'Try planner';
  return (
    <button
      ref={startButton}
      aria-label={label}
      className={'demo-cover ' + (game ? 'terminal-cover' : 'planner-cover')}
      disabled={state === 'loading'}
      onClick={start}
    >
      {game ? (
        <strong>Defeat 20 enemies</strong>
      ) : (
        <img
          decoding="async"
          src={thumb(mobile ? 'TransitPhone.png' : 'TransitDesktop.png')}
          alt=""
        />
      )}
      <span>
        <Glyph icon="play" />
        {label}
      </span>
    </button>
  );
}
