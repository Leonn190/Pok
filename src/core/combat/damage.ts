import {launchOrb} from './orbits.js';
import type {Match,Entity,Cast,DamageKind,Element,Stats,Impact,Vec,Weather} from '../model.js';
import {distance,clamp,normal,sub,mul,add} from '../math.js';
import {base} from '../../content/map.js';
import {stats} from './stats.js';
import {has,shield,applyEffect,CC} from './effects.js';
import {effectiveness} from './types.js';
import {emit} from '../events.js';
import {ticks} from '../../content/rules.js';
import {supportContribution} from '../economy/support.js';
import {nearby,sweep} from '../world/grid.js';
import {defensivePassive,hitPassive,itemHook} from './passives.js';
export const protectedBase=(e:Entity,pos:Vec=e.pos)=>e.team!==null&&distance(pos,base(e.team))<160;
export function allowed(m:Match,source:Entity,target:Entity,origin?:Vec){if(!target.alive||source.id===target.id||source.kind==='wild'&&target.kind==='wild'||(target.team!==null&&source.team===target.team))return false;if(protectedBase(target)||protectedBase(source,origin))return false;return true}
export function heal(m:Match,e:Entity,amount:number,source?:Entity){if(!e.alive)return 0;const reduction=Math.max(0,...e.effects.filter(s=>s.kind==='wound').map(s=>s.power)),cap=e.kind==='pillar'?e.healCeiling:stats(m,e).Vida,n=Math.max(0,Math.min(cap-e.hp,amount*(1-reduction)));e.hp+=n;if(n>0){if(source?.owner){const p=m.players.find(p=>p.id===source.owner);if(p)p.healing+=n;supportContribution(m,source,e)}emit(m,{type:'heal',pos:e.pos,source:source?.id,target:e.id,amount:n})}return n}
export function weatherMultiplier(weather:string,type:Element){return weather==='rain'?(type==='water'?1.1:type==='fire'?.9:1):weather==='sun'?(type==='fire'?1.1:type==='water'?.9:1):weather==='snow'&&type==='ice'||weather==='electric'&&type==='electric'?1.1:1}
export function damage(m:Match,source:Entity|undefined,target:Entity,raw:number,category:DamageKind,type:Element,offense:Stats,options:{cast?:Cast;periodic?:boolean;environment?:boolean;scale?:number;weather?:Weather;origin?:Vec}={}){if(!target.alive||has(target,'invulnerable')||protectedBase(target)||source&&!allowed(m,source,target,options.cast?.origin??options.origin))return 0;
 const ts=stats(m,target),def=m.catalog.pokemon[target.def],cast=options.cast,direct=!!cast&&!options.periodic,kind=cast?.attack,defense=category==='physical'||kind?.physicalDefense?ts.Def:ts.SpD;
 let n=raw*(1+offense.Amp)*(target.kind==='wild'?1+offense.AS:1)*(1-ts.Dur)*(options.scale??1);
 if(category!=='true'){n*=100/(100+Math.max(0,defense-offense.Per));n*=effectiveness(type,def.types);if(cast||options.weather)n*=weatherMultiplier(cast?.weather??options.weather!,type)}
 if(target.kind==='pillar'&&!nearby(m,target.pos,220).some(e=>e.team!==null&&e.team!==target.team&&e.kind==='troop'))n*=.5;
 if(def.passive==='bulletproof'&&direct&&kind?.executor==='projectile'&&!kind.radius)n*=.85;
 if(def.passive==='thick-fat'&&!options.environment&&(type==='fire'||type==='ice'))n*=.85;
 if(def.passive==='volt-absorb'&&type==='electric'&&!options.environment&&(target.passive.volt??0)<=m.tick){n*=.5;target.energy=Math.min(ts.Ene,target.energy+12);target.passive.volt=m.tick+ticks(12)}
 if(def.passive==='pressure'&&direct&&source&&(target.passive[`pressure:${source.id}`]??0)<=m.tick){source.energy=Math.max(0,source.energy-5);target.passive[`pressure:${source.id}`]=m.tick+ticks(5)}
 if(!Number.isFinite(n)||n<=0)return 0;n=Math.max(0,n);const bypass=source&&m.catalog.pokemon[source.def].passive==='infiltrator'&&kind&&kind.executor==='projectile'?n*.15:0;let remaining=n-bypass;
 const shields=target.shields.filter(s=>s.kind==='universal'||s.kind===category).sort((a,b)=>Number(a.kind==='universal')-Number(b.kind==='universal')||a.end-b.end||a.id-b.id);
 for(const s of shields){const used=Math.min(s.amount,remaining);s.amount-=used;remaining-=used;if(remaining<=0)break}
 const before=target.hp,loss=Math.min(target.hp,remaining+bypass);target.hp=Math.max(0,target.hp-loss);target.lastDamage=m.tick;target.lastHostile=m.tick;if(source){target.lastAttacker=source.id;if(source.owner)target.contributors[source.owner]=m.tick}
 const player=m.players.find(p=>p.entity===target.id);if(player)player.recall=0;if(target.cast?.attack.executor==='channel')target.cast=undefined;
 if(target.kind==='pillar'&&target.hp>0){const old=target.healCeiling;target.healCeiling=Math.min(old,target.hRef*Math.ceil(target.hp/target.hRef));if(old!==target.healCeiling)emit(m,{type:'segment',pos:target.pos,target:target.id,team:target.team??undefined,global:true})}
 if(loss>0){if(!options.periodic)target.effects=target.effects.filter(s=>s.kind!=='sleep');if(source?.owner){const p=m.players.find(p=>p.id===source.owner);if(p)p.damage+=loss}emit(m,{type:'damage',pos:target.pos,source:source?.id,target:target.id,amount:loss,text:category});
 if(source&&!options.environment&&source.alive){const area=kind&&(['cone','line','circle','zone','dash'].includes(kind.executor)||kind.radius>0),efficiency=(area||options.periodic?1/3:1)*(target.kind==='pillar'?.5:1),v=heal(m,source,loss*offense.Vamp*efficiency,source);itemHook(m,source,'vamp',target,kind,-1,v);if(direct&&cast){hitPassive(m,source,target,cast.attack,cast.slot,cast.id,(e,n)=>heal(m,e,n,source));if(cast.attack.drain&&(!cast.drained||false)){heal(m,source,loss*cast.attack.drain,source);cast.drained=true}}}
 defensivePassive(m,target,source,before,direct,category)}
 if(target.hp<=0){target.aimBlocked=target.input.buttons;target.orbit=undefined;target.alive=false;target.deadAt=m.tick;target.cast=undefined;target.effects=[];target.shields=[];target.vel={x:0,y:0};target.dirty=true;emit(m,{type:'death',pos:{...target.pos},source:source?.id,target:target.id,team:target.team??undefined,global:target.kind==='hero'||target.kind==='pillar'})}return loss;
}
const queues=new WeakMap<Match,Impact[]>();
export function impact(m:Match,source:Entity,target:Entity,cast:Cast,scale=1,periodic=false){if(!allowed(m,source,target,cast.origin))return;const queue=queues.get(m)??[];queue.push({source:source.id,target:target.id,cast,scale,periodic});queues.set(m,queue);cast.hit.add(target.id)}
export function resolveImpacts(m:Match){const queue=queues.get(m)??[];queues.delete(m);queue.sort((a,b)=>a.source-b.source||a.cast.id-b.cast.id||a.target-b.target);for(const hit of queue){const source=m.entities.get(hit.source),target=m.entities.get(hit.target),c=hit.cast,a=c.attack;if(!source||!target||!target.alive)continue;const immune=has(target,'invulnerable')||protectedBase(target)||protectedBase(source,c.origin);const amount=(a.base+a.atk*c.offense.Atk+a.spa*c.offense.SpA+a.hp*c.offense.Vida)*a.power*c.boost;const loss=damage(m,source,target,amount,a.category,a.type,c.offense,{cast:c,periodic:hit.periodic,scale:hit.scale});if(loss>0)launchOrb(m,source,target,c);if(immune||!target.alive)continue;for(const spec of a.effects)applyEffect(m,target,source,{...spec,duration:spec.duration*(CC.includes(spec.id)?a.effectPower:1)},a.id,c.offense,c.weather,c.origin,CC.includes(spec.id)?1:a.effectPower);if((a.push||a.pull)&&target.kind!=='wild'&&target.kind!=='pillar'){const dir=normal(a.pull?sub(a.range?c.aim:c.origin,target.pos):sub(target.pos,c.origin));const velocity=mul(dir,(a.push||a.pull)*Math.min(1,Math.sqrt(1/target.mass))/(ticks(.15)/30));target.forced={velocity:target.forced&&target.forced.end>=m.tick?add(target.forced.velocity,velocity):velocity,end:m.tick+ticks(.15)}}}}
