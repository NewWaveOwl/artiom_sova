import test from 'node:test';
import assert from 'node:assert/strict';
import { startGame, bases, inSight } from '../../actions/startGame.js';
import { advanceTurn } from '../../actions/advanceTurn.js';
import { point } from '../../utils/hexCoordinates.js';
import { battleGuide, briefingView } from './battleGuide.js';

for (const [team, enemy] of [
  ['Blue', 'Red'],
  ['Red', 'Blue'],
]) {
  test(
    team +
      ' previews both pilots and the opposing HQ without spending a turn or revealing it',
    () => {
      const game = advanceTurn(startGame([]), { type: 'join', team });
      const before = structuredClone(game);
      const [one, two, goal] = [0, 1, 2].map((i) => battleGuide(game, i));
      assert.deepEqual(
        [one.icon, two.icon, goal.icon],
        ['displace', 'shield', 'attack'],
      );
      assert.deepEqual(
        [one.at, two.at],
        game.pilots.map((p) => p.at),
      );
      assert.equal(goal.enemy, enemy);
      assert.equal(goal.at, bases[enemy]);
      assert.equal(inSight(game, goal.at), false);
      assert.equal(battleGuide(game, null), null);
      assert.deepEqual(game, before);
      assert.equal(battleGuide(advanceTurn(game, { type: 'resign' }), 0), null);
      assert.equal(battleGuide({ ...game, dead: true }, 0), null);
      assert.equal(battleGuide({ ...game, winner: team }, 0), null);
    },
  );
}
test('attacking as a visitor starts the guide with the original action spent', () => {
  const game = startGame([]);
  assert.equal(battleGuide(game, 0), null);
  const joined = advanceTurn(game, {
    type: 'ability',
    mode: 'attack',
    id: 'Red0',
  });
  assert.equal(battleGuide(joined, 0).side, 'Blue');
  assert.equal(battleGuide(joined, 2).at, bases.Red);
  assert.equal(joined.pilots[0].acted, true);
});
test('the camera keeps both HQ markers and buildings clear of the instructions', () => {
  for (const at of Object.values(bases)) {
    for (const [w, h] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
      [1280, 720],
      [1920, 1080],
    ]) {
      const target = point(at);
      const v = briefingView(at, w, h);
      const x = w / 2 + (target.left - v.left) * v.scale;
      const y = h / 2 + (target.top - v.top) * v.scale;
      assert.ok(y - 90 * v.scale - 46 >= 0 && y + 44 * v.scale < h);
      assert.ok(x > 58 * v.scale && x < w - 58 * v.scale);
      if (h <= 520)
        assert.ok(Math.min(x, w - x) + 58 * v.scale < w * 0.56 - 12);
      else assert.ok(y + 44 * v.scale < h - 240);
    }
  }
});
