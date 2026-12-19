// Replays of downtown Montréal walks. Coordinates are metres in the local
// OpenStreetMap extract, projected around 45.5088, -73.5698 at (2350, 1500).
export const mapWidth = 4700,
  mapHeight = 3400;
const origin = [2342, 2022];
export const walks = [
  {
    name: 'Bold Voyage',
    km: 1.3,
    steps: 1795,
    speed: 2.8,
    streetStart: 4,
    fast: {
      km: 1.3,
      minutes: 29,
      walking: 28,
      back: [
        [3121, 1291],
        [2999, 1501],
        [2812, 1797],
        [2631, 1684],
        [2396, 2059],
        origin,
      ],
    },
    walking: 28,
    street: 'Boulevard René-Lévesque Est',
    points: [
      origin,
      [2396, 2059],
      [2574, 1777],
      [2742, 1891],
      [2986, 1493],
      [3121, 1291],
    ],
  },
  {
    name: 'Wandering Jaunt',
    km: 1.3,
    steps: 1730,
    speed: 2.6,
    streetStart: 3,
    fast: {
      km: 1.1,
      minutes: 26,
      walking: 25,
      back: [[1627, 2555], [1711, 2432], [1854, 2529], [2251, 1961], origin],
    },
    walking: 29,
    street: 'Rue Sherbrooke Ouest',
    points: [
      origin,
      [2251, 1961],
      [2283, 1900],
      [2130, 1797],
      [2063, 1925],
      [1962, 2070],
      [1627, 2555],
    ],
  },
  {
    name: 'Curious Ramble',
    km: 1.2,
    steps: 1670,
    speed: 2.7,
    streetStart: 7,
    fast: {
      km: 1.1,
      minutes: 25,
      walking: 24,
      back: [
        [2483, 1158],
        [2586, 1226],
        [2534, 1375],
        [2556, 1386],
        [2465, 1570],
        [2422, 1676],
        [2251, 1961],
        origin,
      ],
    },
    walking: 27,
    street: 'Boulevard Saint-Laurent',
    points: [
      origin,
      [2251, 1961],
      [2422, 1676],
      [2465, 1570],
      [2556, 1386],
      [2602, 1310],
      [2670, 1351],
      [2699, 1301],
      [2483, 1158],
    ],
  },
].map((walk) => ({ ...walk, minutes: 30, back: [...walk.points].reverse() }));

export const messages = [
  'Looking around…',
  'Trying a few routes…',
  'Finding a good fit…',
];
export const searchMs = 3300;
// TripState.kt uses the same ten-second duration for solo debug playback.
export const tripMs = 10000;
export const initialTrip = { phase: 'plan', index: -1, elapsed: 0 };
export function tripStep(state, action) {
  const { phase, index, elapsed } = state;
  switch (action.type) {
    case 'plan':
      return { ...initialTrip, index };
    case 'search':
      return { phase: 'search', index, nextIndex: action.index, elapsed: 0 };
    case 'fast':
    case 'same':
      return { phase: 'search', index, returnMode: action.type, elapsed: 0 };
    case 'back':
      return { ...state, phase: 'travel', elapsed: 0 };
    case 'arrival':
      return { phase: 'done', index, elapsed: tripMs };
    case 'review':
      return { ...state, phase: 'review' };
    case 'start':
      return { phase: 'travel', index, elapsed: 0 };
    case 'pause':
      return { ...state, phase: 'paused' };
    case 'resume':
      return { ...state, phase: 'travel' };
    case 'finish':
      return {
        ...state,
        phase: state.returnMode ? 'returned' : 'done',
        elapsed: tripMs,
      };
    case 'tick': {
      const next = elapsed + action.ms;
      if (phase === 'search' && next >= searchMs)
        return state.returnMode
          ? { ...state, phase: 'proposal', elapsed: 0 }
          : { phase: 'proposal', index: state.nextIndex, elapsed: 0 };
      if (phase === 'travel' && next >= tripMs)
        return {
          ...state,
          phase: state.returnMode ? 'returned' : 'done',
          elapsed: tripMs,
        };
      return phase === 'travel' || phase === 'search'
        ? { ...state, elapsed: next }
        : state;
    }
    default:
      return state;
  }
}
// Measure distance along the path, so the marker doesn't jump or change
// speed at corners. Bearing is clockwise from the top of the screen.
export function position(points, progress) {
  const segments = points.slice(1).map(([x, y], i) => {
    const dx = x - points[i][0],
      dy = y - points[i][1];
    return { dx, dy, length: Math.hypot(dx, dy) };
  });
  const total = segments.reduce((sum, s) => sum + s.length, 0);
  let left = progress * total;
  for (const [i, { dx, dy, length }] of segments.entries()) {
    if (left <= length || i === segments.length - 1) {
      const t = Math.min(1, Math.max(0, left / length));
      const next = segments[i + 1];
      const turn =
        next &&
        Math.atan2(dx * next.dy - dy * next.dx, dx * next.dx + dy * next.dy);
      return {
        segment: i,
        next: next
          ? Math.abs(turn) < 0.45
            ? 'continue straight'
            : turn > 0
              ? 'turn right'
              : 'turn left'
          : 'arrive at the flag',
        untilTurn: ((1 - t) * length) / total,
        x: points[i][0] + dx * t,
        y: points[i][1] + dy * t,
        angle: (Math.atan2(dx, -dy) * 180) / Math.PI,
      };
    }
    left -= length;
  }
}

// Fit the itinerary into the visible map after the trip sheet takes its space.
// Keep a margin around both markers without panning off the local map.
export function tripCamera(points, width, height, compact = width < 600) {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const west = Math.min(...xs),
    east = Math.max(...xs);
  const north = Math.min(...ys),
    south = Math.max(...ys);
  // Keep the route clear of the phone's profile and sample-trip label.
  const right = compact ? 102 : 32,
    top = compact && height >= 240 ? 78 : 38;
  const fit = Math.min(
    (width - 32 - right) / (east - west),
    (height - top - 32) / (south - north),
  );
  const scale = Math.max(
    width / mapWidth,
    height / mapHeight,
    Math.min(0.64, fit),
  );
  const w = width / scale,
    h = height / scale;
  const x = Math.max(
    0,
    Math.min(mapWidth - w, (west + east - w + (right - 32) / scale) / 2),
  );
  const y = Math.max(
    0,
    Math.min(mapHeight - h, (north + south - h - (top - 32) / scale) / 2),
  );
  return { x, y, w, h, scale };
}
