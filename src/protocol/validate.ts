import type {ClientMessage} from './messages.js';
import {ROLES} from '../content/rules.js';
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v);
const integer=(v:unknown,a=0,b=2147483647)=>finite(v)&&Number.isInteger(v)&&v>=a&&v<=b;
const string=(v:unknown,n=64)=>typeof v==='string'&&v.length>0&&v.length<=n;
const position=(v:unknown)=>object(v)&&finite(v.x)&&finite(v.y)&&v.x>=0&&v.x<=5760&&v.y>=0&&v.y<=3200;
export function decode(value:unknown):ClientMessage|null {let v:unknown=value;if(typeof v==='string'){if(v.length>8192)return null;try{v=JSON.parse(v)}catch{return null}}if(!object(v)||!string(v.type,24))return null;let valid=false;
 switch(v.type){case'hello':valid=integer(v.protocolVersion,1,1000)&&string(v.contentVersion)&&string(v.requestId);break;case'joinQueue':case'cancelQueue':valid=string(v.requestId);break;case'resume':valid=string(v.token,128)&&string(v.requestId);break;case'ping':case'pong':valid=integer(v.nonce);break;
 case'input':{const i=v.input;valid=object(i)&&finite(i.x)&&finite(i.y)&&Math.abs(i.x)<=1&&Math.abs(i.y)<=1&&position(i.aim)&&integer(i.buttons,0,15)&&integer(i.pressed,0,15)&&integer(i.seq)&&integer(i.tick,-10000);break}
 case'chooseRole':valid=integer(v.seq)&&ROLES.includes(v.role as never);break;case'pickHero':case'pickPillar':valid=integer(v.seq)&&string(v.id);break;case'arrangePillar':valid=integer(v.seq)&&string(v.id)&&integer(v.slot,0,6);break;case'ready':valid=integer(v.seq);break;
 case'action':{if(!integer(v.seq)||!object(v.action)||!string(v.action.kind,24))break;const a=v.action;switch(a.kind){case'upgrade':valid=integer(a.slot,0,3)&&typeof a.choice==='string'&&['A','B','1','2','a','b','+'].includes(a.choice);break;case'buy':valid=string(a.item,3);break;case'sell':valid=integer(a.slot,0,5);break;case'fuse':case'swap':valid=integer(a.from,0,5)&&integer(a.to,0,5);break;case'reserveAssign':valid=Array.isArray(a.ids)&&a.ids.length<=20&&a.ids.every(id=>integer(id,1))&&(a.lane===null||['top','mid','bot'].includes(a.lane as string));break;case'reserveRelease':valid=integer(a.id,1)&&typeof a.confirm==='boolean';break;case'autoSend':valid=typeof a.enabled==='boolean';break;case'recall':case'cancel':case'leave':valid=true;break;case'ping':valid=position(a.pos)&&['attack','retreat','help','defend','wild'].includes(a.ping as string);break}break}}
 return valid?v as unknown as ClientMessage:null;
}
