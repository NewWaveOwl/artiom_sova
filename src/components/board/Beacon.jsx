import { useLayoutEffect, useRef } from 'react';
import { point } from '../../utils/hexCoordinates';
import flag from '../../assets/game/ArtworkVault.png?url';
const rings = import.meta.glob('../../assets/game/BeaconBase*.svg', {
  query: '?url',
  eager: true,
  import: 'default',
});
export default function Beacon({ vault, occupied, veiled, view }) {
  const { id, name, color, number } = vault;
  const label = useRef(null);
  useLayoutEffect(() => {
    if (veiled) return;
    const node = label.current,
      world = node.closest('.world');
    const controls = Array.from(
      document.querySelectorAll('.map-tools,.identity,.map-camera'),
    );
    function position(event) {
      if (
        event?.type === 'transitionend' &&
        (event.target !== world || event.propertyName !== 'transform')
      )
        return;
      const boxLabel = node.getBoundingClientRect();
      if (!boxLabel.height) return;
      const scale = boxLabel.height / node.offsetHeight;
      const offset =
        (parseFloat(node.style.getPropertyValue('--avoid')) || 0) * scale;
      const r = {
        left: boxLabel.left,
        right: boxLabel.right,
        top: boxLabel.top - offset,
        bottom: boxLabel.bottom - offset,
      };
      let shift = 0;
      for (const control of controls) {
        const box = control.getBoundingClientRect();
        if (
          r.left < box.right + 4 &&
          r.right > box.left - 4 &&
          r.top < box.bottom + 4 &&
          r.bottom > box.top - 4
        ) {
          shift =
            box.top < innerHeight / 2
              ? box.bottom + 6 - r.top
              : box.top - 6 - r.bottom;
          break;
        }
      }
      node.style.setProperty('--avoid', shift / scale + 'px');
    }
    position();
    world.addEventListener('transitionend', position);
    window.addEventListener('resize', position);
    return () => {
      world.removeEventListener('transitionend', position);
      window.removeEventListener('resize', position);
    };
  }, [view, veiled, occupied]);
  const ring = [0, 1, 2, 3, 4, 5, 5, 6, 7, 3][number - 1];
  return (
    <div className={veiled ? 'beacon veiled' : 'beacon'} style={point(id)}>
      {!occupied && (
        <>
          <img
            width="52"
            src={rings['../../assets/game/BeaconBase' + (ring || '') + '.svg']}
            alt=""
          />
          <img width="60" src={flag} alt="" />
        </>
      )}
      <b ref={label} style={{ background: color }}>
        {name}
      </b>
    </div>
  );
}
