import type {Catalog} from '../core/model.js';
import {POKEMON} from './pokemon/data.js';
import {generateAttacks} from './attacks.js';
import {generateItems} from './items.js';
import {CONTENT_VERSION} from './rules.js';
export const catalog:Catalog={version:CONTENT_VERSION,pokemon:Object.fromEntries(POKEMON.map(p=>[p.id,p])),attacks:generateAttacks(POKEMON),items:generateItems()};
export const HEROES=POKEMON.filter(p=>p.kind==='hero');
export const PILLARS=POKEMON.filter(p=>p.kind==='pillar');
// Falha de conteúdo na inicialização é parte do contrato da autoridade.
export function assertCatalog(c:Catalog){if(Object.keys(c.items).length!==285)throw Error('Catálogo de itens incompleto');for(const p of Object.values(c.pokemon)){if(p.attacks.length!==4||p.types.some(t=>!t)||!p.passive||!p.stats.Vida)throw Error(`Ficha inválida: ${p.id}`);for(const a of p.attacks)if(!c.attacks[a])throw Error(`Ataque ausente: ${a}`)}}
