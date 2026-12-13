import type {Match,Player,Action} from '../model.js';
import {canon} from '../../content/items.js';
import {base} from '../../content/map.js';
import {distance,clamp} from '../math.js';
import {stats} from '../combat/stats.js';
import {resolveAttack} from '../../content/attacks.js';
import {STAGE_LEVEL,ticks} from '../../content/rules.js';
export function inventoryAction(m:Match,p:Player,a:Action):string|null {const e=m.entities.get(p.entity)!;
 if(a.kind==='upgrade'){const s=e.attacks[a.slot];if(!s||e.cast?.slot===a.slot)return 'Ataque em execução';const next=s.mastery?7:s.stage+1;if(next>6||p.level<STAGE_LEVEL[next]||(next===6?p.masteryPoints:p.points)<1)return 'Aprimoramento indisponível';const options=next===2?['A','B']:next===3?['1','2']:next===4?['a','b']:['+'];if(!options.includes(a.choice))return 'Escolha inválida';const before=resolveAttack(m.catalog.attacks[s.id],s.path,s.stage,s.mastery);if(next===6){p.masteryPoints--;s.mastery=true}else{p.points--;s.stage++;if(next<5)s.path+=a.choice}const after=resolveAttack(m.catalog.attacks[s.id],s.path,s.stage,s.mastery),k=[1,.5,.35,.35][a.slot],newCd=Math.max(.15,after.cd/(1+k*stats(m,e).HVl/100));const ratio=before.cd?clamp((s.ready-m.tick)/ticks(s.lastCd||before.cd),0,1):0;s.ready=m.tick+ticks(newCd)*ratio;s.lastCd=newCd;return null}
 if(!['buy','sell','fuse','swap'].includes(a.kind))return 'Ação inválida';if(!e.alive)return 'Você está renascendo';if(distance(e.pos,base(p.team))>192)return 'Disponível na base';
 const inv=[...p.inventory];let gold=p.gold;
 if(a.kind==='buy'){if(!m.catalog.items[a.item]||a.item.length!==1)return 'Básico inválido';const slot=inv.indexOf(null);if(slot<0)return 'Inventário cheio';if(gold<300)return 'Ouro insuficiente';gold-=300;inv[slot]=a.item}
 if(a.kind==='sell'){const id=inv[a.slot];if(!id)return 'Slot vazio';gold+=Math.floor(m.catalog.items[id].cost*.7);inv[a.slot]=null}
 if(a.kind==='swap'||a.kind==='fuse'){const{from,to}=a;if(from<0||from>5||to<0||to>5||from===to)return 'Slots inválidos';if(a.kind==='swap')[inv[from],inv[to]]=[inv[to],inv[from]];else{const one=inv[from],two=inv[to];if(!one||!two||one.length+two.length>3)return 'Fusão impossível';const id=canon(one+two),fee=id.length===2?50:100;if(gold<fee)return 'Ouro insuficiente';gold-=fee;inv[from]=null;inv[to]=null;const target=Math.min(from,to);inv[target]=id}}
 p.inventory=inv;p.gold=gold;for(const key of Object.keys(p.itemCounters))if(key.includes(':')&&!inv.slice(0,4).includes(key.split(':')[0]))delete p.itemCounters[key];for(const effect of e.effects)if(effect.attack.startsWith('item:')&&!inv.slice(0,4).includes(effect.attack.slice(5)))effect.end=m.tick-1;e.dirty=true;stats(m,e);return null;
}
