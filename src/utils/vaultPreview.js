import { distance } from './hexCoordinates.js';
export const previewName = (file) => file.replace(/\.[^.]+$/, '.webp');

export function nearestPreview(vaults, tile, goal, mobile) {
  let best,
    nearest = Infinity;
  for (const v of vaults) {
    const steps = distance(tile, v.id);
    if (steps > 2 || steps > nearest || (steps === nearest && v.id !== goal))
      continue;
    nearest = steps;
    best = v;
  }
  // RND opens on the planner. Its Android gallery is initially collapsed.
  if (best?.number === 3)
    return mobile ? 'TransitPhone.png' : 'TransitDesktop.png';
  return best?.images[0];
}
