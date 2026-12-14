import Drawer from './Drawer';
import dawn from '../../data/projects/NewDawn';
const roster = [
  ['Breacher', 'Displace', 'Push an adjacent hostile onto an open hex.'],
  [
    'Protectors',
    'Shield AOE',
    'Halve damage to an adjacent ally for the next step.',
  ],
  [
    'Sunlight',
    'Line Damage',
    'Fire along a straight line. Damage falls with distance.',
  ],
  [
    'Hawk',
    'Emergency Teleport',
    'At 10% health or less, teleport up to four hexes.',
  ],
  ['RACM', 'Fortify', 'Brace to gain range and reduce incoming damage.'],
  ['HoverTank', 'Fortify', 'Take 25% less damage while fortified.'],
  ['BOHS', 'Aura Boost', 'Boost nearby units within two hexes.'],
  ['Redoubt', 'Jump', 'Leap to a walkable hex within two tiles.'],
  [
    'Engineer',
    'Place Mine',
    'Target an empty adjacent tile. Mine creation is unfinished.',
  ],
  [
    'Wasp',
    'Move After Attack',
    'Reposition after firing. The extra turn phase is unfinished.',
  ],
  [
    'CMP',
    'Spawn Unit',
    'Commander deployment and income. Active spawning is unfinished.',
  ],
  [
    'HoverTransporter',
    'Block Damage',
    'Listed in the game UI. Currently takes full damage.',
  ],
  ['Railgunner', 'Standard attack', 'Uses its regular attack.'],
  ['Rebel', 'Standard attack', 'Uses its regular attack.'],
];
export default function Guide({ close }) {
  return (
    <Drawer title="Unit field guide" close={close}>
      <section className="guide">
        <small>NEW DAWN　 /　 UNIT ROSTER</small>
        <h1>Unit field guide</h1>
        <p>
          Select a robot, choose Move, then pick an outlined hex. Stand on a
          flag to open its vault. Drag or use arrow keys to pan. Zoom with + and
          −. Vaults opens every project directly.
        </p>
        <p>
          On this map, Breacher and Protectors take turns at your command.
          Sunlight previews damage without ending exploration. The full game
          roster appears below.
        </p>
        <div>
          {roster.map(([name, skill, rule]) => (
            <section key={name}>
              <b>{skill}</b>
              <strong>{name}</strong>
              <br />
              {rule}
            </section>
          ))}
        </div>
        <a
          href={dawn.links['View public repository']}
          target="_blank"
          rel="noreferrer"
        >
          New Dawn source →
        </a>
      </section>
    </Drawer>
  );
}
