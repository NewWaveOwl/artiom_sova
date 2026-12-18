import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { hex, neighbors, point, terrain } from '../utils/hexCoordinates.js';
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
