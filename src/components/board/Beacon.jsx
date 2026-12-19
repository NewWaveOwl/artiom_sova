import { point } from '../../utils/hexCoordinates';
import { MapArt } from './MapArt';
import flag from '../../assets/game/ArtworkVault.png?url';
const rings = import.meta.glob('../../assets/game/BeaconBase*.svg', {
  query: '?url',
  eager: true,
  import: 'default',
});
export default function Beacon({ vault, occupied, veiled }) {
  const { id, name, color, number } = vault;
  const ring = [0, 1, 2, 3, 4, 5, 5, 6, 7, 3][number - 1];
  return (
    <div className={veiled ? 'beacon veiled' : 'beacon'} style={point(id)}>
      {!occupied && (
        <>
          {!veiled && (
            <MapArt
              art="ring"
              at={id}
              width="52"
              src={
                rings['../../assets/game/BeaconBase' + (ring || '') + '.svg']
              }
              alt=""
            />
          )}
          <MapArt
            art="flag"
            at={id}
            veiled={veiled}
            width="60"
            src={flag}
            alt=""
          />
        </>
      )}
      <b style={{ background: color }}>{name}</b>
    </div>
  );
}
