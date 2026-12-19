import { useState, useEffect, useRef } from 'react';
import owl from '../assets/game/ControlsOwlSignature.svg?url';
import { sprite } from './board/Unit';
import { Glyph } from './hud/Control';
import { HexAssembly } from './hud/Loading';
import './LoadingStudy.css';

const options = [
  'Owl Boot',
  'Hex Assembly',
  'Grid Runner',
  'Fog Reveal',
  'Signal',
];
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => 1 - (1 - clamp(n)) ** 3;
const between = (t, start, end) => clamp((t - start) / (end - start));
const duration = 3000; // Preview playback only, independent of real asset loading.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const robot = sprite('Breacher');
function Owl({ variant, p }) {
  const blink = Math.min(1, Math.abs(((p * 3) % 1) - 0.64) * 9);
  return (
    <div className="boot-owl">
      <img src={owl} alt="" />
      {variant === 0 && (
        <div className="boot-mask">
          {Array.from({ length: 10 }, (_, i) => {
            const fill = clamp(p * 10 - i);
            return (
              <i
                key={i}
                style={{
                  width: (Math.round(fill * 12) / 12) * 100 + '%',
                  opacity: 0.88 * (1 - between(p, 0.88, 1)),
                }}
              />
            );
          })}
        </div>
      )}
      {variant === 1 && <HexAssembly progress={p} />}
      {variant === 4 && (
        <svg className="signal-eyes" viewBox="0 0 42 42">
          <path
            fill="#344852"
            d="M8 17L15 18L20 24L13 26L9 23Z M34 17L27 18L22 24L29 26L33 23Z"
          />
          <path
            fill="#89d2dc"
            transform={
              'translate(0 22) scale(1 ' + blink + ') translate(0 -22)'
            }
            d="M9 18.4L15 19L18.7 24L13.4 25.1L9.9 22.5Z M33 18.4L27 19L23.3 24L28.6 25.1L32.1 22.5Z"
          />
        </svg>
      )}
    </div>
  );
}
function Sequence({ variant, t }) {
  const p = between(t, 0.19, 0.78);
  const runner = variant === 2;
  const fog = variant === 3;
  const start = ease(between(t, 0.1, 0.28));
  const arrive = ease(between(t, 0.78, 0.96));
  const cloud = fog
    ? ease(between(t, 0.16, 0.9))
    : ease(between(t, 0.69, 0.94));
  return (
    <div className="boot-scene" aria-hidden="true">
      <div
        className="boot-title"
        style={{
          opacity: 1 - ease(between(t, 0.02, 0.125)),
          transform: 'translateY(' + 12 * start + 'px)',
        }}
      >
        <strong>Artiom Sova</strong>
        <span className="key-prompt">
          Press <kbd>SPACE</kbd> to enter
        </span>
        <span className="tap-prompt">Tap to enter</span>
      </div>
      <div
        className="boot-mark"
        style={{
          transform:
            'translateY(' +
            (-82 + start * (runner ? 39 : variant === 4 ? 60 : 82)) +
            'px)',
          opacity: 1 - ease(between(t, fog ? 0.51 : 0.73, 0.87)),
        }}
      >
        <Owl variant={variant} p={p} />
      </div>
      {runner && (
        <div
          className="runner-line"
          style={{ opacity: ease(between(t, 0.15, 0.26)) * (1 - arrive) }}
        >
          <span style={{ width: (Math.floor(p * 24) / 24) * 100 + '%' }} />
          <img
            src={robot}
            alt=""
            style={{
              left: p * 100 + '%',
              transform:
                'translate(-50%, ' + (Math.floor(p * 20) % 2 ? -4 : 0) + 'px)',
            }}
          />
        </div>
      )}
      {variant === 4 && (
        <div
          className="signal-row"
          style={{ opacity: ease(between(t, 0.15, 0.26)) * (1 - arrive) }}
        >
          {[0, 1, 2].map((i) => (
            <i
              key={i}
              className="boot-hex"
              style={{
                background: p * 3 > i + 0.3 ? 'var(--blue)' : '#c4d5d4',
                transform:
                  'translateY(' +
                  -5 * Math.max(0, 1 - Math.abs(p * 3 - i - 0.4) * 3) +
                  'px)',
              }}
            />
          ))}
        </div>
      )}
      <div
        className="boot-fog"
        style={{
          opacity: cloud,
          transform: 'translateX(' + (-8 + cloud * 8) + '%)',
        }}
      />
      {fog && (
        <div
          className="boot-bank"
          style={{
            opacity: Math.sin(cloud * Math.PI),
            transform: 'translateX(' + (cloud * 58 - 28) + '%)',
          }}
        />
      )}
      <div
        className="boot-destination"
        style={{
          opacity: arrive,
          transform: 'translateY(' + (1 - arrive) * 16 + 'px)',
        }}
      >
        <img src={robot} alt="" />
        <strong className="key-prompt">Click to activate</strong>
        <strong className="tap-prompt">Tap to activate</strong>
      </div>
    </div>
  );
}
export default function LoadingStudy() {
  const [variant, pick] = useState(0);
  const [t, seek] = useState(() => (reduced() ? 0.53 : 0));
  const [playing, play] = useState(() => !reduced());
  const [run, replay] = useState(0);
  const progress = useRef(t);
  function update(value) {
    progress.current = value;
    seek(value);
  }
  function start(index) {
    pick(index);
    update(reduced() ? 0.53 : 0);
    play(!reduced());
    replay((n) => n + 1);
  }
  const toggle = () => {
    if (playing) play(false);
    else {
      if (progress.current >= 1) update(0);
      play(true);
    }
  };
  useEffect(() => {
    if (!playing) return;
    let last, frame;
    function tick(now) {
      last ??= now;
      if (now - last >= 32) {
        update(clamp(progress.current + (now - last) / duration));
        last = now;
      }
      if (progress.current >= 1) play(false);
      else frame = requestAnimationFrame(tick);
    }
    const pause = () => {
      if (document.hidden) play(false);
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', pause);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [playing, run]);
  useEffect(() => {
    function key(e) {
      if (e.code !== 'Space' || e.repeat || e.target.closest('button,a,input'))
        return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [playing]);
  return (
    <section className="boot-study" aria-label="Loading previews">
      <button
        type="button"
        className="boot-stage"
        onClick={toggle}
        aria-label={
          (playing ? 'Pause ' : t >= 1 ? 'Replay ' : 'Play ') + options[variant]
        }
      >
        <Sequence t={t} variant={variant} />
      </button>
      <div className="boot-footer motion-controls">
        <div className="boot-transport">
          <button className="play-again" onClick={toggle}>
            <Glyph icon={playing ? 'pause' : 'play'} compact />
            {playing ? 'Pause' : t >= 1 ? 'Replay' : 'Play'}
          </button>
          <input
            aria-label="Animation position"
            type="range"
            min="0"
            max="1000"
            value={Math.round(t * 1000)}
            onChange={(e) => {
              play(false);
              update(Number(e.target.value) / 1000);
            }}
          />
          <small>{((duration * t) / 1000).toFixed(1)} / 3s</small>
        </div>
        <div className="motion-options" aria-label="Choose an animation">
          {options.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={variant === i}
              onClick={() => start(i)}
            >
              <b>0{i + 1}</b>
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
