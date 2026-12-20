import { useRef, useLayoutEffect } from 'react';
import Control from '../hud/Control';
import { copyright, licenseUrl } from '../../copyright';
import { animatePortrait } from '../../motion/animatePortrait';
import './Profile.css';

export default function Profile({ close }) {
  const dialog = useRef(null),
    motion = useRef(null);
  useLayoutEffect(() => {
    const panel = dialog.current;
    panel.show();
    function escape(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
    window.addEventListener('keydown', escape, true);
    motion.current = animatePortrait(panel);
    return () => {
      window.removeEventListener('keydown', escape, true);
      motion.current?.revert();
      panel.close();
    };
  }, []);
  function dismiss() {
    const tl = motion.current;
    if (!tl?.time()) return close();
    tl.eventCallback('onReverseComplete', close).timeScale(2.2).reverse();
  }
  return (
    <dialog ref={dialog} className="profile" aria-labelledby="profile-title">
      <header>
        <Control icon="owl" label="Collapse profile" onClick={dismiss} />
        <div className="profile-name">
          <h1 id="profile-title">Artiom Sova</h1>
          <Control icon="close" label="Close profile" onClick={dismiss} />
        </div>
      </header>
      <section className="profile-copy">
        <p>
          I study computer science at John Abbott College. I build React and C#
          applications, make strategy games and design visual identities.
        </p>
        <p>
          I co-organized JAC Hacks 2026 for over 120 participants and designed
          the event’s logos, posters and stickers.
        </p>
        <a className="copyright" href={licenseUrl} target="_blank" rel="license noopener noreferrer">
          {copyright}
        </a>
      </section>
    </dialog>
  );
}
