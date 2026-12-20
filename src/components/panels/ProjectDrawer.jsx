import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import Drawer from './Drawer';
import VaultDemo from './VaultDemo';
import { thumb } from './vaultMedia';
import { previewName } from '../../utils/vaultPreview';
import Control, { Glyph } from '../hud/Control';
import { vaults } from '../../data/vaults';
import source from '../../assets/projects/TONKK.cs.txt?url';
import './ProjectDrawer.css';

import { useCompactScreen } from '../../utils/useCompactScreen';
const media = import.meta.glob(
  '../../assets/{projects,art}/*.{png,svg,jpg,mp4,webp}',
  { query: '?url', import: 'default', eager: true },
);
const tiles = import.meta.glob('../../assets/compact/vaults/strip/*.webp', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});
const mobilePosters = import.meta.glob('../../assets/compact/Jac202*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});
const examples = {
  'NewDawn.png': 'New Dawn · Original C# game',
  'NewDawnEditor.png': 'New Dawn · Map editor',
  'VaultRace.png': 'Vault Race · Game poster',
  'SpeakerLayout.png': 'AllConnect · Speaker placement',
  'SpeakerCalibration.png': 'AllConnect · Manual calibration',
  'TransitMetroTrip.jpg': 'Android · Walking, métro and bus route',
  'TransitMetroGuidance.jpg': 'Android · Transfer at Honoré-Beaugrand',
  'TransitAndroidPlanner.png': 'RND Transit · Android planner',
  'TransitAndroidRoute.png': 'RND Transit · Android route proposal',
  'TransitRoute.png': 'RND Transit · Desktop route proposal',
  'TripPlanner.mp4': 'TravelTracker · Planning a trip',
  'Jac2026.svg': 'JAC Hacks 2026 · Event poster',
  'Jac2027.svg': 'JAC Hacks 2027 · Event poster',
  'CodingPrint.webp': 'JAC Coding Competition · Print poster',
  'CodingScreen.webp': 'JAC Coding Competition · Campus screen',
  'CodingStudy.webp': 'JAC Coding Competition · Early concept',
  'JacSponsorPost.webp': 'JAC Hacks · Sponsor spotlight',
  'JacSponsorCover.webp': 'JAC Hacks · Sponsorship cover',
  'FracturedEye.png': 'Eye study · Fractured lines',
  'HF1.jpg': 'Eye study · Red and blue',
  'TeaCup.png': 'Teacup',
  'flower_deconstruction.jpg': 'Flower deconstruction',
};
function Example({ file, old = false, expanded = false, compact = false }) {
  const original =
    (compact && mobilePosters['../../assets/compact/' + previewName(file)]) ||
    media['../../assets/projects/' + file] ||
    media['../../assets/art/' + file];
  const alt = examples[file];
  const cover = thumb(file);
  const video = file.endsWith('.mp4');
  return video && !old ? (
    <video
      src={original}
      preload="none"
      poster={cover}
      aria-label={alt}
      controls
      muted
      playsInline
      loop
    />
  ) : (
    <img
      decoding="async"
      src={expanded && !old ? original : cover || original}
      onError={(e) => {
        if (!video && e.currentTarget.getAttribute('src') !== original)
          e.currentTarget.src = original;
      }}
      alt={old ? '' : alt}
    />
  );
}
function Gallery({ images, showCaptions = true, thumbnailStrip }) {
  const compact = useCompactScreen();
  const [n, change] = useState(0),
    [previous, setPrevious] = useState(null);
  const viewer = useRef(null),
    picture = useRef(null);
  const [large, setLarge] = useState(false);
  const playback = useRef(null);
  const returnFocus = useRef(false);
  useLayoutEffect(() => {
    // Only one player is mounted. Preserve a started clip when switching
    // between the small and fullscreen viewers without loading idle videos.
    const resume = playback.current;
    playback.current = null;
    if (resume) {
      const node = (large ? viewer : picture).current.querySelector('video');
      if (node) {
        node.preload = 'metadata';
        node.currentTime = resume.time;
        if (resume.playing) node.play().catch(() => {});
      }
    }
    if (large)
      viewer.current
        .querySelector('button.picture, video')
        ?.focus({ preventScroll: true });
    else if (returnFocus.current) {
      returnFocus.current = false;
      (picture.current.querySelector('video') || picture.current).focus({
        preventScroll: true,
      });
    }
  }, [large]);
  const multiple = images.length > 1;
  const file = images[n],
    video = file.endsWith('.mp4');
  function step(by) {
    if (!by) return;
    if (!compact) setPrevious(n);
    change((n + images.length + by) % images.length);
  }
  useEffect(() => {
    if (previous === null) return;
    const timer = setTimeout(() => setPrevious(null), 220);
    return () => clearTimeout(timer);
  }, [n, previous]);
  function zoom(open) {
    const el = viewer.current;
    const r = picture.current.getBoundingClientRect();
    const clip = video && (open ? picture.current : el).querySelector('video');
    if (clip && clip.readyState > 0)
      playback.current = { time: clip.currentTime, playing: !clip.paused };
    if (open) {
      el.showModal();
      setLarge(true);
    }
    function finish() {
      if (!open) {
        el.close();
        returnFocus.current = true;
        setLarge(false);
      }
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    el.getAnimations().forEach((a) => a.cancel());
    const origin =
      'translate(' +
      r.x +
      'px,' +
      r.y +
      'px) scale(' +
      r.width / el.clientWidth +
      ',' +
      r.height / el.clientHeight +
      ')';
    el.animate(
      [
        { transform: origin, opacity: 0.3 },
        { transform: 'none', opacity: 1 },
      ],
      {
        duration: 230,
        easing: 'ease-in-out',
        direction: open ? 'normal' : 'reverse',
      },
    ).onfinish = finish;
  }
  function frame(expanded) {
    return (
      <figure className="gallery" inert={large && !expanded}>
        <div className="media-slot">
          {previous !== null && (!large || expanded) && (
            <div
              key={'old' + previous}
              className="media-old"
              aria-hidden="true"
              inert
            >
              <Example old file={images[previous]} />
            </div>
          )}
          {video ? (
            <div
              className="picture"
              ref={expanded ? null : picture}
              tabIndex={-1}
              key={file}
            >
              {(!large || expanded) && (
                <Example file={file} expanded={expanded} />
              )}
            </div>
          ) : (
            <button
              className="picture"
              ref={expanded ? null : picture}
              onClick={() => zoom(!expanded)}
              aria-label={(expanded ? 'Shrink ' : 'Enlarge ') + examples[file]}
            >
              <Example
                key={file}
                file={file}
                expanded={expanded}
                compact={compact}
              />
            </button>
          )}
        </div>
        <figcaption>
          {multiple && (
            <Control
              icon="arrow"
              className="prev"
              label="Previous example"
              onClick={() => step(-1)}
            />
          )}
          {showCaptions && (
            <span className="caption" aria-live="polite" key={file}>
              {examples[file]}
            </span>
          )}
          {multiple && (
            <Control
              icon="arrow"
              label="Next example"
              onClick={() => step(1)}
            />
          )}
          <Control
            icon={expanded ? 'close' : 'expand'}
            label={expanded ? 'Close enlarged example' : 'Expand example'}
            onClick={() => zoom(!expanded)}
          />
        </figcaption>
        {thumbnailStrip && !expanded && (
          <div
            className="poster-strip"
            role="group"
            aria-label="Choose a design"
          >
            {images.map((image, i) => (
              <button
                key={image}
                aria-label={examples[image]}
                aria-pressed={i === n}
                onClick={() => step(i - n)}
              >
                <img
                  src={
                    tiles[
                      '../../assets/compact/vaults/strip/' + previewName(image)
                    ]
                  }
                  alt=""
                  decoding="async"
                />
              </button>
            ))}
          </div>
        )}
      </figure>
    );
  }
  return (
    <>
      {frame(false)}
      <dialog
        className="viewer"
        aria-label="Enlarged example"
        ref={viewer}
        onCancel={(e) => {
          e.stopPropagation();
          e.preventDefault();
          zoom(false);
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {large && frame(true)}
      </dialog>
    </>
  );
}
export default function ProjectDrawer({ vault, close, open }) {
  const compact = useCompactScreen();
  const [metroOpen, setMetroOpen] = useState(false);
  const { name, stack, description, links, number, category, images } = vault;
  const game = number === 10;
  return (
    <Drawer title={name} close={close}>
      {(dismiss) => (
        <article className={'project project-' + number}>
          <small>{category}</small>
          <h1>{name}</h1>
          <div className="stack">{stack}</div>
          {description && <p>{description}</p>}
          {(number === 3 || game) && <VaultDemo game={game} mobile={compact} />}
          {vault.routing && (
            <div className="routing">
              <h2>Random routing</h2>
              <p>{vault.routing}</p>
            </div>
          )}
          {number === 3 ? (
            <details
              className="metro-example"
              onToggle={(e) => setMetroOpen(e.currentTarget.open)}
            >
              <summary>View a métro trip on Android</summary>
              {metroOpen && <Gallery images={images} />}
            </details>
          ) : (
            images.length > 0 && (
              <Gallery
                images={images}
                showCaptions={vault.showCaptions}
                thumbnailStrip={vault.thumbnailStrip}
              />
            )
          )}
          {number === 9 && (
            <nav className="skills">
              {[1, 2, 10, 3, 4, 5, 6, 7].map((id) => {
                const v = vaults.find((p) => p.number === id);
                return (
                  <button key={id} onClick={() => dismiss(() => open(v))}>
                    <b>{v.stack}</b>
                    {v.name}
                  </button>
                );
              })}
            </nav>
          )}
          <nav className="sources" aria-label="Project links">
            {Object.entries(
              game ? { 'Original C# source': source } : links,
            ).map(([label, href]) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
                <Glyph icon="external" compact />
              </a>
            ))}
            <button
              className="all-vaults"
              onClick={() => dismiss(() => open('Vaults'))}
            >
              <Glyph icon="folder" />
              All vaults
            </button>
          </nav>
        </article>
      )}
    </Drawer>
  );
}
