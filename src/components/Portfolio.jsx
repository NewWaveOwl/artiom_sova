import { useEffect, useState } from 'react';
import Loading from './hud/Loading';
import HexBoard from './board/HexBoard';
import '../styles/global.css';

export default function Portfolio() {
  const [entered, setEntered] = useState(false);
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
  return (
    <main aria-label="Artiom Sova portfolio">
      {entered ? <HexBoard /> : <Loading enter={() => setEntered(true)} />}
    </main>
  );
}
