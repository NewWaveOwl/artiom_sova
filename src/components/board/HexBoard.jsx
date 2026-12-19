import MobileMap from './MobileMap';
import { MapScene } from './MapArt';
import { usePixiBoard } from './usePixiBoard';
import { useCompactScreen } from '../../utils/useCompactScreen';
import MoveTiles from './MoveTiles';
import { exit } from '../../motion/exit';
import Death from '../hud/Death';
import {
  restore,
  saveExploration,
  medalKey,
  wakeKey,
  resetProgress,
} from '../../actions/exploration';
import { useState, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  startGame,
  bases,
  commandUnits,
  repairAmount,
  pendingOrders,
  inSight,
  player,
  pathsFor,
  closestVault,
  vaultAtPlayer,
  targets,
  medals,
} from '../../actions/startGame';
import { advanceTurn } from '../../actions/advanceTurn';
import {
  point,
  tileAt,
  distance,
  terrainIds,
} from '../../utils/hexCoordinates';
import { vaults } from '../../data/vaults';
import Highlights from './Highlights';
import Fog from './Fog';
import Unit, { sprite } from './Unit';
import Terrain from './Terrain';
import { Army, Sunlight } from './Battlefield';
import Beacon from './Beacon';
import Hud from '../hud/Hud';
import Orbit from '../hud/Orbit';
import Control, { Glyph } from '../hud/Control';
import Award from '../hud/Award';
import Profile from '../panels/Profile';
import Achievements from '../panels/Achievements';
import ProjectIndex from '../navigation/ProjectIndex';
import Atlas from '../navigation/Atlas';
import ProjectDrawer from '../panels/ProjectDrawer';
import { useWarmVault } from '../panels/vaultMedia';
import useCamera from './useCamera';
import { battleGuide } from './battleGuide';
import BattleBriefing from '../hud/BattleBriefing';
import SplitCommand from '../hud/SplitCommand';
import EndTurnDialog from '../hud/EndTurnDialog';
import { useMapLabels } from './useMapLabel';
import './HexBoard.css';

function Waypoint({ id, next }) {
  const here = point(id);
  const there = next && point(next);
  const heading = there
    ? Math.atan2(there.top - here.top, there.left - here.left)
    : 0;
  return (
    <span
      className="waypoint"
      style={{ ...here, '--heading': heading + 'rad' }}
      aria-hidden="true"
    >
      <Glyph icon={next ? 'arrow' : 'flag'} />
    </span>
  );
}

function readMedals() {
  try {
    const saved = JSON.parse(localStorage.getItem(medalKey) || '[]');
    return Array.isArray(saved)
      ? saved.filter((k) => Object.hasOwn(medals, k))
      : [];
  } catch {
    return [];
  }
}
const covered = new Set();
function firstVisit() {
  try {
    return localStorage.getItem(wakeKey) !== '1';
  } catch {
    return true;
  }
}
export default function HexBoard() {
  // A new session also drops the old camera, timers, paths and open panels.
  const [session, restart] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    function onReset(event) {
      if (event.key === wakeKey && event.newValue === null) restart();
    }
    window.addEventListener('storage', onReset);
    return () => window.removeEventListener('storage', onReset);
  }, []);
  function reset() {
    resetProgress();
    restart();
  }
  return <BoardSession key={session} reset={reset} />;
}

