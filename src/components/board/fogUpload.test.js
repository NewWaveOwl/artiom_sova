import test from 'node:test';
import assert from 'node:assert/strict';
import { revealBounds, uploadFog } from './fogUpload.js';
import {
  center,
  terrain,
  terrainIds,
  distance,
} from '../../utils/hexCoordinates.js';
import { sightRange } from '../../actions/exploration.js';

const canvas = { width: 696, height: 450 };
const field = { left: terrain.x - 1160, top: terrain.y - 750, w: 2320 };
const bounds = (centers) => revealBounds(canvas, field, centers, 96, 58 / 0.3);

test('a single step covers all newly revealed hexes with a small patch', () => {
  const centers = [...terrainIds]
    .filter(
      (id) =>
        distance('0,0', id) > sightRange && distance('1,1', id) <= sightRange,
    )
    .map(center);
  const { left, top, width, height } = bounds(centers);
  assert.ok(centers.length > 1);
  assert.ok(width * height < (canvas.width * canvas.height) / 8);
  for (const { x, y } of centers) {
    const u = (x - field.left - 96) * 0.3;
    const v = (y - field.top - 96) * 0.3;
    assert.ok(left < u && top < v);
    assert.ok(left + width > u + 58 && top + height > v + 58);
  }
});

test('fog bounds ignore empty updates and clamp to the canvas edges', () => {
  assert.equal(bounds([]), null);
  assert.equal(bounds([{ x: -900, y: -900 }]), null);
  assert.deepEqual(
    bounds([
      { x: field.left, y: field.top },
      { x: field.left + field.w, y: field.top + 1500 },
    ]),
    { left: 0, top: 0, ...canvas },
  );
});

test('upload full fog on allocation, reset and GPU eviction, patch only on discovery', () => {
  const calls = [];
  const gl = {
    texImage2D: (...args) => calls.push(['full', args.at(-1)]),
    texSubImage2D: (...args) =>
      calls.push(['sub', args[2], args[3], args.at(-1)]),
  };
  const resource = {
    ...canvas,
    getContext: () => ({ getImageData: (...args) => args }),
  };
  const texture = {};
  const patch = { left: 27, top: 49, width: 174, height: 123 };
  const source = { resource, reveal: patch };
  uploadFog(source, texture, gl);
  source.reveal = patch;
  uploadFog(source, texture, gl);
  uploadFog(source, texture, gl);
  source.reveal = patch;
  uploadFog(source, {}, gl);
  assert.deepEqual(calls, [
    ['full', resource],
    ['sub', 27, 49, [27, 49, 174, 123]],
    ['sub', 0, 0, resource],
    ['full', resource],
  ]);
});
