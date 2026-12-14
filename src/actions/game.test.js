import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { neighbors } from '../utils/hexCoordinates.js';
import { startGame } from './startGame.js';
import { advanceTurn } from './advanceTurn.js';
import { resolveAbility } from './resolveAbility.js';

const records = new URL('../data/projects/', import.meta.url);
const vaults = await Promise.all(
  readdirSync(records)
    .filter((name) => name.endsWith('.js'))
    .map(async (name) => (await import(new URL(name, records))).default),
);
const game = startGame(vaults);

test('all nine beacons can be reached on foot from Landing with stationary sentries', () => {
  const seen = new Set([game.units.Breacher]);
  for (const tile of seen)
    for (const next of neighbors(tile, game.units, game.enemies))
      seen.add(next);
  assert.equal(new Set(game.beacons).size, 9);
  for (const v of vaults) assert.ok(seen.has(v.id), v.name);
});

test('a failed Displace costs no turn and a valid push leaves vaults open', () => {
  assert.equal(resolveAbility(game).turn, 1);
  const step = advanceTurn(game, '1,-1');
  const push = resolveAbility(step);
  assert.equal(push.turn, 3);
  assert.ok(neighbors('2,0').includes(push.enemies.Sunlight));
  assert.ok(!game.beacons.includes(push.enemies.Sunlight));
  assert.ok(neighbors('1,-1', push.enemies).includes('2,-2'));
});

test('shield halves the next reaction and expires', () => {
  const shield = resolveAbility({ ...game, selected: 'Protectors' });
  const step = advanceTurn({ ...shield, selected: 'Breacher' }, '1,-1');
  assert.match(step.message, /50%/);
  assert.equal(step.shield, false);
  assert.equal(
    resolveAbility({
      ...game,
      selected: 'Protectors',
      units: { ...game.units, Breacher: '4,4' },
    }).turn,
    1,
  );
});

test('both Protectors block their own hex', () => {
  const { units, enemies } = game;
  assert.ok(!neighbors('0,0', units, enemies).includes(units.Protectors));
  assert.ok(!neighbors('-3,1', units, enemies).includes(enemies.Protectors));
});
