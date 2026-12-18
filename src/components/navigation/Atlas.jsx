import { biomes, vaults } from '../../data/vaults';
import { offset, terrain } from '../../utils/hexCoordinates';
import Terrain from '../board/Terrain';
import './Atlas.css';

export default function Atlas({ close, focus }) {
  // Express world coordinates as percentages of the uncropped Figma map.
  function position(id) {
    const { x, y } = offset(id);
    return {
      left: ((terrain.x + x) / terrain.width) * 100 + '%',
      top: ((terrain.y + y) / terrain.height) * 100 + '%',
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
        <Terrain />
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
