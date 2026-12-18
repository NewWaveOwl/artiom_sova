import { constrain } from '../../utils/cameraBounds';
import { useRef, useState, useEffect } from 'react';
import { point } from '../../utils/hexCoordinates';

const fit = (view) => constrain(view, window.innerWidth, window.innerHeight);
export default function useCamera(paused) {
  const [view, setView] = useState(() => fit({ left: 0, top: 0, scale: 0.87 }));
  const drag = useRef(null);
  function center(id) {
    setView((v) => fit({ ...v, ...point(id) }));
  }
  function zoom(factor) {
    setView((v) => fit({ ...v, scale: v.scale * factor }));
  }
  function pan(x, y) {
    setView((v) =>
      fit({ ...v, left: v.left + x / v.scale, top: v.top + y / v.scale }),
    );
  }
  useEffect(() => {
    const resize = () => setView((v) => fit(v));
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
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
    atMin: scale <= view.minScale,
    atMax: scale >= view.maxScale,
    scale,
    style: {
      transform:
        'translate(' +
        -left * scale +
        'px,' +
        -top * scale +
        'px) scale(' +
        scale +
        ')',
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
