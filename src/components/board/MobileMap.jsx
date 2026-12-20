import { memo, useLayoutEffect, useRef, useState } from 'react';
import {
  cell,
  center,
  frontier,
  hex,
  terrain,
  terrainIds,
} from '../../utils/hexCoordinates';
import Terrain, {
  field,
  marshes,
  rim,
  silhouette,
  summit,
  terrainProps,
  textures,
} from './Terrain';
import artwork from '../../assets/game/ArtworkMap2.png?url';
import mist from '../../assets/game/smoke_09.png?url';
import smoke from '../../assets/game/smoke_02.png?url';

import { loadMapAssets } from './mapAssets';
import { revealBounds } from './fogUpload';
import { compactScreen } from '../../utils/useCompactScreen';

const { style, width, height } = terrainProps(field);
const size = { ...style, width, height };
const tileUrl = (kind) => textures['../../assets/game/tile_' + kind + '.png'];
const kinds = new Set([...frontier.values(), 'swamp', 'frozendesert']);
const board = [...terrainIds].map(cell).join('');

function image(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

function loadAssets(land) {
  return loadMapAssets(
    [
      ['land', artwork],
      ['cloud', mist],
      ['haze', smoke],
      ...[...kinds].map((kind) => [kind, tileUrl(kind)]),
    ],
    (url) => (url === artwork && land ? land : image(url)),
  );
}
let preloaded;
export function warmMap() {
  // Reuse the same decode for the entry screen and the phone canvas. The
  // optional textures always load independently of the entry transition.
  const land = image(artwork);
  if (compactScreen()) preloaded ??= loadAssets(land);
  return land;
}

// Keep both layers under 2.1 million pixels combined, even on high-DPR phones.
// Zoom and drag move the finished surfaces without changing their resolution.
const landScale = 0.7;
const fogScale = 0.3;
function surface(canvas, options) {
  const ctx = canvas.getContext('2d', options);
  if (!ctx) throw new Error('Canvas unavailable');
  const scale = canvas.width / field.w;
  ctx.setTransform(scale, 0, 0, scale, -field.left * scale, -field.top * scale);
  return ctx;
}
function paintLand(canvas, art, tiles) {
  const ctx = surface(canvas);
  ctx.clearRect(field.left, field.top, field.w, field.h);
  const edge = new Path2D(rim),
    core = new Path2D(silhouette);
  function shadow(path) {
    ctx.save();
    ctx.translate(0, 9);
    ctx.fillStyle = '#36565c';
    ctx.fill(path);
    ctx.restore();
  }
  function place(kind, { x, y }) {
    if (!tiles.has(kind)) return;
    ctx.drawImage(
      tiles.get(kind),
      x - hex.width / 2,
      y - hex.width / 2,
      hex.width,
      hex.width,
    );
  }
  shadow(edge);
  ctx.fillStyle = '#526a5b';
  ctx.fill(edge);
  ctx.imageSmoothingEnabled = false;
  for (const [id, kind] of frontier) place(kind, center(id));
  ctx.strokeStyle = 'rgba(23,51,65,.46)';
  ctx.stroke(edge);
  shadow(core);
  ctx.save();
  ctx.clip(core);
  if (art) ctx.drawImage(art, terrain.x - 842, terrain.y - 595, 1720, 1110);
  else {
    // A usable grid while the main artwork streams in.
    ctx.fillStyle = '#869f7c';
    ctx.fill(core);
    ctx.strokeStyle = '#58765e';
    ctx.stroke(core);
  }
  place('frozendesert', summit);
  for (const id of marshes) {
    const path = new Path2D(cell(id));
    const { x, y } = center(id);
    ctx.fillStyle = '#385333';
    ctx.fill(path);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2);
    place('swamp', { x: 0, y: 0 });
    ctx.restore();
    ctx.strokeStyle = '#192f34';
    ctx.lineWidth = 1.5;
    ctx.stroke(path);
  }
  ctx.restore();
}

// Feather one hex once. Restoring a well-explored map then only costs one
// small bitmap copy per tile instead of eight strokes over the entire map.
function revealStamp() {
  const stamp = document.createElement('canvas');
  const radius = 96;
  stamp.width = stamp.height = Math.ceil(2 * radius * fogScale);
  const ctx = stamp.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.scale(fogScale, fogScale);
  ctx.translate(radius - terrain.x, radius - terrain.y);
  const path = new Path2D(cell('0,0'));
  ctx.lineJoin = 'round';
  for (let n = 8; n > 0; n--) {
    ctx.lineWidth = n * 10;
    ctx.globalAlpha = 1 / n;
    ctx.stroke(path);
  }
  ctx.fill(path);
  return { stamp, radius };
}