function BoardSession({ reset }) {
  const mobile = useCompactScreen();
  const [sleeping, sleep] = useState(firstVisit);
  const [guide, setGuide] = useState(null);
  function finishGuide() {
    setGuide(null);
    try {
      localStorage.setItem(wakeKey, '1');
    } catch {
      /* Private browsing */
    }
  }
  function activate() {
    const goal = closestVault(game, vaults);
    if (goal) {
      setGuide(goal);
      camera.frameRoute(tile, goal.id);
    } else finishGuide();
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
  const [production, showProduction] = useState(false);
  const [review, setReview] = useState(null);
  const [hidden, setHidden] = useState(() => document.hidden);
  const world = useRef(null);
  const land = useRef(null);
  const press = useRef(null);
  const unit = player(game),
    tile = unit.at;
  const vault = vaultAtPlayer(game, vaults);
  const [lesson, setLesson] = useState(0);
  const briefing = battleGuide(game, lesson);
  const tutorial = sleeping || !!guide || !!briefing;
  const blockingPanel = !!panel && panel !== 'Profile';
  const camera = useCamera(
    tutorial || blockingPanel || game.dead || review === 'confirm',
    ground,
    briefing?.at,
  );
  const { winner, side, selected } = game;
  const board = usePixiBoard(
    mobile,
    world,
    camera,
    blockingPanel || hidden || game.dead,
    briefing?.icon,
  );
  const roster = commandUnits(game);
  const onMap = roster.filter((u) => camera.visible(u.at));
  const pending = useMemo(() => pendingOrders(game), [game]);
  const explored = sleeping ? covered : winner ? terrainIds : game.explored;
  useMapLabels(
    world,
    camera.style.transform,
    mobile,
    !tutorial && !blockingPanel && !hidden,
    side,
    tile,
    explored.size,
    winner,
  );
  const setPanel = (value) => {
    if (winner && value) return;
    if (guide) {
      if (value?.id !== guide.id || vault?.id !== guide.id || mode !== 'idle')
        return;
      finishGuide();
    }
    if (value) {
      showProduction(false);
      setReview(null);
    }
    if (value?.name) send({ type: 'visit', id: value.id });
    highlight(null);
    showPanel(value);
  };
  useEffect(() => {
    if (!sleeping) saveExploration(game);
  }, [sleeping, game.explored.size, game.visited.size]);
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
      if (previousPanel.current === 'Achievements' && side) focusRobot();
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
  }, [panel, game.dead, sleeping, lesson]);
  const walking = game.path.length > 0;
  const paused = sleeping || blockingPanel || hidden || game.dead;
  useWarmVault(
    !paused && !winner && !briefing && !production,
    vaults,
    tile,
    guide?.id ?? game.path.at(-1),
    mobile,
  );
  function respawn() {
    setPreview(null);
    highlight(null);
    setMode('idle');
    camera.center('0,0');
    send({ type: 'respawn' });
  }
  const repairing = mode === 'repair';
  const aiming = mode === 'attack' || mode === 'displace' || repairing;
  const options = aiming ? targets(game, mode) : [];
  const allowed = useMemo(() => {
    if (mode !== 'move') return [];
    if (guide) return [guide.id];
    const choices = [...pathsFor(game).keys()];
    // Routes already arrive in walking order. Only the desktop button list
    // needs to be sorted by straight-line distance for tab navigation.
    return mobile
      ? choices
      : choices.sort((a, b) => distance(a, tile) - distance(b, tile));
  }, [mode, game, tile, mobile, guide]);
  const close = () => setPanel(null);
  const unlocked = game.medals.join(',');
  useEffect(() => {
    function visibility() {
      setHidden(document.hidden);
    }
    visibility();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pageshow', visibility);
    return () => {
      window.removeEventListener('pageshow', visibility);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
  useEffect(() => {
    if (!unlocked) return;
    const all = [...new Set([...readMedals(), ...unlocked.split(',')])];
    try {
      localStorage.setItem(medalKey, JSON.stringify(all));
    } catch {
      /* Private browsing. */
    }
  }, [unlocked]);
  useEffect(() => {
    // Freeze the armies until the tutorial finishes, but let the guided walk run.
    if (paused || guide || (!winner && side)) return;
    const t = setInterval(() => send({ type: 'tick' }), 1000);
    return () => clearInterval(t);
  }, [paused, guide, side, winner]);
  useEffect(() => {
    if (!walking || paused) return;
    // Give the visitor time to tap a vault along the route before walking on.
    const t = setTimeout(() => send({ type: 'step' }), vault ? 1400 : 330);
    return () => clearTimeout(t);
  }, [walking, paused, tile, vault]);
  useEffect(() => {
    if (!side) setLesson(0);
    if (!side || winner || game.dead) showProduction(false);
    if (game.dead || winner) showPanel(null);
    if (game.dead || winner || !side) setMode('idle');
  }, [game.dead, winner, side]);
  useEffect(() => {
    camera.center(tile);
  }, [tile, camera.center]);
  useEffect(() => {
    if (!guide || walking || tile === guide.id) return;
    const reframe = () => camera.frameRoute(tile, guide.id);
    window.addEventListener('resize', reframe);
    return () => window.removeEventListener('resize', reframe);
  }, [guide, tile, walking, camera.frameRoute]);
  useEffect(() => {
    if (mode === 'orbit')
      document
        .querySelector(
          '.orbit .hint-action, .orbit:not(:has(.hint-action)) button:not(:disabled)',
        )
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
  function openHQ() {
    if (!side || winner || tutorial || game.dead) return;
    setReview(null);
    setPreview(null);
    showPanel(null);
    setMode('idle');
    send({ type: 'cancel' });
    camera.headquarters(bases[side], mobile);
    showProduction(true);
  }
  function select(name, fromDrawer = false) {
    if (tutorial) return;
    const target = roster.find((u) => u.id === name);
    if (!target) return;
    setReview(null);
    showProduction(false);
    setPreview(null);
    setMode(
      !fromDrawer && name === selected && mode === 'orbit' ? 'idle' : 'orbit',
    );
    send({ type: 'select', name });
    camera.center(target.at);
  }
  const swap =
    roster.length > 1
      ? () => select(roster[(roster.indexOf(unit) + 1) % roster.length].id)
      : undefined;
  function reviewUnit(next) {
    select(next.id, true);
    setReview('review');
    send({ type: 'note', message: 'Press ✓ to skip the remaining units.' });
  }
  function skipUnit() {
    if (walking || unit.acted) return;
    send({ type: 'skip', id: unit.id });
    const next = pending.find((u) => u.id !== unit.id);
    if (next) reviewUnit(next);
    else {
      setReview(null);
      setMode('idle');
      focusRobot();
      send({
        type: 'note',
        message: 'All units finished. Press ✓ to end the turn.',
      });
    }
  }
  function finishTurn() {
    cancel();
    send({ type: 'dismissNotice', id: game.notice });
    send({ type: 'end' });
  }
  // Only an explicit click here or in the confirmation may advance the turn.
  function requestEnd() {
    if (walking || tutorial || !side || game.dead || winner) return;
    if (!pending.length) finishTurn();
    else if (review === 'review') setReview('confirm');
    else reviewUnit(pending[0]);
  }
  function command(next) {
    if (guide && (next !== 'move' || mode !== 'orbit')) return;
    if (review) send({ type: 'dismissNotice', id: game.notice });
    setReview(null);
    if (next === 'shield') {
      send({ type: 'ability', mode: next });
      setMode('idle');
      return;
    }
    if (next === 'move' && !pathsFor(game).size) {
      send({
        type: 'note',
        message: 'No open route.',
      });
      return;
    }
    if (next !== 'move' && !targets(game, next).length) {
      send({
        type: 'note',
        message:
          next === 'repair'
            ? 'Move next to a damaged allied robot.'
            : 'No target in range · Move closer first.',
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
    if (guide && (mode !== 'move' || at !== guide.id)) return;
    setPreview(null);
    setMode('idle');
    send({ type: 'move', at });
  }
  function cancel() {
    if (tutorial) return;
    setReview(null);
    showProduction(false);
    focusRobot();
    camera.center(tile);
    setMode('idle');
    send({ type: 'cancel' });
  }
  function ground(e) {
    if (
      tutorial ||
      (mode === 'move' ? !mobile : !!side) ||
      winner ||
      aiming ||
      e.target.closest('button')
    )
      return;
    const origin = world.current.getBoundingClientRect();
    const x = (e.clientX - origin.left) / camera.scale;
    const y = (e.clientY - origin.top) / camera.scale;
    const at = tileAt(x, y);
    if (at && at !== tile && (mode !== 'move' || allowed.includes(at)))
      move(at);
  }
  return (
    <>
      <section
        data-production={production || undefined}
        inert={game.dead || panel === 'Atlas' || !!briefing}
        data-briefing={briefing?.icon}
        className={
          'viewport ' +
          (sleeping
            ? 'starting'
            : winner
              ? 'won ' + winner
              : side
                ? 'combat-mode'
                : 'exploring')
        }
        {...(tutorial
          ? {
              // Only a deliberate tap or a fresh keyboard activation advances a step.
              onPointerDownCapture(e) {
                if (!e.target.closest('button:enabled')) e.preventDefault();
                press.current = e.isPrimary
                  ? { x: e.clientX, y: e.clientY }
                  : null;
              },
              onPointerMoveCapture(e) {
                const p = press.current;
                if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10)
                  press.current = null;
              },
              onPointerCancelCapture() {
                press.current = null;
              },
              onClickCapture(e) {
                if (e.detail && !press.current) {
                  e.preventDefault();
                  e.stopPropagation();
                }
                press.current = null;
              },
            }
          : camera.events)}
        aria-label={sleeping ? 'Activate your robot' : undefined}
        data-mobile={mobile || undefined}
        data-paused={blockingPanel || hidden || undefined}
        data-guide={guide ? mode : undefined}
        onKeyDownCapture={(e) => {
          if (
            (tutorial || side) &&
            e.repeat &&
            (e.key === 'Enter' || e.code === 'Space')
          )
            e.preventDefault();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !production) {
            if (mode !== 'idle' || walking) e.preventDefault();
            cancel();
          }
        }}
      >
        {!sleeping && <Sunlight game={game} mobile={mobile} />}
        {board.enabled && (
          <canvas
            ref={board.canvas}
            hidden
            className="pixi-map"
            aria-hidden="true"
          />
        )}
        <MapScene.Provider value={board.scene}>
          <div ref={world} className="world" style={camera.style}>
            {mobile || board.enabled ? (
              <MobileMap
                land={land}
                explored={explored}
                upload={board.upload}
                fallbackRenderer={board.fallback}
              />
            ) : (
              <>
                <Terrain />
                <Fog explored={explored} />
              </>
            )}
            {sleeping ? (
              <button
                className="power-on unit visitor"
                style={point(tile)}
                aria-label="Power on Breacher"
                autoFocus
                onClick={activate}
              >
                <img src={sprite('Breacher')} alt="" draggable="false" />
                <span>
                  <strong className="key-prompt">Click to activate</strong>
                  <strong className="tap-prompt">Tap to activate</strong>
                </span>
              </button>
            ) : (
              <>
                <Highlights
                  game={game}
                  tower={tower}
                  moves={allowed}
                  compact={mobile}
                />
                {vaults.map((v) => (
                  <Beacon
                    key={v.id}
                    vault={v}
                    veiled={!inSight(game, v.id)}
                    occupied={roster.some((p) => p.at === v.id)}
                  />
                ))}
                <Army
                  roster={onMap}
                  visible={camera.visible}
                  quiet={blockingPanel || hidden}
                  openHQ={openHQ}
                  objective={
                    briefing?.icon === 'attack' ? briefing.enemy : undefined
                  }
                  mobile={mobile || !!board.scene}
                  highlight={highlight}
                  game={game}
                  targets={repairing ? [] : options}
                  choose={choose}
                />
                {game.path.map((id, index) => (
                  <Waypoint key={id} id={id} next={game.path[index + 1]} />
                ))}
                {mode === 'move' && (
                  <MoveTiles
                    compact={mobile}
                    game={game}
                    allowed={allowed}
                    center={camera.center}
                    destination={guide}
                    move={move}
                  />
                )}
                {onMap.map((u) => (
                  <Unit
                    key={u.id}
                    unitId={u.id}
                    repair={
                      repairing && options.includes(u) ? repairAmount(u) : 0
                    }
                    disabled={!!guide || (repairing && !options.includes(u))}
                    name={u.kind}
                    team={side}
                    id={u.at}
                    expanded={mode === 'orbit' && u === unit}
                    active={briefing ? briefing.pilot === u.id : u === unit}
                    select={repairing ? choose : select}
                    swap={swap}
                  />
                ))}
              </>
            )}
          </div>
        </MapScene.Provider>
        {!sleeping && (
          <>
            <div className="action-layer" style={camera.style}>
              {guide && mode === 'move' && allowed.includes(guide.id) && (
                <div className="vault-cue" style={point(guide.id)}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => move(guide.id)}
                  >
                    Go here
                  </button>
                </div>
              )}
              {briefing && (
                <div
                  className="briefing-marker"
                  key={briefing.icon}
                  style={point(briefing.at)}
                >
                  <Glyph icon={briefing.icon} />
                </div>
              )}
              {!winner && !briefing && !production && (
                <Orbit
                  key={tile}
                  {...{ mode, unit, swap, command }}
                  skip={side ? skipUnit : undefined}
                  hint={guide ? 'Move' : null}
                >
                  {vault &&
                    (mode === 'idle' || mode === 'orbit') &&
                    !blockingPanel &&
                    !preview && (
                      <Control
                        autoFocus={!walking && !panel && mode === 'idle'}
                        label="Open vault"
                        icon="folder"
                        className={guide ? 'arrival hint-action' : 'arrival'}
                        data-hint={guide ? 'Open vault' : undefined}
                        onClick={() => {
                          setMode('idle');
                          setPanel(vault);
                        }}
                      />
                    )}
                </Orbit>
              )}
            </div>
            {!winner && !guide && !briefing && (
              <>
                <Hud
                  setPanel={setPanel}
                  camera={camera}
                  recenter={() => {
                    showProduction(false);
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
                      className={
                        !pending.length && !walking ? 'turn-ready' : ''
                      }
                      onClick={requestEnd}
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
          </>
        )}
      </section>
      {side && !winner && !tutorial && !game.dead && !panel && (
        <SplitCommand
          game={game}
          roster={roster}
          pending={pending}
          requestEnd={requestEnd}
          reviewing={!!review}
          send={send}
          production={production}
          openHQ={openHQ}
          closeHQ={() => {
            showProduction(false);
            focusRobot();
          }}
          select={(id) => select(id, true)}
          mobile={mobile}
        />
      )}
      {review === 'confirm' && (
        <EndTurnDialog
          count={pending.length}
          resume={() => setReview('review')}
          finish={finishTurn}
        />
      )}
      {briefing && (
        <BattleBriefing
          scene={briefing}
          advance={() => setLesson(lesson + 1)}
          finish={() => {
            setLesson(null);
            setPreview(null);
            camera.center(tile);
            send({ type: 'dismissNotice', id: game.notice });
          }}
        />
      )}
      {panel === 'Atlas' && (
        <Atlas
          game={game}
          close={close}
          focus={focus}
          open={setPanel}
          land={mobile ? land : null}
        />
      )}
      {game.dead && <Death respawn={respawn} />}
      {panel === 'Achievements' && (
        <Achievements
          {...{ game, close, reset }}
          join={(team) => {
            send({ type: 'join', team });
            setPreview(null);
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
