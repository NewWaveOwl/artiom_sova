// Doubled rows keep the half-row offset of each odd column integral.
// The Figma terrain layer places Landing at (1010.4, 714).
export const point = (id) => {
  const [q, h] = id.split(',').map(Number);
  return { left: q * 93.6, top: h * 54 };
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
