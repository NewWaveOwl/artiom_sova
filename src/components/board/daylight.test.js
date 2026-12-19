import test from 'node:test';
import assert from 'node:assert/strict';
import { cycle, daylight, towerPhase, mobileTint } from './daylight.js';
import { turnSeconds } from '../../actions/startGame.js';

test('the daylight preview follows the same four turns as the map', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((turn) => cycle({ turn, second: 0 })),
    [0, 0.25, 0.5, 0.75, 0],
  );
  assert.equal(cycle({ turn: 3, second: turnSeconds / 2 }), 0.625);
  assert.equal(daylight(0.25)['--lamps'], 0);
  assert.equal(daylight(0.75)['--lamps'], 1);
  assert.equal(daylight(0.25)['--night'], 0);
  assert.ok(daylight(0.75)['--night'] > 0);
});

test('reduced motion keeps reflections still and leaves night lights on', () => {
  const night = daylight(0.65, true);
  assert.equal(night['--shadow-x'], '0px');
  assert.equal(night['--glint'], '0px');
  assert.equal(night['--lamps'], 1);
});

test('tower light orbits once per turn without reversing at midnight', () => {
  const angle = (turn, second) =>
    parseFloat(towerPhase({ turn, second })['--tower-angle']);
  assert.equal(angle(1, 0), 0);
  assert.equal(angle(1, turnSeconds / 2), 180);
  assert.equal(angle(5, 0) - angle(4, 0), 360);
  assert.equal(angle(5, 0) - angle(4, turnSeconds - 1), 360 / turnSeconds);
  assert.notEqual(
    towerPhase({ turn: 1, second: 0 })['--tower-light'],
    towerPhase({ turn: 3, second: 0 })['--tower-light'],
  );
});

test('mobile tint matches the composited dusk and night layers', () => {
  const color = (dark, dusk) =>
    mobileTint({ '--night': dark, '--twilight': dusk });
  assert.equal(color(0, 0), 'transparent');
  assert.equal(color(0.42, 0), 'rgba(18, 44, 103, 0.42)');
  assert.equal(color(0, 0.065), 'rgba(255, 192, 173, 0.065)');
  assert.equal(color(0.5, 0.5), 'rgba(176, 143, 150, 0.75)');
});
