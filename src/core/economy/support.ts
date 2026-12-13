import type {Match,Entity} from '../model.js';
import {ticks} from '../../content/rules.js';
export function supportContribution(m:Match,source:Entity,target:Entity){if(!source.owner||!target.owner||source.id===target.id)return;for(const enemy of m.entities.values())if(enemy.team!==target.team&&m.tick-(enemy.contributors[target.owner]??-Infinity)<=ticks(8))enemy.contributors[source.owner]=m.tick}
