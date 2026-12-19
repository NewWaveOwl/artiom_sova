import { useState, useRef, useLayoutEffect } from 'react';
import { Glyph } from '../hud/Control';
import Drawer from './Drawer';
import { medals, teams } from '../../actions/startGame';
import './Achievements.css';

const icons = {
  Blue: 'flag',
  Red: 'flag',
  ally: 'shield',
  observer: 'trophy',
  rescue: 'heal',
};
function ResetProgress({ onReset }) {
  const [confirming, confirm] = useState(false);
  const footer = useRef(null);
  const trigger = useRef(null);
  useLayoutEffect(() => {
    if (confirming) footer.current.scrollIntoView({ block: 'nearest' });
  }, [confirming]);
  return (
    <footer className="progress-reset" ref={footer}>
      <button
        type="button"
        ref={trigger}
        aria-expanded={confirming}
        onClick={() => confirm(!confirming)}
      >
        Reset progress
      </button>
      {confirming && (
        <div role="group" aria-label="Confirm reset">
          <p>
            Clear your achievements and visited vaults, restart the battle and
            cover the map in fog? This affects all portfolio tabs in this
            browser and can’t be undone.
          </p>
          <button
            type="button"
            autoFocus
            onClick={() => {
              confirm(false);
              trigger.current.focus();
            }}
          >
            Cancel
          </button>
          <button type="button" className="confirm-reset" onClick={onReset}>
            Reset map and progress
          </button>
        </div>
      )}
    </footer>
  );
}

export default function Achievements({ game, close, join, reset }) {
  const earned = new Set(game.medals);
  return (
    <Drawer title="Achievements" close={close}>
      {(dismiss) => (
        <section className="achievements">
          <h1>Achievements</h1>
          <p>
            {earned.size} of {Object.keys(medals).length} unlocked
          </p>
          <ul>
            {Object.entries(medals).map(([id, label]) => {
              const unlocked = earned.has(id);
              const state = unlocked ? 'Unlocked' : 'Locked';
              return (
                <li key={id} className={id} data-earned={unlocked}>
                  <Glyph icon={icons[id]} />
                  <span>{label}</span>
                  <span role="img" aria-label={state} title={state}>
                    <Glyph icon={unlocked ? 'check' : 'lock'} compact />
                  </span>
                </li>
              );
            })}
          </ul>
          {!game.winner && !game.side && (
            <div className="join-teams">
              {teams.map((team) => (
                <button
                  className={team}
                  key={team}
                  onClick={() => dismiss(() => join(team))}
                >
                  <Glyph icon="flag" /> Join {team}
                </button>
              ))}
            </div>
          )}
          <ResetProgress onReset={() => dismiss(reset)} />
        </section>
      )}
    </Drawer>
  );
}
