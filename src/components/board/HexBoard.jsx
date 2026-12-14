import {useState} from 'react';
import terrain from '../../assets/game/ArtworkMap2.png?url';
import Unit from './Unit';
import Orbit from '../hud/Orbit';
import {point,neighbors} from '../../utils/hexCoordinates';
import useCamera from './useCamera';
import './HexBoard.css';

export default function HexBoard(){
 const [game,setGame]=useState({units:{Breacher:'0,0',Protectors:'0,-2'},selected:'Breacher',turn:1});
 const {units,selected,turn}=game;
 const tile=units[selected];
 const [mode,setMode]=useState('idle');
 const camera=useCamera();
 const reachable=mode==='move'?neighbors(tile,units):[];
 function select(name){
   setMode(name===selected && mode==='orbit'?'idle':'orbit');
   setGame({...game,selected:name});
   camera.center(units[name]);
 }
 function move(to){
   if(!reachable.includes(to))return;
   setGame({...game,turn:turn+1,units:{...units,[selected]:to}});
   camera.center(to);setMode('idle');
 }
 return <section className="viewport" {...camera.events}>
 <div className="world" style={camera.style}>
  <img className="terrain" src={terrain} alt="Glacier Relay"/>
  {reachable.map(id=><button className="hex" key={id} style={point(id)} aria-label={'Move to '+id} onClick={()=>move(id)}/>)}
  {Object.entries(units).map(([name,id])=><Unit key={name} name={name} id={id} active={name===selected} select={select}/>)}
  <Orbit {...{mode,tile,selected,setMode,select}}/>
 </div>
 <div className="glass status"><small>ACTIVE ROBOT</small>{selected}</div>
 <div className="camera glass"><button aria-label="Zoom out" onClick={()=>camera.zoom(.85)}>−</button>
 <button onClick={()=>camera.center(tile)}>Turn {turn} · Center</button>
 <button aria-label="Zoom in" onClick={()=>camera.zoom(1.18)}>+</button></div>
 </section>
}
