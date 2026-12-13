import {mkdir,writeFile,readFile} from 'node:fs/promises';
await mkdir('.cache/pmd',{recursive:true});
async function get(url,json=false){const r=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'Pok-asset-importer'}});if(!r.ok)throw Error(`${r.status}: ${url}`);return json?r.json():r.text()}
for(const repo of ['SpriteCollab','RawAsset']){
 let sha;try{sha=JSON.parse(await readFile(`.cache/pmd/${repo}-revision.json`,'utf8')).sha}catch{sha=(await get(`https://api.github.com/repos/PMDCollab/${repo}/commits/HEAD`,true)).sha;await writeFile(`.cache/pmd/${repo}-revision.json`,JSON.stringify({repo,sha}))}
 let tree;try{tree=JSON.parse(await readFile(`.cache/pmd/${repo}-tree.json`,'utf8'))}catch{tree=await get(`https://api.github.com/repos/PMDCollab/${repo}/git/trees/${sha}?recursive=1`,true);await writeFile(`.cache/pmd/${repo}-tree.json`,JSON.stringify(tree))}
 console.log(repo,sha,'tree truncated',tree.truncated);
 const licenses=tree.tree.filter(t=>t.type==='blob'&&/(license|credit|readme)/i.test(t.path)&&t.path.split('/').length<3);
 for(const file of licenses.filter(t=>/(license|readme)/i.test(t.path)).slice(0,5)){const data=await get(`https://raw.githubusercontent.com/PMDCollab/${repo}/${sha}/${file.path}`);await writeFile(`.cache/pmd/${repo}-${file.path.replaceAll('/','_')}`,data);console.log(file.path,data.slice(0,repo==='RawAsset'?10000:200))}
 if(repo==='SpriteCollab'){await writeFile('.cache/pmd/tracker.json',await get(`https://raw.githubusercontent.com/PMDCollab/${repo}/${sha}/tracker.json`));await writeFile('.cache/pmd/credit_names.txt',await get(`https://raw.githubusercontent.com/PMDCollab/${repo}/${sha}/credit_names.txt`));const tracker=JSON.parse(await readFile('.cache/pmd/tracker.json','utf8')),entry=Object.entries(tracker).find(([,e])=>e.name==='Froakie');console.log('Tracker Froakie',JSON.stringify(entry).slice(0,5500));if(entry){const path=`sprite/${entry[0]}/AnimData.xml`,xml=await get(`https://raw.githubusercontent.com/PMDCollab/${repo}/${sha}/${path}`);await writeFile('.cache/pmd/sample.xml',xml);console.log('AnimData',xml.slice(0,3500))}}
 else console.log('Tile samples',tree.tree.filter(t=>/^(Tile|TileDtef)\//.test(t.path)).slice(0,65).map(t=>t.path));
}
