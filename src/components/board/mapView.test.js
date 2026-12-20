import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inFrame,
  mapRenderer,
  pixelRatio,
  project,
  walkMonitor,
} from './mapView.js';
import { constrain, gestureView } from '../../utils/cameraBounds.js';
import { point, tileAt, tiles } from '../../utils/hexCoordinates.js';
import { textureKey } from './mapTextures.js';

test('the original map remains selectable on phones and default on desktop', () => {
  assert.equal(mapRenderer(true, null), true);
  assert.equal(mapRenderer(true, 'classic'), false);
  assert.equal(mapRenderer(false, 'pixi'), true);
  assert.equal(mapRenderer(false, null), false);
});

test('only sustained slow walks trigger a renderer switch', () => {
  const slow = walkMonitor();
  for (let now = 0; now < 1500; now += 50) assert.equal(slow(now, true), false);
  assert.equal(slow(1500, true), true);
  const normal = walkMonitor();
  for (let i = 0; i < 100; i++) {
    const now = i * 1000;
    assert.equal(normal(now, false), false);
    assert.equal(normal(now + 700, true), false);
    for (let j = 1; j < 9; j++)
      assert.equal(normal(now + 700 + j * 33, true), false);
  }
});

test('a loading hitch or time in a background tab does not count as a slow walk', () => {
  const slow = walkMonitor();
  for (let now = 0; now <= 1000; now += 100)
    assert.equal(slow(now, true), false);
  assert.equal(slow(1900, true), false);
  assert.equal(slow(12000, true), false);
  for (let now = 12050; now <= 12500; now += 50)
    assert.equal(slow(now, true), false);
});

test('camera zoom cannot grow the display buffer on a high-DPR phone', () => {
  assert.equal(pixelRatio(390, 844, 3), 1.5);
  assert.equal(pixelRatio(844, 390, 1), 1);
  for (const [w, h] of [
    [1440, 3200],
    [1920, 1080],
    [9000, 225],
  ]) {
    const ratio = pixelRatio(w, h, 4);
    assert.ok(w * h * ratio ** 2 <= 2100001);
    assert.ok(Math.max(w, h) * ratio <= 4096);
  }
});

test('mobile header, pan and off-center pinch keep sprites over tappable hexes', () => {
  const initial = constrain({ left: 0, top: 0, scale: 1 }, 390, 844);
  const end = gestureView(
    initial,
    { x: 70, y: 50, span: 112 },
    { x: -55, y: 10, span: 170 },
    390,
    844,
  );
  for (const view of [initial, end]) {
    const pose = project(view, 195, 452);
    for (const id of tiles) {
      const p = point(id);
      const x = pose.x + p.left * pose.scale;
      const y = pose.y + p.top * pose.scale;
      const expectedX = 195 + (p.left - view.left) * view.scale;
      const expectedY = 452 + (p.top - view.top) * view.scale;
      assert.ok(Math.abs(x - expectedX) < 1e-8);
      assert.ok(Math.abs(y - expectedY) < 1e-8);
      assert.equal(
        tileAt((x - pose.x) / pose.scale, (y - pose.y) / pose.scale),
        id,
      );
    }
  }
});

test('culling allows partial sprites on all edges and drops distant art', () => {
  const pose = { x: 0, y: 0, scale: 2 };
  for (const [x, y] of [
    [-30, 10],
    [40, -30],
    [230, 20],
    [30, 455],
  ])
    assert.ok(inFrame(pose, 390, 844, x, y));
  for (const [x, y] of [
    [-200, 10],
    [40, -200],
    [330, 20],
    [30, 640],
  ])
    assert.ok(!inFrame(pose, 390, 844, x, y));
});

test('walking and occupancy reuse textures but fog and team changes cannot', () => {
  const image = { src: 'sprite.png' };
  const spec = { art: 'troop', team: 'Blue', veiled: false, active: false };
  const key = textureKey(image, spec);
  assert.equal(key, textureKey(image, { ...spec, at: '4,4', occupied: true }));
  for (const change of [
    { team: 'Red' },
    { veiled: true },
    { active: true },
    { art: 'unit' },
  ])
    assert.notEqual(key, textureKey(image, { ...spec, ...change }));
});
