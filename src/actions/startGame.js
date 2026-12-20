import { discover, sightRange } from './exploration.js';
import { distance, neighbors, routes } from '../utils/hexCoordinates.js';

export const teams = ['Blue', 'Red'];
export const rival = (side) => (side === 'Blue' ? 'Red' : 'Blue');
export const towers = ['-8,0', '-4,-4', '-2,2', '2,0', '5,3', '9,-1'];
export const bases = { Blue: '-10,0', Red: '10,0' };
export const production = {
  Headquarters: { resource: 'alloy', amount: 5 },
  Quarry: { resource: 'alloy', amount: 4 },
  Refinery: { resource: 'alloy', amount: 7 },
  Fuel: { resource: 'fuel', amount: 5 },
};
export function visibleProduction(game, building) {
  return game.side && !game.dead && !game.winner && inSight(game, building.at)
    ? production[building.type]
    : null;
}
export const cap = 15;
export const turnSeconds = 30;
export const victorySeconds = 6;
export const medals = {
  Blue: 'See Blue win',
  Red: 'See Red win',
  ally: 'Help your army win',
  observer: 'Watch a victory while neutral',
  rescue: 'Heal at a tower',
};
// Combat stats adapted from Godot GameplayController. Last two fields are
// portfolio-specific additive alloy prices and training durations.
const templates = {
  Rebel: [72, 24, 1, 3, 15, 1],
  Breacher: [160, 45, 1, 4, 30, 2],
  Protectors: [150, 30, 2, 3, 35, 2],
  Hawk: [200, 50, 1, 5, 40, 2],
  Sunlight: [110, 30, 5, 2, 50, 3],
  Railgunner: [100, 25, 3, 2, 65, 4],
  Engineer: [80, 20, 1, 3, 20, 1],
};
export const stats = Object.fromEntries(
  Object.entries(templates).map(
    ([name, [hp, power, range, speed, cost, time]]) => [
      name,
      { hp, power, range, speed, cost, time },
    ],
  ),
);
export function soldier(id, kind, team, at, founder = false) {
  return {
    id,
    kind,
    team,
    at,
    hp: stats[kind].hp,
    founder,
    shield: false,
    moved: false,
    acted: false,
    skipped: false,
  };
}
export function army(side) {
  return { side, hp: 260, alloy: 15, fuel: 12, queue: null, serial: 0 };
}
export function startGame(vaults, round = 1) {
  const troops = [];
  const sites = [];
  for (const side of teams) {
    const blue = side === 'Blue';
    const formation = blue
      ? ['-1,-1', '-3,1', '-6,2', '-9,-3', '-6,0']
      : ['1,1', '3,-1', '6,0', '9,3', '7,1'];
    const roster = ['Breacher', 'Sunlight', 'Protectors', 'Hawk', 'Engineer'];
    roster.forEach((kind, i) =>
      troops.push(soldier(side + i, kind, side, formation[i], true)),
    );
    sites.push(
      { at: blue ? '-9,3' : '9,-3', owner: side, type: 'Quarry' },
      { at: blue ? '-8,-4' : '8,6', owner: side, type: 'Fuel' },
      { at: blue ? '-2,6' : '3,5', owner: null, type: 'Refinery' },
    );
  }
  const game = {
    explored: new Set(),
    visited: new Set(),
    round,
    turn: 1,
    second: 0,
    cursor: 0,
    side: null,
    winner: null,
    dead: false,
    remaining: 0,
    armies: { Blue: army('Blue'), Red: army('Red') },
    troops,
    sites,
    pilots: [soldier('Breacher', 'Breacher', null, '0,0')],
    selected: 'Breacher',
    beacons: vaults.map((v) => v.id),
    path: [],
    medals: [],
    effects: [],
    event: 0,
    message: '',
    notice: 0,
  };
  game.pilots.forEach((p) => discover(game, p.at));
  return game;
}
export function commandUnits(g) {
  return g.side
    ? [...g.pilots, ...g.troops.filter((u) => u.team === g.side)]
    : g.pilots;
}
export const player = (g) =>
  commandUnits(g).find((u) => u.id === g.selected) ?? g.pilots[0];

