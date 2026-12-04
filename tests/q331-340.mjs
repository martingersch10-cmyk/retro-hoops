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
 const results=[],check=(b,m)=>{if(!b)throw Error(m);results.push(m)},all=(el,p)=>{if(!el)return [];if(typeof el==='string')return p(el)?[el]:[];return [...(p(el)?[el]:[]),...(el.children||[]).flatMap(x=>all(x,p))]},has=(el,t)=>all(el,x=>typeof x==='string'?x.includes(t):typeof x.textContent==='string'&&x.textContent.includes(t)).length>0;
 beginNewCareer(TEAMS[0].short);const code=homeTeam.short,opponent=TEAMS.find(t=>t!==homeTeam),year=seasonState.seasonNumber;
 // Preserved choices: valuation, fixed salaries and combined record only.
 const id=pickId(code,year+3,1);check(Math.abs(pickMarketValue(id,'developing')-68*Math.pow(.86,3))<1e-8,'existing future pick valuation preserved');
 check(playoffHeadToHeadText(regularHeadToHead(code,opponent.short,[{games:[{home:code,away:opponent.short,played:true,homeScore:83,awayScore:71}]}])).includes('1–0')&&!playoffHeadToHeadText({games:1,wins:1,losses:0}).includes('83'),'playoff preview remains combined record');
 startDevelopmentSeason();check(seasonOverallChanges().map(r=>r.name).join('|')===homeTeam.roster.join('|'),'development report remains roster order');
 const player=home[0],contract=defaultContract(player.name,player.stats.salary);managerData.contracts[player.name]={...contract,years:1};
 managerData.salaryCap=100000000;const demanded=contractSalaryDemand(tradePlayerProfile(homeTeam,player.name));check(renewPlayerContract(player.name,2)&&managerData.contracts[player.name].salary===demanded,'fixed extension salary remains exact demand');
 // Badge appears on expired roster player, not final-year or renewed players.
 const expired=home[0].name,finalYear=home[1].name;
 managerData.contracts[expired].years=0;managerData.contracts[finalYear]={...defaultContract(finalYear),years:1};
 check(expiredContractBadge(expired)?.textContent==='CONTRACT EXPIRED'&&!expiredContractBadge(finalYear),'badge distinguishes expired from final year');
 seasonState.view='roster';renderSeasonPanel();
 const badges=all(seasonPanel,x=>x.className==='expired-contract-badge');
 check(badges.length===1&&has(badges[0].parentElement,expired),'only expired roster card shows badge');
 renderRosterProfile(player,0);check(all(seasonPanel,x=>x.className==='expired-contract-badge').length===1,'expired badge shown on player profile');
 check(renewPlayerContract(expired,2)&&!expiredContractBadge(expired),'renewal removes expired badge');
 seasonState.view='roster';renderSeasonPanel();check(!all(seasonPanel,x=>x.className==='expired-contract-badge').length,'badge disappears from roster after renewal');
 // Deterministic fake clock, animation handles, and click handlers.
 const proto=Object.getPrototypeOf(document.createElement('div')),oldTimeout=globalThis.setTimeout,oldClear=globalThis.clearTimeout;
 let next=0,clock=new Map(),animations=[],cancelled=0;
 proto.animate=function(frames,options){animations.push(options);return {cancel(){cancelled++}};};
 globalThis.setTimeout=(fn,ms)=>{clock.set(++next,{fn,ms});return next;};globalThis.clearTimeout=id=>clock.delete(id);
 const runTimer=delay=>{const pair=[...clock].find(([k,v])=>v.ms===delay);if(!pair)throw Error('timer missing: '+delay);clock.delete(pair[0]);pair[1].fn();};
 try{
  window.matchMedia=()=>({matches:false});delete managerData.trophyCelebrationKey;
  seasonPanel.replaceChildren();renderTrophyCelebration(seasonPanel,homeTeam);
  const skip=all(seasonPanel,x=>x.textContent==='SKIP CELEBRATION')[0];check(skip.disabled&&animations.length===19,'skip initially disabled during trophy animation');
  skip.listeners.click[0]();check(cancelled===0&&has(seasonPanel,'SKIP CELEBRATION'),'early programmatic click cannot skip');
  runTimer(2000);check(!skip.disabled,'skip becomes available at exactly two seconds');
  skip.listeners.click[0]();check(cancelled===19&&!has(seasonPanel,'SKIP CELEBRATION')&&has(seasonPanel,'CHAMPIONSHIP TROPHY'),'skip clears all animation and keeps trophy visible');
  check(clock.size===0,'skip cancels pending timers');
  delete managerData.trophyCelebrationKey;seasonPanel.replaceChildren();renderTrophyCelebration(seasonPanel,homeTeam);
  check(![...clock.values()].some(t=>t.ms===1200),'the finish timer is not queued before Skip is enabled');runTimer(2000);runTimer(1200);check(cancelled===38&&!has(seasonPanel,'SKIP CELEBRATION')&&clock.size===0,'natural finish clears skip and animation');
  delete managerData.trophyCelebrationKey;window.matchMedia=()=>({matches:true});seasonPanel.replaceChildren();renderTrophyCelebration(seasonPanel,homeTeam);
  check(has(seasonPanel,'CHAMPIONSHIP TROPHY')&&!has(seasonPanel,'SKIP CELEBRATION')&&clock.size===0,'reduced motion static trophy and no timer');
 }finally{globalThis.setTimeout=oldTimeout;globalThis.clearTimeout=oldClear;}
 // AI finals: actual production path persists each game and final result in championship record.
 const a=TEAMS.find(t=>t!==homeTeam),b=TEAMS.find(t=>t!==homeTeam&&t!==a);seasonState.phase='finals';seasonState.eastFinal={winner:a.short};seasonState.westFinal={winner:b.short};seasonState.series={};managerData.playoffGameArchive=[];
 simulatePlayoffStage();const aiFinal=seasonState.series['Championship Finals'],aiChamp=seasonState.championHistory[0],data=aiChamp.finals;
 check(aiFinal.done&&aiChamp.team===aiFinal.winner&&data.opponent===(aiFinal.winner===a.short?b.short:a.short),'AI finals championship record includes correct opponent');
 check(data.wins===2&&data.losses===aiFinal.aw+aiFinal.bw-2&&data.games.length===data.wins+data.losses,'AI final series score and complete game list recorded');
 check(data.games.every((g,i)=>g.game===i+1&&g.homeScore!==g.awayScore&&[a.short,b.short].includes(g.home)&&[a.short,b.short].includes(g.away)),'AI final results store actual score and home-away order');
 check(managerData.playoffGameArchive.length===0,'no additional AI box score/statistics archive');
 const frozen=JSON.stringify(data);aiFinal.games[0].homeScore+=99;check(JSON.stringify(aiChamp.finals)===frozen,'championship history is an immutable copy of recorded scores');
 seasonPanel.replaceChildren();renderChampionshipHistory();check(has(seasonPanel,'FINALS OPPONENT')&&has(seasonPanel,'FINAL SERIES 2–'+data.losses)&&has(seasonPanel,'GAME 1 ·'),'championship history renders opponent, series and per-game result');
 check(saveCareer()&&decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY),true).seasonState.championHistory[0].finals.games.length===data.games.length,'history persists in autosave');
 // Current legacy, complete historical archive, partial data, and older unknown.
 const lg=[{season:99,series:'Championship Finals',game:1,home:code,away:opponent.short,homeScore:81,awayScore:70},{season:99,series:'Championship Finals',game:2,home:opponent.short,away:code,homeScore:71,awayScore:82}];
 const old=championshipFinalsDetails(code,99,null,lg);check(old.wins===2&&old.losses===0&&old.opponent===opponent.short,'legacy complete game archive recovers actual series');
 check(championshipFinalsDetails(code,99,null,lg.slice(0,1)).wins===null,'partial historical archive does not invent series score');
 check(championshipFinalsDetails(code,98,null,lg)===null,'older unresolved championship stays unknown');
 const oldSeries={a:code,b:opponent.short,aw:2,bw:1,done:true,winner:code};
 check(championshipFinalsDetails(code,98,oldSeries,lg).losses===1&&championshipFinalsDetails(code,98,oldSeries,lg).games.length===0,'legacy current series preserves known aggregate without invented game scores');
 const legacyCurrent={season:year,team:aiChamp.team,city:aiChamp.city,name:aiChamp.name};
 seasonState.championHistory.push(legacyCurrent);recoverChampionshipFinalsHistory();
 check(legacyCurrent.finals?.wins===2&&legacyCurrent.finals.opponent===data.opponent,'legacy current season result recovered before series reset');
 seasonState.championHistory.pop();
 seasonState.championHistory.push({season:98,team:code,city:homeTeam.city,name:homeTeam.name});seasonPanel.replaceChildren();renderChampionshipHistory();check(has(seasonPanel,'Opponent and game results were not recorded'),'older championship shows missing-data message');
 // Live recorded game plus simulated user finals integrates with normal archive.
 seasonState.seasonNumber=year+1;seasonState.phase='finals';seasonState.eastFinal={winner:code};seasonState.westFinal={winner:opponent.short};seasonState.series={};seasonState.champion=null;
 const live=playSeries('Championship Finals',code,opponent.short,2);
 awayTeam=opponent;rebuildOpponent();homeScore=81;awayScore=70;
 const fixture={home:opponent.short,away:code,playoffKey:'Championship Finals'};
 saveLiveMatchBox(fixture);saveLiveMatchBox(fixture);
 check(live.games.length===1&&live.games[0].homeScore===70&&live.games[0].awayScore===81,'live away final records correct scores only once');
 recordPlayoffGame('Championship Finals',true);
 for(let i=0;i<2&&seasonState.phase==='finals';i++)choosePlayoffGame(false);
 const userChamp=seasonState.championHistory[0];
 check(seasonState.phase==='draft'&&userChamp.season===year+1&&userChamp.finals.games.length===userChamp.finals.wins+userChamp.finals.losses,'mixed live and simulated user final fully recorded');
 check(userChamp.finals.games[0].awayScore===81,'first live result retained after simulation');
 // Scouting stays limited to public overall and position sort options.
 seasonPanel.replaceChildren();renderDraftSort();const sort=all(seasonPanel,x=>x.tagName==='SELECT')[0];
 check(sort.children.map(x=>x.value).join('|')==='original|rating|position','no additional potential sorting');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q331-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
