import {useState} from 'react';
import terrain from '../../assets/game/ArtworkMap2.png?url';
import {advanceTurn} from '../../actions/advanceTurn';
import {resolveAbility} from '../../actions/resolveAbility';
import {sprite} from './Unit';
import Reaction from './Reaction';
import {vaults} from '../../data/vaults';
import Beacon from './Beacon';
import ProjectDrawer from '../panels/ProjectDrawer';
import Unit from './Unit';
import Orbit from '../hud/Orbit';
import {point,neighbors} from '../../utils/hexCoordinates';
import useCamera from './useCamera';
import './HexBoard.css';

export default function HexBoard(){
 const [game,setGame]=useState({units:{Breacher:'0,0',Protectors:'0,-2'},selected:'Breacher',turn:1,beacons:vaults.map(v=>v.id),enemies:{Sunlight:"2,0",Sunlight2:"1,3",Hawk:"-1,-5",Protectors:"-3,3"}});
 const {units,selected,turn,enemies,message,shield,beam}=game;
 const tile=units[selected];
 const [mode,setMode]=useState('idle');
 const [panel,setPanel]=useState(null);
 const vault=vaults.find(v=>v.id===tile);
 const close=()=>setPanel(null);
 const camera=useCamera();
 const reachable=mode==='move'?neighbors(tile,{...units,...enemies}):[];
 function ability(){
   setGame(resolveAbility(game));
   setMode('idle');
 }
 function select(name){
   setMode(name===selected && mode==='orbit'?'idle':'orbit');
   setGame({...game,selected:name});
   camera.center(units[name]);
 }
 function move(to){
   if(!reachable.includes(to))return;
   setGame(advanceTurn(game,to));
   camera.center(to);setMode('idle');
 }
 return <><section className="viewport" {...camera.events}>
 <div className="world" style={camera.style}>
  <img className="terrain" src={terrain} alt="Glacier Relay"/>
  {vaults.map(v=><Beacon key={v.id} vault={v} occupied={Object.values(units).includes(v.id)}/>)}
  {Object.entries(enemies).map(([name,id])=><img key={name} className="enemy" style={point(id)} alt={'Hostile '+name} src={sprite(name.replace(/\d/,'') )}/>)}
  {beam&&<Reaction key={turn} beam={beam}/>}
  {shield&&<div className="shield" style={point(units.Breacher)}/>}
  {reachable.map(id=><button className="hex" key={id} style={point(id)} aria-label={'Move to '+id} onClick={()=>move(id)}/>)}
  {Object.entries(units).map(([name,id])=><Unit key={name} name={name} id={id} active={name===selected} select={select}/>)}
  <Orbit {...{mode,tile,selected,setMode,select,ability,vault,setPanel}}/>
 </div>
 <output key={turn}>{message}</output>
 <div className="glass status"><small>ACTIVE ROBOT</small>{selected}</div>
 <div className="camera glass"><button aria-label="Zoom out" onClick={()=>camera.zoom(.85)}>−</button>
 <button onClick={()=>camera.center(tile)}>Turn {turn} · Center</button>
 <button aria-label="Zoom in" onClick={()=>camera.zoom(1.18)}>+</button></div>
 </section>
 {panel&&<ProjectDrawer vault={panel} close={close}/>}</>
}
