// Sprite importer; --archive installs the user-downloaded master archive.
// node tools/import-pmd.mjs (retains public fallbacks where PMD is local-only)
// node tools/import-pmd.mjs --serve-local  (existing Vite, local sprites overlay)
import {readFile,writeFile,mkdir,access,unlink,copyFile} from 'node:fs/promises';
import {XMLParser} from 'fast-xml-parser';
import {PNG} from 'pngjs';
const root=new URL('../',import.meta.url),published=new URL('public/assets/',root),privateAssets=new URL('.cache/pmd-local/assets/',root);
const archiveMode=process.argv.includes('--archive');
const revision=archiveMode?(await readFile(new URL('.cache/pmd-master/revision.txt',root),'utf8')).trim():process.env.POK_PMD_REVISION??'1ba5fbb107f61b1b099915313bea08bbf5a04957';
if(!archiveMode&&!/^[a-f0-9]{40}$/.test(revision))throw Error('Use a fixed, full SpriteCollab revision.');
const cache=new URL(`.cache/pmd/SpriteCollab/${revision}/`,root),exists=p=>access(p).then(()=>true,()=>false);
const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
const save=async(path,data)=>{await mkdir(new URL('./',path),{recursive:true});await writeFile(path,data);};
async function download(path){if(archiveMode)return readFile(new URL('.cache/pmd-master/'+path,root));const file=new URL(path,cache);if(await exists(file))return readFile(file);let error;for(let i=0;i<2;i++)try{const r=await fetch(`https://raw.githubusercontent.com/PMDCollab/SpriteCollab/${revision}/${path}`,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(`HTTP ${r.status}: ${path}`);const bytes=Buffer.from(await r.arrayBuffer());await save(file,bytes);return bytes;}catch(e){error=e;if(String(e).includes('404'))break;}throw error;}
if(process.argv.includes('--serve-local')){
 if(!await exists(new URL('manifest.json',privateAssets)))throw Error('Import local sprites first.');
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url');
 const server=await createServer({root:fileURLToPath(root),server:{host:'127.0.0.1',port:5173,strictPort:true},plugins:[{name:'local-pmd-sprites',configureServer(server){server.middlewares.use(async(req,res,next)=>{try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/Pok\//,'/');if(!/^\/assets\/(manifest\.json|pokemon\/[a-z0-9-]+\/[A-Za-z0-9_.-]+)$/.test(path))return next();const file=new URL(path.slice('/assets/'.length),privateAssets);if(!await exists(file))return next();res.setHeader('Content-Type',path.endsWith('.json')?'application/json':path.endsWith('.png')?'image/png':'text/plain; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(await readFile(file));}catch(e){next(e);}});}}]});
 await server.listen();server.printUrls();await new Promise(()=>{});
}
const policy=process.argv.find(a=>a.startsWith('--public-policy='))?.split('=')[1]??'keep';
if(policy!=='keep')throw Error('Only the non-destructive public fallback policy is implemented.');
const manifest=JSON.parse(await readFile(new URL('manifest.json',published),'utf8')),local=structuredClone(manifest);
const localManifestPath=new URL('manifest.json',privateAssets);
if(await exists(localManifestPath)){const previousLocal=JSON.parse(await readFile(localManifestPath,'utf8'));for(const[id,e]of Object.entries(previousLocal.species??{}))if(e.source==='SpriteCollab'&&e.publication==='local-only')local.species[id]=e;}
// Preserve previously reviewed, exact source grants. A repository license tag
// alone is not independent permission from an original game's rightsholder.
const verifiedSources=new Set(Object.values(manifest.species).filter(e=>e.status==='licensed').map(e=>`${e.commit}:${e.sourcePath}`));
const tracker=JSON.parse((await download('tracker.json')).toString()),names=(await download('credit_names.txt')).toString();
const credits=Object.fromEntries(names.split(/\r?\n/).slice(1).filter(Boolean).map(l=>{const[name,id,contact]=l.split('\t');return[id,{name,contact}];}));
await download('README.md');await download('LICENSE.md');
const parser=new XMLParser({ignoreAttributes:false,processEntities:false}),failures=[],report=[];
const granted=new Set(['CC_BY-NC_4','PMDCollab_2']);
function creditRows(text){return text.split(/\r?\n/).filter(Boolean).map(line=>{const[date,author,status,license,animations='']=line.split('\t');return{date,author,status,license,animations:animations.split(',').map(s=>s.trim())};});}
// Publication is determined AFTER downloading, from per-resource permission evidence.
function permission(rows,animation){const latest=new Map();for(const r of rows.filter(r=>r.status==='CUR'&&(r.animations.includes(animation)||r.animations.includes('All'))).sort((a,b)=>a.date.localeCompare(b.date)))latest.set(r.author,r);return latest.size>0&&[...latest.values()].every(r=>granted.has(r.license));}
function resolve(entry,path){if(Object.hasOwn(entry.sprite_files??{},'Walk'))return{entry,path};for(const[k,v]of Object.entries(entry.subgroups??{})){if(!/^(|normal|standard|altered|average|temp)$/i.test(v.name))continue;try{return resolve(v,`${path}/${k}`);}catch{}}if(Object.keys(entry.sprite_files??{}).length)return{entry,path};throw Error('No standard PMD sprite available in tracker.');}
// Some source PNGs contain bytes after IEND; retain originals and decode only the PNG stream.
function decodePNG(bytes){let end=8;while(end+12<=bytes.length){const length=bytes.readUInt32BE(end),type=bytes.toString('ascii',end+4,end+8);end+=length+12;if(type==='IEND')return PNG.sync.read(bytes.subarray(0,end));}return PNG.sync.read(bytes);}
function marker(image,x,y,w,h,test){for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const i=((y+yy)*image.width+x+xx)*4;if(image.data[i+3]&&test(image.data[i],image.data[i+1],image.data[i+2]))return[xx,yy];}return null;}
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
const portraits=[];
async function importPortraitOnly(id){
 const found=Object.entries(tracker).find(([,e])=>slug(e.name)===id);if(!found||!Object.hasOwn(found[1].portrait_files??{},'Normal'))return;
 const path=`portrait/${found[0]}`,log=await download(`${path}/credits.txt`),bytes=await download(`${path}/Normal.png`),rows=creditRows(log.toString()),authors=[...new Set(rows.map(r=>r.author))];
 const confirmed=permission(rows,'Normal')&&authors.every(a=>/^<@!?[0-9]+>$/.test(a)),folder=`pokemon/${id}/`,portrait=folder+'pmd-portrait.png',creditFile=folder+'portrait-pmd-credits.txt';
 await save(new URL(portrait,privateAssets),bytes);await save(new URL(creditFile,privateAssets),log);
 const evidence={source:'SpriteCollab',commit:revision,sourcePath:path+'/Normal.png',permission:confirmed?'CC BY-NC 4.0; latest per-author grant in original credits':'Redistribution not independently confirmed; local only',credits:authors.map(a=>credits[a]??{name:a,contact:''})};
 local.species[id]={...local.species[id],portrait,fallback:portrait,portraitSource:evidence};
 if(confirmed){await save(new URL(portrait,published),bytes);await save(new URL(creditFile,published),log);const old=manifest.species[id];manifest.species[id]={...old,portrait,fallback:portrait,portraitSource:evidence,credits:[...new Map([...old.credits,...evidence.credits].map(c=>[c.name,c])).values()],files:[...new Set([...(old.files??[]).filter(f=>f!==folder+'portrait.png'),portrait,creditFile])]};await unlink(new URL(folder+'portrait.png',published)).catch(e=>{if(e.code!=='ENOENT')throw e;});}
 portraits.push({id,status:confirmed?'published':'local-only',...evidence});
}
async function importSpecies(id){const previous=manifest.species[id],folder=`pokemon/${id}/`;try{
 const found=Object.entries(tracker).find(([,e])=>slug(e.name)===id);if(!found)throw Error('Species absent from tracker.');
 const {entry,path}=resolve(found[1],found[0]),source=`sprite/${path}`,xml=await download(`${source}/AnimData.xml`),rawCredits=await download(`${source}/credits.txt`),rows=creditRows(rawCredits.toString()),doc=parser.parse(xml.toString()).AnimData;
 const definitions=[doc.Anims.Anim].flat(),byName=Object.fromEntries(definitions.map(a=>[a.Name,a])),loaded=new Map(),normalized={directions:['down','down-left','left','up-left','up','up-right','right','down-right'],sourceFrameRate:60,animations:{}};
 const files=new Set(),permissions={},record={speciesId:id,form:entry.name||'standard',nationalId:found[0],source:'SpriteCollab',commit:revision,sourcePath:source,url:`https://github.com/PMDCollab/SpriteCollab/tree/${revision}/${source}`,status:'restricted',permission:archiveMode?'Original SpriteCollab credits preserved in credits.txt.':'Source permissions preserved per resource; unconfirmed resources remain local only.',credits:[],animations:{},metadata:folder+'animations.json',portrait:folder+'portrait.png',fallback:folder+'portrait.png',body:folder+'body.png',files:[],resourcePermissions:permissions};
 const put=async(name,bytes)=>{await save(new URL(folder+name,privateAssets),bytes);files.add(folder+name);};
 await put('AnimData.xml',xml);await put('credits.txt',rawCredits);
 const ids=[entry.sprite_credit?.primary,...(entry.sprite_credit?.secondary??[]),...rows.map(r=>r.author)].filter(Boolean);record.credits=[...new Set(ids)].map(id=>credits[id]??{name:id,contact:''});
 function actual(name,seen=new Set()){if(seen.has(name))throw Error(`Animation alias cycle: ${name}`);seen.add(name);const a=byName[name];if(!a)throw Error(`Missing animation: ${name}`);return a.CopyOf?actual(String(a.CopyOf),seen):a;}
 async function load(name){const def=actual(name),key=def.Name;if(!/^[A-Za-z0-9_-]+$/.test(key))throw Error('Unsafe animation filename.');if(loaded.has(key))return loaded.get(key);const resources=await Promise.all(['Anim','Offsets','Shadow'].map(s=>download(`${source}/${key}-${s}.png`))),[image,offsets,shadow]=resources.map(decodePNG);
  const w=Number(def.FrameWidth),h=Number(def.FrameHeight),durations=[def.Durations.Duration].flat().map(Number),directions=image.height/h;
  if(![1,8].includes(directions)||image.width/w<durations.length)throw Error(`Invalid PMD sheet: ${id}/${name}`);
  const frames=[];for(let dir=0;dir<directions;dir++)for(let f=0;f<durations.length;f++){const x=f*w,y=dir*h,feet=marker(shadow,x,y,w,h,(r,g,b)=>r===255&&g===255&&b===255)??[w/2,h/2],body=marker(offsets,x,y,w,h,(r,g,b)=>r===0&&g===255&&b===0)??feet,head=marker(offsets,x,y,w,h,(r,g,b)=>r===0&&g===0&&b===0)??body,bounds={x:w,y:h,right:0,bottom:0};for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(image.data[((y+yy)*image.width+x+xx)*4+3]){bounds.x=Math.min(bounds.x,xx);bounds.y=Math.min(bounds.y,yy);bounds.right=Math.max(bounds.right,xx+1);bounds.bottom=Math.max(bounds.bottom,yy+1);}frames.push({x,y,w,h,ms:durations[f]*1000/60,anchor:[feet[0]/w,feet[1]/h],body,head,bounds});}
  await put(`${key}.png`,resources[0]);await put(`${key}-Offsets.png`,resources[1]);await put(`${key}-Shadow.png`,resources[2]);
  const a={image:folder+`${key}.png`,frameWidth:w,frameHeight:h,directions,framesPerDirection:durations.length,frames,hitFrame:def.HitFrame??null,returnFrame:def.ReturnFrame??null};loaded.set(key,a);return a;
 }
 // Preserve every original animation/alias, timing, offsets, shadows and source XML.
 for(const name of Object.keys(byName)){const a=await load(name);normalized.animations[name]=byName[name].CopyOf?{...a,alias:String(byName[name].CopyOf)}:a;record.animations[name]=a.image;permissions[name]={confirmed:verifiedSources.has(`${revision}:${source}`)&&permission(rows,actual(name).Name),declaredLicense:permission(rows,actual(name).Name),sourceLicenseRows:rows.filter(r=>r.animations.includes(actual(name).Name))};}
 for(const name of ['Idle','Walk','Attack','Hurt'])if(!normalized.animations[name]){const a=normalized.animations.Idle??normalized.animations.Walk;if(a){normalized.animations[name]={...a,alias:'Idle/Walk fallback'};record.animations[name]=a.image;permissions[name]={confirmed:false,reason:'Original animation unavailable.'};}}
 const reference=normalized.animations.Idle??normalized.animations.Walk;if(!reference)throw Error('No Idle/Walk reference.');
 const frames=[normalized.animations.Idle,normalized.animations.Walk].filter(Boolean).flatMap(a=>a.frames.filter((f,i)=>[0,1,7].includes(Math.floor(i/a.framesPerDirection))&&f.bounds.bottom>f.bounds.y&&f.bounds.right>f.bounds.x));
 const h=median(frames.map(f=>f.bounds.bottom-f.bounds.y)),w=median(frames.map(f=>f.bounds.right-f.bounds.x)),prior=previous.visualProfile,scale=Math.min(prior.targetBodyHeight/h,prior.maxBodyWidth/w);
 const profile={...prior,scale,reference:{height:h,width:w,method:'median alpha bounds of original PMD front/diagonal Idle/Walk; no padding or attack frames'},anchor:'Original PMD Shadow/Offsets markers, per frame',actualBodyHeight:h*scale,actualBodyWidth:w*scale,widthLimited:h*scale<prior.targetBodyHeight*.99};record.visualProfile=profile;normalized.visualProfile=profile;
 const referenceFrame=reference.frames[(reference.directions===8?7:0)*reference.framesPerDirection],sourceImage=PNG.sync.read(await readFile(new URL(reference.image,privateAssets))),b=referenceFrame.bounds,body=new PNG({width:b.right-b.x,height:b.bottom-b.y});PNG.bitblt(sourceImage,body,referenceFrame.x+b.x,referenceFrame.y+b.y,body.width,body.height,0,0);await put('body.png',PNG.sync.write(body));
 let portraitAllowed=false;try{if(!Object.hasOwn(entry.portrait_files??{},'Normal'))throw Error('No portrait.');const portraitLog=await download(`portrait/${path}/credits.txt`),portrait=await download(`portrait/${path}/Normal.png`),pr=creditRows(portraitLog.toString());portraitAllowed=permission(pr,'Normal');await put('portrait-credits.txt',portraitLog);await put('Normal.png',portrait);await put('portrait.png',portrait);}catch{await put('portrait.png',PNG.sync.write(body));}
 const core=['Idle','Walk','Attack','Hurt','Shoot','Charge'].filter(n=>normalized.animations[n]),publishable=archiveMode||core.every(n=>permissions[n]?.confirmed);
 record.status=archiveMode?'restricted':publishable?'licensed':'restricted';record.publication=archiveMode?'archive-import':publishable?'authorized':'local-only';record.coverage='Original PMD sheets and animation metadata; no procedural replacement.';record.files=[...files,record.metadata];await put('animations.json',JSON.stringify(normalized));local.species[id]=record;
 if(publishable){
  const approved=new Set(core.flatMap(n=>{const key=actual(n).Name;return[folder+`${key}.png`,folder+`${key}-Offsets.png`,folder+`${key}-Shadow.png`];}));
  // Publish only animations with confirmed grants; keep any other poses private.
  const publicMeta=structuredClone(normalized);for(const name of Object.keys(publicMeta.animations))if(!archiveMode&&!permissions[name]?.confirmed){delete publicMeta.animations[name];}
  const pubRecord=structuredClone(record);pubRecord.animations=Object.fromEntries(Object.entries(record.animations).filter(([n])=>publicMeta.animations[n]));
  for(const name of Object.keys(publicMeta.animations)){const key=actual(name).Name;for(const suffix of['.png','-Offsets.png','-Shadow.png'])approved.add(folder+key+suffix);}
  for(const f of[folder+'AnimData.xml',folder+'credits.txt',folder+'body.png'])approved.add(f);
  pubRecord.portrait=folder+'body.png';pubRecord.fallback=pubRecord.portrait;if(portraitAllowed){for(const f of['portrait.png','Normal.png','portrait-credits.txt'])approved.add(folder+f);pubRecord.portrait=folder+'portrait.png';pubRecord.fallback=pubRecord.portrait;}
  for(const f of approved)await save(new URL(f,published),await readFile(new URL(f,privateAssets)));await save(new URL(record.metadata,published),JSON.stringify(publicMeta));pubRecord.files=[...approved,record.metadata];manifest.species[id]=pubRecord;
  for(const f of[folder+'original.png',folder+'portrait.png'])if(!approved.has(f)&&!pubRecord.files.includes(f))await unlink(new URL(f,published)).catch(e=>{if(e.code!=='ENOENT')throw e;});
 }else manifest.species[id]={...previous,localPMD:{status:'local-only',commit:revision,sourcePath:source,reason:'One or more required source animation grants remain unconfirmed.',metadata:`.cache/pmd-local/assets/${record.metadata}`}};
 report.push({id,status:publishable?'published':'local-only',source,animations:Object.keys(byName).length,scale,profile,credits:record.credits});console.log(id,archiveMode?'archive-import':publishable?'authorized':'local-only',Object.keys(byName).length+' animations');
 }catch(e){failures.push({id,reason:String(e)});try{await importPortraitOnly(id);}catch(p){failures.push({id,resource:'portrait',reason:String(p)});}console.log(id,'unavailable:',String(e));}}
const selected=process.env.POK_ONLY?process.env.POK_ONLY.split(','):archiveMode?Object.keys(manifest.species):Object.values(manifest.species).filter(e=>e.status==='original'||e.localPMD).map(e=>e.speciesId);
for(const id of selected)if(!/^[a-z0-9-]+$/.test(id)||!manifest.species[id])throw Error(`Invalid species: ${id}`);
let next=0;await Promise.all(Array.from({length:4},async()=>{while(next<selected.length)await importSpecies(selected[next++]);}));
// All unconfirmed pixels and private manifests stay beneath the already ignored .cache/.
if(archiveMode){manifest.source.SpriteCollab=revision;local.source.SpriteCollab=revision;}
local.spriteImport={revision,report,portraits,failures};await save(new URL('manifest.json',privateAssets),JSON.stringify(local));
await save(new URL('.cache/pmd-local/import-report.json',root),JSON.stringify({revision,policy,report,portraits,failures},null,2));
manifest.spriteImport={revision,source:'SpriteCollab',localOnly:report.filter(r=>r.status==='local-only').map(r=>r.id),missing:failures.map(e=>e.id),publicationPolicy:policy};
await writeFile(new URL('manifest.json',published),JSON.stringify(manifest));
const creditPath=new URL('CREDITS.md',published),existingCredits=(await readFile(creditPath,'utf8')).split('\n<!-- PMD-LOCAL-IMPORT -->')[0];
await writeFile(creditPath,existingCredits+'\n<!-- PMD-LOCAL-IMPORT -->\n\n## Importação PMD local\n\n'+`Revisão ${revision}. Sprites sem permissão confirmada ficam somente no cache local ignorado; não integram o Pages. Os sprites públicos anteriores continuam como fallback nesses casos.\n`+portraits.map(p=>`- Retrato **${p.id}**: ${p.status}; ${p.credits.map(c=>c.name).join(', ')}; ${p.permission}. https://github.com/PMDCollab/SpriteCollab/blob/${revision}/${p.sourcePath}`).join('\n')+'\n');
console.log(JSON.stringify({downloaded:report.length,published:report.filter(r=>r.status==='published').length,localOnly:report.filter(r=>r.status==='local-only').length,portraits:portraits.map(p=>({id:p.id,status:p.status})),missing:failures}));
