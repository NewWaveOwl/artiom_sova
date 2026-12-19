import { useEffect } from 'react';
import { previewName, nearestPreview } from '../../utils/vaultPreview.js';

const images = import.meta.glob('../../assets/compact/vaults/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
export function thumb(file) {
  return images['../../assets/compact/vaults/' + previewName(file)];
}
export function useWarmVault(enabled, vaults, tile, goal, mobile) {
  const file = enabled && nearestPreview(vaults, tile, goal, mobile);
  useEffect(() => {
    if (!file || navigator.connection?.saveData) return;
    const src = thumb(file);
    if (!src) return;
    // Keep just the approaching project's cover decoded. Never warm the
    // original, a video stream or a demo module on incidental map movement.
    let img;
    function warm() {
      img = new Image();
      img.fetchPriority = 'low';
      img.decoding = 'async';
      img.src = src;
      img.decode?.().catch(() => {});
    }
    const idle = typeof window.requestIdleCallback === 'function';
    const job = idle
      ? window.requestIdleCallback(warm, { timeout: 300 })
      : setTimeout(warm, 90);
    return () => {
      if (idle) window.cancelIdleCallback(job);
      else clearTimeout(job);
      img = null;
    };
  }, [file]);
}
