const tau = Math.PI * 2;
const { sin, cos, abs, floor, round } = Math;
const wrap = (n) => n - floor(n);
const seed = (i) => wrap(sin(i * 73.61) * 1234);
function blend(day, night, n) {
  return (
    'rgb(' + day.map((v, i) => round(v + (night[i] - v) * n)).join(',') + ')'
  );
}
function disc(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  ctx.fill();
}
function band(ctx, top, bottom, colors) {
  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) =>
    gradient.addColorStop(i / (colors.length - 1), color),
  );
  ctx.fillStyle = gradient;
}

// The reflection follows the celestial body. Each row drifts by a different amount.
function water(ctx, t, w, h) {
  const night = Math.max(0, Math.min(1, 0.5 - sin(t * tau) * 2.4));
  const phase = wrap(t * 2);
  const moon = t >= 0.5 && t < 1;
  const horizon = h - Math.min(78, h * 0.15);
  const arc = Math.min(74, h * 0.13);
  const x = w * (0.15 + 0.7 * phase);
  const r = Math.min(21, arc * 0.36);
  const sky = blend([255, 226, 182], [106, 120, 169], night);
  const light = moon ? '#ecf6ff' : '#fff6c3';
  band(ctx, horizon - arc * 2, horizon, ['transparent', sky]);
  ctx.fillRect(0, horizon - arc * 2, w, arc * 2);
  for (let i = 1; i < 60; i++) {
    ctx.globalAlpha = night * (0.65 + 0.35 * sin(i + t * tau * 8));
    ctx.fillStyle = '#fff';
    ctx.fillRect(seed(i) * w, horizon - seed(i + 62) * arc * 1.35, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Let the setting body sink behind the hills while the next one rises.
  for (const lunar of [false, true]) {
    const p = wrap(t + (lunar ? 0.5 : 0) + 0.25) * 2 - 0.5;
    const y = horizon - arc * (0.24 + 0.76 * sin(p * Math.PI));
    if (y > horizon + r + 2) continue;
    ctx.save();
    ctx.translate(w * (0.15 + 0.7 * p), y);
    if (lunar) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, tau);
      ctx.moveTo(r * 1.36, -r * 0.32);
      ctx.arc(0.48 * r, -0.32 * r, 0.88 * r, 0, tau);
      ctx.clip('evenodd');
      disc(ctx, 0, 0, r, '#ecf6ff');
    } else {
      disc(ctx, 0, 0, r + 2, '#e9994b');
      disc(ctx, 0, 0, r, '#fff6c3');
    }
    ctx.restore();
  }
  // Two banks of stepped hills fade into the horizon.
  for (let j = 0; j < 2; j++) {
    ctx.fillStyle = j
      ? blend([68, 111, 119], [31, 50, 86], night)
      : blend([129, 162, 160], [64, 83, 134], night);
    for (let i = 0; i < w; i += 4) {
      const f = i / w;
      const rise =
        Math.pow(abs(2 * f - 1), 1.8) *
        arc *
        (0.64 + 0.24 * sin(f * 41 + j * 6) + 0.12 * cos(f * 88)) *
        (1 - j * 0.5);
      const hill = round(rise / 3) * 3;
      ctx.fillRect(i, horizon - hill, 4, hill + 1);
    }
  }
  band(ctx, horizon, h, [
    blend([140, 192, 205], [79, 100, 146], night),
    blend([58, 119, 146], [26, 48, 86], night),
  ]);
  ctx.fillRect(0, horizon, w, h - horizon);
  for (let i = 1; i < 200; i++) {
    ctx.globalAlpha = 0.1 + seed(i) * 0.23;
    ctx.fillStyle = i % 2 ? 'white' : '#0d3654';
    ctx.fillRect(
      w * wrap(seed(i + 5) + 0.02 * sin(t * tau * 3 + i)),
      horizon + seed(i) * (h - horizon),
      seed(i + 50) * 33 + 3,
      2,
    );
  }
  ctx.fillStyle = light;
  for (let i = 0; i < h - horizon; i += 3) {
    const shift = sin(t * tau * 9 + i * 2) * (0.18 * i + 3);
    const width = (r * 2 + i * 0.58) * (0.6 + 0.4 * cos(i * 7 + t * tau * 6));
    ctx.globalAlpha =
      (0.9 - (0.52 * i) / (h - horizon)) *
      Math.min(1, sin(phase * Math.PI) * 5);
    ctx.fillRect(x + shift - width * 0.5, horizon + i, width, 2);
    ctx.fillRect(x - shift * 2 + width * 0.7, horizon + i, 5, 2);
  }
}
function dial(ctx, t, w, h, s) {
  ctx.translate(w / 2, h / 2);
  ctx.scale(s, s * 0.65);
  ctx.strokeStyle = '#1a303cb0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 72, 0, tau);
  ctx.stroke();
  ctx.save();
  ctx.rotate(t * tau);
  ctx.beginPath();
  ctx.moveTo(-10, 15);
  ctx.lineTo(74, 0);
  ctx.lineTo(-10, -15);
  ctx.fillStyle = '#112631c9';
  ctx.fill();
  ctx.restore();
  for (let i = 0; i < 32; i++) {
    const x = 72 * cos((i * tau) / 32),
      y = 72 * sin((i * tau) / 32),
      big = i % 8 === 0;
    if (big) disc(ctx, x, y, 10, '#233e47');
    disc(
      ctx,
      x,
      y,
      big ? 6 : 2,
      i / 32 <= t ? (t < 0.5 ? '#ffe08e' : '#bcf8ff') : '#a2b6b9',
    );
  }
  disc(ctx, 72 * cos(t * tau), 72 * sin(t * tau), 6, '#fff');
}
function cloudbreak(ctx, t, w, h) {
  const phase = wrap(t * 4 + 0.5);
  const x = phase * (w + h * 0.44 + 350) - 180;
  const color = t < 0.375 || t >= 0.875 ? '255,247,216' : '190,225,255';
  ctx.fillStyle = 'rgba(25,43,67,.18)';
  ctx.fillRect(0, 0, w, h);
  ctx.transform(1, 0, -0.44, 1, x, 0);
  for (const [offset, width] of [
    [0, 94],
    [-120, 24],
    [123, 42],
    [176, 7],
  ]) {
    const beam = ctx.createLinearGradient(offset - width, 0, offset + width, 0);
    for (const [pos, a] of [
      [0, 0],
      [0.25, 0.28],
      [0.54, 0.36],
      [1, 0],
    ])
      beam.addColorStop(pos, 'rgba(' + color + ',' + a + ')');
    ctx.fillStyle = beam;
    ctx.fillRect(offset - width, 0, width * 2, h);
  }
  for (let i = 1; i < 96; i++) {
    const p = wrap(seed(i) + t * 4);
    ctx.fillStyle = 'rgba(' + color + ',' + sin(Math.PI * p) + ')';
    ctx.fillRect(seed(i + 53) * 310 - 140, h * (1 - p), 2, 2);
  }
}
function flock(ctx, t, w, h, s) {
  const u = wrap(t * 4 + 0.5),
    night = t >= 0.375 && t < 0.875;
  const x = (w + 350) * u - 135,
    y = h * (0.48 - 0.16 * sin(u * Math.PI));
  ctx.translate(x, y);
  ctx.scale(0.85 + s * 0.32, 0.85 + s * 0.32);
  for (let i = 0; i < 9; i++) {
    const row = Math.ceil(i / 2);
    const a = t * tau * 32 + i;
    const flap = sin(a) * 6;
    ctx.save();
    ctx.translate(-row * 34, (i % 2 ? -1 : 1) * row * 19 + sin(a / 2) * 3);
    for (const shadow of [true, false]) {
      ctx.save();
      if (shadow) ctx.translate(10, 68);
      ctx.fillStyle = shadow ? '#16252f55' : night ? '#211f3d' : '#fff9ee';
      ctx.strokeStyle = shadow ? 'transparent' : '#1c2a42';
      ctx.lineWidth = 1.3;
      for (const dir of [1, -1]) {
        ctx.save();
        ctx.scale(1, dir);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(0, -3);
        ctx.lineTo(-4, -11 - flap);
        ctx.lineTo(-10, -14 - flap);
        if (night) {
          ctx.lineTo(-8, -9 - flap);
          ctx.lineTo(-13, -8 - flap);
        }
        ctx.lineTo(-7, -4);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

const ideas = [water, dial, cloudbreak, null, flock];
export function drawDay(ctx, idea, t, w, h, scale) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ideas[idea](ctx, t, w, h, scale);
  ctx.restore();
}
