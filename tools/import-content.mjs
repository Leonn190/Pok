// Reproduz somente tabelas de conteúdo; não executa o jogo nem valida por testes.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const text=await readFile(new URL('../docs/GDD.md',import.meta.url),'utf8');
const sections=(a,b)=>text.slice(text.indexOf(a),text.indexOf(b));
const rows=s=>s.split('\n').filter(l=>l.startsWith('|')&&!/^\|[- ]+\|/.test(l)).map(l=>l.split('|').slice(1,-1).map(v=>v.trim()));
const id=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const types={Normal:'normal',Fogo:'fire','Água':'water','Elétrico':'electric',Grama:'grass',Gelo:'ice',Lutador:'fighting',Veneno:'poison',Terra:'ground',Voador:'flying','Psíquico':'psychic',Inseto:'bug',Pedra:'rock',Fantasma:'ghost','Dragão':'dragon',Sombrio:'dark','Aço':'steel',Fada:'fairy'};
const keys=['Atk','SpA','Vida','Def','SpD','Vel','HVl','Vamp','Per','Reg','Ene','ERe','Amp','Dur','AS','Ten'];
const zero=()=>Object.fromEntries(keys.map(k=>[k,0]));
const number=s=>Number(s.replace(',','.'));
const result=[];
const roles=['AHP AAM HHL VAM','SSP SSE VSS SHH','VVD VDR VVM VDL','VSL VAL VDR SLE','SSM SHP SSE VSM','AAH AHL VAM ADP','VVV VDR VVD VRR','AHH AAP AML VAM','SSP SSE SHH VSS','VSR VSD VSE SSR'];
const heroRows=rows(sections('### 25.1','### 25.2')).filter(r=>!r[0].startsWith('Linha'));
for(const row of heroRows.filter(r=>r[0].includes(' / '))){const [line,t]=row[0].split(' / '),forms=line.split('→').map(id),name=line.split('→').at(-1),[size,mass]=row[1].split('/'),stats=zero(),growth=zero();['Vida','Atk','SpA','Def','SpD','Vel','Reg','Ene','ERe'].forEach((k,i)=>{[stats[k],growth[k]]=row[i+2].split('/').map(number)});const extra=heroRows.find(r=>r[0]===name);['HVl','Vamp','Per','Amp','Dur','AS','Ten'].forEach((k,i)=>{[stats[k],growth[k]]=extra[i+1].split('/').map(number);if(['Vamp','Amp','Dur','AS','Ten'].includes(k)){stats[k]/=100;growth[k]/=100}});const profile=roles[result.length];result.push({id:id(name),name,forms,types:t.split(',').map(s=>types[s.trim()]),size,mass:number(mass),stats,growth,attacks:['fireball','firejet','firebeam','firedash','fireorbs'],passive:['torrent','blaze','bulletproof','harvest','infiltrator','unburden','thick-fat','volt-absorb','pressure','clear-body'][result.length],kind:'hero',difficulty:0,recipes:profile.split(' ')});}
function native(row,kind,region,difficulty,size){const label=row[0].replace(/^(Top|Mid|Bot) /,''),[name,t]=label.split(' / ');let vals,passive;
 if(kind==='pillar'){vals=row.slice(1,6).map(Number);passive=row[7];size='XL';difficulty=0}
 else if(region&&kind==='wild'){vals=row.slice(1,6).map(Number);passive=row[7]}
 else {vals=row[1].split('/').map(Number);passive=row[3]}
 const [Vida,Atk,SpA,Def,SpD]=vals,stats={...zero(),Vida,Atk,SpA,Def,SpD};
 if(kind==='pillar')Object.assign(stats,{Vel:80,Ene:160,ERe:10,Ten:.45});
 else if(region)Object.assign(stats,{Vel:size==='XL'?100:110,Reg:2,Ene:160,ERe:8,Ten:.25});
 else if(kind==='free')Object.assign(stats,{Vel:110,Reg:.5,Ene:60,ERe:4});
 else Object.assign(stats,{Vel:[125,115,105][difficulty-1],Reg:[1.5,2,3][difficulty-1],Ene:[80,100,130][difficulty-1],ERe:[5,6,7][difficulty-1],Ten:[0,.05,.1][difficulty-1]});
 result.push({id:id(name),name,forms:[id(name)],types:t.split(',').map(s=>types[s.trim()]),size,mass:{P:.7,M:1,G:2,XL:kind==='pillar'?5:4}[size],stats,growth:zero(),attacks:['fireball','firejet','firebeam','firedash','fireorbs'],passive:id(passive),kind,difficulty,region,recipes:[]});
}
for(const r of rows(sections('### 26.2','### 26.3')).filter(r=>r[0].includes(' / ')&&r[0]!=='Pilar / tipos'))native(r,'pillar');
for(const r of rows(sections('### 26.3','### 26.4')).filter(r=>/^(Top|Mid|Bot) /.test(r[0]))){const region=r[0].split(' ')[0].toLowerCase();native(r,'wild',region,region==='mid'?4:3,region==='mid'?'XL':'G')}
const campRows=rows(sections('### 26.4','Todos os golpes de tropas gratuitas'));
const camps=[];
for(const r of campRows.filter(r=>r[0].startsWith('('))){const coords=r[0].match(/\d+/g).map(Number);const dif={P:1,M:2,G:3}[r[2]];native([r[1],r[3],r[5],r[6]],'wild',undefined,dif,r[4]);camps.push({def:result.at(-1).id,x:coords[0],y:coords[1]});}
for(const r of campRows.filter(r=>['Top','Mid','Bot'].includes(r[0])))native([r[1],r[2],r[3],r[4]],'free',undefined,0,'P');
await mkdir(new URL('../src/content/pokemon',import.meta.url),{recursive:true});
await writeFile(new URL('../src/content/pokemon/data.ts',import.meta.url),'// Gerado de docs/GDD.md por tools/import-content.mjs.\nimport type {PokemonDef} from "../../core/model.js";\nexport const POKEMON:PokemonDef[]='+JSON.stringify(result,null,2)+';\nexport const CAMPS='+JSON.stringify(camps)+';\n');
await mkdir(new URL('../tools/data',import.meta.url),{recursive:true});
await writeFile(new URL('./data/species.json',import.meta.url),JSON.stringify([...new Set(result.flatMap(p=>p.forms))],null,2)+'\n');
console.log(`Conteúdo extraído: ${result.length} fichas, ${new Set(result.flatMap(p=>p.forms)).size} formas.`);
