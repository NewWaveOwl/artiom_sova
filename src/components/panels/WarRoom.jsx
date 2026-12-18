import { Glyph } from '../hud/Control';
import Drawer from './Drawer';
import { medals, teams, cap, stats } from '../../actions/startGame';
import { income } from '../../actions/advanceTurn';
export default function WarRoom({ game, close, join, earned }) {
  return (
    <Drawer title="Battle report" close={close}>
      {(dismiss) => (
        <section className="war-report">
          <h1>Battle report</h1>
          <p>
            {game.side
              ? 'You support ' +
                game.side +
                '. Resign at any time to return to free exploration.'
              : 'Both armies ignore you until you join a side or attack its rival. Only armies build units and claim mines.'}
          </p>
          {teams.map((team) => {
            const a = game.armies[team],
              gain = income(game, team);
            return (
              <section key={team} className={team}>
                <h2>{team} army</h2>
                <p>
                  {game.troops.filter((u) => u.team === team).length} / {cap}{' '}
                  units · HQ {a.hp} HP
                </p>
                <p>
                  {a.alloy} alloy (+{gain.alloy}) · {a.fuel} fuel (+{gain.fuel})
                </p>
                <p>
                  {a.queue
                    ? 'Building ' +
                      a.queue.kind +
                      ' · ' +
                      a.queue.left +
                      (a.queue.left === 1
                        ? ' turn remaining'
                        : ' turns remaining')
                    : game.troops.filter((u) => u.team === team).length >= cap
                      ? 'Army at capacity'
                      : 'Waiting for production'}
                </p>
                {!game.winner && !game.side && (
                  <button onClick={() => dismiss(() => join(team))}>
                    <Glyph icon="flag" />
                    Join {team}
                  </button>
                )}
              </section>
            );
          })}
          <h2>Your squad</h2>
          {game.pilots.map((u) => (
            <p key={u.id}>
              {u.kind} · {u.hp}/{stats[u.kind].hp} HP · Range{' '}
              {stats[u.kind].range}
            </p>
          ))}
          <h2>Achievements</h2>
          {Object.entries(medals).map(([key, label]) => (
            <p key={key}>
              <strong>{earned.includes(key) ? 'Unlocked' : 'Locked'}</strong> ·{' '}
              {label}
            </p>
          ))}
        </section>
      )}
    </Drawer>
  );
}
