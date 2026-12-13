import Phaser from 'phaser';
import type {Grid,Vec} from '../../core/model.js';
import {base,PILLAR_POINTS,mirror,campPoints,routes,point} from '../../content/map.js';
import {segmentDistance,distance} from '../../core/math.js';
import {assetUrl} from './assets.js';
const types=['grass','sand','metal','snow','ice','water','mud','rock','haunted','lava'];
const colors=['#506b47','#c6a46a','#617682','#d8e5e6','#85bfd0','#46999e','#625c42','#525b60','#33494a','#b4563b'];
const wallArt=(x:number,y:number)=>y<22?'ice-rock':y>80?'coast-rock':y<46?'sandstone':'cliff';
const objectNames=['pine','ice-rock','snow-bank','cactus','sandstone','bones','machine','column','scrap','tree','roots','flowers','twisted-tree','mushrooms','ruin','palm','shells','coast-rock','bush','cliff','crystal-blue','crystal-red','camp-stones'];
const hash=(x:number,y:number)=>{let n=Math.imul(x+41067,374761393)^Math.imul(y+9581,668265263);n=Math.imul(n^(n>>>13),1274126177);return(n^(n>>>16))>>>0};
export interface VisualCell {type:number;variant:number;mask:number;wall:boolean;path:boolean;bush:boolean}
export function describeWorld(grid:Grid):VisualCell[]{
 const trails:[Vec,Vec][]=[];for(const x of[40,63,72])for(const y of[x===40?21:x===63?11:9,x===40?77:x===63?87:89]){const a=point(x,49),b=point(x===72?89:x,y);trails.push([a,b],[mirror(a),mirror(b)])}
 for(const c of campPoints){const near=trails.map(([a,b])=>({a,b,d:segmentDistance(c.pos,a,b)})).sort((a,b)=>a.d-b.d)[0];const dx=near.b.x-near.a.x,dy=near.b.y-near.a.y,t=Math.max(0,Math.min(1,((c.pos.x-near.a.x)*dx+(c.pos.y-near.a.y)*dy)/(dx*dx+dy*dy)));trails.push([c.pos,{x:near.a.x+dx*t,y:near.a.y+dy*t}]);}
 return Array.from(grid.wall,(_,i)=>{const x=i%grid.width,y=Math.floor(i/grid.width),p=point(x,y);let mask=0;for(const[dx,dy,b]of[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]]){const xx=x+dx,yy=y+dy,n=yy*grid.width+xx;if(xx>=0&&yy>=0&&xx<grid.width&&yy<grid.height&&grid.terrain[n]===grid.terrain[i]&&grid.wall[n]===grid.wall[i])mask|=b;}
 const path=!grid.wall[i]&&(Object.values(routes).some(line=>line.slice(1).some((b,j)=>segmentDistance(p,line[j],b)<42))||trails.some(([a,b])=>segmentDistance(p,a,b)<29)||campPoints.some(c=>distance(c.pos,p)<65));
 return{type:types.indexOf(grid.terrain[i]),variant:hash(x,y)%4,mask,wall:!!grid.wall[i],path,bush:!!grid.bush[i]};});
}
export class WorldRenderer {
 cells:VisualCell[];elevated:Phaser.GameObjects.Image[]=[];chunks:Phaser.GameObjects.RenderTexture[]=[];minimap:HTMLCanvasElement;ambient:Phaser.GameObjects.Graphics;lastAmbient=-1;
 constructor(private scene:Phaser.Scene,readonly grid:Grid){this.cells=describeWorld(grid);this.minimap=this.makeMinimap();this.build();this.ambient=scene.add.graphics().setDepth(-55);}
 static preload(scene:Phaser.Scene){scene.load.spritesheet('world-floor',assetUrl('world/floor.png'),{frameWidth:32,frameHeight:32});scene.load.spritesheet('world-edges',assetUrl('world/edges.png'),{frameWidth:32,frameHeight:32});scene.load.image('world-bush',assetUrl('world/bush-tile.png'));scene.load.spritesheet('world-objects',assetUrl('world/objects.png'),{frameWidth:128,frameHeight:128});}
 private object(name:string,x:number,y:number,scale=1,ground=false){const image=this.scene.add.image(x,y,'world-objects',objectNames.indexOf(name)).setOrigin(.5,117/128).setScale(scale).setDepth(ground?-65:y);if(!ground)this.elevated.push(image);return image;}
 private build(){const s=this.scene,g=this.grid,brush=s.make.image({key:'world-floor'},false),edge=s.make.image({key:'world-edges'},false),wall=s.make.image({key:'world-objects'},false).setOrigin(.5,117/128).setScale(.62);
 for(let cy=0;cy<g.height;cy+=16)for(let cx=0;cx<g.width;cx+=16){const rt=s.add.renderTexture(cx*32,cy*32,Math.min(16,g.width-cx)*32,Math.min(16,g.height-cy)*32).setOrigin(0).setDepth(-100);rt.beginDraw();for(let y=cy;y<Math.min(cy+16,g.height);y++)for(let x=cx;x<Math.min(cx+16,g.width);x++){const c=this.cells[y*g.width+x],type=c.type,xx=(x-cx)*32+16,yy=(y-cy)*32+16;brush.setFrame(c.variant*10+type);rt.batchDraw(brush,xx,yy);if(c.mask!==15){edge.setFrame(c.mask*10+type);rt.batchDraw(edge,xx,yy)}if(c.wall){wall.setFrame(objectNames.indexOf(wallArt(x,y)));rt.batchDraw(wall,xx,yy+16);}}rt.endDraw();this.chunks.push(rt);}
 brush.destroy();edge.destroy();wall.destroy();const ground=s.add.graphics().setDepth(-80);
 for(let i=0;i<this.cells.length;i++){const c=this.cells[i],x=i%g.width,y=Math.floor(i/g.width),p=point(x,y),h=hash(x,y);
  if(c.path){ground.fillStyle(c.type===2?0x9caaab:c.type===3?0x9ebbc8:c.type===0||c.type===8?0x9c8b61:0xe1c792,c.type===2?.08:.23);ground.fillRect(x*32,y*32,32,32);if(h%5===0)ground.lineStyle(1,0xd2d2ac,.16).lineBetween(p.x-7,p.y,p.x+7,p.y-2);}
  if(c.type===2&&!c.wall&&x%4===0&&y%3===0&&Array.from({length:12},(_,j)=>this.cells[(y+Math.floor(j/4))*g.width+x+j%4]).every(t=>t&&t.type===2&&!t.wall)){const offset=y%2?5:0;ground.lineStyle(1,0x314b5b,.45).strokePoints([{x:x*32+offset,y:y*32+4},{x:x*32+125,y:y*32+4},{x:x*32+119,y:y*32+89},{x:x*32+offset,y:y*32+92}],true);ground.fillStyle(0xb4c2bb,.4).fillRect(x*32+9,y*32+10,3,2).fillRect(x*32+111,y*32+82,3,2);}
  if(c.bush){this.scene.add.image(p.x,p.y,'world-bush').setDepth(-65);continue;}
  if(c.wall){const adjacentFree=[[0,-1],[1,0],[0,1],[-1,0]].some(([dx,dy])=>x+dx>=0&&x+dx<180&&y+dy>=0&&y+dy<100&&!g.wall[(y+dy)*180+x+dx]);if(adjacentFree)this.object(wallArt(x,y),p.x,p.y+16,.62);continue;}
  // Tall scenery belongs only on solid cells. Walkable decoration stays flat.
  if(!c.path&&h%43===0&&![base(0),base(1),...PILLAR_POINTS,...PILLAR_POINTS.map(mirror),...campPoints.map(c=>c.pos)].some(q=>distance(q,p)<180)){
   const name=c.type===3||c.type===4?'snow-bank':c.type===1?'bones':c.type===2?'scrap':c.type===8?'mushrooms':c.type===5?'shells':h%2?'roots':'flowers';this.object(name,p.x,p.y,.35,true);
  }
 }
 // Biome silhouettes are entirely within existing solid footprints.
 for(let i=0;i<this.cells.length;i++){const c=this.cells[i],x=i%g.width,y=Math.floor(i/g.width),h=hash(x,y);if(!c.wall||h%5)continue;const nearbyFree=[[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2]].some(([dx,dy])=>x+dx>=0&&x+dx<180&&y+dy>=0&&y+dy<100&&!g.wall[(y+dy)*g.width+x+dx]);if(!nearbyFree)continue;const name=y<22?'pine':y<46?'cactus':y<56?'machine':x>=75&&x<=104&&y>=64&&y<=77?'twisted-tree':y>80?'palm':'tree';this.object(name,x*32+16,y*32+29,name==='tree'||name==='twisted-tree'?.95:.8);}

 for(const team of[0,1]as const){const b=base(team),color=team?0xf16b73:0x4ca7ff;ground.fillStyle(0x263b44).fillEllipse(b.x,b.y+12,374,292).fillStyle(0x566b70).fillEllipse(b.x,b.y,360,275).lineStyle(6,0x96a6a0).strokeEllipse(b.x,b.y-3,335,249).fillStyle(0x394d58).fillEllipse(b.x,b.y-3,301,220).lineStyle(2,color,.7).strokeEllipse(b.x,b.y-3,268,195);for(const side of[-1,1]){this.object(team?'crystal-red':'crystal-blue',b.x+side*118,b.y+20,.65);this.object('column',b.x+side*139,b.y-62,.55);}ground.lineStyle(3,0x9bada6,.7).lineBetween(b.x-80,b.y,b.x+80,b.y).lineBetween(b.x,b.y-60,b.x,b.y+60);
  PILLAR_POINTS.forEach((q,j)=>{const p=team?mirror(q):q;ground.fillStyle(0x253b45).fillEllipse(p.x,p.y+5,121,69).fillStyle(0x6d807f).fillEllipse(p.x,p.y,112,64).lineStyle(2,color,.6).strokeEllipse(p.x,p.y,94,49).lineStyle(2,0xb5bea6,.6);const marks=j===6?3:Math.floor(j/2)+1;for(let k=0;k<marks;k++)ground.lineBetween(p.x-7+7*k,p.y-8,p.x-7+7*k,p.y+7);});
 }
 for(const c of campPoints){for(const angle of[.3,2.4,4.2])this.object('camp-stones',c.pos.x+Math.cos(angle)*77,c.pos.y+Math.sin(angle)*56,.22,true);}
 for(const y of[9,49,89]){const p=point(89,y),ice=y===9,metal=y===49;ground.fillStyle(ice?0x5c8f9f:metal?0x253b49:0x475858).fillEllipse(p.x,p.y+13,314,213).fillStyle(ice?0xa9d4db:metal?0x617981:0x9ca891).fillEllipse(p.x,p.y,308,205).lineStyle(8,ice?0xd4e8e5:metal?0x91a4a4:0xc4cab1).strokeEllipse(p.x,p.y-2,290,188).fillStyle(ice?0xbadbe1:metal?0x364f5c:0x74887c).fillEllipse(p.x,p.y-2,266,165);for(let k=0;k<12;k++){const a=k*Math.PI/6;ground.lineStyle(2,ice?0x85b5c3:metal?0x849998:0xabb79b,.8).lineBetween(p.x+Math.cos(a)*113,p.y+Math.sin(a)*67,p.x+Math.cos(a)*146,p.y+Math.sin(a)*94);}ground.lineStyle(2,ice?0xe0efea:metal?0xa0b8b2:0xc8ccb3,.7).strokeEllipse(p.x,p.y,220,136);for(let k=0;k<8;k++){const a=k*Math.PI/4;this.object(ice?'ice-rock':metal?'ruin':'coast-rock',p.x+Math.cos(a)*153,p.y+Math.sin(a)*107,metal?.46:.4,true);}}

 }
 private makeMinimap(){const c=document.createElement('canvas');c.width=360;c.height=200;const ctx=c.getContext('2d')!;for(let i=0;i<this.cells.length;i++){const a=this.cells[i],x=i%180,y=Math.floor(i/180);ctx.fillStyle=a.wall?'#26323a':colors[a.type];ctx.fillRect(x*2,y*2,2,2);if(a.path){ctx.fillStyle=a.type===2?'#91a4a7':'#b6ac81';ctx.fillRect(x*2,y*2,2,2)}if(a.bush){ctx.fillStyle='#263e31';ctx.fillRect(x*2,y*2,2,2)}}for(const team of[0,1]as const){const b=base(team);ctx.fillStyle=team?'#bd6979':'#65a9c5';ctx.beginPath();ctx.ellipse(b.x/16,b.y/16,11,8,0,0,Math.PI*2);ctx.fill();}return c;}
 update(own:Vec|undefined,time:number,reduced:boolean,particles:number){for(const image of this.elevated){const hidden=own&&Math.abs(own.x-image.x)<36*image.scaleX&&own.y<image.y&&own.y>image.y-88*image.scaleY;image.setAlpha(hidden?.45:1);}const cam=this.scene.cameras.main;for(const c of this.chunks)c.setVisible(Phaser.Geom.Rectangle.Overlaps(cam.worldView,c.getBounds()));const step=Math.floor(time/650);if(step===this.lastAmbient)return;this.lastAmbient=step;this.ambient.clear();if(reduced||particles===0)return;this.ambient.lineStyle(1,0xc2e6df,.18*particles);for(let i=0;i<this.cells.length;i++)if(this.cells[i].type===5&&!this.cells[i].wall&&hash(i,step)%79===0){const x=i%180*32+5,y=Math.floor(i/180)*32+10;this.ambient.lineBetween(x,y,x+12,y);}}
}
