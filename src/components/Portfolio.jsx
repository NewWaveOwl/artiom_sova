import { useEffect, useRef, useState } from 'react';
import Loading, { entryDurationMs } from './hud/Loading';
import { warmMap } from './board/MobileMap';
import { sprite } from './board/Unit';
import HexBoard from './board/HexBoard';
import '../styles/global.css';

export default function Portfolio() {
  const board = useRef(null);
  const [entered, setEntered] = useState(false);
  const [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const robot = new Image();
    robot.src = sprite('Breacher');
    Promise.allSettled([warmMap(), robot.decode()]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (entered) return;
    function key(e) {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setEntered(true);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [entered]);
  useEffect(() => {
    if (!entered || revealed) return;
    // If a request never settles, reveal the playable fallback grid anyway.
    if (!ready) {
      const deadline = setTimeout(() => setReady(true), 1800);
      return () => clearTimeout(deadline);
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRevealed(true);
      return;
    }
    // Also release the overlay if the browser cancels the CSS animation.
    const safety = setTimeout(() => setRevealed(true), entryDurationMs + 250);
    return () => clearTimeout(safety);
  }, [entered, ready, revealed]);
  useEffect(() => {
    if (revealed)
      board.current
        ?.querySelector('.power-on, .unit.active')
        ?.focus({ preventScroll: true });
  }, [revealed]);
  return (
    <main aria-label="Artiom Sova portfolio" aria-busy={entered && !revealed}>
      {entered && (
        <div ref={board} inert={!revealed}>
          <HexBoard />
        </div>
      )}
      {!revealed && (
        <Loading
          enter={() => setEntered(true)}
          assembling={entered}
          reveal={entered && ready}
          finish={() => setRevealed(true)}
        />
      )}
    </main>
  );
}
