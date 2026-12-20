import test from 'node:test';
import assert from 'node:assert/strict';
import { cell, center, terrainIds } from '../../utils/hexCoordinates.js';
import { atlasPreview, extent } from './atlasMap.js';

const field = { left: -168, top: -95, w: 2320, h: 1500 };

test('even a fully explored mobile Atlas stays within the thumbnail budget', () => {
  const bounds = extent(terrainIds);
  const { width, height, mask } = atlasPreview(terrainIds, bounds, field);
  assert.ok(width <= 768 && height <= 512);
  assert.ok(width > 0 && height > 0);
  assert.ok(Math.abs(height - (width * bounds.h) / bounds.w) < 1);
  assert.equal(mask.split('M').length - 1, terrainIds.size);
});

test('Atlas clipping excludes hidden gaps and maps the terrain to the marker positions', () => {
  const known = new Set(['-7,3', '2,4', '8,6']);
  const bounds = extent(known);
  const { width, height, mask, transform, destination } = atlasPreview(
    known,
    bounds,
    field,
  );
  assert.equal(mask, [...known].map(cell).join(''));
  assert.ok(!mask.includes(cell('0,0')));
  assert.deepEqual(destination, [field.left, field.top, field.w, field.h]);
  const [sx, , , sy, tx, ty] = transform;
  for (const id of known) {
    const { x, y } = center(id);
    assert.ok(
      Math.abs((x * sx + tx) / width - (x - bounds.left) / bounds.w) < 1e-8,
    );
    assert.ok(
      Math.abs((y * sy + ty) / height - (y - bounds.top) / bounds.h) < 1e-8,
    );
  }
});

test('empty progress yields finite bounds and no revealed tiles', () => {
  const known = new Set();
  const preview = atlasPreview(known, extent(known), field);
  assert.equal(preview.mask, '');
  assert.ok(preview.transform.every(Number.isFinite));
});
