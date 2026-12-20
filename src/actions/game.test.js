import {
  restore,
  saveExploration,
  resetProgress,
  wakeKey,
  medalKey,
  visit,
} from './exploration.js';
import { constrain, contactFrame, gestureView } from '../utils/cameraBounds.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import {
  hex,
  neighbors,
  point,
  tileAt,
  placement,
  terrain,
  tiles,
  routes,
  distance,
} from '../utils/hexCoordinates.js';
import {
  startGame,
  closestVault,
  vaultAtPlayer,
  inSight,
  visibleProduction,
  effect,
  soldier,
  player,
  stats,
  pathsFor,
  targets,
  towers,
  cap,
  teams,
  blocked,
  bases,
} from './startGame.js';
import { advanceTurn, income } from './advanceTurn.js';
import { heal, strike } from './resolveAbility.js';

const records = new URL('../data/projects/', import.meta.url);
const vaults = await Promise.all(
  readdirSync(records)
    .filter((name) => name.endsWith('.js'))
    .map(async (name) => (await import(new URL(name, records))).default),
);
const game = startGame(vaults);

test('all six steps line up with the flat-top map at every column parity', () => {
  const dx = hex.width * 0.75 * terrain.scale;
  const dy = hex.height * terrain.scale;
  for (const id of ['0,0', '-1,1', '-7,3', '-6,4', '-5,7', '-3,7']) {
    const start = point(id);
    const adjacent = neighbors(id);
    assert.ok(adjacent.length);
    for (const next of adjacent) {
      const end = point(next);
      const x = Math.abs(end.left - start.left);
      const y = Math.abs(end.top - start.top);
      assert.ok(x === 0 ? y === dy : Math.abs(x - dx) < 1e-6 && y === dy / 2);
      assert.ok(neighbors(next).includes(id));
    }
  }
});

