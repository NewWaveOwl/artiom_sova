import { useLayoutEffect, useRef } from 'react';
import { Glyph } from './Control';
import { point } from '../../utils/hexCoordinates';
import './BattleBriefing.css';

export default function BattleBriefing({ scene, advance, finish }) {
  const dialog = useRef(null);
  const { side, enemy, step, last, icon, at } = scene;
  const objective = step === last;
  const nextPilot = step + 1 < last;
  useLayoutEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  const [title, detail] = {
    displace: [
      'Breacher · Displace',
      'Push an adjacent enemy one hex away to clear a path.',
    ],
    shield: [
      'Protector · Shield',
      <>
        Adjacent allies take half damage this turn. Select any friendly unit on
        the map or use{' '}
        <strong>
          <Glyph compact icon="swap" /> Switch
        </strong>{' '}
        to change robots.
      </>,
    ],
    attack: [
      'Destroy ' + enemy + ' HQ',
      <>
        Tap your HQ to build units. Use{' '}
        <strong>
          <Glyph compact icon="skip" /> Skip
        </strong>{' '}
        to pass on a unit. Choose{' '}
        <strong>
          <Glyph compact icon="check" /> End turn
        </strong>{' '}
        to review unused units or finish your turn.
      </>,
    ],
  }[icon];
  return (
    <dialog
      className={'battle-briefing ' + side}
      data-dock={point(at).left > 0 ? 'left' : 'right'}
      aria-labelledby="briefing-title"
      aria-describedby="briefing-detail"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault();
        finish();
      }}
      onKeyDown={(event) => {
        if (event.repeat && ['Enter', 'Space'].includes(event.code))
          event.preventDefault();
      }}
    >
      <div className="briefing-copy" aria-live="polite" aria-atomic="true">
        <header>
          <Glyph icon="flag" compact /> {side} army
          <span>
            {step + 1} / {last + 1}
          </span>
        </header>
        <h2 id="briefing-title">{title}</h2>
        <p id="briefing-detail">{detail}</p>
      </div>
      <footer>
        <button
          className="briefing-next"
          onClick={objective ? finish : advance}
        >
          <Glyph
            compact
            icon={objective ? 'gps-2' : nextPilot ? 'swap' : 'attack'}
          />
          {objective
            ? 'Back to Breacher'
            : nextPilot
              ? 'Switch to Protector'
              : 'Show ' + enemy + ' HQ'}
        </button>
        {!objective && (
          <button className="briefing-skip" onClick={finish}>
            Skip
          </button>
        )}
      </footer>
    </dialog>
  );
}
