import { point } from '../../utils/hexCoordinates';
import './Orbit.css';
const icons = import.meta.glob('../../assets/game/Controls*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

export default function Orbit({
  mode,
  tile,
  selected,
  setMode,
  select,
  ability,
  vault,
  setPanel,
}) {
  if (mode === 'move') return null;
  const open = mode === 'orbit';
  const other = selected === 'Breacher' ? 'Protectors' : 'Breacher';
  const actions = [
    ['Move', 'WhiteWalk', () => setMode('move')],
    selected === 'Breacher'
      ? ['Displace', 'WhiteDisplace', ability]
      : ['Shield', 'DarkShield', ability],
    ['Switch', 'DarkSwitch', () => select(other)],
  ];
  if (vault) actions.push(['Open vault', 'WhiteVault', () => setPanel(vault)]);
  return (
    <div className="anchor" style={point(tile)}>
      {open && (
        <div className="orbit">
          {actions.map(([label, icon, action]) => (
            <button
              key={label}
              onClick={action}
              className={icon.startsWith('White') ? 'blue' : ''}
            >
              <img
                alt=""
                src={icons['../../assets/game/Controls' + icon + '.svg']}
              />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}
      <button className="toggle" onClick={() => select(selected)}>
        {open ? 'Hide actions' : 'Unit actions'}
      </button>
    </div>
  );
}
