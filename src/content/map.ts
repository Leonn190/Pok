import type {Vec,Lane,TeamId,Grid,Terrain,Weather} from '../core/model.js';
import {CAMPS} from './pokemon/data.js';
import {distance,segmentDistance} from '../core/math.js';
export const point=(x:number,y:number):Vec=>({x:(x+.5)*32,y:(y+.5)*32});
export const mirror=(p:Vec):Vec=>({x:5760-p.x,y:p.y});
export const base=(team:TeamId)=>team===0?point(12,49):point(167,49);
export const PILLAR_POINTS=[[59,12],[36,23],[63,49],[40,49],[59,86],[36,75],[22,49]].map(([x,y])=>point(x,y));
export const routes:Record<Lane,Vec[]>={top:[[18,49],[28,28],[48,15],[70,9],[109,9],[131,15],[151,28],[161,49]].map(([x,y])=>point(x,y)),mid:[[18,49],[55,49],[72,49],[107,49],[124,49],[161,49]].map(([x,y])=>point(x,y)),bot:[[18,49],[28,70],[48,83],[70,89],[109,89],[131,83],[151,70],[161,49]].map(([x,y])=>point(x,y))};
export const campPoints=CAMPS.flatMap((c,i)=>i<8?[{def:c.def,pos:point(c.x,c.y)},{def:c.def,pos:mirror(point(c.x,c.y))}]:[{def:c.def,pos:point(c.x,c.y)}]);
const polyDistance=(p:Vec,line:Vec[])=>Math.min(...line.slice(1).map((b,i)=>segmentDistance(p,line[i],b)));
export function generateGrid():Grid {
 const width=180,height=100,wall=new Uint8Array(width*height),terrain:Terrain[]=[],weather:Weather[]=[],bush=new Int16Array(width*height),trails:[Vec,Vec][]=[];
 for(const x of [40,63,72])for(const y of [x===40?21:x===63?11:9,x===40?77:x===63?87:89]){const a=point(x,49),b=point(x===72?89:x,y);trails.push([a,b],[mirror(a),mirror(b)])}
 for(const c of campPoints){const nearest=trails.map(([a,b])=>({a,b,d:segmentDistance(c.pos,a,b)})).sort((a,b)=>a.d-b.d)[0];const vx=nearest.b.x-nearest.a.x,vy=nearest.b.y-nearest.a.y,t=Math.max(0,Math.min(1,((c.pos.x-nearest.a.x)*vx+(c.pos.y-nearest.a.y)*vy)/(vx*vx+vy*vy)));trails.push([c.pos,{x:nearest.a.x+vx*t,y:nearest.a.y+vy*t}])}
 const obstacles=[[32,36,33,38],[49,53,28,34],[57,61,36,40],[75,79,22,29]].flatMap(([a,b,c,d])=>[[a,b,c,d],[179-b,179-a,c,d],[a,b,99-d,99-c],[179-b,179-a,99-d,99-c]]);
 const bushes=[[34,42],[53,39],[67,32],[74,58],[55,64],[38,59]].flatMap(([x,y])=>[point(x,y),point(179-x,y)]);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x,p=point(x,y),top=polyDistance(p,routes.top)/32,mid=polyDistance(p,routes.mid)/32,bot=polyDistance(p,routes.bot)/32,inBase=distance(p,base(0))<=192||distance(p,base(1))<=192,outside=((x-89.5)/88)**2+((y-49.5)/48)**2>1;
 const clearing=inBase||top<=3.5||mid<=4.5||bot<=3.5||((x-89)/12)**2+((y-49)/9)**2<=1||PILLAR_POINTS.some(q=>distance(p,q)<=160||distance(p,mirror(q))<=160)||[9,49,89].some(cy=>distance(p,point(89,cy))<=160)||campPoints.some(c=>distance(p,c.pos)<=96)||trails.some(([a,b])=>segmentDistance(p,a,b)<=64);
 wall[i]=outside||(!clearing&&obstacles.some(([a,b,c,d])=>x>=a&&x<=b&&y>=c&&y<=d))?1:0;
 let t:Terrain=y<49?'sand':'grass',w:Weather=y<49?'sand':'normal';if(x>=76&&x<=103&&y>=64&&y<=77){t='haunted';w='fog'}if(top<6){t=top>2.2&&x>=35&&x<=144?'ice':'snow';w='snow'}if(bot<6){t=bot>2.2?'water':'sand';w='rain'}if(mid<5){t='metal';w='normal'}if([[49,65],[66,73],[130,65],[113,73]].some(([mx,my])=>Math.hypot(x-mx,y-my)<=2))t='mud';if(inBase){t='metal';w='normal'}terrain[i]=t;weather[i]=w;}
 // Connected bush labels avoid revealing across different patches.
 let label=0;for(let i=0;i<wall.length;i++){const p=point(i%width,Math.floor(i/width));if(wall[i]||distance(p,base(0))<192||distance(p,base(1))<192||!bushes.some(b=>distance(p,b)<=64))continue;bush[i]=-1}
 for(let i=0;i<bush.length;i++)if(bush[i]===-1){const pending=[i];bush[i]=++label;while(pending.length){const n=pending.pop()!;for(const j of[n-1,n+1,n-width,n+width])if(j>=0&&j<bush.length&&bush[j]===-1&&Math.abs(j%width-n%width)+Math.abs(Math.floor(j/width)-Math.floor(n/width))===1){bush[j]=label;pending.push(j)}}}
 return{width,height,tile:32,wall,terrain,bush,weather};
}
