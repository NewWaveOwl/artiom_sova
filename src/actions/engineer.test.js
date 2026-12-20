import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceTurn } from './advanceTurn.js';
import { strike } from './resolveAbility.js';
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
  teams,
} from './startGame.js';
import { distance, neighbors } from '../utils/hexCoordinates.js';

const ability = (g, id, mode = 'repair') =>
  advanceTurn(g, { type: 'ability', mode, id });

test('both armies deploy one selectable founding Engineer beside their Protectors', () => {
  for (const team of teams) {
    const g = advanceTurn(startGame([]), { type: 'join', team });
    const line = g.troops.filter((u) => u.team === team);
    const support = line.filter((u) => u.kind === 'Engineer');
    assert.equal(support.length, 1);
    const [engineer] = support;
    assert.ok(engineer.founder);
    const escort = line.find((u) => u.kind === 'Protectors');
    assert.equal(distance(engineer.at, escort.at), 1);
    const selected = advanceTurn(g, { type: 'select', name: engineer.id });
    assert.equal(player(selected).id, engineer.id);
  }
});

function supportTurn(...others) {
  const g = startGame([]);
  const engineer = soldier('medic', 'Engineer', 'Blue', '-6,0');
  g.troops = [engineer, ...others];
  g.order = [engineer.id];
  return advanceTurn(g, { type: 'tick' }).troops;
}

test('AI repairs the most damaged reachable robot by HP fraction and spends one action', () => {
  const minor = soldier('minor', 'Sunlight', 'Blue', '-7,1');
  minor.hp = 80;
  const critical = soldier('critical', 'Hawk', 'Blue', '-6,4');
  critical.hp = 90;
  const [medic, first, second] = supportTurn(minor, critical);
  assert.equal(first.hp, minor.hp);
  assert.equal(second.hp, 140);
  assert.equal(medic.acted, true);
  assert.equal(distance(medic.at, second.at), 1);
  assert.ok(medic.trail.length <= stats.Engineer.speed);
});

test('AI leaves an exposed hex before repairing from the safe side of a robot', () => {
  const bot = soldier('bot', 'Breacher', 'Blue', '-6,2');
  bot.hp = 50;
  const enemy = soldier('enemy', 'Sunlight', 'Red', '-5,-9');
  const [medic, repaired, foe] = supportTurn(bot, enemy);
  assert.equal(repaired.hp, 90);
  assert.ok(
    medic.trail.every((at) => distance(at, foe.at) > stats.Sunlight.range),
  );
  assert.equal(foe.hp, enemy.hp);
});

test('AI stays out of range when every repair tile is under fire', () => {
  const bot = soldier('bot', 'Hawk', 'Blue', '-6,6');
  bot.hp = 20;
  const enemy = soldier('gun', 'Railgunner', 'Red', '-6,8');
  const [medic, untouched] = supportTurn(bot, enemy);
  assert.ok(
    distance(medic.at, enemy.at) >
      stats.Railgunner.range + stats.Railgunner.speed,
  );
  assert.equal(untouched.hp, bot.hp);
  assert.equal(medic.acted, false);
});

test('AI backs away instead of healing in range of a ranged enemy', () => {
  const bot = soldier('bot', 'Hawk', 'Blue', '-6,2');
  bot.hp = 20;
  const enemy = soldier('gun', 'Railgunner', 'Red', '-6,6');
  const [medic, untouched] = supportTurn(bot, enemy);
  assert.ok(distance(medic.at, enemy.at) > stats.Railgunner.range);
  assert.equal(untouched.hp, bot.hp);
});

test('an Engineer deep inside a firing zone can spend its move escaping', () => {
  const bot = soldier('bot', 'Hawk', 'Blue', '-6,2');
  bot.hp = 20;
  const enemy = soldier('gun', 'Railgunner', 'Red', '-6,4');
  const [medic, untouched] = supportTurn(bot, enemy);
  assert.ok(
    medic.trail.length > 1 && medic.trail.length <= stats.Engineer.speed,
  );
  assert.ok(distance(medic.at, enemy.at) > stats.Railgunner.range);
  assert.equal(untouched.hp, bot.hp);
});

