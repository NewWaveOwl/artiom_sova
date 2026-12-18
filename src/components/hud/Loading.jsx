import owl from '../../assets/game/ControlsOwlSignature.svg?url';
import './Loading.css';

export default function Loading({ enter }) {
  return (
    <section className="landing">
      <img src={owl} alt="" />
      <h1>Artiom Sova</h1>
      <button
        onClick={enter}
        aria-label="Tap or press SPACE to enter the portfolio"
      >
        Tap or press <kbd>SPACE</kbd>
      </button>
    </section>
  );
}
