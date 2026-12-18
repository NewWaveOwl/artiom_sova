import { useState } from 'react';
import Drawer from './Drawer';
import PlannerPreview from './PlannerPreview';
import Tonkk from './Tonkk';
import Control from '../hud/Control';
import { vaults } from '../../data/vaults';
import source from '../../assets/projects/TONKK.cs.txt?url';
import external from '../../assets/game/grid-external.svg?url';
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
function Gallery({ images }) {
  const [n, change] = useState(0);
  const [large, enlarge] = useState(false);
  const file = images[n],
    alt = examples[file];
  const src =
    media['../../assets/projects/' + file] || media['../../assets/art/' + file];
  const video = file.endsWith('.mp4');
  const multiple = images.length > 1;
  return (
    <figure
      className={'gallery' + (large ? ' enlarged' : '')}
      onKeyDown={(e) => {
        if (large && e.key === 'Escape') {
          e.stopPropagation();
          e.preventDefault();
          enlarge(false);
        }
      }}
    >
      {video ? (
        <video
          key={file}
          src={src}
          aria-label={alt}
          controls
          muted
          playsInline
          autoPlay={!matchMedia('(prefers-reduced-motion: reduce)').matches}
          loop
        />
      ) : (
        <button
          className="picture"
          onClick={() => enlarge(!large)}
          aria-label={(large ? 'Shrink ' : 'Enlarge ') + alt}
        >
          <img key={file} src={src} alt={alt} />
        </button>
      )}
      <figcaption>
        {multiple && (
          <Control
            icon="arrow"
            className="prev"
            label="Previous example"
            onClick={() => change((n + images.length - 1) % images.length)}
          />
        )}
        <span aria-live="polite">{alt}</span>
        {multiple && (
          <Control
            icon="arrow"
            label="Next example"
            onClick={() => change((n + 1) % images.length)}
          />
        )}
        {(!video || large) && (
          <Control
            icon={large ? 'close' : 'expand'}
            label={large ? 'Close enlarged example' : 'Expand example'}
            onClick={() => enlarge(!large)}
          />
        )}
      </figcaption>
    </figure>
  );
}
export default function ProjectDrawer({ vault, close, open }) {
  const { name, stack, description, links, number, category, images } = vault;
  const game = number === 10;
  return (
    <Drawer title={name} close={close}>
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
                <button key={id} onClick={() => open(v)}>
                  <b>{v.stack}</b>
                  {v.name}
                </button>
              );
            })}
          </nav>
        )}
        <nav className="sources" aria-label="Project links">
          {Object.entries(game ? { 'Original C# source': source } : links).map(
            ([label, href]) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
                <img src={external} alt="" />
              </a>
            ),
          )}
          <button onClick={() => open('Vaults')}>All vaults</button>
        </nav>
      </article>
    </Drawer>
  );
}
