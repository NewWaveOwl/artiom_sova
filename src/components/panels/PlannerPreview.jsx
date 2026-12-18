import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../../config/animation';
import marker from '../../assets/projects/rnd_origin_marker.png?url';
import recenter from '../../assets/projects/rnd_recenter.png?url';
import './PlannerPreview.css';
const icons = import.meta.glob('../../assets/projects/web_vector_*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
});
const icon = (name) => (
  <img
    key={name}
    src={icons['../../assets/projects/web_vector_' + name + '.svg']}
    alt=""
  />
);
const desktop = 1200,
  phone = 390;

// Local adaptation of BrowserLayout.kt and WebPlannerContent.kt from RNDTransitMTL.
// The rail takes 72dp out of the available content width before the 820dp split.
function Planner() {
  return (
    <div className="planner" aria-hidden="true">
      <div className="planner-bar">
        {icon('menu')}
        <b>{icon('brand')} RND Transit</b>
        <div>
          <span>Compass</span>
          <span>Shared</span>
        </div>
        {icon('profile')}
      </div>
      <div className="planner-body">
        <div className="planner-rail">
          {['map', 'history', 'statistics', 'leaderboard', 'settings'].map(
            icon,
          )}
        </div>
        <div className="planner-main">
          <div className="planner-map">
            <img alt="" src={marker} />
            <img alt="" src={recenter} />
          </div>
          <div className="planner-controls">
            <div className="planner-mode">
              <b>Plan from here</b>Current location
              <div>Transport</div>
              <div className="mode-options">
                {['Walk', 'Bike', 'Bus', 'Metro', 'Train', 'REM'].map((m) => (
                  <span key={m}>
                    {icon(m === 'REM' ? 'train' : m.toLowerCase())}
                    {m}
                  </span>
                ))}
              </div>
              <div className="round-trip">Round trip</div>
              <span className="trip-options">Trip preferences</span>
            </div>
            <div className="planner-time">
              <b>Time available</b>
              <strong>30</strong>
              <div>
                {[15, 30, 45, 60].map((m) => (
                  <span key={m}>{m} min</span>
                ))}
              </div>
              <b>GO</b>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default function PlannerPreview() {
  const stage = useRef(null);
  const [width, setWidth] = useState(desktop);
  const tween = useRef(null);
  const [automatic, animate] = useState(false);
  function stop() {
    tween.current?.kill();
    animate(false);
  }
  function resize(to, delay = 0) {
    stop();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setWidth(to);
      return;
    }
    animate(true);
    const view = { width };
    tween.current = gsap.to(view, {
      width: to,
      duration: 1.65,
      delay,
      ease: 'power2.inOut',
      onComplete: () => animate(false),
      onUpdate: () => setWidth(Math.round(view.width)),
    });
  }
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) =>
      setBox({ w: r.width, h: r.height }),
    );
    observer.observe(stage.current);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      resize(phone, 2);
    return () => {
      observer.disconnect();
      tween.current?.kill();
    };
  }, []);
  const height = Math.round(
    700 + (140 * (desktop - width)) / (desktop - phone),
  );
  const scale = Math.min((box.w - 16) / width, (box.h - 16) / height);
  // Blend the layouts on either side of each container-query breakpoint.
  const edge =
    automatic && [540, 892].find((value) => Math.abs(width - value) < 55);
  const blend = edge ? (width - edge + 55) / 110 : 0;
  function layout(size, opacity) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: size,
          height,
          transformOrigin: 'left top',
          transform: 'scaleX(' + width / size + ')',
          opacity,
        }}
      >
        <Planner />
      </div>
    );
  }
  return (
    <div className="planner-preview">
      <div className="planner-tools">
        <button
          aria-pressed={width === desktop}
          onClick={() => resize(desktop)}
        >
          Desktop
        </button>
        <input
          type="range"
          aria-label="Preview width"
          aria-valuetext={width + ' pixels'}
          min={phone}
          max={desktop}
          value={width}
          dir="rtl"
          onPointerDown={stop}
          onChange={(e) => {
            stop();
            setWidth(Number(e.target.value));
          }}
        />
        <button aria-pressed={width === phone} onClick={() => resize(phone)}>
          Phone
        </button>
      </div>
      <div
        ref={stage}
        className="planner-stage"
        role="img"
        aria-label={
          width >= 892
            ? 'Desktop planner with transport and time side by side'
            : 'Narrow planner with time below transport'
        }
      >
        <div
          style={{
            width,
            height,
            transform:
              'translate(-50%, -50%) scale(' + Math.max(0, scale) + ')',
          }}
        >
          {edge ? (
            <>
              {layout(Math.min(width, edge - 1), 1)}
              {layout(Math.max(width, edge), blend)}
            </>
          ) : (
            layout(width, 1)
          )}
        </div>
      </div>
      <div className="preview-note">
        <span>{width} px</span>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap contributors
        </a>
      </div>
    </div>
  );
}
