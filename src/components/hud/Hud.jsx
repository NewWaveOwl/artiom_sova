import { sprite } from '../board/Unit';
import owl from '../../assets/game/ControlsOwlSignature.svg?url';
import './Hud.css';
const icons = import.meta.glob('../../assets/game/ControlsDark*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
});
export default function Hud({ selected, setPanel, location, vault }) {
  const profile = () => setPanel('Profile');
  return (
    <>
      <button className="glass signature" onClick={profile}>
        <img src={owl} alt="" />
        <span>
          Artiom Sova<small>Interactive portfolio</small>
        </span>
      </button>
      <nav>
        {['Vaults', 'Guide', 'Atlas'].map((label) => (
          <button key={label} className="glass" onClick={() => setPanel(label)}>
            <img
              alt=""
              src={
                icons[
                  '../../assets/game/ControlsDark' +
                    (label === 'Vaults' ? 'Vault' : label) +
                    '.svg'
                ]
              }
            />
            {label}
          </button>
        ))}
      </nav>
      <button
        className="glass status"
        aria-label="Player profile"
        onClick={profile}
      >
        <img alt="" src={sprite(selected)} />
        <span>
          <small>Active robot</small>
          {selected}
        </span>
      </button>
      <div className="glass location">
        <small>{vault?.biome || 'Field station'}</small>
        {vault?.name || location}
      </div>
    </>
  );
}
