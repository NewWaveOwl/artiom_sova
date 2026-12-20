import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { mapRenderer } from './mapView';

// During migration the desktop SVG map is unchanged. Both renderers can be
// selected on the same device with ?renderer=classic or ?renderer=pixi.
export function usePixiBoard(mobile, world, camera, paused, briefing) {
  const canvas = useRef(null);
  const [scene, setScene] = useState(null);
  const [failed, setFailed] = useState(false);
  const [choice] = useState(() =>
    typeof window === 'undefined'
      ? null
      : new URLSearchParams(window.location.search).get('renderer'),
  );
  const enabled = !failed && mapRenderer(mobile, choice);
  const surfaces = useRef(new Map());
  const gpu = camera.gpu;
  const fallback = useCallback((error) => {
    console.warn('Using the original New Dawn map.', error);
    setFailed(true);
  }, []);
  const upload = useCallback(
    (kind, source, rect, reveal) => {
      if (!source) {
        surfaces.current.clear();
        return;
      }
      surfaces.current.set(kind, [source, rect]);
      try {
        gpu.current?.surface(kind, source, rect, reveal);
      } catch (error) {
        fallback(error);
      }
    },
    [gpu, fallback],
  );
  useLayoutEffect(() => {
    if (!enabled) return;
    const node = canvas.current;
    let disposed = false,
      instance;
    const fail = (error) => {
      if (!disposed) fallback(error);
    };
    node.addEventListener('webglcontextlost', fail);
    async function start() {
      try {
        const { createScene } = await import('./pixiScene');
        if (disposed) return;
        instance = await createScene(
          node,
          world.current,
          fail,
          mobile && choice !== 'pixi',
        );
        if (disposed) {
          instance.destroy();
          return;
        }
        for (const [kind, args] of surfaces.current)
          instance.surface(kind, ...args);
        gpu.current = instance;
        setScene(instance);
      } catch (error) {
        fail(error);
      }
    }
    start();
    return () => {
      disposed = true;
      node.removeEventListener('webglcontextlost', fail);
      gpu.current = null;
      instance?.destroy();
      setScene(null);
    };
  }, [enabled, world, gpu, fallback, mobile, choice]);
  useLayoutEffect(() => {
    scene?.pause(paused);
  }, [scene, paused]);
  useLayoutEffect(() => {
    scene?.sync();
  }, [scene, camera.style.transform, briefing]);
  return { enabled, canvas, scene: enabled ? scene : null, upload, fallback };
}
