// TONKK (2024) — fixed 25 ms steps divide both the 100 ms input/shot
// period and every enemy interval (2200 ms, minus 125 ms per kill).
export const cols = 33,
  rows = 19;
const vectors = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
const same = (a, b) => a.x === b.x && a.y === b.y;
const onBoard = ({ x, y }) => x >= 1 && x <= cols && y >= 1 && y <= rows;
function spawn(game, random, ammo = false) {
  const choices = [];
  const wings = hull(game);
  for (let y = 2; y < rows; y++)
    for (let x = 2; x < cols; x++) {
      if (ammo ? same(game, { x, y }) : x === game.x || y === game.y) continue;
      if (
        wings.some((p) => same(p, { x, y })) ||
        game.enemies.some((e) => same(e, { x, y })) ||
        (game.box && same(game.box, { x, y }))
      )
        continue;
      choices.push({ x, y });
    }
  return choices[Math.floor(random() * choices.length)];
}
export function newRun(random = Math.random) {
  const g = {
    x: 17,
    y: 10,
    ammo: 3,
    score: 0,
    box: null,
    enemies: [],
    shots: [],
    turret: false,
    elapsed: 0,
    enemyTime: 0,
    carry: 0,
    status: 'playing',
  };
  for (let i = 0; i < 4; i++) g.enemies.push(spawn(g, random));
  return g;
}
export function hull(g) {
  const { x, y } = g;
  return g.turret
    ? [
        { x: x - 1, y: y - 1 },
        { x: x + 1, y: y - 1 },
        { x, y: y + 1 },
      ].filter(onBoard)
    : [];
}
function collide(g, random) {
  g.shots = g.shots.filter((s) => {
    if (!onBoard(s)) return false;
    const target = g.enemies.findIndex((e) => same(e, s));
    if (target < 0) return true;
    g.score += 5;
    g.enemies[target] = spawn(g, random);
    return false;
  });
  const hit = g.enemies.some(
    (e) => same(e, g) || hull(g).some((h) => same(h, e)),
  );
  if (hit) g.status = 'lost';
  else if (g.score >= 100) {
    g.status = 'won';
    g.points = Math.floor(1000000 / Math.max(1, Math.round(g.elapsed / 1000)));
  }
}
function step(g, key, random) {
  g.elapsed += 25;
  g.enemyTime += 25;
  const interval = 2200 - 125 * Math.min(g.score / 5, 16);
  if (g.enemyTime >= interval) {
    g.enemyTime -= interval;
    for (const e of g.enemies) {
      // Earlier moves reserve their destinations. A blocked enemy waits.
      const step = { ...e };
      if (e.y !== g.y) step.y += Math.sign(g.y - e.y);
      else step.x += Math.sign(g.x - e.x);
      if (!g.enemies.some((other) => same(other, step))) Object.assign(e, step);
    }
    collide(g, random);
  }
  if (g.status !== 'playing' || g.elapsed % 100 !== 0) return;
  for (const s of g.shots) {
    s.x += s.dx;
    s.y += s.dy;
  }
  collide(g, random);
  if (g.status !== 'playing') return;
  const input = key();
  if (input === 'f') g.turret = !g.turret;
  if (vectors[input]) {
    const [dx, dy] = vectors[input];
    if (g.turret) {
      if (g.ammo > 0 && g.shots.length < 3) {
        g.shots.push({ x: g.x + dx, y: g.y + dy * (dy > 0 ? 2 : 1), dx, dy });
        if (--g.ammo === 0) g.box = spawn(g, random, true);
      }
    } else if (onBoard({ x: g.x + dx, y: g.y + dy })) {
      g.x += dx;
      g.y += dy;
    }
  }
  if (g.box && same(g.box, g)) {
    g.box = null;
    g.ammo = 3;
  }
  collide(g, random);
}
export function advanceRun(g, dt, key = () => null, random = Math.random) {
  if (g.status !== 'playing' || !Number.isFinite(dt) || dt < 0) return;
  g.carry += dt;
  while (g.carry >= 25 - 1e-8 && g.status === 'playing') {
    g.carry -= 25;
    step(g, key, random);
  }
}
