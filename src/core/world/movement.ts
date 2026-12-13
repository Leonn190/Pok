import type {Match,Entity,Vec,TeamId} from '../model.js';
import {stats} from '../combat/stats.js';
import {has,STOP} from '../combat/effects.js';
import {cell,nearby,sweep,rebuildSpatial} from './grid.js';
import {DT,ticks} from '../../content/rules.js';
import {base} from '../../content/map.js';
import {add,sub,mul,normal,length,distance} from '../math.js';
import {itemHook} from '../combat/passives.js';
export function moveEntity(m:Match,e:Entity,delta:Vec){const prev=e.pos;e.pos=sweep(m.grid,prev,add(prev,delta),e.radius,e.team);return distance(prev,e.pos)}
export function movement(m:Match){for(const e of m.entities.values()){if(e.alive&&e.forced){if(e.forced.end>=m.tick)moveEntity(m,e,mul(e.forced.velocity,DT));else e.forced=undefined}if(!e.alive||e.kind==='wild'||e.cast?.committed&&e.cast.attack.executor==='dash'&&m.tick<e.cast.commit+ticks(e.cast.attack.duration))continue;const a=stats(m,e),types=m.catalog.pokemon[e.def].types,terrain=m.grid.terrain[cell(m.grid,e.pos)];let direction=normal({x:e.input.x,y:e.input.y}),factor=1;
 if(has(e,...STOP,'root')||e.cast?.committed&&e.cast.attack.executor==='channel')direction={x:0,y:0};else if(has(e,'fear','taunt')){const eff=e.effects.find(s=>s.kind==='fear')??e.effects.find(s=>s.kind==='taunt')!,source=m.entities.get(eff.source);if(source)direction=normal(sub(e.pos,source.pos));if(eff.kind==='taunt')direction=mul(direction,-1);else factor*=.75}
 if(terrain==='water'&&!types.includes('water')&&!types.includes('flying'))factor*=.9;if(terrain==='mud'&&!types.includes('flying'))factor*=.8;
 if(e.cast&&!e.cast.committed)factor*=.7;let desired=mul(direction,a.Vel*factor);if(terrain==='ice'&&!types.includes('ice')&&!has(e,...STOP,'root'))desired=add(e.vel,mul(sub(desired,e.vel),1-Math.exp(-DT/.35)));e.vel=desired;
 const before={...e.pos},moved=moveEntity(m,e,mul(desired,DT));if(m.phase==='preparation'&&e.team!==null&&distance(e.pos,base(e.team))>150)e.pos=add(base(e.team),mul(normal(sub(e.pos,base(e.team))),150));if(e.kind==='pillar'&&distance(e.pos,e.home)>130)e.pos=add(e.home,mul(normal(sub(e.pos,e.home)),130));
 if(moved>.01){if(!e.cast)e.facing=normal(desired);e.distanceMoved+=distance(before,e.pos);itemHook(m,e,'move',undefined,undefined,-1,moved);const p=m.players.find(p=>p.entity===e.id);if(p)p.recall=0}}
 rebuildSpatial(m);const budget=new Map<number,number>();const left=(id:number)=>budget.get(id)??12;for(let iteration=0;iteration<3;iteration++){for(const a of m.entities.values()){if(!a.alive)continue;for(const b of nearby(m,a.pos,a.radius+32)){if(b.id<=a.id)continue;const d=distance(a.pos,b.pos),overlap=a.radius+b.radius-d;if(overlap<=0)continue;const invA=a.kind==='wild'||a.kind==='pillar'?0:1/a.mass,invB=b.kind==='wild'||b.kind==='pillar'?0:1/b.mass,total=invA+invB;if(!total)continue;const direction=d?mul(sub(b.pos,a.pos),1/d):normal({x:(a.id%3)-1||1,y:b.id%2?1:-1}),push=Math.min(12,overlap);const da=Math.min(left(a.id),push*invA/total),db=Math.min(left(b.id),push*invB/total),ma=moveEntity(m,a,mul(direction,-da)),mb=moveEntity(m,b,mul(direction,db));budget.set(a.id,left(a.id)-ma);budget.set(b.id,left(b.id)-mb);if(ma<da&&invB){const extra=moveEntity(m,b,mul(direction,Math.min(left(b.id),da-ma)));budget.set(b.id,left(b.id)-extra)}if(mb<db&&invA){const extra=moveEntity(m,a,mul(direction,-Math.min(left(a.id),db-mb)));budget.set(a.id,left(a.id)-extra)}}}rebuildSpatial(m)}
}
