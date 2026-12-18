import { memo, useId } from 'react';
import { cell, terrainIds } from '../../utils/hexCoordinates';
import { terrainProps, field } from './Terrain';
import mist from '../../assets/game/smoke_09.png?url';
import smoke from '../../assets/game/smoke_02.png?url';
import './Fog.css';

const board = [...terrainIds].map(cell).join('');
function Fog({ explored }) {
  const id = useId();
  const bounds = {
    x: field.left,
    y: field.top,
    width: field.w,
    height: field.h,
  };
  const url = (suffix) => 'url(#' + id + suffix + ')';
  return (
    <svg className="fog" aria-hidden="true" {...terrainProps(field)}>
      <defs>
        <filter id={id + 'soft'} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="15" />
        </filter>
        <clipPath id={id + 'board'}>
          <path d={board} />
        </clipPath>
        <mask id={id + 'clear'} maskUnits="userSpaceOnUse" {...bounds}>
          <rect {...bounds} fill="white" />
          {explored.size > 0 && (
            <g filter={url('soft')}>
              <g clipPath={url('board')}>
                <path
                  d={[...explored].map(cell).join('')}
                  fill="black"
                  stroke="black"
                  strokeWidth="42"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          )}
        </mask>
        <pattern
          id={id + 'cloud'}
          patternUnits="userSpaceOnUse"
          width="570"
          height="480"
        >
          <image
            href={mist}
            width="570"
            height="480"
            preserveAspectRatio="none"
          />
        </pattern>
        <pattern
          id={id + 'mist'}
          patternUnits="userSpaceOnUse"
          width="415"
          height="400"
        >
          <image
            href={smoke}
            width="415"
            height="400"
            preserveAspectRatio="none"
          />
        </pattern>
      </defs>
      <g mask={url('clear')}>
        <rect
          {...bounds}
          fill="var(--paper)"
          opacity={explored.size ? '.94' : '1'}
        />
        <rect
          className="cloud"
          x="-480"
          y="-340"
          width="3000"
          height="2060"
          fill={url('cloud')}
          opacity=".75"
        />
        <rect
          className="mist"
          x="-480"
          y="-340"
          width="3000"
          height="2060"
          fill={url('mist')}
          opacity=".6"
        />
      </g>
    </svg>
  );
}
// Discovery is monotonic during a session. Army ticks do not change the mask.
export default memo(Fog, (a, b) => a.explored.size === b.explored.size);
