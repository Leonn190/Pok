import type {Match,GameEvent} from './model.js';
export function emit(m:Match,event:Omit<GameEvent,'id'|'tick'>){m.events.push({...event,id:++m.eventId,tick:m.tick});if(m.events.length>256)m.events.splice(0,m.events.length-256)}
