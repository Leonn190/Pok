import {writeFile,mkdir,readFile} from 'node:fs/promises';
import {Pixel,hash} from './pixel-art.mjs';
const out=new URL('../public/assets/world/',import.meta.url);await mkdir(out,{recursive:true});
const palettes={grass:['4a6549','506b4b','58734f','7b945a'],sand:['b79a69','bea170','c5a977','d2b987'],metal:['576c78','607582','687e88','899b9e'],snow:['c0d2dc','d8e5e6','eaf0e7','f8f7e9'],ice:['6eabbf','85bfd0','a4d8df','d6eef0'],water:['367e8c','46999e','60b4b5','a4dad0'],mud:['504e3d','625c42','7a6c4b','90845e'],rock:['3b4650','525b60','6b7371','8d9387'],haunted:['2a4142','30494a','385251','647c68'],lava:['743e3d','b4563b','df8e43','f3bd68']};
const names=Object.keys(palettes),tiles=new Pixel(32*names.length,32*4),edges=new Pixel(32*names.length,32*16);
for(const [index,name]of names.entries())for(let v=0;v<4;v++){
 const p=palettes[name],t=new Pixel(32,32);t.rect(0,0,32,32,p[1]);
 // Broad clusters, grooves, leaves and stone seams instead of per-pixel noise.
 for(let k=0;k<7;k++){const n=hash(k+v*91,index),x=6+n%20,y=5+(n>>>7)%22;t.ellipse(x,y,2+n%3,1+(n>>>4)%2,p[n%3]);}
 if(name==='metal'){t.line(8,12+v,21,12+v,p[2]);t.rect(23,22,2,1,p[2]);}
 if(name==='grass'||name==='haunted')for(let k=0;k<3;k++){const n=hash(k,v+index),x=n%29,y=(n>>>9)%29;t.line(x,y+2,x+1,y-1,p[2]);t.line(x+1,y,x+3,y-2,p[3]);}
 if(name==='sand')for(let k=0;k<3;k++){const y=4+k*11;t.line(1,y,14,y-2,p[2]);t.line(15,y-2,29,y,p[2]);}
 if(name==='ice'){t.line(6,6+v*4,13,15,p[2]);t.line(13,15,25,20,p[0]);if(v===2)t.line(13,15,11,27,p[2]);}
 if(name==='water'){for(let k=0;k<3;k++){const y=4+k*11;t.line(v*2,y,13+v*2,y,p[2]);t.line(13+v*2,y,19+v*2,y-2,p[2]);}t.rect(4+v*4,7,4,1,p[3]);}
 if(name==='snow'){t.ellipse(8+v*3,22,11,3,p[2]);t.line(1,25,18,25,p[0]);t.rect(22,8+v,3,1,p[3]);}
 if(name==='mud')t.ellipse(12+v,17,10,4,p[0]);
 tiles.blit(t,index*32,v*32);
 for(let mask=0;mask<16;mask++){const e=new Pixel(32,32);for(let a=0;a<32;a++){const w=3+(hash(a>>2,index)%4);if(!(mask&1))e.rect(a,0,1,w,p[2]);if(!(mask&2))e.rect(32-w,a,w,1,p[2]);if(!(mask&4))e.rect(a,32-w,1,w,p[0]);if(!(mask&8))e.rect(0,a,w,1,p[0]);}edges.blit(e,index*32,mask*32);}
}
const bush=new Pixel(32,32);bush.ellipse(16,26,16,7,'344c3e');for(let k=0;k<22;k++){const x=hash(k)%32,y=23+hash(k,1)%8;bush.poly([[x-3,y],[x-3,y-13],[x,y-7],[x+3,y-20],[x+4,y]],k%3?'587c4e':'73925a');bush.line(x,y-2,x+2,y-15,'9ca56b');}await writeFile(new URL('bush-tile.png',out),bush.buffer());
await writeFile(new URL('floor.png',out),tiles.buffer());await writeFile(new URL('edges.png',out),edges.buffer());
const objectNames=['pine','ice-rock','snow-bank','cactus','sandstone','bones','machine','column','scrap','tree','roots','flowers','twisted-tree','mushrooms','ruin','palm','shells','coast-rock','bush','cliff','crystal-blue','crystal-red','camp-stones'];
const objects=new Pixel(128*objectNames.length,128);
for(const [index,name]of objectNames.entries()){
 let a=new Pixel(128,128);const trunk=(c='61503b')=>{a.poly([[57,111],[60,59],[68,56],[72,111],[79,117],[52,117]],'293334');a.rect(62,62,6,49,c);a.line(63,70,65,104,'9a7850',2);};
 const rock=(x,y,r,p)=>{a.poly([[x-r,y],[x-r+4,y-r*.6],[x+3,y-r],[x+r,y-r*.3],[x+r-2,y+3],[x,y+8]],p[0]);a.poly([[x-r+4,y-r*.6],[x+3,y-r],[x+r,y-r*.3],[x+2,y]],p[2]);a.poly([[x-r,y],[x-r+4,y-r*.6],[x+2,y],[x,y+8]],p[1]);a.line(x-r+5,y-r*.5,x+1,y-r+3,p[3],2);};
 if(['pine','tree','twisted-tree','palm'].includes(name)){
  a.ellipse(65,115,40,9,'202f31');trunk();
  if(name==='pine'){for(let j=0;j<3;j++){const y=27+j*22,w=17+j*11;a.poly([[64,y-19],[64-w,y+23],[66+w,y+23]],'31585d');a.poly([[64,y-19],[66+w,y+17],[56,y+12],[42-j*8,y+21]],'deece8');a.line(64-w,y+23,64+w,y+23,'93b9c8',2);}}
  if(name==='tree'){for(const[x,y,r]of[[41,65,28],[83,67,31],[62,39,32],[69,62,34]]){a.ellipse(x,y,r,r*.7,'263e38');a.ellipse(x-2,y-5,r-3,r*.63,'406548');a.ellipse(x-5,y-11,r-8,r*.42,'63844d');a.line(x-12,y-13,x-1,y-16,'89a65b',3);}}
  if(name==='twisted-tree'){for(const [x,y]of[[27,37],[94,43],[41,14],[81,21]]){a.line(65,90,x,y,'273236',7);a.line(x,y,x-7,y-15,'3e4f49',4);}for(const[x,y,r]of[[29,35,21],[91,40,23],[57,20,27]]){a.ellipse(x,y,r,r*.48,'263b3e');a.ellipse(x-2,y-4,r-4,r*.36,'445951');}a.rect(58,77,3,5,'99c7ac');a.rect(69,75,3,5,'99c7ac');}
  if(name==='palm'){for(const[x,y]of[[18,52],[22,25],[48,8],[92,17],[111,44],[101,67]]){a.poly([[63,38],[x,y],[x+8,y+15],[68,46]],'2d6250');a.line(63,38,x+3,y+6,'69a36b',3);}a.ellipse(62,44,7,5,'9c804e');}
 }else if(name==='cactus'){a.ellipse(65,117,26,6,'8e754b');a.rect(55,47,20,67,'375e48');a.ellipse(65,45,10,10,'527e4d');a.rect(37,63,13,31,'416e49');a.rect(39,84,22,12,'416e49');a.rect(77,66,16,13,'416e49');a.rect(84,44,12,34,'416e49');a.ellipse(90,44,6,7,'74985a');a.line(61,50,61,109,'82a364',2);for(let y=58;y<110;y+=12)a.rect(69,y,2,4,'bac386');a.ellipse(64,38,8,4,'d9ad69');}
 else if(['ice-rock','sandstone','coast-rock','cliff','camp-stones'].includes(name)){const p=name==='ice-rock'?palettes.ice:name==='sandstone'?palettes.sand:palettes.rock;rock(57,105,31,p);if(name!=='camp-stones')rock(79,87,23,p);if(name==='cliff'){a.rect(22,75,81,38,p[0]);for(let y=80;y<115;y+=9)a.line(22,y,103,y+2,p[1],3);rock(63,76,43,p);}if(name==='camp-stones'){a=newPixelHack(a);}}
 else if(name==='snow-bank'){a.ellipse(64,107,42,11,'abc7d3');a.ellipse(61,103,40,12,'e6eee5');a.ellipse(56,99,25,9,'f8f6e7');}
 else if(name==='machine'||name==='column'||name==='ruin'){a.ellipse(65,117,33,7,'26343e');a.poly([[39,110],[39,48],[65,35],[89,48],[89,110],[65,121]],'344552');a.poly([[39,48],[65,35],[89,48],[65,60]],'85918c');a.poly([[65,60],[89,48],[89,110],[65,121]],'4b626b');for(let y=65;y<110;y+=14)a.line(40,y,64,y+12,'526c75',2);a.rect(54,66,6,24,name==='ruin'?'7e8b65':'b4cebd');if(name==='machine'){a.rect(73,74,11,17,'263743');a.rect(75,77,7,2,'69b4b6');}if(name==='ruin')a.line(70,41,59,64,'253641',3);}
 else if(name.startsWith('crystal')){const p=name.endsWith('blue')?['3569a2','73c9eb','c1f1ee']:['924553','ea8991','ffd7b1'];a.ellipse(64,115,29,8,'243841');a.poly([[64,24],[82,69],[64,111],[45,69]],p[0]);a.poly([[64,24],[64,111],[45,69]],p[1]);a.poly([[64,24],[82,69],[64,61]],p[2]);a.line(43,112,84,112,'a6a293',3);}
 else if(name==='bush'){for(let k=0;k<14;k++){const x=22+hash(k)%85,y=100+hash(k,2)%15;a.poly([[x-8,y],[x-5,y-22],[x+1,y-12],[x+5,y-29],[x+9,y]],k%2?'45614b':'648257');a.line(x,y-3,x+4,y-23,'94a16c');}}
 else if(name==='mushrooms'){for(const [x,y,s]of[[44,108,1],[76,112,.7],[66,94,.5]]){a.rect(x-3*s,y-17*s,6*s,17*s,'c9b7a0');a.ellipse(x,y-18*s,14*s,7*s,'6c6080');a.line(x-9*s,y-21*s,x+3*s,y-24*s,'b6a0ae',2);a.rect(x-4*s,y-21*s,3,2,'b9cfa4');}}
 else if(name==='roots'){a.line(35,112,62,105,'7d704f',4);a.line(62,105,98,115,'5a583e',4);a.line(62,105,72,90,'8a805b',3);}
 else if(name==='flowers'){for(let k=0;k<7;k++){const x=35+hash(k)%60,y=96+hash(k,1)%20;a.line(x,y,x,y-7,'698259',2);a.ellipse(x,y-8,3,2,k%2?'d6ca83':'a7b4cf');}}
 else if(name==='bones'){a.line(39,109,86,99,'e0ceb0',5);for(const[x,y]of[[38,109],[87,99]]){a.ellipse(x,y-3,5,4,'f3e1b9');a.ellipse(x,y+3,5,4,'f3e1b9');}}
 else if(name==='shells'){a.poly([[44,110],[46,101],[54,96],[65,99],[68,110]],'edd6b6');for(let x=48;x<65;x+=4)a.line(56,109,x,100,'b99e85');}
 else if(name==='scrap'){a.poly([[34,110],[44,93],[72,99],[84,114]],'5d7178');a.line(46,94,72,99,'9aa49a',3);a.rect(75,95,12,9,'354954');}
 objects.blit(a,index*128,0);
}
function newPixelHack(a){return a;}
await writeFile(new URL('objects.png',out),objects.buffer());
// Original panoramic composition: several planes, sanctuary, routes, foreground.
const scene=new Pixel(800,450);for(let y=0;y<450;y++)scene.rect(0,y,800,1,y<145?'607a8b':y<245?'789298':'536f60');
for(let i=0;i<12;i++){const x=i*83-40,h=60+hash(i)%80;scene.poly([[x-100,234],[x+47,234-h],[x+160,242]],i%2?'667f85':'7e9394');scene.poly([[x+47,234-h],[x+18,260-h],[x+53,250-h],[x+70,268-h]],'b9c9c7');}
scene.poly([[0,296],[160,225],[344,253],[478,215],[800,275],[800,450],[0,450]],'3d5b50');scene.poly([[0,360],[186,288],[321,322],[510,268],[800,332],[800,450],[0,450]],'59734f');scene.poly([[360,450],[381,320],[471,291],[435,349],[449,450]],'9b9970');
scene.ellipse(407,344,113,33,'35494c');scene.ellipse(407,337,110,31,'83948b');scene.ellipse(407,335,94,24,'536969');scene.ellipse(407,334,84,20,'73847b');for(let j=0;j<3;j++){scene.line(310+j*92,354,407,320,'bab795',2);}
for(const[x,y,s]of[[180,255,.7],[588,264,.8],[80,312,1],[683,320,1]]){scene.poly([[x-10,y],[x-10,y-64*s],[x+3,y-74*s],[x+18,y-64*s],[x+18,y]],'35484e');scene.poly([[x-10,y-64*s],[x+3,y-74*s],[x+18,y-64*s],[x+3,y-58*s]],'89998e');}
scene.poly([[407,241],[424,282],[407,323],[389,282]],'6396a3');scene.poly([[407,241],[407,323],[389,282]],'9dced0');
for(let k=0;k<28;k++){const x=k<14?k*22:800-(k-14)*22,y=356+(hash(k)%80),r=25+hash(k,1)%35;scene.rect(x,y,6,70,'2b3d38');scene.ellipse(x,y,r,r*.6,'243e37');scene.ellipse(x-7,y-7,r-5,r*.45,'38583f');scene.ellipse(x-13,y-16,r-12,r*.3,'526e48');}
await writeFile(new URL('panorama.png',out),scene.buffer());
await writeFile(new URL('art.json',out),JSON.stringify({author:'Pok / Codex',license:'CC0-1.0 (original scenery)',seed:41067,terrain:names,objects:objectNames,source:'tools/create-world-art.mjs',externalAssets:[],notes:'RawAsset permissions unestablished: no third-party tiles redistributed.'},null,2));
const m=JSON.parse(await readFile(new URL('../public/assets/manifest.json',import.meta.url),'utf8'));m.world={floor:'world/floor.png',edges:'world/edges.png',objects:'world/objects.png',panorama:'world/panorama.png',metadata:'world/art.json',license:'CC0-1.0',author:'Pok / Codex'};await writeFile(new URL('../public/assets/manifest.json',import.meta.url),JSON.stringify(m));
console.log('Original world art: 40 floor variants, 160 edge masks, 23 objects, panorama.');
