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
