import type {Grid,Vec,InputIntent} from '../../core/model.js';
import type {MatchView} from '../../core/view.js';
import {catalog} from '../../content/catalog.js';
import {normal,mul,add,sub,distance} from '../../core/math.js';
import {cell,sweep} from '../../core/world/grid.js';
export class MovementPrediction {
 pending:InputIntent[]=[];position?:Vec;velocity:Vec={x:0,y:0};correction:Vec={x:0,y:0};correctedAt=0;
 constructor(private grid:Grid){}
 private apply(view:MatchView,input:InputIntent,pos:Vec){const entity=view.entities.find(e=>e.id===view.self.entity);if(!entity?.alive)return pos;const locked=entity.effects.some(e=>['stun','root','sleep','freeze','fear','taunt'].includes(e.kind));let speed=view.self.stats.Vel;const types=catalog.pokemon[entity.def].types,terrain=this.grid.terrain[cell(this.grid,pos)];if(terrain==='water'&&!types.includes('water')&&!types.includes('flying'))speed*=.9;if(terrain==='mud'&&!types.includes('flying'))speed*=.8;if(entity.cast){const a=catalog.attacks[entity.cast.attack];if(a.executor==='dash'||a.executor==='teleport'||a.executor==='channel')return pos;if(view.tick<entity.cast.commit)speed*=.7}let v=mul(normal({x:locked?0:input.x,y:locked?0:input.y}),speed);if(terrain==='ice'&&!types.includes('ice')&&!locked)v=add(this.velocity,mul(sub(v,this.velocity),1-Math.exp(-1/30/.35)));this.velocity=v;let next=sweep(this.grid,pos,add(pos,mul(v,1/30)),entity.radius,view.team);for(const body of view.entities)if(body.id!==entity.id&&body.alive){const d=distance(body.pos,next),overlap=body.radius+entity.radius-d;if(overlap>0&&d>0)next=sweep(this.grid,next,add(next,mul(normal(sub(next,body.pos)),Math.min(6,overlap*.5))),entity.radius,view.team)}return next;}
 input(view:MatchView,input:InputIntent){this.pending.push(input);if(this.pending.length>30)this.pending.shift();const current=view.entities.find(e=>e.id===view.self.entity);if(current)this.position=this.apply(view,input,this.position??current.pos)}
 reconcile(view:MatchView){const entity=view.entities.find(e=>e.id===view.self.entity);if(!entity)return;const old=this.position;this.pending=this.pending.filter(i=>i.seq>view.ackSeq);this.velocity={...entity.vel};let pos={...entity.pos};for(const input of this.pending)pos=this.apply(view,input,pos);this.position=pos;if(old&&distance(old,pos)<32){this.correction=sub(old,pos);this.correctedAt=performance.now()}else this.correction={x:0,y:0}}
 display(){return this.position?add(this.position,mul(this.correction,Math.max(0,1-(performance.now()-this.correctedAt)/100))):undefined}
 reset(){this.pending=[];this.position=undefined;this.velocity={x:0,y:0};this.correction={x:0,y:0}}
}
