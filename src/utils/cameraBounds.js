// The playable map fits inside the terrain artwork with a non-interactive
// margin for edge tiles. Keep the whole view inside that margin at any aspect.
export function constrain(view, width, height) {
  const minScale = Math.max(0.58, width / 1780, height / 1080);
  const maxScale = Math.max(
    minScale,
    Math.min(2, Math.max(1.15, (height / 2 - 90) / 112)),
  );
  const scale = Math.min(maxScale, Math.max(view.scale, minScale));
  const signed = (n, max) => Math.max(-max, Math.min(n, max));
  return {
    scale,
    minScale,
    maxScale,
    left: signed(view.left, Math.min(1030, 1330 - width / (2 * scale))),
    top: signed(view.top, Math.min(600, 850 - height / (2 * scale))),
  };
}

// Coordinates are relative to the untransformed map origin. Rebase on
// each finger change so the remaining finger can immediately keep panning.
export function contactFrame(contacts) {
  const [a, b] = contacts;
  if (!b) return { ...a, span: 0 };
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    span: Math.hypot(b.x - a.x, b.y - a.y),
  };
}
export function gestureView(view, start, end, width, height) {
  const ratio = start.span > 1 ? end.span / start.span : 1;
  const scale = Math.min(
    view.maxScale,
    Math.max(view.minScale, view.scale * ratio),
  );
  return constrain(
    {
      left: view.left + start.x / view.scale - end.x / scale,
      top: view.top + start.y / view.scale - end.y / scale,
      scale,
    },
    width,
    height,
  );
}