function fogPainter(canvas, cloud, haze) {
  // Keep the mutable mask CPU-backed. Reading a small patch must not wait
  // for GPU rendering of the entire canvas on each step.
  const ctx = surface(canvas, { willReadFrequently: true });
  const bounds = new Path2D(board);
  const { stamp, radius } = revealStamp();
  let known;
  function fill() {
    // Release the old clip when resetting or when a late cloud image arrives.
    // A restore on a new context with no saved state is a no-op.
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ddeae6';
    ctx.fillRect(field.left, field.top, field.w, field.h);
    function repeat(img, w, h, alpha) {
      if (!img) return;
      ctx.globalAlpha = alpha;
      for (
        let x = Math.floor(field.left / w) * w;
        x < field.left + field.w;
        x += w
      )
        for (
          let y = Math.floor(field.top / h) * h;
          y < field.top + field.h;
          y += h
        )
          ctx.drawImage(img, x, y, w, h);
    }
    repeat(cloud, 570, 480, 0.75);
    repeat(haze, 415, 400, 0.6);
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.clip(bounds);
    ctx.globalCompositeOperation = 'destination-out';
    known = new Set();
  }
  return (explored) => {
    const reset = !known || known.size > explored.size;
    if (reset) fill();
    else if (known.size === explored.size) return null;
    const centers = [];
    const side = stamp.width / fogScale;
    for (const id of explored) {
      if (known.has(id)) continue;
      const position = center(id);
      centers.push(position);
      const { x, y } = position;
      ctx.drawImage(stamp, x - radius, y - radius, side, side);
      known.add(id);
    }
    return reset ? 'full' : revealBounds(canvas, field, centers, radius, side);
  };
}
function MobileMap({ land, explored, upload, fallbackRenderer }) {
  const fog = useRef(null);
  const [paint, setPaint] = useState(null);
  const [failed, fail] = useState(false);
  useLayoutEffect(() => {
    if (failed) return;
    let disposed = false;
    const surfaces = [land.current, fog.current];
    // Under memory pressure a restored context can immediately be lost again.
    // Fall back once rather than decoding all the textures in a retry loop.
    function fallback() {
      if (disposed) return;
      disposed = true;
      fallbackRenderer?.('Map texture unavailable');
      setPaint(null);
      fail(true);
    }
    for (const node of surfaces) node.addEventListener('contextlost', fallback);
    const assets = preloaded ?? loadAssets();
    preloaded = null;
    const { images } = assets;
    let frame,
      timer,
      landDirty = true,
      fogDirty = true;
    function render() {
      if (disposed) return;
      try {
        if (landDirty) {
          paintLand(land.current, images.get('land'), images);
          upload?.('land', land.current, size);
        }
        if (fogDirty) {
          const update = fogPainter(
            fog.current,
            images.get('cloud'),
            images.get('haze'),
          );
          setPaint(() => update);
        }
        landDirty = fogDirty = false;
      } catch {
        fallback();
      }
    }
    const unsubscribe = assets.subscribe((name) => {
      if (name === 'cloud' || name === 'haze') fogDirty = true;
      else landDirty = true;
      // Coalesce a burst of small files, keeping the first paint independent.
      clearTimeout(timer);
      timer = setTimeout(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(render);
      }, 60);
    });
    render();
    return () => {
      upload?.('land', null);
      unsubscribe();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      disposed = true;
      for (const node of surfaces) {
        node.removeEventListener('contextlost', fallback);
        // Explicitly release detached canvas buffers on reset and rotation.
        queueMicrotask(() => {
          if (!node.isConnected) node.width = node.height = 0;
        });
      }
    };
  }, [failed, land, upload, fallbackRenderer]);
  useLayoutEffect(() => {
    if (!paint) return;
    try {
      const change = paint(explored);
      if (change)
        upload?.('fog', fog.current, size, change === 'full' ? null : change);
    } catch {
      fallbackRenderer?.('Fog texture unavailable');
      setPaint(null);
      fail(true);
    }
  }, [paint, explored, upload, fallbackRenderer]);
  if (failed)
    return (
      <>
        <Terrain />
        <svg className="fog" aria-hidden="true" {...terrainProps(field)}>
          <path
            fill="#ddeae6"
            fillRule="evenodd"
            d={
              `M${field.left} ${field.top}h${field.w}v${field.h}h-${field.w}Z` +
              [...explored].map(cell).join('')
            }
          />
        </svg>
      </>
    );
  return (
    <>
      <canvas
        ref={land}
        className="map-land"
        hidden={!paint}
        role="img"
        aria-label="New Dawn terrain"
        style={size}
        width={field.w * landScale}
        height={field.h * landScale}
      />
      <canvas
        ref={fog}
        className="map-fog"
        aria-hidden="true"
        style={size}
        width={field.w * fogScale}
        height={field.h * fogScale}
      />
    </>
  );
}
// Discoveries are monotonic within a round. Camera and combat updates
// should never make the backdrop render again.
export default memo(
  MobileMap,
  (a, b) =>
    a.land === b.land &&
    a.explored.size === b.explored.size &&
    a.upload === b.upload &&
    a.fallbackRenderer === b.fallbackRenderer,
);
