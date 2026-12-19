import { discover } from './exploration.js';
import { distance, neighbors, tiles } from '../utils/hexCoordinates.js';
import {
  bases,
  blocked,
  earn,
  effect,
  notify,
  player,
  repairAmount,
  rival,
  soldier,
  stats,
  targets,
  teams,
  towers,
  victorySeconds,
} from './startGame.js';

function deployProtector(g, side) {
  const origin = player(g).at;
  const taken = blocked(g);
  const free = (id) => !taken.has(id) && !g.beacons.includes(id);
  const at =
    neighbors(origin).find(free) ??
    tiles
      .filter(free)
      .sort((a, b) => distance(a, origin) - distance(b, origin))[0];
  if (!at) return;
  const support = soldier('Protectors', 'Protectors', side, at);
  // Rejoining during the same turn cannot restore HP or spent actions.
  if (g.reserve) {
    support.hp = g.reserve.hp;
    if (g.reserve.turn === g.turn) {
      support.acted = g.reserve.acted;
      support.skipped = g.reserve.skipped;
      support.moved = g.reserve.moved;
    }
    delete g.reserve;
  }
  g.pilots.push(support);
  discover(g, at);
}

export function allegiance(g, side) {
  if (
    g.winner ||
    side === g.side ||
    (side && (g.side || !teams.includes(side)))
  )
    return;
  g.side = side;
  g.path = [];
  const [robot, support] = g.pilots;
  robot.team = side;
  robot.shield = false;
  if (side) {
    deployProtector(g, side);
  } else {
    if (support) {
      const { hp, acted, moved, skipped } = support;
      g.reserve = { hp, acted, moved, skipped, turn: g.turn };
    }
    g.pilots = [robot];
    g.selected = robot.id;
  }
  notify(
    g,
    side
      ? 'Joined ' + side + ' · End turn to advance both armies.'
      : 'Neutral · Free exploration resumed.',
  );
}
function triumph(g, side) {
  g.winner = side;
  g.remaining = victorySeconds;
  g.path = [];
  g.sites.forEach((s) => (s.owner = side));
  g.troops = g.troops.filter((t) => t.team === side);
  g.selected = player(g).id;
  const previous = g.medals.length;
  earn(g, side);
  if (g.side === side) earn(g, 'ally');
  if (!g.side) earn(g, 'observer');
  g.victoryAwards = g.medals.slice(previous);
}
export function strike(g, u, target, delay = 0) {
  const enemy = target.team;
  const base = target.kind === 'Headquarters';
  const t = base ? g.armies[enemy] : target;
  let power = stats[u.kind].power;
  if (u.kind === 'Sunlight')
    power = Math.ceil(power / Math.max(1, distance(u.at, target.at)));
  const damage = Math.min(t.hp, Math.ceil(power * (t.shield ? 0.5 : 1)));
  t.hp -= damage;
  effect(
    g,
    target.at,
    '−' + damage,
    u.at,
    t.hp ? 'damage' : 'destroy',
    u.kind,
    delay,
  );
  if (t.hp) return;
  if (g.pilots.includes(t)) {
    g.dead = true;
    g.path = [];
    g.message = '';
  } else {
    if (!base) {
      g.troops = g.troops.filter((a) => a !== t);
      if (g.selected === t.id) {
        g.selected = g.pilots[0].id;
        g.path = [];
      }
    }
    if (base || !g.troops.some((a) => a.team === enemy))
      triumph(g, rival(enemy));
  }
}
export function heal(g, inCombat) {
  for (const u of g.pilots) {
    const max = stats[u.kind].hp;
    if (u.hp >= max || !towers.some((at) => distance(at, u.at) === 1)) continue;
    const gain = Math.min(max - u.hp, Math.ceil(max * (inCombat ? 0.25 : 0.1)));
    u.hp += gain;
    effect(g, u.at, '+' + gain, null, 'heal');
    earn(g, 'rescue');
  }
}
export function repair(g, engineer, id, delay = 0) {
  const robot = targets(g, 'repair', engineer).find((t) => t.id === id);
  if (!robot) return false;
  const gain = repairAmount(robot);
  robot.hp += gain;
  engineer.acted = true;
  effect(g, robot.at, '+' + gain + ' HP', engineer.at, 'heal', 'Repair', delay);
  return true;
}
export function resolveAbility(g, mode, id) {
  const u = player(g);
  if (g.winner || u.acted) return;
  if (mode === 'repair') {
    if (!repair(g, u, id))
      return notify(g, 'Choose a damaged allied robot one hex away.');
  } else if (mode === 'shield') {
    if (u.kind !== 'Protectors') return;
    if (!g.side)
      return notify(g, 'Open Achievements and join an army to use Shield.');
    const allies = [...g.pilots, ...g.troops].filter(
      (t) => t.team === g.side && distance(t.at, u.at) === 1,
    );
    if (!allies.length)
      return notify(g, 'Move next to an ally to shield them.');
    for (const a of allies) {
      a.shield = true;
      effect(g, a.at, 'Shield', u.at, 'heal', 'Shield');
    }
    notify(g, 'Shield · Adjacent allies take half damage this turn.');
  } else {
    const t = targets(g, mode).find((a) => a.id === id);
    if (!t) return notify(g, 'Target moved out of range.');
    if (mode === 'displace' && u.kind === 'Breacher') {
      const unavailable = blocked(g);
      const dest = neighbors(t.at)
        .filter(
          (at) =>
            !unavailable.has(at) &&
            !g.beacons.includes(at) &&
            !['0,0', '0,-2'].includes(at),
        )
        .sort((a, b) => distance(b, u.at) - distance(a, u.at))[0];
      if (!dest) return notify(g, 'No empty hex to push into.');
      const origin = t.at;
      t.at = dest;
      if (!g.side) allegiance(g, rival(t.team));
      effect(g, dest, 'Pushed', origin, 'impact', 'Displace');
    } else if (mode === 'attack') {
      if (!g.side) allegiance(g, rival(t.team));
      strike(g, u, t);
    } else return;
  }
  u.acted = !!g.side;
  g.path = [];
}
