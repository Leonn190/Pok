import type {Vec,Match} from './model.js';
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export const add=(a:Vec,b:Vec):Vec=>({x:a.x+b.x,y:a.y+b.y});
export const sub=(a:Vec,b:Vec):Vec=>({x:a.x-b.x,y:a.y-b.y});
export const mul=(a:Vec,n:number):Vec=>({x:a.x*n,y:a.y*n});
export const length=(a:Vec)=>Math.hypot(a.x,a.y);
export const distance=(a:Vec,b:Vec)=>length(sub(a,b));
export const normal=(a:Vec):Vec=>{const d=length(a);return d?mul(a,1/d):{x:0,y:0}};
export const dot=(a:Vec,b:Vec)=>a.x*b.x+a.y*b.y;
export function random(m:Match,stream='ai'){let x=m.rng[stream]??(m.seed^Array.from(stream).reduce((a,c)=>a*31+c.charCodeAt(0),17));x^=x<<13;x^=x>>>17;x^=x<<5;m.rng[stream]=x>>>0||1;return m.rng[stream]/4294967296}
export const integer=(m:Match,min:number,max:number,stream='iv')=>min+Math.floor(random(m,stream)*(max-min+1));
export function shuffle<T>(items:T[],m:Match,stream='spawn'):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=integer(m,0,i,stream);[a[i],a[j]]=[a[j],a[i]]}return a}
export function segmentDistance(p:Vec,a:Vec,b:Vec){const v=sub(b,a);const t=clamp(dot(sub(p,a),v)/(dot(v,v)||1),0,1);return distance(p,add(a,mul(v,t)))}
export function segmentHit(a:Vec,b:Vec,c:Vec,r:number):number|null{const d=sub(b,a),f=sub(a,c),aa=dot(d,d);if(dot(f,f)<=r*r)return 0;if(!aa)return null;const bb=2*dot(f,d),cc=dot(f,f)-r*r,disc=bb*bb-4*aa*cc;if(disc<0)return null;const t=(-bb-Math.sqrt(disc))/(2*aa);return t>=0&&t<=1?t:null}
