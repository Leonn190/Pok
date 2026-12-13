import type {Match,Entity,Cast,Vec,AttackDef,Weather,TeamId} from '../model.js';
import {resolveAttack} from '../../content/attacks.js';
import {DT,ticks} from '../../content/rules.js';
import {add,mul,normal,sub,distance,dot,clamp,segmentDistance,segmentHit,length} from '../math.js';
import {stats} from './stats.js';
import {has,STOP,applyEffect,shield,buff} from './effects.js';
import {allowed,impact,heal,protectedBase} from './damage.js';
import {castPassive} from './passives.js';
import {cell,lineOfSight,nearby,wallFraction,free,findSpawn} from '../world/grid.js';
import {moveEntity} from '../world/movement.js';
import {emit} from '../events.js';
export function weatherAt(m:Match,p:Vec):Weather {const climates=m.climates.filter(z=>z.end>=m.tick&&distance(z.pos,p)<=z.radius);return climates.at(-1)?.weather??m.grid.weather[cell(m.grid,p)]??'normal'}
export function attackFor(m:Match,e:Entity,slot:number){const s=e.attacks[slot];return resolveAttack(m.catalog.attacks[s.id],s.path,s.stage,s.mastery)}
export function canCast(m:Match,e:Entity,slot:number){if(!e.alive||e.cast||m.phase!=='playing'||has(e,...STOP,'silence','fear','taunt'))return false;const s=e.attacks[slot];if(!s||s.ready>m.tick)return false;const a=attackFor(m,e,slot);return e.energy>=a.energy&&(!['dash','teleport'].includes(a.executor)||!has(e,'root'))}
export function startCast(m:Match,e:Entity,slot:number,aim:Vec){if(!canCast(m,e,slot))return false;const a=attackFor(m,e,slot);let direction=normal(sub(aim,e.pos));if(!length(direction))direction={...e.facing};const confusion=e.effects.find(s=>s.kind==='confusion');if(confusion){const rad=confusion.power*Math.PI/180;direction={x:direction.x*Math.cos(rad)-direction.y*Math.sin(rad),y:direction.x*Math.sin(rad)+direction.y*Math.cos(rad)}}
 const range=a.executor==='teleport'?a.distance:a.range;const pos=add(e.pos,mul(direction,Math.min(distance(e.pos,aim),range||distance(e.pos,aim))));
 if(a.range&&['circle','zone','teleport'].includes(a.executor)&&!lineOfSight(m.grid,e.pos,pos))return false;if(a.executor==='teleport'&&!findSpawn(m,pos,e.radius,e.team,32,e.id))return false;
 const p=m.players.find(p=>p.entity===e.id);if(p)p.recall=0;e.cast={id:m.nextId++,attack:a,slot,aim:pos,origin:{...e.pos},direction,commit:m.tick+ticks(a.prepare),end:Infinity,committed:false,offense:{...stats(m,e)},weather:weatherAt(m,e.pos),hit:new Set(),start:m.tick,boost:1};e.facing=direction;return true;
}
function utility(m:Match,e:Entity,c:Cast){const a=c.attack,duration=a.duration||3,center=a.range?c.aim:e.pos;let targets=nearby(m,center,a.radius||a.range||1).filter(t=>t.alive&&t.team===e.team&&!protectedBase(e)===!protectedBase(t));if(!a.radius)targets=[e];
 if(a.heal&&a.range)targets=nearby(m,e.pos,a.range).filter(t=>t.team===e.team&&t.alive&&protectedBase(e)===protectedBase(t)).sort((a,b)=>a.hp/a.stats.Vida-b.hp/b.stats.Vida||a.id-b.id).slice(0,1);
 for(const target of targets){let value=(a.shield+a.heal+a.spa*c.offense.SpA+a.utilityHp*c.offense.Vida)*a.utilityPower;if(a.id==='chesnaught-2'&&target.id!==e.id)value*=.6;if(a.shield){shield(m,target,`${e.id}:${a.id}`,value,duration,a.shieldKind);if(m.catalog.pokemon[e.def].passive==='clear-body'&&target.id!==e.id&&(e.passive.clear??0)<=m.tick){shield(m,e,'clear-body',value*.25,3);e.passive.clear=m.tick+ticks(5)}}if(a.heal)heal(m,target,value,e)}
 if(a.selfDef)buff(m,e,`def:${a.id}`,duration,{Def:a.selfDef,SpD:a.id.startsWith('native-')?a.selfDef:0});if(a.haste){if(e.kind==='wild')buff(m,e,`haste:${a.id}`,duration,{HVl:20});else applyEffect(m,e,e,{id:'haste',duration,power:a.haste},a.id)}
 if(a.weather)m.climates.push({id:m.nextId++,pos:{...center},radius:a.radius||135,weather:a.weather,end:m.tick+ticks(a.duration)});
}
function pushTarget(m:Match,e:Entity,target:Entity,c:Cast){if(!target.alive||target.kind==='wild'||target.kind==='pillar')return;const a=c.attack,amount=a.push||a.pull;if(!amount)return;const direction=normal(a.pull?sub(a.range?c.aim:e.pos,target.pos):sub(target.pos,e.pos));moveEntity(m,target,mul(direction,amount*Math.min(1,Math.sqrt(1/target.mass))))}
export function area(m:Match,e:Entity,c:Cast,center:Vec,periodic=false){const a=c.attack,max=a.executor==='cone'||a.executor==='line'?a.range:a.radius||a.width/2;for(const target of nearby(m,center,max+32)){if(c.hit.has(target.id)&&!periodic||!allowed(m,e,target))continue;const d=distance(center,target.pos);let hit=false;
 if(a.executor==='cone'){const v=normal(sub(target.pos,center)),angle=Math.acos(clamp(dot(v,c.direction),-1,1)),margin=Math.asin(Math.min(1,target.radius/(d||1)));hit=d<=a.range+target.radius&&angle<=a.angle*Math.PI/360+margin}
 else if(a.executor==='line'){const end=add(center,mul(c.direction,a.range));hit=segmentDistance(target.pos,center,end)<=target.radius+a.width/2}
 else hit=d<=a.radius+target.radius;
 if(hit&&lineOfSight(m.grid,center,target.pos)){impact(m,e,target,c,1,periodic);pushTarget(m,e,target,c)}}}
