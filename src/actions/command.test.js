import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceTurn } from './advanceTurn.js';
import { strike } from './resolveAbility.js';
import {
  bases,
  blocked,
  buildStatus,
  cap,
  commandUnits,
  pathsFor,
  pendingOrders,
  player,
  rival,
  soldier,
  startGame,
  stats,
  teams,
} from './startGame.js';
import { neighbors, tiles } from '../utils/hexCoordinates.js';

const join = (team = 'Blue') =>
  advanceTurn(startGame([]), { type: 'join', team });
const select = (g, name) => advanceTurn(g, { type: 'select', name });
const build = (g, kind) => advanceTurn(g, { type: 'build', kind });
const peacefulTurn = (g) => advanceTurn({ ...g, order: [] }, { type: 'end' });

test('skipping the final unit waits for input and leaves the order and opponent untouched', () => {
  let g = build(join(), 'Rebel');
  const before = g.troops.filter((u) => u.team === 'Red');
  for (let left = 7; left > 0; left--) {
    const pending = pendingOrders(g);
    assert.equal(pending.length, left);
    g = select(g, pending[0].id);
    g = advanceTurn(g, { type: 'skip', id: g.selected });
    assert.equal(player(g).skipped, true);
    assert.equal(pathsFor(g).size, 0);
  }
  assert.equal(pendingOrders(g).length, 0);
  for (let n = 0; n < 60; n++) g = advanceTurn(g, { type: 'tick' });
  assert.equal(g.turn, 1);
  assert.equal(g.armies.Blue.queue.left, 1);
  assert.deepEqual(
    g.troops.filter((u) => u.team === 'Red'),
    before,
  );
  g = peacefulTurn(g);
  assert.equal(g.turn, 2);
  assert.equal(g.armies.Blue.queue, null);
  assert.equal(pendingOrders(g).length, 8);
  assert.ok(commandUnits(g).every((u) => !u.skipped));
});

test('the last move with no attack available leaves the turn open', () => {
  let g = select(join(), 'Blue3');
  for (const u of commandUnits(g)) u.acted = u.id !== g.selected;
  const at = neighbors(player(g).at).find((id) => pathsFor(g).has(id));
  g = advanceTurn(g, { type: 'move', at });
  assert.equal(player(g).moved, true);
  assert.equal(pendingOrders(g).length, 0);
  assert.equal(g.turn, 1);
});

test('a moved unit is reviewed if a target is in range and the last attack does not end the turn', () => {
  let g = select(join(), 'Blue0');
  for (const u of commandUnits(g)) u.acted = u.id !== g.selected;
  player(g).moved = true;
  const enemy = g.troops.find((u) => u.team === 'Red');
  enemy.at = neighbors(player(g).at).find((at) => !blocked(g).has(at));
  assert.deepEqual(
    pendingOrders(g).map((u) => u.id),
    ['Blue0'],
  );
  g = advanceTurn(g, { type: 'ability', mode: 'attack', id: enemy.id });
  assert.equal(player(g).acted, true);
  assert.equal(pendingOrders(g).length, 0);
  assert.equal(g.turn, 1);
});

test('skip does not carry over to a different unit and cannot be reset by rejoining', () => {
  const neutral = startGame([]);
  assert.deepEqual(pendingOrders(neutral), []);
  assert.equal(
    advanceTurn(neutral, { type: 'skip', id: neutral.selected }),
    neutral,
  );
  let g = select(join(), 'Protectors');
  assert.equal(advanceTurn(g, { type: 'skip', id: 'Blue1' }), g);
  g = advanceTurn(g, { type: 'skip', id: g.selected });
  g = advanceTurn(advanceTurn(g, { type: 'resign' }), {
    type: 'join',
    team: 'Blue',
  });
  assert.equal(g.pilots[1].skipped, true);
  assert.ok(!pendingOrders(g).includes(g.pilots[1]));
});

