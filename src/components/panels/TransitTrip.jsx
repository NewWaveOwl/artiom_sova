import {
  useEffect,
  useReducer,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  tripCamera,
  mapWidth,
  mapHeight,
  initialTrip,
  messages,
  position,
  searchMs,
  tripMs,
  tripStep,
  walks,
} from '../../actions/transitDemo';
import { useCompactScreen } from '../../utils/useCompactScreen';
import mobileMap from '../../assets/compact/transit-downtown.webp?url';
import map from '../../assets/projects/transit-downtown.webp?url';
import marker from '../../assets/projects/rnd_origin_marker.png?url';
import recenter from '../../assets/projects/rnd_recenter.png?url';
import firstTrip from '../../assets/projects/web_badge_first_trip_active.png?url';
import firstKm from '../../assets/projects/web_badge_first_km_active.png?url';
import TripReview from './TripReview';
import './TransitTrip.css';

export function useTransitTrip() {
  const mobile = useCompactScreen();
  const [expanded, setExpanded] = useState(false);
  const [state, dispatch] = useReducer(tripStep, initialTrip);
  const { phase, elapsed, index, returnMode } = state;
  const [info, setInfo] = useState(false);
  const hasArrived = useRef(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showAwards, setShowAwards] = useState(false);
  useEffect(() => {
    if (phase !== 'done') return;
    if (!hasArrived.current) {
      setShowAwards(true);
      hasArrived.current = true;
    }
    const timeout = setTimeout(() => setShowAwards(false), 6000);
    return () => {
      clearTimeout(timeout);
      setShowAwards(false);
    };
  }, [phase]);
  useEffect(() => {
    if (phase !== 'search' && phase !== 'travel') return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const interval =
      phase === 'search' ? 100 : reduced ? 1000 : mobile ? 32 : 16;
    let frame, previous;
    function tick(time) {
      previous ??= time;
      const ms = time - previous;
      if (ms >= interval) {
        dispatch({ type: 'tick', ms });
        previous = time;
      }
      frame = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(frame);
      previous = undefined;
      if (!document.hidden) frame = requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange', visibility);
    visibility();
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      cancelAnimationFrame(frame);
    };
  }, [phase, mobile]);
  const outbound = walks[index] ?? walks[0];
  const walk =
    returnMode === 'fast' ? { ...outbound, ...outbound.fast } : outbound;
  function act(type) {
    if (type === 'review') {
      setStep(0);
      setAnswers({});
    }
    if (!['pause', 'resume'].includes(type)) {
      setInfo(false);
      setExpanded(false);
    }
    if (type === 'search') {
      const choices = walks.map((_, i) => i).filter((i) => i !== index);
      dispatch({
        type,
        index: choices[Math.floor(Math.random() * choices.length)],
      });
    } else dispatch({ type });
  }
  const progress = phase === 'search' ? 0 : elapsed / tripMs;
  const status = messages[Math.floor((elapsed / searchMs) * messages.length)];
  const [label, action, note] = {
    plan: ['Find route', 'search', '30 min walk'],
    search: returnMode
      ? ['Cancel return', 'arrival', 'Finding your way back']
      : ['Stop search', 'plan', status],
    proposal: returnMode
      ? ['Start return', 'back', 'Return to your starting point']
      : ['Start walk', 'start', walk.name + ' · ' + walk.km + ' km'],
    travel: ['Pause', 'pause', walk.name],
    paused: ['Resume', 'resume', 'Trip paused'],
    returned: ['Replay', 'start', 'Back at the start'],
    review: ['Planner', 'plan', 'Practice review · nothing is sent'],
    done: ['Replay', 'start', 'Destination reached'],
  }[phase];
  return {
    walk,
    phase,
    progress,
    act,
    status,
    label,
    action,
    note,
    expanded,
    setExpanded,
    returnMode,
    info,
    setInfo,
    showAwards,
    step,
    setStep,
    answers,
    setAnswers,
  };
}

