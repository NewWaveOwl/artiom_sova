import { discover, visit } from './exploration.js';
import { distance, routes, neighbors, tiles } from '../utils/hexCoordinates.js';
import {
  bases,
  production,
  blocked,
  buildStatus,
  commandUnits,
  cap,
  alliedRobots,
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
import {
  allegiance,
  heal,
  repair,
  resolveAbility,
  strike,
} from './resolveAbility.js';

const reserves = ['0,0', '0,-2'];
const distanceTo = (from, to) => distance(from.at, to.at);

export function income(g, team) {
  const gain = { alloy: production.Headquarters.amount, fuel: 0 };
  for (const site of g.sites) {
    if (site.owner !== team) continue;
    const { resource, amount } = production[site.type];
    gain[resource] += amount;
  }
  return gain;
}
function orderUnit(army, kind) {
  const { cost, time } = stats[kind];
  army.alloy -= cost;
  army.fuel -= time;
  army.queue = { kind, left: time };
}
function produce(g, team) {
  const a = g.armies[team],
    gain = income(g, team);
  a.alloy += gain.alloy;
  a.fuel += gain.fuel;
  const count = g.troops.filter((u) => u.team === team).length;
  if (count + (team === g.side ? g.pilots.length : 0) >= cap) return;
  if (a.queue && --a.queue.left <= 0) {
    const occupied = blocked(g);
    const spawn = neighbors(bases[team]).find((at) => !occupied.has(at));
    if (!spawn) {
      a.queue.left = 1;
      a.queue.blocked = true;
      return;
    }
    g.troops.push(soldier(team + '-r' + ++a.serial, a.queue.kind, team, spawn));
    if (team === g.side) discover(g, spawn);
    effect(g, spawn, 'Ready', null, 'impact');
    a.queue = null;
  }
  if (team === g.side) return;
  if (!a.queue && g.troops.filter((u) => u.team === team).length < cap) {
    const order = [
      'Rebel',
      'Breacher',
      'Sunlight',
      'Protectors',
      'Hawk',
      'Railgunner',
    ];
    // Recheck after delivery. Don't cancel a paid order or duplicate a medic.
    const staffed = g.troops.some(
      (u) => u.team === team && u.kind === 'Engineer',
    );
    const kind = !staffed
      ? 'Engineer'
      : count <= 2
        ? 'Rebel'
        : order[a.serial % order.length];
    const { cost, time } = stats[kind];
    if (a.alloy >= cost && a.fuel >= time) {
      orderUnit(a, kind);
    }
  }
}
function claimSite(g, u) {
  const mine = g.sites.find((s) => s.at === u.at);
  if (mine && u.team && mine.owner !== u.team) {
    mine.owner = u.team;
    effect(g, u.at, u.team + ' secured ' + mine.type, null, 'impact');
  }
}
function armyObstacles(g, u) {
  const occupied = blocked(g, u);
  for (const at of [...reserves, ...g.beacons]) occupied.add(at);
  return occupied;
}

function march(g, unit, route) {
  const trail = route.slice(0, stats[unit.kind].speed);
  unit.at = trail.at(-1);
  unit.trail = trail;
  claimSite(g, unit);
  return Math.min(850, 220 * trail.length);
}

// Attacks can cross impassable terrain, but movement to a firing position
// cannot. Only the static range of each weapon is cached between turns.
const fireZones = new Map();
function fireZone(at, range) {
  const key = at + ':' + range;
  if (!fireZones.has(key)) {
    const [q, h] = at.split(',').map(Number);
    const zone = [];
    for (let x = -range; x <= range; x++) {
      const reach = 2 * range - Math.abs(x);
      for (let y = -reach; y <= reach; y += 2) zone.push(q + x + ',' + (h + y));
    }
    fireZones.set(key, zone);
  }
  return fireZones.get(key);
}

function forecast(g, engineer, foes) {
  const current = new Set(),
    next = new Set();
  for (const foe of foes) {
    const { range, speed } = stats[foe.kind];
    for (const tile of fireZone(foe.at, range)) current.add(tile);
    const manual = foe.team === g.side;
    const obstacles = manual ? blocked(g, foe) : armyObstacles(g, foe);
    if (manual && !g.pilots.includes(foe)) obstacles.add('0,0');
    obstacles.delete(engineer.at);
    for (const at of routes(foe.at, obstacles, speed).keys())
      for (const tile of fireZone(at, range)) next.add(tile);
  }
  return { current, next };
}

function support(g, engineer, foes) {
  const robots = alliedRobots(g, engineer);
  if (!robots.length) return false; // The last survivors can still attack HQ.
  const speed = stats.Engineer.speed;
  const { current, next } = forecast(g, engineer, foes);
  const unsafe = (at) => current.has(at) || next.has(at);
  const blockedTiles = armyObstacles(g, engineer);
  // Block the whole firing zone so even intermediate steps stay out of range.
  for (const at of current) blockedTiles.add(at);
  const paths = routes(engineer.at, blockedTiles);
  const exposed = unsafe(engineer.at);
  if (!exposed) paths.set(engineer.at, []);

  const choices = [];
  for (const robot of robots) {
    const health = robot.hp / stats[robot.kind].hp;
    for (const at of neighbors(robot.at)) {
      const route = paths.get(at);
      if (!route) continue;
      const stop = route[speed - 1] ?? at;
      if (unsafe(stop)) continue;
      // Repair this turn, approach a patient, or escort a healthy robot.
      const priority = health === 1 ? 2 : route.length <= speed ? 0 : 1;
      choices.push({ robot, route, priority, health });
    }
  }
  const best = choices.sort(
    (a, b) =>
      a.priority - b.priority ||
      a.health - b.health ||
      a.route.length - b.route.length,
  )[0];
  if (best) {
    const delay = best.route.length ? march(g, engineer, best.route) : 0;
    if (best.priority === 0) repair(g, engineer, best.robot.id, delay);
  } else if (exposed) {
    // No safe patient. Get out of range and head back toward home.
    const home = bases[engineer.team];
    // If already surrounded by fire, allow crossing it only to escape.
    const exits = routes(engineer.at, armyObstacles(g, engineer), speed);
    const escape = [...exits.values()]
      .filter(
        (path) =>
          !current.has(path.at(-1)) &&
          (current.has(engineer.at) || !next.has(path.at(-1))),
      )
      .sort(
        (a, b) =>
          Number(next.has(a.at(-1))) - Number(next.has(b.at(-1))) ||
          distance(a.at(-1), home) - distance(b.at(-1), home),
      )[0];
    if (escape) march(g, engineer, escape);
    else {
      const adjacent = foes.find((enemy) => distanceTo(engineer, enemy) === 1);
      if (adjacent) strike(g, engineer, adjacent);
    }
  }
  return true;
}

function shieldAllies(g, unit, delay) {
  for (const ally of g.troops) {
    if (ally.team !== unit.team || distanceTo(unit, ally) !== 1) continue;
    ally.shield = true;
    if (ally.kind === 'Engineer')
      effect(g, ally.at, 'Shield', unit.at, 'heal', 'Shield', delay);
  }
}

function assist(g, unit, foes) {
  const spec = stats[unit.kind];
  const retreat = unit.hp < spec.hp * 0.3 && unit.kind !== 'Rebel';
  if (!retreat && unit.kind !== 'Protectors') return false;
  const medics = g.troops.filter((ally) => {
    if (ally.team !== unit.team || ally.kind !== 'Engineer') return false;
    if (retreat) return true;
    if (ally.shield || distanceTo(unit, ally) > spec.speed + 1) return false;
    return foes.some((foe) => {
      const { range, speed } = stats[foe.kind];
      return distanceTo(foe, ally) <= range + speed;
    });
  });
  if (!medics.length) return false;
  const paths = routes(
    unit.at,
    armyObstacles(g, unit),
    retreat ? Infinity : spec.speed,
  );
  paths.set(unit.at, []);
  const route = medics
    .flatMap((medic) => neighbors(medic.at))
    .map((at) => paths.get(at))
    .filter(Boolean)
    .sort((a, b) => a.length - b.length)[0];
  if (!route) return false;
  const delay = route.length ? march(g, unit, route) : 0;
  if (unit.kind === 'Protectors') shieldAllies(g, unit, delay);
  return true;
}

function act(g, u) {
  const enemy = rival(u.team);
  const foes = [...g.troops, ...g.pilots].filter((t) => t.team === enemy);
  if (u.kind === 'Engineer' && support(g, u, foes)) return;
  if (u.kind !== 'Engineer' && assist(g, u, foes)) return;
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

  const options = routes(u.at, armyObstacles(g, u));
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
  const delay = march(g, u, route);
  const target = inRange();
  if (target && !retreat) strike(g, u, target, delay);
  else if (u.kind === 'Protectors') shieldAllies(g, u, delay);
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
    // Manual actions remain spent even when the visitor resigns mid-turn.
    if (unit && unit.team !== g.side && !unit.moved && !unit.acted)
      act(g, unit);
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
    unit.skipped = false;
    if (!g.side || unit.team === g.side) unit.shield = false;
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
  const [robot] = g.pilots;
  Object.assign(player(next), { at: robot.at, hp: robot.hp });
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
  if (!g.path.length) claimSite(g, u);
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
    g.pilots = [soldier('Breacher', 'Breacher', null, '0,0')];
    delete g.reserve;
    notify(g, 'Breacher recovered at Landing · Neutral');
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
  if (action.type === 'build' && buildStatus(state, action.kind)) return state;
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
    // The AI's shields last through the player's response, then expire.
    for (const unit of g.troops) if (unit.team !== g.side) unit.shield = false;
    simulate(g, turnSeconds);
    if (g.dead) return g;
    if (!g.winner && g.side) heal(g, true);
    finishTurn(g);
  } else if (action.type === 'skip') {
    const unit = player(g);
    if (!g.side || unit.acted || g.path.length || action.id !== unit.id)
      return state;
    unit.acted = true;
    unit.skipped = true;
  } else if (action.type === 'build') {
    orderUnit(g.armies[g.side], action.kind);
  } else if (
    action.type === 'cancelBuild' &&
    g.side &&
    g.armies[g.side].queue
  ) {
    const army = g.armies[g.side];
    const { cost, time } = stats[army.queue.kind];
    army.alloy += cost;
    army.fuel += time;
    army.queue = null;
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
    const picked = commandUnits(g).find((u) => u.id === action.name);
    if (!picked) return state;
    g.path = [];
    g.selected = action.name;
    if (g.troops.includes(picked)) discover(g, picked.at);
  } else if (action.type === 'join') {
    allegiance(g, action.team);
  } else if (action.type === 'ability' && !g.path.length) {
    resolveAbility(g, action.mode, action.id);
  } else if (action.type === 'note') notify(g, action.message);
  return g;
}
