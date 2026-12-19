import { terrainIds, distance } from '../utils/hexCoordinates.js';
const key = 'new-dawn.exploration.v1';
export const medalKey = 'new-dawn.achievements.v1';
export const wakeKey = 'new-dawn.activated.v1';

export function resetProgress(storage) {
  try {
    const store = storage ?? window.localStorage;
    store.removeItem(key);
    store.removeItem(medalKey);
    // Clear activation last. Other open boards use this event to restart too.
    store.removeItem(wakeKey);
  } catch {
    // With browser storage disabled the current game still resets in memory.
  }
}

export const sightRange = 3;

export function discover(game, at) {
  for (const id of terrainIds)
    if (distance(at, id) <= sightRange) game.explored.add(id);
  if (game.beacons.includes(at)) visit(game, at);
}
export function visit(game, id) {
  if (!game.beacons.includes(id)) return;
  game.visited.add(id);
  game.explored.add(id);
}
export function restore(game, storage) {
  try {
    const { explored, visited } = JSON.parse(
      (storage ?? window.localStorage).getItem(key) || '{}',
    );
    if (Array.isArray(explored))
      for (const id of explored) if (terrainIds.has(id)) game.explored.add(id);
    if (Array.isArray(visited)) for (const id of visited) visit(game, id);
  } catch {
    /* Storage may be unavailable or contain invalid JSON. */
  }
  return game;
}
export function saveExploration(game, storage) {
  try {
    // Merge discoveries from other tabs without mutating the active game.
    const merged = restore(
      {
        beacons: game.beacons,
        explored: new Set(game.explored),
        visited: new Set(game.visited),
      },
      storage,
    );
    (storage ?? window.localStorage).setItem(
      key,
      JSON.stringify({
        explored: [...merged.explored],
        visited: [...merged.visited],
      }),
    );
  } catch {
    /* Exploration still persists across battles in this tab. */
  }
}
