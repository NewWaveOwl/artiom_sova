// Independent decodes let the map render even if a texture stays pending.
// The loader never needs a reference to the React tree after unmount.
export function loadMapAssets(entries, decode) {
  const images = new Map();
  const listeners = new Set();
  for (const [name, url] of entries) {
    decode(url).then(
      (image) => {
        images.set(name, image);
        for (const notify of listeners) notify(name);
      },
      () => {
        /* The flat tile or plain fog remains usable offline. */
      },
    );
  }
  return {
    images,
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
  };
}
