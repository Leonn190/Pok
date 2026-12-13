import type {Vec,Terrain} from '../model.js';
import {add,mul,normal,sub} from '../math.js';
/** The same terrain and inertia calculation is used by authority and prediction. */
export function movementVelocity(types:readonly string[],terrain:Terrain,speed:number,direction:Vec,previous:Vec,locked:boolean,castSlow:boolean,factor=1,dt=1/30):Vec{
 if(terrain==='water'&&!types.includes('water')&&!types.includes('flying'))factor*=.9;
 if(terrain==='mud'&&!types.includes('flying'))factor*=.8;
 if(castSlow)factor*=.7;
 let desired=mul(normal(direction),speed*factor);
 if(terrain==='ice'&&!types.includes('ice')&&!locked)desired=add(previous,mul(sub(desired,previous),1-Math.exp(-dt/.35)));
 return desired;
}
