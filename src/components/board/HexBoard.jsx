import { useState, useEffect } from 'react';
import pass from '../../assets/game/tile_frozendesert.png?url';
import terrain from '../../assets/game/ArtworkMap2.png?url';
import { startGame } from '../../actions/startGame';
import { advanceTurn } from '../../actions/advanceTurn';
import { resolveAbility } from '../../actions/resolveAbility';
import Unit, { sprite } from './Unit';
import Reaction from './Reaction';
import { vaults } from '../../data/vaults';
import Hud from '../hud/Hud';
import Guide from '../panels/Guide';
import Profile from '../panels/Profile';
import ProjectIndex from '../navigation/ProjectIndex';
import Atlas from '../navigation/Atlas';
import Beacon from './Beacon';
import ProjectDrawer from '../panels/ProjectDrawer';

import Orbit from '../hud/Orbit';
import { point, neighbors } from '../../utils/hexCoordinates';
import useCamera from './useCamera';
import './HexBoard.css';

export default function HexBoard() {
  const [game, setGame] = useState(() => startGame(vaults));
  const { units, selected, turn, enemies, message, shield, beam } = game;
  const tile = units[selected];
  const [mode, setMode] = useState('idle');
  const [panel, setPanel] = useState(null);
  const vault = vaults.find((v) => v.id === tile);
  const [preview, setPreview] = useState(null);
  function focus(v) {
    setPanel(null);
    setPreview(v);
    camera.center(v.id);
    setMode('idle');
  }
  const close = () => setPanel(null);
  const camera = useCamera(panel === 'Atlas');
  // Give keyboard users a starting point when the command button disappears.
  useEffect(() => {
    if (mode === 'move')
      document.querySelector('.hex')?.focus({ preventScroll: true });
    if (mode === 'orbit')
      document.querySelector('.orbit button')?.focus({ preventScroll: true });
  }, [mode, selected]);
  const reachable = mode === 'move' ? neighbors(tile, units, enemies) : [];
  function ability() {
    setGame(resolveAbility(game));
    setMode('idle');
  }
  function select(name) {
    setPreview(null);
    setMode(name === selected && mode === 'orbit' ? 'idle' : 'orbit');
    setGame({ ...game, selected: name });
    camera.center(units[name]);
  }
  function move(to) {
    if (!reachable.includes(to)) return;
    setGame(advanceTurn(game, to));
    camera.center(to);
    setMode('idle');
  }
  if (panel === 'Atlas') return <Atlas close={close} focus={focus} />;
  return (
    <>
      <section
        className="viewport"
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMode('idle');
        }}
        {...camera.events}
      >
        <div className="world" style={camera.style}>
          <img className="terrain" src={terrain} alt="Glacier Relay" />
          <img
            src={pass}
            className="pass"
            alt="Summit pass"
            style={point('-2,-4')}
          />
          {vaults.map((v) => (
            <Beacon
              key={v.id}
              vault={v}
              occupied={Object.values(units).includes(v.id)}
            />
          ))}
          {Object.entries(enemies).map(([name, id]) => (
            <img
              key={name}
              className="enemy"
              style={point(id)}
              alt={'Hostile ' + name}
              src={sprite(name.replace(/\d/, ''))}
            />
          ))}
          {beam && <Reaction key={turn} beam={beam} />}
          {shield && <div className="shield" style={point(units.Breacher)} />}
          {reachable.map((id) => (
            <button
              className="hex"
              key={id}
              style={point(id)}
              aria-label={'Move to ' + id}
              onClick={() => move(id)}
            />
          ))}
          {Object.entries(units).map(([name, id]) => (
            <Unit
              key={name}
              name={name}
              id={id}
              active={name === selected}
              select={select}
            />
          ))}
          <Orbit
            {...{
              mode,
              tile,
              selected,
              setMode,
              select,
              ability,
              vault,
              setPanel,
            }}
          />
        </div>
        <output key={turn + message}>{message}</output>
        <Hud
          {...{ selected, setPanel, vault }}
          location={
            tile === '0,0'
              ? 'Landing'
              : tile === '1,-1'
                ? 'Lookout'
                : 'Glacier Relay'
          }
        />
        {preview && (
          <button className="glass preview" onClick={() => setPanel(preview)}>
            Open {preview.name} →
          </button>
        )}
        {mode === 'move' && (
          <button className="glass cancel" onClick={() => setMode('idle')}>
            Cancel move
          </button>
        )}
        <div className="camera glass">
          <button aria-label="Zoom out" onClick={() => camera.zoom(0.85)}>
            −
          </button>
          <button
            onClick={() => {
              setPreview(null);
              camera.center(tile);
            }}
          >
            Turn {turn} · Center
          </button>
          <button aria-label="Zoom in" onClick={() => camera.zoom(1.18)}>
            +
          </button>
        </div>
      </section>
      {panel === 'Guide' && <Guide close={close} />}
      {panel === 'Profile' && <Profile close={close} />}
      {panel === 'Vaults' && <ProjectIndex {...{ close, setPanel }} />}
      {panel?.name && <ProjectDrawer vault={panel} close={close} />}
    </>
  );
}
