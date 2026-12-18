// New Dawn's flat-top grid, measured in source pixels on Glacier Relay.
// Odd columns sit half a row lower, so h counts half-rows.
export const terrain = { width: 1720, height: 1110, x: 842, y: 595, scale: 1.2 };
export const hex = { width: 104, height: 90 };
export function offset(id) {
  const [q, h] = id.split(',').map(Number);
  return { x: q * hex.width * 0.75, y: h * hex.height * 0.5 };
}
export const point = (id) => {
  const { x, y } = offset(id);
  return { left: x * terrain.scale, top: y * terrain.scale };
};
const steps = [
  [0, -2],
  [1, -1],
  [1, 1],
  [0, 2],
  [-1, 1],
  [-1, -1],
];
// Playable rows by column, excluding sea, peaks and gaps between islands.
const rows = [
  [1, 3, 5],
  [-6, -4, 0, 2, 4, 6],
  [-11, -9, 1, 3, 5, 7],
  [-10, -6, -4, 0, 2, 4, 6],
  [-9, -5, -1, 1, 3, 5, 7],
  [-10, -4, -2, 0, 2, 4, 6],
  [-9, -7, -5, -3, -1, 1, 3, 5],
  [-4, -2, 0, 2],
  [-7, -3, -1, 1, 3],
  [-4, -2, 0, 6],
  [-5, -1, 1, 3, 5],
  [-8, -6, -4, -2, 0, 2, 4, 6],
  [-7, -5, -3, -1, 1, 3, 5, 7],
  [-8, -6, -2, 0, 2, 4, 6],
  [-7, 1, 3],
  [2],
];
export function neighbors(id, ...groups) {
  // Friendly and hostile Protectors share a name. Keep both positions.
  const occupied = new Set(groups.flatMap(Object.values));
  const [q, h] = id.split(',').map(Number);
  return steps
    .map(([x, y]) => [q + x, h + y])
    .filter(([x, y]) => rows[x + 7]?.includes(y))
    .map(String)
    .filter((key) => !occupied.has(key));
}
