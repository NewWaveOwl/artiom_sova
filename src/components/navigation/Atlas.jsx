import { biomes, vaults } from '../../data/vaults';
import { point } from '../../utils/hexCoordinates';
import terrain from '../../assets/game/ArtworkMap2.png?url';
import './Atlas.css';

export default function Atlas({ close, focus }) {
  // Express world coordinates as percentages of the uncropped Figma map.
  function position(id) {
    const { left, top } = point(id);
    return {
      left: (1010.4 + left) / 20.64 + '%',
      top: (714 + top) / 13.32 + '%',
    };
  }
  return (
    <section
      className="atlas"
      aria-label="World atlas"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close();
      }}
    >
      <div className="map">
        <img src={terrain} alt="Glacier Relay terrain" />
        {vaults.map((v) => (
          <button
            key={v.id}
            style={{ ...position(v.id), background: v.color }}
            aria-label={'Zoom to ' + v.name}
            title={v.name}
            onClick={() => focus(v)}
          >
            0{v.number}
          </button>
        ))}
        {biomes.map((b, i) => (
          <button
            key={b}
            className="region"
            style={position(['5,-7', '5,7', '-3,-9', '-5,7'][i])}
            onClick={() => focus(vaults.find((v) => v.biome === b))}
          >
            {b}
          </button>
        ))}
      </div>
      <header className="glass">
        World atlas<small>Artiom Sova　/　Glacier Relay</small>
      </header>
      <button className="glass ground" autoFocus onClick={close}>
        +　Ground view
      </button>
      <footer className="glass">
        Choose a beacon to zoom in.
        <small>Four biomes · Nine portfolio vaults</small>
      </footer>
    </section>
  );
}
