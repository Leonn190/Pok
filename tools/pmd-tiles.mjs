import {readFile,writeFile} from 'node:fs/promises';
const {sha}=JSON.parse(await readFile('.cache/pmd/RawAsset-revision.json','utf8'));
const get=async path=>{const r=await fetch(`https://api.github.com/repos/PMDCollab/RawAsset/git/trees/${path}`,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'Pok-asset-importer'}});if(!r.ok)throw Error(String(r.status));return r.json()};
const root=await get(sha);await writeFile('.cache/pmd/RawAsset-root.json',JSON.stringify(root));console.log('Root',root.tree.map(t=>t.path));
for(const dir of root.tree.filter(t=>['Tile','TileDtef'].includes(t.path))){const tree=await get(`${dir.sha}?recursive=1`);await writeFile(`.cache/pmd/${dir.path}-tree.json`,JSON.stringify(tree));console.log(dir.path,tree.tree.length,'truncated',tree.truncated);console.log(tree.tree.filter(t=>t.type==='blob'&&(/(credit|license|readme)/i.test(t.path)||/(snow|ice|beach|forest|desert|haunt|steel|metal)/i.test(t.path))).slice(0,100).map(t=>t.path));}
