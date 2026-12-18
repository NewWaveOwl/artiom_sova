import { biomes, vaults } from '../../data/vaults';
import Drawer from '../panels/Drawer';
import { Glyph } from '../hud/Control';
export default function ProjectIndex({ close, setPanel }) {
  return (
    <Drawer title="Vaults" close={close}>
      {(dismiss) => (
        <section className="index">
          <h1>Vaults</h1>
          {biomes.map((group) => (
            <div key={group}>
              <h2>{group}</h2>
              {vaults
                .filter((v) => v.biome === group)
                .map((v) => (
                  <button
                    className="link"
                    key={v.id}
                    onClick={() => dismiss(() => setPanel(v))}
                  >
                    <Glyph icon={v.number === 10 ? 'play' : 'folder'} />
                    {v.name}
                    <span>{v.number === 10 ? 'Play here' : v.category}</span>
                  </button>
                ))}
            </div>
          ))}
        </section>
      )}
    </Drawer>
  );
}
