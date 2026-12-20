// The stamp is drawn in world coordinates. Round outwards and include the
// filtering fringe so the last translucent pixel never gets left behind.
export function revealBounds(canvas, field, centers, radius, side) {
  const scale = canvas.width / field.w;
  let left = canvas.width,
    top = canvas.height,
    right = 0,
    bottom = 0;
  for (const { x, y } of centers) {
    const u = (x - radius - field.left) * scale;
    const v = (y - radius - field.top) * scale;
    left = Math.min(left, Math.floor(u) - 1);
    top = Math.min(top, Math.floor(v) - 1);
    right = Math.max(right, Math.ceil(u + side * scale) + 1);
    bottom = Math.max(bottom, Math.ceil(v + side * scale) + 1);
  }
  left = Math.max(0, left);
  top = Math.max(0, top);
  right = Math.min(canvas.width, right);
  bottom = Math.min(canvas.height, bottom);
  if (right <= left || bottom <= top) return null;
  return { left, top, width: right - left, height: bottom - top };
}

// Pixi owns the bound texture and pixel unpack state. A newly allocated
// texture always needs the complete map, even after a missed update or GC.
export function uploadFog(source, texture, gl) {
  const canvas = source.resource;
  const { target, internalFormat, format, type } = texture;
  const patch = source.reveal;
  source.reveal = null;
  if (texture.width !== canvas.width || texture.height !== canvas.height) {
    gl.texImage2D(target, 0, internalFormat, format, type, canvas);
    texture.width = canvas.width;
    texture.height = canvas.height;
    return;
  }
  if (!patch) {
    gl.texSubImage2D(target, 0, 0, 0, format, type, canvas);
    return;
  }
  const { left, top, width, height } = patch;
  const pixels = canvas.getContext('2d').getImageData(left, top, width, height);
  gl.texSubImage2D(target, 0, left, top, format, type, pixels);
}
