import owl from '../../assets/game/ControlsOwlSignature.svg?url';
import './Control.css';

const icons = import.meta.glob('../../assets/game/grid-*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
});
export function Glyph({ icon, compact = false }) {
  return (
    <span
      aria-hidden="true"
      className={(compact ? 'glyph-small ' : 'glyph ') + 'glyph-' + icon}
    >
      <img
        alt=""
        draggable={false}
        src={
          icon === 'owl'
            ? owl
            : icons['../../assets/game/grid-' + icon + '.svg']
        }
      />
    </span>
  );
}
export default function Control({ icon, label, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'map-control ' + className}
      aria-label={label}
      title={label}
      {...props}
    >
      <Glyph icon={icon} />
    </button>
  );
}
