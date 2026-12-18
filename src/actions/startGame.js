import { discover, sightRange } from './exploration.js';
import { distance, routes } from '../utils/hexCoordinates.js';

export const teams = ['Blue', 'Red'];
export const rival = (side) => (side === 'Blue' ? 'Red' : 'Blue');
export const towers = ['-8,0', '-4,-4', '-2,2', '2,0', '5,3', '9,-1'];
export const bases = { Blue: '-10,0', Red: '10,0' };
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
      ? ['-1,-1', '-3,1', '-6,2', '-9,-3']
      : ['1,1', '3,-1', '6,0', '9,3'];
    const roster = ['Breacher', 'Sunlight', 'Protectors', 'Hawk'];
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
    pilots: [
      soldier('Breacher', 'Breacher', null, '0,0'),
      soldier('Protectors', 'Protectors', null, '0,-2'),
    ],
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
export const player = (g) => g.pilots.find((u) => u.id === g.selected);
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
  return routes(u.at, blocked(g, u), limit);
}
export function targets(g, mode) {
  const p = player(g);
  if (g.dead || g.winner || p.acted) return [];
  const pool = g.troops.filter((t) => t.team !== g.side);
  if (mode === 'attack')
    for (const team of teams)
      if (team !== g.side)
        pool.push({ id: team, team, at: bases[team], kind: 'Headquarters' });
  return pool.filter(
    (t) =>
      distance(t.at, p.at) <= (mode === 'displace' ? 1 : stats[p.kind].range),
  );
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
