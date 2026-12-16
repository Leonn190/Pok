import type {Match,Entity,Cast,Vec,AttackDef,Weather} from '../model.js';
import {BASIC_SLOT,basicFor,emptyAttack,specialBit,resolveAttack} from '../../content/attacks.js';
import {DT,ticks} from '../../content/rules.js';
import {add,mul,normal,sub,distance,dot,clamp,segmentDistance,segmentHit,length} from '../math.js';
import {stats} from './stats.js';
import {has,STOP,applyEffect,shield,buff} from './effects.js';
import {allowed,impact,heal,protectedBase} from './damage.js';
import {castPassive} from './passives.js';
import {cell,lineOfSight,nearby,wallFraction,findSpawn} from '../world/grid.js';
import {emit} from '../events.js';
import {activateOrbit,updateOrbits} from './orbits.js';
import {base} from '../../content/map.js';
import {supportContribution} from '../economy/support.js';
export function weatherAt(m:Match,p:Vec):Weather {if(distance(p,base(0))<=192||distance(p,base(1))<=192)return'normal';const climates=m.climates.filter(z=>z.end>=m.tick&&distance(z.pos,p)<=z.radius);return climates.at(-1)?.weather??m.grid.weather[cell(m.grid,p)]??'normal'}
export function attackFor(m:Match,e:Entity,slot:number){if(slot===BASIC_SLOT)return basicFor(m.catalog.pokemon[e.def]);const s=e.attacks[slot];const a=s?.stage&&m.catalog.attacks[s.id]?resolveAttack(m.catalog.attacks[s.id],s.path,s.stage):emptyAttack;return m.catalog.pokemon[e.def].kind==='free'?{...a,power:a.power*.6,utilityPower:a.utilityPower*.5,effectPower:a.effectPower*.5}:a}
const stateFor=(e:Entity,slot:number)=>slot===BASIC_SLOT?e.basic:e.attacks[slot];
export function canCast(m:Match,e:Entity,slot:number){if(!e.alive||e.cast||e.channelCooldown||m.phase!=='playing'||has(e,...STOP,'silence','fear','taunt'))return false;const s=stateFor(e,slot);if(!s||!s.stage||s.ready>m.tick)return false;const a=attackFor(m,e,slot);return !!a.id&&e.energy>=a.energy+(a.energyRate?a.energyRate*ticks(a.interval)*DT:0)&&!(a.executor==='orbit'&&e.orbit)&&(!['dash','teleport'].includes(a.executor)||!has(e,'root'))}
export function startCast(m:Match,e:Entity,slot:number,aim:Vec){if(!canCast(m,e,slot))return false;const a=attackFor(m,e,slot);let direction=normal(sub(aim,e.pos));if(!length(direction))direction={...e.facing};const confusion=e.effects.find(s=>s.kind==='confusion');if(confusion){const rad=confusion.power*Math.PI/180;direction={x:direction.x*Math.cos(rad)-direction.y*Math.sin(rad),y:direction.x*Math.sin(rad)+direction.y*Math.cos(rad)}}
 const range=a.executor==='teleport'?a.distance:a.range;const pos=add(e.pos,mul(direction,Math.min(distance(e.pos,aim),range||distance(e.pos,aim))));
 if(a.range&&['circle','zone','teleport'].includes(a.executor)&&!lineOfSight(m.grid,e.pos,pos))return false;if(a.executor==='teleport'&&!findSpawn(m,pos,e.radius,e.team,32,e.id,p=>distance(e.pos,p)<=a.distance&&lineOfSight(m.grid,e.pos,p)))return false;
 const p=m.players.find(p=>p.entity===e.id);if(p)p.recall=0;e.cast={id:m.nextId++,attack:a,slot,aim:pos,origin:{...e.pos},direction,commit:m.tick+ticks(a.prepare),end:Infinity,committed:false,offense:{...stats(m,e)},weather:weatherAt(m,e.pos),hit:new Set(),start:m.tick,boost:1};e.facing=direction;return true;
}
function utility(m:Match,e:Entity,c:Cast){const a=c.attack,duration=a.duration||3,center=a.range?c.aim:e.pos;let targets=nearby(m,center,a.radius||a.range||1).filter(t=>t.alive&&t.team===e.team&&!protectedBase(e)===!protectedBase(t));if(!a.radius)targets=[e];
 if(a.heal&&a.range)targets=nearby(m,e.pos,a.range).filter(t=>t.team===e.team&&t.alive&&protectedBase(e)===protectedBase(t)).sort((a,b)=>a.hp/a.stats.Vida-b.hp/b.stats.Vida||a.id-b.id).slice(0,1);
 for(const target of targets){let value=(a.shield+a.heal+a.spa*c.offense.SpA+a.utilityHp*c.offense.Vida)*a.utilityPower;if(a.shield){shield(m,target,`${e.id}:${a.id}`,value,duration,a.shieldKind);supportContribution(m,e,target);if(m.catalog.pokemon[e.def].passive==='clear-body'&&target.id!==e.id&&(e.passive.clear??0)<=m.tick){shield(m,e,'clear-body',value*.25,3);e.passive.clear=m.tick+ticks(5)}}if(a.heal)heal(m,target,value,e)}
 if(a.selfDef)buff(m,e,`def:${a.id}`,duration,{Def:a.selfDef,SpD:a.selfDef});if(a.haste){if(e.kind==='wild')buff(m,e,`haste:${a.id}`,duration,{HVl:20});else applyEffect(m,e,e,{id:'haste',duration,power:a.haste},a.id)}
 if(a.weather)m.climates.push({id:m.nextId++,pos:{...center},radius:a.radius||135,weather:a.weather,end:m.tick+ticks(a.duration)});
}
export function area(m:Match,e:Entity,c:Cast,center:Vec,periodic=false){const a=c.attack,max=a.executor==='cone'||a.executor==='line'?a.range:a.radius||a.width/2;for(const target of nearby(m,center,max+32)){if(c.hit.has(target.id)&&!periodic||!allowed(m,e,target,c.origin))continue;const d=distance(center,target.pos);let hit=false;
 if(a.executor==='cone'){const v=normal(sub(target.pos,center)),angle=Math.acos(clamp(dot(v,c.direction),-1,1)),margin=Math.asin(Math.min(1,target.radius/(d||1)));hit=d<=a.range+target.radius&&angle<=a.angle*Math.PI/360+margin}
 else if(a.executor==='line'){const end=add(center,mul(c.direction,a.range));hit=segmentDistance(target.pos,center,end)<=target.radius+a.width/2}
 else hit=d<=a.radius+target.radius;
 if(hit&&lineOfSight(m.grid,center,target.pos)){impact(m,e,target,c,1,periodic);}}}
