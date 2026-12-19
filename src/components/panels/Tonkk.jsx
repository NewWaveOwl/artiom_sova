import { useEffect, useRef, useState } from 'react';
import { newRun, advanceRun, cols, rows, hull } from '../../actions/tonkk';
import Control, { Glyph } from '../hud/Control';
import './Tonkk.css';
const directions = {
  ArrowUp: 'w',
  ArrowLeft: 'a',
  ArrowDown: 's',
  ArrowRight: 'd',
  KeyW: 'w',
  KeyA: 'a',
  KeyS: 's',
  KeyD: 'd',
  KeyF: 'f',
};
const keys = [
  ['w', 'Up'],
  ['a', 'Left'],
  ['s', 'Down'],
  ['d', 'Right'],
];
const position = ({ x, y }) => ({
  left: ((x - 0.5) / cols) * 100 + '%',
  top: ((y - 0.5) / rows) * 100 + '%',
});
function menu() {
  return {
    ...newRun(),
    status: 'ready',
    enemies: [
      { x: 5, y: 4 },
      { x: 26, y: 6 },
      { x: 10, y: 15 },
      { x: 29, y: 17 },
    ],
  };
}
export default function Tonkk() {
  const [game, draw] = useState(() => newRun());
  const running = game.status === 'playing';
  const engine = useRef(game),
    held = useRef(''),
    queue = useRef([]);
  function resetKeys() {
    held.current = '';
    queue.current = [];
  }
  function update(value) {
    resetKeys();
    engine.current = value;
    draw({ ...value });
  }
  function toggle() {
    const g = engine.current;
    update(
      g.status === 'playing'
        ? { ...g, status: 'paused' }
        : g.status === 'paused'
          ? { ...g, status: 'playing' }
          : newRun(),
    );
  }
  function press(key) {
    if (engine.current.status !== 'playing') return;
    if (queue.current.length < 4) queue.current.push(key);
    held.current = key === 'f' ? '' : key;
  }
  useEffect(() => {
    let frame, last;
    function loop(now) {
      const g = engine.current;
      if (g.status === 'playing') {
        const before = g.elapsed;
        advanceRun(
          g,
          last === undefined ? 0 : Math.min(250, now - last),
          () => queue.current.shift() || held.current,
        );
        if (g.elapsed !== before) draw({ ...g });
      }
      last = now;
      frame = requestAnimationFrame(loop);
    }
    function down(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const key = directions[e.code];
      if (key) {
        e.preventDefault();
        if (!e.repeat) press(key);
      } else if (
        ['KeyP', 'KeyY'].includes(e.code) ||
        (e.code === 'Escape' &&
          ['playing', 'paused'].includes(engine.current.status))
      ) {
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'Escape') update(menu());
        else if (e.code === 'KeyP' || engine.current.status !== 'playing')
          toggle();
      }
    }
    function up(e) {
      if (held.current === directions[e.code]) held.current = '';
    }
    function pause() {
      if (engine.current.status === 'playing') toggle();
    }
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', pause);
    if (running) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [running]);
  const lastMenu = useRef('ready');
  useEffect(() => {
    if (!running) lastMenu.current = game.status;
  }, [game.status]);
  const menuState = running ? lastMenu.current : game.status;
  const title = {
    won: 'You won',
    lost: 'Game over',
    paused: 'Paused',
    ready: 'Defeat 20 enemies',
  }[menuState];
  const action = {
    ready: 'Play',
    paused: 'Resume',
    lost: 'Try again',
    won: 'Play again',
  }[menuState];
  return (
    <div className="tonkk" data-running={running || game.status === 'paused'}>
      <div className="scoreline">
        <b aria-label={game.score / 5 + ' of 20 enemies defeated'}>
          {game.score / 5} / 20 defeated
        </b>
        <span>Ammo {game.ammo} / 3</span>
        <span className="mode-cue" key={String(game.turret)}>
          {game.turret ? 'Turret' : 'Drive'}
        </span>
        {running && (
          <Control label="Pause game" icon="pause" onClick={toggle} />
        )}
      </div>
      <div className="terminal" role="group" aria-label="TONKK playing field">
        <b className="tank" style={position(game)}>
          X
        </b>
        {hull(game).map((v, i) => (
          <b className="tank" key={'h' + i} style={position(v)}>
            H
          </b>
        ))}
        {game.enemies.map((v, i) => (
          <b className="enemy" key={'d' + i} style={position(v)}>
            D
          </b>
        ))}
        {game.shots.map((v, i) => (
          <b key={'o' + i} style={position(v)}>
            o
          </b>
        ))}
        {game.box && (
          <b className="ammo" style={position(game.box)}>
            A
          </b>
        )}
        <div className="run-menu" inert={running} aria-hidden={running}>
          <strong role="status">{title}</strong>
          {game.status === 'won' && (
            <span>
              Time-based score · {game.points.toLocaleString('en-US')}
            </span>
          )}
          <button onClick={toggle}>
            <Glyph icon="play" />
            {action}
          </button>
        </div>
      </div>
      <div className="drive">
        {keys.map(([key, label]) => (
          <Control
            key={key}
            icon="arrow"
            className={'key-' + key}
            label={(game.turret ? 'Shoot ' : 'Move ') + label}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              press(key);
            }}
            onLostPointerCapture={() => {
              if (held.current === key) held.current = '';
            }}
            onClick={(e) => {
              if (!e.detail) {
                press(key);
                held.current = '';
              }
            }}
            disabled={!running}
          />
        ))}
        <button
          className="turret-switch"
          disabled={!running}
          onClick={() => press('f')}
        >
          {game.turret ? 'Drive' : 'Turret'} <kbd>F</kbd>
        </button>
      </div>
      <div className="instructions">
        <b>WASD</b> to move or shoot. <b>F</b> switches modes. Keep <b>X</b> and{' '}
        <b>H</b> away from <em>D</em> and collect <strong>A</strong> to reload.{' '}
        <b>P</b> pauses. <b>Esc</b> returns to the menu.
      </div>
    </div>
  );
}
