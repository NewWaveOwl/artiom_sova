import { useState, useRef, useLayoutEffect, useEffect } from 'react';
import Drawer from './Drawer';
import PlannerPreview from './PlannerPreview';
import Tonkk from './Tonkk';
import Control, { Glyph } from '../hud/Control';
import { vaults } from '../../data/vaults';
import source from '../../assets/projects/TONKK.cs.txt?url';
import './ProjectDrawer.css';

const media = import.meta.glob(
  '../../assets/{projects,art}/*.{png,svg,jpg,mp4}',
  { query: '?url', import: 'default', eager: true },
);
const examples = {
  'NewDawn.png': 'New Dawn · Original C# game',
  'NewDawnEditor.png': 'New Dawn · Map editor',
  'VaultRace.png': 'Vault Race · Game poster',
  'SpeakerLayout.png': 'AllConnect · Speaker placement',
  'SpeakerCalibration.png': 'AllConnect · Manual calibration',
  'TransitRoute.png': 'RND Transit · Route proposal',
  'TripPlanner.mp4': 'TravelTracker · Planning a trip',
  'Jac2026.svg': 'JAC Hacks 2026 · Event poster',
  'JacLogo.png': 'JAC Hacks 2026 · Community logo',
  'Jac2027.svg': 'JAC Hacks 2027 · Background study',
  'TeaCup.png': 'Teacup',
  'flower_deconstruction.jpg': 'Flower deconstruction',
};
function Example({ file, old = false }) {
  const src =
    media['../../assets/projects/' + file] || media['../../assets/art/' + file];
  const alt = examples[file];
  return file.endsWith('.mp4') ? (
    <video
      src={src}
      aria-label={alt}
      controls={!old}
      muted
      playsInline
      autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches}
      loop
    />
  ) : (
    <img src={src} alt={old ? '' : alt} />
  );
}
function Gallery({ images }) {
  const [n, change] = useState(0),
    [previous, setPrevious] = useState(null);
  const viewer = useRef(null),
    picture = useRef(null);
  const [large, setLarge] = useState(false);
  useLayoutEffect(() => {
    if (large)
      viewer.current
        .querySelector('button.picture, video')
        ?.focus({ preventScroll: true });
  }, [large]);
  const multiple = images.length > 1;
  const file = images[n],
    video = file.endsWith('.mp4');
  function step(by) {
    setPrevious(n);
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
    if (open) {
      el.showModal();
      setLarge(true);
    }
    function finish() {
      if (!open) {
        el.close();
        setLarge(false);
        (picture.current.querySelector('video') || picture.current).focus({
          preventScroll: true,
        });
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
      <figure className="gallery">
        <div className="media-slot">
          {previous !== null && (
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
              {(!large || expanded) && <Example file={file} />}
            </div>
          ) : (
            <button
              className="picture"
              ref={expanded ? null : picture}
              onClick={() => zoom(!expanded)}
              aria-label={(expanded ? 'Shrink ' : 'Enlarge ') + examples[file]}
            >
              <Example key={file} file={file} />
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
          <span className="caption" aria-live="polite" key={file}>
            {examples[file]}
          </span>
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
  const { name, stack, description, links, number, category, images } = vault;
  const game = number === 10;
  return (
    <Drawer title={name} close={close}>
      {(dismiss) => (
        <article className={'project project-' + number}>
          <small>{category}</small>
          <h1>{name}</h1>
          <div className="stack">{stack}</div>
          <p>{description}</p>
          {number === 3 && <PlannerPreview />}
          {game && <Tonkk />}
          {images.length > 0 && <Gallery images={images} />}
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
