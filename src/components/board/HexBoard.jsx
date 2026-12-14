import terrain from '../../assets/game/ArtworkMap2.png?url';
import breacher from '../../assets/game/unit_breacher.png?url';
import './HexBoard.css';

export default function HexBoard(){
 return <div className="world">
  <img className="terrain" src={terrain} alt="Glacier Relay"/>
  <img className="unit active" src={breacher} alt="Breacher"/>
 </div>
}
