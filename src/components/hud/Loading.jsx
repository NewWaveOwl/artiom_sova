import owl from '../../assets/game/owl-placeholder.svg?url';
import './Loading.css';

export default function Loading({ deploying }) {
  return (
    <section className="loading" role="status">
      <header>
        New Dawn <small>GLACIER RELAY</small>
      </header>
      <div className="pulse">
        <img width="144" src={owl} alt="" />
      </div>
      <h1>Artiom Sova</h1>
      {deploying ? 'Deploying Breacher' : 'Loading terrain'}
      <div className="progress" />
    </section>
  );
}