function WalkingMap({
  walk,
  phase,
  progress,
  expanded,
  setExpanded,
  returnMode,
  compact,
}) {
  const mobile = useCompactScreen();
  const points = returnMode ? walk.back : walk.points;
  const active = phase === 'travel' || phase === 'paused';
  const finished = phase === 'done' || phase === 'returned';
  const destination = returnMode ? 'Pinned location' : 'Random destination';
  const [endX, endY] = points.at(-1);
  const { x, y, angle, segment, next, untilTurn } = position(points, progress);
  const searching = phase === 'search';
  const svg = useRef(null);
  const [camera, setCamera] = useState(null);
  useLayoutEffect(() => {
    if (searching && !returnMode) {
      setCamera(null);
      return;
    }
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width, height },
        },
      ]) => {
        if (width && height)
          setCamera(tripCamera(points, width, height, compact));
      },
    );
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, [searching, points, returnMode, compact]);
  const scale = camera?.scale ?? 1;
  const distance = Math.max(1, Math.round(untilTurn * walk.km * 1000));
  const onStreet = returnMode ? segment === 0 : segment >= walk.streetStart;
  const section = progress < 0.025 ? 1 : progress > 0.985 ? 3 : 2;
  const headline =
    section === 1
      ? 'Start towards ' + destination
      : section === 3
        ? 'Arrive at ' + destination
        : onStreet
          ? 'Continue on ' + walk.street
          : 'Continue with Walk';
  return (
    <div className="walking-map">
      {active && (
        <button
          type="button"
          className="walk-guide"
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse directions' : 'Expand directions'}
          onClick={() => setExpanded(!expanded)}
        >
          <b>{headline}</b>
          {expanded && (
            <>
              <b>Section {section} of 3: Walk</b>
              <span>
                Now: Continue with Walk{onStreet ? ' on ' + walk.street : ''}
              </span>
              <span>
                Next: In {distance} m, {next}
              </span>
            </>
          )}
        </button>
      )}
      <div className="trip-map-frame">
        <svg
          aria-hidden="true"
          ref={svg}
          viewBox={
            camera
              ? [camera.x, camera.y, camera.w, camera.h].join(' ')
              : [0, 0, mapWidth, mapHeight].join(' ')
          }
          preserveAspectRatio="xMidYMid slice"
        >
          <image
            href={mobile ? mobileMap : map}
            width={mapWidth}
            height={mapHeight}
          />
          {(!searching || returnMode) && (
            <>
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                <polyline
                  points={points.join(' ')}
                  stroke="white"
                  strokeWidth={14 / scale}
                />
                <polyline
                  points={points.join(' ')}
                  stroke="#d55e00"
                  strokeWidth={7 / scale}
                />
                <polyline
                  points={points.join(' ')}
                  stroke="white"
                  strokeOpacity=".72"
                  strokeWidth={2 / scale}
                  pathLength="1"
                  strokeDasharray={progress + ' 1'}
                />
              </g>
              <circle
                cx={points[0][0]}
                cy={points[0][1]}
                r={8 / scale}
                stroke="white"
                strokeWidth={3 / scale}
                fill="#0076b3"
              />
              <g
                transform={
                  'translate(' +
                  endX +
                  ' ' +
                  endY +
                  ') scale(' +
                  0.8 / scale +
                  ')'
                }
              >
                <circle r="23" fill="#ffba00" stroke="white" strokeWidth="2" />
                <path
                  d="M-7 11V-10H1L3 -7H10V3H2L0 0H-7"
                  fill="none"
                  stroke="#28454c"
                  strokeWidth="3.5"
                />
              </g>
            </>
          )}
          {!finished && !searching && (
            <image
              href={marker}
              x={-18 / scale}
              y={-18 / scale}
              width={36 / scale}
              height={36 / scale}
              transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}
            />
          )}
        </svg>
        {searching && !returnMode && <i className="pin" />}
        {!finished && !searching && <img src={recenter} alt="" />}
        {compact && (
          <>
            <div className="trip-profile" aria-hidden="true" />
            {!searching && !finished && (
              <span className="map-caption">
                {active ? 'Sample trip' : 'Generated trip'} · {walk.name}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
function Search({ trip: { status, act, returnMode } }) {
  return (
    <div className="search-panel">
      {returnMode && (
        <>
          <strong>Finding your way back</strong>
          <span>
            {returnMode === 'same'
              ? 'Using the transport selected for your outbound trip.'
              : 'Looking for the fastest way back.'}
          </span>
        </>
      )}
      <div className="search-meter" aria-hidden="true" />
      {!returnMode && <strong>{status}</strong>}
      <span>
        {returnMode
          ? 'Random destination → Pinned location'
          : 'Checking routes for 30 minutes with Walk. Your choices stay saved.'}
      </span>
      <button onClick={() => act(returnMode ? 'arrival' : 'plan')}>
        {returnMode ? 'Cancel return' : 'Cancel search'}
      </button>
    </div>
  );
}

function Proposal({ trip: { walk, act, returnMode }, compact }) {
  if (returnMode)
    return (
      <div className="return-panel">
        <strong>
          {returnMode === 'same'
            ? 'Back with the same transport'
            : 'Fastest way back'}
        </strong>
        <div>
          <b>Return to your starting point</b>
          <br />
          {walk.minutes} min · {walk.km} km · Walk
        </div>
        <span>Destination · Pinned location</span>
        <button className="trip-primary" onClick={() => act('back')}>
          Start return trip
        </button>
        <button onClick={() => act('arrival')}>Change return options</button>
      </div>
    );
  return (
    <>
      <strong>{walk.name}</strong>
      {compact ? (
        <b>30 min ({walk.km} km)</b>
      ) : (
        <>
          <span>
            {walk.walking + 1} min · {walk.km} km
          </span>
          <span>Generated route</span>
          <b>Pinned location</b>
        </>
      )}
      <div className="walk-leg">
        Walking <span>{walk.walking} min</span>
      </div>
      <div className="trip-buttons">
        <button onClick={() => act('search')}>Generate another</button>
        <button onClick={() => act('plan')}>Edit settings</button>
      </div>
      <button className="trip-primary" onClick={() => act('start')}>
        Start Trip
      </button>
    </>
  );
}

function Legs({ walk, returnMode }) {
  const [from, to] = ['Pinned location', 'Random destination'];
  return (
    <div className="walk-legs">
      <b>{returnMode ? to : from}</b>
      <div className="walk-leg">Walk</div>
      <div className="walk-leg">
        Walk<span>{walk.walking} min</span>
      </div>
      <div className="walk-leg">Walk</div>
      <b>{returnMode ? from : to}</b>
    </div>
  );
}

function ActiveTrip({ trip, compact }) {
  const { phase, progress, walk, act, returnMode, setInfo } = trip;
  const percent = Math.floor(progress * 100);
  const remaining = 1 - progress;
  const paused = phase === 'paused';
  const bar = (
    <div
      className="walk-progress"
      role="progressbar"
      aria-label="Trip progress"
      aria-valuenow={percent}
    >
      <div style={{ width: percent + '%' }} />
      {compact && (
        <span
          style={{ left: percent + '%' }}
          className={percent < 22 ? 'ahead' : ''}
        >
          {percent}%
        </span>
      )}
    </div>
  );
  const infoButton = (
    <button onClick={() => setInfo(true)}>Trip information</button>
  );
  const controls = (
    <div className="trip-buttons">
      {!compact && infoButton}
      <button className="trip-primary" onClick={() => act('finish')}>
        {returnMode ? "I'm back at the start" : 'Finish trip'}
      </button>
      <button onClick={() => act(returnMode ? 'arrival' : 'plan')}>
        {compact ? 'Cancel' : 'Cancel trip'}
      </button>
    </div>
  );
  return compact ? (
    <div className="walk-mobile">
      {returnMode && <b>Returning to your start</b>}
      <span>
        {returnMode ? 'Return' : 'Current'} trip · {walk.name}
      </span>
      <strong>{Math.ceil(remaining * walk.minutes)} min remaining</strong>
      <span>{(walk.km * remaining).toFixed(1)} km · Walk</span>
      <b>{paused ? 'Trip paused' : 'Estimated progress'}</b>
      {bar}
      {controls}
      {infoButton}
    </div>
  ) : (
    <div className="walk-desktop">
      <div>
        <b>{returnMode ? 'Returning to your start' : 'Your trip'}</b>
        <strong>{walk.name}</strong>
        <span>
          {walk.minutes} min · {walk.km} km · Walk
        </span>
        <div className="trip-stats">
          <div>
            Travel time<b>{walk.minutes} min</b>
          </div>
          <div>
            Distance<b>{walk.km} km</b>
          </div>
        </div>
        <small>
          {percent}% · {paused ? 'Trip paused' : 'Sample trip'}
        </small>
        {bar}
        {controls}
      </div>
      <Legs {...trip} />
    </div>
  );
}

function Arrival({ trip: { walk, act, returnMode } }) {
  const [detail, show] = useState(false);
  if (returnMode)
    return (
      <div className="return-panel">
        <strong>You're back at the start!</strong>
        <span>Would you like to review your adventure?</span>
        <div className="trip-buttons">
          <button className="trip-primary" onClick={() => act('review')}>
            Trip Review
          </button>
          <button onClick={() => act('plan')}>Skip</button>
        </div>
      </div>
    );
  return (
    <>
      <div className="arrival-title">
        <strong>Adventure complete!</strong>
        <span>{walk.name} · Destination reached</span>
      </div>
      <div className="arrival-stats">
        <button aria-expanded={detail} onClick={() => show(!detail)}>
          <b>
            {walk.km} km {detail ? '⌃' : '⌄'}
          </b>
          Distance
          <small>{detail ? 'Walking · 100%' : 'Tap for breakdown'}</small>
        </button>
        <div>
          <b>30 min</b>Time<small>Route estimate</small>
        </div>
        <div>
          <b>≈ {walk.steps}</b>Walking steps
          <small>Estimated · {walk.km} km</small>
        </div>
        <div>
          <b>{walk.walking} min</b>Walking time<small>Estimated on foot</small>
        </div>
        <div>
          <b>{walk.speed.toFixed(1)} km/h</b>
          Average speed<small>Route estimate</small>
        </div>
        <div>
          <b>—</b>Fastest speed<small>Not recorded</small>
        </div>
      </div>
      <span>Return to starting point · {walk.name}</span>
      <div className="trip-split">
        <button onClick={() => act('fast')}>Return Fast</button>
        <button onClick={() => act('same')}>Same Way</button>
      </div>
      <button onClick={() => act('review')}>Trip Review</button>
      <small>Review now to finish the trip without returning.</small>
    </>
  );
}

function Awards() {
  return (
    <div className="trip-awards" aria-hidden="true">
      {[firstTrip, firstKm].map((src, i) => (
        <div key={src}>
          <img src={src} alt="" />
          <div>
            ACHIEVEMENT UNLOCKED<b>{i ? 'First kilometre' : 'First trip'}</b>
          </div>
        </div>
      ))}
      {Array.from({ length: 30 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + '%',
            animationDelay: (i % 7) * 0.12 + 's',
          }}
        />
      ))}
    </div>
  );
}

export default function TransitTrip({ trip, compact }) {
  const { phase, walk, info, setInfo, showAwards } = trip;
  const active = phase === 'travel' || phase === 'paused';
  return (
    <div
      className={
        'transit-trip ' + (compact ? 'trip-phone ' : '') + 'trip-' + phase
      }
    >
      {phase === 'review' ? (
        <TripReview trip={trip} />
      ) : (
        <>
          <WalkingMap {...trip} compact={compact} />
          <div className="trip-sheet">
            {phase === 'search' ? (
              <Search trip={trip} />
            ) : phase === 'proposal' ? (
              <Proposal trip={trip} compact={compact} />
            ) : active ? (
              <ActiveTrip trip={trip} compact={compact} />
            ) : (
              <Arrival trip={trip} />
            )}
          </div>
          {active && info && (
            <div className="walk-overlay" onClick={() => setInfo(false)}>
              <div
                role="dialog"
                aria-label="Trip information"
                onClick={(e) => e.stopPropagation()}
              >
                <strong>{walk.name}</strong>
                <span>{walk.km} km demo</span>
                <b>Trip information</b>
                <span>Planned time · {walk.minutes} minutes</span>
                <span>Transport · Walk</span>
                <Legs {...trip} />
                <button onClick={() => setInfo(false)}>Close</button>
              </div>
            </div>
          )}
          {showAwards && phase === 'done' && <Awards />}
        </>
      )}
      {compact && <div className="trip-tabs" aria-hidden="true" />}
    </div>
  );
}
