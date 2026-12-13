import Phaser from 'phaser';
import type {MatchView} from '../../core/view.js';
import {TYPE_COLORS} from '../../content/rules.js';
export function castVisuals(g:Phaser.GameObjects.Graphics,view:MatchView,particles:number){for(const e of view.entities){const c=e.cast;if(!c||!e.alive||view.tick>c.commit+7)continue;const a=c.geometry,preparing=view.tick<c.commit,p=preparing?e.pos:c.origin,d=c.direction,color=Phaser.Display.Color.HexStringToColor(TYPE_COLORS[a.type]).color,alpha=preparing?.35:.9;g.lineStyle(preparing?1:2,color,alpha);g.fillStyle(color,.07*particles);
 if(a.executor==='cone'){const angle=Math.atan2(d.y,d.x),half=a.angle*Math.PI/360;g.beginPath().moveTo(p.x,p.y).lineTo(p.x+Math.cos(angle-half)*a.range,p.y+Math.sin(angle-half)*a.range).arc(p.x,p.y,a.range,angle-half,angle+half).closePath().fillPath().strokePath()}
 else if(a.executor==='line'||a.executor==='dash'){const range=a.executor==='dash'?a.distance:a.range,width=(a.width||28)/2,end={x:p.x+d.x*range,y:p.y+d.y*range},perp={x:-d.y*width,y:d.x*width};g.fillPoints([{x:p.x+perp.x,y:p.y+perp.y},{x:end.x+perp.x,y:end.y+perp.y},{x:end.x-perp.x,y:end.y-perp.y},{x:p.x-perp.x,y:p.y-perp.y}],true).strokePoints([{x:p.x+perp.x,y:p.y+perp.y},{x:end.x+perp.x,y:end.y+perp.y},{x:end.x-perp.x,y:end.y-perp.y},{x:p.x-perp.x,y:p.y-perp.y}],true)}
 else if(a.executor==='circle'||a.executor==='zone'){const center=a.range?c.aim:p;g.fillCircle(center.x,center.y,a.radius).strokeCircle(center.x,center.y,a.radius)}
 else if(a.executor==='teleport')g.strokeCircle(c.aim.x,c.aim.y,e.radius+6);
 else if(a.executor==='channel'||a.executor==='utility')g.strokeCircle(e.pos.x,e.pos.y,e.radius+8);}
 for(const incoming of view.incoming){const alpha=.25+.25*Math.sin(view.tick*.2);g.lineStyle(2,incoming.team?0xf16b73:0x4ca7ff,alpha).strokeCircle(incoming.pos.x,incoming.pos.y,40)}
 for(const event of view.events)if(event.type==='evolve'&&view.tick-event.tick<24){const progress=(view.tick-event.tick)/24;g.lineStyle(2,0xe8c16b,1-progress).strokeCircle(event.pos.x,event.pos.y,18+progress*40)}
}
