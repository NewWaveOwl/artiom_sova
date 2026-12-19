import { memo, useEffect, useRef, useState } from 'react';
import { turnSeconds } from '../actions/startGame';
import { terrainIds, distance } from '../utils/hexCoordinates';
import Terrain from './board/Terrain';
import Fog from './board/Fog';
import Beacon from './board/Beacon';
import { HealingTower } from './board/Battlefield';
import { daylight, towerPhase } from './board/daylight';
import { sprite } from './board/Unit';
import { drawDay } from '../motion/drawDay';
import { Glyph } from './hud/Control';
import './DayStudy.css';

const ideas = [
  [
    'Sun & moon',
    'Watch the reflection travel across the water. A new turn begins at sunrise, noon, sunset and midnight.',
  ],
  [
    'Sundial',
    'A shadow circles the robot. Each time it reaches a large stone, a new turn begins.',
  ],
  [
    'Cloudbreak',
    'A shaft of light crosses the robot as each turn begins. At dusk it turns to moonlight.',
  ],
  [
    'Tower lights',
    'A spark circles each healing tower once per turn, glowing gold by day and ice blue at night.',
  ],
  [
    'Flyover',
    'A flock passes over the map as each turn begins. Birds fly by day and bats by night.',
  ],
];
const speed = 6;
const phases = ['Dawn', 'Noon', 'Dusk', 'Midnight'];
const known = new Set(
  [...terrainIds].filter(
    (id) => distance(id, '0,0') <= 3 && Number(id.split(',')[1]) > -4,
  ),
);
const vault = { id: '-2,-2', number: 3, name: 'TONKK', color: '#193039' };
const hidden = { ...vault, id: '2,-4' };

const Scene = memo(function Scene({ signal }) {
  return (
    <>
      <div className="world">
        <Terrain />
        <Fog explored={known} />
        <Beacon vault={vault} />
        <Beacon vault={hidden} veiled />
        <HealingTower id="2,0" signal={signal} />
        <HealingTower id="-2,2" signal={signal} />
        <HealingTower id="-2,-4" veiled />
      </div>
      <div className="light" />
    </>
  );
});

export default function DayStudy() {
  const [idea, pick] = useState(0);
  const [playing, play] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const time = useRef(0.12);
  const field = useRef(null),
    canvas = useRef(null),
    slider = useRef(null);
  const paint = useRef(null);
  useEffect(() => {
    const node = field.current,
      screen = canvas.current;
    const ctx = screen.getContext('2d');
    let w, h, scale, frame, last, step;
    function draw() {
      const t = time.current;
      const tick = Math.floor(t * 4 * turnSeconds);
      if (tick !== step) {
        step = tick;
        for (const [key, val] of Object.entries(
          daylight(tick / (4 * turnSeconds)),
        ))
          node.style.setProperty(key, val);
        slider.current.value = t;
        slider.current.setAttribute(
          'aria-valuetext',
          phases[Math.floor(t * 4) % 4],
        );
      }
      if (idea === 3) {
        const phase = t * 4;
        for (const [key, value] of Object.entries(
          towerPhase({
            turn: Math.floor(phase) + 1,
            second: (phase % 1) * turnSeconds,
          }),
        ))
          node.style.setProperty(key, value);
      } else drawDay(ctx, idea, t, w, h, scale);
    }
    function fit() {
      w = node.clientWidth;
      h = node.clientHeight;
      if (!w || !h) return;
      scale = Math.min(1.27, w / 535, h / 596);
      node.style.setProperty('--scene-scale', scale);
      const ratio = Math.min(2, devicePixelRatio);
      screen.width = w * ratio;
      screen.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    }
    function animate(now) {
      if (last === undefined) last = now;
      if (now - last >= 1000 / 30) {
        time.current =
          (time.current +
            (Math.min(100, now - last) * speed) / (4000 * turnSeconds)) %
          1;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(fit);
    resize.observe(node);
    fit();
    paint.current = draw;
    if (playing) frame = requestAnimationFrame(animate);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing, idea]);
  function seek(n) {
    play(false);
    time.current = n;
    paint.current?.();
  }
  return (
    <section className="day-study">
      <nav aria-label="Time of day concepts">
        {ideas.map(([label], i) => (
          <button key={label} aria-pressed={idea === i} onClick={() => pick(i)}>
            <b>0{i + 1}</b> {label}
          </button>
        ))}
      </nav>
      <div
        className="day-scene"
        ref={field}
        data-paused={!playing}
        aria-hidden="true"
      >
        <Scene signal={idea === 3} />
        <canvas ref={canvas} />
        <div className="study-pilot">
          <img src={sprite('Breacher')} alt="" />
        </div>
      </div>
      <div className="day-caption">
        <div>
          <h1>{ideas[idea][0]}</h1>
          <p>{ideas[idea][1]}</p>
        </div>
        <div className="day-player">
          <button
            aria-label={playing ? 'Pause preview' : 'Play preview'}
            onClick={() => play(!playing)}
          >
            <Glyph icon={playing ? 'pause' : 'play'} />
          </button>
          <div>
            <input
              ref={slider}
              aria-label="Time of day"
              type="range"
              min="0"
              max="1"
              step="0.001"
              defaultValue=".12"
              onInput={(e) => seek(Number(e.target.value))}
            />
            <div className="day-phases">
              {[...phases, 'Dawn'].map((label, i) => (
                <button key={i} onClick={() => seek(i / 4)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <small>{speed}×</small>
        </div>
      </div>
    </section>
  );
}