export function buildStatus(g, kind) {
  if (!g.side || g.dead || g.winner || !Object.hasOwn(stats, kind))
    return 'Unavailable';
  const army = g.armies[g.side];
  if (army.queue) return 'HQ busy';
  if (commandUnits(g).length >= cap) return 'Army full';
  const { cost, time } = stats[kind];
  if (army.alloy < cost) return 'Need ' + (cost - army.alloy) + ' more alloy';
  if (army.fuel < time) return 'Need ' + (time - army.fuel) + ' more fuel';
  return '';
}
// A route can cross a vault on the way to a different destination.
export function vaultAtPlayer(game, vaults) {
  if (game.dead || game.winner) return;
  const at = player(game).at;
  return vaults.find((v) => v.id === at);
}
// Victory reveals the map temporarily, without adding distant tiles to the Atlas.
export const inSight = (g, at) =>
  !!g.winner ||
  g.explored.has(at) ||
  g.pilots.some((p) => distance(p.at, at) <= sightRange);
export function blocked(g, except) {
  return new Set([
    ...towers,
    ...Object.values(bases),
    ...[...g.troops, ...g.pilots].filter((u) => u !== except).map((u) => u.at),
  ]);
}
export function pathsFor(g) {
  if (g.dead) return new Map();
  const u = player(g);
  const limit = g.side
    ? u.moved || u.acted
      ? 0
      : stats[u.kind].speed
    : Infinity;
  const occupied = blocked(g, u);
  // Keep the visitor's respawn hex available when commanding other troops.
  if (g.troops.includes(u)) occupied.add('0,0');
  return routes(u.at, occupied, limit);
}
// A nearby flag across water can require a longer walk than one on land.
export function closestVault(g, vaults) {
  const paths = pathsFor(g);
  let best = null,
    steps = Infinity;
  for (const v of vaults) {
    const length = paths.get(v.id)?.length;
    if (length < steps) {
      best = v;
      steps = length;
    }
  }
  return best;
}
// The Engineer services robots only. Rebels and Engineers are infantry.
export function alliedRobots(g, engineer) {
  if (engineer.kind !== 'Engineer' || !engineer.team || engineer.acted)
    return [];
  return [...g.pilots, ...g.troops].filter(
    (u) =>
      u.team === engineer.team &&
      u.kind !== 'Rebel' &&
      u.kind !== 'Engineer' &&
      u.hp > 0,
  );
}
export function damagedRobots(g, engineer) {
  return alliedRobots(g, engineer).filter((u) => u.hp < stats[u.kind].hp);
}
export function repairAmount(robot) {
  const max = stats[robot.kind].hp;
  return Math.min(max - robot.hp, Math.ceil(max / 4));
}
export function targets(g, mode, p = player(g)) {
  if (g.dead || g.winner || p.acted) return [];
  if (mode === 'repair')
    return damagedRobots(g, p).filter((t) => distance(p.at, t.at) === 1);
  if (mode !== 'attack' && mode !== 'displace') return [];
  const pool = g.troops.filter((t) => t.team !== g.side);
  if (mode === 'attack')
    for (const team of teams)
      if (team !== g.side)
        pool.push({ id: team, team, at: bases[team], kind: 'Headquarters' });
  return pool.filter(
    (t) =>
      distance(t.at, p.at) <= (mode === 'displace' ? 1 : stats[p.kind].range) &&
      (stats[p.kind].range <= sightRange || inSight(g, t.at)),
  );
}
// Check one step rather than building full routes for every unit on the map.
// Put the current unit last so review cycles through the roster in order.
export function pendingOrders(g) {
  if (!g.side || g.winner || g.dead) return [];
  const units = commandUnits(g);
  const next = units.findIndex((u) => u.id === g.selected) + 1;
  const taken = blocked(g);
  return [...units.slice(next), ...units.slice(0, next)].filter((u) => {
    if (u.acted) return false;
    if (
      !u.moved &&
      neighbors(u.at).some(
        (at) => !taken.has(at) && (at !== '0,0' || g.pilots.includes(u)),
      )
    )
      return true;
    return (
      targets(g, 'attack', u).length > 0 ||
      (u.kind === 'Engineer' && targets(g, 'repair', u).length > 0)
    );
  });
}
export function notify(g, message) {
  g.message = message;
  g.notice++;
}
export function effect(
  g,
  at,
  text,
  from = null,
  kind = 'damage',
  weapon = null,
  delay = 0,
) {
  if (!inSight(g, at)) return;
  g.effects.push({
    id: ++g.event,
    at,
    text,
    from: from && inSight(g, from) ? from : null,
    kind,
    weapon,
    delay,
  });
  if (g.effects.length > 45) g.effects.shift();
}
export function earn(g, key) {
  if (!g.medals.includes(key)) g.medals.push(key);
}
