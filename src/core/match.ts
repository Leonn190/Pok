import type {Match,Catalog,Player,Team,GameCommand,Action,Entity,TeamId} from './model.js';
import {generateGrid,base,campPoints} from '../content/map.js';
import {ticks,DT,zeroStats} from '../content/rules.js';
import {shuffle,distance,normal} from './math.js';
import {spawn} from './army/entities.js';
import {spawnPillars,armyAction,waves,pendingSpawns,legendaryEvents} from './army/objectives.js';
import {gain,deaths,respawns} from './economy/progression.js';
import {inventoryAction} from './economy/inventory.js';
import {stats} from './combat/stats.js';
import {expire,has,cleanse,STOP,CC} from './combat/effects.js';
import {damage,heal,protectedBase,resolveImpacts} from './combat/damage.js';
import {casts,weatherAt} from './combat/attacks.js';
import {movement} from './world/movement.js';
import {vision} from './world/vision.js';
import {rebuildSpatial,findSpawn,cell} from './world/grid.js';
import {controllers,controlledByBot} from './ai/controllers.js';
import {emit} from './events.js';
export interface MatchConfig {seed:number;players:Player[];layouts:[string[],string[]]}
export function createMatch(config:MatchConfig,catalog:Catalog):Match {const team=(id:TeamId):Team=>({id,pillars:[...config.layouts[id]],layout:[...config.layouts[id]],fallen:Array(7).fill(false),spawnAt:[0,Infinity,0,Infinity,0,Infinity,Infinity],reserve:[],autoSend:false,visible:new Set(),seen:{},commander:config.players.find(p=>p.team===id&&p.role==='jungle-top')!.id});
 const m:Match={catalog,tick:-ticks(15),phase:'preparation',seed:config.seed||1,rng:{},nextId:1,entities:new Map(),players:config.players,teams:[team(0),team(1)],grid:generateGrid(),projectiles:[],zones:[],climates:[],camps:[],pending:[],events:[],eventId:0,commands:[],results:[],legendDecks:{top:[],mid:[],bot:[]},legendIndex:{top:0,mid:0,bot:0},winner:null,spatial:new Map(),preparationEnd:0,navigationBudget:8,visibilityDirty:false,visibilityCells:[new Uint8Array(18000),new Uint8Array(18000)]};
 for(const lane of ['top','mid','bot']as const)m.legendDecks[lane]=shuffle(Object.values(catalog.pokemon).filter(p=>p.kind==='wild'&&p.region===lane).map(p=>p.id),m,'spawn');
 for(const p of m.players){const initial=base(p.team),pos=findSpawn(m,initial,{P:11,M:16,G:23,XL:32}[catalog.pokemon[p.hero].size],p.team)??initial;const e=spawn(m,p.hero,'hero',p.team,pos,{owner:p.id,lane:p.role==='top'?'top':p.role==='bot'?'bot':'mid'});p.entity=e.id;p.lastSeen=m.tick;rebuildSpatial(m)}
 // Initial pillars and camps exist during preparation, with all combat frozen.
 for(const t of m.teams)for(const slot of [0,2,4])t.spawnAt[slot]=m.tick;spawnPillars(m);
 m.camps=campPoints.map((c,i)=>({def:c.def,pos:c.pos,entity:spawn(m,c.def,'wild',null,c.pos,{camp:i}).id,respawn:0}));rebuildSpatial(m);vision(m);return m;
}
export function enqueueCommand(m:Match,player:string,command:GameCommand){m.commands.push({player,command})}
export function performAction(m:Match,p:Player,a:Action):string|null {const e=m.entities.get(p.entity)!;if(a.kind==='leave'){p.abandoned=true;p.connected=false;return null}if(a.kind==='cancel'){p.recall=0;e.buffer=undefined;e.aimHeld=0;e.input.cancelled=true;e.input.buttons=e.input.pressed=e.input.released=0;if(!e.cast?.committed||e.cast.attack.activation==='hold')e.cast=undefined;return null}if(a.kind==='recall'){if(!e.alive||has(e,...CC)||m.phase!=='playing')return 'Retorno indisponível';p.recall=m.tick+ticks(6);return null}if(a.kind==='ping'){if(m.tick-(p.itemCounters.ping??-Infinity)<ticks(1))return 'Aguarde';p.itemCounters.ping=m.tick;emit(m,{type:'ping',pos:a.pos,team:p.team,text:a.ping});return null}if(['reserveAssign','reserveRelease','autoSend'].includes(a.kind))return armyAction(m,p,a);return inventoryAction(m,p,a)}
function commands(m:Match){const pending=m.commands.splice(0).sort((a,b)=>a.player.localeCompare(b.player)||(a.command.type==='input'?a.command.input.seq:a.command.seq)-(b.command.type==='input'?b.command.input.seq:b.command.seq));for(const{player,command}of pending){const p=m.players.find(p=>p.id===player);if(!p||p.abandoned)continue;const seq=command.type==='input'?command.input.seq:command.seq;if(seq<=p.seq)continue;p.seq=seq;p.lastSeen=m.tick;const e=m.entities.get(p.entity)!;if(command.type==='input'){if(m.phase==='result')continue;const input=command.input;if(input.tick>0&&m.tick>0&&m.tick-input.tick>ticks(.3))continue;const dir=normal({x:input.x,y:input.y});if(has(e,...STOP,'silence','fear','taunt'))e.aimBlocked=(e.aimBlocked??0)|input.buttons|input.pressed;e.input={...input,x:dir.x,y:dir.y,pressed:input.cancelled?0:e.input.pressed|input.pressed,released:input.cancelled?0:(e.input.released|(input.released&((e.aimHeld??0)|input.pressed)))&~(e.aimBlocked??0),cancelled:e.input.cancelled||input.cancelled};e.aimHeld=input.cancelled?0:((e.aimHeld??0)|input.pressed)&input.buttons;e.aimBlocked=(e.aimBlocked??0)&input.buttons;e.inputAt=m.tick;if(input.x||input.y||input.pressed)p.recall=0}else m.results.push({player:p.id,seq,error:m.phase==='result'?'Partida encerrada':performAction(m,p,command.action)})}}
function upkeep(m:Match){for(const e of m.entities.values()){expire(m,e);if(!e.alive)continue;if(m.tick%6===0)e.dirty=true;if(m.tick%30===0){for(const key of Object.keys(e.hits)){e.hits[key]=e.hits[key].filter(hit=>m.tick-hit.tick<=ticks(6));if(!e.hits[key].length)delete e.hits[key]}for(const key of Object.keys(e.passive))if(key.startsWith('pressure:')&&e.passive[key]<m.tick)delete e.passive[key]}const s=stats(m,e);if(e.kind==='hero'&&!controlledByBot(m,e)&&m.tick-e.inputAt>ticks(.25)){e.input.x=e.input.y=0;e.input.buttons=e.input.pressed=e.input.released=0;e.input.cancelled=true}
 if(m.phase!=='playing')continue;let regen=s.Reg;if(e.kind==='pillar'&&m.tick-e.lastDamage<ticks(10))regen=0;const inBase=e.team!==null&&distance(e.pos,base(e.team))<=192;if(inBase){regen+=s.Vida*.12;e.energy=Math.min(s.Ene,e.energy+s.Ene*.2*DT)}
 if(e.kind==='wild'){const aggro=e.legend?235:[130,165,195][m.catalog.pokemon[e.def].difficulty-1];if(m.tick-e.lastDamage>ticks(e.legend?10:8)&&![...m.entities.values()].some(t=>t.alive&&t.team!==null&&distance(t.pos,e.pos)<=aggro))regen+=(e.legend?.015:.04)*s.Vida}
 // Regeneration is continuous and does not create 30 visual events per second.
 const reduction=Math.max(0,...e.effects.filter(s=>s.kind==='wound').map(s=>s.power));e.hp=Math.min(e.kind==='pillar'?e.healCeiling:s.Vida,e.hp+regen*(1-reduction)*DT);e.energy=Math.min(s.Ene,e.energy+s.ERe*DT);
 for(const effect of e.effects)if(['burn','poison','bleed'].includes(effect.kind)&&effect.next<=m.tick&&effect.next<=effect.end){const source=m.entities.get(effect.source),offense=effect.offense??source?.stats??zeroStats(),raw=effect.kind==='burn'?8+.1*offense.SpA:effect.kind==='poison'?6+.08*offense.SpA:8+.12*offense.Atk;damage(m,source?.id===e.id?undefined:source,e,raw*effect.power,effect.kind==='bleed'?'physical':'special',effect.kind==='burn'?'fire':effect.kind==='poison'?'poison':'normal',offense,{periodic:true,environment:source?.id===e.id,weather:effect.weather,origin:effect.origin});effect.next+=ticks(1)}
 if(m.tick%30===0&&!protectedBase(e)){const weather=weatherAt(m,e.pos),types=m.catalog.pokemon[e.def].types;if(weather==='sand'&&!types.some(t=>['ground','rock','steel'].includes(t)))damage(m,undefined,e,2,'true','normal',zeroStats(),{environment:true});if(m.grid.terrain[cell(m.grid,e.pos)]==='lava'&&!types.includes('fire'))damage(m,undefined,e,12,'true','normal',zeroStats(),{environment:true})}}
 if(m.phase==='playing')for(const p of m.players)gain(m,p,.75*DT,2*DT);
}
export function step(m:Match){if(m.phase==='result')return;m.navigationBudget=8;commands(m);if(m.tick===0){m.phase='playing';for(const e of m.entities.values())if(e.kind==='hero'){e.hp=e.stats.Vida;e.energy=e.stats.Ene}}upkeep(m);if(m.phase==='playing')respawns(m);controllers(m);movement(m);if(m.phase==='playing'){casts(m);resolveImpacts(m);deaths(m);if(m.tick>0&&m.tick%ticks(20)===0)waves(m);spawnPillars(m);legendaryEvents(m);pendingSpawns(m);const fallen=m.teams.map(t=>t.fallen[6]);if(fallen[0]||fallen[1]){m.winner=fallen[0]&&fallen[1]?'draw':fallen[0]?1:0;m.phase='result'}}
 rebuildSpatial(m);if(m.tick%3===0||m.visibilityDirty){vision(m);m.visibilityDirty=false}
 // Keep dead sources while projectiles/effects still reference them, then release.
 for(const [id,e]of m.entities)if(!e.alive&&e.kind!=='hero'&&e.kind!=='pillar'&&m.tick-e.deadAt>ticks(15)&&!m.projectiles.some(p=>p.source===id)&&!m.zones.some(z=>z.source===id)&&![...m.entities.values()].some(t=>t.effects.some(s=>s.source===id)))m.entities.delete(id);
 if(m.phase!=='result')m.tick++;
}
