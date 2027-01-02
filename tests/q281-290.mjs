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
globalThis.window=globalThis;globalThis.addEventListener=(n,f)=>handlers.set(n,f);globalThis.Image=class{set src(v){this._src=v}};globalThis.ResizeObserver=class{observe(){}};globalThis.requestAnimationFrame=()=>0;globalThis.cancelAnimationFrame=()=>{};globalThis.Option=class{constructor(t,v){this.textContent=t;this.value=v}};globalThis.location={reload(){},href:'http://localhost/'};globalThis.confirm=()=>true;
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
const path=process.cwd()+'/src/game.js';
const code=fs.readFileSync(path,'utf8');
const hook=`
import assert from "node:assert/strict";
export {trainingChanges,emergencyReplacementCount,emergencyReplacementStats,injuryReturnLabel};
export function runTests(){
 let result=[];
 beginNewCareer(TEAMS[0].short);renderSeasonPanel();renderBenchPanel();
 const visit=(el,p)=>!!el&&((typeof el.textContent==='string'&&p(el.textContent))||(el.children||[]).some(x=>visit(x,p)));
 if(visit(seasonPanel,s=>s==='NEXT OPPONENT'))throw Error('redundant next opponent'); result.push('next opponent moved to timeline');
 const findClass=(el,name)=>el&&(el.className===name?el:(el.children||[]).map(x=>findClass(x,name)).find(Boolean));
 assert.ok(findClass(seasonPanel,'dashboard-heading'),'classic franchise heading');
 assert.ok(findClass(seasonPanel,'team-metrics'),'classic metric cards');
 assert.equal(findClass(seasonPanel,'timeline-days').children.length,5,'five calendar days');
 assert.ok(findClass(seasonPanel,'rh-dashboard-tiles'),'four approved dashboard tiles');
 assert.ok(!findClass(seasonPanel,'rb-header'),'no redesigned first screen');
 assert.ok(visit(seasonPanel,s=>s==='SIMULATE NEXT GAME'),'simulation accessible');
 const oldConference=seasonState.dashboardConference;
 openDashboardView('standings');seasonState.dashboardConference=oldConference==='Eastern'?'Western':'Eastern';renderSeasonPanel();
 assert.notEqual(seasonState.dashboardConference,oldConference,'conference navigation works');
 assert.equal(seasonState.view,'standings','conference navigation is in league menu');
 openDashboardView('schedule');assert.equal(seasonState.view,'schedule');
 assert.ok(!document.body.classList.contains('dashboard-active'),'no dashboard overlay in submenus');
 openDashboardView('dashboard');assert.ok(findClass(seasonPanel,'dashboard-heading'),'return to classic dashboard');
 result.push('classic dashboard layout and navigation');

 if(!visit(benchPanel,s=>s.includes('OVR')&&s.includes('STA')))throw Error('substitution preview missing');result.push('substitution preview');
 const h=home[0];h.stats.injuryDaysRemaining=1; if(!injuryReturnLabel(h.stats).includes('DAY'))throw Error('injury date');h.stats.injuryDaysRemaining=0;result.push('injury return estimate');
 if(!simulateNextUserGame()||seasonState.view!=='last-game')throw Error('simulation result missing');
 const box=seasonState.lastMatchBox;
 for(const [team,score] of [[box.home,box.homeScore],[box.away,box.awayScore]])if(box.rows.filter(r=>r.team===team).reduce((sum,r)=>sum+r.pts,0)!==score)throw Error('box mismatch');
 result.push('regular simulation score and box');
 running=true;paused=false;const oldTimeouts=timeoutsRemaining;document.visibilityState='hidden';globalThis.testVisibility();if(!paused||!manualPausePanel||timeoutsRemaining!==oldTimeouts)throw Error('pause failed');manualPausePanel.children.at(-1).onclick();if(paused)throw Error('resume failed');running=false;document.visibilityState='visible';result.push('visibility pause/resume');
 // Pause/timeout Resume must preserve the inbound side's action visibility.
 const actionPanel=findClass(canvas.parentElement,'game-actions');
 assert.ok(actionPanel,'real action panel');
 running=true;paused=false;quarterBreak=false;timeoutsRemaining=2;
 for(const side of ['away','home']){
  beginInbound(side,side==='home'?58:902,270,true);
  const visible=side==='home',beforeTimeouts=timeoutsRemaining;
  assert.equal(actionPanel.style.display==='flex',visible,'inbound actions before pause');
  manualPause();assert.equal(actionPanel.style.display,'none');
  manualPausePanel.children.at(-1).onclick();
  assert.equal(paused,false);assert.equal(inbound.side,side);
  assert.equal(actionPanel.style.display==='flex',visible,'manual Resume respects inbound side');
  document.visibilityState='hidden';globalThis.testVisibility();
  manualPausePanel.children.at(-1).onclick();document.visibilityState='visible';
  assert.equal(actionPanel.style.display==='flex',visible,'interruption Resume respects inbound side');
  assert.equal(timeoutsRemaining,beforeTimeouts);
  ui.timeout.listeners.click[0]();
  assert.equal(timeoutsRemaining,beforeTimeouts-1);assert.equal(actionPanel.style.display,'none');
  document.getElementById('resume-btn').listeners.click[0]();
  assert.equal(paused,false);assert.equal(inbound.side,side);
  assert.equal(actionPanel.style.display==='flex',visible,'timeout Resume respects inbound side');
  result.push(side+' inbound Resume visibility');
 }
 inbound=null;givePossession('home',home[0]);manualPause();
 manualPausePanel.children.at(-1).onclick();assert.equal(actionPanel.style.display,'flex');
 running=false;result.push('live play Resume enables actions');
 // Interrupted live replays must not silently resume play when the clip finishes.
 const savedRAF=globalThis.requestAnimationFrame;let nextReplayFrame;
 globalThis.requestAnimationFrame=f=>{nextReplayFrame=f;return 1;};
 try{
  for(const [side,mode] of [['away','expiry'],['home','skip'],['away','pagehide'],['home','ordinary'],[null,'postgame']]){
   running=side!==null;paused=false;quarterBreak=false;
   if(side)beginInbound(side,side==='home'?58:902,270,true);
   else inbound=null;
   replayOffer={label:'HIGHLIGHT DUNK',frames:[document.createElement('canvas'),document.createElement('canvas')],scores:[null,null]};
   playHighlightReplay();assert.ok(replayPanel);assert.equal(paused,true);
   const before={remaining,elapsed,timeoutsRemaining,ballX:ball.x,ballY:ball.y,stamina:home[0].stats.stamina};
   if(mode!=='ordinary'){
    document.visibilityState='hidden';globalThis.testVisibility();
    if(mode==='pagehide')globalThis.testPageHide();
    document.visibilityState='visible';
   }
   if(mode==='expiry'||mode==='pagehide')nextReplayFrame(performance.now()+10000);
   else replayPanel.children.at(-1).onclick();
   assert.equal(replayPanel,null);
   if(!side||mode==='ordinary'){assert.equal(paused,false);assert.equal(manualPausePanel,null);continue;}
   assert.equal(paused,true,'interrupted replay must keep live play paused');
   assert.ok(manualPausePanel,'interrupted replay requires Resume');
   assert.equal(manualPausePanel.children[0].textContent,'GAME INTERRUPTED · PAUSED');
   assert.equal(actionPanel.style.display,'none');
   update(.04);
   assert.deepEqual({remaining,elapsed,timeoutsRemaining,ballX:ball.x,ballY:ball.y,stamina:home[0].stats.stamina},before);
   manualPausePanel.children.at(-1).onclick();
   assert.equal(paused,false);assert.equal(inbound.side,side);
   assert.equal(actionPanel.style.display==='flex',side==='home');
  }
 }finally{globalThis.requestAnimationFrame=savedRAF;}
 running=false;result.push('interrupted replay expiry/skip/pagehide and normal/postgame replay');

 seasonState.phase='complete';homeTeam.roster=homeTeam.roster.slice(0,3);if(!ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG')))throw Error('emergency roster failed');if(homeTeam.roster.length!==5||home.filter(p=>playerProfileOverall(p.stats)===40&&playerSalary(p.name)===0).length!==2)throw Error('emergency rating or count');result.push('emergency minimum roster');
 if(!ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG'))||homeTeam.roster.length!==5)throw Error('duplicate emergency players');result.push('emergency idempotence');
 return result;
}
`;
const temp=path.replace('game.js','game.test-temp.mjs');fs.writeFileSync(temp,code+hook);
globalThis.testVisibility=()=>handlers.get('visibilitychange')?.();
globalThis.testPageHide=()=>handlers.get('pagehide')?.();
try{
 const m=await import('file://'+temp);
 assert.equal(m.emergencyReplacementCount(['a','b','c'],new Map()),2);
 assert.equal(m.emergencyReplacementCount(['a','b','c','d','e'],new Map([['e',{injuryDaysRemaining:31}]])),1);
 assert.equal(m.emergencyReplacementStats(0).shooting,40);
 const r=m.trainingChanges({chemistry:50,players:[{name:'T',stats:{shooting:50,xpLevel:1}}]},{chemistry:52,players:[{name:'T',stats:{shooting:51,xpLevel:2}}]});
 assert.equal(r.chemistry,2);assert.equal(r.players[0].changes.length,2);
 console.log('Pure logic: 5 assertions passed');
 console.log(m.runTests());
} finally {fs.unlinkSync(temp)}
process.exit(0);
