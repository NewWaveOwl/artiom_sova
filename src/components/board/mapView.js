// The backing buffer tracks the visible viewport, never the zoomed world.
export function pixelRatio(width, height, dpr) {
  return Math.min(
    dpr || 1,
    1.5,
    Math.sqrt(2100000 / (width * height)),
    4096 / Math.max(width, height),
  );
}

export function project(view, x, y) {
  return {
    x: x - view.left * view.scale,
    y: y - view.top * view.scale,
    scale: view.scale,
  };
}

export function inFrame(pose, width, height, x, y, pad = 128) {
  const left = pose.x + x * pose.scale,
    top = pose.y + y * pose.scale,
    margin = pad * pose.scale;
  return (
    left >= -margin &&
    top >= -margin &&
    left <= width + margin &&
    top <= height + margin
  );
}

export function mapRenderer(mobile, choice) {
  if (choice === 'classic') return false;
  return mobile || choice === 'pixi';
}
