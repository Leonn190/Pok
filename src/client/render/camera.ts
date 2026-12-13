import type Phaser from 'phaser';
import type {Vec} from '../../core/model.js';
export class PresentationCamera {
 zoom=1;last?:Vec;
 update(camera:Phaser.Cameras.Scene2D.Camera,target:Vec,aim:Vec,width:number,height:number,zoom:number,delta:number,reduced:boolean,snap=false){
  const factor=1-Math.exp(-delta/120),offset=reduced?{x:0,y:0}:{x:Math.max(-80,Math.min(80,(aim.x-target.x)*.12)),y:Math.max(-80,Math.min(80,(aim.y-target.y)*.12))};
  // No cursor drift in the small dead zone around the character.
  if(Math.hypot(aim.x-target.x,aim.y-target.y)<80)offset.x=offset.y=0;
  const teleport=snap||!this.last||Math.hypot(target.x-this.last.x,target.y-this.last.y)>180;
  camera.centerOn(teleport?target.x:camera.midPoint.x+(target.x+offset.x-camera.midPoint.x)*factor,teleport?target.y:camera.midPoint.y+(target.y+offset.y-camera.midPoint.y)*factor);
  this.zoom+=(zoom-this.zoom)*(reduced?1:factor);
  // Use a common reference scale; extra aspect area is letterboxed, never extra vision.
  const scale=Math.min(width/960,height/540),w=960*scale,h=540*scale;
  camera.setViewport((width-w)/2,(height-h)/2,w,h).setZoom(scale*this.zoom);
  this.last={...target};
 }
 reset(){this.last=undefined;this.zoom=1;}
}