const next = (g, type, data = {}) => advanceTurn(g, { type, ...data });
function advance(g, n) {
  while (n-- > 0) g = next(g, 'tick');
  return g;
}
test('all ten vaults have walking routes at entry and terrain is connected', () => {
  assert.equal(new Set(tiles).size, tiles.length);
  assert.equal(routes('0,0').size, tiles.length - 1);
  const paths = pathsFor(game);
  assert.equal(game.beacons.length, 10);
  for (const at of game.beacons) {
    const route = paths.get(at);
    assert.ok(route?.length, at);
    let g = next(game, 'move', { at });
    while (g.path.length) g = next(g, 'step');
    assert.equal(player(g).at, at);
    assert.equal(g.turn, 1);
  }
  for (const at of [...Object.values(bases), ...towers])
    assert.ok(!paths.has(at));
});
test('turns run every 30 seconds, both armies act and income is additive', () => {
  const g = advance(game, 29);
  assert.equal(g.turn, 1);
  assert.notDeepEqual(g.troops, game.troops);
  assert.equal(next(g, 'tick').turn, 2);
  assert.deepEqual(income(game, 'Blue'), { alloy: 9, fuel: 5 });
  const mine = g.sites.find((s) => s.type === 'Refinery');
  mine.owner = null;
  const base = income(g, 'Blue').alloy;
  mine.owner = 'Blue';
  assert.equal(income(g, 'Blue').alloy, base + 7);
  assert.ok(advance(game, 60).troops.some((t) => !t.founder));
});
test('attack joins the opposing team, pauses real time and prohibits friendly fire', () => {
  let g = advance(game, 3);
  const target = targets(g, 'attack').find((t) => t.team === 'Red');
  assert.ok(target);
  g = next(g, 'ability', { mode: 'attack', id: target.id });
  assert.equal(g.side, 'Blue');
  assert.ok(player(g).acted);
  assert.equal(pathsFor(g).size, 0);
  assert.deepEqual(advance(g, 90), g);
  g = next(g, 'select', { name: 'Protectors' });
  assert.ok(targets(g, 'attack').every((t) => t.team === 'Red'));
  g = next(g, 'end');
  assert.equal(g.turn, 2);
  assert.equal(g.second, 0);
  assert.equal(g.pilots[0].acted, false);
  g = next(g, 'resign');
  assert.equal(g.side, null);
  assert.ok(g.pilots.every((p) => p.team === null));
  assert.equal(next(g, 'tick').second, 1);
});
test('resigning restores free walking without granting a second attack', () => {
  const target = targets(game, 'attack')[0];
  const joined = next(game, 'ability', { mode: 'attack', id: target.id });
  const neutral = next(joined, 'resign');
  assert.ok(pathsFor(neutral).size > 10);
  const rejoined = next(neutral, 'join', { team: joined.side });
  assert.equal(targets(rejoined, 'attack').length, 0);
  assert.equal(player(next(rejoined, 'end')).acted, false);
});
test('both armies can produce a fifteenth unit and stop there', () => {
  let g = structuredClone(game);
  for (const team of teams) {
    const spaces = tiles.filter(
      (at) =>
        !blocked(g).has(at) &&
        !g.beacons.includes(at) &&
        teams.every((side) => distance(at, bases[side]) > 1),
    );
    const count = g.troops.filter((u) => u.team === team).length;
    for (let i = count; i < cap - 1; i++)
      g.troops.push(soldier(team + i, 'Rebel', team, spaces.pop()));
    g.armies[team].queue = { kind: 'Rebel', left: 1 };
  }
  for (let i = 0; i < 2; i++) {
    g = next({ ...g, order: [], second: 29 }, 'tick');
    for (const team of teams) {
      assert.equal(g.troops.filter((t) => t.team === team).length, 15);
      assert.equal(g.armies[team].queue, null);
    }
  }
});
test('combat movement has a single allowance and resignation cancels an active route', () => {
  let g = next(game, 'join', { team: 'Red' });
  const routes = pathsFor(g);
  assert.ok(
    [...routes.values()].every((path) => path.length <= stats.Breacher.speed),
  );
  g = next(g, 'move', { at: [...routes.keys()].at(-1) });
  assert.equal(pathsFor(g).size, 0);
  assert.ok(g.path.length);
  assert.equal(next(g, 'resign').path.length, 0);
});
test('Displace uses a legal unoccupied hex and Shield protects an adjacent ally', () => {
  const target = targets(game, 'displace')[0];
  let g = next(game, 'ability', { mode: 'displace', id: target.id });
  const dest = g.troops.find((t) => t.id === target.id).at;
  assert.equal(distance(dest, target.at), 1);
  assert.ok(!blocked(game).has(dest) && !game.beacons.includes(dest));
  g = next(g, 'select', { name: 'Protectors' });
  g = next(g, 'ability', { mode: 'shield' });
  const ally = g.pilots[0];
  assert.ok(ally.shield);
  strike(g, { kind: 'Rebel', at: dest }, ally);
  assert.equal(ally.hp, stats.Breacher.hp - 12);
  assert.ok(next(g, 'end').pilots.every((u) => !u.shield));
});
test('only visitor units adjacent to a tower heal, with no stacking or overheal', () => {
  const g = next(game, 'join', { team: 'Blue' });
  const p = player(g);
  p.at = neighbors(towers[0])[0];
  p.hp = 50;
  g.troops[0].at = neighbors(towers[0])[1];
  g.troops[0].hp = 30;
  g.pilots[1].hp = 20;
  heal(g, false);
  assert.equal(p.hp, 66);
  heal(g, true);
  assert.equal(p.hp, 106);
  assert.equal(g.troops[0].hp, 30);
  assert.equal(g.pilots[1].hp, 20);
  heal(g, true);
  heal(g, true);
  assert.equal(p.hp, 160);
  assert.deepEqual(g.medals, ['rescue']);
});
test('the visitor respawns safely as Breacher alone', () => {
  let g = next(game, 'join', { team: 'Blue' });
  player(g).hp = 1;
  strike(
    g,
    g.troops.find((t) => t.team === 'Red'),
    player(g),
  );
  assert.ok(g.dead);
  assert.equal(player(g).hp, 0);
  for (const type of [
    'end',
    'tick',
    'resign',
    'move',
    'select',
    'ability',
    'step',
  ])
    assert.equal(next(g, type), g);
  g = next(g, 'respawn');
  assert.equal(g.dead, false);
  assert.equal(g.side, null);
  assert.deepEqual(g.pilots, game.pilots);
  assert.equal(next(g, 'respawn'), g);
});
test('winning side takes all sites, then both original squads restart after six seconds', () => {
  const g = next(game, 'join', { team: 'Blue' });
  g.armies.Red.hp = 1;
  strike(g, player(g), { kind: 'Headquarters', team: 'Red', at: bases.Red });
  assert.equal(g.winner, 'Blue');
  assert.deepEqual(g.victoryAwards, ['Blue', 'ally']);
  assert.ok(g.troops.every((t) => t.team === 'Blue'));
  assert.ok(g.sites.every((s) => s.owner === 'Blue'));
  assert.equal(advance(g, 5).winner, 'Blue');
  const fresh = advance(g, 6);
  assert.equal(fresh.winner, null);
  assert.equal(fresh.round, 2);
  assert.equal(fresh.troops.length, 10);
  for (const team of teams)
    assert.ok(
      fresh.troops.some((t) => t.team === team && t.kind === 'Engineer'),
    );
  assert.equal(fresh.side, null);
  assert.equal(fresh.selected, 'Breacher');
  assert.deepEqual(fresh.pilots, game.pilots);
  assert.ok(fresh.troops.every((t) => t.founder));
  assert.deepEqual(fresh.medals, ['Blue', 'ally']);
  fresh.armies.Red.hp = 1;
  strike(fresh, fresh.troops[0], {
    kind: 'Headquarters',
    team: 'Red',
    at: bases.Red,
  });
  assert.deepEqual(fresh.victoryAwards, ['observer']);
  assert.equal(fresh.medals.filter((m) => m === 'Blue').length, 1);
});
test('autonomous battles end without targeting neutral visitors or occupying vaults', () => {
  let g = game;
  for (let i = 0; i < 1800 && g.round < 3; i++) {
    g = next(g, 'tick');
    assert.deepEqual(g.pilots, game.pilots);
    assert.equal(new Set(g.troops.map((t) => t.at)).size, g.troops.length);
    assert.ok(
      g.troops.every((t) => !g.beacons.includes(t.at) && tiles.includes(t.at)),
    );
    for (const team of teams)
      assert.ok(g.troops.filter((t) => t.team === team).length <= cap);
  }
  assert.equal(g.round, 3);
  assert.ok(g.medals.includes('observer'));
});
test('fog follows only the deployed robots and conceals distant positions until victory', () => {
  assert.ok(!inSight(game, '-2,-6'));
  const g = next(game, 'join', { team: 'Red' });
  assert.ok(inSight(g, '0,0'));
  assert.ok(inSight(g, '-2,-6'));
  assert.ok(!inSight(g, bases.Red));
  effect(g, bases.Red, 'hidden', '0,0', 'damage', 'Hawk');
  assert.equal(g.effects.length, 0);
  effect(g, '0,0', 'hit', bases.Red, 'damage', 'Sunlight');
  assert.equal(g.effects[0].from, null);
  g.pilots[0].at = '9,1';
  assert.ok(inSight(g, bases.Red));
  g.winner = 'Blue';
  assert.ok(inSight(g, bases.Blue));
});
test('each deployed unit supplies its attack type and movement delay to the renderer', () => {
  for (const kind of Object.keys(stats)) {
    const g = structuredClone(game);
    const attacker = soldier('actor', kind, 'Blue', '0,0');
    const foe = soldier('foe', 'Hawk', 'Red', '1,1');
    strike(g, attacker, foe, 220);
    const e = g.effects[0];
    assert.equal(e.weapon, kind);
    assert.equal(e.delay, 220);
    assert.equal(e.from, attacker.at);
    assert.equal(next(g, 'clearEffects', { last: e.id }).effects.length, 0);
  }
});
test('walking records visible terrain and visited vaults, independently of the six-second win reveal', () => {
  const flag = vaults.find((v) => !game.explored.has(v.id));
  assert.ok(flag);
  const initial = game.explored.size;
  let g = next(game, 'move', { at: flag.id });
  while (g.path.length) g = next(g, 'step');
  assert.ok(g.visited.has(flag.id));
  assert.ok(g.explored.size > initial);
  const known = new Set(g.explored);
  g = next(g, 'move', { at: '0,0' });
  while (g.path.length) g = next(g, 'step');
  assert.ok([...known].every((id) => g.explored.has(id)));
  assert.equal(inSight(g, flag.id), true);
  assert.equal(game.explored.size, initial);
  const before = new Set(g.explored);
  g.armies.Red.hp = 1;
  strike(g, player(g), { kind: 'Headquarters', at: bases.Red, team: 'Red' });
  g = advance(g, 6);
  assert.deepEqual(g.explored, before);
  assert.ok(g.visited.has(flag.id));
});
test('a direct vault visit reveals just its location, survives reload and ignores unknown IDs', () => {
  const flag = vaults.find((v) => !game.explored.has(v.id));
  let g = next(game, 'visit', { id: flag.id });
  g = next(g, 'visit', { id: '0,0' });
  assert.equal(g.explored.size, game.explored.size + 1);
  assert.deepEqual([...g.visited], [flag.id]);
  let saved;
  const storage = {
    getItem: () => saved,
    setItem: (_, value) => (saved = value),
  };
  saveExploration(g, storage);
  const restored = restore(startGame(vaults), storage);
  assert.deepEqual(restored.explored, g.explored);
  assert.deepEqual(restored.visited, g.visited);
  saved = '{"visited":["no-vault"],"explored":["bad"]}';
  assert.deepEqual(restore(startGame(vaults), storage).explored, game.explored);
});
test('extreme zoom and pan stay on the map in portrait, landscape and ultrawide viewports', () => {
  for (const [w, h] of [
    [320, 700],
    [850, 390],
    [1280, 720],
    [1920, 1080],
    [3440, 1440],
    [3840, 2160],
  ]) {
    for (const scale of [0.001, 0.87, 9])
      for (const sign of [-1, 1]) {
        const view = constrain(
          { left: sign * 1e4, top: -sign * 1e4, scale },
          w,
          h,
        );
        assert.ok(Math.abs(view.left) + w / 2 / view.scale <= 1330.001);
        assert.ok(Math.abs(view.top) + h / 2 / view.scale <= 850.001);
        for (const id of tiles) {
          const pt = point(id),
            centered = constrain({ ...pt, scale }, w, h);
          assert.ok(Math.abs(pt.left - centered.left) * centered.scale < w / 2);
          assert.ok(Math.abs(pt.top - centered.top) * centered.scale < h / 2);
        }
      }
  }
});
test('a lethal hit interrupts the army turn and respawn preserves exploration and the battlefield', () => {
  let g = next(game, 'join', { team: 'Blue' });
  const enemy = g.troops.find((t) => t.team === 'Red' && t.kind === 'Breacher');
  g.order = [enemy.id, ...g.troops.filter((t) => t !== enemy).map((t) => t.id)];
  player(g).hp = 1;
  g.visited.add(vaults[0].id);
  g.medals.push('rescue');
  const dead = next(g, 'end');
  assert.ok(dead.dead);
  assert.equal(dead.cursor, 1);
  assert.equal(dead.turn, g.turn);
  assert.equal(dead.winner, null);
  assert.equal(advance(dead, 60), dead);
  const alive = next(dead, 'respawn');
  for (const field of [
    'visited',
    'explored',
    'medals',
    'troops',
    'armies',
    'sites',
  ])
    assert.deepEqual(alive[field], dead[field]);
  assert.deepEqual(alive.pilots, game.pilots);
  assert.equal(alive.effects.length, 0);
  assert.equal(advance(alive, 30).turn, g.turn + 1);
});

