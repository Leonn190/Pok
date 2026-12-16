import Phaser from 'phaser';
import type {EntityView} from '../../core/view.js';
import type {AssetEntry} from './assets.js';
import {metadata} from './assets.js';
export interface Body {sprite:Phaser.GameObjects.Sprite;ring:Phaser.GameObjects.Graphics;bar:Phaser.GameObjects.Graphics;shadow:Phaser.GameObjects.Graphics;label:Phaser.GameObjects.Text;lastX:number;lastY:number;hurt:number;frameKey:string;state:string;since:number;spawned:number;direction:number;form:string;evolved:number;castStart:number;walkPhase:number}
export function createBody(scene:Phaser.Scene,e:EntityView,entry:AssetEntry):Body{
 return{sprite:scene.add.sprite(e.pos.x,e.pos.y,entry.fallback),ring:scene.add.graphics(),bar:scene.add.graphics(),shadow:scene.add.graphics(),label:scene.add.text(0,0,'',{fontFamily:'Segoe UI',fontSize:'10px',color:'#f1f5fa',stroke:'#10151f',strokeThickness:3}),lastX:e.pos.x,lastY:e.pos.y,hurt:0,frameKey:'',state:'Idle',since:performance.now(),spawned:performance.now(),direction:0,form:e.form,evolved:0,castStart:-1,walkPhase:0};
}
export function destroyBody(b:Body){b.sprite.destroy();b.ring.destroy();b.bar.destroy();b.shadow.destroy();b.label.destroy();}
export function renderBody(b:Body,e:EntityView,entry:AssetEntry,x:number,y:number,now:number,delta:number,tick:number,local:boolean,team:number,reduced:boolean,velocity=e.vel,aimDirection?:{x:number;y:number}){
 const meta=metadata.get(e.form),profile=meta?.visualProfile??entry.visualProfile,height=profile?.actualBodyHeight??32,scale=profile?.scale??1;
 if(e.form!==b.form){b.form=e.form;b.evolved=now+800;b.state='';}
 const moved=Math.hypot(x-b.lastX,y-b.lastY),walk=moved>Math.max(.04,delta*.002),cc=e.effects.some(s=>['stun','sleep','freeze'].includes(s.kind));
 let state=!e.alive?'Death':e.cast?'Cast':cc||b.hurt>now?'Hurt':walk?'Walk':'Idle';
 if(state!==b.state||(e.cast&&e.cast.start!==b.castStart)){if(b.state==='Death'&&e.alive)b.spawned=now;b.since=now;b.state=state;if(e.cast)b.castStart=e.cast.start;}
 // Attack direction owns facing during execution, including moving channels.
 const face=aimDirection??e.cast?.direction??(Math.hypot(velocity.x,velocity.y)>.05?velocity:undefined);
 // PMD rows run down, down-right, right; original sheets use the reverse order.
 if(face&&Math.hypot(face.x,face.y)>.05){const angle=Math.atan2(entry.status==='original'?-face.x:face.x,face.y),candidate=(Math.round(angle/(Math.PI/4))+8)%8,oldAngle=b.direction*Math.PI/4,diff=Math.abs(Math.atan2(Math.sin(angle-oldAngle),Math.cos(angle-oldAngle)));if(candidate!==b.direction&&diff>Math.PI/8+.07)b.direction=candidate;}
 const chain=state==='Cast'?e.cast!.geometry.animation==='dash'?['Charge','Shoot','Attack']:e.cast!.geometry.animation==='melee'?['Attack']:e.cast!.geometry.animation==='summon'?['Special','Shoot','Attack']:['Shoot','Attack']:[state==='Death'?'Hurt':state];
 const anim=[...chain,'Idle','Walk'].map(name=>meta?.animations[name]).find(a=>a&&b.sprite.scene.textures.exists(a.image));
 if(anim&&b.sprite.scene.textures.exists(anim.image)){
  const direction=Math.min(anim.directions-1,b.direction%anim.directions),start=direction*anim.framesPerDirection,frames=anim.frames.slice(start,start+anim.framesPerDirection),total=frames.reduce((s,f)=>s+f.ms,0);
  if(walk)b.walkPhase+=delta*Math.min(1.7,Math.max(.4,moved/(delta/1000)/100));
  let elapsed=state==='Cast'?Math.max(0,((tick-e.cast!.start)/30*1000)+(now-b.since)%33):state==='Idle'?(now-b.since+e.id*137)%Math.max(1,total):state==='Walk'?b.walkPhase%Math.max(1,total):Math.min(total-1,now-b.since),index=0;
  for(let i=0;i<frames.length;i++){index=i;if(elapsed<frames[i].ms)break;elapsed-=frames[i].ms;}
  const f=frames[index];if(f)b.sprite.setTexture(anim.image,`${f.x}:${f.y}:${f.w}:${f.h}`).setOrigin(f.anchor[0],f.anchor[1]).setScale(scale);
 }else if(b.sprite.scene.textures.exists(entry.fallback)){b.sprite.setTexture(entry.fallback).setOrigin(.5,.9);const src=b.sprite.texture.getSourceImage()as HTMLImageElement;b.sprite.setScale(Math.min(height/src.height,(profile?.maxBodyWidth??40)/src.width));}
 const hover=profile?.hoverHeight??0,bob=hover&&!reduced?Math.sin(now/360+e.id)*1.2:0,life=e.alive?Math.min(1,(now-b.spawned)/170+.3):Phaser.Math.Clamp(1-(tick-e.deadAt)/9,0,1);
 b.sprite.setPosition(x,y-hover+bob).setDepth(y).setAlpha(life);if(b.hurt>now)b.sprite.setTint(0xffbbbb);else if(b.evolved>now)b.sprite.setTint(0xffefba);else b.sprite.clearTint();
 b.shadow.clear().setDepth(y-2);if(e.alive){const [rx,ry]=profile?.shadow??[18,5];b.shadow.fillStyle(0x111f26,.38).fillEllipse(x,y+3,rx*2,ry*2);}
 const color=e.team===null?0xd9b86c:e.team===team?0x4ca7ff:0xf16b73;b.ring.clear().setDepth(y-1);if(e.alive){b.ring.lineStyle(local?1.5:1,local?0xe8c16b:color,local?.85:.55);if(e.team===null)b.ring.strokePoints([{x:x-e.radius,y},{x,y:y-e.radius*.45},{x:x+e.radius,y},{x,y:y+e.radius*.45}],true);else if(e.team!==team){for(let k=0;k<8;k++)b.ring.beginPath().arc(x,y,e.radius,k*Math.PI/4,k*Math.PI/4+.24).strokePath();}else b.ring.strokeEllipse(x,y+3,e.radius*2,e.radius*.8);}
 const width=e.kind==='pillar'?82:e.kind==='hero'?56:30,barY=y-height-hover-9;b.label.setVisible(e.alive&&e.kind==='hero').setText(String(e.level)).setPosition(x-width/2-12,barY-5).setDepth(870001+y);b.bar.clear().setDepth(870000+y);if(e.alive&&(e.kind!=='troop'||local||moved>0)){
  b.bar.fillStyle(0x10151f,.95).fillRect(x-width/2-1,barY-1,width+2,7).fillStyle(color).fillRect(x-width/2,barY,width*Math.max(0,e.hp/e.maxHp),5);
  if(e.shield)b.bar.fillStyle(0x99e4ef).fillRect(x-width/2,barY-3,width*Math.min(.5,e.shield/e.maxHp),2);
  if(e.kind==='hero')b.bar.fillStyle(0x89a9ed,.9).fillRect(x-width/2,barY+7,width*e.energy/e.maxEnergy,2);
  if(e.kind==='pillar')for(const k of[1,2])b.bar.lineStyle(2,0x10151f).lineBetween(x-width/2+width*k/3,barY,x-width/2+width*k/3,barY+5);
 }
 b.lastX=x;b.lastY=y;
}
