import { useLayoutEffect } from 'react';

// All badges share one HUD measurement, then all offsets are written together.
// On phones, a pan or walk can cross many tiles before the camera comes to rest.
export function useMapLabels(
  world,
  view,
  mobile,
  active,
  side,
  tile,
  explored,
  winner,
) {
  useLayoutEffect(() => {
    const layer = world.current;
    if (!active || !layer) return;
    const viewport = layer.closest('.viewport');
    let frame, timeout;
    function measure() {
      if (viewport.dataset.dragging) return;
      const boxes = Array.from(
        viewport.querySelectorAll('.map-tools,.identity,.map-camera,.combat'),
        (control) => control.getBoundingClientRect(),
      );
      const writes = Array.from(
        layer.querySelectorAll('.beacon:not(.veiled) b,.production'),
        (node) => position(node, boxes),
      );
      for (const write of writes) write?.();
    }
    function schedule() {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      if (mobile) timeout = setTimeout(measure, 350);
      else frame = requestAnimationFrame(measure);
    }
    function settled(e) {
      if (e.target !== layer || e.propertyName !== 'transform') return;
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    schedule();
    layer.addEventListener('transitionend', settled);
    window.addEventListener('resize', schedule);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      layer.removeEventListener('transitionend', settled);
      window.removeEventListener('resize', schedule);
    };
  }, [world, view, mobile, active, side, tile, explored, winner]);
}

function position(node, boxes) {
  const horizontal = node.classList.contains('production');
  const boxLabel = node.getBoundingClientRect();
  if (!boxLabel.height || !node.offsetHeight) return;
  const scale = boxLabel.height / node.offsetHeight;
  const offset =
    (parseFloat(node.style.getPropertyValue('--avoid')) || 0) * scale;
  const xOffset =
    (parseFloat(node.style.getPropertyValue('--avoid-x')) || 0) * scale;
  const r = {
    left: boxLabel.left - xOffset,
    right: boxLabel.right - xOffset,
    top: boxLabel.top - offset,
    bottom: boxLabel.bottom - offset,
  };
  let shift = 0,
    dx = 0;
  for (const box of boxes) {
    if (
      r.left < box.right + 4 &&
      r.right > box.left - 4 &&
      r.top < box.bottom + 4 &&
      r.bottom > box.top - 4
    ) {
      shift =
        box.top < innerHeight / 2
          ? box.bottom + 6 - r.top
          : box.top - 6 - r.bottom;
      if (horizontal) {
        const side =
          box.left < innerWidth / 2
            ? box.right + 6 - r.left
            : box.left - 6 - r.right;
        if (Math.abs(side) < Math.abs(shift)) {
          dx = side;
          shift = 0;
        }
      }
      break;
    }
  }
  return () => {
    if (horizontal && dx !== xOffset)
      node.style.setProperty('--avoid-x', dx / scale + 'px');
    if (shift !== offset)
      node.style.setProperty('--avoid', shift / scale + 'px');
  };
}
