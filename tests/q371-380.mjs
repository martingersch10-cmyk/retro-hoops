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

 beginNewCareer(TEAMS[0].short);const team=homeTeam,code=team.short,other=TEAMS.find(t=>t!==team);
 team.roster=team.roster.slice(0,6);prepareContractedLineup();
 const initial=team.roster.slice();home.slice(0,3).forEach(p=>p.stats.injuryDaysRemaining=50);
 const originalPayroll=teamPayroll();managerData.salaryCap=originalPayroll;
 check(emergencyRosterPlan().needed===2&&emergencyRosterPlan().signable===2&&emergencyRosterPlan().eligible,'necessary replacements eligible at full salary cap');
 seasonPanel.replaceChildren();renderEmergencyRosterOffer();
 const selects=all(seasonPanel,x=>x.tagName==='SELECT');
 check(selects.length===2&&selects.every(s=>s.children.map(x=>x.value).join('|')==='|PG|SG|SF|PF|C'),'each position menu contains all five positions');
 check(ensureEmergencyRoster(['PG','C'])&&team.roster.length===8,'regular-season replacements fill normal eight-player roster');
 const replacements=team.roster.filter(isEmergencyReplacement),a=replacements[0],b=replacements[1];
 check(teamPayroll()===originalPayroll&&capChargedPayroll()===originalPayroll&&emergencySalaryException()===0,'both emergency salaries are zero');
 check(replacements.every(n=>trainingSummaryAttributes.every(k=>activePlayerByName(n).stats[k]===40)&&playerProfileOverall(activePlayerByName(n).stats)===40&&fixedPlayerPotential(n,activePlayerByName(n).stats)===40&&playerSalary(n)===0),'all emergency skill ratings and potential exactly 40 with zero salary');
 const emergencyPlayer=activePlayerByName(a);
 improveHomeAttribute(emergencyPlayer,'shooting',20);check(addPlayerXP(emergencyPlayer,10000)===0&&emergencyPlayer.stats.shooting===40,'emergency players cannot develop beyond 40');
 const position=positionRecord(emergencyPlayer);position.focus='SG';
 trainPlayerPosition(emergencyPlayer,15);
 check(positionProficiency(position,'SG')===0,'emergency players cannot develop secondary positions');
 const role=playerRoleCard(emergencyPlayer,team.roster.indexOf(a));
 check(all(role,x=>x.textContent==='SET POSITION TRAINING')[0].disabled,'emergency player position training control disabled');
 const regular=activePlayerByName(initial[0]),regularPosition=positionRecord(regular);regularPosition.focus='C';
 trainPlayerPosition(regular,15);check(positionProficiency(regularPosition,'C')===15,'regular players still develop secondary positions');
 // Simulate an old save containing a paid emergency player and boosted attributes.
 position.progress.SG=15;
 managerData.contracts[a].salary=1000000;emergencyPlayer.stats.salary=1000000;emergencyPlayer.stats.shooting=65;managerData.leaguePlayerProfiles[a].shooting=65;managerData.fixedPlayerPotentials[a]=80;emergencyPlayer.stats.condition=63;
 check(saveCareer()&&loadCareer(),'legacy paid replacement save reloads');
 check(playerSalary(a)===0&&activePlayerByName(a).stats.salary===0&&activePlayerByName(a).stats.condition===63&&trainingSummaryAttributes.every(k=>activePlayerByName(a).stats[k]===40)&&fixedPlayerPotential(a,activePlayerByName(a).stats)===40&&managerData.leaguePlayerProfiles[a].shooting===40,'legacy replacement converted without resetting condition or changing term');
 check(positionRecord(activePlayerByName(a)).focus===null&&positionProficiency(positionRecord(activePlayerByName(a)),'SG')===0,'old emergency secondary training is cleared on reload');
 check(!canReleaseEmergency(a)&&!releaseReserve(a)&&team.roster.includes(a),'cannot release a replacement while still needed');
 check(!renewPlayerContract(initial[0],3),'emergency cap exception cannot fund normal contract extension');
 activePlayerByName(initial[2]).stats.injuryDaysRemaining=0;
 check(canReleaseEmergency(a)&&canReleaseEmergency(b),'manager may release either replacement after recovery');
 check(team.roster.includes(a)&&team.roster.includes(b),'recovery does not automatically release replacements');
 const stat=activePlayerByName(initial[0]).stats;stat.shooting=92;
 check(releaseReserve(a)&&!team.roster.includes(a)&&!managerData.contracts[a]&&team.roster.includes(b),'release selected starter while retaining other replacement');
 check(home.some(p=>p.name===initial[2])&&home.every(p=>p.stats.injuryDaysRemaining===0),'releasing a starter promotes the recovered reserve instead of an earlier injured reserve');
 check(activePlayerByName(initial[0]).stats.shooting===92&&emergencySalaryException()===0,'release preserves remaining player stats and payroll');
 // Full regular-season roster permits no more than 8; draft offseason permits up to 10.
 for(const p of home.concat(benchPlayers))if(p.name)p.stats.injuryDaysRemaining=60;
 check(emergencyRosterPlan().needed===5&&emergencyRosterPlan().signable===1,'regular season caps partial signings at available roster slots');
 check(ensureEmergencyRoster(['SF'])&&team.roster.length===8&&!emergencyRosterPlan().eligible,'cannot exceed regular roster limit');
 seasonState.phase='complete';check(emergencyRosterPlan().signable===2&&emergencyRosterPlan().eligible,'offseason uses normal ten-player roster limit');
 check(ensureEmergencyRoster(['SG','PF'])&&team.roster.length===10&&!emergencyRosterPlan().eligible,'cannot exceed offseason roster limit');
 // Old unclaimed rookies expire, signed players retain normal market access.
 managerData.undraftedOrigins={OldUnsigned:{season:1},OldSigned:{season:1,signedTeam:other.short},CurrentUnsigned:{season:2}};
 seasonState.seasonNumber=2;check(!undraftedRecruitmentEligible('OldUnsigned')&&undraftedRecruitmentEligible('OldSigned')&&undraftedRecruitmentEligible('CurrentUnsigned')&&undraftedRecruitmentEligible('OrdinaryVeteran'),'unsigned undrafted recruitment restricted to own offseason');
 managerData.opponentFreeAgents=['OldUnsigned'];managerData.rosterMarketProcessed=0;
 seasonState.phase='regular';constructOpponentRosters();check(managerData.rosterMarketProcessed===0,'AI rookie market does not run during regular season');
 seasonState.phase='complete';seasonState.draft=[];seasonState.draftPick=0;constructOpponentRosters();
 check(!managerData.opponentFreeAgents.includes('OldUnsigned')&&!TEAMS.some(t=>t.roster.includes('OldUnsigned')),'expired unclaimed prospect removed from market');
 // Draft profile navigation returns to previous screen and scroll offset.
 seasonState.view='draft';seasonState.draft=[{name:initial[0],selected:true,draftedBy:code,selectionNumber:1,draftRound:1,position:'PG',overall:75,age:20,potential:80}];seasonState.draftPick=1;
 seasonPanel.scrollTop=172;openDraftSummaryProfile(initial[0]);
 const back=all(seasonPanel,x=>x.textContent==='← BACK TO DRAFT SUMMARY')[0];
 check(!!back,'draft profile contains back control');seasonState.view='roster';seasonPanel.scrollTop=0;back.listeners.click[0]();
 check(seasonState.view==='draft'&&seasonPanel.scrollTop===172,'back restores originating screen and scroll position');
 managerData.franchiseTenureStarts[initial[0]]={team:code,season:1};seasonState.seasonNumber=10;seasonState.view='roster';renderSeasonPanel();
 check(!has(seasonPanel,'FRANCHISE VETERAN'),'tenure badge not shown in roster list');
 renderRosterProfile(activePlayerByName(initial[0]),team.roster.indexOf(initial[0]));check(has(seasonPanel,'10-SEASON FRANCHISE VETERAN'),'tenure badge remains profile-only');
 // Jersey preference: known prior number wins, except for a number occupied or retired.
 const rookie='Rookie Preferred Number';team.roster=team.roster.slice(0,5);managerData.leaguePlayerProfiles[rookie]={jerseyNumber:79};team.roster.push(rookie);
 check(franchiseJerseyNumber(team,rookie)===79,'rookie assigned previous available number');
 const second='Rookie Number Conflict';managerData.leaguePlayerProfiles[second]={jerseyNumber:79};team.roster.push(second);
 check(franchiseJerseyNumber(team,second)!==79,'occupied previous number falls back');
 const third='Rookie Retired Conflict';managerData.leaguePlayerProfiles[third]={jerseyNumber:98};managerData.retiredJerseys[code]=[{number:98,name:'Legend'}];team.roster.push(third);
 check(franchiseJerseyNumber(team,third)!==98,'retired previous number falls back');
 const transfer='Previously Numbered Player';managerData.franchiseTenureStarts[transfer]={team:other.short,season:1};managerData.jerseyNumbers[other.short]??={};managerData.jerseyNumbers[other.short][transfer]=97;team.roster.push(transfer);
 check(franchiseJerseyNumber(team,transfer)===97,'previous franchise jersey number preferred');
 // No bracket navigation added.
 const e=TEAMS.filter(t=>t.conference==='Eastern').slice(0,4).map(t=>t.short),w=TEAMS.filter(t=>t.conference==='Western').slice(0,4).map(t=>t.short);
 seasonState.playoffSeeds={Eastern:e,Western:w};seasonPanel.replaceChildren();renderVisualPlayoffBracket();
 check(!all(seasonPanel,x=>x.tagName==='BUTTON').length,'playoff bracket remains display-only');

 return results;
}
`;
const temp=path.replace('game.js','game.test-q371-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
