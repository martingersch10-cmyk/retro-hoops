import fs from 'node:fs';
import assert from 'node:assert/strict';
const ids=new Map(),handlers=new Map();
const context=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8ClampedArray(4)})},{get:(o,k)=>o[k]??(()=>{})});
class Element {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={setProperty(){},removeProperty(){}};this.dataset={};this.children=[];this.hidden=false;this.value='';this.textContent='';this._classes=new Set();this.classList={add:(...a)=>a.forEach(x=>this._classes.add(x)),remove:(...a)=>a.forEach(x=>this._classes.delete(x)),contains:x=>this._classes.has(x),toggle:(x,b)=>{let yes=b??!this._classes.has(x);yes?this._classes.add(x):this._classes.delete(x);return yes}};this.listeners={};}
 set id(v){this._id=v;ids.set(v,this)} get id(){return this._id}
 append(...a){for(const x of a){if(typeof x==='object'){x.parentElement=this;}this.children.push(x)}} appendChild(x){this.append(x);return x} prepend(...a){this.children.unshift(...a)} before(){} after(){} insertBefore(x){this.append(x)} replaceChildren(...a){this.children=[];this.append(...a)} remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);if(this.id)ids.delete(this.id)}
 addEventListener(n,f){(this.listeners[n]??=[]).push(f)} setAttribute(){} removeAttribute(){} getAttribute(){return null} add(x){this.append(x);if(!this.value)this.value=x.value}
 querySelector(q){return get(q)} querySelectorAll(){return []} closest(){return this} getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:960,bottom:540,width:960,height:540}} getContext(){return context} focus(){} scrollIntoView(){}
}
function get(id){if(!ids.has(id)){let e=new Element();ids.set(id,e);e.parentElement=new Element();}return ids.get(id)}
globalThis.document={body:new Element('body'),head:new Element('head'),visibilityState:'visible',getElementById:get,querySelector:get,querySelectorAll:()=>[],createElement:x=>new Element(x),createElementNS:(_,x)=>new Element(x),createTextNode:x=>String(x),addEventListener:(n,f)=>handlers.set(n,f)};
globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.Image=class{set src(v){this._src=v}};globalThis.ResizeObserver=class{observe(){}};globalThis.requestAnimationFrame=()=>0;globalThis.cancelAnimationFrame=()=>{};globalThis.Option=class{constructor(t,v){this.textContent=t;this.value=v}};globalThis.location={reload(){},href:'http://localhost/'};globalThis.confirm=()=>true;
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const path=process.cwd()+'/src/game.js';
const code=fs.readFileSync(path,'utf8');

const hook=`
export function runTests(){
  beginNewCareer(TEAMS[0].short);const p=home[0];running=true;paused=false;inbound=null;givePossession('home',home[1]);p.x=400;p.y=270;p.stats.stamina=80;
  for(let i=0;i<120;i++){p.movingThisFrame=false;movePlayer(p,p.x,p.y,1/60);if(p.movingThisFrame)throw Error('AI stationary at target counted as moving');}
  if(p.stats.stamina!==80)throw Error('stationary at target loses stamina');
  p.x=915;p.y=270;p.stats.stamina=80;p.movingThisFrame=false;movePlayer(p,990,270,.04);
  if(p.stats.stamina!==80||p.movingThisFrame)throw Error('AI moving against court clamp loses stamina without moving');
  const drainAtRate=(hz)=>{p.x=200;p.y=270;p.stats.stamina=80;for(let i=0;i<hz;i++){p.movingThisFrame=false;movePlayer(p,800,270,1/hz);if(!p.movingThisFrame)throw Error('genuine movement not counted');}return 80-p.stats.stamina};
  const drains=[30,60,120].map(drainAtRate);if(Math.max(...drains)-Math.min(...drains)>1e-9)throw Error('frame-rate-dependent drain: '+drains);
  // Very slow target updates must use a consistent physical movement threshold, not per-frame distance.
  const slow=(hz)=>{p.x=200;p.y=270;p.stats.stamina=80;for(let i=0;i<hz;i++){p.movingThisFrame=false;movePlayer(p,p.x+7/hz,p.y,1/hz);}return 80-p.stats.stamina};
  const slowDrains=[30,60,120].map(slow);if(Math.max(...slowDrains)-Math.min(...slowDrains)>1e-9)throw Error('frame-rate-dependent slow movement: '+slowDrains);
  p.stats.stamina=.001;p.x=200;p.y=270;movePlayer(p,800,270,.04);
  if(p.stats.stamina!==0)throw Error('stamina not clamped at zero');
  // The stamina bug also generated a false injury chance while standing at a target.
  p.stats.stamina=10;p.stats.condition=50;p.stats.injuryDaysRemaining=0;p.movingThisFrame=false;movePlayer(p,p.x,p.y,1/60);
  const random=Math.random;Math.random=()=>0;checkInjuryRisk(1/60);Math.random=random;
  if(p.stats.injuryDaysRemaining!==0)throw Error('stationary player received movement injury check');
  // Actual controlled joystick motion drains normally; pressing against the court edge does not.
  controlled=p;givePossession('away',away[0]);controlled=p;
  p.x=888;p.y=270;p.stats.stamina=50;p.stats.injuryDaysRemaining=0;p.stats.condition=100;
  move={x:1,y:0};Math.random=()=>.99;update(.04);
  if(p.stats.stamina<50||p.movingThisFrame)throw Error('controlled player drains at court boundary');
  move={x:-1,y:0};p.stats.stamina=50;update(.04);
  if(p.stats.stamina>=50||!p.movingThisFrame)throw Error('controlled player genuine motion fails to drain');
  move={x:0,y:0};paused=true;p.stats.stamina=50;update(.04);if(p.stats.stamina!==50)throw Error('manual pause recovered stamina');
  Math.random=random;
  console.log('stationary spot and court clamp conserve stamina, normal and slow movement drain invariant at 30/60/120Hz',drains,slowDrains);
}
`;
const temp=path.replace('game.js','game.test-stamina-temp.mjs');fs.writeFileSync(temp,code+hook);
try {const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
