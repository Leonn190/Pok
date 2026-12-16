export type Vec = {x:number;y:number};
export type TeamId = 0|1;
export type Lane = 'top'|'mid'|'bot';
export type Role = 'top'|'mid1'|'mid2'|'bot'|'jungle-top'|'jungle-bot';
export type Element = 'normal'|'fire'|'water'|'electric'|'grass'|'ice'|'fighting'|'poison'|'ground'|'flying'|'psychic'|'bug'|'rock'|'ghost'|'dragon'|'dark'|'steel'|'fairy';
export type Stat = 'Atk'|'SpA'|'Vida'|'Def'|'SpD'|'Vel'|'HVl'|'Vamp'|'Per'|'Reg'|'Ene'|'ERe'|'Amp'|'Dur'|'AS'|'Ten';
export type Stats = Record<Stat,number>;
export type DamageKind = 'physical'|'special'|'true'|'utility';
export type Executor = 'projectile'|'cone'|'line'|'circle'|'zone'|'dash'|'teleport'|'channel'|'utility'|'orbit';
export type Weather = 'normal'|'rain'|'sun'|'snow'|'electric'|'sand'|'fog';
export type Terrain = 'grass'|'sand'|'metal'|'snow'|'ice'|'water'|'mud'|'rock'|'haunted'|'lava';
export type EffectId = 'burn'|'poison'|'bleed'|'slow'|'paralysis'|'stun'|'root'|'silence'|'sleep'|'freeze'|'fear'|'taunt'|'confusion'|'vulnerability'|'weakness'|'wound'|'haste'|'fortify'|'invulnerable'|'invisible'|'buff';
export interface StatusSpec {id:EffectId;duration:number;power?:number}
export interface AttackDef {
 id:string;name:string;type:Element;category:DamageKind;executor:Executor;
 base:number;atk:number;spa:number;hp:number;range:number;radius:number;width:number;angle:number;
 cd:number;energy:number;prepare:number;recover:number;speed:number;duration:number;interval:number;distance:number;
 effects:StatusSpec[];push:number;pull:number;heal:number;shield:number;utilityHp:number;shieldKind:'physical'|'special'|'universal';
 drain:number;selfDef:number;haste:number;physicalDefense:boolean;selfHarm:boolean;stopOnBody:boolean;
 activation:'release'|'hold'|'press';description:string;icon:string;animation:'melee'|'shoot'|'dash'|'summon';energyRate:number;moveFactor:number;heat:number;selfBurn:number;orbRadius:number;orbSpeed:number;orbHaste:number;shotBase:number;shotSpa:number;shotRadius:number;weather?:Weather;pierce:number;power:number;effectPower:number;utilityPower:number;distancePower:number;
}
export interface PokemonDef {id:string;name:string;forms:string[];types:Element[];size:'P'|'M'|'G'|'XL';mass:number;stats:Stats;growth:Stats;attacks:string[];passive:string;kind:'hero'|'pillar'|'wild'|'free';difficulty:0|1|2|3|4;region?:Lane;recipes:string[]}
export interface ItemDef {id:string;name:string;components:string[];stats:Partial<Stats>;cost:number;trigger?:string;benefit?:string;signature?:string;strength:number;duration:number;cd:number}
export interface Catalog {version:string;pokemon:Record<string,PokemonDef>;attacks:Record<string,AttackDef>;items:Record<string,ItemDef>}
export interface AttackState {id:string;stage:number;path:string;ready:number;lastCd:number}
export interface Effect {id:number;kind:EffectId;source:number;attack:string;end:number;next:number;power:number;stats?:Partial<Stats>;relative?:Partial<Stats>;offense?:Stats;weather?:Weather;origin?:Vec}
export interface Shield {id:number;source:string;kind:'physical'|'special'|'universal';amount:number;end:number}
export interface Cast {id:number;attack:AttackDef;slot:number;aim:Vec;origin:Vec;direction:Vec;commit:number;end:number;committed:boolean;offense:Stats;weather:Weather;next?:number;orbFired?:boolean;hit:Set<number>;start:number;boost:number;finished?:boolean;drained?:boolean;travelled?:number}
export interface Impact {source:number;target:number;cast:Cast;scale:number;periodic:boolean}
export interface InputIntent {x:number;y:number;aim:Vec;buttons:number;pressed:number;released:number;cancelled:boolean;seq:number;tick:number}
export interface Entity {
 id:number;def:string;form:string;kind:'hero'|'pillar'|'wild'|'troop'|'summon';team:TeamId|null;owner?:string;pos:Vec;vel:Vec;facing:Vec;home:Vec;
 forced?:{velocity:Vec;end:number};radius:number;mass:number;level:number;hp:number;energy:number;stats:Stats;dirty:boolean;effects:Effect[];shields:Shield[];attacks:AttackState[];basic:AttackState;orbit?:{cast:Cast;end:number;orbs:{id:number;phase:number;hits:Record<number,number>}[]};channelCooldown?:{slot:number;cd:number;id:number};cast?:Cast;
 input:InputIntent;inputAt:number;aimBlocked?:number;aimHeld?:number;buffer?:{slot:number;aim:Vec;end:number};alive:boolean;deadAt:number;respawnAt:number;lastDamage:number;lastHostile:number;lastAttacker?:number;lastReveal:number;
 hRef:number;healCeiling:number;pillarSlot?:number;lane?:Lane;waypoint:number;iv?:number;camp?:number;legend:boolean;free:boolean;born:number;
 cc:number[];passive:Record<string,number>;hits:Record<string,{tick:number;slot:number}[]>;contributors:Record<string,number>;path:Vec[];planAt:number;goal?:Vec;aiState:string;distanceMoved:number;
}
export interface Player {id:string;name:string;team:TeamId;role:Role;human:boolean;connected:boolean;lastSeen:number;entity:number;hero:string;gold:number;earned:number;xp:number;level:number;points:number;inventory:(string|null)[];kills:number;deaths:number;assists:number;streak:number;damage:number;healing:number;captures:number;seq:number;itemCd:Record<string,number>;itemCounters:Record<string,number>;recall:number;abandoned:boolean;ready:boolean}
export interface Capture {id:number;def:string;level:number;iv:number;legend:boolean;lane?:Lane;pending:boolean}
export interface Team {id:TeamId;pillars:string[];layout:string[];fallen:boolean[];spawnAt:number[];reserve:Capture[];autoSend:boolean;visible:Set<number>;seen:Record<number,{def:string;pos:Vec;tick:number;slot?:number}>;commander:string}
export interface GameEvent {id:number;tick:number;type:'impact'|'cast'|'damage'|'heal'|'shield'|'death'|'capture'|'lost-capture'|'wave'|'legend'|'warning'|'pillar'|'segment'|'ping'|'evolve';pos:Vec;team?:TeamId;source?:number;target?:number;amount?:number;text?:string;attack?:string;global?:boolean}
export interface Projectile {id:number;cast:Cast;source:number;team:TeamId|null;pos:Vec;previous:Vec;direction:Vec;remaining:number;hits:number[];target?:number}
export interface Zone {pulses:number;id:number;cast:Cast;source:number;team:TeamId|null;pos:Vec;end:number;next:number}
export interface Climate {id:number;pos:Vec;radius:number;weather:Weather;end:number}
export interface PendingSpawn {def:string;team:TeamId;lane:Lane;capture?:number;level:number;iv?:number;legend:boolean;free:boolean;wave:number}
export interface Camp {def:string;pos:Vec;respawn:number;entity:number}
export interface Grid {width:number;height:number;tile:number;wall:Uint8Array;terrain:Terrain[];bush:Int16Array;weather:Weather[]}
export interface Match {catalog:Catalog;tick:number;phase:'preparation'|'playing'|'result';seed:number;rng:Record<string,number>;nextId:number;entities:Map<number,Entity>;players:Player[];teams:[Team,Team];grid:Grid;projectiles:Projectile[];zones:Zone[];climates:Climate[];camps:Camp[];pending:PendingSpawn[];events:GameEvent[];eventId:number;commands:{player:string;command:GameCommand}[];results:{player:string;seq:number;error:string|null}[];legendDecks:Record<Lane,string[]>;legendIndex:Record<Lane,number>;winner:TeamId|'draw'|'abandoned'|null;spatial:Map<string,number[]>;preparationEnd:number;navigationBudget:number;visibilityCells:[Uint8Array,Uint8Array];visibilityDirty:boolean}
export type Action = {kind:'upgrade';slot:number;choice:string}|{kind:'buy';item:string}|{kind:'sell';slot:number}|{kind:'fuse'|'swap';from:number;to:number}|{kind:'reserveAssign';ids:number[];lane:Lane|null}|{kind:'reserveRelease';id:number;confirm:boolean}|{kind:'autoSend';enabled:boolean}|{kind:'recall'|'cancel'|'leave'}|{kind:'ping';pos:Vec;ping:'attack'|'retreat'|'help'|'defend'|'wild'};
export type GameCommand = {type:'input';input:InputIntent}|{type:'action';action:Action;seq:number};
