import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceTurn } from './advanceTurn.js';
import {
  bases,
  blocked,
  commandUnits,
  pathsFor,
  pendingOrders,
  player,
  soldier,
  startGame,
  stats,
  targets,
} from './startGame.js';
import { neighbors } from '../utils/hexCoordinates.js';

const ability = (g, id, mode = 'repair') =>
  advanceTurn(g, { type: 'ability', mode, id });
function setup() {
  const g = advanceTurn(startGame([]), { type: 'join', team: 'Blue' });
  const location = neighbors(g.pilots[0].at).find((id) => !blocked(g).has(id));
  const engineer = soldier('medic', 'Engineer', 'Blue', location);
  g.troops.push(engineer);
  g.selected = engineer.id;
  return g;
}

test('repair after movement restores a quarter of max HP, spends just the Engineer action, and leaves construction disabled', () => {
  const g = setup();
  player(g).moved = true;
  g.pilots[0].hp = 42;
  const sites = structuredClone(g.sites);
  assert.ok(pendingOrders(g).includes(player(g)));
  const after = ability(g, 'Breacher');
  assert.equal(after.pilots[0].hp, 82);
  assert.equal(after.pilots[0].acted, false);
  assert.ok(player(after).acted);
  assert.equal(pathsFor(after).size, 0);
  assert.equal(targets(after, 'attack').length, 0);
  assert.equal(ability(after, 'Breacher').pilots[0].hp, 82);
  assert.deepEqual(after.sites, sites);
  assert.equal(after.effects.at(-1).weapon, 'Repair');
  assert.equal(ability(g, 'Breacher', 'build').pilots[0].hp, 42);
  assert.equal(player(ability(g, 'Breacher', 'mine')).acted, false);
  assert.deepEqual(ability(g, 'Breacher', 'build').sites, sites);
});

test('repair highlights only adjacent damaged allied robots and never exceeds maximum health', () => {
  const g = setup();
  const eng = player(g);
  eng.at = neighbors(bases.Blue).find(
    (at) =>
      !blocked(g).has(at) &&
      neighbors(at).filter((id) => !blocked(g).has(id)).length >= 3,
  );
  eng.hp = 12;
  const free = neighbors(eng.at).filter((id) => !blocked(g).has(id));
  const bot = soldier('bot', 'Hawk', 'Blue', free.pop());
  const foe = soldier('foe', 'Hawk', 'Red', free.pop());
  const infantry = soldier('scout', 'Rebel', 'Blue', free.pop());
  assert.ok(bot.at && foe.at && infantry.at);
  for (const u of [bot, foe, infantry]) {
    u.hp--;
    g.troops.push(u);
  }
  g.troops.find((t) => t.id === 'Blue0').hp = 30;
  assert.deepEqual(
    targets(g, 'repair').map((t) => t.id),
    ['bot'],
  );
  for (const invalid of [
    'medic',
    'foe',
    'scout',
    'Blue0',
    'Breacher',
    'Blue',
    'Red',
  ]) {
    const after = ability(g, invalid);
    assert.equal(player(after).acted, false);
    assert.deepEqual(after.troops, g.troops);
    assert.deepEqual(after.armies, g.armies);
  }
  const fixed = ability(g, 'bot');
  assert.equal(fixed.troops.find((t) => t.id === 'bot').hp, stats.Hawk.hp);
  const other = advanceTurn(g, { type: 'select', name: 'Breacher' });
  assert.deepEqual(targets(other, 'repair'), []);
  assert.equal(player(ability(other, 'bot')).acted, false);
});
test('an Engineer with no attack still needs review if a robot can be repaired', () => {
  const g = setup();
  g.troops = g.troops.filter((u) => u.team === 'Blue');
  for (const u of commandUnits(g)) u.acted = u.id !== g.selected;
  player(g).moved = true;
  assert.equal(pendingOrders(g).length, 0);
  g.pilots[0].hp--;
  assert.deepEqual(
    pendingOrders(g).map((t) => t.id),
    ['medic'],
  );
  const after = ability(g, 'Breacher');
  assert.equal(pendingOrders(after).length, 0);
  assert.equal(after.turn, 1);
});

test('AI can move to repair its own robot without healing the other team or making buildings', () => {
  const g = setup();
  const engineer = soldier(
    'enemy-engi',
    'Engineer',
    'Red',
    neighbors(bases.Red)[0],
  );
  g.troops.push(engineer);
  const friend = g.troops.find((t) => t.id === 'Red2');
  friend.hp = 30;
  g.order = [engineer.id];
  g.pilots[0].hp = 50;
  const after = advanceTurn(g, { type: 'end' });
  assert.equal(after.troops.find((t) => t.id === friend.id).hp, 68);
  assert.equal(after.pilots[0].hp, 50);
  assert.equal(after.sites.length, g.sites.length);
});
