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
 beginNewCareer(TEAMS[0].short);
 const team=homeTeam,code=team.short,other=TEAMS.find(t=>t!==team),starter=home[0].name,reserve=benchPlayers[0].name;
 const original=activePlayerByName(starter).stats;seasonState.playerStats[code+'-0'].pts=71;
 // Regular-season trades leave the departed player's indexed row and add a name-keyed row
 // for the replacement when they first play for this franchise.
 const departed={...seasonState.playerStats[code+'-5'],name:'Previously Traded Player',gp:10,pts:92};
 const acquired={...seasonState.playerStats[code+'-5'],gp:4,pts:47};
 seasonState.playerStats[code+'-5']=departed;
 seasonState.playerStats[code+'-player-'+reserve]=acquired;
 managerData.contracts[starter].years=0;
 check(prepareContractedLineup()&&!home.some(p=>p.name===starter)&&home.some(p=>p.name===reserve),'expired starter automatically replaced');
 check(activePlayerByName(starter).stats===original&&Object.values(seasonState.playerStats).find(p=>p.name===starter).pts===71,'preserves player attributes and season stats after reordering');
 check(Object.values(seasonState.playerStats).includes(departed),'lineup reordering preserves the departed player’s recorded season stats');
 check(Object.values(seasonState.playerStats).filter(p=>p.team===code&&p.name===reserve).length===1&&Object.values(seasonState.playerStats).includes(acquired),'lineup reordering never duplicates the acquired player’s stat row');
 const expIndex=benchPlayers.findIndex(p=>p.name===starter),before=home[0].name;
 makeSubstitution(0,expIndex);check(home[0].name===before,'expired reserve cannot sub in');
 renderBenchPanel();check(all(benchPanel,x=>x.textContent==='CONTRACT EXPIRED'&&x.disabled).length===1,'expired reserve disabled in bench UI');
 check(!simulatedBoxScore(team,80,other).some(p=>p.name===starter),'expired player excluded from simulation');
 check(!eligibleOnCourt({...activePlayerByName(starter),side:'home'}),'expired player excluded from court eligibility');
 const contracts=structuredClone(managerData.contracts);team.roster.slice(4).forEach(n=>managerData.contracts[n].years=0);
 check(!prepareContractedLineup()&&!practiceCanStart(team)&&simulateNextUserGame()===false,'insufficient contracted starters block games and practice');
 renderBenchPanel();check(has(benchPanel,'VACANT'),'vacant starting position shown');
 managerData.contracts=contracts;managerData.contracts[starter].years=2;prepareContractedLineup();
 check(franchiseSeasons(team,starter)===1,'initial roster tenure tracked');
 seasonState.seasonNumber=4;check(franchiseSeasons(team,starter)===4,'tenure grows by season');
 managerData.franchiseTenureStarts[starter]={team:code,season:3};check(franchiseSeasons(team,starter)===2,'arrival record determines tenure');
 // MVP records are season/team specific and old unknown history stays unknown.
 seasonState.champion=code;seasonState.championHistory=[{season:4,team:code,city:team.city,name:team.name},{season:2,team:code,city:team.city,name:team.name}];
 seasonState.finalsPlayerStats={a:{name:starter,team:code,gp:2,pts:50,reb:10,ast:7},b:{name:reserve,team:code,gp:2,pts:8},c:{name:'Other',team:other.short,gp:2,pts:100}};
 managerCareerGeneratePlayerAwards();recoverChampionshipMvpHistory();
 check(seasonState.championHistory[0].finalsMvp===starter&&!seasonState.championHistory[1].finalsMvp,'Finals MVP stored correctly without inventing older awards');
 seasonPanel.replaceChildren();renderChampionshipHistory();check(has(seasonPanel,'FINALS MVP')&&has(seasonPanel,starter)&&has(seasonPanel,'Not recorded'),'history shows MVP and unknown legacy details');
 // Draft picks may differ from prospect generation round.
 seasonState.phase='draft';seasonState.draft=[{name:'Pick Slot',round:1,team:code,originalTeam:other.short},{name:'Rookie One',round:3,team:other.short,position:'PG',overall:78,age:19,potential:90},{name:'Rookie Two',round:1,team:code,position:'C',overall:66,age:20,potential:75}];
 seasonState.draftPick=0;managerData.salaryCap=100000000;
 const priorRoster=team.roster.slice();team.roster=priorRoster.slice(0,5);
 draftPlayer(1);check(managerData.draftOrigins['Rookie One'].round===1&&managerData.draftOrigins['Rookie One'].pick===1&&managerData.draftOrigins['Rookie One'].team===code,'actual traded pick selection round and selecting franchise recorded');
 seasonState.draft[1].team=other.short;seasonState.draftPick=2;seasonState.draft[2].round=3;draftPlayer(2);
 check(seasonState.phase==='complete','draft completes after final pick');
 const report=draftCompletionSummary();check(report.rows.length===2&&report.annual===5000000&&report.total===10000000,'draft salary totals use signed rookie contracts');
 seasonPanel.replaceChildren();renderDraftCompletion();check(has(seasonPanel,'DRAFT COMPLETE')&&has(seasonPanel,'$5M annual')&&has(seasonPanel,'$10M total')&&has(seasonPanel,'Rookie Two'),'draft completion view displays choices and both salary totals');
 check(franchiseSeasons(team,'Rookie One')===0,'offseason arrival starts next season');
 const saved=managerData.draftOrigins['Rookie One'];seasonState.draft=[];check(rememberDraftOrigins()['Rookie One']===saved,'draft origin retained after draft clears');
 renderRosterProfile(activePlayerByName('Rookie One'),0);check(has(seasonPanel,'SEASONS WITH TEAM')&&has(seasonPanel,'ORIGINAL DRAFTING FRANCHISE')&&has(seasonPanel,'ROUND 1 · PICK 1')&&has(seasonPanel,'JOINS NEXT SEASON'),'drafted rookie profile immediately shows tenure and exact original draft history');
 // Eliminated teams dim globally, even in early rounds they won.
 const e=TEAMS.filter(t=>t.conference==='Eastern').slice(0,4).map(t=>t.short),w=TEAMS.filter(t=>t.conference==='Western').slice(0,4).map(t=>t.short);
 seasonState.playoffSeeds={Eastern:e,Western:w};seasonState.series={'East First Round 1':{a:e[0],b:e[3],done:true,winner:e[0],aw:1,bw:0},'East First Round 2':{a:e[1],b:e[2],done:true,winner:e[1],aw:1,bw:0},'Eastern Conference Finals':{a:e[0],b:e[1],done:true,winner:e[1],aw:1,bw:2}};
 seasonPanel.replaceChildren();renderVisualPlayoffBracket();
 const dim=all(seasonPanel,x=>x.className==='playoff-eliminated');
 check(dim.filter(x=>has(x,e[0])).length===2&&dim.every(x=>x.style.opacity==='.48')&&!dim.some(x=>has(x,e[1])),'eliminated teams dim in every bracket round, active winner remains bright');
 // Audio checks with simulated Web Audio; no audio hardware required.
 const starts=[],stops=[],param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}),node=()=>({connect(){},disconnect(){},frequency:param(),Q:param(),gain:param(),start(at){starts.push(at)},stop(at){stops.push(at)}});
 globalThis.AudioContext=class{constructor(){this.currentTime=2;this.sampleRate=100;this.destination={};this.state='running'}createGain(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBiquadFilter(){return node()}createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}}};
 gameSettings.sfxVolume=50;audioContext=null;
 const target=document.createElement('div');renderTrophyCelebration(target,team);check(starts.length===5&&Math.abs(Math.max(...stops)-3.8)<.01,'victory fanfare and bounded brief crowd cheer scheduled');
 renderTrophyCelebration(target,team);check(starts.length===5,'sound plays once per championship');
 gameSettings.sfxVolume=0;check(!playChampionshipSound()&&starts.length===5,'victory sound respects effects mute');

 // A roster slot is not a player identity. A replacement must not reset the
 // prior occupant's season stats, or the incoming player's stint elsewhere.
 beginNewCareer(TEAMS[0].short);
 const released=homeTeam.roster.at(-1),rival=TEAMS.find(t=>t.short==='LA'),replacement=rival.roster.at(-1),recruitIndex=rival.roster.length-1;
 const credit=(t,name,pts,reb)=>updateSeasonPlayerStats(t,pts,null,0,[{name,pts,reb,min:12}]);
 const rows=(t,name)=>Object.values(seasonState.playerStats).filter(p=>p.team===t.short&&p.name===name);
 credit(homeTeam,released,17,4);credit(rival,replacement,13,2);
 releaseReserve(released);scoutProspect(rival.short,replacement,recruitIndex);recruitProspect(rival.short,replacement,recruitIndex);
 check(homeTeam.roster.includes(replacement),'scouted reserve replaces released player');
 credit(homeTeam,replacement,9,1);saveCareer();
 check(loadCareer()&&rows(homeTeam,released).length===1&&rows(homeTeam,released)[0].pts===17&&rows(homeTeam,released)[0].reb===4,'recruitment preserves released player totals through save and reload');
 check(rows(homeTeam,replacement).length===1&&rows(homeTeam,replacement)[0].pts===9&&rows(rival,replacement).length===1&&rows(rival,replacement)[0].pts===13,'recruited player keeps separate franchise stints');
 releaseReserve(replacement);
 seasonState.phase='draft';
 seasonState.draft=[{name:'Drafted Replacement',team:homeTeam.short,originalTeam:homeTeam.short,round:3,overall:66,age:19,potential:79,position:'C'}];
 seasonState.draftPick=0;
 draftPlayer(0);
 check(homeTeam.roster.includes('Drafted Replacement')&&rows(homeTeam,released).length===1&&rows(homeTeam,released)[0].pts===17,'draft selection reuses vacant roster slot without erasing previous player totals');
 check(rows(homeTeam,replacement)[0].pts===9,'draft selection leaves recruited stint untouched');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q341-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