test('Shield requires a side, costs one action and halves the next strike', () => {
  assert.deepEqual(next(game, 'ability', { mode: 'shield' }), game);
  let g = next(game, 'join', { team: 'Blue' });
  g = next(g, 'select', { name: 'Protectors' });
  g = next(g, 'ability', { mode: 'shield' });
  assert.ok(player(g).acted);
  assert.deepEqual(next(g, 'ability', { mode: 'shield' }), g);
  const ally = g.pilots[0],
    before = ally.hp;
  strike(g, { kind: 'Rebel', at: '-1,1' }, ally);
  assert.equal(before - ally.hp, stats.Rebel.power / 2);
});
test('respawn resumes the interrupted roster without replaying spent activations', () => {
  let g = next(game, 'join', { team: 'Blue' });
  for (let i = 0; i < 3; i++) g = next(g, 'end');
  assert.ok(g.dead && g.cursor > 1);
  const order = g.order.slice(),
    start = g.cursor;
  g = next(g, 'respawn');
  assert.equal(g.second, Math.floor((30 * start) / order.length));
  const remaining = [];
  const turn = g.turn;
  while (g.turn === turn && !g.winner) {
    const before = g.cursor;
    g = next(g, 'tick');
    const after = g.turn === turn ? g.cursor : order.length;
    assert.ok(after - before <= 1);
    if (after > before) remaining.push(order[before]);
  }
  assert.deepEqual(remaining, order.slice(start));
});

