import Phaser from 'phaser';
import {Arena} from './scenes/arena.js';
import {App} from './ui/app.js';
import {loadManifest,loadMetadata} from './render/assets.js';
import {AudioEngine} from './render/audio.js';
import './styles/main.css';
const manifest=await loadManifest();
const audio=new AudioEngine();audio.volume=Number(localStorage.getItem('pok-volume')??.7);audio.muted=localStorage.getItem('pok-muted')==='true';audio.music=Number(localStorage.getItem('pok-music')??.35);audio.effects=Number(localStorage.getItem('pok-effects')??.7);audio.ambient=Number(localStorage.getItem('pok-ambient')??.4);audio.ui=Number(localStorage.getItem('pok-ui-volume')??.5);
document.documentElement.style.setProperty('--hud-scale',localStorage.getItem('pok-hud')??'1');document.body.classList.toggle('patterns',localStorage.getItem('pok-patterns')==='true');document.body.classList.toggle('high-contrast',localStorage.getItem('pok-contrast')==='true');
let scene:Arena,preparePromise:Promise<void>|undefined;
const ready=new Promise<void>(resolve=>{scene=new Arena(manifest,audio,input=>app.input(input),panel=>app.key(panel),pos=>app.openPing(pos));scene.onCreated=resolve});
const app=new App(manifest,audio,()=>preparePromise??=ready.then(async()=>{await loadMetadata(manifest);await scene.prepareAssets()}));app.scene=scene!;scene!.reduced=localStorage.getItem('pok-reduced')==='true';scene!.damageNumbers=localStorage.getItem('pok-numbers')!=='false';scene!.particles=Number(localStorage.getItem('pok-particles')??100)/100;
const game=new Phaser.Game({type:Phaser.AUTO,parent:'world',backgroundColor:'#10151f',pixelArt:true,roundPixels:false,antialias:false,scale:{mode:Phaser.Scale.RESIZE,width:window.innerWidth,height:window.innerHeight},fps:{target:Number(localStorage.getItem('pok-fps')??60),limit:Number(localStorage.getItem('pok-fps')??60),forceSetTimeOut:false},scene:[scene!]});
window.addEventListener('pagehide',()=>{app.transport?.close();audio.dispose();game.destroy(true)},{once:true});

import './styles/v2.css';
