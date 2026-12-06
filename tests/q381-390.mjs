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
 const results=[],check=(b,m)=>{if(!b)throw Error(m);results.push(m)},all=(el,p)=>{if(!el)return [];if(typeof el==='string')return p(el)?[el]:[];return [...(p(el)?[el]:[]),...(el.children||[]).flatMap(x=>all(x,p))]},has=(el,t)=>all(el,x=>typeof x==='string'?x.includes(t):String(x.textContent||'').includes(t)).length>0;


 beginNewCareer(TEAMS[0].short);const team=homeTeam,other=TEAMS.find(t=>t!==team),code=team.short;
 check(movementPose(true,true,false,false)==='slide'&&movementPose(true,false,true,true)==='sprint'&&movementPose(true,false,false,false)==='run','defensive slide and sprint poses are distinct');
 const p=home[0];p.visualMotion={x:0,y:0,angle:0,at:0};p.x=20;p.y=0;const tilt=smoothSpriteDirection(p,55);check(tilt>0&&tilt<.16,'visual direction change interpolated without changing movement');
 check(isLateWinningShot('home',3,4,1,60,62)&&isLateWinningShot('away',2,7,1,60,60)&&!isLateWinningShot('home',2,3,0,60,60)&&!isLateWinningShot('home',2,4,0,60,65)&&!isLateWinningShot('home',2,4,20,60,60),'only decisive late go-ahead shots qualify');
 running=true;activeSeasonFixture={home:code,away:other.short};currentQuarter=4;remaining=2;homeScore=60;awayScore=62;recentReplayFrames=[{frame:document.createElement('canvas'),at:performance.now()-100}];rememberWinningShot(home[0],3);
 check(winningReplay?.side==='home'&&winningReplay.slow&&winningReplay.frames.length>=2,'late go-ahead shot captured in slow-motion replay');
 homeScore=63;awayScore=62;rememberWinningShot(away[0],2);check(winningReplay?.side==='away','later opposing winner replaces earlier candidate');
 homeScore=63;awayScore=64;running=false;check(playWinningReplay()&&!!replayPanel&&!winningReplay,'confirmed winner automatically opens replay and consumes candidate');
 const close=all(replayPanel,x=>x.textContent==='CLOSE REPLAY')[0];close.onclick();check(!replayPanel,'replay is dismissible');resetMatchPresentation();check(!winningReplay&&!replayOffer,'new match clears replay state');
 // AI roster shortage even at regular roster limit, preserve original players.
 other.roster=other.roster.slice(0,8);const originals=other.roster.slice();originals.forEach((n,i)=>{const p=leaguePlayerProfile(n,i);p.developmentRecoveryGames=i<5?3:0;managerData.contracts[n]={salary:1000000,years:2};});
 check(ensureAIEligibleRoster(other)===5&&originals.every(n=>other.roster.includes(n)),'AI roster protection fills shortage without losing injured contracts');
 const replacements=other.roster.filter(isEmergencyReplacement);check(replacements.length===2&&replacements.every(n=>playerSalary(n)===0&&leaguePlayerProfile(n).overall===40),'AI replacements are zero-salary 40 OVR');
 check(other.roster.slice(0,5).every((n,i)=>aiPlayerEligible(n,i)),'five live starters are eligible');
 ensureAIEligibleRoster(other);check(other.roster.filter(isEmergencyReplacement).length===2,'repeated roster check does not add duplicates');
 const box=simulatedBoxScore(other,80,team);check(box.length>=5&&box.reduce((a,b)=>a+b.min,0)===240,'simulation has complete five-player rotation');
 originals.forEach(n=>leaguePlayerProfile(n).developmentRecoveryGames=0);ensureAIEligibleRoster(other);check(other.roster.length===originals.length&&replacements.every(n=>!other.roster.includes(n)&&!managerData.contracts[n]),'AI temporary replacements released when original roster recovers');
 // Previous-number conflict uses next sequential free number, including wraparound.
 const jerseyA='Jersey Next A',jerseyB='Jersey Next B';team.roster.push(jerseyA);managerData.leaguePlayerProfiles[jerseyA]={jerseyNumber:98};franchiseJerseyNumber(team,jerseyA);
 team.roster.push(jerseyB);managerData.leaguePlayerProfiles[jerseyB]={jerseyNumber:98};check(franchiseJerseyNumber(team,jerseyB)===99,'conflicting previous number advances sequentially');
 const jerseyC='Jersey Next C';team.roster.push(jerseyC);managerData.leaguePlayerProfiles[jerseyC]={jerseyNumber:99};check(franchiseJerseyNumber(team,jerseyC)===0,'number assignment wraps after 99');
 // Draft summary immutable history, expiration, and navigation.
 seasonState.phase='complete';seasonState.draft=[{name:team.roster[0],selected:true,draftedBy:code,selectionNumber:1,draftRound:1,salary:4000000,draftContractYears:2}];seasonState.draftPick=1;archiveDraftCompletion();const report=managerData.recentDraftSummary[code].report;check(report.total===8000000,'completed report stores exact original commitment');
 seasonState.seasonNumber++;seasonState.phase='regular';seasonState.draft=[];seasonState.draftPick=0;seasonState.view='draft';seasonPanel.replaceChildren();renderDraftCompletion();
 check(has(seasonPanel,'PREVIOUS DRAFT · SEASON 1')&&has(seasonPanel,'$8M total rookie contract commitments'),'previous draft remains visible following season');
 const link=all(seasonPanel,x=>x.textContent==='VIEW PROFILE · '+team.roster[0])[0];seasonPanel.scrollTop=85;link.listeners.click[0]();check(has(seasonPanel,'← BACK TO DRAFT SUMMARY'),'archived report opens player profile');const back=all(seasonPanel,x=>x.textContent==='← BACK TO DRAFT SUMMARY')[0];back.listeners.click[0]();check(seasonState.view==='draft'&&seasonPanel.scrollTop===85&&has(seasonPanel,'PREVIOUS DRAFT'),'profile back returns to archived draft and scroll');
 seasonState.seasonNumber++;seasonPanel.replaceChildren();renderDraftCompletion();check(!has(seasonPanel,'PREVIOUS DRAFT'),'summary expires after following season');
 team.roster=team.roster.slice(0,3);prepareContractedLineup();seasonState.phase='regular';activeSeasonFixture=null;ensureEmergencyRoster(['PG','C']);const emergency=team.roster.find(isEmergencyReplacement);check(!!emergency,'emergency players available for badge checks');
 seasonState.view='roster';renderSeasonPanel();check(all(seasonPanel,x=>x.className==='emergency-player-badge').length===2,'roster badges only for emergency players');
 renderRosterProfile(activePlayerByName(emergency),team.roster.indexOf(emergency));check(all(seasonPanel,x=>x.className==='emergency-player-badge').length===1,'emergency badge in player profile');
 renderBenchPanel();check(all(benchPanel,x=>x.className==='emergency-player-badge').length===2,'substitution menu badges include emergency starters');
 check(!emergencyPlayerBadge(team.roster.find(n=>!isEmergencyReplacement(n))),'ordinary players have no emergency badge');

 return results;
}
`;
const temp=path.replace('game.js','game.test-q381-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
