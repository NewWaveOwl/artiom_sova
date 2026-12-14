import { useRef, useState, useEffect } from 'react';
import { point } from '../../utils/hexCoordinates';

export default function useCamera(paused) {
  const [view, setView] = useState({ left: 0, top: 0, scale: 1 });
  const drag = useRef(null);
  const clamp = (x, max) => Math.min(max, Math.max(-max, x));
  function center(id) {
    setView((v) => ({ ...v, ...point(id) }));
  }
  function zoom(factor) {
    setView((v) => ({
      ...v,
      scale: Math.max(
        0.62,
        Math.min(
          innerHeight < 530 ? 1.15 : Math.min(2, (innerHeight / 2 - 100) / 112),
          v.scale * factor,
        ),
      ),
    }));
  }
  function pan(x, y) {
    setView((v) => ({
      ...v,
      left: clamp(v.left + x / v.scale, 760),
      top: clamp(v.top + y / v.scale, 600),
    }));
  }
  useEffect(() => {
    if (paused) return;
    function key(e) {
      if (e.ctrlKey || e.metaKey || document.querySelector('dialog[open]'))
        return;
      const delta = {
        ArrowRight: [70, 0],
        ArrowLeft: [-70, 0],
        ArrowUp: [0, -70],
        ArrowDown: [0, 70],
      }[e.key];
      if (delta) {
        e.preventDefault();
        pan(...delta);
      }
      if (e.key === '+' || e.key === '=') zoom(1.15);
      if (e.key === '-') zoom(0.87);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [paused]);
  const { left, top, scale } = view;
  return {
    center,
    zoom,
    scale,
    style: {
      transform:
        'scale(' + scale + ') translate(' + -left + 'px,' + -top + 'px)',
      '--inverse': 1 / scale,
      '--zoom': scale,
    },
    events: {
      onWheel: (e) => zoom(e.deltaY > 0 ? 0.91 : 1.1),
      onPointerDown(e) {
        drag.current = null;
        if (!e.isPrimary || e.target.closest('button,a,dialog')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY };
      },
      onPointerMove(e) {
        if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId))
          return;
        pan(drag.current.x - e.clientX, drag.current.y - e.clientY);
        drag.current = { x: e.clientX, y: e.clientY };
      },
      onLostPointerCapture() {
        drag.current = null;
      },
    },
  };
}
