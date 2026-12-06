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
 const third=pickId(code,year+3,1),fourth=pickId(code,year+4,1);
 check(tradablePicks(code).includes(third)&&!tradablePicks(code).includes(fourth),'three-season pick limit includes third and excludes fourth');
 const p={...emptyPackage(opponent.short),givePicks:[third],getPicks:[pickId(opponent.short,year+3,1)]};
 check(evaluateTradePackage(p).acceptable&&commitTradePackage(p)&&pickOwner(managerData.acquiredPicks,code,year+3,1)===opponent.short,'third-year pick transfers in ledger');
 check(!!evaluateTradePackage({...p,givePicks:[fourth]}).error,'fourth-year pick rejected');
 seasonPanel.replaceChildren();renderDraftOwnership();check(has(seasonPanel,'SEASON '+(year+3))&&!has(seasonPanel,'SEASON '+(year+4)),'ownership view includes third future season');
 // Extension rejection: actual reasons, not invented player behavior.
 const player=home[0],c=defaultContract(player.name,player.stats.salary);c.years=4;managerData.contracts[player.name]=c;
 check(!renewPlayerContract(player.name,5)&&seasonState.lastResult.includes('REASON:')&&seasonState.lastResult.includes('maximum four-year'),'contract maximum reason');
 c.years=1;check(!renewPlayerContract(player.name,1)&&seasonState.lastResult.includes('Choose a longer contract'),'invalid duration reason');
 const cap=managerData.salaryCap;managerData.salaryCap=1;check(!renewPlayerContract(player.name,3)&&seasonState.lastResult.includes('salary cap'),'salary-cap rejection reason');managerData.salaryCap=cap;
 check(!renewPlayerContract('Missing player',2)&&seasonState.lastResult.includes('no longer on your roster'),'unavailable player rejection reason');
 // Injury recovery never restores the old starting slot automatically.
 const outgoing=home[0],incoming=benchPlayers[0];outgoing.stats.injuryDaysRemaining=1;outgoing.stats.injury='Test injury';makeSubstitution(0,0);
 const originalOrder=homeTeam.roster.slice();coaching.day=0;takeRestDay();
 check(outgoing.stats.injuryDaysRemaining===0&&home[0]===incoming&&homeTeam.roster.join('|')===originalOrder.join('|'),'injury recovery leaves manually changed lineup intact');
 // Regular-season results oriented to user franchise, ignoring unplayed fixtures.
 const fixtures=[{games:[{home:code,away:opponent.short,played:true,homeScore:80,awayScore:70},{home:opponent.short,away:code,played:true,homeScore:83,awayScore:80},{home:code,away:opponent.short,played:false,homeScore:null,awayScore:null}]}];
 const h=regularHeadToHead(code,opponent.short,fixtures);check(h.wins===1&&h.losses===1&&h.games===2,'head-to-head counts played home and away results');
 check(regularHeadToHead(code,opponent.short,[]).games===0&&playoffHeadToHeadText({games:0}).includes('No completed meetings'),'no fabricated matchup history');
 const originalFixtures=seasonState.fixtures;seasonState.fixtures=fixtures;seasonState.phase='playoffs';seasonState.playoffSeeds={Eastern:[code,TEAMS[2].short,TEAMS[3].short,opponent.short],Western:[]};seasonState.series={};seasonState.standings[opponent.short]={w:11,l:8};
 const preview=playoffOpponentPreview();check(preview.opponent===opponent.short&&preview.record.w===11&&preview.headToHead.wins===1,'upcoming matchup available before series initialization');
 seasonPanel.replaceChildren();renderPlayoffOpponentPreview();check(has(seasonPanel,'NEXT PLAYOFF OPPONENT')&&has(seasonPanel,'11–8')&&has(seasonPanel,'1–1'),'playoff preview shows record and head-to-head');
 seasonState.series['East First Round 1']={done:true};check(playoffOpponentPreview()===null,'completed series not shown as upcoming');
 seasonState.fixtures=originalFixtures;seasonState.phase='regular';
 // Freeze development from actual start and end; unrecorded baseline does not invent delta.
 startDevelopmentSeason();const tracking=managerData.developmentTracking,baseline=overallFromDevelopment(developmentBaseline(tracking.seasonStart,homeTeam,player.name));
 player.stats.shooting+=6;player.stats.finishing+=6;player.stats.passing+=6;player.stats.rebounding+=6;player.stats.defense+=6;player.stats.strength+=6;
 const after=playerProfileOverall(player.stats);captureSeasonOverallChanges();
 const row=tracking.seasonEndOverall.rows.find(x=>x.name===player.name);
 check(row.before===baseline&&row.after===after&&row.delta===after-baseline,'season-end overall uses same six-attribute profile rating');
 check(seasonOverallChanges(homeTeam,null).every(x=>x.delta===null),'missing baseline prevents invented rating changes');
 player.stats.shooting+=9;captureSeasonOverallChanges();check(tracking.seasonEndOverall.rows.find(x=>x.name===player.name).after===after,'season-end report frozen against later changes');
 seasonState.phase='draft';buildDraft();seasonPanel.replaceChildren();renderSeasonOverallChanges();check(has(seasonPanel,'SEASON PLAYER DEVELOPMENT')&&has(seasonPanel,baseline+' → '+after),'season summary displays overall rating change');
 // Emergency salary budget preserved and no exemption.
 seasonState.phase='complete';const roster=homeTeam.roster.slice();homeTeam.roster=roster.slice(0,3);managerData.salaryCap=teamPayroll()+1000000;check(!ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG')),'emergency replacements still require cap space');
 managerData.salaryCap=100000000;const payroll=teamPayroll();check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG'))&&teamPayroll()===payroll+2000000,'emergency minimum salaries count toward payroll');
 // Draft notifications and visible sorting.
 seasonState.phase='draft';buildDraft();seasonState.draftPick=seasonState.draft.findIndex(x=>x.team===code&&x.round===1);
 managerData.incomingTradeOffers=[];delete managerData.lastDraftOfferKey;delete managerData.dismissedDraftOfferKey;
 seasonState.view='draft';renderSeasonPanel();const key=draftOfferKey();
 check(has(seasonPanel,'NEW DRAFT TRADE OFFER')&&has(seasonPanel,'REVIEW OFFER'),'notification appears immediately on entering user pick');
 const dismiss=all(seasonPanel,x=>x.textContent==='DISMISS NOTIFICATION')[0];dismiss.listeners.click[0]();
 check(!has(seasonPanel,'NEW DRAFT TRADE OFFER')&&managerData.incomingTradeOffers.some(x=>x.draftOfferKey===key),'dismiss hides notification and retains inbox offer');
 renderSeasonPanel();check(!has(seasonPanel,'NEW DRAFT TRADE OFFER')&&decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY),true).managerData.dismissedDraftOfferKey===key,'dismissal survives rerender and save');
 seasonState.draftPick=seasonState.draft.findIndex((x,i)=>i>seasonState.draftPick&&x.team===code);renderSeasonPanel();
 check(has(seasonPanel,'NEW DRAFT TRADE OFFER')&&draftOfferKey()!==key,'new pick receives separate notification');
 const selected=seasonState.draft[0];selected.selected=true;selected.selectionNumber=1;selected.draftedBy=code;
 seasonState.draftSort='rating';let list=visibleDraftProspects();
 check(list.every((x,i)=>!i||list[i-1].p.overall>=x.p.overall)&&list.every(x=>x.i!==0&&seasonState.draft[x.i]===x.p),'overall sort descending preserves real selected indexes and hiding');
 seasonState.draftSort='position';list=visibleDraftProspects();
 check(list.every((x,i)=>!i||positions.indexOf(list[i-1].p.position)<=positions.indexOf(x.p.position)),'sort groups by position');
 const sortEl=all(seasonPanel,x=>x.tagName==='SELECT'&&(x.children||[]).some(y=>y.value==='rating'))[0];check(!!sortEl,'draft sorting menu available');sortEl.value='rating';sortEl.onchange();
 check(seasonState.draftSort==='rating'&&decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY),true).seasonState.draftSort==='rating','sort choice applied and persisted');
 // Champion trophy is finite, motion-aware and doesn't replay during rerenders.
 seasonState.champion=code;delete managerData.trophyCelebrationKey;
 let anims=[];const proto=Object.getPrototypeOf(document.createElement('div'));proto.animate=function(frames,options){anims.push(options);return {};};window.matchMedia=()=>({matches:false});
 seasonPanel.replaceChildren();renderTrophyCelebration(seasonPanel,homeTeam);
 check(has(seasonPanel,'CHAMPIONSHIP TROPHY')&&anims.length===19&&anims.every(x=>x.duration+(x.delay||0)<=3200),'short trophy and confetti animations bounded to 3.2 seconds');
 renderTrophyCelebration(seasonPanel,homeTeam);check(anims.length===19,'trophy animation plays only once per season');
 delete managerData.trophyCelebrationKey;window.matchMedia=()=>({matches:true});renderTrophyCelebration(seasonPanel,homeTeam);
 check(anims.length===19&&has(seasonPanel,'CHAMPIONSHIP TROPHY'),'reduced-motion trophy retains static display');
 seasonState.lastMatchBox={home:code,away:opponent.short,homeScore:80,awayScore:70,rows:[]};seasonPanel.replaceChildren();renderLastMatchBox();
 check(has(seasonPanel,'CHAMPIONSHIP TROPHY')&&has(seasonPanel,'LAST GAME')&&has(seasonPanel,'SEASON AWARDS'),'championship trophy shown with final game box score');
 // Old careers with an existing end-of-season archive can still display its real snapshots.
 delete tracking.seasonEndOverall;tracking.offseasonSeason=year;tracking.offseasonBefore=developmentSnapshot();
 seasonPanel.replaceChildren();renderSeasonOverallChanges();check(has(seasonPanel,'SEASON PLAYER DEVELOPMENT')&&has(seasonPanel,'CHANGE'),'older archived snapshot supplies development summary');
 delete tracking.offseasonBefore;seasonPanel.replaceChildren();renderSeasonOverallChanges();check(has(seasonPanel,'snapshot unavailable'),'missing legacy end snapshot explicitly marked');
 // Production archive entry point captures report, rather than relying on UI.
 seasonState.series={};seasonState.champion=code;managerCareer.archivedSeasons=managerCareer.archivedSeasons.filter(s=>s!==year);
 managerCareerCompleteSeason();check(tracking.seasonEndOverall?.season===year&&managerCareer.archivedSeasons.includes(year),'actual season completion captures and archives overall report');
 seasonPanel.replaceChildren();renderSeasonCeremony();check(has(seasonPanel,'CHAMPIONSHIP TROPHY')&&has(seasonPanel,'SEASON PLAYER DEVELOPMENT')&&has(seasonPanel,'SEASON AWARDS'),'ceremony retains awards and adds trophy and development report');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q321-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
