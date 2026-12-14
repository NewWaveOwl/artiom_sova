import {useState} from 'react';
import terrain from '../../assets/game/ArtworkMap2.png?url';
import breacher from '../../assets/game/unit_breacher.png?url';
import {point,neighbors} from '../../utils/hexCoordinates';
import useCamera from './useCamera';
import './HexBoard.css';

export default function HexBoard(){
 const [game,setGame]=useState({units:{Breacher:'0,0'},selected:'Breacher',turn:1});
 const {units,selected,turn}=game;
 const tile=units[selected];
 const [mode,setMode]=useState('move');
 const camera=useCamera();
 const reachable=mode==='move'?neighbors(tile,units):[];
 function move(to){
   if(!reachable.includes(to))return;
   setGame({...game,turn:turn+1,units:{...units,[selected]:to}});
   camera.center(to);
 }
 return <section className="viewport" {...camera.events}>
 <div className="world" style={camera.style}>
  <img className="terrain" src={terrain} alt="Glacier Relay"/>
  {reachable.map(id=><button className="hex" key={id} style={point(id)} aria-label={'Move to '+id} onClick={()=>move(id)}/>)}
  <button className="unit active" style={point(tile)} onClick={()=>setMode('move')}><img src={breacher} alt="Breacher"/></button>
 </div>
 <div className="camera glass"><button aria-label="Zoom out" onClick={()=>camera.zoom(.85)}>−</button>
 <button onClick={()=>camera.center(tile)}>Turn {turn} · Center</button>
 <button aria-label="Zoom in" onClick={()=>camera.zoom(1.18)}>+</button></div>
 </section>
}