test('an enemy that can move then shoot prevents an otherwise immediate repair', () => {
  const bot = soldier('bot', 'Hawk', 'Blue', '-6,2');
  bot.hp = 100;
  const enemy = soldier('foe', 'Rebel', 'Red', '-7,-3');
  assert.ok(distance(enemy.at, '-6,0') > stats.Rebel.range);
  const [medic, untouched] = supportTurn(bot, enemy);
  assert.equal(untouched.hp, bot.hp);
  assert.equal(medic.acted, false);
});

test('a Protector moves to shield its Engineer before attacking and the shield lasts through the player response', () => {
  const g = startGame([]);
  g.side = g.pilots[0].team = 'Red';
  const medic = soldier('medic', 'Engineer', 'Blue', '-6,0');
  const guard = soldier('guard', 'Protectors', 'Blue', '-6,4');
  const enemy = soldier('foe', 'Rebel', 'Red', '-5,3');
  g.troops = [medic, guard, enemy];
  g.order = [guard.id];
  const after = advanceTurn(g, { type: 'end' });
  const [protectedUnit, escort, foe] = after.troops;
  assert.equal(distance(protectedUnit.at, escort.at), 1);
  assert.equal(foe.hp, enemy.hp);
  assert.equal(protectedUnit.shield, true);
  strike(after, foe, protectedUnit);
  assert.equal(protectedUnit.hp, medic.hp - stats.Rebel.power / 2);
  after.order = [];
  assert.equal(advanceTurn(after, { type: 'end' }).troops[0].shield, false);
});

test('robots below 30 percent withdraw to an Engineer instead of attacking', () => {
  const g = startGame([]);
  const robot = soldier('bot', 'Hawk', 'Blue', '-6,4');
  const medic = soldier('medic', 'Engineer', 'Blue', '-6,0');
  const foe = soldier('enemy', 'Rebel', 'Red', '-5,3');
  g.troops = [robot, medic, foe];
  g.order = [robot.id];
  robot.hp = stats.Hawk.hp * 0.3;
  const attack = advanceTurn(g, { type: 'tick' });
  assert.ok(attack.troops[2].hp < foe.hp);
  robot.hp--;
  const retreat = advanceTurn(g, { type: 'tick' });
  assert.equal(distance(retreat.troops[0].at, medic.at), 1);
  assert.equal(retreat.troops[2].hp, foe.hp);
});

test('AI HQ completes paid orders then replaces a lost Engineer exactly once', () => {
  const g = startGame([]);
  g.troops = g.troops.filter((u) => u.team !== 'Blue' || u.kind !== 'Engineer');
  g.armies.Blue.queue = { kind: 'Hawk', left: 2 };
  const finish = (state) =>
    advanceTurn({ ...state, order: [], second: 29 }, { type: 'tick' });
  const waiting = finish(g);
  assert.deepEqual(waiting.armies.Blue.queue, { kind: 'Hawk', left: 1 });
  const queued = finish(waiting);
  assert.deepEqual(queued.armies.Blue.queue, { kind: 'Engineer', left: 1 });
  const ready = finish(queued);
  assert.equal(
    ready.troops.filter((u) => u.team === 'Blue' && u.kind === 'Engineer')
      .length,
    1,
  );
  assert.notEqual(ready.armies.Blue.queue?.kind, 'Engineer');
  const manual = advanceTurn(
    {
      ...g,
      order: [],
      armies: { ...g.armies, Blue: { ...g.armies.Blue, queue: null } },
    },
    { type: 'join', team: 'Blue' },
  );
  assert.equal(advanceTurn(manual, { type: 'end' }).armies.Blue.queue, null);
});

test('without patients the Engineer stays beside its healthy ally', () => {
  const bot = soldier('bot', 'Hawk', 'Blue', '-6,2');
  const [medic] = supportTurn(bot);
  assert.equal(medic.at, '-6,0');
  assert.equal(medic.acted, false);
});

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
