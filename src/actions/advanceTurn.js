import { discover, visit } from './exploration.js';
import { distance, routes, neighbors, tiles } from '../utils/hexCoordinates.js';
import {
  bases,
  blocked,
  cap,
  effect,
  notify,
  pathsFor,
  player,
  rival,
  soldier,
  startGame,
  stats,
  teams,
  turnSeconds,
} from './startGame.js';
import { allegiance, heal, resolveAbility, strike } from './resolveAbility.js';

const reserves = ['0,0', '0,-2'];
const distanceTo = (from, to) => distance(from.at, to.at);

export function income(g, team) {
  const source = g.sites.filter((s) => s.owner === team);
  return {
    alloy: source.reduce(
      (n, s) => n + { Quarry: 4, Refinery: 7, Fuel: 0 }[s.type],
      5,
    ),
    fuel: source.filter((s) => s.type === 'Fuel').length * 5,
  };
}
function produce(g, team) {
  const a = g.armies[team],
    gain = income(g, team);
  a.alloy += gain.alloy;
  a.fuel += gain.fuel;
  const count = g.troops.filter((u) => u.team === team).length;
  if (count >= cap) return;
  if (a.queue && --a.queue.left <= 0) {
    const occupied = blocked(g);
    const spawn = neighbors(bases[team]).find((at) => !occupied.has(at));
    if (!spawn) {
      a.queue.left = 1;
      return;
    }
    g.troops.push(soldier(team + '-r' + ++a.serial, a.queue.kind, team, spawn));
    effect(g, spawn, 'Ready', null, 'impact');
    a.queue = null;
  }
  if (!a.queue && g.troops.filter((u) => u.team === team).length < cap) {
    const order = [
      'Rebel',
      'Breacher',
      'Sunlight',
      'Protectors',
      'Hawk',
      'Railgunner',
    ];
    const kind = count <= 2 ? 'Rebel' : order[a.serial % order.length];
    const { cost, time } = stats[kind];
    if (a.alloy >= cost && a.fuel >= time) {
      a.alloy -= cost;
      a.fuel -= time;
      a.queue = { kind, left: time };
    }
  }
}
function act(g, u) {
  const enemy = rival(u.team);
  const foes = [...g.troops, ...g.pilots].filter((t) => t.team === enemy);
  const hq = {
    id: enemy,
    team: enemy,
    kind: 'Headquarters',
    at: bases[enemy],
    hp: g.armies[enemy].hp,
  };
  const spec = stats[u.kind];
  const inRange = () =>
    [...foes, hq]
      .filter((t) => distanceTo(u, t) <= spec.range)
      .sort((a, b) => a.hp - b.hp || distanceTo(u, a) - distanceTo(u, b))[0];
  const nearby = inRange();
  if (nearby) {
    strike(g, u, nearby);
    return;
  }

  const occupied = blocked(g, u);
  for (const at of [...reserves, ...g.beacons]) occupied.add(at);
  const options = routes(u.at, occupied);
  const home = bases[u.team];
  const threatened = foes.find((t) => distance(home, t.at) <= 3);
  const deposits = g.sites
    .filter((s) => s.owner !== u.team && options.has(s.at))
    .sort((a, b) => distanceTo(u, a) - distanceTo(u, b));
  const closest = foes.sort((a, b) => distanceTo(u, a) - distanceTo(u, b))[0];
  const retreat =
    u.hp < spec.hp / 4 && !u.retreated && distance(u.at, home) > 3;
  const scout = u.kind === 'Hawk' || u.kind === 'Rebel';
  let goal = hq.at;
  if (retreat) {
    goal = home;
    u.retreated = true;
  } else if (threatened && distance(u.at, home) < 7) goal = threatened.at;
  else if (scout && deposits.length && distanceTo(u, deposits[0]) < 10)
    goal = deposits[0].at;
  else if (closest && distanceTo(u, closest) <= 5 && distanceTo(u, hq) > 4)
    goal = closest.at;
  // Choose a reachable firing position even if the goal is occupied.
  let route = null,
    best = Infinity;
  for (const [at, path] of options) {
    const score = distance(at, goal) * 100 + path.length;
    if (score < best) {
      route = path;
      best = score;
    }
  }
  if (!route) return;
  const stride = Math.min(route.length, spec.speed);
  const from = u.at;
  u.at = route[stride - 1];
  const mine = g.sites.find((s) => s.at === u.at);
  if (mine && mine.owner !== u.team) {
    mine.owner = u.team;
    effect(g, u.at, u.team + ' secured ' + mine.type, null, 'impact');
  }
  const target = inRange();
  if (target && !retreat) strike(g, u, target, Math.min(850, 220 * stride));
  else if (u.kind === 'Protectors') {
    for (const ally of [...g.troops, ...g.pilots])
      if (ally.team === u.team && distanceTo(u, ally) === 1) ally.shield = true;
  }
  if (from !== u.at) u.trail = route.slice(0, stride);
}
// A roster is fixed at the start of the turn. Losses cannot cause a second
// activation, and newly manufactured units join the following turn.
function initiative(g) {
  const sides = (g.round + g.turn) % 2 ? teams : [...teams].reverse();
  const lines = sides.map((team) => g.troops.filter((t) => t.team === team));
  const ids = [];
  for (let i = 0; i < cap; i++)
    for (const line of lines) if (line[i]) ids.push(line[i].id);
  return ids;
}
function simulate(g, until) {
  g.order ??= initiative(g);
  const due = Math.ceil((until * g.order.length) / turnSeconds);
  while (!g.winner && !g.dead && g.cursor < due) {
    const id = g.order[g.cursor++];
    const unit = g.troops.find((t) => t.id === id);
    if (unit) act(g, unit);
  }
  // An interrupted End turn already spent part of the free-running clock.
  // Leave the final tick for production if the last unit dealt the fatal hit.
  g.second = g.dead
    ? Math.min(
        turnSeconds - 1,
        Math.floor((g.cursor * turnSeconds) / g.order.length),
      )
    : until;
}
function finishTurn(g) {
  if (g.winner) return;
  for (const team of teams) produce(g, team);
  for (const unit of [...g.troops, ...g.pilots]) {
    unit.moved = false;
    unit.acted = false;
    unit.shield = false;
  }
  g.turn++;
  g.second = 0;
  g.cursor = 0;
  g.order = null;
}
function reset(g) {
  const next = startGame(
    g.beacons.map((id) => ({ id })),
    g.round + 1,
  );
  // Only the original winning squad remains. Restore fallen founders and
  // redeploy at the front, with the rival force spawning on the other flank.
  next.troops = next.troops.map((u) => {
    const survivor = g.troops.find(
      (t) => t.founder && t.id === u.id && t.team === g.winner,
    );
    return survivor ? { ...survivor, ...u, retreated: false, trail: [] } : u;
  });
  next.explored = g.explored;
  next.visited = g.visited;
  next.medals = g.medals;
  next.event = g.event;
  next.notice = g.notice;
  next.selected = g.selected;
  next.pilots = g.pilots.map((u) => ({
    ...u,
    team: null,
    acted: false,
    moved: false,
    shield: false,
  }));
  const taken = new Set(next.pilots.map((u) => u.at));
  for (const t of next.troops) {
    if (taken.has(t.at)) {
      const avoid = blocked(next, t);
      t.at = tiles
        .filter(
          (at) =>
            !avoid.has(at) &&
            !next.beacons.includes(at) &&
            !reserves.includes(at),
        )
        .sort((a, b) => distance(a, t.at) - distance(b, t.at))[0];
    }
    taken.add(t.at);
  }
  notify(next, rival(g.winner) + ' reinforcements arrived · New battle');
  return next;
}
function step(g) {
  const u = player(g);
  if (!g.path.length) return;
  if (blocked(g, u).has(g.path[0])) {
    g.path = [];
    notify(g, 'Route blocked · Choose a new path.');
    return;
  }
  u.at = g.path.shift();
  discover(g, u.at);
  if (g.side) u.moved = true;
}
export function advanceTurn(state, action) {
  if (state.dead) {
    // Leave initiative at the fatal hit. Remaining units resume on the free clock.
    if (action.type !== 'respawn') return state;
    const g = structuredClone(state);
    g.dead = false;
    g.side = null;
    g.path = [];
    g.effects = [];
    g.selected = 'Breacher';
    g.pilots = g.pilots.map((u) =>
      soldier(u.id, u.kind, null, u.kind === 'Breacher' ? '0,0' : '0,-2'),
    );
    notify(g, 'Squad recovered at Landing · Neutral');
    return g;
  }
  if (action.type === 'respawn') return state;
  if (action.type === 'dismissNotice')
    return action.id === state.notice ? { ...state, message: '' } : state;
  if (action.type === 'clearEffects')
    return {
      ...state,
      effects: state.effects.filter((e) => e.id > action.last),
    };
  const g = structuredClone(state);
  if (action.type === 'resign' && g.side && !g.winner) {
    allegiance(g, null);
    return g;
  }
  if (g.winner) {
    if (action.type === 'tick' && --g.remaining === 0) return reset(g);
    return g;
  }
  if (action.type === 'tick') {
    if (g.side) return state;
    simulate(g, g.second + 1);
    if (g.dead) return g;
    if (!g.winner && g.second % 2 === 0) heal(g, false);
    if (g.second === turnSeconds) finishTurn(g);
  } else if (action.type === 'end' && g.side && !g.path.length) {
    simulate(g, turnSeconds);
    if (g.dead) return g;
    if (!g.winner && g.side) heal(g, true);
    finishTurn(g);
  } else if (action.type === 'step') step(g);
  else if (action.type === 'cancel') g.path = [];
  else if (action.type === 'move') {
    const path = pathsFor(g).get(action.at);
    if (!path) notify(g, 'No open path to that hex.');
    else {
      g.path = path;
      step(g);
    }
  } else if (action.type === 'visit') {
    visit(g, action.id);
  } else if (action.type === 'select') {
    g.path = [];
    g.selected = action.name;
  } else if (action.type === 'join') {
    allegiance(g, action.team);
  } else if (action.type === 'ability' && !g.path.length) {
    resolveAbility(g, action.mode, action.id);
  } else if (action.type === 'note') notify(g, action.message);
  return g;
}
