import { point } from './hexCoordinates.js';

// Bounds are in world pixels. Keep a margin for the height of a sprite,
// its health bar and the shifted origin below the mobile header.
export function drawArea({ left, top, scale }, width, height) {
  const halfW = width / (2 * scale);
  const halfH = height / (2 * scale);
  const buffer = 128 / scale;
  return {
    refresh(next) {
      // Pan and pinch directly on the compositor until a viewport edge
      // crosses the extra margin. Then refresh the set of mounted pieces.
      return (
        Math.abs(next.left - left) + width / (2 * next.scale) >
          halfW + buffer ||
        Math.abs(next.top - top) + height / (2 * next.scale) > halfH + buffer
      );
    },
    contains(id) {
      const at = point(id);
      return (
        Math.abs(at.left - left) <= halfW + buffer + 66 &&
        Math.abs(at.top - top) <= halfH + buffer + 128
      );
    },
  };
}