for (const team of teams) {
  test(
    team + ' can command every friendly unit by ID, including identical models',
    () => {
      let g = join(team);
      const units = commandUnits(g);
      assert.equal(units.length, 7);
      for (const u of units) {
        g = select(g, u.id);
        assert.equal(player(g).at, u.at);
        assert.equal(player(g).team, team);
        assert.ok(g.explored.has(u.at));
      }
      assert.equal(select(g, rival(team) + '1'), g);
      g = advanceTurn(g, { type: 'resign' });
      assert.equal(player(g).id, 'Breacher');
      assert.equal(commandUnits(g).length, 1);
      assert.equal(select(g, team + '1'), g);
    },
  );
}
test('each Breacher spends its own movement and attack', () => {
  let g = select(join(), 'Blue0');
  const at = neighbors(player(g).at).find((id) => pathsFor(g).has(id));
  g = advanceTurn(g, { type: 'move', at });
  assert.equal(pathsFor(g).size, 0);
  const enemy = g.troops.find((u) => u.team === 'Red');
  enemy.at = neighbors(at).find((id) => !blocked(g).has(id));
  const attack = { type: 'ability', mode: 'attack', id: enemy.id };
  g = advanceTurn(g, attack);
  assert.ok(player(g).acted);
  const after = g.troops.find((u) => u.id === enemy.id).hp;
  assert.equal(after, enemy.hp - stats.Breacher.power);
  g = select(g, 'Breacher');
  assert.ok(pathsFor(g).size);
  assert.equal(player(g).acted, false);
  g = advanceTurn(select(g, 'Blue0'), attack);
  assert.equal(g.troops.find((u) => u.id === enemy.id).hp, after);
  g = peacefulTurn(g);
  assert.equal(player(g).acted, false);
  assert.equal(player(g).moved, false);
});
test('ending a turn leaves the friendly formation under manual control', () => {
  const g = join();
  const positions = (game) => commandUnits(game).map((u) => [u.id, u.at]);
  g.order = g.troops.filter((t) => t.team === g.side).map((t) => t.id);
  const next = advanceTurn(g, { type: 'end' });
  assert.deepEqual(positions(next), positions(g));
  assert.deepEqual(
    next.troops.filter((t) => t.team === 'Red'),
    g.troops.filter((t) => t.team === 'Red'),
  );
  assert.equal(next.armies.Blue.queue, null);
  assert.ok(next.armies.Red.queue);
});
test('losing a selected army unit restores control to the visitor', () => {
  const g = select(join(), 'Blue3');
  player(g).hp = 1;
  strike(
    g,
    g.troops.find((t) => t.team === 'Red'),
    player(g),
  );
  assert.equal(g.dead, false);
  assert.equal(g.selected, 'Breacher');
  assert.equal(commandUnits(g).length, 6);
});
test('a commanded unit can capture a resource site', () => {
  const g = select(join(), 'Blue3');
  const site = g.sites.find((s) => !s.owner);
  player(g).at = neighbors(site.at).find((at) => !blocked(g).has(at));
  const next = advanceTurn(g, { type: 'move', at: site.at });
  assert.equal(next.sites.find((s) => s.at === site.at).owner, 'Blue');
});
test('all unit orders charge exactly once and deploy a selectable unit beside HQ', () => {
  for (const [kind, spec] of Object.entries(stats)) {
    let g = join('Red');
    Object.assign(g.armies.Red, { alloy: spec.cost, fuel: spec.time });
    g = build(g, kind);
    assert.equal(g.armies.Red.alloy, 0);
    assert.equal(g.armies.Red.fuel, 0);
    assert.equal(build(g, kind), g);
    for (let n = spec.time; n > 0; n--) {
      assert.equal(g.armies.Red.queue.left, n);
      g = peacefulTurn(g);
    }
    assert.equal(g.armies.Red.queue, null);
    g = select(g, 'Red-r1');
    assert.equal(player(g).kind, kind);
    assert.ok(neighbors(bases.Red).includes(player(g).at));
    assert.ok(g.explored.has(player(g).at));
  }
});
test('a prepaid order can be refunded once, even if inherited', () => {
  const g = join();
  const queued = build(g, 'Rebel');
  const rejoined = advanceTurn(advanceTurn(queued, { type: 'resign' }), {
    type: 'join',
    team: 'Blue',
  });
  const cancel = { type: 'cancelBuild' };
  const after = advanceTurn(advanceTurn(rejoined, cancel), cancel);
  assert.deepEqual(after.armies, g.armies);
});
test('HQ waits for an open hex without losing or duplicating the order', () => {
  let g = build(join(), 'Rebel');
  const around = neighbors(bases.Blue);
  around.forEach((at) =>
    g.troops.push(soldier('guard' + at, 'Rebel', 'Blue', at)),
  );
  g = peacefulTurn(g);
  assert.ok(g.armies.Blue.queue.blocked);
  g.troops = g.troops.filter((t) => t.at !== around[0]);
  g = peacefulTurn(g);
  assert.equal(g.armies.Blue.queue, null);
  assert.equal(g.armies.Blue.serial, 1);
  assert.equal(player(select(g, 'Blue-r1')).at, around[0]);
});
test('neutral, invalid, unaffordable and over-capacity orders are rejected', () => {
  const neutral = startGame([]);
  assert.equal(build(neutral, 'Rebel'), neutral);
  const g = join();
  assert.equal(build(g, 'constructor'), g);
  assert.equal(build(g, 'Hawk'), g);
  g.armies.Blue.fuel = 0;
  assert.equal(build(g, 'Rebel'), g);
  g.armies.Blue.fuel = 12;
  const free = tiles.filter((id) => !blocked(g).has(id));
  for (let i = commandUnits(g).length; i < cap; i++)
    g.troops.push(soldier('guard' + i, 'Rebel', 'Blue', free.pop()));
  assert.equal(buildStatus(g, 'Rebel'), 'Army full');
  assert.equal(build(g, 'Rebel'), g);
});
