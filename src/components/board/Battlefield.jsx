import { useEffect, useLayoutEffect, useRef } from 'react';
import {
  bases,
  player,
  stats,
  teams,
  towers,
  turnSeconds,
  inSight,
} from '../../actions/startGame';
import { point } from '../../utils/hexCoordinates';
import { sprite } from './Unit';
import Reaction from './Reaction';
import tower from '../../assets/game/HealTower.png?url';
import Hub from '../../assets/game/building_hub.png?url';
import Quarry from '../../assets/game/building_alloyquarry.png?url';
import Refinery from '../../assets/game/building_alloymultiplicator.png?url';
import Fuel from '../../assets/game/building_fuelextractor.png?url';
import './Battlefield.css';

const resources = { Quarry, Refinery, Fuel };
export function Sunlight({ game }) {
  const layer = useRef(null);
  const { second, turn, winner } = game;
  useEffect(() => {
    const root = layer.current.parentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const angle = (2 * Math.PI * (((turn - 1) % 4) + second / turnSeconds)) / 4;
    const altitude = Math.sin(angle),
      east = Math.cos(angle);
    root.style.setProperty('--sun-x', 50 - 45 * east + '%');
    root.style.setProperty('--glint', (reduced ? 0 : -east * 44) + 'px');
    root.style.setProperty('--shadow-x', (reduced ? 0 : east * 10) + 'px');
    root.style.setProperty('--shadow-y', 7 - 3 * altitude + 'px');
    root.style.setProperty('--night', Math.max(0, -altitude) * 0.42);
    root.style.setProperty('--glow', Math.abs(east) * 0.18);
    root.style.setProperty('--light', Math.max(0, altitude) * 0.24 + 0.08);
  }, [turn, second]);
  return (
    <div ref={layer} aria-hidden="true" className={'light ' + (winner || '')} />
  );
}
// Draw every step of the route, even when a whole army resolves in one turn.
function Piece({ at, trail, as: Tag, ...props }) {
  const piece = useRef(null);
  const previous = useRef(at);
  useLayoutEffect(() => {
    const start = previous.current;
    previous.current = at;
    if (start === at || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;
    const path = trail?.at(-1) === at ? trail : [at];
    const frames = [start, ...path].map((id) => {
      const { left, top } = point(id);
      return { left: left + 'px', top: top + 'px' };
    });
    const animation = piece.current.animate(frames, {
      duration: Math.min(850, 220 * path.length),
      easing: 'ease-in-out',
    });
    return () => animation.cancel();
  }, [at]);
  return <Tag {...props} ref={piece} style={point(at)} />;
}
export function Army({ game, targets, choose, highlight }) {
  const lanes = new Map();
  const draw = (u, base = false) => {
    const allowed = targets.some((t) => t.id === u.id);
    const hp = base ? game.armies[u.team].hp : u.hp;
    const max = base ? 260 : stats[u.kind].hp;
    const team = game.winner || u.team;
    const label = team + ' ' + u.kind + ' · ' + hp + ' HP';

    return (
      <Piece
        key={game.round + '-' + u.id}
        as="div"
        at={u.at}
        trail={u.trail}
        className={[
          'troop',
          team,
          base ? 'hq' : '',
          !inSight(game, u.at) ? 'veiled' : '',
          allowed ? 'aimed' : '',
          u.shield ? 'protected' : '',
        ].join(' ')}
        title={inSight(game, u.at) ? label : undefined}
      >
        {allowed && (
          <button
            className="targetable"
            aria-label={'Target ' + label}
            onClick={() => choose(u.id)}
          />
        )}
        <img data-piece={u.at} alt="" src={base ? Hub : sprite(u.kind)} />
        {(hp < max || base || allowed) && (
          <meter min="0" max={max} value={hp} aria-label={label} />
        )}
        {base && <b>{team} HQ</b>}
      </Piece>
    );
  };
  return (
    <>
      {teams.map((team) =>
        draw({ team, id: team, kind: 'Headquarters', at: bases[team] }, true),
      )}
      {game.sites.map((s) => (
        <div
          key={s.at}
          className={[
            'site',
            s.owner || 'unclaimed',
            inSight(game, s.at) ? '' : 'veiled',
            inSight(game, s.at) &&
            [...game.troops, ...game.pilots].some((t) => t.at === s.at)
              ? 'occupied'
              : '',
          ].join(' ')}
          style={point(s.at)}
          title={
            inSight(game, s.at)
              ? (s.owner || 'Neutral') + ' ' + s.type
              : undefined
          }
        >
          <img src={resources[s.type]} alt={s.type} />
          <small>
            {s.type === 'Fuel'
              ? '+5 fuel'
              : s.type === 'Refinery'
                ? '+7 alloy'
                : '+4 alloy'}
          </small>
        </div>
      ))}
      {towers.map((id) => (
        <div
          className={inSight(game, id) ? 'heal-tower' : 'heal-tower veiled'}
          style={point(id)}
          key={id}
          title="Healing tower · Adjacent visitors only"
          onPointerEnter={() => highlight(id)}
          onPointerLeave={() => highlight(null)}
        >
          <img src={tower} alt="Healing tower" />
          <b>+</b>
        </div>
      ))}
      {game.troops.filter((u) => inSight(game, u.at)).map((u) => draw(u))}
      {game.pilots.map((u) => (
        <div key={u.id} className="pilot-effects" style={point(u.at)}>
          {u.hp < stats[u.kind].hp && (
            <meter
              value={u.hp}
              max={stats[u.kind].hp}
              aria-label={u.kind + ' health'}
            />
          )}
          {u.shield && <div className="shield" />}
        </div>
      ))}
      {game.effects.map((e) => {
        const lane = lanes.get(e.at) || 0;
        lanes.set(e.at, lane + 1);
        return (
          <Reaction key={e.id} event={e} lane={lane} anchor={player(game).at} />
        );
      })}
    </>
  );
}
