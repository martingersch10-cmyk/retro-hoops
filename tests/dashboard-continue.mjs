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
  beginNewCareer(TEAMS[0].short);
  if(!saveCareer()||!loadCareer())throw Error('cannot reload career');
  if(dashboardContinueCaption()!=='GAME DAY · TIP OFF')throw Error('wrong game day caption');advanceDashboardDay();if(!activeSeasonFixture||document.getElementById('start-btn').hidden)throw Error('game day not pregame');
  activeSeasonFixture=null;
  seasonState.fixtures[0].games.forEach(g=>g.played=true);seasonState.fixtures[1].games.forEach(g=>g.played=true);seasonState.round=2;coaching.day=3;
  saveCareer();loadCareer();if(dashboardContinueCaption()!=='OFF DAY · CHOOSE ACTIVITY')throw Error('wrong off day caption');advanceDashboardDay();
  const dialog=document.getElementById('off-day-choice');if(!dialog||activeSeasonFixture)throw Error('rest day wrong route');
  takeRestDay();if(coaching.day!==4)throw Error('rest did not advance');dialog.remove();if(dashboardContinueCaption()!=='GAME DAY · TIP OFF')throw Error('stale off day caption after rest');advanceDashboardDay();if(!activeSeasonFixture)throw Error('after rest next fixture absent');
  activeSeasonFixture=null;home[0].stats.injuryDaysRemaining=10;managerData.contracts[benchPlayers[0].name].years=0;const expected=benchPlayers[1].name;saveCareer();loadCareer();advanceDashboardDay();if(!activeSeasonFixture||!prepareHealthyLineup()||home[0].name!==expected)throw Error('available reserve not promoted');
  activeSeasonFixture=null;home.concat(benchPlayers).slice(4).forEach(p=>p.stats.injuryDaysRemaining=10);const day=coaching.day,round=seasonState.round;saveCareer();loadCareer();if(dashboardContinueCaption()!=='ROSTER · 4/5 ELIGIBLE')throw Error('missing shortage caption '+dashboardContinueCaption());advanceDashboardDay();if(seasonState.view!=='roster'||activeSeasonFixture||day!==coaching.day||round!==seasonState.round)throw Error('shortage guard failed');
  seasonState.phase='playoffs';if(dashboardContinueCaption()!=='PLAYOFFS · ADVANCE')throw Error('playoff caption');seasonState.phase='draft';if(dashboardContinueCaption()!=='DRAFT · OFFSEASON')throw Error('draft caption');
  console.log('saved game day, rest day, next fixture, eligible reserve, shortage guard all passed');
}
`;
const temp=path.replace('game.js','game.test-fixture-temp.mjs');fs.writeFileSync(temp,code+hook);
try {const m=await import('file://'+temp);m.runTests();}finally{fs.unlinkSync(temp)}
process.exit(0);
