import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {Pixel} from './pixel-art.mjs';
const root=new URL('../',import.meta.url),out=new URL('public/assets/',root),manifest=JSON.parse(await readFile(new URL('manifest.json',out),'utf8'));
const tracker=JSON.parse(await readFile(new URL('.cache/pmd/tracker.json',root),'utf8'));
const audit=[];
const originalIds=Object.values(manifest.species).filter(e=>!['ok','licensed'].includes(e.status)).map(e=>e.speciesId);
function creature(id,dir,phase,action){
 const p=new Pixel(96,96),outline='202a36',sx=[0,-1,-1,-1,0,1,1,1][dir],back=dir>=3&&dir<=5,walk=action==='Walk',step=walk?[0,2,0,-2][phase]:0,bob=action==='Idle'?(phase===2?-1:0):walk?Math.abs(step)*-.5:action==='Attack'?-2:1;
 const E=(x,y,rx,ry,c,hi)=>{p.ellipse(x,y+bob,rx+1,ry+1,outline);p.ellipse(x,y+bob,rx,ry,c);if(hi)p.ellipse(x-rx*.18,y-ry*.24+bob,rx*.72,ry*.56,hi);};
 const P=(a,c)=>{const pts=a.map(([x,y])=>[x,y+bob]);for(let i=0;i<pts.length;i++)p.line(...pts[i],...pts[(i+1)%pts.length],outline,2);p.poly(pts,c);};
 const L=(x,y,xx,yy,c,w=2)=>p.line(x,y+bob,xx,yy+bob,c,w);
 const eyes=(x,y,spacing=7,c='f6f1d9')=>{if(back)return;for(const d of[-1,1]){p.rect(x+sx*3+d*spacing-2,y+bob,4,4,c);p.rect(x+sx*3+d*spacing,y+1+bob,2,3,'182330');}};
 const feet=(xs,y,c,w=7)=>{xs.forEach((x,i)=>E(x,y+(i%2?step:-step),w,4,c));};
 const bear=(dark,belly,large=true)=>{feet([34,62],77,dark,9);E(48,55,large?26:20,26,dark);if(!back)E(48+sx*2,58,large?19:14,20,belly);E(48,31,19,17,dark);for(const x of[33,63])P([[x-5,22],[x-3,9],[x+8,23]],dark);E(22,52-step,8,18,dark);E(74,52+step,8,18,dark);if(!back){E(48+sx*2,36,15,12,belly);L(36+sx*2,32,41+sx*2,33,outline);L(56+sx*2,33,61+sx*2,32,outline);L(44+sx*2,42,52+sx*2,42,outline);}};
 const bird=(body,wing,sharp=false)=>{for(const d of[-1,1]){const dy=walk?step*2:phase===2?-2:0;P(sharp?[[48,48],[48+d*39,18+dy],[48+d*26,43+dy],[48+d*43,40+dy],[48+d*26,62],[48+d*12,61]]:[[48,48],[48+d*38,27+dy],[48+d*31,46+dy],[48+d*39,49+dy],[48+d*18,64]],wing);for(let k=0;k<3;k++)L(48+d*18,43+k*5,48+d*31,36+k*6,body,2);}E(48,54,12,21,body);E(48+sx*4,30,11,12,body);P([[44+sx*4,35],[55+sx*4,35],[48+sx*7,44]],'d5a95c');feet([41,55],78,'c79c57',4);eyes(48,29,5);};
 const beast=(body,mane,accent)=>{for(const x of[28,42,60,72]){L(x,60,x,77+(x%3?step:-step),body,6);E(x,79+(x%3?step:-step),6,3,accent);}E(50,56,29,17,body);E(43+sx*8,40,19,21,mane);E(43+sx*8,39,13,13,body);P([[29+sx*8,32],[31+sx*8,21],[39+sx*8,31]],body);P([[48+sx*8,29],[56+sx*8,20],[56+sx*8,36]],body);E(43+sx*8,48,11,7,accent);eyes(43,36,6);L(73,53,85,37,accent,3);L(85,37,78,25,accent,3);};
 switch(id){
 case 'snorlax':bear('375865','e3d3a0');break;
 case 'munchlax':bear('3a6370','e2d5a5',false);P([[34,42],[42,48],[32,57]],'d6c997');break;
 case 'mewtwo':{
 L(61,67,81,72,'95739f',9);L(81,72,85,48,'a387ad',8);L(85,48,75,39,'b4a0c0',6);feet([36,58],80,'d4ceda',8);E(47,60,15,18,'a69ab7','d4ceda');E(48,42,10,14,'c4becf');L(39,46,26,61,'d4ceda',6);L(57,46,65+(action==='Attack'?12:0),58,'d4ceda',6);E(24,61,5,5,'c9c5d5');E(67+(action==='Attack'?12:0),58,5,5,'c9c5d5');E(47+sx*3,24,13,12,'cbc6d6');P([[36,19],[35,9],[43,15]],'c9c5d5');P([[52,15],[61,9],[58,23]],'c9c5d5');eyes(47,23,6,'a282bf');break;}
 case 'regirock':case 'regice':case 'registeel':case 'regigigas':{
 const ice=id==='regice',steel=id==='registeel',giga=id==='regigigas',c=ice?'79bdd2':steel?'8f9d9d':giga?'ddd9b7':'a28c69',hi=ice?'b5e1e6':steel?'c6d0c8':giga?'f2ebcd':'cdb58e';feet([33,63],79,c,11);if(ice){P([[48,12],[65,30],[65,66],[49,76],[29,64],[31,30]],c);P([[48,12],[48,66],[31,30]],hi);}else{E(48,48,giga?25:23,29,c,hi);for(const d of[-1,1]){E(48+d*29,48+(d*step),10,22,c,hi);if(!steel)P([[48+d*24,24],[48+d*39,33],[48+d*35,44],[48+d*24,40]],giga?'637d4b':'cfa67d');}}
 if(!back){const dots=giga?[[0,0,'b7a95e'],[-5,5,'7d9bb8'],[5,5,'a36466']]:[[-7,-4,'e8c96b'],[0,-4,'e8c96b'],[7,-4,'e8c96b'],[0,3,'e8c96b'],[-7,10,'e8c96b'],[0,10,'e8c96b'],[7,10,'e8c96b']];for(const[x,y,col]of dots)p.rect(47+x+sx*2,34+y+bob,3,3,col);if(giga){for(const x of[29,63]){p.rect(x,44+bob,6,24,'b7a35e');p.rect(x+2,48+bob,2,4,'4b5550');p.rect(x+2,60+bob,2,4,'4b5550');}}}break;}
 case 'wo-chien':{
 E(47,69,33,13,'7c765a');for(let k=0;k<12;k++){const x=21+(k%4)*15,y=26+Math.floor(k/4)*14;P([[x-10,y+7],[x,y-8],[x+15,y+4],[x+5,y+16]],k%3?'626f47':'8d8755');L(x-4,y+7,x+6,y,'a0a16c');}L(25,63,21,40,'b3a574',4);L(36,63,35,41,'b3a574',4);if(!back){p.rect(18,39+bob,5,4,'c1ba82');p.rect(33,40+bob,5,4,'c1ba82');}break;}
 case 'chien-pao':{
 L(65,62,83,46,'b9dbdf',8);L(83,46,80,27,'d9eeea',6);feet([22,40,58,69],80,'d7e9e3',5);E(49,62,28,11,'bbd7d9','e9f0e3');E(29+sx*5,48,14,14,'d6e7e3');P([[18,40],[15,24],[27,38]],'a9c5d0');P([[32,37],[41,25],[41,44]],'a9c5d0');eyes(29,45,6,'a4c3c9');if(!back)for(const x of[21,34])P([[x,53],[x+4,53],[x+1,76]],'c5e1e5');break;}
 case 'zapdos':bird('e3c65c','d9b344',true);P([[43,27],[31,13],[44,17],[48,4],[54,20],[68,16],[57,31]],'e4c85c');break;
 case 'latios':case 'latias':{
 const c=id==='latios'?'5d8da9':'b46b70';for(const d of[-1,1])P([[48,43],[48+d*39,29+step],[48+d*27,60],[48+d*9,66]],c);E(48,54,12,22,c);E(48,37,10,17,'e6e9df');P([[40,29],[41,13],[47,28]],c);P([[50,28],[57,13],[56,33]],c);P([[42,63],[54,63],[48,72]],id==='latios'?'b66f76':'769ab6');eyes(48,32,5);break;}
 case 'rayquaza':{
 const pts=[[59,13],[75,26],[70,43],[48,48],[32,60],[40,76],[63,77],[78,66]];for(let k=0;k<pts.length-1;k++){L(...pts[k],...pts[k+1],'244a45',14);L(...pts[k],...pts[k+1],'559572',10);E(pts[k][0],pts[k][1],3,3,'bdb362');}E(55+sx*2,17,14,10,'5f9d77');P([[43,12],[30,7],[41,22]],'d1ba64');P([[58,9],[65,3],[68,17]],'c8b363');L(52,40,27,34,'5f9d77',5);L(27,34,19,41,'c6b770',4);eyes(54,14,6,'d5b166');break;}
 case 'palkia':case 'dialga':case 'groudon':{
 const pink=id==='palkia',red=id==='groudon',c=pink?'b99cae':red?'b55d4f':'4d778d',hi=pink?'e4d7d9':red?'d77c5d':'8db7c3';L(63,62,84,69,c,10);feet([31,64],80,c,10);E(49,56,23,23,c,hi);E(48,34,12,18,c,hi);E(48+sx*4,24,14,12,c,hi);P([[34,20],[35,7],[47,18]],hi);P([[53,18],[65,10],[61,30]],hi);if(!back){E(48,59,15,15,pink?'dcd0d2':red?'c5b9a0':'71959e');for(let y=51;y<72;y+=6)L(35,y,60,y,'4a505c');}for(const d of[-1,1]){E(48+d*24,47+d*step,9,17,c,hi);for(let k=0;k<3;k++)P([[48+d*20,62+k*3],[48+d*32,63+k*3],[48+d*22,66+k*3]],'e2d9bc');if(pink)E(48+d*22,39,5,5,'e8e0d4');else for(let y=31;y<60;y+=10)P([[48+d*17,y],[48+d*29,y-9],[48+d*23,y+9]],hi);}eyes(48,24,6,'e8c56c');break;}
 case 'giratina':{
 for(const d of[-1,1]){P([[48,39],[48+d*35,16],[48+d*39,48],[48+d*27,39],[48+d*30,66],[48+d*12,53]],'3b3b48');for(let k=0;k<3;k++){P([[48+d*(24+k*4),24+k*12],[48+d*(37+k*2),22+k*12],[48+d*(32+k*2),33+k*12]],'a85962');E(48+d*17,66+k*7,8,4,'a79b83');}}E(48,51,18,30,'bbb9aa');for(let y=40;y<74;y+=10){L(34,y,62,y,'555766',4);L(41,y+3,55,y+3,'b78861',2);}E(48,24,11,12,'b2a17a');P([[37,27],[31,9],[44,17]],'c9b17b');P([[52,17],[66,9],[59,29]],'c9b17b');eyes(48,23,5,'b06364');break;}
 case 'kyogre':{
 for(const d of[-1,1]){P([[48,41],[48+d*41,38+step],[48+d*37,68],[48+d*13,61]],'517f9f');L(48+d*18,47,48+d*35,51+step,'c68280',2);for(let k=0;k<3;k++)L(48+d*(25+k*5),59,48+d*(25+k*5),66,'d9e3df',2);}E(48,50,22,25,'426c8c','709bb0');E(48+sx*2,61,18,12,'d4dcd6');P([[40,30],[48,9],[54,29]],'548aa8');eyes(48,45,13,'d8c98d');L(30,54,40,61,'b66d79',2);L(56,61,66,54,'b66d79',2);break;}
 case 'entei':beast('92754d','a59b83','ded2b1');P([[26,25],[37,20],[41,11],[47,19],[62,22],[54,27]],'c8b36b');P([[27,44],[35,29],[41,38],[52,30],[58,45],[43,54]],'a45447');break;
 case 'suicune':beast('679ca9','817393','d5dfd5');P([[31,30],[40,10],[49,17],[57,12],[52,31]],'95c2ca');for(const d of[-1,1]){L(47+d*13,46,48+d*36,69,'dbe8dd',3);L(48+d*36,69,48+d*30,33,'dbe8dd',2);}break;
 case 'raikou':beast('c4a359','b0a4b4','ddd9b7');for(let k=0;k<4;k++)L(47+k*7,48,42+k*7,59,'3b3c44',3);P([[26,34],[25,20],[38,26]],'b7cbd0');if(!back)for(const x of[33,48])P([[x,45],[x+4,45],[x+1,59]],'ece5ca');break;
 case 'heatran':{
 feet([21,37,61,77],77,'867d70',8);E(48,55,28,23,'955e48','b07c53');for(const[x,y]of[[30,44],[62,42],[44,63]])E(x,y,7,5,'d7a56f');E(48,61,22,15,'8c8b7d','b1af97');E(27,48,6,6,'a3a38e');E(69,48,6,6,'a3a38e');eyes(48,56,12,'caa06d');L(36,67,60,67,'55534b');break;}
 case 'sandshrew':{
 L(62,66,78,71,'bda472',8);feet([34,59],79,'d5ba7b',7);E(48,56,21,24,'c8ad6f','e4cb8d');E(48+sx*4,34,16,17,'d8bc7a');P([[35,25],[32,14],[44,23]],'d9bf7c');P([[52,23],[64,15],[62,33]],'d9bf7c');if(!back)E(48,59,13,17,'e6d5a3');for(let y=44;y<75;y+=8)L(28,y,35,y+2,'8c7e58');eyes(48,32,8);break;}
 case 'cacnea':{
 feet([39,57],79,'618353',6);E(48,52,24,25,'68945c','88a568');L(25,53,14,43,'719b61',9);L(14,43,13,29,'719b61',7);L(69,51,82,60,'719b61',9);P([[34,29],[36,18],[43,23],[48,15],[53,23],[61,18],[63,29]],'ccac62');for(const[x,y]of[[30,40],[65,40],[29,62],[67,66],[47,70]])P([[x,y],[x-4,y-4],[x+3,y-2]],'355646');if(!back){for(const x of[39,54])p.rect(x+sx*3,45+bob,5,5,outline);for(let k=0;k<4;k++)p.rect(37+k*6,58+bob,4,3,outline);}break;}
 case 'trapinch':{
 feet([27,40,57,69],79,'b98d58',5);E(48,65,18,12,'d29b60');E(48+sx*4,43,27,24,'c88d54','e0ad6c');if(!back){P([[25,48],[39,53],[48,50],[58,54],[73,47],[65,63],[34,63]],'8d5c3f');eyes(48,33,15);}break;}
 case 'shroomish':{
 feet([36,60],79,'846e50',7);E(48,61,24,18,'c8bd8d','e2d6a7');E(48,47,27,22,'b6ad7f','d4c99b');for(const[x,y]of[[29,41],[58,31],[65,51],[39,33]])E(x,y,5,4,'718158');eyes(48,56,9);L(44,68,52,68,'7b7159');break;}
 case 'hoothoot':{
 E(48,56,23,25,'87694e','b59569');E(48,63,15,17,'cfb988');E(26,58-step,6,15,'74583f');E(70,58+step,6,15,'74583f');L(48,76,48,84,'af9467',4);L(40,84,56,84,'af9467',3);if(!back){for(const d of[-1,1]){E(48+d*10,42,10,12,'d4b77a');E(48+d*10,42,7,9,'a7664d');E(48+d*10+sx*2,42,3,6,'252a32');P([[48+d*3,32],[48+d*15,14],[48+d*17,37]],'3e3b37');}P([[44,54],[52,54],[48,61]],'bda56f');}break;}
 case 'ursaring':bear('8b7152','bca77d');if(!back){E(48,58,13,13,'d1bc8c');E(48,58,9,9,'8b7152');eyes(48,30,8);}break;
 case 'metagross':{
 for(const[x,y]of[[20,52],[75,52],[24,76],[72,76]]){P([[x-6,y-8],[x+9,y-10],[x+8,y+6],[x-9,y+8]],'4a7086');for(let k=0;k<3;k++)P([[x-6+k*5,y+3],[x-5+k*5,y+12],[x-2+k*5,y+4]],'d1d0b7');}E(48,48,30,22,'527e92','80a2ac');if(!back){L(31,39,62,62,'c1c7be',6);L(62,39,31,62,'c1c7be',6);eyes(48,47,18,'bd776c');}break;}
 case 'snorunt':{
 feet([38,59],80,'5b6665',6);P([[48,17],[75,74],[66,82],[27,82],[21,74]],'d1b36b');P([[48,27],[65,73],[32,73]],'3e4850');L(48,20,26,76,'ead28e',3);L(48,20,72,76,'ab8751',3);for(const[x,y]of[[35,63],[58,63],[46,76]])p.rect(x,y+bob,4,4,'ab8c55');eyes(48,54,7,'8bc2c7');if(!back)for(let x=38;x<60;x+=5)P([[x,68],[x+3,68],[x+1,72]],'e2e7d8');break;}
 case 'swinub':{
 feet([27,64],78,'6c5545',5);E(48,61,28,18,'9c7c58','b79a72');for(let k=0;k<5;k++){L(29+k*8,47,27+k*8,72,'725c44',3);}E(42+sx*8,70,11,7,'bf9c8e');if(!back){L(29+sx*5,61,35+sx*5,61,outline);L(53+sx*5,61,59+sx*5,61,outline);p.rect(36+sx*8,69+bob,2,3,'6b514d');p.rect(44+sx*8,69+bob,2,3,'6b514d');}break;}
 case 'magnemite':{
 for(const d of[-1,1]){const x=48+d*24;L(x,46,x+d*12,46,'8398a1',7);L(x+d*12,46,x+d*12,33,'b3c7c9',6);L(x+d*12,46,x+d*12,59,'b3c7c9',6);p.rect(x+d*12-2,31+bob,6,7,d===-1?'a7686c':'668fb3');p.rect(x+d*12-2,56+bob,6,7,d===-1?'668fb3':'a7686c');}E(48,46,17,17,'8aa5b0','c0d2d0');L(48,27,48,19,'748a92',4);p.rect(41,17+bob,14,5,'a4b8b9');L(43,19,53,19,'41515f');if(!back){E(48+sx*4,45,9,9,'edead7');E(48+sx*6,45,3,4,'253440');}break;}
 case 'krabby':{
 for(const d of[-1,1])for(let k=0;k<3;k++){L(48+d*14,63,48+d*(27+k*3),66+k*5,'bf8054',3);L(48+d*(27+k*3),66+k*5,48+d*(31+k*2),73+k*4,'dfac71',2);}E(48,62,21,14,'bd784e','db9b60');if(!back)E(48,68,19,7,'d7c293');for(const d of[-1,1]){L(48+d*19,55,48+d*29,39+d*step,'cb8758',4);E(48+d*30,32+d*step,11,12,'d08c59','e4b477');P([[48+d*30,29+d*step],[48+d*39,19+d*step],[48+d*38,31+d*step]],'c08253');L(48+d*8,52,48+d*9,40,'d5ad74',3);}eyes(48,39,10);break;}
 case 'wingull':bird('e4e9df','d9e3db');for(const d of[-1,1])L(48+d*26,39+step,48+d*29,51,'759caf',5);P([[44,37],[61,35],[48,44]],'d4af69');break;
 default:throw Error(`No authored design for ${id}`);
 }
 return p;
}
for(const id of originalIds){
 const current=manifest.species[id],prev=current.restrictedSource?{...current.restrictedSource,speciesId:id,nationalId:Object.keys(tracker).find(k=>tracker[k].name.toLowerCase().replaceAll(' ','-')===id)}:current,candidates=[];function scan(v,path){if(!v)return;candidates.push({path,name:v.name,spriteCredit:v.sprite_credit,files:Object.keys(v.sprite_files??{}).length});for(const[k,s]of Object.entries(v.subgroups??{}))scan(s,path+'/'+k);}scan(tracker[prev.nationalId],prev.nationalId);
 audit.push({id,previousStatus:prev.status,candidates,decision:'New original pixel drawing. Standard source restricted; shiny/mega/regional/recolors rejected. No official pixels copied or traced.'});
 const dir=`pokemon/${id}/`;await mkdir(new URL(dir,out),{recursive:true});const sheet=new Pixel(96*16,96*8),animations={};
 for(const [ai,name]of ['Idle','Walk','Attack','Hurt'].entries()){
  const frames=[];for(let d=0;d<8;d++)for(let f=0;f<4;f++){const image=creature(id,d,f,name);sheet.blit(image,(ai*4+f)*96,d*96);let x=96,y=96,right=0,bottom=0;for(let yy=0;yy<96;yy++)for(let xx=0;xx<96;xx++)if(image.png.data[(yy*96+xx)*4+3]){x=Math.min(x,xx);y=Math.min(y,yy);right=Math.max(right,xx+1);bottom=Math.max(bottom,yy+1);}frames.push({x:(ai*4+f)*96,y:d*96,w:96,h:96,ms:name==='Walk'?110:name==='Idle'?210:100,anchor:[.5,84/96],body:[48,55],head:[48,30],bounds:{x,y,right,bottom}});}
  animations[name]={image:dir+'original.png',frameWidth:96,frameHeight:96,directions:8,framesPerDirection:4,frames};
 }
 const portrait=creature(id,7,0,'Idle');await writeFile(new URL(dir+'portrait.png',out),portrait.buffer());await writeFile(new URL(dir+'original.png',out),sheet.buffer());await writeFile(new URL(dir+'animations.json',out),JSON.stringify({directions:['down','down-left','left','up-left','up','up-right','right','down-right'],sourceFrameRate:60,animations}));
 manifest.species[id]={speciesId:id,status:'original',coverage:'animated original fan interpretation',source:'Pok original',form:id==='giratina'?'Altered':'standard',author:'Pok / Codex',permission:'Original drawings, CC BY-NC 4.0 for the new pixel artwork only; character names/designs belong to their respective owners. No official sprite pixels used.',portrait:dir+'portrait.png',fallback:dir+'portrait.png',metadata:dir+'animations.json',animations:Object.fromEntries(Object.keys(animations).map(n=>[n,dir+'original.png'])),credits:[{name:'Pok / Codex',contact:''}],files:[dir+'portrait.png',dir+'original.png',dir+'animations.json'],restrictedSource:{status:prev.status,source:prev.source,url:prev.url,reason:prev.reason},generator:'tools/create-species-art.mjs'};
 console.log(id,'original');
}
await writeFile(new URL('manifest.json',out),JSON.stringify(manifest));await writeFile(new URL('docs/ASSET-AUDIT.json',root),JSON.stringify({revision:manifest.source.SpriteCollab,originals:audit,licensedAlternatives:[{id:'articuno',path:'0144/0003',permission:'CC_BY-NC_4 in credits.txt'},{id:'moltres',path:'0146/0003',permission:'PMDCollab_2 in credits.txt and repository README non-commercial redistribution grant'},{id:'ting-lu',path:'1003/0001',permission:'CC_BY-NC_4 in credits.txt; Temp standard-form submission'}]},null,2));
