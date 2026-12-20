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

// Sample only consecutive animation frames during a walk. Pauses between
// steps, tab switches and individual loading hitches aren't slow rendering.
export function walkMonitor() {
  let last = null;
  let wasWalking = false;
  let slowMs = 0;
  return (now, walking) => {
    if (last !== null && now - last > 1000) slowMs = 0;
    const elapsed = walking && wasWalking ? now - last : 0;
    last = now;
    wasWalking = walking;
    if (elapsed <= 0 || elapsed > 1000) return false;
    // Fall back after sustained rendering below ~22 fps. Cap each sample
    // so a single long task cannot cause a renderer switch.
    const change = elapsed > 45 ? Math.min(elapsed, 200) : -elapsed;
    slowMs = Math.max(0, slowMs + change);
    return slowMs >= 1500;
  };
}
