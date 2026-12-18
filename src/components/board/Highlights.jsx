import { useRef, useLayoutEffect } from 'react';
import { cell, neighbors, distance } from '../../utils/hexCoordinates';
import { towers, inSight } from '../../actions/startGame';
import { field, terrainProps } from './Terrain';

function Tint({ ids, type }) {
  // Retain the geometry while the final tint fades out.
  const last = useRef('');
  const path = ids.map(cell).join('');
  useLayoutEffect(() => {
    if (path) last.current = path;
  }, [path]);
  return (
    <path className={type + (path ? '' : ' faded')} d={path || last.current} />
  );
}
export default function Highlights({ game, tower, moves }) {
  // Keep the original tile texture. Tint it in place when previewing healing or a move.
  const healers = towers.filter(
    (id) =>
      inSight(game, id) &&
      (id === tower || game.pilots.some((p) => distance(p.at, id) === 1)),
  );
  const reachable = moves.filter((id) => inSight(game, id));
  const healing = [...new Set(healers.flatMap(neighbors))].filter(
    (id) => inSight(game, id) && !moves.includes(id),
  );

  return (
    <svg className="tile-tint" aria-hidden="true" {...terrainProps(field)}>
      <Tint ids={reachable} type="reachable" />
      <Tint ids={healing} type="healing" />
    </svg>
  );
}
