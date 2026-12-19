import { useEffect, useLayoutEffect, useRef } from 'react';
import { MapArt } from './MapArt';
import {
  bases,
  player,
  stats,
  teams,
  towers,
  inSight,
  visibleProduction,
} from '../../actions/startGame';
import { animateOrbit } from '../../motion/animateOrbit';
import { point, placement } from '../../utils/hexCoordinates';
import { sprite } from './Unit';
import Reaction from './Reaction';
import tower from '../../assets/game/HealTower.png?url';
import Hub from '../../assets/game/building_hub.png?url';
import Quarry from '../../assets/game/building_alloyquarry.png?url';
import Refinery from '../../assets/game/building_alloymultiplicator.png?url';
import Fuel from '../../assets/game/building_fuelextractor.png?url';
import { Glyph } from '../hud/Control';
import { cycle, daylight, towerPhase, mobileTint } from './daylight';
import TowerLight from './TowerLight';
import './Battlefield.css';

const resources = { Quarry, Refinery, Fuel };
export function Sunlight({ game, mobile }) {
  const layer = useRef(null);
  const { second, turn, winner } = game;
  useEffect(() => {
    const root = layer.current.parentElement;
    if (mobile) {
      const light = daylight(cycle({ turn, second }), true);
      // Keep per-second changes on the tint itself. Avoid invalidating all map
      // descendants through inherited lighting properties on each tick.
      layer.current.style.backgroundColor = winner ? '' : mobileTint(light);
      const level = Math.round(light['--lamps'] * 4) / 4;
      if (root.style.getPropertyValue('--lamps') !== String(level))
        root.style.setProperty('--lamps', level);
      return;
    }
    layer.current.style.removeProperty('background-color');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = { turn, second };
    const lighting = {
      ...daylight(cycle(clock), reduced),
      ...towerPhase(clock),
    };
    for (const [key, value] of Object.entries(lighting))
      root.style.setProperty(key, value);
  }, [turn, second, mobile, winner]);
  return (
    <div ref={layer} aria-hidden="true" className={'light ' + (winner || '')} />
  );
}
export function HealingTower({
  id,
  veiled,
  highlight,
  signal = false,
  marker,
}) {
  return (
    <div
      className={veiled ? 'heal-tower veiled' : 'heal-tower'}
      style={point(id)}
      title={
        veiled ? undefined : 'Healing tower · Heals visitors one tile away'
      }
      onPointerEnter={() => highlight?.(id)}
      onPointerLeave={() => highlight?.(null)}
    >
      <MapArt
        art="heal"
        at={id}
        veiled={veiled}
        src={tower}
        alt={veiled ? '' : 'Healing tower'}
      />
      {signal &&
        !veiled &&
        (marker ? (
          <span className="tower-marker" style={marker} aria-hidden="true" />
        ) : (
          <TowerLight />
        ))}
      {!veiled && <Glyph icon="heal" />}
    </div>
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
    const frames = [start, ...path].map(placement);
    const animation = piece.current.animate(frames, {
      duration: Math.min(850, 220 * path.length),
      easing: 'ease-in-out',
    });
    return () => animation.cancel();
  }, [at]);
  return <Tag {...props} ref={piece} style={placement(at)} />;
}
function Health({ hp, max, label }) {
  return (
    <span
      role="meter"
      className="hp-bar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={hp}
    >
      <span style={{ width: (100 * hp) / max + '%' }} />
    </span>
  );
}
function Production({ output }) {
  const row = useRef(null);
  useLayoutEffect(() => {
    if (!output) return;
    const motion = animateOrbit(row.current, 3, { originY: 76 });
    return () => motion?.dispose();
  }, [output]);
  if (!output) return null;
  const { resource, amount } = output;
  const label = '+' + amount + ' ' + resource + ' per turn';
  return (
    <span className="production" title={label} role="img" aria-label={label}>
      <span className="production-pair" ref={row}>
        <span>
          <Glyph icon={resource} />
        </span>
        <span>
          <span className="glyph">+{amount}</span>
        </span>
      </span>
    </span>
  );
}
export function Army({
  game,
  targets,
  choose,
  highlight,
  mobile,
  objective,
  roster,
  visible,
  quiet,
  openHQ,
}) {
  const marker = mobile ? towerPhase(game) : null;
  const occupied = new Set([...game.troops, ...game.pilots].map((t) => t.at));
  const lanes = new Map();
  // Once an effect was outside the camera or behind a vault, do not
  // replay its damage or shot on return to the same hex.
  const suppressed = useRef(new Set());
  const hidden = new Set();
  const reactions = game.effects.filter((e) => {
    if (!quiet && visible(e.at) && !suppressed.current.has(e.id)) return true;
    hidden.add(e.id);
    return false;
  });
  useLayoutEffect(() => {
    suppressed.current = hidden;
  });
  const anchor = player(game).at;
  const draw = (u, base = false) => {
    const allowed = targets.some((t) => t.id === u.id);
    const featured = base && objective === u.team;
    const ownHQ = base && game.side === u.team && !game.winner && openHQ;
    const hp = base ? game.armies[u.team].hp : u.hp;
    const max = base ? 260 : stats[u.kind].hp;
    const team = game.winner || u.team;
    const label = team + ' ' + u.kind + ' · ' + hp + ' HP';
    const veiled = !featured && !ownHQ && !inSight(game, u.at);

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
          featured ? 'objective' : veiled ? 'veiled' : '',
          allowed ? 'aimed' : '',
          u.shield ? 'protected' : '',
        ].join(' ')}
        title={inSight(game, u.at) ? label : undefined}
      >
        {ownHQ && (
          <button
            className="open-hq"
            aria-label={'Open ' + team + ' HQ'}
            onClick={openHQ}
          />
        )}
        {allowed && (
          <button
            className="targetable"
            aria-label={'Target ' + label}
            onClick={() => choose(u.id)}
          />
        )}
        <MapArt
          art={base ? 'hq' : 'troop'}
          team={team}
          active={featured}
          at={u.at}
          veiled={veiled}
          data-piece={u.at}
          alt=""
          src={base ? Hub : sprite(u.kind)}
        />
        {(hp < max || base || allowed) && <Health {...{ hp, max, label }} />}
        {base && (
          <>
            <span className="hq-badge" aria-label={team + ' HQ'} role="img">
              <Glyph icon="flag" compact />
              HQ
            </span>
            <Production
              output={
                !featured && visibleProduction(game, { at: u.at, type: u.kind })
              }
            />
          </>
        )}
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
            inSight(game, s.at) && occupied.has(s.at) ? 'occupied' : '',
          ].join(' ')}
          style={point(s.at)}
          title={
            inSight(game, s.at)
              ? (s.owner || 'Neutral') + ' ' + s.type
              : undefined
          }
        >
          <MapArt
            art="site"
            at={s.at}
            veiled={!inSight(game, s.at)}
            occupied={inSight(game, s.at) && occupied.has(s.at)}
            src={resources[s.type]}
            alt={s.type}
          />
          <Production output={visibleProduction(game, s)} />
        </div>
      ))}
      {towers.map((id) => (
        <HealingTower
          key={id}
          id={id}
          veiled={!inSight(game, id)}
          highlight={highlight}
          signal={!game.winner && !quiet && visible(id)}
          marker={marker}
        />
      ))}
      {game.troops
        .filter(
          (u) => u.team !== game.side && visible(u.at) && inSight(game, u.at),
        )
        .map((u) => draw(u))}
      {roster.map((u) => (
        <div
          key={u.id}
          className={'pilot-effects ' + (game.side || 'visitor')}
          style={placement(u.at)}
        >
          {u.hp < stats[u.kind].hp && (
            <Health
              hp={u.hp}
              max={stats[u.kind].hp}
              label={u.kind + ' health'}
            />
          )}
          {u.shield && <div className="shield" />}
        </div>
      ))}
      {reactions.map((e) => {
        const lane = lanes.get(e.at) || 0;
        lanes.set(e.at, lane + 1);
        return <Reaction key={e.id} event={e} lane={lane} anchor={anchor} />;
      })}
    </>
  );
}
