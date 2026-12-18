import { point } from '../../utils/hexCoordinates';
import './Orbit.css';
import walk from '../../assets/game/ControlsWhiteWalk.svg?url';
import displace from '../../assets/game/arrow-big-right-dash.svg?url';
import shield from '../../assets/game/shield-plus.svg?url';
import swap from '../../assets/game/ControlsDarkSwitch.svg?url';
import folder from '../../assets/game/ControlsWhiteVault.svg?url';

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
    ['Move', walk, () => setMode('move')],
    selected === 'Breacher'
      ? ['Displace', displace, ability]
      : ['Shield', shield, ability],
    ['Switch', swap, () => select(other)],
  ];
  if (vault) actions.push(['Open vault', folder, () => setPanel(vault)]);
  return (
    <div className="anchor" style={point(tile)}>
      {open && (
        <div className="orbit">
          {actions.map(([label, icon, action]) => (
            <button key={label} onClick={action} data-action={label}>
              <img alt="" src={icon} />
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
