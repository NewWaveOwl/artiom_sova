import { exit } from '../../motion/exit';
import { useEffect } from 'react';
import './Death.css';
export default function Death({ respawn, variant = 0 }) {
  const leave = () => exit(document.querySelector('.death-screen'), respawn);
  useEffect(() => {
    function key(e) {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) leave();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [respawn]);
  return (
    <div
      className="death-screen"
      data-style={variant}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="death-title"
    >
      <h1 id="death-title">You died</h1>
      <button autoFocus onClick={leave}>
        <span className="key-prompt">
          Press <kbd>SPACE</kbd> to respawn
        </span>
        <span className="tap-prompt">Tap to respawn</span>
      </button>
    </div>
  );
}
