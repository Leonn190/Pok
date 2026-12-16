import type {Match,Entity,StatusSpec,Stats,EffectId,Vec,Weather} from '../model.js';
import {ticks} from '../../content/rules.js';
import {emit} from '../events.js';
import {stats} from './stats.js';
export const CC:EffectId[]=['stun','root','silence','sleep','freeze','fear','taunt'];
export const STOP:EffectId[]=['stun','sleep','freeze'];
export const harmful:EffectId[]=[...CC,'burn','poison','bleed','slow','paralysis','confusion','vulnerability','weakness','wound'];
export const has=(e:Entity,...kinds:EffectId[])=>e.effects.some(s=>kinds.includes(s.kind));
export function applyEffect(m:Match,target:Entity,source:Entity,spec:StatusSpec,attack:string,offense?:Stats,weather?:Weather,origin?:Vec,magnitudeScale=1){if(!target.alive)return;const ten=stats(m,target).Ten;let duration=spec.duration,power=spec.power??({slow:.25,paralysis:.2,confusion:30,vulnerability:.1,weakness:.15,wound:.3,haste:.2,fortify:20} as Partial<Record<EffectId,number>>)[spec.id]??1;
 if(CC.includes(spec.id)){target.cc=target.cc.filter(t=>m.tick-t<=ticks(6));duration*= (1-ten)*[1,.7,.4][Math.min(2,target.cc.length)];target.cc.push(m.tick)}else if(['slow','paralysis','confusion','vulnerability','weakness','wound'].includes(spec.id))power*=1-ten;
 power*=magnitudeScale;if(spec.id==='confusion')power*=target.id%2?1:-1;const end=m.tick+ticks(duration),same=target.effects.filter(e=>e.kind===spec.id),stack=['poison','bleed'].includes(spec.id);
 if(stack&&same.length>=3){const old=same.sort((a,b)=>a.end-b.end)[0];target.effects.splice(target.effects.indexOf(old),1)}
 const old=!stack?same[0]:undefined;if(old){old.end=Math.max(old.end,end);const strongerBurn=spec.id==='burn'&&(offense?.SpA??source.stats.SpA)>(old.offense?.SpA??0);if(Math.abs(power)>Math.abs(old.power)||strongerBurn){old.power=power;old.source=source.id;old.offense=offense;old.weather=weather;old.origin=origin}}else target.effects.push({id:m.nextId++,kind:spec.id,source:source.id,attack,end,next:m.tick+ticks(1),power,offense:offense?{...offense}:undefined,weather,origin:origin?{...origin}:undefined});target.dirty=true;
 if(CC.includes(spec.id)){const p=m.players.find(p=>p.id===target.owner);if(p)p.recall=0;if(has(target,...STOP,'silence','fear','taunt')){target.aimBlocked=(target.aimBlocked??0)|target.input.buttons;target.input.pressed=target.input.released=0;if(!target.cast?.committed||target.cast.attack.executor==='channel'||target.cast.attack.executor==='dash')target.cast=undefined}}
 if(source.owner&&harmful.includes(spec.id))target.contributors[source.owner]=m.tick;
}
export function buff(m:Match,e:Entity,key:string,duration:number,fixed:Partial<Stats>={},relative:Partial<Stats>={}){const old=e.effects.find(s=>s.kind==='buff'&&s.attack===key);if(old){old.stats=fixed;old.relative=relative;old.end=m.tick+ticks(duration)}else e.effects.push({id:m.nextId++,kind:'buff',source:e.id,attack:key,power:1,end:m.tick+ticks(duration),next:Infinity,stats:fixed,relative});e.dirty=true}
export function shield(m:Match,e:Entity,source:string,amount:number,duration:number,kind:'physical'|'special'|'universal'='universal'){if(!e.alive)return;const cap=e.kind==='pillar'?.2*e.hRef:.5*stats(m,e).Vida,existing=e.shields.find(s=>s.source===source),used=e.shields.filter(s=>s!==existing).reduce((n,s)=>n+s.amount,0);amount=Math.min(Math.max(0,cap-used),Math.max(amount,existing?.amount??0));if(existing){existing.amount=amount;existing.end=m.tick+ticks(duration)}else e.shields.push({id:m.nextId++,source,kind,amount,end:m.tick+ticks(duration)});emit(m,{type:'shield',pos:e.pos,target:e.id,amount})}
export function cleanse(e:Entity){e.effects=e.effects.filter(s=>!harmful.includes(s.kind));e.dirty=true}
export function expire(m:Match,e:Entity){const before=e.effects.length;e.effects=e.effects.filter(s=>s.end>=m.tick);e.shields=e.shields.filter(s=>s.end>=m.tick&&s.amount>0);if(before!==e.effects.length)e.dirty=true}
