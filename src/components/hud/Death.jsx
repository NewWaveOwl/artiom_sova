import { useEffect } from 'react';
import './Death.css';
export default function Death({ respawn, variant = 0 }) {
  useEffect(() => {
    function key(e) {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) respawn();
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
      <button autoFocus onClick={respawn}>
        Press <kbd>SPACE</kbd> to respawn
      </button>
    </div>
  );
}
