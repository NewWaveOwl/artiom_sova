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
          Click a walkable hex to travel there. Double-click or double-tap your
          active robot to switch units. Both robots reveal troops within three
          hexes. Glowing rooftops and flags guide you through the fog. Drag to
          pan, use + and − to zoom, or choose a destination in Atlas. At a flag,
          choose Unit actions and Open vault. Vaults also opens any project
          directly.
        </p>
        <p>
          Watch the sun move as the armies fight. Four turns make a day. Select
          the army scores to join a side or review your achievements. Attacking
          or displacing a unit joins its opponent.
        </p>
        <p>
          In combat each robot can move once, then attack or use its ability.
          Switch to command the other robot. End turn lets both armies act.
          Resign to explore freely. Only your squad heals beside green towers.
          Stand one hex away for 10% every two seconds or 25% per combat turn.
        </p>
        <p>
          Defeat the opposing army or destroy its HQ. Victory lasts six seconds
          before a new battle begins. The full New Dawn roster appears below.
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