function commit(m:Match,e:Entity,c:Cast){const a=c.attack;if(!e.alive||e.energy<a.energy||has(e,...STOP,'silence','fear','taunt')||['dash','teleport'].includes(a.executor)&&has(e,'root')){e.cast=undefined;return}const s=e.attacks[c.slot],prior=e.energy;e.energy-=a.energy;c.origin={...e.pos};c.offense={...stats(m,e)};c.weather=weatherAt(m,e.pos);c.committed=true;const coefficient=m.catalog.pokemon[e.def].kind==='hero'?[1,.5,.35,.35][c.slot]:[.8,.5,.3,.3][c.slot];s.lastCd=Math.max(.15,a.cd/(1+coefficient*c.offense.HVl/100));s.ready=m.tick+ticks(s.lastCd);c.end=m.tick+ticks(a.recover+(a.executor==='dash'||a.executor==='channel'?a.duration:0));e.lastReveal=a.category==='utility'?e.lastReveal:m.tick;e.effects=e.effects.filter(s=>s.kind!=='invisible');
 if((e.passive.blazeReady??-Infinity)>=m.tick&&a.category==='special'){c.boost*=1.15;e.passive.blazeReady=-Infinity}if((e.passive.reactionReady??-Infinity)>=m.tick){c.boost*=1.12;e.passive.reactionReady=-Infinity}castPassive(m,e,c.slot,a,c.id,prior);emit(m,{type:'cast',pos:e.pos,source:e.id,attack:a.id,amount:Math.atan2(c.direction.y,c.direction.x)});
 if(a.executor==='projectile')m.projectiles.push({id:m.nextId++,cast:c,source:e.id,team:e.team,pos:{...e.pos},previous:{...e.pos},direction:c.direction,remaining:a.range,hits:[]});
 else if(a.executor==='zone')m.zones.push({id:m.nextId++,cast:c,source:e.id,team:e.team,pos:{...c.aim},end:m.tick+ticks(Math.max(a.duration,a.interval)),next:m.tick+ticks(a.interval)});
 else if(a.executor==='teleport'){const target=findSpawn(m,c.aim,e.radius,e.team,32,e.id);if(target)e.pos=target;utility(m,e,c)}
 else if(a.executor==='channel'){}
 else if(a.executor==='dash'){}
 else if(a.category==='utility')utility(m,e,c);
 else{area(m,e,c,a.range&&a.executor==='circle'?c.aim:e.pos);if(a.selfDef)buff(m,e,`def:${a.id}`,3,{Def:a.selfDef});if(a.selfHarm&&!c.hit.size)e.hp=Math.max(1,e.hp*.95)}
}
export function casts(m:Match){for(const e of m.entities.values()){if(!e.alive)continue;let c=e.cast;if(c&&!c.committed&&m.tick>=c.commit)commit(m,e,c);c=e.cast;if(c?.committed){const a=c.attack;
 if(a.executor==='dash'&&m.tick<c.commit+ticks(a.duration)){if(has(e,...STOP,'root')){e.cast=undefined;continue}const prev={...e.pos},step=a.distance/(a.duration||DT)*DT;moveEntity(m,e,mul(c.direction,step));for(const target of nearby(m,e.pos,step+64)){if(c.hit.has(target.id)||!allowed(m,e,target))continue;if(segmentDistance(target.pos,prev,e.pos)<=target.radius+(a.width||32)/2){if(a.stopOnBody){if(a.radius)area(m,e,{...c,attack:{...a,executor:'circle'}},e.pos);else impact(m,e,target,c);c.commit=m.tick-ticks(a.duration);break}else if(!a.radius)impact(m,e,target,c)}}if(distance(prev,e.pos)<step*.2)c.commit=m.tick-ticks(a.duration)}
 if(a.executor==='dash'&&m.tick>=c.commit+ticks(a.duration)&&!e.passive[`dashDone:${c.id}`]){e.passive[`dashDone:${c.id}`]=1;if(a.radius&&!a.stopOnBody)area(m,e,{...c,attack:{...a,executor:'circle'}},e.pos);utility(m,e,c);if(a.tree==='M'&&e.attacks[c.slot].stage>=2&&e.attacks[c.slot].path[0]==='A'&&a.category==='utility')buff(m,e,'mobility-amp',1.5,{Amp:.2})}
 if(m.tick>=c.end){if(a.executor==='channel')heal(m,e,(a.heal+a.utilityHp*c.offense.Vida)*a.utilityPower,e);e.cast=undefined}}
 if(!e.cast&&m.phase==='playing'){const pressed=e.input.pressed|(e.input.buttons&1);for(let slot=3;slot>=0;slot--)if(pressed&(1<<slot)){startCast(m,e,slot,e.input.aim);break}}e.input.pressed=0;}
 for(const projectile of m.projectiles){const e=m.entities.get(projectile.source);if(!e)continue;const a=projectile.cast.attack,step=Math.min(projectile.remaining,a.speed*DT),end=add(projectile.pos,mul(projectile.direction,step)),wall=wallFraction(m.grid,projectile.pos,end,a.width/2,projectile.team),candidates=nearby(m,projectile.pos,step+64).filter(t=>!projectile.hits.includes(t.id)&&allowed(m,e,t)).map(t=>({t,time:segmentHit(projectile.pos,end,t.pos,t.radius+a.width/2)})).filter((v):v is {t:Entity;time:number}=>v.time!==null&&v.time<wall).sort((a,b)=>a.time-b.time||a.t.id-b.t.id);
 for(const{t,time}of candidates){const hit=add(projectile.pos,mul(sub(end,projectile.pos),time));if(a.radius)area(m,e,{...projectile.cast,attack:{...a,executor:'circle'}},hit);else impact(m,e,t,projectile.cast,projectile.hits.length?.65:1);projectile.hits.push(t.id);if(projectile.hits.length>a.pierce){projectile.remaining=0;break}}projectile.previous={...projectile.pos};projectile.pos=add(projectile.pos,mul(sub(end,projectile.pos),wall));projectile.remaining=wall<1?0:projectile.remaining-step;}
 m.projectiles=m.projectiles.filter(p=>p.remaining>0);for(const z of m.zones)if(z.next<=m.tick&&z.next<=z.end){const e=m.entities.get(z.source);if(e)area(m,e,z.cast,z.pos,true);z.next+=ticks(z.cast.attack.interval)}m.zones=m.zones.filter(z=>z.end>m.tick);m.climates=m.climates.filter(z=>z.end>=m.tick);
}