function commit(m:Match,e:Entity,c:Cast){const a=c.attack;if(!e.alive||a.activation==='hold'&&!(e.input.buttons&specialBit(c.slot))||e.energy<a.energy||has(e,...STOP,'silence','fear','taunt')||['dash','teleport'].includes(a.executor)&&has(e,'root')){e.cast=undefined;return}if(a.range&&['circle','zone','teleport'].includes(a.executor)){const delta=sub(c.aim,e.pos);c.aim=add(e.pos,mul(normal(delta),Math.min(distance(e.pos,c.aim),a.executor==='teleport'?a.distance:a.range)));if(!lineOfSight(m.grid,e.pos,c.aim)){e.cast=undefined;return}}const teleport=a.executor==='teleport'?findSpawn(m,c.aim,e.radius,e.team,32,e.id,p=>distance(e.pos,p)<=a.distance&&lineOfSight(m.grid,e.pos,p)):null;if(a.executor==='teleport'&&!teleport){e.cast=undefined;return}const s=stateFor(e,c.slot),prior=e.energy;e.energy-=a.energy;c.origin={...e.pos};c.offense={...stats(m,e)};c.weather=weatherAt(m,e.pos);c.committed=true;const coefficient=c.slot===BASIC_SLOT?1:.4;s.lastCd=Math.max(.15,a.cd/(1+coefficient*c.offense.HVl/100));s.ready=m.tick+ticks(s.lastCd);if(a.activation==='hold'){s.ready=Infinity;e.channelCooldown={slot:c.slot,cd:s.lastCd,id:c.id};c.next=c.commit+ticks(a.interval)}c.end=a.activation==='hold'?Infinity:m.tick+ticks(a.recover+(a.executor==='dash'||a.executor==='channel'?a.duration:0));e.lastReveal=a.category==='utility'?e.lastReveal:m.tick;e.effects=e.effects.filter(s=>s.kind!=='invisible');
 if((e.passive.blazeReady??-Infinity)>=m.tick&&a.category==='special'){c.boost*=1.15;e.passive.blazeReady=-Infinity}if((e.passive.reactionReady??-Infinity)>=m.tick){c.boost*=1.12;e.passive.reactionReady=-Infinity}castPassive(m,e,c.slot,a,c.id,prior);emit(m,{type:'cast',pos:e.pos,source:e.id,attack:a.id,amount:Math.atan2(c.direction.y,c.direction.x)});
 if(a.selfBurn)applyEffect(m,e,e,{id:'burn',duration:3,power:a.selfBurn},a.id,c.offense,c.weather,c.origin);
 if(a.executor==='orbit')activateOrbit(m,e,c);
 else if(a.activation==='hold'){}
 else if(a.executor==='projectile')m.projectiles.push({id:m.nextId++,cast:c,source:e.id,team:e.team,pos:{...e.pos},previous:{...e.pos},direction:c.direction,remaining:a.range,hits:[]});
 else if(a.executor==='zone')m.zones.push({pulses:1,id:m.nextId++,cast:c,source:e.id,team:e.team,pos:{...c.aim},end:m.tick+ticks(Math.max(a.duration,a.interval)),next:m.tick+ticks(a.interval)});
 else if(a.executor==='teleport'){if(teleport){e.pos=teleport;m.visibilityDirty=true}utility(m,e,c)}
 else if(a.executor==='channel'){}
 else if(a.executor==='dash'){}
 else if(a.category==='utility')utility(m,e,c);
 else{area(m,e,c,a.range&&a.executor==='circle'?c.aim:e.pos);if(a.selfDef)buff(m,e,`def:${a.id}`,3,{Def:a.selfDef});if(a.selfHarm&&!c.hit.size)e.hp=Math.max(1,e.hp*.95)}
}
export function casts(m:Match){for(const e of m.entities.values()){if(!e.alive){e.orbit=undefined;if(e.channelCooldown){stateFor(e,e.channelCooldown.slot).ready=m.tick+ticks(e.channelCooldown.cd);e.channelCooldown=undefined}continue}if(e.input.cancelled&&(!e.cast?.committed||e.cast.attack.activation==='hold'))e.cast=undefined;let c=e.cast;if(c&&!c.committed&&m.tick>=c.commit)commit(m,e,c);c=e.cast;if(c?.committed){const a=c.attack;
 if(a.activation==='hold'){
 if(!(e.input.buttons&specialBit(c.slot))||e.input.cancelled||has(e,...STOP,'silence','fear','taunt')){e.cast=undefined;e.input.pressed=e.input.released=0;continue}
 c.origin={...e.pos};c.direction=normal(sub(e.input.aim,e.pos));e.facing=c.direction;
 if(m.tick>=(c.next??Infinity)){const cost=a.energyRate*ticks(a.interval)*DT;if(e.energy+1e-8<cost){e.cast=undefined;e.input.pressed=e.input.released=0;continue}e.energy=Math.max(0,e.energy-cost);e.lastReveal=m.tick;const heat=1+(a.heat-1)*Math.min(1,(m.tick-c.commit)/ticks(2.5));const pulse={...c,attack:{...a,power:a.power*ticks(a.interval)*DT*heat},hit:new Set<number>()};area(m,e,pulse,e.pos,true);c.next=m.tick+ticks(a.interval)}
 }
 if(a.executor==='dash'&&m.tick<c.commit+ticks(a.duration)&&!c.finished){
 if(has(e,...STOP,'root')){e.cast=undefined;e.input.pressed=e.input.released=0;continue}
 const prev={...e.pos},step=Math.min(a.distance-(c.travelled??0),a.distance/(a.duration||DT)*DT),end=add(prev,mul(c.direction,step));
 let fraction=wallFraction(m.grid,prev,end,e.radius,e.team);
 const bodies=nearby(m,prev,step+96).filter(t=>t.id!==e.id&&t.alive).map(t=>({t,time:segmentHit(prev,end,t.pos,t.radius+e.radius)})).filter((v):v is {t:Entity;time:number}=>v.time!==null&&v.time<=fraction).sort((a,b)=>a.time-b.time||a.t.id-b.t.id),body=bodies[0];
 if(body)fraction=body.time;e.pos=add(prev,mul(c.direction,Math.max(0,fraction-.001)));c.travelled=(c.travelled??0)+step*fraction;
 if(body&&allowed(m,e,body.t,c.origin)){impact(m,e,body.t,c);if(a.radius)area(m,e,{...c,attack:{...a,executor:'circle',effects:[]}},e.pos);emit(m,{type:'impact',pos:e.pos,source:e.id,attack:a.id,amount:a.radius||18})}
 if(fraction<1||(c.travelled??0)>=a.distance-.1){c.finished=true;c.end=m.tick+ticks(a.recover)}
 }
 if(a.executor==='dash'&&m.tick>=c.commit+ticks(a.duration)&&!c.finished){c.finished=true;if(a.radius&&!a.stopOnBody)area(m,e,{...c,attack:{...a,executor:'circle'}},e.pos);utility(m,e,c);}
 if(a.executor==='channel'&&!c.finished&&m.tick>=c.commit+ticks(a.duration)){heal(m,e,(a.heal+a.utilityHp*c.offense.Vida)*a.utilityPower,e);c.finished=true}if(m.tick>=c.end)e.cast=undefined}
 if(e.channelCooldown&&e.cast?.id!==e.channelCooldown.id){const pending=e.channelCooldown,s=stateFor(e,pending.slot);s.ready=m.tick+ticks(pending.cd);e.channelCooldown=undefined}
 if(m.phase==='playing'&&!e.input.cancelled){for(let slot=3;slot>=0;slot--){const a=attackFor(m,e,slot),bit=specialBit(slot);if(a.activation==='release'?!!(e.input.released&bit):!!(e.input.pressed&bit))startCast(m,e,slot,e.input.aim)}if((e.input.buttons|e.input.pressed)&1)startCast(m,e,BASIC_SLOT,e.input.aim)}
 e.input.pressed=e.input.released=0;e.input.cancelled=false;
 }
 updateOrbits(m);

 for(const projectile of m.projectiles){const e=m.entities.get(projectile.source);if(!e||projectile.target!==undefined&&!m.entities.get(projectile.target)?.alive){projectile.remaining=0;continue}const a=projectile.cast.attack,step=Math.min(projectile.remaining,a.speed*DT),end=add(projectile.pos,mul(projectile.direction,step)),wall=wallFraction(m.grid,projectile.pos,end,a.width/2,projectile.team),candidates=nearby(m,projectile.pos,step+64).filter(t=>!projectile.hits.includes(t.id)&&allowed(m,e,t,projectile.cast.origin)).map(t=>({t,time:segmentHit(projectile.pos,end,t.pos,t.radius+a.width/2)})).filter((v):v is {t:Entity;time:number}=>v.time!==null&&v.time<wall).sort((a,b)=>a.time-b.time||a.t.id-b.t.id);
 for(const{t,time}of candidates){const hit=add(projectile.pos,mul(sub(end,projectile.pos),time));if(a.radius)area(m,e,{...projectile.cast,attack:{...a,executor:'circle'}},hit);else impact(m,e,t,projectile.cast,projectile.hits.length?.65:1);emit(m,{type:'impact',pos:hit,source:e.id,attack:a.id,amount:a.radius||8});projectile.hits.push(t.id);if(projectile.hits.length>a.pierce){projectile.remaining=0;break}}if(wall<1&&!projectile.hits.length)emit(m,{type:'impact',pos:add(projectile.pos,mul(sub(end,projectile.pos),wall)),source:e.id,attack:a.id,amount:8});projectile.previous={...projectile.pos};projectile.pos=add(projectile.pos,mul(sub(end,projectile.pos),wall));projectile.remaining=wall<1?0:projectile.remaining-step;}
 m.projectiles=m.projectiles.filter(p=>p.remaining>0);for(const z of m.zones)if(z.next<=m.tick&&z.next<=z.end){const e=m.entities.get(z.source);if(e)area(m,e,z.cast,z.pos,true);z.pulses++;z.next=z.cast.commit+ticks(z.pulses*z.cast.attack.interval)}m.zones=m.zones.filter(z=>z.end>m.tick);m.climates=m.climates.filter(z=>z.end>=m.tick);
}
