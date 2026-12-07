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



 beginNewCareer(TEAMS[0].short);const team=homeTeam,other=TEAMS.find(t=>t!==team),third=TEAMS.find(t=>t!==team&&t!==other),code=team.short;
 const player=home[0];player.animationStartX=0;player.animationStartY=0;player.x=8;player.y=1;
 check(sprintBodyLean(player,'sprint')>.16&&sprintBodyLean(player,'run')===0,'sprinting adds forward body lean without changing walk pose');
 player.x=-8;check(sprintBodyLean(player,'sprint')<-.16,'left sprint leans left');
 check(isSidewaysDefense(0,5,10,0)&&isSidewaysDefense(5,0,0,10)&&!isSidewaysDefense(5,0,10,0)&&!isSidewaysDefense(-5,0,10,0),'sideways is measured relative to the ball, not merely the court axis');
 check(movementPose(true,true,true,false,true)==='slide'&&movementPose(true,true,true,false,false)==='sprint'&&movementPose(true,true,false,false,false)==='run','lateral defense slides at any speed; forward/back movement runs');
 // Game-winning replay timing, unchanged full-court frames, optional highlights and immediate skip.
 running=true;activeSeasonFixture={home:code,away:other.short};currentQuarter=4;remaining=1;homeScore=60;awayScore=62;
 recentReplayFrames=[{frame:document.createElement('canvas'),at:performance.now()-100}];rememberWinningShot(home[0],3);
 const clip=winningReplay;check(clip?.durationMs===4000&&clip.frames.every(f=>f.width===320&&f.height===180||f===clip.frames[0]),'decisive replay is four seconds and uses full-court canvas');
 check(replayPlayback(clip,0).index===0&&!replayPlayback(clip,3999).done&&replayPlayback(clip,4000).done,'replay starts immediately and ends at four seconds');
 check(replayPlayback(clip,3999).index===clip.frames.length-1,'last replay frame held until expiry');
 const normal={frames:clip.frames};check(!replayPlayback(normal,130*(normal.frames.length+5)-1).done&&replayPlayback(normal,130*(normal.frames.length+5)).done,'ordinary highlight duration unchanged');
 running=false;homeScore=63;check(playWinningReplay()&&!!replayPanel,'winner opens full-court replay automatically');
 const skip=all(replayPanel,x=>x.textContent==='CLOSE REPLAY')[0];skip.onclick();check(!replayPanel&&!paused,'skip works immediately, without minimum playback');resetMatchPresentation();
 // AI protection before the next game only.
 other.roster=other.roster.slice(0,8);const originals=other.roster.slice();originals.forEach((n,i)=>{const p=leaguePlayerProfile(n,i);p.developmentRecoveryGames=3;managerData.contracts[n]={salary:1000000,years:2};});
 const before=other.roster.slice();recordAIPlayerDevelopment(other,false,null,[]);check(other.roster.join('|')===before.join('|'),'postgame development does not sign replacements');
 awayTeam=other;practiceMode=null;resetOpponentStrategy();
 check(away.length===5&&away.every(p=>isEmergencyReplacement(p.name)&&playerOverall(p)===40&&playerSalary(p.name)===0),'live pregame supplies five healthy unpaid 40 OVR replacements');
 check(originals.every(n=>other.roster.includes(n)),'AI keeps injured players under contract');
 originals.forEach(n=>leaguePlayerProfile(n).developmentRecoveryGames=0);simulateSeasonScorePair(other,third);
 check(!other.roster.some(isEmergencyReplacement)&&other.roster.length===originals.length,'simulated pregame removes unnecessary emergency players');
 third.roster.slice(0,6).forEach(n=>leaguePlayerProfile(n).developmentRecoveryGames=3);simulateSeasonScorePair(other,third);
 check(third.roster.filter((n,i)=>aiPlayerEligible(n,i)).length>=5&&third.roster.some(isEmergencyReplacement),'both AI teams in simulation checked before tipoff');
 // Legacy checkpoints included recovering reserves. Resuming must not recalculate the pregame roster.
 const fix=seasonState.fixtures.flatMap(r=>r.games).find(g=>!g.played&&[g.home,g.away].includes(code));
 activeSeasonFixture=fix;awayTeam=seasonTeamByCode[fix.home===code?fix.away:fix.home];
 const oldReserve=awayTeam.roster.at(-1);leaguePlayerProfile(oldReserve).injuryDaysRemaining=6;
 resetOpponentStrategy({restoring:true});
 check(opponentBench.some(p=>p.name===oldReserve),'legacy checkpoint keeps the originally saved bench pool');
 currentQuarter=2;running=true;quarterBreak=true;homeScore=29;awayScore=25;
 loadedQuarterCheckpoint=makeQuarterCheckpoint();running=false;
 check(restoreQuarterCheckpoint()&&running&&quarterBreak&&homeScore===29&&awayScore===25&&opponentBench.some(p=>p.name===oldReserve),'quarter reload restores legacy score and rotation without running pregame protection');
 running=false;quarterBreak=false;paused=false;activeSeasonFixture=null;
 // Draft report isolates franchise and preserves trades and salary totals.
 seasonState.phase='complete';seasonState.draft=[{name:'Home Rookie',selected:true,draftedBy:code,selectionNumber:1,salary:4000000,draftContractYears:2},{name:'Away Rookie',selected:true,draftedBy:other.short,selectionNumber:2,salary:4000000,draftContractYears:2}];seasonState.draftPick=2;
 managerData.draftPlayerAcquisitions=[{season:1,team:code,name:'Home Acquisition'},{season:1,team:other.short,name:'Away Acquisition'},{season:0,team:code,name:'Old Acquisition'}];
 archiveDraftCompletion();seasonState.seasonNumber=2;seasonState.phase='regular';seasonState.draft=[];seasonPanel.replaceChildren();renderDraftCompletion();
 check(has(seasonPanel,'Home Rookie')&&has(seasonPanel,'Home Acquisition')&&!has(seasonPanel,'Away Rookie')&&!has(seasonPanel,'Away Acquisition')&&!has(seasonPanel,'Old Acquisition'),'previous report lists only current franchise selections and acquisitions');
 const report=retainedDraftReports()[0].report;check(report.annual===4000000&&report.total===8000000,'previous draft totals exclude other franchises');
 homeTeam=other;check(retainedDraftReports().length===0,'changing franchises cannot expose old franchise draft summary');homeTeam=team;
 // Rookie marker expires after first season; award history metadata is retained.
 const name=team.roster[0];managerData.rookieSeasons={[name]:2};const rookie=activePlayerByName(name);
 seasonState.seasonNumber=1;seasonState.phase='complete';check(isRookieProfile(name),'newly drafted players shown as rookies before their first season');
 seasonState.seasonNumber=2;seasonState.phase='regular';renderRosterProfile(rookie,0);
 check(all(seasonPanel,x=>x.className==='rookie-status-badge').length===1&&has(seasonPanel,'CAREER AVERAGES')&&has(seasonPanel,'SEASON STATISTICS'),'rookie marker appears while existing profile stats remain');
 seasonState.phase='complete';check(!isRookieProfile(name),'rookie status ends after first season');
 seasonState.seasonNumber=3;seasonState.phase='regular';renderRosterProfile(rookie,0);check(!all(seasonPanel,x=>x.className==='rookie-status-badge').length&&managerData.rookieSeasons[name]===2,'rookie marker gone next season but award history preserved');

 // A starter injury must never leave a modal with no legal way to resume.
 beginNewCareer(TEAMS[0].short);
 const reserves=benchPlayers.slice();
 check(reserves.length>0,'injury test has reserves');
 for(const p of reserves)managerData.contracts[p.name]={salary:1000000,years:0};
 running=true;paused=false;quarterBreak=false;inbound=null;
 const injured=home[0];injured.stats.injuryDaysRemaining=40;stopForSeriousInjury(injured);
 let injuryPanel=all(document.body,x=>x.id==='serious-injury-stop')[0];
 const resumeShort=all(injuryPanel,x=>x.tagName==='BUTTON')[0];
 check(resumeShort?.textContent==='RESUME SHORT-HANDED','expired reserves must not block resuming after an injury');
 resumeShort.onclick();
 check(!paused&&!injuryStopPlayer&&home.includes(injured)&&!eligibleOnCourt(injured),'injured starter remains unavailable when resuming short-handed');
 if(reserves.length>1){
  const cleared=reserves.at(-1);managerData.contracts[cleared.name].years=1;
  const second=home[1];second.stats.injuryDaysRemaining=40;stopForSeriousInjury(second);
  injuryPanel=all(document.body,x=>x.id==='serious-injury-stop')[0];
  const picker=all(injuryPanel,x=>x.tagName==='SELECT')[0];
  check(picker?.children.length===1&&picker.children[0].value===cleared.name,'injury replacement picker excludes expired reserves and retains eligible ones');
  all(injuryPanel,x=>x.tagName==='BUTTON')[0].onclick();
  check(!paused&&!injuryStopPlayer&&home.includes(cleared)&&!home.includes(second),'a contracted reserve can replace the injured starter and resume play');
 }

 // The same contract constraint applies to mandatory foul-out substitutions.
 for(const p of benchPlayers)managerData.contracts[p.name]={salary:1000000,years:0};
 const disqualified=home.find(eligibleOnCourt);
 gameStat(disqualified).fouls=6;
 benchPanel.classList.remove('open');forcedSubPlayer=null;
 beginInbound('home',58,270);
 update(.016);
 check(!forcedSubPlayer&&inbound.count>0&&!eligibleOnCourt(disqualified),'foul-out with only expired reserves keeps the inbound playable short-handed');

 // Tip Off can fill just the injured starter slots without touching career totals.
 running=false;paused=false;inbound=null;activeSeasonFixture=null;
 for(const p of home.concat(benchPlayers)){p.stats.injuryDaysRemaining=0;managerData.contracts[p.name]={salary:1000000,years:1};}
 const unavailableStarter=home[0],expiredReserve=benchPlayers[0],healthyReserve=benchPlayers[1],untouched=home.slice(1).map(p=>p.name);
 unavailableStarter.stats.injuryDaysRemaining=15;managerData.contracts[expiredReserve.name].years=0;healthyReserve.stats.passing=93;
 const seasonTotals=JSON.stringify(seasonState.playerStats);
 check(prepareHealthyLineup()&&home[0].name===healthyReserve.name&&home[0].stats.passing===93&&home.slice(1).map(p=>p.name).join('|')===untouched.join('|'),'Tip Off promotes a healthy contracted reserve while preserving the other starters and their stats');
 check(benchPlayers.some(p=>p.name===unavailableStarter.name&&p.stats.injuryDaysRemaining===15)&&JSON.stringify(seasonState.playerStats)===seasonTotals,'Tip Off preserves the injured player and accumulated season stats');
 home[0].stats.injuryDaysRemaining=20;benchPlayers.forEach(p=>p.stats.injuryDaysRemaining=20);
 const rosterBefore=homeTeam.roster.slice();
 check(!prepareHealthyLineup()&&homeTeam.roster.join('|')===rosterBefore.join('|'),'Tip Off rejects a genuine shortage without changing the roster');

 // Neither simulation may create a result or advance a date without five eligible players.
 seasonState.phase='regular';seasonState.round=0;seasonState.lastMatchBox=null;coaching.day=1;
 buildSeasonSchedule();
 const simDay=coaching.day,playedBefore=seasonState.fixtures.flatMap(r=>r.games).filter(g=>g.played).length;
 check(simulateNextUserGame()===false&&seasonState.view==='roster'&&coaching.day===simDay&&seasonState.round===0&&!seasonState.lastMatchBox&&seasonState.fixtures.flatMap(r=>r.games).filter(g=>g.played).length===playedBefore,'regular simulation routes a short roster away before recording a result');
 seasonState.standings[homeTeam.short].w=40;startPlayoffs();simulatePlayoffStage();
 const seriesBefore=JSON.stringify(seasonState.series);
 choosePlayoffGame(false);
 check(seasonState.phase==='playoffs'&&seasonState.view==='roster'&&coaching.day===simDay&&!seasonState.lastMatchBox&&JSON.stringify(seasonState.series)===seriesBefore,'playoff simulation cannot record a game or advance a series with a short roster');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q391-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
