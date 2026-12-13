import {mkdir,writeFile,readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),cache=new URL('.cache/pmd/',root);
await mkdir(cache,{recursive:true});
const revisions=JSON.parse(await readFile(new URL('tools/data/pmd-sources.json',root),'utf8'));
async function fetchCached(url,path){const file=new URL(path,cache);try{return await readFile(file,'utf8')}catch{}const r=await fetch(url,{signal:AbortSignal.timeout(30000),headers:{'User-Agent':'Pok-asset-importer'}});if(!r.ok)throw Error(`${r.status}: ${url}`);const data=await r.text();await writeFile(file,data);return data}
for(const repo of ['SpriteCollab','RawAsset']){const sha=revisions[repo];await writeFile(new URL(`${repo}-revision.json`,cache),JSON.stringify({repo,sha}));if(repo==='SpriteCollab'){for(const path of ['LICENSE.md','README.md','tracker.json','credit_names.txt'])await fetchCached(`https://raw.githubusercontent.com/PMDCollab/${repo}/${sha}/${path}`,path==='tracker.json'||path==='credit_names.txt'?path:`${repo}-${path}`)}else await fetchCached(`https://api.github.com/repos/PMDCollab/RawAsset/git/trees/${sha}`,'RawAsset-root.json');console.log(`${repo}: ${sha}`)}
