import Control from './Control';
import './Hud.css';
export default function Hud({ setPanel, camera, recenter }) {
  return (
    <>
      <Control
        icon="owl"
        label="About Artiom Sova"
        aria-haspopup="dialog"
        className="identity"
        onClick={() => setPanel('Profile')}
      />
      <nav className="map-tools" aria-label="Portfolio">
        <Control
          icon="folder"
          label="Vaults"
          onClick={() => setPanel('Vaults')}
        />
        <Control icon="map" label="Atlas" onClick={() => setPanel('Atlas')} />
        <Control
          icon="trophy"
          label="Battle report and achievements"
          onClick={() => setPanel('Battle')}
        />
      </nav>
      <div className="map-camera" role="group" aria-label="Map controls">
        <Control
          icon="plus"
          label="Zoom in"
          disabled={camera.atMax}
          onClick={() => camera.zoom(1.18)}
        />
        <Control
          icon="minus"
          label="Zoom out"
          disabled={camera.atMin}
          onClick={() => camera.zoom(1 / 1.18)}
        />
        <Control
          icon="gps-2"
          label="Recenter on active robot"
          onClick={recenter}
        />
      </div>
    </>
  );
}
