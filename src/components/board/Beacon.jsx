import { point } from '../../utils/hexCoordinates';
import flag from '../../assets/game/ArtworkVault.png?url';
const rings = import.meta.glob('../../assets/game/BeaconBase*.svg', {
  query: '?url',
  eager: true,
  import: 'default',
});
export default function Beacon({ vault, occupied, veiled }) {
  const { id, name, color, accent, number } = vault;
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
      <b style={{ background: color, borderColor: accent }}>{name}</b>
    </div>
  );
}
