import { cell, center } from '../../utils/hexCoordinates.js';

export function extent(known) {
  const positions = [...known].map(center);
  if (!positions.length) positions.push(center('0,0'));
  const xs = positions.map((p) => p.x),
    ys = positions.map((p) => p.y);
  const left = Math.min(...xs) - 75,
    top = Math.min(...ys) - 72;
  return {
    left,
    top,
    w: Math.max(...xs) + 75 - left,
    h: Math.max(...ys) + 72 - top,
  };
}

// The terrain canvas spans the whole field in source coordinates, independent
// of camera position, device pixel ratio and the PixiJS drawing buffer.
export function atlasPreview(known, bounds, field) {
  const scale = Math.min(1, 768 / bounds.w, 512 / bounds.h);
  const width = Math.round(bounds.w * scale);
  const height = Math.round(bounds.h * scale);
  const x = width / bounds.w,
    y = height / bounds.h;
  return {
    width,
    height,
    mask: [...known].map(cell).join(''),
    transform: [x, 0, 0, y, -bounds.left * x, -bounds.top * y],
    destination: [field.left, field.top, field.w, field.h],
  };
}
