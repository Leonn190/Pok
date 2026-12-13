import type {Match,Entity,TeamId} from '../model.js';
import {cell,lineOfSight,nearby} from './grid.js';
import {distance} from '../math.js';
import {weatherAt} from '../combat/attacks.js';
import {has} from '../combat/effects.js';
import {base} from '../../content/map.js';
import {ticks} from '../../content/rules.js';
export function detects(m:Match,observer:Entity,target:Entity,radius:number){const d=distance(observer.pos,target.pos);if(d>radius||!lineOfSight(m.grid,observer.pos,target.pos))return false;const bush=m.grid.bush[cell(m.grid,target.pos)],ownBush=m.grid.bush[cell(m.grid,observer.pos)];if(bush&&bush!==ownBush&&d>24&&m.tick-target.lastReveal>ticks(2))return false;if(has(target,'invisible')&&d>40)return false;return true}
export function vision(m:Match){for(const team of m.teams){team.visible.clear();const mask=m.visibilityCells[team.id];mask.fill(0);const sources=[...m.entities.values()].filter(e=>e.alive&&e.team===team.id);for(const o of sources){team.visible.add(o.id);const weather=weatherAt(m,o.pos),radius=({hero:360,pillar:340,troop:220,summon:160,wild:0})[o.kind]*(weather==='sand'?.8:weather==='fog'?.7:1);for(const t of nearby(m,o.pos,radius))if(detects(m,o,t,radius))team.visible.add(t.id);const tx=Math.floor(o.pos.x/32),ty=Math.floor(o.pos.y/32),range=Math.ceil(radius/32);for(let y=Math.max(0,ty-range);y<=Math.min(99,ty+range);y++)for(let x=Math.max(0,tx-range);x<=Math.min(179,tx+range);x++){const i=y*180+x,p={x:(x+.5)*32,y:(y+.5)*32};if(!mask[i]&&distance(o.pos,p)<=radius&&lineOfSight(m.grid,o.pos,p))mask[i]=1}}
 const b=base(team.id);for(let y=0;y<100;y++)for(let x=0;x<180;x++)if(distance(b,{x:(x+.5)*32,y:(y+.5)*32})<=250)mask[y*180+x]=1;
 for(const id of team.visible){const e=m.entities.get(id)!;if(e.kind==='pillar'&&e.team!==team.id)team.seen[id]={def:e.def,pos:{...e.pos},tick:m.tick,slot:e.pillarSlot}}
 }}
