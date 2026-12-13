/// <reference lib="webworker" />
import {catalog} from '../content/catalog.js';
import {PROTOCOL_VERSION,CONTENT_VERSION} from '../content/rules.js';
import {decode} from '../protocol/validate.js';
import type {ServerMessage} from '../protocol/messages.js';
import {createSession,type Session} from '../session/authority.js';
import {createScheduler} from '../session/scheduler.js';
const context=self as unknown as DedicatedWorkerGlobalScope;let session:Session|undefined,queuedAt=0,queue=false,lastQueue=0,initialElapsed=0;const id='local-human';const emit=(_id:string,message:ServerMessage)=>context.postMessage(message);
const stop=createScheduler(()=>{const now=performance.now();if(queue){if(now-queuedAt>=7000){queue=false;const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;session=createSession({id:'local',guests:[{id,name:'Você'}],seed,catalog},emit)}else if(now-lastQueue>=100){lastQueue=now;emit(id,{type:'queueState',humans:1,remaining:Math.max(0,7-(now-queuedAt)/1000),local:true})}}session?.advance()},()=>performance.now(),(callback,ms)=>setTimeout(callback,ms),handle=>clearTimeout(handle as ReturnType<typeof setTimeout>));
context.onmessage=event=>{if(event.data?.type==='dispose'){stop();session?.dispose();context.close();return}if(event.data?.type==='initialize'&&Number.isFinite(event.data.elapsedMs)){initialElapsed=Math.max(0,Math.min(7000,event.data.elapsedMs));return}const message=decode(event.data);if(!message)return;if(message.type==='hello')emit(id,{type:'helloAck',protocolVersion:PROTOCOL_VERSION,contentVersion:CONTENT_VERSION,token:''});else if(message.type==='joinQueue'){if(!queue&&!session){queue=true;queuedAt=performance.now()-initialElapsed;emit(id,{type:'queueState',humans:1,remaining:Math.max(0,7-initialElapsed/1000),local:true})}}else if(message.type==='cancelQueue')queue=false;else if(message.type==='ping'){emit(id,{type:'pong',nonce:message.nonce});session?.dispatch(id,message)}else session?.dispatch(id,message)};