test('a stale notice timer cannot clear newer feedback', () => {
  const a = next(game, 'note', { message: 'First' });
  const b = next(a, 'note', { message: 'Second' });
  assert.equal(next(b, 'dismissNotice', { id: a.notice }), b);
  assert.equal(next(b, 'dismissNotice', { id: b.notice }).message, '');
});

test('a fatal last activation still finishes production on the next free tick', () => {
  const g = next(game, 'join', { team: 'Blue' });
  const enemy = g.troops.find((t) => t.team === 'Red' && t.kind === 'Breacher');
  g.order = [...g.troops.filter((t) => t !== enemy).map((t) => t.id), enemy.id];
  g.cursor = g.order.length - 1;
  player(g).hp = 1;
  const dead = next(g, 'end');
  assert.ok(dead.dead);
  assert.equal(dead.cursor, g.order.length);
  const after = next(next(dead, 'respawn'), 'tick');
  assert.equal(after.turn, g.turn + 1);
  assert.equal(after.cursor, 0);
  assert.equal(after.second, 0);
});

test('reset clears discoveries, vault history, achievements and activation only', () => {
  const data = new Map([
    [wakeKey, '1'],
    [medalKey, '["Blue"]'],
    ['other', 'untouched'],
  ]);
  const storage = {
    getItem: (key) => data.get(key),
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
  const run = startGame(vaults);
  const far = vaults.find((v) => !run.explored.has(v.id));
  visit(run, far.id);
  saveExploration(run, storage);
  assert.ok(restore(startGame(vaults), storage).visited.has(far.id));
  resetProgress(storage);
  assert.deepEqual([...data], [['other', 'untouched']]);
  const fresh = restore(startGame(vaults), storage);
  assert.equal(fresh.visited.size, 0);
  assert.deepEqual(fresh.explored, game.explored);
  assert.doesNotThrow(() =>
    resetProgress({
      removeItem() {
        throw Error('Storage blocked');
      },
    }),
  );
});

test('only combatants see per-turn output on discovered buildings', () => {
  const run = startGame(vaults);
  const hq = { at: bases.Blue, type: 'Headquarters' };
  const [quarry, fuel, refinery] = run.sites;
  for (const s of [hq, quarry, fuel, refinery]) run.explored.add(s.at);
  assert.equal(visibleProduction(run, quarry), null);
  for (const team of teams) {
    const joined = advanceTurn(run, { type: 'join', team });
    assert.equal(visibleProduction(joined, joined.sites[3]), null);
    assert.deepEqual(visibleProduction(joined, hq), {
      resource: 'alloy',
      amount: 5,
    });
    assert.deepEqual(visibleProduction(joined, quarry), {
      resource: 'alloy',
      amount: 4,
    });
    assert.deepEqual(visibleProduction(joined, refinery), {
      resource: 'alloy',
      amount: 7,
    });
    assert.deepEqual(visibleProduction(joined, fuel), {
      resource: 'fuel',
      amount: 5,
    });
    assert.equal(
      visibleProduction(advanceTurn(joined, { type: 'resign' }), hq),
      null,
    );
    assert.equal(visibleProduction({ ...joined, winner: team }, quarry), null);
  }
});

test('neutral play has just Breacher and joining or resigning changes the roster safely', () => {
  assert.deepEqual(
    game.pilots.map((p) => p.kind),
    ['Breacher'],
  );
  assert.equal(next(game, 'select', { name: 'Protectors' }), game);
  assert.ok(pathsFor(game).has('0,-2'));
  for (const team of teams) {
    const exploring = next(game, 'move', { at: '0,-2' });
    const joined = next(exploring, 'join', { team });
    assert.equal(joined.pilots.length, 2);
    const support = joined.pilots[1];
    assert.equal(support.team, team);
    assert.equal(distance(support.at, player(joined).at), 1);
    assert.ok(!blocked(exploring).has(support.at));
    assert.ok(!joined.beacons.includes(support.at));
    support.hp = 42;
    support.acted = true;
    const selected = next(joined, 'select', { name: 'Protectors' });
    const neutral = next(selected, 'resign');
    assert.equal(neutral.selected, 'Breacher');
    assert.deepEqual(neutral.pilots, exploring.pilots);
    assert.ok(!blocked(neutral).has(support.at));
    const rejoined = next(neutral, 'join', { team });
    assert.equal(rejoined.pilots[1].hp, 42);
    assert.ok(rejoined.pilots[1].acted);
  }
});

test('the first walkthrough points at the nearest accessible vault', () => {
  const g = startGame(vaults);
  const goal = closestVault(g, vaults);
  assert.equal(goal.name, 'New Dawn');
  assert.deepEqual(pathsFor(g).get(goal.id), ['1,-1', '2,-2']);
  let moving = next(g, 'move', { at: goal.id });
  while (moving.path.length) moving = next(moving, 'step');
  assert.equal(player(moving).at, goal.id);
  assert.ok(next(moving, 'visit', { id: goal.id }).visited.has(goal.id));
  g.troops[0].at = goal.id;
  assert.notEqual(closestVault(g, vaults)?.id, goal.id);
  assert.equal(closestVault(g, [goal]), null);
});
test('pinching keeps the map point under the fingers and lifting one resumes panning', () => {
  const size = [390, 844];
  const view = constrain({ left: 10, top: 20, scale: 1 }, ...size);
  const from = contactFrame([
    { x: -40, y: 20 },
    { x: 60, y: 20 },
  ]);
  const to = contactFrame([
    { x: 20, y: -45 },
    { x: 20, y: 105 },
  ]);
  const zoomed = gestureView(view, from, to, ...size);
  assert.equal(zoomed.scale, 1.5);
  assert.equal(zoomed.left + to.x / zoomed.scale, 20);
  assert.equal(zoomed.top + to.y / zoomed.scale, 40);
  const finger = contactFrame([{ x: 20, y: 105 }]);
  assert.deepEqual(gestureView(zoomed, finger, finger, ...size), zoomed);
  const moved = gestureView(
    zoomed,
    finger,
    contactFrame([{ x: 50, y: 60 }]),
    ...size,
  );
  assert.equal(moved.scale, zoomed.scale);
  assert.ok(Math.abs(moved.left - zoomed.left + 20) < 1e-6);
  assert.equal(moved.top, zoomed.top + 30);
  assert.equal(
    gestureView(view, from, { ...to, span: 600 }, ...size).scale,
    view.maxScale,
  );
  assert.equal(
    gestureView(view, from, { ...to, span: 2 }, ...size).scale,
    view.minScale,
  );
});

test('mobile taps resolve to the drawn tile across both column offsets', () => {
  for (const id of tiles) {
    const { left, top } = point(id);
    assert.equal(tileAt(left, top), id);
    assert.deepEqual(placement(id), {
      transform: 'translate(' + left + 'px,' + top + 'px)',
    });
    for (const next of neighbors(id)) {
      const b = point(next);
      const along = (f) =>
        tileAt(left + (b.left - left) * f, top + (b.top - top) * f);
      assert.equal(along(0.49), id);
      assert.equal(along(0.51), next);
    }
  }
  assert.equal(tileAt(-2000, 1400), undefined);
});

test('the vault action follows every step, including consecutive vaults mid-route', () => {
  let g = next(startGame(vaults), 'move', { at: '-4,-6' });
  while (g.path.length > 1) g = next(g, 'step');
  assert.equal(player(g).at, '-3,-5');
  assert.equal(g.path.length, 1);
  assert.equal(vaultAtPlayer(g, vaults).name, 'Interface design');
  const opened = next(g, 'visit', { id: vaultAtPlayer(g, vaults).id });
  assert.ok(opened.visited.has('-3,-5'));
  assert.deepEqual(opened.path, g.path);
  assert.equal(
    vaultAtPlayer(next(g, 'cancel'), vaults).name,
    'Interface design',
  );
  const arrival = next(opened, 'step');
  assert.equal(vaultAtPlayer(arrival, vaults).name, 'Campus Events');
  assert.equal(vaultAtPlayer({ ...arrival, dead: true }, vaults), undefined);
  assert.equal(
    vaultAtPlayer({ ...arrival, winner: 'Blue' }, vaults),
    undefined,
  );
  const back = next(arrival, 'move', { at: '-3,-5' });
  assert.equal(vaultAtPlayer(back, vaults).name, 'Interface design');
  assert.equal(
    vaultAtPlayer(next(back, 'move', { at: '-2,-4' }), vaults),
    undefined,
  );
});
