import { memo } from 'react';
import './TowerLight.css';

const trail = Array.from({ length: 19 }, (_, i) => {
  const a = i * 0.067;
  return (
    <circle
      key={i}
      cx={-68 * Math.sin(a)}
      cy={-68 * Math.cos(a)}
      r={i === 0 ? 5.5 : 3 - i / 10}
      opacity={1 - i / 19}
    />
  );
});

export default memo(function TowerLight() {
  return (
    <svg className="tower-light" viewBox="-120 -75 240 150" aria-hidden="true">
      <ellipse cx="0" cy="0" rx="48" ry="26" />
      <g transform="translate(0 -16) scale(1 .56)">
        <g className="tower-spark">{trail}</g>
      </g>
    </svg>
  );
});
