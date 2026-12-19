import { useRef } from 'react';
import { usePanelMotion } from '../../motion/animateDrawer';
import { vaults } from '../../data/vaults';
import { center } from '../../utils/hexCoordinates';
import { bases, towers } from '../../actions/startGame';
import Control, { Glyph } from '../hud/Control';
import Terrain from '../board/Terrain';
import './Atlas.css';

function extent(known) {
  const positions = [...known].map(center);
  const xs = positions.map((p) => p.x),
    ys = positions.map((p) => p.y);
  const left = Math.min(...xs) - 75,
    top = Math.min(...ys) - 72;
  return {
    left,
    top,
    w: Math.max(...xs) + 75 - left,
    h: Math.max(...ys) + 72 - top,
  };
}
export default function Atlas({ close, focus, game, open }) {
  const ref = useRef(null);
  const dismiss = usePanelMotion(ref, close);
  const { explored, visited } = game;
  const known = (id) => explored.has(id);
  const bounds = extent(explored);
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
          <Terrain explored={explored} bounds={bounds} />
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
