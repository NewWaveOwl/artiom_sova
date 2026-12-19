import { useLayoutEffect, useRef } from 'react';
import { Glyph } from './Control';
import './EndTurnDialog.css';

export default function EndTurnDialog({ count, resume, finish }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="end-turn-dialog"
      aria-labelledby="end-title"
      aria-describedby="end-count"
      onCancel={(e) => {
        e.preventDefault();
        resume();
      }}
      onKeyDown={(e) => {
        if (e.repeat && (e.key === 'Enter' || e.code === 'Space'))
          e.preventDefault();
      }}
    >
      <h2 id="end-title">End turn?</h2>
      <p id="end-count">
        {count === 1
          ? '1 unit still has an action available.'
          : count + ' units still have actions available.'}
      </p>
      <footer>
        <button onClick={resume}>Continue playing</button>
        <button onClick={finish}>
          <Glyph icon="check" compact /> End turn
        </button>
      </footer>
    </dialog>
  );
}
