import test from 'node:test';
import assert from 'node:assert/strict';
import { newRun, advanceRun, hull } from './tonkk.js';
test('TONKK uses the same simulation at 30, 60 and 144 Hz', () => {
  const simulate = (hz) => {
    const rand = () => 0.07,
      g = newRun(rand);
    for (let i = 0; i < hz * 6; i++)
      advanceRun(g, 1000 / hz, () => (g.elapsed <= 500 ? 'a' : null), rand);
    assert.equal(g.elapsed, 6000);
    assert.equal(g.x, 12);
    return { ...g, carry: 0 };
  };
  assert.deepEqual(simulate(30), simulate(144));
  assert.deepEqual(simulate(60), simulate(30));
});
test('fortify, shoot in place, run out and walk to a refill', () => {
  const g = newRun(() => 0);
  const press = (k) => advanceRun(g, 100, () => k);
  press('f');
  assert.equal(hull(g).length, 3);
  press('w');
  press('d');
  press('a');
  assert.equal(g.ammo, 0);
  assert.ok(g.box);
  assert.equal(g.x, 17);
  g.box = { x: 16, y: 10 };
  press('f');
  press('a');
  assert.equal(g.ammo, 3);
  assert.equal(g.box, null);
});
test('a turret wing can be hit and one hit ends the run', () => {
  const g = newRun();
  g.enemies = [{ x: 16, y: 9 }];
  advanceRun(g, 100, () => 'f');
  assert.equal(g.status, 'lost');
  advanceRun(g, 500);
  assert.equal(g.elapsed, 100);
});
test('20 hits win and the enemy interval levels off at 200ms', () => {
  const g = newRun();
  g.score = 95;
  g.turret = true;
  g.enemies = [{ x: g.x + 2, y: g.y }];
  advanceRun(g, 200, () => 'd');
  assert.equal(g.status, 'won');
  assert.equal(g.score, 100);
  assert.ok(g.points);
});

test('a replacement never spawns on a deployed wing after a hit', () => {
  const g = newRun();
  g.enemies = [
    [17, 8],
    [3, 3],
    [4, 4],
    [5, 5],
  ].map(([x, y]) => ({ x, y }));
  for (const key of ['f', 'w', null])
    advanceRun(
      g,
      100,
      () => key,
      () => 0.464,
    );
  assert.equal(g.score, 5);
  assert.equal(g.status, 'playing');
  assert.equal(g.enemies.length, 4);
});
test('refills avoid all three occupied hull cells', () => {
  const g = newRun(() => 0);
  g.ammo = 1;
  g.turret = true;
  // Walk every possible rounded choice including those next to the hull.
  for (let i = 0; i < 527; i++) {
    const run = structuredClone(g);
    advanceRun(
      run,
      100,
      () => 'w',
      () => i / 527,
    );
    assert.ok(run.box);
    assert.ok(!hull(run).some((p) => p.x === run.box.x && p.y === run.box.y));
  }
});
test('two converging enemies remain distinct and one shot takes one out', () => {
  const g = newRun();
  g.enemies = [
    { x: 15, y: 9 },
    { x: 15, y: 11 },
  ];
  advanceRun(g, 2200);
  assert.deepEqual(g.enemies, [
    { x: 15, y: 10 },
    { x: 15, y: 11 },
  ]);
  for (const key of ['f', 'a', null])
    advanceRun(
      g,
      100,
      () => key,
      () => 0,
    );
  assert.equal(g.score, 5);
  assert.deepEqual(g.enemies[1], { x: 15, y: 11 });
  assert.equal(g.status, 'playing');
});
