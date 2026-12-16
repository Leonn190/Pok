import Phaser from 'phaser';
import type {MatchView} from '../../core/view.js';
import type {AttackDef,Vec} from '../../core/model.js';
export const FIRE={edge:0x9f291c,body:0xff6e1f,hot:0xffbd48,core:0xfff2bc};
function flame(g:Phaser.GameObjects.Graphics,p:Vec,r:number,angle:number,time:number,alpha=1){
 const d={x:Math.cos(angle),y:Math.sin(angle)},side={x:-d.y,y:d.x};
 for(let k=0;k<3;k++){const scale=1-k*.28;g.fillStyle([FIRE.edge,FIRE.body,FIRE.core][k],alpha*(k===0?.55:.85));g.beginPath().moveTo(p.x+d.x*r,p.y+d.y*r);for(let i=0;i<=8;i++){const theta=i/8*Math.PI*2,wave=1+.15*Math.sin(time*19+i*3);g.lineTo(p.x+Math.cos(theta)*r*scale*wave-d.x*r*.3,p.y+Math.sin(theta)*r*scale*wave-d.y*r*.3)}g.closePath().fillPath();}
 for(let i=0;i<3;i++){const f=(time*2+i/3)%1;g.lineStyle(1,FIRE.hot,(1-f)*alpha).lineBetween(p.x-d.x*r*f*4+side.x*Math.sin(i*4)*r,p.y-d.y*r*f*4+side.y*Math.sin(i*4)*r,p.x-d.x*r*(f*4+.4),p.y-d.y*r*(f*4+.4))}
}
export function aimVisual(g:Phaser.GameObjects.Graphics,a:AttackDef,p:Vec,aim:Vec){const angle=Math.atan2(aim.y-p.y,aim.x-p.x),range=a.distance||a.range,d={x:Math.cos(angle),y:Math.sin(angle)};g.lineStyle(1,0xffcf75,.7);if(a.executor==='dash'||a.executor==='projectile'){const w=(a.width||32)/2,x=p.x+d.x*range,y=p.y+d.y*range;g.lineBetween(p.x-d.y*w,p.y+d.x*w,x-d.y*w,y+d.x*w).lineBetween(p.x+d.y*w,p.y-d.x*w,x+d.y*w,y-d.x*w).strokeCircle(x,y,a.radius||w)}else if(a.executor==='cone'){const half=a.angle*Math.PI/360;g.beginPath().moveTo(p.x,p.y).arc(p.x,p.y,range,angle-half,angle+half).closePath().strokePath()}else if(a.executor==='line')g.lineStyle(a.width,0xffa332,.22).lineBetween(p.x,p.y,p.x+d.x*range,p.y+d.y*range)}
export function castVisuals(g:Phaser.GameObjects.Graphics,view:MatchView,particles:number,projectilePosition=(id:number,pos:Vec)=>pos){const now=performance.now()/1000,bounds=g.scene.cameras.main.worldView,detail=Math.max(0,Math.min(1,particles));let budget=160;
 for(const e of view.entities){if(!e.alive||!bounds.contains(e.pos.x,e.pos.y)||budget--<=0)continue;
 for(const orb of e.orbs)flame(g,orb.pos,orb.radius,now*2,now+orb.id,.85);
 if(e.effects.some(s=>s.kind==='burn')){g.lineStyle(2,FIRE.body,.55).lineBetween(e.pos.x-7,e.pos.y-4,e.pos.x-5,e.pos.y-12-Math.sin(now*9)*3);g.lineBetween(e.pos.x+5,e.pos.y-2,e.pos.x+8,e.pos.y-10)}
 const c=e.cast;if(!c)continue;const a=c.geometry,preparing=view.tick<c.commit,p=e.pos,d=c.direction,angle=Math.atan2(d.y,d.x);
 if(preparing){flame(g,{x:p.x+d.x*(e.radius+6),y:p.y+d.y*(e.radius+6)},4+(view.tick-c.start)*.5,angle,now,.5);continue}
 if(a.activation==='hold'){
 if(a.executor==='line'){for(let layer=0;layer<3;layer++)g.lineStyle(a.width*(1-layer*.33),[FIRE.edge,FIRE.body,FIRE.core][layer],[.25,.65,Math.min(1,.65+c.heat*.2)][layer]).lineBetween(p.x,p.y,p.x+d.x*a.range,p.y+d.y*a.range);
 for(let i=0;i<6*detail;i++){const f=(now*1.7+i/6)%1;g.lineStyle(1,FIRE.hot,.7).lineBetween(p.x+d.x*f*a.range-d.y*a.width*.3,p.y+d.y*f*a.range+d.x*a.width*.3,p.x+d.x*Math.min(1,f+.05)*a.range,p.y+d.y*Math.min(1,f+.05)*a.range)}
 }else{const half=a.angle*Math.PI/360;for(let i=0;i<9;i++){const theta=angle-half+half*2*i/8,len=a.range*(.88+.1*Math.sin(now*12+i*5));g.lineStyle(Math.max(3,a.range*Math.sin(half)/7),i%2?FIRE.body:FIRE.hot,.25+.15*detail).lineBetween(p.x+d.x*e.radius,p.y+d.y*e.radius,p.x+Math.cos(theta)*len,p.y+Math.sin(theta)*len);if(detail>.3)flame(g,{x:p.x+Math.cos(theta)*len*.8,y:p.y+Math.sin(theta)*len*.8},7,theta,now+i,.6)}}
 }else if(a.executor==='dash'&&view.tick<c.end)for(let i=1;i<=4;i++)flame(g,{x:p.x-d.x*i*10,y:p.y-d.y*i*10},e.radius*(1-i*.14),angle,now+i,.55);
 }
 for(const p of view.projectiles){const pos=projectilePosition(p.id,p.pos);if(!bounds.contains(pos.x,pos.y)||budget--<=0)continue;if(p.type==='fire')flame(g,pos,p.width/2,Math.atan2(p.direction.y,p.direction.x),now+p.id);else g.lineStyle(2,0xbac9df,.8).lineBetween(pos.x-p.direction.x*10,pos.y-p.direction.y*10,pos.x,pos.y)}
 for(const ev of view.events){const age=(view.tick-ev.tick)/30;if(ev.type!=='impact'||age<0||age>.4||!bounds.contains(ev.pos.x,ev.pos.y))continue;const f=age/.4,r=ev.amount||18;g.lineStyle(3*(1-f),FIRE.hot,1-f).strokeCircle(ev.pos.x,ev.pos.y,r*(.4+.6*f));for(let i=0;i<8*detail;i++){const a=i*Math.PI/4;g.lineStyle(2,FIRE.body,1-f).lineBetween(ev.pos.x+Math.cos(a)*r*f,ev.pos.y+Math.sin(a)*r*f,ev.pos.x+Math.cos(a)*r*(f+.2),ev.pos.y+Math.sin(a)*r*(f+.2))}}
 for(const incoming of view.incoming)g.lineStyle(2,incoming.team?0xf16b73:0x4ca7ff,.3).strokeCircle(incoming.pos.x,incoming.pos.y,40);
 for(const ev of view.events)if(ev.type==='evolve'&&view.tick-ev.tick<24){const f=(view.tick-ev.tick)/24;g.lineStyle(2,0xe8c16b,1-f).strokeCircle(ev.pos.x,ev.pos.y,18+f*40)}
}
