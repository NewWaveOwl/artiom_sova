import { cell, neighbors, distance } from '../../utils/hexCoordinates';
import { towers, inSight } from '../../actions/startGame';
import { field, terrainProps } from './Terrain';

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
  if (!healing.length && !reachable.length) return null;
  return (
    <svg className="tile-tint" aria-hidden="true" {...terrainProps(field)}>
      {reachable.length > 0 && (
        <path className="reachable" d={reachable.map(cell).join('')} />
      )}
      {healing.length > 0 && (
        <path className="healing" d={healing.map(cell).join('')} />
      )}
    </svg>
  );
}
