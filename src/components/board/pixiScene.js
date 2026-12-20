import {
  WebGLRenderer,
  Container,
  Sprite,
  Texture,
  CanvasSource,
  extensions,
  ExtensionType,
} from 'pixi.js';
import { uploadFog } from './fogUpload';
import { point } from '../../utils/hexCoordinates';
import { inFrame, pixelRatio, project, walkMonitor } from './mapView';
import { textureKey, makeArt, tintStamp } from './mapTextures';

const order = { ring: 2, flag: 3, site: 4, heal: 4, hq: 5, troop: 6, unit: 7 };

extensions.add({
  extension: { type: ExtensionType.TextureUploaderWebGL, name: 'mapFog' },
  upload: uploadFog,
});

export async function createScene(canvas, world, fail, monitorWalks) {
  const root = world.parentElement;
  const renderer = new WebGLRenderer();
  const width = root.clientWidth,
    height = root.clientHeight;
  await renderer.init({
    canvas,
    width,
    height,
    resolution: pixelRatio(width, height, devicePixelRatio),
    backgroundAlpha: 0,
    antialias: false,
    autoDensity: false,
    skipExtensionImports: true,
  });
  const stage = new Container();
  const layers = Array.from({ length: 8 }, () =>
    stage.addChild(new Container()),
  );
  const textures = new Map(),
    pieces = new Map(),
    pending = new Set(),
    moving = new Map();
  let frame = null,
    disposed = false,
    paused = false,
    following = false;
  let originX = world.offsetLeft,
    originY = world.offsetTop;
  let pose;
  let land, fog;
  const lastAt = new WeakMap();
  const slowWalk = walkMonitor();
  function texture(key, build, pixel = false) {
    if (!textures.has(key)) {
      const source = new CanvasSource({
        resource: build(),
        scaleMode: pixel ? 'nearest' : 'linear',
        autoGenerateMipmaps: false,
      });
      textures.set(key, new Texture({ source }));
    }
    return textures.get(key);
  }
  function request() {
    if (!disposed && !paused && frame === null)
      frame = requestAnimationFrame(render);
  }
  function cancelFrame() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  }
  function syncCamera() {
    // Only interpolate scripted CSS pans here. Finger movement supplies
    // the pose directly and never needs a style or layout measurement.
    const m = new DOMMatrixReadOnly(getComputedStyle(world).transform);
    pose = { x: originX + m.e, y: originY + m.f, scale: m.a };
  }
  function paint(now) {
    if (!land || !fog || disposed || paused) return;
    if (!pose || following) syncCamera();
    stage.position.set(pose.x, pose.y);
    stage.scale.set(pose.scale);
    const { width, height } = renderer.screen;
    const briefing = !!root.dataset.briefing;
    for (const [img, piece] of pieces) {
      const { sprite, x, y, alpha, dimmable } = piece;
      const until = moving.get(img);
      if (until !== undefined) {
        if (until > now) {
          // Follow the same WAAPI steps as the health meter and hit target.
          const at = new DOMMatrixReadOnly(
            getComputedStyle(img.parentElement).transform,
          );
          const style = getComputedStyle(img);
          const bob = new DOMMatrixReadOnly(style.transform);
          const [dx, dy] = style.translate.split(' ').map(parseFloat);
          sprite.position.set(
            at.e + bob.e + (dx || 0),
            at.f + bob.f + (dy || 0),
          );
          sprite.rotation = Math.atan2(bob.b, bob.a);
        } else {
          sprite.position.set(x, y);
          sprite.rotation = 0;
          moving.delete(img);
        }
      }
      sprite.visible = inFrame(pose, width, height, sprite.x, sprite.y);
      sprite.alpha = dimmable && briefing ? 0.52 : alpha;
    }
    renderer.render(stage);
    if (canvas.hidden) {
      canvas.hidden = false;
      root.dataset.renderer = 'pixi';
    }
    for (const img of pending) img.setAttribute('data-drawn', '');
    pending.clear();
    if (following || moving.size) request();
  }
  function render(now) {
    frame = null;
    try {
      paint(now);
      if (
        monitorWalks &&
        slowWalk(now, moving.size > 0 && !root.dataset.dragging)
      ) {
        cancelFrame();
        fail('Sustained slow animation during movement');
      }
    } catch (error) {
      fail(error);
    }
  }
  function transition(e) {
    if (e.target !== world || e.propertyName !== 'transform') return;
    following = e.type === 'transitionrun';
    pose = null;
    request();
  }
  function resize() {
    const w = root.clientWidth,
      h = root.clientHeight;
    if (disposed || !w || !h) return;
    originX = world.offsetLeft;
    originY = world.offsetTop;
    try {
      renderer.resize(w, h, pixelRatio(w, h, devicePixelRatio));
      pose = null;
      request();
    } catch (error) {
      fail(error);
    }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  const events = ['transitionrun', 'transitionend', 'transitioncancel'];
  for (const type of events) world.addEventListener(type, transition);
  function surface(kind, source, rect, reveal) {
    let sprite = kind === 'land' ? land : fog;
    if (!sprite) {
      sprite = new Sprite(texture(kind, () => source));
      if (kind === 'fog') sprite.texture.source.uploadMethodId = 'mapFog';
      sprite.position.set(rect.left, rect.top);
      sprite.width = rect.width;
      sprite.height = rect.height;
      sprite.zIndex = kind === 'land' ? 0 : 1;
      layers[0].addChild(sprite);
      layers[0].sortChildren();
      if (kind === 'land') land = sprite;
      else fog = sprite;
    } else {
      if (kind === 'fog') sprite.texture.source.reveal = reveal;
      sprite.texture.source.update();
    }
    request();
  }
  function track(img, duration) {
    if (!pieces.has(img)) return;
    moving.set(
      img,
      Math.max(moving.get(img) || 0, performance.now() + duration),
    );
    request();
  }
  function attach(img, spec) {
    if (disposed) return;
    const { at, art, active, veiled, occupied } = spec;
    const { left: x, top: y } = point(at);
    try {
      const sprite = new Sprite(
        texture(textureKey(img, spec), () => makeArt(img, spec), true),
      );
      sprite.anchor.set(0.5, 104 / 160);
      sprite.position.set(x, y);
      layers[order[art]].addChild(sprite);
      const dimmable =
        (art === 'troop' || art === 'unit' || art === 'hq') && !active;
      const alpha = occupied
        ? 0.46
        : veiled && art !== 'flag' && art !== 'heal'
          ? 0.87
          : 1;
      pieces.set(img, { sprite, x, y, alpha, dimmable });
      pending.add(img);
      if (
        (art === 'unit' || art === 'troop') &&
        lastAt.has(img) &&
        lastAt.get(img) !== at
      )
        track(img, art === 'unit' ? 350 : 870);
      lastAt.set(img, at);
      request();
      return () => {
        img.removeAttribute('data-drawn');
        pending.delete(img);
        moving.delete(img);
        pieces.delete(img);
        if (!disposed) sprite.destroy();
        request();
      };
    } catch (error) {
      fail(error);
    }
  }
  function paintHighlights(reachable, healing) {
    if (disposed) return;
    const group = layers[1];
    for (const old of group.removeChildren()) old.destroy();
    for (const [ids, heal] of [
      [reachable, false],
      [healing, true],
    ]) {
      for (const id of ids) {
        const { left, top } = point(id);
        const s = new Sprite(
          texture(heal ? 'repair' : 'move', () => tintStamp(heal)),
        );
        s.anchor.set(0.5);
        s.position.set(left, top);
        group.addChild(s);
      }
    }
    request();
  }
  return {
    surface,
    attach,
    track,
    highlights(reachable, healing) {
      try {
        paintHighlights(reachable, healing);
      } catch (error) {
        fail(error);
      }
    },
    cancelFrame,
    move(view) {
      if (disposed || paused) return;
      following = false;
      pose = project(view, originX, originY);
      cancelFrame();
      render(performance.now());
    },
    sync() {
      if (root.dataset.dragging) return;
      pose = null;
      request();
    },
    pause(value) {
      paused = value;
      if (value) cancelFrame();
      if (!value) request();
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      cancelFrame();
      for (const type of events) world.removeEventListener(type, transition);
      delete root.dataset.renderer;
      canvas.hidden = true;
      for (const img of pieces.keys()) img.removeAttribute('data-drawn');
      stage.destroy({ children: true });
      for (const t of textures.values()) t.destroy(true);
      renderer.destroy();
    },
  };
}
