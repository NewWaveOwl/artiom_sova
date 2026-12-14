import { point } from '../../utils/hexCoordinates';
export default function Reaction({ beam }) {
  const [start, end] = beam.map(point);
  const x = end.left - start.left,
    y = end.top - start.top;
  return (
    <div
      className="beam"
      style={{
        ...start,
        width: Math.hypot(x, y),
        rotate: Math.atan2(y, x) + 'rad',
      }}
    />
  );
}
