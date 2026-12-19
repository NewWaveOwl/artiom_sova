// New Dawn's flat-top grid, measured in source pixels on Glacier Relay.
// Odd columns sit half a row lower, so h counts half-rows.
export const terrain = {
  width: 2020,
  height: 1290,
  x: 992,
  y: 655,
  scale: 1.2,
};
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
  [-3, -1, 1, 3],
  [-4, -2, 0, 6],
  [-5, -1, 1, 3, 5],
  [-8, -6, -4, -2, 0, 2, 4, 6],
  [-7, -5, -3, -1, 1, 3, 5, 7],
  [-8, -6, -2, 0, 2, 4, 6],
  [-7, 1, 3],
  [2],
];

// The two flanks and the southern road extend the original Glacier Relay.
export const frontier = new Map();
function strip(q, min, max, biome) {
  for (let h = min; h <= max; h += 2) {
    const seed = Math.abs(13 * q + h * 7);
    frontier.set([q, h].join(','), biome[seed % biome.length]);
  }
}
const meadow = ['field', 'forest', 'field', 'city', 'field'];
const coast = ['frozendesert', 'city', 'alloyfield', 'city', 'frozendesert'];
for (const sign of [-1, 1]) {
  for (let q = 8; q <= 11; q++) {
    const extent = q === 11 ? 5 : q === 10 ? 8 : q === 9 ? 9 : 8;
    if (q === 8 && sign === 1) continue;
    strip(sign * q, -extent, extent, sign === 1 ? coast : meadow);
  }
}
strip(8, -8, -6, coast);
strip(8, -2, 0, coast);
strip(8, 6, 8, coast);
frontier.set('-8,-4', 'fuelsource');
frontier.set('8,6', 'fuelsource');
strip(-7, -5, -1, meadow);
strip(-6, -2, -2, meadow);
strip(-4, -2, -2, meadow);
strip(7, -1, -1, coast);
for (let q = -7; q <= 7; q++) {
  const start = [7, 8, 9, 8, 9, 8, 7, 4, 5, 8, 9, 8, 9, 8, 7][q + 7];
  strip(q, start, 10 + (Math.abs(q) % 2), Math.abs(q) <= 2 ? meadow : coast);
}
export const tiles = [
  ...rows.flatMap((hs, i) => hs.map((h) => [i - 7, h].join(','))),
  ...frontier.keys(),
];
const walkable = new Set(tiles);
const links = new Map(
  tiles.map((id) => {
    const [q, h] = id.split(',').map(Number);
    return [
      id,
      steps
        .map(([a, b]) => [q + a, h + b].join(','))
        .filter((k) => walkable.has(k)),
    ];
  }),
);
export function neighbors(id) {
  return links.get(id) || [];
}
export function distance(a, b) {
  const [x, y] = a.split(',').map(Number),
    [q, h] = b.split(',').map(Number);
  const dx = Math.abs(x - q);
  return Math.max(dx, (dx + Math.abs(y - h)) / 2);
}

// Breadth-first routes use the same staggered grid as rendering.
export function routes(from, blocked = new Set(), limit = Infinity) {
  const paths = new Map([[from, []]]);
  for (const [at, path] of paths) {
    if (path.length >= limit) continue;
    for (const next of neighbors(at)) {
      if (blocked.has(next) || paths.has(next)) continue;
      paths.set(next, [...path, next]);
    }
  }
  paths.delete(from);
  return paths;
}
// Inclusive spans of visible terrain by column. These also include the peaks
// and water that block movement. The opaque export outside them is discarded.
const spans = [
  [-9, -7, 1, 5],
  [-8, -4, 0, 6],
  [-11, 7],
  [-10, -4, 0, 6],
  [-11, 7],
  [-10, 6],
  [-9, 5],
  [-10, 2],
  [-7, 3],
  [-8, 6],
  [-7, 7],
  [-8, 6],
  [-9, 7],
  [-8, 6],
  [-7, -3, 1, 5],
  [-4, -4, 2, 4],
];

export const core = [];
spans.forEach((ranges, col) => {
  for (let i = 0; i < ranges.length; i += 2)
    for (let h = ranges[i]; h <= ranges[i + 1]; h += 2)
      core.push([col - 7, h].join(','));
});
export const terrainIds = new Set([...core, ...frontier.keys()]);
export function center(id) {
  const { x, y } = offset(id);
  return { x: terrain.x + x, y: terrain.y + y };
}
export function cell(id) {
  const { x, y } = center(id),
    radius = hex.width / 2,
    rise = hex.height / 2;
  return `M${x - radius} ${y}l${radius / 2} -${rise}h${radius}l${radius / 2} ${rise}l-${radius / 2} ${rise}h-${radius}Z`;
}

// The nearest column may change at the slanted edges of flat-top hexes.
// Test the neighbouring column too, using the same measurements as cell().
const centers = tiles.map((id) => ({ id, ...point(id) }));
export function tileAt(x, y) {
  const halfWidth = (hex.width * terrain.scale) / 2;
  const halfHeight = (hex.height * terrain.scale) / 2;
  for (const { id, left, top } of centers) {
    const dx = Math.abs(x - left),
      dy = Math.abs(y - top);
    if (
      dx <= halfWidth &&
      dy <= halfHeight &&
      dx + (dy * halfWidth) / (2 * halfHeight) <= halfWidth
    )
      return id;
  }
}
export function placement(id) {
  const { left, top } = point(id);
  return { transform: 'translate(' + left + 'px,' + top + 'px)' };
}
