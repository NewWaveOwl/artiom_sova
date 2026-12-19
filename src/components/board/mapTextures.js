// Bake the small, fixed artwork variants once. This keeps the alpha fade at
// the fog line and the stepped team plates out of per-frame CSS filters.
const lilac = '#e8e1f6';
const colors = { Blue: ['#b4ddff', '#134fc5'], Red: ['#ffbeb4', '#b52930'] };

function plate(ctx, width, height, bottom, fill) {
  ctx.save();
  ctx.translate(-width / 2, bottom - height);
  ctx.scale(width / 100, height / 100);
  const path = new Path2D(
    'M18 0H82V10H88V20H94V32H100V68H94V80H88V90H82V100H18V90H12V80H6V68H0V32H6V20H12V10H18Z',
  );
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.restore();
}
function halo(ctx, heal) {
  ctx.save();
  ctx.translate(0, heal ? -45 : -35);
  ctx.scale(heal ? 74 : 52, 39);
  const radial = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  radial.addColorStop(0, heal ? '#bbf7ff99' : '#ffe8a79c');
  // Fade the lamp's own color to zero alpha so the mist stays light.
  radial.addColorStop(1, heal ? '#bbf7ff00' : '#ffe8a700');
  ctx.fillStyle = radial;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function textureKey(img, { art, team, active, veiled }) {
  return [art, team, active, veiled, img.src].join('|');
}

export function makeArt(img, { art, team, active, veiled }) {
  // Every sprite has the same tile-relative origin (80, 104).
  const bitmap = document.createElement('canvas');
  bitmap.width = 160;
  bitmap.height = 160;
  const ctx = bitmap.getContext('2d');
  ctx.translate(80, 104);
  ctx.imageSmoothingEnabled = false;
  const [base, faction] = colors[team] || [lilac, '#ffbd24'];
  let w = 114,
    h = 114,
    top = -70;
  if (art === 'unit') {
    w = h = active ? 96 : 80;
    top = active ? -84 : -71;
    if (active) plate(ctx, 76, 22, 14, '#ffcb48');
    plate(ctx, active ? 64 : 54, active ? 14 : 16, active ? 10 : 11, base);
  } else if (art === 'troop') {
    w = h = 76;
    top = -66;
    plate(ctx, 64, 18, 12, base);
    plate(ctx, 64, 10, 8, faction);
  } else if (art === 'hq') {
    w = h = 116;
    top = -72;
  } else if (art === 'flag' || art === 'ring') {
    w = art === 'flag' ? 60 : 52;
    h = (w * img.naturalHeight) / img.naturalWidth;
    top = -h / 2 - (art === 'flag' ? (veiled ? 16 : 20) : 0);
  }
  ctx.drawImage(img, -w / 2, top, w, h);
  if (veiled) {
    const fade = ctx.createLinearGradient(0, top, 0, top + h);
    fade.addColorStop(0.15, 'black');
    fade.addColorStop(0.35, '#000c');
    fade.addColorStop(0.64, 'transparent');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(-80, -104, 160, 160);
  }
  if (art === 'flag' || art === 'heal') {
    ctx.globalCompositeOperation = 'destination-over';
    halo(ctx, art === 'heal');
  }
  return bitmap;
}

export function tintStamp(healing) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  const path = new Path2D('M1.6 56L32.8 2H95.2L126.4 56L95.2 110H32.8Z');
  ctx.fillStyle = healing ? '#39d5792b' : '#249cff26';
  ctx.fill(path);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = healing ? '#073d2475' : '#123f7675';
  ctx.lineWidth = 1.7;
  ctx.stroke(path);
  return canvas;
}
