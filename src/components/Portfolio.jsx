import { useEffect, useState } from 'react';
import Loading from './hud/Loading';
import HexBoard from './board/HexBoard';
import '../styles/global.css';

export default function Portfolio() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase(2);
      return;
    }
    const deploy = setTimeout(() => setPhase(1), 950);
    const land = setTimeout(() => setPhase(2), 1650);
    return () => {
      clearTimeout(deploy);
      clearTimeout(land);
    };
  }, []);
  return (
    <main aria-label="Artiom Sova portfolio">
      <div hidden={phase < 2}>
        <HexBoard />
      </div>
      {phase < 2 && <Loading deploying={phase === 1} />}
    </main>
  );
}
