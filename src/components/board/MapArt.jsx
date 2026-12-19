import { createContext, useContext, useLayoutEffect, useRef } from 'react';

// The original image supplies the browser's decoded asset, accessible name
// and hit area. It remains visible until the GPU sprite has been submitted.
export const MapScene = createContext(null);

export function MapArt({
  at,
  art,
  veiled = false,
  occupied = false,
  team,
  active = false,
  ref,
  ...props
}) {
  const scene = useContext(MapScene);
  const local = useRef(null);
  const image = ref || local;
  useLayoutEffect(() => {
    if (!scene) return;
    const node = image.current;
    let release;
    const bind = () => {
      if (node.naturalWidth)
        release = scene.attach(node, {
          at,
          art,
          team,
          active,
          veiled,
          occupied,
        });
    };
    if (node.complete) bind();
    else node.addEventListener('load', bind, { once: true });
    return () => {
      node.removeEventListener('load', bind);
      release?.();
    };
  }, [scene, image, props.src, at, art, team, active, veiled, occupied]);
  return <img ref={image} {...props} />;
}
