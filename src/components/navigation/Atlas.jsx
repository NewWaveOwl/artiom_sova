import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePanelMotion } from '../../motion/animateDrawer';
import { vaults } from '../../data/vaults';
import { center } from '../../utils/hexCoordinates';
import { bases, towers } from '../../actions/startGame';
import Control, { Glyph } from '../hud/Control';
import Terrain, { field } from '../board/Terrain';
import { atlasPreview, extent } from './atlasMap';
import './Atlas.css';

function AtlasSnapshot({ land, explored, bounds }) {
  const ref = useRef(null);
  const [failed, fail] = useState(false);
  const preview = useMemo(
    () => atlasPreview(explored, bounds, field),
    [explored, bounds],
  );
  useLayoutEffect(() => {
    if (failed) return;
    const target = ref.current;
    const source = land.current;
    target.width = preview.width;
    target.height = preview.height;
    const fallback = () => fail(true);
    target.addEventListener('contextlost', fallback);
    try {
      const ctx = target.getContext('2d');
      if (!ctx || !source?.width || !source.height) fallback();
      else {
        // Clip BEFORE copying the existing land so even the first frame
        // shows only discovered hexes. Never read back the WebGL scene.
        ctx.setTransform(...preview.transform);
        ctx.clip(new Path2D(preview.mask));
        ctx.drawImage(source, ...preview.destination);
      }
    } catch {
      fallback();
    }
    return () => {
      target.removeEventListener('contextlost', fallback);
      target.width = target.height = 0;
    };
  }, [failed, land, preview]);

  if (failed)
    return (
      <svg
        className="terrain"
        role="img"
        aria-label="Explored terrain"
        viewBox={[bounds.left, bounds.top, bounds.w, bounds.h].join(' ')}
      >
        <path d={preview.mask} fill="#a2bfac" stroke="#73998c" />
      </svg>
    );
  return (
    <canvas
      ref={ref}
      className="terrain"
      role="img"
      aria-label="New Dawn terrain"
    />
  );
}
export default function Atlas({ close, focus, game, open, land }) {
  const ref = useRef(null);
  const dismiss = usePanelMotion(ref, close);
  const { explored, visited } = game;
  const known = (id) => explored.has(id);
  const bounds = useMemo(() => extent(explored), [explored]);
  function position(id) {
    const { x, y } = center(id);
    return {
      left: (100 * (x - bounds.left)) / bounds.w + '%',
      top: (100 * (y - bounds.top)) / bounds.h + '%',
    };
  }
  const discoveries = vaults.filter((v) => known(v.id));
  const history = discoveries.filter((v) => visited.has(v.id));
  return (
    <section
      ref={ref}
      className="atlas"
      aria-label="World atlas"
      onKeyDown={(e) => {
        if (e.key === 'Escape') dismiss();
      }}
    >
      <header>
        <h1>World atlas</h1>
        <Control
          className="ground"
          icon="close"
          label="Return to map"
          autoFocus
          onClick={dismiss}
        />
      </header>
      <div className="chart">
        <div className="map" style={{ '--ratio': bounds.w / bounds.h }}>
          {land ? (
            <AtlasSnapshot land={land} explored={explored} bounds={bounds} />
          ) : (
            <Terrain explored={explored} bounds={bounds} />
          )}
          {towers.filter(known).map((id) => (
            <span
              className="tower-dot"
              key={id}
              title="Healing tower"
              style={position(id)}
            >
              <Glyph icon="heal" />
            </span>
          ))}
          {Object.entries(bases)
            .filter(([, id]) => known(id))
            .map(([team, id]) => (
              <button
                key={team}
                className={'hq ' + team}
                style={position(id)}
                aria-label={'Center on ' + team + ' HQ'}
                onClick={() => dismiss(() => focus({ id }))}
              >
                HQ
              </button>
            ))}
          {game.troops
            .filter((u) => known(u.at))
            .map((u) => (
              <i
                key={u.id}
                className={'pin ' + u.team}
                style={position(u.at)}
              />
            ))}
          {game.pilots.map((u) => (
            <i
              key={u.id}
              className="pin visitor"
              title={u.kind}
              style={position(u.at)}
            />
          ))}
          {discoveries.map((v) => {
            const seen = visited.has(v.id);
            return (
              <button
                key={v.id}
                className="atlas-vault"
                style={position(v.id)}
                title={v.name}
                aria-label={(seen ? 'Reopen ' : 'Locate ') + v.name}
                onClick={() => dismiss(() => (seen ? open(v) : focus(v)))}
              >
                <Glyph
                  icon={seen ? 'check' : v.number === 10 ? 'play' : 'folder'}
                />
              </button>
            );
          })}
        </div>
      </div>
      <footer>
        <h2>
          Visited vaults <span>{history.length}</span>
        </h2>
        {history.length ? (
          <div className="visited-list">
            {history.map((v) => (
              <button key={v.id} onClick={() => dismiss(() => open(v))}>
                <Glyph icon="check" compact />
                {v.name}
              </button>
            ))}
          </div>
        ) : (
          <p>Open a vault to save it here.</p>
        )}
      </footer>
    </section>
  );
}
