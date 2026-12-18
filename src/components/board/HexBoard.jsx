import MoveTiles from './MoveTiles';
import { exit } from '../../motion/exit';
import Death from '../hud/Death';
import { restore, saveExploration } from '../../actions/exploration';
import { useState, useEffect, useReducer, useRef } from 'react';
import {
  startGame,
  inSight,
  player,
  pathsFor,
  targets,
  medals,
} from '../../actions/startGame';
import { advanceTurn } from '../../actions/advanceTurn';
import { point, tiles, distance, terrainIds } from '../../utils/hexCoordinates';
import { vaults } from '../../data/vaults';
import Highlights from './Highlights';
import Fog from './Fog';
import Unit, { sprite } from './Unit';
import Terrain from './Terrain';
import { Army, Sunlight } from './Battlefield';
import Beacon from './Beacon';
import Hud from '../hud/Hud';
import Orbit from '../hud/Orbit';
import Control from '../hud/Control';
import Award from '../hud/Award';
import Profile from '../panels/Profile';
import WarRoom from '../panels/WarRoom';
import ProjectIndex from '../navigation/ProjectIndex';
import Atlas from '../navigation/Atlas';
import ProjectDrawer from '../panels/ProjectDrawer';
import useCamera from './useCamera';
import './HexBoard.css';

