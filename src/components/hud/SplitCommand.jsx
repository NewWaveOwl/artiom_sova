import { useEffect, useRef, useState } from 'react';
import { buildStatus, cap, stats } from '../../actions/startGame';
import { sprite } from '../board/Unit';
import Control, { Glyph } from './Control';
import './SplitCommand.css';

const kinds = Object.keys(stats);
const displayName = (kind) => (kind === 'Protectors' ? 'Protector' : kind);
const turns = (n) => n + (n === 1 ? ' turn' : ' turns');
const specialties = {
  Rebel: 'Skirmisher',
  Breacher: 'Displace',
  Protectors: 'Shield',
  Hawk: 'Fast assault',
  Sunlight: 'Long range',
  Railgunner: 'Fire support',
  Engineer: 'Repair 25% HP',
};

function Value({ icon, amount }) {
  return (
    <span
      className="stock"
      aria-label={amount + ' ' + icon}
      title={amount + ' ' + icon}
    >
      <Glyph compact icon={icon} />
      {amount}
    </span>
  );
}

function Roster({ open, units, pending, current, pick, close, openHQ }) {
  return (
    <aside
      className="army-drawer"
      aria-label="Your army"
      hidden={!open}
      inert={!open}
    >
      <header>
        <h2>Your army</h2>
        <Control icon="close" label="Close army" onClick={close} />
      </header>
      <div className="army-list">
        {units.map((u, i) => (
          <button
            key={u.id}
            data-spent={!pending.includes(u) || undefined}
            aria-pressed={u.id === current}
            onClick={() => pick(u.id)}
          >
            <img src={sprite(u.kind)} alt="" />
            <span>
              <b>{displayName(u.kind)}</b>
              <small>
                {u.hp} HP ·{' '}
                {u.skipped
                  ? 'Skipped'
                  : !pending.includes(u)
                    ? 'Done'
                    : u.moved
                      ? 'Moved'
                      : 'Ready'}
              </small>
            </span>
            <span className="army-number">
              {String(i + 1).padStart(2, '0')}
            </span>
          </button>
        ))}
      </div>
      <button className="command-button" onClick={openHQ}>
        <Glyph icon="flag" compact />
        Go to HQ
      </button>
    </aside>
  );
}

