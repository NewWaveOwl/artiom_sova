import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../../config/animation';
import marker from '../../assets/projects/rnd_origin_marker.png?url';
import recenter from '../../assets/projects/rnd_recenter.png?url';
import largePlan from '../../assets/projects/TransitDesktop.png?url';
import phonePlan from '../../assets/projects/TransitPhone.png?url';
import TransitTrip, { useTransitTrip } from './TransitTrip';
import Control from '../hud/Control';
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
const desktop = 1440,
  phone = 412;
// BrowserTransit.kt uses the shared mobile planner below 600 CSS pixels.
const mobileEdge = 600;

// Local adaptation of BrowserLayout.kt and WebPlannerContent.kt from RNDTransitMTL.
// The rail takes 72dp out of the available content width before the 820dp split.
function Planner({ onGo, children, active }) {
  return (
    <div className="planner">
      <div className="planner-bar">
        {icon('menu')}
        <b>{icon('brand')} RND Tranzit MTL</b>
        <div>
          <span>Compass</span>
          <span>Shared</span>
        </div>
        {icon('profile')}
      </div>
      <div className="planner-body">
        <div className={active ? 'planner-rail active-trip' : 'planner-rail'}>
          {[
            'map',
            ...(active ? ['flag'] : []),
            'history',
            'statistics',
            'leaderboard',
            'settings',
          ].map(icon)}
        </div>
        <div className="planner-main">
          {children || (
            <>
              <div className="planner-map">
                <img alt="" src={marker} />
                <img alt="" src={recenter} />
              </div>
              <div className="planner-controls">
                <div className="planner-mode">
                  <b>Plan from here</b>Current location
                  <div>Transport</div>
                  <div className="mode-options">
                    {['Walk', 'Bike', 'Bus', 'Metro', 'Train', 'REM'].map(
                      (m) => (
                        <span key={m}>
                          {icon(m === 'REM' ? 'train' : m.toLowerCase())}
                          {m}
                        </span>
                      ),
                    )}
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
                  <button className="tablet-go" onClick={onGo}>
                    GO
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
export default function PlannerPreview() {
  const stage = useRef(null);
  const [width, setWidth] = useState(() =>
    window.matchMedia('(max-width:599px)').matches ? phone : desktop,
  );
  const trip = useTransitTrip();
  const fullStage = useRef(null);
  const viewer = useRef(null);

  const [expanded, expand] = useState(false);
  const [fullSize, setFullSize] = useState({ w: 0, h: 0 });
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

    if (
      width === desktop &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      resize(phone, 2);
    return () => {
      observer.disconnect();

      tween.current?.kill();
    };
  }, []);
  useLayoutEffect(() => {
    if (!expanded) return;
    const observer = new ResizeObserver(([{ contentRect: r }]) =>
      setFullSize({ w: r.width, h: r.height }),
    );
    observer.observe(fullStage.current);
    return () => observer.disconnect();
  }, [expanded]);
  const height = 892 + (8 * (width - phone)) / (desktop - phone);
  const planning = trip.phase === 'plan';
  const edge =
    planning &&
    automatic &&
    [mobileEdge, 892, 1250].find((v) => Math.abs(width - v) < 55);
  function layout(size, opacity) {
    const mobile = size < mobileEdge;
    return (
      <div
        className="planner-layout"
        style={{
          width: size,
          height,
          transform: 'scaleX(' + width / size + ')',
          opacity,
        }}
      >
        {planning && (mobile || size >= 1250) ? (
          <>
            <img
              src={mobile ? phonePlan : largePlan}
              className="planner-capture"
              alt={
                mobile
                  ? 'Mobile planner with a floating time picker'
                  : 'Desktop planner with transport and time side by side'
              }
            />
            <button
              type="button"
              className={'demo-go ' + (mobile ? 'mobile-go' : 'desktop-go')}
              aria-label="GO"
              onClick={search}
            />
          </>
        ) : mobile ? (
          <TransitTrip trip={trip} compact />
        ) : (
          <Planner
            onGo={search}
            active={['travel', 'paused'].includes(trip.phase)}
          >
            {!planning && <TransitTrip trip={trip} />}
          </Planner>
        )}
      </div>
    );
  }
  function search() {
    stop();
    trip.act('search');
  }
  function zoom(open) {
    stop();
    if (open) {
      expand(true);
      viewer.current.showModal();
    } else viewer.current.close();
  }
  function preview(full) {
    const { w, h } = full ? fullSize : box;
    const scale = Math.max(0, Math.min((w - 16) / width, (h - 16) / height));
    return (
      <>
        <div className="planner-tools">
          <button
            className="demo-action"
            onClick={() => {
              stop();
              trip.act(trip.action);
            }}
          >
            {trip.label}
          </button>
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
          <Control
            label={full ? 'Close enlarged planner' : 'Enlarge planner'}
            icon={full ? 'close' : 'expand'}
            onClick={() => zoom(!full)}
          />
        </div>
        <div
          ref={full ? fullStage : stage}
          className="planner-stage"
          onClick={(e) => {
            if (!e.target.closest('button, input, textarea, label, a'))
              zoom(!full);
          }}
        >
          <div
            style={{
              width,
              height,
              transform: 'translate(-50%,-50%) scale(' + scale + ')',
            }}
          >
            {!full && expanded ? null : edge ? (
              <>
                {layout(Math.min(width, edge - 1), 1)}
                {layout(Math.max(width, edge), (width - edge + 55) / 110)}
              </>
            ) : (
              layout(width, 1)
            )}
          </div>
        </div>
        <div className="preview-note">
          <span role="status">Simulation · {trip.note}</span>
          {trip.phase === 'proposal' && !trip.returnMode && (
            <button onClick={search}>Try another</button>
          )}
          {!planning && !['review', 'search'].includes(trip.phase) && (
            <button onClick={() => trip.act('plan')}>Planner</button>
          )}
          <span>{width} px</span>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap contributors
          </a>
        </div>
      </>
    );
  }
  return (
    <div className="planner-preview">
      <div inert={expanded}>{preview(false)}</div>
      <dialog
        className="viewer planner-viewer"
        aria-label="RND Transit preview"
        ref={viewer}
        onClose={() => expand(false)}
        onCancel={(e) => e.stopPropagation()}
      >
        {expanded && preview(true)}
      </dialog>
    </div>
  );
}
