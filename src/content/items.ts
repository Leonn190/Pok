import type {ItemDef,Stats,Stat} from '../core/model.js';
export const COMPONENTS='VASDRMHPLE';
export const BASIC_NAMES=['Vida','Ataque','Especial','Defesa','Resistência','Movimento','Agilidade','Perfuração','Vampirismo','Energia'];
export const SYMBOLS=['♥','⚔','✦','⬟','◈','➶','◷','⟐','◕','ϟ'];
export const BASIC_STATS:Partial<Stats>[]=[{Vida:90},{Atk:9},{SpA:9},{Def:12},{SpD:12},{Vel:5},{HVl:12},{Per:10},{Vamp:.05},{Ene:20}];
export const canon=(id:string)=>[...id].sort((a,b)=>COMPONENTS.indexOf(a)-COMPONENTS.indexOf(b)).join('');
export const TRIGGER_NAMES=['Limiar','Sequência','Feitiço','Impacto físico','Impacto especial','Marcha','Cadência','Ruptura','Dreno','Reserva'];
export const BENEFIT_NAMES=['Escudo','Força','Poder','Defesa','Resistência','Velocidade','Agilidade','Perfuração','Vampirismo','Energia'];
export const SIGNATURE_NAMES=['Bastião','Impacto','Fulgor','Guarda','Âmbar','Vento','Ritmo','Lâmina','Pulso','Companhia'];
export const SIGNATURES=[[1,1,1],[1.25,.8,1.12],[1.15,1.1,1.15],[.9,1.35,1.05],[.95,1.2,.98],[.85,.85,.75],[.9,1,.85],[1.35,.65,1.2],[1.05,1.25,1.18],[.85,1.15,1]];
export function generateItems():Record<string,ItemDef>{const out:Record<string,ItemDef>={};const visit=(indices:number[])=>{const n=indices.length,id=indices.map(i=>COMPONENTS[i]).join(''),stats:Partial<Stats>={};for(const i of indices)for(const[k,v]of Object.entries(BASIC_STATS[i]))stats[k as Stat]=(stats[k as Stat]??0)+v*[1,1.1,1.2][n-1];const[i,j,k]=indices,signature=SIGNATURES[k]??[1,1,1];out[id]={id,components:[...id],name:n===1?BASIC_NAMES[i]:n===2?`Núcleo de ${BASIC_NAMES[i]} + ${BASIC_NAMES[j]}`:`${TRIGGER_NAMES[i]} / ${BENEFIT_NAMES[j]} / ${SIGNATURE_NAMES[k]}`,stats,cost:[300,650,1050][n-1],trigger:n===3?COMPONENTS[i]:undefined,benefit:n===3?COMPONENTS[j]:undefined,signature:n===3?COMPONENTS[k]:undefined,strength:signature[0],duration:([3,3,3,4,4,2.5,3,3,3,3][j]??0)*signature[1],cd:([18,12,12,14,14,14,12,12,14,18][i])*signature[2]};if(n<3)for(let x=indices.at(-1)!;x<10;x++)visit([...indices,x])};for(let i=0;i<10;i++)visit([i]);return out}
