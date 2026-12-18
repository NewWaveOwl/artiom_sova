import { useId } from 'react';
import artwork from '../../assets/game/ArtworkMap2.png?url';
import swamp from '../../assets/game/tile_swamp.png?url';
import pass from '../../assets/game/tile_frozendesert.png?url';
import { hex, offset, terrain } from '../../utils/hexCoordinates';
import './Terrain.css';

// Inclusive spans of visible terrain by column. These also include the peaks
// and water that block movement. The opaque export outside them is discarded.
const spans = [
  [-9, -7, 1, 5], [-8, -4, 0, 6], [-11, 7], [-10, -4, 0, 6],
  [-11, 7], [-10, 6], [-9, 5], [-10, 2], [-7, 3], [-8, 6],
  [-7, 7], [-8, 6], [-9, 7], [-8, 6], [-7, -3, 1, 5], [-4, -4, 2, 4],
];
const marshes = ['-7,3', '-6,4', '-5,7', '-3,7'];
const { width, height, scale } = terrain;
const radius = hex.width / 2;
const rise = hex.height / 2;
function center(id) {
  const { x, y } = offset(id);
  return { x: terrain.x + x, y: terrain.y + y };
}
function cell(id) {
  const { x, y } = center(id);
  return `M${x - radius} ${y}l${radius / 2} -${rise}h${radius}l${radius / 2} ${rise}l-${radius / 2} ${rise}h-${radius}Z`;
}
const cells = [];
spans.forEach((ranges, column) => {
  for (let i = 0; i < ranges.length; i += 2) {
    for (let h = ranges[i]; h <= ranges[i + 1]; h += 2)
      cells.push(cell(`${column - 7},${h}`));
  }
});
const silhouette = cells.join('');
const summit = center('-2,-4');

export default function Terrain() {
  const clip = useId();
  return (
    <svg
      className="terrain"
      viewBox={`0 0 ${width} ${height}`}
      width={width * scale}
      height={height * scale}
      style={{ left: -terrain.x * scale, top: -terrain.y * scale }}
      role="img"
      aria-label="Glacier Relay"
    >
      <defs>
        <clipPath id={clip}>
          <path d={silhouette} />
        </clipPath>
      </defs>
      <path d={silhouette} fill="#36565c" transform="translate(0 9)" />
      <g clipPath={`url(#${clip})`}>
        <image href={artwork} width={width} height={height} />
        <image href={pass} x={summit.x - radius} y={summit.y - radius}
          width={hex.width} height={hex.width} />
        {marshes.map((id) => {
          const { x, y } = center(id);
          return (
            <g key={id}>
              <path d={cell(id)} fill="#385333" />
              {/* New Dawn's swamp sprite is point-up. Turn it to flat-top. */}
              <image href={swamp} className="swamp" width={hex.width} height={hex.width}
                x={x - radius} y={y - radius} transform={`rotate(90 ${x} ${y})`} />
              <path d={cell(id)} fill="none" stroke="#192f34" strokeWidth="1.5" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
