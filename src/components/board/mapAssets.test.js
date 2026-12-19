import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapAssets } from './mapAssets.js';

test('a stalled fog request and a failed tile cannot hold up terrain', async () => {
  const pending = new Promise(() => {});
  const source = {
    land: Promise.resolve('terrain'),
    fog: pending,
    tile: Promise.reject(new Error('missing tile')),
  };
  const assets = loadMapAssets(Object.entries(source), (p) => p);
  const updates = [];
  assets.subscribe((key) => updates.push(key));
  await Promise.resolve();
  assert.deepEqual([...assets.images], [['land', 'terrain']]);
  assert.deepEqual(updates, ['land']);
});
test('a late texture cannot repaint a detached map', async () => {
  const source = Promise.resolve('mist');
  const assets = loadMapAssets([['fog', source]], (p) => p);
  let calls = 0;
  const unsubscribe = assets.subscribe(() => calls++);
  unsubscribe();
  await source;
  assert.equal(calls, 0);
  assert.equal(assets.images.get('fog'), 'mist');
});
