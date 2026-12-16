import type {AttackDef,PokemonDef} from '../core/model.js';
export const BASIC_SLOT=-1;
export const specialBit=(slot:number)=>1<<(slot+1);
const def=(v:Partial<AttackDef>&Pick<AttackDef,'id'|'name'|'executor'>):AttackDef=>({type:'fire',category:'special',base:0,atk:0,spa:0,hp:0,range:0,radius:0,width:0,angle:0,cd:1,energy:0,prepare:.15,recover:.12,speed:430,duration:0,interval:0,distance:0,effects:[],push:0,pull:0,heal:0,shield:0,utilityHp:0,shieldKind:'universal',drain:0,selfDef:0,haste:0,physicalDefense:false,selfHarm:false,stopOnBody:false,pierce:0,power:1,effectPower:1,utilityPower:1,distancePower:1,activation:'release',description:'',icon:'',animation:'shoot',energyRate:0,moveFactor:1,heat:1,selfBurn:0,orbRadius:0,orbSpeed:0,orbHaste:0,shotBase:0,shotSpa:0,shotRadius:0,...v});
export const FIRE_ATTACKS:Record<string,AttackDef>={
 fireball:def({id:'fireball',name:'Bola de Fogo',executor:'projectile',description:'Explode no primeiro inimigo; dano único em área.',icon:'ball',base:45,spa:.85,range:270,width:30,radius:38,cd:5.5,energy:18}),
 firejet:def({id:'firejet',name:'Jato de Fogo',executor:'cone',description:'Segure: cone móvel de fogo contínuo.',icon:'jet',base:32,spa:.55,range:150,angle:65,interval:.25,activation:'hold',energyRate:15,moveFactor:.8,cd:5.5}),
 firebeam:def({id:'firebeam',name:'Raio de Fogo',executor:'line',description:'Segure: feixe contínuo atravessa inimigos, para em paredes.',icon:'beam',base:28,spa:.5,range:310,width:22,interval:.25,activation:'hold',energyRate:17,moveFactor:.6,cd:7}),
 firedash:def({id:'firedash',name:'Investida Flamejante',executor:'dash',description:'Para no primeiro corpo; queima o alvo e o usuário.',icon:'dash',animation:'dash',category:'physical',base:46,atk:.85,distance:145,duration:.24,width:32,stopOnBody:true,selfBurn:1,effects:[{id:'burn',duration:3}],energy:20,cd:7.5}),
 fireorbs:def({id:'fireorbs',name:'Esferas de Fogo',executor:'orbit',description:'Três esferas: contato, velocidade e disparo por acerto básico.',icon:'orbs',animation:'summon',activation:'press',prepare:0,base:16,spa:.25,duration:8,range:50,orbRadius:13,orbSpeed:Math.PI*2,orbHaste:.03,shotBase:26,shotSpa:.45,interval:.75,energy:24,cd:13})
};
export const SPECIALIZATIONS:Record<string,[string,string,string,string,string,string]>={
 fireball:['Detonação · explosão +45%','Combustão · aplica queimadura','Raio +15%','Dano +18%','Queimadura +40%','Duração da queimadura +50%'],
 firejet:['Incêndio · ângulo +35%','Pressão · alcance +30%, cone -20%, DPS +10%','DPS +18%','Energia/s -20%','Alcance +15%','DPS +18%'],
 firebeam:['Incineração · largura +45%','Superaquecimento · DPS até 150% em 2,5s','Largura +15%','DPS +18%','Teto do DPS 175%','Energia/s -20%'],
 firedash:['Impacto Vulcânico · explosão de raio 42','Chama Desenfreada · distância +25%, autoqueimadura -50%','Raio +25%','Dano +20%','Distância +15%','Cooldown -20%'],
 fireorbs:['Órbita Ardente · tamanho +30%, contato +25%','Munição Flamejante · disparo explode em raio 32','Rotação +30%','Duração +25%','Disparo +20%','Explosão +25%']
};
export function generateAttacks(_pokemon:PokemonDef[]){return FIRE_ATTACKS}
const melee=def({id:'basic-melee',name:'Ataque básico',type:'normal',category:'physical',executor:'cone',animation:'melee',activation:'press',base:12,atk:.65,range:75,angle:80,cd:1.1,prepare:.1});
const ranged=def({id:'basic-ranged',name:'Ataque básico',type:'normal',executor:'projectile',activation:'press',base:12,spa:.65,range:210,width:12,speed:440,cd:1.2,prepare:.1});
export const basicFor=(p:PokemonDef)=>p.stats.SpA>p.stats.Atk?ranged:melee;
export const emptyAttack=def({id:'',name:'Especial não aprendido',executor:'utility',activation:'press'});
const cache=new WeakMap<AttackDef,Map<string,AttackDef>>();
export function resolveAttack(base:AttackDef,path:string,stage:number):AttackDef {
 if(!base||!Number.isInteger(stage)||stage<1||stage>4||stage>1&&!['A','B'].includes(path))return emptyAttack;
 const key=`${stage}:${path}`,rows=cache.get(base)??new Map<string,AttackDef>();cache.set(base,rows);const old=rows.get(key);if(old)return old;
 const a={...base,effects:base.effects.map(e=>({...e}))},A=path==='A';
 if(stage>=2)switch(a.id){
 case'fireball':if(A){a.radius*=1.45;if(stage>=3)a.radius*=1.15;if(stage>=4)a.power*=1.18}else a.effects=[{id:'burn',duration:stage>=4?4.5:3,power:stage>=3?1.4:1}];break;
 case'firejet':if(A){a.angle*=1.35;if(stage>=3)a.power*=1.18;if(stage>=4)a.energyRate*=.8}else{a.angle*=.8;a.range*=1.3;a.power*=1.1;if(stage>=3)a.range*=1.15;if(stage>=4)a.power*=1.18}break;
 case'firebeam':if(A){a.width*=1.45;if(stage>=3)a.width*=1.15;if(stage>=4)a.power*=1.18}else{a.heat=stage>=3?1.75:1.5;if(stage>=4)a.energyRate*=.8}break;
 case'firedash':if(A){a.radius=42*(stage>=3?1.25:1);if(stage>=4)a.power*=1.2}else{a.distance*=1.25*(stage>=3?1.15:1);a.selfBurn=.5;if(stage>=4)a.cd*=.8}break;
 case'fireorbs':if(A){a.orbRadius*=1.3;a.power*=1.25;if(stage>=3)a.orbSpeed*=1.3;if(stage>=4)a.duration*=1.25}else{a.shotRadius=32*(stage>=4?1.25:1);if(stage>=3){a.shotBase*=1.2;a.shotSpa*=1.2}}break;
 }
 rows.set(key,a);return a;
}
// Each level awards a point of a specific phase. Deriving balances from learned
// stages preserves saved points without allowing them to cross phase boundaries.
export function phasePoints(level:number,attacks:{stage:number}[],phase:number){return Math.max(0,Math.min(4,level-(phase-1)*4)-attacks.filter(a=>a.stage>=phase).length)}
export function upgradeAvailable(level:number,attacks:{stage:number}[],slot:number){const a=attacks[slot];return !!a&&a.stage<4&&phasePoints(level,attacks,a.stage+1)>0}
