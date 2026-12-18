import Death from './hud/Death';
import { useEffect, useState } from 'react';
import Terrain from './board/Terrain';
import { sprite } from './board/Unit';
import Orbit from './hud/Orbit';
import { AwardBanner } from './hud/Award';
import { styles } from '../motion/animateOrbit';
import '../styles/global.css';
import './board/HexBoard.css';
import './MotionPreview.css';

const drops = [
  'Soft landing',
  'Spring drop',
  'Center reveal · Panel',
  'Center reveal · Text only',
];
const tab = () =>
  ['achievements', 'death'].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : 'actions';
export default function MotionPreview() {
  const [screen, setScreen] = useState(tab);
  const actions = screen === 'actions';
  const death = screen === 'death';
  const [dead, die] = useState(death);
  useEffect(() => {
    const route = () => {
      setScreen(tab());
      play();
    };
    window.addEventListener('hashchange', route);
    return () => window.removeEventListener('hashchange', route);
  }, []);
  const [motion, choose] = useState(3);
  const [deathStyle, setDeathStyle] = useState(0);
  const [drop, pick] = useState(3);
  const [team, change] = useState('Blue');
  const [run, replay] = useState(0);
  const [open, toggle] = useState(true);
  const [kind, swap] = useState('Breacher');
  const [showAward, display] = useState(true);
  const play = () => {
    die(true);
    toggle(true);
    display(true);
    replay((n) => n + 1);
  };
  useEffect(() => {
    if (actions || death) return;
    const timeout = setTimeout(
      () => display(false),
      team === 'Recovery' ? 4400 : 6000,
    );
    return () => clearTimeout(timeout);
  }, [screen, run, team]);
  const select = (next) => {
    if (next === kind) toggle(!open);
    else {
      swap(next);
      play();
    }
  };
  const recovery = team === 'Recovery';
  return (
    <main className="motion-preview">
      <div className="motion-header">
        <a href={import.meta.env.BASE_URL.replace(/\/?$/, '/')}>← Portfolio</a>
        <nav>
          {['Actions', 'Achievements', 'Death'].map((name) => (
            <button
              key={name}
              aria-pressed={screen === name.toLowerCase()}
              onClick={() => {
                setScreen(name.toLowerCase());
                history.replaceState(null, '', '#' + name.toLowerCase());
                play();
              }}
            >
              {name}
            </button>
          ))}
        </nav>
      </div>
      <div className="motion-field">
        <div className="world" style={{ '--inverse': 1, '--zoom': 1 }}>
          <Terrain />
          <button
            className="unit active"
            onClick={() => (actions ? toggle(!open) : play())}
            aria-label="Replay or hide"
          >
            <img src={sprite(kind)} alt={kind} />
          </button>
          {actions && (
            <Orbit
              key={run}
              mode={open ? 'orbit' : 'idle'}
              unit={{ kind, at: '0,0' }}
              command={play}
              select={select}
              motion={motion}
            />
          )}
        </div>
        {death && dead && (
          <Death variant={deathStyle} key={run} respawn={() => die(false)} />
        )}
        {screen === 'achievements' && showAward && (
          <AwardBanner
            key={run}
            winner={recovery ? null : team}
            awards={recovery ? ['rescue'] : [team, 'ally']}
            variant={drop}
          />
        )}
      </div>
      <div className="motion-controls">
        {death && (
          <div className="motion-options">
            {['Quick fade', 'Shutter', 'Impact'].map((name, i) => (
              <button
                key={name}
                aria-pressed={deathStyle === i}
                onClick={() => {
                  setDeathStyle(i);
                  play();
                }}
              >
                <b>0{i + 1}</b> {name}
              </button>
            ))}
          </div>
        )}
        {!death && (
          <div className="motion-options">
            {(actions ? styles : drops).map((name, i) => (
              <button
                key={name}
                aria-pressed={i === (actions ? motion : drop)}
                onClick={() => {
                  (actions ? choose : pick)(i);
                  play();
                }}
              >
                <b>0{i + 1}</b> {name}
              </button>
            ))}
          </div>
        )}
        <div className="motion-replay">
          {screen === 'achievements' &&
            ['Blue', 'Red', 'Recovery'].map((name) => (
              <button
                key={name}
                aria-pressed={team === name}
                onClick={() => {
                  change(name);
                  play();
                }}
              >
                {name}
              </button>
            ))}
          {actions && (
            <button onClick={() => toggle(!open)}>
              {open ? 'Close menu' : 'Open menu'}
            </button>
          )}
          <button className="play-again" onClick={play}>
            Replay
          </button>
        </div>
      </div>
    </main>
  );
}
