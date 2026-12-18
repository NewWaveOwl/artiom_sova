import { useState, useLayoutEffect, useRef } from 'react';
import { point } from '../../utils/hexCoordinates';
import { inSight } from '../../actions/startGame';

const directions = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
export default function MoveTiles({ game, allowed, center, move }) {
  const [selected, select] = useState(allowed[0]);
  const current = allowed.includes(selected) ? selected : allowed[0];
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (!current) return;
    ref.current?.focus({ preventScroll: true });
    if (ref.current?.matches(':focus-visible')) center(current);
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
  return allowed.map((id) => (
    <button
      key={id}
      ref={current === id ? ref : null}
      tabIndex={id === current ? 0 : -1}
      className={inSight(game, id) ? 'hex' : 'hex distant'}
      style={point(id)}
      aria-label={'Move to ' + id}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Escape"
      onKeyDown={navigate}
      onClick={() => move(id)}
    />
  ));
}
