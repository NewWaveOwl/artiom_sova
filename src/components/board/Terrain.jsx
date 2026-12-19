import { memo, useId } from 'react';
import artwork from '../../assets/game/ArtworkMap2.png?url';
import swamp from '../../assets/game/tile_swamp.png?url';
import pass from '../../assets/game/tile_frozendesert.png?url';
import {
  frontier,
  hex,
  terrain,
  core,
  center,
  cell,
} from '../../utils/hexCoordinates';
import './Terrain.css';

export const marshes = ['-7,3', '-6,4', '-5,7', '-3,7'];
const { scale } = terrain;
const radius = hex.width / 2;
const rise = hex.height / 2;
export const silhouette = core.map(cell).join('');
export const rim = [...frontier.keys()].map(cell).join('');
export const textures = import.meta.glob('../../assets/game/tile_*.png', {
  eager: true,
  import: 'default',
  query: '?url',
});
const water = ['2,2', '2,4', '3,7', '7,5', '8,4'];
export const summit = center('-2,-4');

export function terrainProps(bounds) {
  const { left, top, w, h } = bounds;
  return {
    viewBox: [left, top, w, h].join(' '),
    width: w * scale,
    height: h * scale,
    style: { left: (left - terrain.x) * scale, top: (top - terrain.y) * scale },
  };
}
export const field = {
  left: terrain.x - 1160,
  top: terrain.y - 750,
  w: 2320,
  h: 1500,
};
function Terrain({ explored, bounds = field }) {
  const clip = useId();
  return (
    <svg
      className="terrain"
      {...terrainProps(bounds)}
      role="img"
      aria-label="New Dawn terrain"
    >
      <defs>
        <clipPath id={clip}>
          <path d={silhouette} />
        </clipPath>
        <clipPath id={clip + '-water'}>
          <path d={water.map(cell).join('')} />
        </clipPath>
        <linearGradient id={clip + '-shine'}>
          <stop stopColor="#f6f7ff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fffcf1" />
          <stop offset="1" stopColor="#f6f7ff" stopOpacity="0" />
        </linearGradient>
        {explored && (
          <clipPath id={clip + '-known'}>
            <path d={[...explored].map(cell).join('')} />
          </clipPath>
        )}
      </defs>
      <g clipPath={explored ? 'url(#' + clip + '-known)' : undefined}>
        <path d={rim} fill="#36565c" transform="translate(0 9)" />
        <path d={rim} fill="#526a5b" />
        <g className="frontier">
          {[...frontier].map(([id, kind]) => {
            const { x, y } = center(id);
            return (
              <image
                key={id}
                href={textures['../../assets/game/tile_' + kind + '.png']}
                x={x - radius}
                y={y - radius}
                width={hex.width}
                height={hex.width}
              />
            );
          })}
        </g>
        <path d={rim} fill="none" stroke="#173341" strokeOpacity=".46" />
        <path d={silhouette} fill="#36565c" transform="translate(0 9)" />
        <g clipPath={`url(#${clip})`}>
          <image
            href={artwork}
            x={terrain.x - 842}
            y={terrain.y - 595}
            width="1720"
            height="1110"
          />
          <image
            href={pass}
            x={summit.x - radius}
            y={summit.y - radius}
            width={hex.width}
            height={hex.width}
          />
          {marshes.map((id) => {
            const { x, y } = center(id);
            return (
              <g key={id}>
                <path d={cell(id)} fill="#385333" />
                {/* New Dawn's swamp sprite is point-up. Turn it to flat-top. */}
                <image
                  href={swamp}
                  className="swamp"
                  width={hex.width}
                  height={hex.width}
                  x={x - radius}
                  y={y - radius}
                  transform={`rotate(90 ${x} ${y})`}
                />
                <path
                  d={cell(id)}
                  fill="none"
                  stroke="#192f34"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
          <g clipPath={`url(#${clip}-water)`}>
            {water.map((id) => {
              const { x, y } = center(id);
              return (
                <rect
                  key={id}
                  className="reflection"
                  x={x - radius}
                  y={y - rise}
                  width={hex.width}
                  height={hex.height}
                  fill={`url(#${clip}-shine)`}
                />
              );
            })}
          </g>
        </g>
      </g>
    </svg>
  );
}
export default memo(Terrain);