function Factory({ game, send, close, compact, full, requestEnd }) {
  const army = game.armies[game.side];
  const [choice, choose] = useState(
    army.queue?.kind ?? kinds.find((k) => !buildStatus(game, k)) ?? 'Rebel',
  );
  const [folded, fold] = useState(false);
  const drag = useRef(null);
  const panel = useRef(null);
  const moved = useRef(false);
  const strip = compact && folded;
  const spec = stats[choice],
    status = buildStatus(game, choice);
  const queued = army.queue;
  const name = displayName(choice);
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, []);
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return;
    moved.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      y: e.clientY,
      id: e.pointerId,
      height: panel.current.offsetHeight,
    };
  }
  function move(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const delta = e.clientY - d.y;
    if (Math.abs(delta) > 7) moved.current = true;
    if (!moved.current) return;
    panel.current.style.transition = 'none';
    panel.current.style.height =
      'clamp(min(var(--short), var(--sheet-height)), ' +
      (d.height - delta) +
      'px, var(--sheet-height))';
  }
  function end(e) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    panel.current.style.removeProperty('transition');
    panel.current.style.removeProperty('height');
    if (e.type === 'pointerup' && Math.abs(e.clientY - d.y) > 32)
      fold(e.clientY > d.y);
  }
  return (
    <aside
      ref={panel}
      tabIndex={-1}
      className="factory"
      aria-label="HQ production"
      data-folded={strip || undefined}
    >
      <header>
        {compact ? (
          <button
            className="sheet-grip"
            aria-expanded={!strip}
            aria-label={
              strip ? 'Expand unit grid' : 'Collapse to command strip'
            }
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            onClick={(e) => {
              if (!e.detail || !moved.current) fold(!strip);
              moved.current = false;
            }}
          >
            <b>{strip ? 'Production' : 'Build a unit'}</b>
            <span>
              {strip ? 'Full grid' : 'See map'} <Glyph compact icon="arrow" />
            </span>
          </button>
        ) : (
          <h2>HQ production</h2>
        )}
        <Control icon="close" label="Close production" onClick={close} />
      </header>
      <div className="factory-body">
        {!compact && (
          <div className="production-columns">
            <span>Unit</span>
            <span>Alloy</span>
            <span>Fuel</span>
            <span>Turns</span>
          </div>
        )}
        <div className="unit-picker" role="group" aria-label="Choose a unit">
          {kinds.map((k) => {
            const unit = stats[k];
            return (
              <button
                key={k}
                className={k === 'Engineer' ? 'engineer-choice' : undefined}
                aria-label={
                  'Select ' +
                  displayName(k) +
                  ' · ' +
                  unit.cost +
                  ' alloy · ' +
                  unit.time +
                  ' fuel · ' +
                  turns(unit.time)
                }
                aria-pressed={k === choice}
                onClick={() => choose(k)}
              >
                <img src={sprite(k)} alt="" />
                <span className="unit-name">
                  {displayName(k)}
                  <small>{specialties[k]}</small>
                </span>
                <Value icon="alloy" amount={unit.cost} />
                <Value icon="fuel" amount={unit.time} />
                <span className="build-time">
                  {compact ? turns(unit.time) : unit.time}
                </span>
              </button>
            );
          })}
        </div>
        <div className="unit-detail">
          <div className="unit-summary">
            <h3>{name}</h3>
            <span className="specialty">{specialties[choice]}</span>
            {strip && (
              <>
                <Value icon="alloy" amount={spec.cost} />
                <Value icon="fuel" amount={spec.time} />
                <small>{turns(spec.time)}</small>
              </>
            )}
          </div>
          {!strip && (
            <dl>
              {[
                ['HP', spec.hp],
                ['Attack', spec.power],
                ['Range', spec.range],
                ['Move', spec.speed],
              ].map(([key, value]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <footer aria-live="polite">
        {queued ? (
          <div className="queue">
            <img src={sprite(queued.kind)} alt="" />
            <div>
              <b>{displayName(queued.kind)}</b>
              <small>
                {full
                  ? 'Army full'
                  : queued.blocked
                    ? 'Clear a hex by HQ'
                    : 'Ready in ' + turns(queued.left)}
              </small>
            </div>
            <Control
              icon="close"
              label="Cancel order and refund resources"
              onClick={() => send({ type: 'cancelBuild' })}
            />
            <Control
              icon="check"
              label="End turn to advance production"
              onClick={requestEnd}
            />
          </div>
        ) : (
          <button
            className="command-button"
            disabled={!!status}
            onClick={() => send({ type: 'build', kind: choice })}
          >
            {status || 'Build ' + name}
          </button>
        )}
      </footer>
    </aside>
  );
}

export default function SplitCommand({
  game,
  roster,
  pending,
  requestEnd,
  reviewing,
  production,
  openHQ,
  closeHQ,
  send,
  select,
  mobile,
}) {
  const compact = mobile;
  const [drawer, setDrawer] = useState(() => !compact && innerWidth >= 1050);
  const { alloy, fuel, queue } = game.armies[game.side];
  const wide = !compact && innerWidth >= 1050;
  useEffect(() => {
    if (!wide) setDrawer(false);
  }, [wide, reviewing]);
  useEffect(() => {
    if (production) setDrawer(wide);
  }, [production, wide]);
  useEffect(() => {
    function key(e) {
      if (
        e.key !== 'Escape' ||
        e.defaultPrevented ||
        e.target.closest?.('dialog')
      )
        return;
      if (production) closeHQ();
      else if (drawer) setDrawer(false);
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [drawer, production, closeHQ]);
  function pick(id) {
    if (!wide) setDrawer(false);
    select(id);
  }
  return (
    <div
      className={'split-command ' + game.side}
      data-compact={compact || undefined}
    >
      <div className="command-bar">
        <button
          className="army-trigger"
          aria-label="Toggle army drawer"
          aria-expanded={drawer}
          onClick={() => {
            if (production && !wide) closeHQ();
            setDrawer(!drawer);
          }}
        >
          <Glyph compact icon="swap" />
          <span>
            {roster.length}
            {roster.length <= cap && ' / ' + cap}
          </span>
          <span className="army-word">units</span>
        </button>
        <button
          className="hq-trigger"
          aria-label="HQ production"
          aria-expanded={production}
          onClick={production ? closeHQ : openHQ}
        >
          <Glyph compact icon="flag" />
          <b>{game.side} HQ</b>
          <Value icon="alloy" amount={alloy} />
          <Value icon="fuel" amount={fuel} />
          {queue && (
            <span className="queue-progress">
              <img src={sprite(queue.kind)} alt={displayName(queue.kind)} />
              {queue.left}
            </span>
          )}
        </button>
      </div>
      <Roster
        open={drawer}
        units={roster}
        pending={pending}
        current={game.selected}
        pick={pick}
        close={() => setDrawer(false)}
        openHQ={openHQ}
      />
      {production && (
        <Factory
          requestEnd={requestEnd}
          game={game}
          send={send}
          compact={compact}
          close={closeHQ}
          full={roster.length >= cap}
        />
      )}
    </div>
  );
}
