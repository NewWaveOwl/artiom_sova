import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { nearestPreview, previewName } from './vaultPreview.js';
import { drawArea } from './drawArea.js';
import { point } from './hexCoordinates.js';

const dir = new URL('../data/projects/', import.meta.url);
const vaults = await Promise.all(
  readdirSync(dir)
    .filter((n) => n.endsWith('.js'))
    .map(async (n) => (await import(new URL(n, dir))).default),
);
test('all gallery items, the movie poster and both planner covers have small WebPs', () => {
  for (const name of new Set([
    ...vaults.flatMap((v) => v.images),
    'TransitPhone.png',
    'TransitDesktop.png',
  ])) {
    const img = readFileSync(
      new URL('../assets/compact/vaults/' + previewName(name), import.meta.url),
    );
    assert.equal(img.toString('ascii', 8, 12), 'WEBP', name);
    assert.ok(img.length < 100 * 1024, name);
  }
});
test('Campus Events keeps the visited tile, cover and three poster shortcuts', () => {
  const events = vaults.find((v) => v.id === '-4,-6');
  assert.equal(events.name, 'Campus Events');
  assert.equal(events.thumbnailStrip, true);
  assert.equal(nearestPreview(vaults, events.id, null, true), 'Jac2027.svg');
  assert.deepEqual(events.images, ['Jac2027.svg', 'Jac2026.svg', 'CodingPrint.webp']);
  for (const file of events.images) {
    const tiny = readFileSync(
      new URL(
        '../assets/compact/vaults/strip/' + previewName(file),
        import.meta.url,
      ),
    );
    assert.equal(tiny.toString('ascii', 8, 12), 'WEBP');
    assert.ok(tiny.length < 5 * 1024);
  }
});
test('approach only warms the closest cover, honoring a tied destination and the visible planner layout', () => {
  assert.equal(nearestPreview(vaults, '0,0', '2,-2', true), 'NewDawn.png');
  assert.equal(nearestPreview(vaults, '3,1', null, true), 'TransitPhone.png');
  assert.equal(
    nearestPreview(vaults, '3,1', null, false),
    'TransitDesktop.png',
  );
  assert.equal(nearestPreview(vaults, '4,4', null, true), 'TripPlanner.mp4');
  for (const id of ['-10,0', '-5,1', '-2,-2'])
    assert.equal(nearestPreview(vaults, id, null, true), undefined);
});
test('distant pieces are culled and reappear when centered without updating on every drag frame', () => {
  const start = { left: 0, top: 0, scale: 1 };
  const area = drawArea(start, 390, 844);
  assert.ok(area.contains('0,0'));
  assert.ok(!area.contains('10,0'));
  assert.ok(!area.refresh({ ...start, left: 50 }));
  const far = { ...point('10,0'), scale: 1 };
  assert.ok(area.refresh(far));
  assert.ok(drawArea(far, 390, 844).contains('10,0'));
  assert.ok(area.refresh({ ...start, scale: 0.6 }));
  assert.ok(drawArea({ ...start, scale: 0.6 }, 1440, 900).contains('10,0'));
});
