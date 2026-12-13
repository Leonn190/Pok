export interface PMDFrame {x:number;y:number;w:number;h:number;ms:number;anchor:[number,number];body:[number,number];head:[number,number];bounds:{x:number;y:number;right:number;bottom:number}}
export interface PMDAnimation {image:string;frameWidth:number;frameHeight:number;directions:number;framesPerDirection:number;frames:PMDFrame[]}
export interface PMDMeta {directions:string[];sourceFrameRate:number;animations:Record<string,PMDAnimation>}
export interface AssetEntry {speciesId:string;status:'ok'|'fallback'|'restricted';portrait:string;fallback:string;metadata?:string;animations:Record<string,string>;credits:{name:string;contact:string}[];reason?:string}
export interface AssetManifest {species:Record<string,AssetEntry>;terrain:{image:string;tile:number;columns:number};tiles:unknown[]}
export const assetUrl=(path:string)=>`${import.meta.env.BASE_URL}assets/${path}`;
export const metadata=new Map<string,PMDMeta>();
export async function loadManifest():Promise<AssetManifest>{const response=await fetch(assetUrl('manifest.json'),{signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('Manifesto indisponível');return response.json()}
export async function loadMetadata(manifest:AssetManifest){await Promise.allSettled(Object.values(manifest.species).filter(e=>e.metadata).map(async e=>{const r=await fetch(assetUrl(e.metadata!),{signal:AbortSignal.timeout(10000)});if(r.ok)metadata.set(e.speciesId,await r.json())}))}
