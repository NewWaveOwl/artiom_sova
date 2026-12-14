import {point} from '../../utils/hexCoordinates';
const sprites=import.meta.glob('../../assets/game/unit_*.png',{query:'?url',import:'default',eager:true});
export const sprite=name=>sprites['../../assets/game/unit_'+name.toLowerCase()+'.png'];
export default function Unit({name,id,active,select}){
 return <button className={'unit '+(active?'active':'')} style={point(id)} aria-pressed={active} onClick={()=>select(name)}>
 <img src={sprite(name)} alt={name} draggable="false"/>
 </button>
}
