import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tripCamera,
  mapWidth,
  mapHeight,
  initialTrip,
  position,
  searchMs,
  tripMs,
  tripStep,
  walks,
} from './transitDemo.js';
const tick = (state, ms) => tripStep(state, { type: 'tick', ms });
const search = tripStep(initialTrip, { type: 'search', index: 1 });
const proposal = tick(search, searchMs);

test('search is cancellable and never starts the walk automatically', () => {
  assert.equal(tick(search, searchMs - 1).phase, 'search');
  assert.deepEqual(
    tick(tripStep(search, { type: 'plan' }), searchMs),
    initialTrip,
  );
  assert.deepEqual(tick(proposal, 5000), {
    phase: 'proposal',
    index: 1,
    elapsed: 0,
  });
  const again = tripStep(proposal, { type: 'search', index: 2 });
  assert.equal(tick(again, searchMs).index, 2);
});
test('solo playback uses active time and replays the same destination', () => {
  const start = tripStep(proposal, { type: 'start' });
  const halfway = tick(start, tripMs / 2);
  const pause = tripStep(halfway, { type: 'pause' });
  assert.deepEqual(tick(pause, 20000), pause);
  const finish = tick(tripStep(pause, { type: 'resume' }), tripMs / 2 + 80);
  assert.deepEqual(finish, { phase: 'done', elapsed: 10000, index: 1 });
  assert.deepEqual(tripStep(finish, { type: 'start' }), start);
  assert.deepEqual(tripStep(halfway, { type: 'finish' }), finish);
});
test('walking follows the length of each segment and reaches every flag', () => {
  const points = [
    [0, 0],
    [0, -2],
    [6, -2],
  ];
  assert.deepEqual(position(points, 0.5), {
    segment: 1,
    x: 2,
    y: -2,
    angle: 90,
    next: 'arrive at the flag',
    untilTurn: 0.5,
  });
  assert.equal(position(points, 0).next, 'turn right');
  assert.equal(position(points, 0).untilTurn, 0.25);
  for (const walk of walks) {
    const { x, y } = position(walk.points, 1);
    const [ex, ey] = walk.points.at(-1);
    assert.ok(Math.hypot(x - ex, y - ey) < 1e-8);
  }
});

test('all routes fit the phone and desktop map above each sheet', () => {
  for (const points of walks.flatMap((w) => [w.points, w.fast.back])) {
    for (const [width, height] of [
      [412, 178],
      [412, 305],
      [412, 370],
      [412, 578],
      [528, 400],
      [1180, 480],
      [1368, 520],
    ]) {
      const { x, y, w, h, scale } = tripCamera(points, width, height);
      assert.ok(
        x >= 0 &&
          y >= 0 &&
          x + w <= mapWidth + 0.001 &&
          y + h <= mapHeight + 0.001,
      );
      for (const [a, b] of points) {
        if (width < 600) {
          assert.ok((x + w - a) * scale >= 101);
          if (height >= 240) assert.ok((b - y) * scale >= 77);
        }
        assert.ok(Math.min(a - x, x + w - a, b - y, y + h - b) * scale >= 24);
      }
    }
  }
});

test('return searches keep the destination, allow cancellation and finish back at the origin', () => {
  const end = tripStep(proposal, { type: 'finish' });
  for (const type of ['fast', 'same']) {
    const finding = tripStep(end, { type });
    assert.deepEqual(tripStep(finding, { type: 'arrival' }), end);
    const back = tick(finding, searchMs);
    assert.equal(back.phase, 'proposal');
    assert.equal(back.index, end.index);
    const start = tripStep(back, { type: 'back' });
    const arrived = tick(start, tripMs);
    assert.equal(arrived.phase, 'returned');
    assert.equal(tripStep(arrived, { type: 'review' }).phase, 'review');
    assert.deepEqual(
      tripStep(arrived, { type: 'start' }),
      tripStep(proposal, { type: 'start' }),
    );
  }
  for (const { points, back, fast } of walks) {
    assert.deepEqual(fast.back[0], points.at(-1));
    assert.deepEqual(fast.back.at(-1), points[0]);
    assert.ok(fast.minutes < 30);
    assert.deepEqual(back, [...points].reverse());
  }
});
