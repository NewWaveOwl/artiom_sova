import { constrain, contactFrame, gestureView } from '../../utils/cameraBounds';
import { useRef, useState, useEffect, useCallback } from 'react';
import { point } from '../../utils/hexCoordinates';
import { briefingView } from './battleGuide';
import { drawArea } from '../../utils/drawArea';

const fit = (view) => constrain(view, window.innerWidth, window.innerHeight);
const transform = ({ left, top, scale }) =>
  'translate(' +
  -left * scale +
  'px,' +
  -top * scale +
  'px) scale(' +
  scale +
  ')';

// Move the two camera layers directly. Only remount distant pieces after
// a large pan or zoom, never on every touchmove.
function paint(g) {
  const { current } = g;
  for (const layer of g.layers) {
    layer.style.transform = transform(current);
    // Only the fixed-size controls need inverse scaling during a pinch.
    // Leave world labels alone until the next bounds update or release.
    if (
      layer.classList.contains('action-layer') &&
      current.scale !== g.paintedScale
    ) {
      layer.style.setProperty('--inverse', 1 / current.scale);
      layer.style.setProperty('--zoom', current.scale);
    }
  }
  g.paintedScale = current.scale;
  g.gpu.current?.move(current);
  if (g.area.refresh(current)) {
    g.area = drawArea(current, g.width, g.height);
    g.update(current);
  }
  g.frame = null;
}
function rebase(g) {
  g.start = contactFrame(g.contacts.values());
  g.base = g.current;
}

