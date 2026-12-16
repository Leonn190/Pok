import type {Match,Entity,Stats,Stat} from '../model.js';
import {zeroStats,STAT_KEYS} from '../../content/rules.js';
import {clamp,distance} from '../math.js';
export function stats(m:Match,e:Entity):Stats {
 if(!e.dirty)return e.stats;const p=m.catalog.pokemon[e.def],a=zeroStats(),relative=zeroStats();
 for(const k of STAT_KEYS)a[k]=p.stats[k]+p.growth[k]*(e.level-1);
 if(p.kind!=='hero'&&p.kind!=='pillar'){for(const k of ['Vida','Atk','SpA','Def','SpD'] as Stat[])a[k]*=1+({Vida:.05,Atk:.04,SpA:.04,Def:.03,SpD:.03} as Partial<Stats>)[k]!*(e.level-1);a.Ene+=(p.kind==='free'?2:3)*(e.level-1);if(e.kind==='troop'&&e.legend){a.Vida*=.7;a.Atk*=.85;a.SpA*=.85}if(e.iv!==undefined)for(const k of ['Vida','Atk','SpA','Def','SpD'] as Stat[])a[k]*=.85+.003*e.iv}
 if(e.kind==='pillar'){const pos=e.pillarSlot===6?2:(e.pillarSlot??0)%2===1?1:0;a.Vida*= [1,1.35,1.75][pos];a.Atk*=[1,1.25,1.45][pos];a.SpA*=[1,1.25,1.45][pos];a.Def*=[1,1.15,1.25][pos];a.SpD*=[1,1.15,1.25][pos];e.hRef=a.Vida;a.Vida*=3;a.Reg=.006*e.hRef}
 const fixed:Record<string,Partial<Stats>>={armadura:{Def:10},mente:{SpD:10},colosso:{Dur:.05},dreno:{Vamp:.08},vigor:{Reg:2},reserva:{ERe:3},predador:{AS:.1},foco:{Amp:.05},ritmo:{HVl:10},agil:{Vel:8},tenaz:{Ten:.15}};
 for(const[k,v]of Object.entries(fixed[p.passive]??{}))a[k as Stat]+=v;
 if(p.passive==='frenesi'&&e.hp>0&&e.hp<e.stats.Vida*.5)a.HVl+=15;
 const player=m.players.find(p=>p.id===e.owner);if(player)for(const id of player.inventory.slice(0,4))if(id)for(const[k,v]of Object.entries(m.catalog.items[id].stats))a[k as Stat]+=v;
 for(const effect of e.effects){if(effect.end<m.tick)continue;for(const[k,v]of Object.entries(effect.stats??{}))a[k as Stat]+=v;for(const[k,v]of Object.entries(effect.relative??{}))relative[k as Stat]+=v;switch(effect.kind){case'slow':relative.Vel-=effect.power;break;case'paralysis':relative.Vel-=effect.power;a.HVl-=20*(1-a.Ten);break;case'weakness':a.Amp-=effect.power;break;case'vulnerability':a.Dur-=effect.power;break;case'haste':relative.Vel+=effect.power;break;case'fortify':a.Def+=effect.power;a.SpD+=effect.power;break}}
 if(e.team!==null&&m.tick%6===0){const aura=[...m.entities.values()].some(o=>o.alive&&o.team===e.team&&o.id!==e.id&&m.catalog.pokemon[o.def].passive==='aura'&&distance(o.pos,e.pos)<=95);if(aura){a.Def+=8;a.SpD+=8}}
 for(const k of STAT_KEYS)a[k]=Math.max(0,(a[k])*(1+relative[k]));a.Vida=Math.max(1,a.Vida);a.Amp=Math.max(-.9,(p.stats.Amp+p.growth.Amp*(e.level-1)+e.effects.reduce((v,s)=>v+(s.stats?.Amp??0)-(s.kind==='weakness'?s.power:0),0))*(1+relative.Amp));
 a.Dur=clamp(p.stats.Dur+p.growth.Dur*(e.level-1)+(fixed[p.passive]?.Dur??0)+e.effects.reduce((v,s)=>v+(s.stats?.Dur??0)-(s.kind==='vulnerability'?s.power:0),0),-.5,.9);a.Vel=clamp(a.Vel,0,300);a.HVl=clamp(a.HVl,0,200);a.Ten=clamp(a.Ten,0,.8);
 if(e.orbit&&e.orbit.end>m.tick&&e.alive)a.Vel*=1+e.orbit.orbs.length*e.orbit.cast.attack.orbHaste;const previous=e.stats;if(previous.Vida>0&&a.Vida!==previous.Vida&&e.kind!=='pillar')e.hp=e.hp/previous.Vida*a.Vida;if(previous.Ene>0&&a.Ene!==previous.Ene)e.energy=e.energy/previous.Ene*a.Ene;e.stats=a;e.dirty=false;return a;
}
