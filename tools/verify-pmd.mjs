import {readFile,access,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),assets=new URL('public/assets/',root);
const manifest=JSON.parse(await readFile(new URL('manifest.json',assets)));
const errors=[],forms=[],unavailable=new Set(manifest.spriteImport?.missing??[]);
for(const [id,e] of Object.entries(manifest.species)){
 if((e.source!=='SpriteCollab'||e.generator)&&!unavailable.has(id))errors.push(`${id}: not imported PMD`);
 const meta=JSON.parse(await readFile(new URL(e.metadata,assets)));
 for(const name of ['Idle','Walk','Attack','Hurt'])if(!meta.animations[name])errors.push(`${id}: missing ${name}`);
 for(const file of new Set([e.portrait,e.fallback,e.metadata,...Object.values(e.animations)]))try{await access(new URL(file,assets));}catch{errors.push(`${id}: missing ${file}`);}
 for(const [name,a]of Object.entries(meta.animations))if(!a.frames.length||a.frames.some(f=>!Number.isFinite(f.ms)||f.ms<=0||f.anchor.some(n=>!Number.isFinite(n))))errors.push(`${id}: invalid ${name}`);
 forms.push({id,source:e.source,sourcePath:e.sourcePath,animations:Object.keys(meta.animations).length});
}
const report={forms:forms.length,imported:forms.filter(e=>e.source==='SpriteCollab').length,unavailable:[...unavailable],errors,source:'SpriteCollab master archive',species:forms};
await writeFile(new URL('docs/ASSET-AUDIT.json',root),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
if(errors.length)process.exitCode=1;
