import { biomes, vaults } from '../../data/vaults';
import Drawer from '../panels/Drawer';
export default function ProjectIndex({ close, setPanel }) {
  return (
    <Drawer title="World vaults" close={close}>
      <section className="index">
        <h1>World vaults</h1>Open a brochure from any biome.
        {biomes.map((b) => (
          <div key={b}>
            <h2>{b}</h2>
            {vaults
              .filter((v) => v.biome === b)
              .map((v) => (
                <button
                  className="link"
                  key={v.id}
                  style={{
                    background: v.color,
                    borderLeft: '4px solid ' + v.accent,
                  }}
                  onClick={() => setPanel(v)}
                >
                  {v.name}　→
                </button>
              ))}
          </div>
        ))}
      </section>
    </Drawer>
  );
}