const storageKey = 'new-dawn.achievements.v1';
function readMedals() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(saved)
      ? saved.filter((k) => Object.hasOwn(medals, k))
      : [];
  } catch {
    return [];
  }
}
const wakeKey = 'new-dawn.activated.v1';
const covered = new Set();
function firstVisit() {
  try {
    return localStorage.getItem(wakeKey) !== '1';
  } catch {
    return true;
  }
}
export default function HexBoard() {
  const [sleeping, sleep] = useState(firstVisit);
  function activate() {
    try {
      localStorage.setItem(wakeKey, '1');
    } catch {
      /* Private browsing */
    }
    sleep(false);
    setMode('orbit');
  }
  const [game, send] = useReducer(advanceTurn, vaults, (flags) => ({
    ...restore(startGame(flags)),
    medals: readMedals(),
  }));
  const [tower, highlight] = useState(null);
  const [mode, setMode] = useState('idle');
  const [panel, showPanel] = useState(null);
  const [preview, setPreview] = useState(null);
  const [hidden, setHidden] = useState(false);
  const world = useRef(null),
    down = useRef(null);
  const unit = player(game),
    tile = unit.at;
  const vault = vaults.find((v) => v.id === tile);
  const camera = useCamera(sleeping || !!panel || game.dead);
  const { winner, side, selected } = game;
  const setPanel = (value) => {
    if (winner && value) return;
    if (value?.name) send({ type: 'visit', id: value.id });
    highlight(null);
    showPanel(value);
  };
  useEffect(
    () => saveExploration(game),
    [game.explored.size, game.visited.size],
  );
  useEffect(() => {
    if (!game.message) return;
    const timer = setTimeout(
      () => send({ type: 'dismissNotice', id: game.notice }),
      3500,
    );
    return () => clearTimeout(timer);
  }, [game.notice, game.message]);
  function focusRobot() {
    world.current
      ?.querySelector('.unit.active')
      ?.focus({ preventScroll: true });
  }
  const previousPanel = useRef(null);
  useEffect(() => {
    if (!panel && !game.dead && !sleeping) {
      if (previousPanel.current === 'Battle' && side) focusRobot();
      else if (previousPanel.current === 'Atlas' && !preview)
        document
          .querySelector('.map-tools [aria-label="Atlas"]')
          ?.focus({ preventScroll: true });
      else if (preview)
        document
          .querySelector('.map-actions button')
          ?.focus({ preventScroll: true });
      else if (document.activeElement === document.body) focusRobot();
    }
    previousPanel.current = panel;
  }, [panel, game.dead, sleeping]);
  const walking = game.path.length > 0;
  const paused = sleeping || !!panel || hidden || game.dead;
  function respawn() {
    setPreview(null);
    highlight(null);
    setMode('idle');
    camera.center('0,0');
    send({ type: 'respawn' });
  }
  const aiming = mode === 'attack' || mode === 'displace';
  const options = aiming ? targets(game, mode) : [];
  const allowed = mode === 'move' ? [...pathsFor(game).keys()] : [];
  const close = () => setPanel(null);
  const unlocked = game.medals.join(',');
  useEffect(() => {
    function visibility() {
      setHidden(document.hidden);
    }
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);
  useEffect(() => {
    if (!unlocked) return;
    const all = [...new Set([...readMedals(), ...unlocked.split(',')])];
    try {
      localStorage.setItem(storageKey, JSON.stringify(all));
    } catch {
      /* Private browsing. */
    }
  }, [unlocked]);
  useEffect(() => {
    if (paused || (!winner && side)) return;
    const t = setInterval(() => send({ type: 'tick' }), 1000);
    return () => clearInterval(t);
  }, [paused, side, winner]);
  useEffect(() => {
    if (!walking || paused) return;
    const t = setInterval(() => send({ type: 'step' }), 330);
    return () => clearInterval(t);
  }, [walking, paused]);
  useEffect(() => {
    if (game.dead || winner || !side) setMode('idle');
  }, [game.dead, winner, side]);
  useEffect(() => {
    camera.center(tile);
  }, [tile]);
  useEffect(() => {
    if (mode === 'orbit')
      document
        .querySelector('.orbit button:not(:disabled)')
        ?.focus({ preventScroll: true });
    if (aiming)
      document.querySelector('.targetable')?.focus({ preventScroll: true });
  }, [mode, selected]);
  // Expire only the batch that existed when the timer began.
  const oldest = game.effects[0]?.id;
  useEffect(() => {
    if (!oldest) return;
    const last = game.event;
    const timer = setTimeout(() => send({ type: 'clearEffects', last }), 3400);
    return () => clearTimeout(timer);
  }, [oldest]);
  function focus(v) {
    close();
    setPreview(v.name ? v : null);
    camera.center(v.id);
    setMode('idle');
  }
  function select(name) {
    setPreview(null);
    setMode(name === selected && mode === 'orbit' ? 'idle' : 'orbit');
    send({ type: 'select', name });
    camera.center(game.pilots.find((p) => p.id === name).at);
  }
  function command(next) {
    if (next === 'shield') {
      send({ type: 'ability', mode: next });
      setMode('idle');
      return;
    }
    if (next === 'move' && !pathsFor(game).size) {
      send({
        type: 'note',
        message: 'No open route. Switch robots or end your turn.',
      });
      return;
    }
    if (next !== 'move' && !targets(game, next).length) {
      send({
        type: 'note',
        message: 'No target in range · Move closer first.',
      });
      return;
    }
    setMode(next);
  }
  function choose(id) {
    send({ type: 'ability', mode, id });
    setMode('idle');
  }
  function move(at) {
    setPreview(null);
    setMode('idle');
    send({ type: 'move', at });
  }
  function cancel() {
    focusRobot();
    camera.center(tile);
    setMode('idle');
    send({ type: 'cancel' });
  }
  function ground(e) {
    const start = down.current;
    down.current = null;
    if (
      !start ||
      side ||
      winner ||
      aiming ||
      mode === 'move' ||
      e.target.closest('button') ||
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6
    )
      return;
    const origin = world.current.getBoundingClientRect();
    const x = (e.clientX - origin.left) / camera.scale;
    const y = (e.clientY - origin.top) / camera.scale;
    const at = tiles.find((id) => {
      const { left, top } = point(id),
        dx = Math.abs(x - left),
        dy = Math.abs(y - top);
      return dy <= 54 && dx + (dy * 31.2) / 54 <= 62.4;
    });
    if (at && at !== tile) move(at);
  }
  if (sleeping)
    return (
      <section className="viewport starting" aria-label="Activate your robot">
        <div className="world" style={camera.style}>
          <Fog explored={covered} />
          <button
            className="power-on"
            aria-label="Power on Breacher"
            title="Power on Breacher"
            autoFocus
            onClick={(e) => exit(e.currentTarget, activate)}
          >
            <img src={sprite('Breacher')} alt="Breacher" draggable="false" />
            <span>Tap to activate</span>
          </button>
        </div>
      </section>
    );
  return (
    <>
      <section
        inert={game.dead || panel === 'Atlas'}
        className={
          'viewport ' +
          (winner ? 'won ' + winner : side ? 'combat-mode' : 'exploring')
        }
        {...camera.events}
        onPointerDownCapture={(e) => {
          down.current = e.target.closest('button')
            ? null
            : { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={ground}
        onKeyDown={(e) => {
          if (e.key === 'Escape') cancel();
        }}
      >
        <Sunlight game={game} />
        <div ref={world} className="world" style={camera.style}>
          <Terrain />
          <Highlights game={game} tower={tower} moves={allowed} />
          <Fog explored={winner ? terrainIds : game.explored} />
          {vaults.map((v) => (
            <Beacon
              key={v.id}
              view={camera.style.transform}
              vault={v}
              veiled={!inSight(game, v.id)}
              occupied={game.pilots.some((p) => p.at === v.id)}
            />
          ))}
          <Army
            highlight={highlight}
            game={game}
            targets={options}
            choose={choose}
          />
          {game.path.map((id) => (
            <i key={id} className="waypoint" style={point(id)} />
          ))}
          {mode === 'move' && (
            <MoveTiles
              game={game}
              allowed={allowed.sort(
                (a, b) => distance(a, tile) - distance(b, tile),
              )}
              center={camera.center}
              move={move}
            />
          )}
          {game.pilots.map((u) => (
            <Unit
              key={u.id}
              name={u.kind}
              id={u.at}
              expanded={mode === 'orbit' && u === unit}
              active={u === unit}
              select={select}
              swap={() => select(game.pilots.find((p) => p !== unit).id)}
            />
          ))}
          {!winner && !walking && (
            <Orbit
              {...{ mode, unit, select, command, vault }}
              openVault={() => setPanel(vault)}
            />
          )}
        </div>
        {!winner && (
          <>
            <Hud
              setPanel={setPanel}
              camera={camera}
              recenter={() => {
                setPreview(null);
                camera.center(tile);
              }}
            />
            {side && (
              <div
                className={'combat ' + side}
                role="group"
                aria-label={side + ' · ' + unit.hp + ' HP'}
              >
                <Control
                  icon="check"
                  label="End turn"
                  disabled={walking}
                  onClick={() => {
                    cancel();
                    send({ type: 'end' });
                  }}
                />
                <Control
                  icon="flag"
                  label="Resign"
                  onClick={(e) =>
                    exit(e.currentTarget.parentElement, () => {
                      cancel();
                      send({ type: 'resign' });
                    })
                  }
                />
              </div>
            )}
            <div className="map-actions">
              {preview && (
                <Control
                  icon="folder"
                  label={'Open ' + preview.name}
                  onClick={() => setPanel(preview)}
                />
              )}
              {(walking || aiming || mode === 'move') && (
                <Control
                  icon="close"
                  label={
                    walking
                      ? 'Stop walking'
                      : aiming
                        ? 'Cancel targeting'
                        : 'Cancel move'
                  }
                  onClick={cancel}
                />
              )}
            </div>
            <output key={game.notice}>{game.message}</output>
          </>
        )}
        <Award game={game} />
      </section>
      {panel === 'Atlas' && (
        <Atlas game={game} close={close} focus={focus} open={setPanel} />
      )}
      {game.dead && <Death respawn={respawn} />}
      {panel === 'Battle' && (
        <WarRoom
          {...{ game, close }}
          earned={game.medals}
          join={(team) => {
            send({ type: 'join', team });
            close();
            setMode('idle');
            camera.center(tile);
          }}
        />
      )}
      {panel === 'Profile' && <Profile close={close} />}
      {panel === 'Vaults' && <ProjectIndex {...{ close, setPanel }} />}
      {panel?.name && (
        <ProjectDrawer
          key={panel.id}
          vault={panel}
          close={close}
          open={setPanel}
        />
      )}
    </>
  );
}
