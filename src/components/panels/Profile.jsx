import { useRef, useEffect } from 'react';
import Drawer from './Drawer';
import { sprite } from '../board/Unit';
import { animatePortrait } from '../../motion/animatePortrait';
export default function Profile({ close }) {
  const ref = useRef();
  useEffect(() => animatePortrait(ref.current), []);
  return (
    <Drawer title="Artiom Sova" close={close}>
      <section className="profile">
        <img ref={ref} src={sprite('Breacher')} alt="Breacher portrait" />
        <div>
          <h1>Artiom Sova</h1>
        </div>
        <p>
          I study computer science at John Abbott College. I build React and C#
          applications, make strategy games and design visual identities.
        </p>
        <p>
          At JAC Hacks 2026, I co-organized an event for over 120 participants
          and created logos, posters and stickers.
        </p>
      </section>
    </Drawer>
  );
}