export default function useCamera(paused, onTap, briefingTile) {
  const [view, setView] = useState(() => fit({ left: 0, top: 0, scale: 0.87 }));
  const gesture = useRef(null),
    suppressClick = useRef(false);
  const gpu = useRef(null);
  const center = useCallback((id) => {
    if (!gesture.current?.moving) setView((v) => fit({ ...v, ...point(id) }));
  }, []);
  const frameRoute = useCallback((from, to) => {
    const a = point(from),
      b = point(to);
    setView((v) =>
      fit({
        ...v,
        left: (a.left + b.left) / 2,
        top: (a.top + b.top) / 2,
        scale: Math.min(
          0.98,
          // Keep the flag and its cue below the header on short phones.
          Math.max(0.7, (innerHeight - 156) / (Math.abs(a.top - b.top) + 112)),
          (innerWidth - 170) / Math.max(1, Math.abs(a.left - b.left)),
        ),
      }),
    );
  }, []);
  function zoom(factor) {
    setView((v) => fit({ ...v, scale: v.scale * factor }));
  }
  function pan(x, y) {
    setView((v) =>
      fit({ ...v, left: v.left + x / v.scale, top: v.top + y / v.scale }),
    );
  }
  const finish = useCallback(() => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    if (g.frame !== null) cancelAnimationFrame(g.frame);
    if (g.moving) {
      paint(g);
      setView(g.current);
      delete g.root.dataset.dragging;
    }
  }, []);
  useEffect(() => {
    const resize = () => {
      finish();
      setView((v) => fit(v));
    };
    window.addEventListener('resize', resize);
    window.addEventListener('blur', finish);
    window.addEventListener('pagehide', finish);
    document.addEventListener('visibilitychange', finish);
    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('blur', finish);
      window.removeEventListener('pagehide', finish);
      document.removeEventListener('visibilitychange', finish);
      if (gesture.current?.frame != null)
        cancelAnimationFrame(gesture.current.frame);
    };
  }, [finish]);
  useEffect(() => {
    if (paused) {
      finish();
      return;
    }
    function key(e) {
      if (e.ctrlKey || e.metaKey || document.querySelector('dialog:modal'))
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
  }, [paused, finish]);
  function contact(g, e) {
    return { x: e.clientX - g.x, y: e.clientY - g.y };
  }
  function capture(root, id) {
    // A touch can already have been cancelled by the OS by the time React
    // handles it. Discard the interrupted gesture instead of trapping input.
    try {
      if (!root.hasPointerCapture(id)) root.setPointerCapture(id);
      return true;
    } catch (error) {
      if (error.name !== 'NotFoundError') throw error;
      finish();
      return false;
    }
  }
  function down(e) {
    if (paused || e.button !== 0) return;
    // A browser interruption can swallow pointerup. A fresh primary contact
    // must never inherit the previous pinch or stay stuck in drag mode.
    if (e.isPrimary && gesture.current) finish();
    const root = e.currentTarget;
    if (!gesture.current) suppressClick.current = false;
    const button = e.target.closest('button');
    if (
      (button && !button.closest('.world,.vault-cue')) ||
      e.target.closest(
        '.map-tools,.map-camera,.combat,.map-actions,.mobile-bar',
      )
    )
      return;
    if (!gesture.current) {
      const layers = root.querySelectorAll(
        ':scope > .world, :scope > .action-layer',
      );
      gesture.current = {
        root,
        gpu,
        layers,
        contacts: new Map(),
        frame: null,
        current: view,
        area,
        update: setView,
        paintedScale: view.scale,
        moving: false,
        width: innerWidth,
        height: innerHeight,
        x: layers[0].offsetLeft,
        y: layers[0].offsetTop,
        button,
      };
    }
    const g = gesture.current;
    g.contacts.set(e.pointerId, contact(g, e));
    rebase(g);
    if (!button && !capture(root, e.pointerId)) return;
    if (g.contacts.size > 1) {
      g.moving = true;
      suppressClick.current = true;
    }
  }
  function drag(e) {
    const g = gesture.current;
    if (!g?.contacts.has(e.pointerId)) return;
    g.contacts.set(e.pointerId, contact(g, e));
    const end = contactFrame(g.contacts.values());
    if (!g.moving && Math.hypot(end.x - g.start.x, end.y - g.start.y) < 6)
      return;
    g.moving = true;
    suppressClick.current = true;
    if (!capture(g.root, e.pointerId)) return;
    if (!g.root.dataset.dragging) g.root.dataset.dragging = 'true';
    g.current = gestureView(g.base, g.start, end, g.width, g.height);
    if (g.frame === null) {
      // A simultaneous walk or attack can use this camera frame too.
      g.gpu.current?.cancelFrame();
      g.frame = requestAnimationFrame(() => paint(g));
    }
  }
  function end(e) {
    const g = gesture.current;
    if (!g?.contacts.has(e.pointerId)) return;
    if (
      e.type === 'lostpointercapture' &&
      g.root.hasPointerCapture(e.pointerId)
    )
      return;
    if (e.type === 'pointercancel' || e.type === 'lostpointercapture') {
      finish();
      return;
    }
    const p = contact(g, e);
    g.contacts.delete(e.pointerId);
    if (g.contacts.size) {
      rebase(g);
      return;
    }
    finish();
    if (
      e.type === 'pointerup' &&
      !g.moving &&
      !g.button &&
      Math.hypot(p.x - g.start.x, p.y - g.start.y) < 6
    )
      onTap(e);
  }
  // Keep the player's camera intact while the tutorial pans between targets.
  const shown = briefingTile
    ? briefingView(briefingTile, innerWidth, innerHeight)
    : view;
  const area = drawArea(shown, innerWidth, innerHeight);
  return {
    gpu,
    visible: area.contains,
    center,
    headquarters(id, mobile) {
      const target = point(id);
      const beside = mobile && innerHeight <= 520;
      const scale = mobile ? 1 : Math.max(1.26, innerWidth / 990);
      const offset = mobile
        ? beside
          ? Math.min(210, innerWidth * 0.27)
          : 0
        : innerWidth < 1050
          ? 190
          : 100;
      setView(
        fit({
          ...target,
          scale,
          top: beside ? -35 : mobile ? Math.min(120, innerHeight * 0.14) : 0,
          left: target.left + offset / scale,
        }),
      );
    },
    frameRoute,
    zoom,
    atMin: view.scale <= view.minScale,
    atMax: view.scale >= view.maxScale,
    scale: view.scale,
    style: {
      transform: transform(shown),
      '--inverse': 1 / shown.scale,
      '--zoom': shown.scale,
    },
    events: {
      onWheel: (e) => {
        if (!paused) zoom(e.deltaY > 0 ? 0.91 : 1.1);
      },
      onPointerDown: down,
      onPointerMove: drag,
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClickCapture(e) {
        if (
          suppressClick.current &&
          e.detail &&
          e.target.closest('.world,.vault-cue')
        ) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      onDragStart(e) {
        e.preventDefault();
      },
    },
  };
}
