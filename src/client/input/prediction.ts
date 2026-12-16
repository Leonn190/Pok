import {base} from '../../content/map.js';
import type {Grid,Vec,InputIntent} from '../../core/model.js';
import type {MatchView} from '../../core/view.js';
import {catalog} from '../../content/catalog.js';
import {normal,mul,add,sub,distance} from '../../core/math.js';
import {cell,sweep} from '../../core/world/grid.js';
import {movementVelocity} from '../../core/world/kinematics.js';
export class MovementPrediction {
 pending:InputIntent[]=[];position?:Vec;velocity:Vec={x:0,y:0};correction:Vec={x:0,y:0};correctedAt=0;inputAt=0;lastView?:MatchView;identity='';
 constructor(private grid:Grid){}
 private apply(view:MatchView,input:InputIntent,pos:Vec){const entity=view.entities.find(e=>e.id===view.self.entity);if(!entity?.alive)return pos;
 const locked=entity.effects.some(e=>['stun','root','sleep','freeze'].includes(e.kind));
 if(entity.forced||entity.effects.some(e=>['fear','taunt'].includes(e.kind))||entity.cast&&(entity.cast.geometry.executor==='teleport'||entity.cast.geometry.executor==='dash'&&view.tick>=entity.cast.commit)){this.velocity={x:0,y:0};return pos;}
 const types=catalog.pokemon[entity.def].types,terrain=this.grid.terrain[cell(this.grid,pos)],channel=entity.cast?.geometry.executor==='channel'&&view.tick>=entity.cast.commit;
 this.velocity=movementVelocity(types,terrain,view.self.stats.Vel,locked||channel?{x:0,y:0}:{x:input.x,y:input.y},this.velocity,locked,!!entity.cast&&view.tick<entity.cast.commit,entity.cast?.geometry.activation==='hold'?entity.cast.geometry.moveFactor:1);
 let next=sweep(this.grid,pos,add(pos,mul(this.velocity,1/30)),entity.radius,view.team);
 for(const body of view.entities)if(body.id!==entity.id&&body.alive){const d=distance(body.pos,next),overlap=body.radius+entity.radius-d,invOther=body.kind==='wild'||body.kind==='pillar'?0:1/body.mass,share=(1/entity.mass)/(1/entity.mass+invOther);if(overlap>0&&d>0)next=sweep(this.grid,next,add(next,mul(normal(sub(next,body.pos)),Math.min(12,overlap*share))),entity.radius,view.team);}
 if(view.phase==='preparation'&&distance(next,base(view.team))>150)next=add(base(view.team),mul(normal(sub(next,base(view.team))),150));return next;
 }
 input(view:MatchView,input:InputIntent){this.lastView=view;this.inputAt=performance.now();const own=view.entities.find(e=>e.id===view.self.entity);if(!own?.alive||own.effects.some(e=>['stun','root','sleep','freeze','fear','taunt'].includes(e.kind))){this.pending=[];this.position=own?.pos;this.velocity={x:0,y:0};return;}this.pending.push(input);if(this.pending.length>30)this.pending.shift();const current=view.entities.find(e=>e.id===view.self.entity);if(current)this.position=this.apply(view,input,this.position??current.pos)}
 reconcile(view:MatchView){const entity=view.entities.find(e=>e.id===view.self.entity);if(!entity)return;this.lastView=view;const identity=`${view.viewer}:${entity.id}:${entity.deadAt}:${entity.respawnAt}`;if(this.identity!==identity||this.position&&distance(this.position,entity.pos)>180){this.reset();this.lastView=view;this.identity=identity;}const old=this.display();this.pending=this.pending.filter(i=>i.seq>view.ackSeq);this.velocity={...entity.vel};let pos={...entity.pos};for(const input of this.pending)pos=this.apply(view,input,pos);this.position=pos;if(old&&distance(old,pos)<32){this.correction=sub(old,pos);this.correctedAt=performance.now()}else this.correction={x:0,y:0}}
 display(){if(!this.position)return;const now=performance.now(),entity=this.lastView?.entities.find(e=>e.id===this.lastView?.self.entity),corrected=add(this.position,mul(this.correction,Math.max(0,1-(now-this.correctedAt)/100))),display=entity?sweep(this.grid,this.position,corrected,entity.radius,this.lastView!.team):corrected;return entity?.alive?sweep(this.grid,display,add(display,mul(this.velocity,Math.min(1/30,Math.max(0,(now-this.inputAt)/1000)))),entity.radius,this.lastView!.team):display}
 reset(){this.inputAt=0;this.identity='';this.pending=[];this.position=undefined;this.velocity={x:0,y:0};this.correction={x:0,y:0}}
}
