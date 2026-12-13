import {PNG} from 'pngjs';
export class Pixel {
 constructor(w,h){this.png=new PNG({width:w,height:h});this.w=w;this.h=h;}
 dot(x,y,c){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=this.w||y>=this.h)return;const a=(y*this.w+x)*4,v=typeof c==='string'?parseInt(c.replace('#',''),16):c;this.png.data[a]=v>>16&255;this.png.data[a+1]=v>>8&255;this.png.data[a+2]=v&255;this.png.data[a+3]=255;}
 rect(x,y,w,h,c){for(let j=Math.floor(y);j<y+h;j++)for(let i=Math.floor(x);i<x+w;i++)this.dot(i,j,c);}
 ellipse(x,y,rx,ry,c){for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<=1)this.dot(i,j,c);}
 poly(points,c){const ys=points.map(p=>p[1]);for(let y=Math.floor(Math.min(...ys));y<=Math.max(...ys);y++){const xs=[];for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xs.sort((a,b)=>a-b);for(let k=0;k<xs.length;k+=2)for(let x=Math.ceil(xs[k]);x<=xs[k+1];x++)this.dot(x,y,c);}}
 line(x,y,xx,yy,c,w=1){const n=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=n;i++)this.rect(x+(xx-x)*i/n,y+(yy-y)*i/n,w,w,c);}
 blit(other,x,y){PNG.bitblt(other.png??other,this.png,0,0,(other.png??other).width,(other.png??other).height,x,y);}
 buffer(){return PNG.sync.write(this.png,{deflateLevel:9});}
}
export const hash=(x,y=0)=>{let n=Math.imul(x+41067,374761393)^Math.imul(y+9581,668265263);n=Math.imul(n^(n>>>13),1274126177);return(n^(n>>>16))>>>0};
