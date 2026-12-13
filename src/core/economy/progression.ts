import type {Match,Player,Entity,TeamId} from '../model.js';
import {xpForLevel,ticks} from '../../content/rules.js';
import {distance,integer} from '../math.js';
import {emit} from '../events.js';
import {stats} from '../combat/stats.js';
import {spawn} from '../army/entities.js';
import {base} from '../../content/map.js';
import {findSpawn} from '../world/grid.js';
import {cleanse} from '../combat/effects.js';
export function gain(m:Match,p:Player,xp:number,gold:number){p.xp=Math.min(5320,p.xp+xp);p.gold+=gold;p.earned+=gold;while(p.level<20&&p.xp>=xpForLevel(p.level+1)){p.level++;if(p.level<18)p.points++;else p.masteryPoints++;const e=m.entities.get(p.entity)!;e.level=p.level;e.dirty=true;stats(m,e);const forms=m.catalog.pokemon[e.def].forms,index=forms.length===3?(p.level>=12?2:p.level>=6?1:0):forms.length===2&&p.level>=9?1:0;if(forms[index]!==e.form){e.form=forms[index];emit(m,{type:'evolve',pos:e.pos,target:e.id})}}}
export function deaths(m:Match){for(const e of m.entities.values()){if(e.alive||e.passive.rewarded)continue;e.passive.rewarded=1;const killer=e.lastAttacker?m.entities.get(e.lastAttacker):undefined,team=killer?.team,owner=killer?.owner?pById(m,killer.owner):undefined;
 if(e.kind==='pillar'&&e.team!==null){const t=m.teams[e.team],slot=e.pillarSlot!;if(t.fallen[slot])continue;t.fallen[slot]=true;if(slot!==6&&slot%2===0)t.spawnAt[slot+1]=m.tick+ticks(5);if(t.fallen.slice(0,6).every(Boolean))t.spawnAt[6]=m.tick+ticks(5);const enemy=(1-e.team)as TeamId;for(const p of m.players.filter(p=>p.team===enemy))gain(m,p,slot===6?0:slot%2?150:100,slot===6?0:slot%2?150:100);continue}
 if(e.kind==='hero'){const p=pById(m,e.owner!)!;e.passive.deathStreak=p.streak;p.deaths++;p.streak=0;p.recall=0;e.respawnAt=m.tick+ticks(5+1.5*p.level);if(owner&&owner.team!==p.team){owner.kills++;owner.streak++}for(const id of Object.keys(e.contributors))if(id!==owner?.id&&m.tick-e.contributors[id]<=ticks(8)){const a=pById(m,id);if(a&&a.team!==p.team)a.assists++}}
 if(e.kind==='wild'&&e.camp!==undefined)m.camps[e.camp].respawn=m.tick+ticks([45,75,120][m.catalog.pokemon[e.def].difficulty-1]);
 if(team===null||team===undefined||e.kind==='summon')continue;
 const difficulty=m.catalog.pokemon[e.def].difficulty,mult=1+.025*(e.level-1);let xp=0,gold=0;
 if(e.kind==='wild'){[gold,xp]=e.legend?(m.catalog.pokemon[e.def].region==='mid'?[400,420]:[240,260]):([[40,60],[70,90],[120,150]][difficulty-1]);gold*=mult;xp*=mult;const t=m.teams[team];if(t.reserve.length<20){const iv=integer(m,owner?.role==='jungle-top'?60:30,owner?.role==='jungle-top'?100:75);t.reserve.push({id:m.nextId++,def:e.def,level:e.level,iv,legend:e.legend,pending:false});if(owner)owner.captures++;emit(m,{type:'capture',pos:e.pos,team,text:e.def,amount:iv,global:e.legend})}else emit(m,{type:'lost-capture',pos:e.pos,team,text:e.def})}
 else if(e.kind==='troop'){if(e.free){gold=20;xp=25}else{gold=xp=(e.legend?(m.catalog.pokemon[e.def].region==='mid'?150:90):[30,45,60][difficulty-1])*mult}}
 else if(e.kind==='hero'){const victim=pById(m,e.owner!)!,enemyGold=m.players.filter(p=>p.team!==victim.team).map(p=>p.earned).sort((a,b)=>a-b),median=(enemyGold[2]+enemyGold[3])/2;gold=200+Math.min(250,35*Math.max(0,(e.passive.deathStreak??0)-2)+.08*Math.max(0,victim.earned-median));xp=150}
 const eligible=m.players.filter(p=>p.team===team&&(p.id===owner?.id||(m.entities.get(p.entity)!.alive&&distance(m.entities.get(p.entity)!.pos,e.pos)<=360)));for(const p of eligible){const shareGold=owner&&eligible.length>1?(p.id===owner.id?.7:.3/(eligible.length-1)):1/eligible.length;gain(m,p,xp/Math.sqrt(eligible.length)*(e.kind==='wild'&&m.teams[team].commander===p.id?.7:1),gold*shareGold)}
 }}
const pById=(m:Match,id:string)=>m.players.find(p=>p.id===id);
export function respawns(m:Match){for(const p of m.players){const e=m.entities.get(p.entity)!;if(!e.alive&&e.respawnAt<=m.tick){e.alive=true;e.hp=e.stats.Vida;e.energy=e.stats.Ene;e.pos=findSpawn(m,base(p.team),e.radius,p.team)??base(p.team);e.vel={x:0,y:0};e.passive.rewarded=0;e.contributors={};cleanse(e)}if(p.recall&&p.recall<=m.tick&&e.alive){e.pos=findSpawn(m,base(p.team),e.radius,p.team)??base(p.team);e.vel={x:0,y:0};cleanse(e);m.visibilityDirty=true;p.recall=0}}for(let i=0;i<m.camps.length;i++){const c=m.camps[i];if(c.respawn&&c.respawn<=m.tick){const e=spawn(m,c.def,'wild',null,c.pos,{camp:i,level:Math.min(20,1+Math.floor(m.tick/ticks(120)))});c.entity=e.id;c.respawn=0}}}
