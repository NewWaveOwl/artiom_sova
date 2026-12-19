import { useEffect, useRef } from 'react';
import { MapArt } from './MapArt';
import { animateUnit } from '../../motion/animateUnit';
import { placement } from '../../utils/hexCoordinates';
import { Glyph } from '../hud/Control';
const sprites = import.meta.glob('../../assets/game/unit_*.png', {
  query: '?url',
  import: 'default',
  eager: true,
});
export const sprite = (name) =>
  sprites['../../assets/game/unit_' + name.toLowerCase() + '.png'];
export default function Unit({
  name,
  unitId,
  id,
  team,
  active,
  select,
  swap,
  expanded,
  disabled,
  repair,
}) {
  const lastPress = useRef(-Infinity);
  const image = useRef();
  const previous = useRef(id);
  useEffect(() => {
    if (previous.current === id) return;
    previous.current = id;
    return animateUnit(image.current);
  }, [id]);
  return (
    <button
      className={
        'unit ' +
        (team || 'visitor') +
        (active ? ' active' : '') +
        (repair ? ' repair-target targetable' : '')
      }
      style={placement(id)}
      disabled={disabled}
      aria-pressed={repair ? undefined : active}
      aria-expanded={repair ? undefined : expanded}
      aria-label={
        repair ? 'Repair ' + name + ' for ' + repair + ' HP' : undefined
      }
      title={
        repair
          ? 'Repair +' + repair + ' HP'
          : expanded
            ? 'Hide actions'
            : name + ' actions'
      }
      onClick={(e) => {
        const now = e.timeStamp;
        if (swap && active && now - lastPress.current < 400) {
          lastPress.current = -Infinity;
          swap();
          return;
        }
        lastPress.current = active ? now : -Infinity;
        select(unitId ?? name);
      }}
    >
      {!!repair && <Glyph compact icon="heal" />}
      <MapArt
        art="unit"
        at={id}
        team={team}
        active={active}
        data-piece={id}
        ref={image}
        src={sprite(name)}
        alt={name}
        draggable="false"
      />
    </button>
  );
}
