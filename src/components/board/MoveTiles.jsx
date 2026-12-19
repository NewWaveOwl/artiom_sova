import { useState, useLayoutEffect, useRef } from 'react';
import { point } from '../../utils/hexCoordinates';
import { inSight } from '../../actions/startGame';

const directions = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
export default function MoveTiles({
  game,
  allowed,
  center,
  move,
  destination,
  compact,
}) {
  const [selected, select] = useState(destination?.id ?? allowed[0]);
  const current = allowed.includes(selected) ? selected : allowed[0];
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!current) return;
    ref.current?.focus({ preventScroll: true });
    if (current !== destination?.id && ref.current?.matches(':focus-visible'))
      center(current);
  }, [current]);
  function navigate(e) {
    const direction = directions[e.key];
    if (!direction) return;
    e.preventDefault();
    e.stopPropagation();
    const [x, y] = direction,
      origin = point(current);
    let best = Infinity,
      next;
    for (const id of allowed) {
      const p = point(id),
        dx = p.left - origin.left,
        dy = p.top - origin.top;
      const forward = dx * x + dy * y;
      if (forward <= 0) continue;
      const score = forward + Math.abs(dx * y - dy * x) * 1.4;
      if (score < best) {
        best = score;
        next = id;
      }
    }
    if (next) select(next);
  }
  // Touch uses the board's tile hit test. Keep the keyboard cursor and
  // guided target as real buttons without mounting the entire grid.
  const buttons = compact
    ? allowed.filter((id) => id === current || id === destination?.id)
    : allowed;
  return buttons.map((id) => (
    <button
      key={id}
      ref={current === id ? ref : null}
      tabIndex={id === current ? 0 : -1}
      className={
        id === destination?.id
          ? 'hex route-goal'
          : inSight(game, id)
            ? 'hex'
            : 'hex distant'
      }
      style={point(id)}
      aria-label={'Move to ' + (id === destination?.id ? destination.name : id)}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Escape"
      onKeyDown={navigate}
      onClick={() => move(id)}
    />
  ));
}
