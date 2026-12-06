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
 const results=[],check=(b,m)=>{if(!b)throw Error(m);results.push(m)},visit=(el,p)=>!!el&&((typeof el.textContent==='string'&&p(el.textContent))||(el.children||[]).some(x=>visit(x,p)));
 beginNewCareer(TEAMS[0].short);const code=homeTeam.short,opponent=TEAMS.find(t=>t!==homeTeam);
 let players=home.concat(benchPlayers);
 players[0].stats.condition=24;
 const warning=upcomingGameWarnings(nextFranchiseGame(),seasonState.fixtures,players,code);
 check(warning.backToBack&&warning.lowCondition[0].name===players[0].name,'back-to-back and low-condition warnings');
 seasonState.view='dashboard';renderSeasonPanel();check(visit(seasonPanel,s=>s==='BACK-TO-BACK GAMES')&&visit(seasonPanel,s=>s.includes('LOW CONDITION')),'upcoming fixture warning displayed');
 managerData.retiredJerseys={[code]:[{number:99,name:'Retired Example',season:1}]};seasonState.view='roster';renderSeasonPanel();check(visit(seasonPanel,s=>s.includes('#99 Retired Example')),'retired jersey shown in roster');seasonPanel.replaceChildren();renderChampionshipHistory();check(visit(seasonPanel,s=>s.includes('#99 Retired Example')),'retired jersey shown in history');
 check(!retirementAgeNotice(32)&&retirementAgeNotice(33),'retirement notice begins at age 33');
 const peers=[{position:'PG',overall:75,scouted:true},{position:'PG',overall:80,scouted:true},{position:'PG',overall:75,scouted:false},{position:'SG',overall:99}];seasonState.draft=peers;
 check(prospectPositionRank(peers[0]).rank===2&&prospectPositionRank(peers[0]).total===3&&draftPositionRankLabel(peers[2])==='UNKNOWN','positional rank tied and scouting gated');
 managerData.teamChemistry=80;managerData.playExecution=60;
 let packageTrade;
 for(const a of homeTeam.roster.slice(0,5))for(const b of opponent.roster.slice(0,5)){const p={...emptyPackage(opponent.short),givePlayers:[a],getPlayers:[b]};if(evaluateTradePackage(p).acceptable&&!packageTrade)packageTrade=p;}
 check(!!packageTrade,'valid starter trade found');
 const chem=tradeChemistryPreview(packageTrade);
 check(chem.before===80&&chem.after===73&&chem.delta===-7,'regular trade chemistry preview');
 check(commitTradePackage(packageTrade)&&managerData.teamChemistry===73&&managerData.playExecution===53,'actual trade matches chemistry preview');
 seasonState.phase='draft';buildDraft();seasonState.draftPick=seasonState.draft.findIndex(p=>p.team===code&&p.round===1);check(seasonState.draftPick>=0,'user first round pick');
 const current=seasonState.draftPick,currentSlot=currentDraftSlot(),id=pickId(currentSlot.originalTeam,seasonState.seasonNumber,currentSlot.round);
 const pickOnly={...emptyPackage(opponent.short),givePicks:[id],getPicks:[]};
 check(tradeChemistryPreview(pickOnly).delta===0,'pick-only trade chemistry unchanged');
 refreshDraftPickOffers();const offer=managerData.incomingTradeOffers.find(o=>o.draftOfferKey===draftOfferKey());
 check(!!offer&&offer.package.givePicks[0]===id&&evaluateTradePackage(offer.package).acceptable,'AI current-pick offer legal');
 refreshDraftPickOffers();check(managerData.incomingTradeOffers.filter(o=>o.draftOfferKey===draftOfferKey()).length===1,'one offer per current pick, no repeated generation');
 check(commitTradePackage(offer.package)&&currentDraftSlot().team===offer.package.team&&pickOwner(managerData.acquiredPicks,currentSlot.originalTeam,seasonState.seasonNumber,currentSlot.round)===offer.package.team,'draft trade transfers current slot and ledger atomically');
 refreshDraftPickOffers();check(!managerData.incomingTradeOffers.some(o=>o.draftOfferKey),'stale offer removed after trade');
 // Elimination breakdown from recorded games
 const series={'East First Round 1':{a:code,b:opponent.short,aw:1,bw:0,done:true,winner:code},'Eastern Conference Finals':{a:code,b:TEAMS[2].short,aw:1,bw:2,done:true,winner:TEAMS[2].short}};
 const data=playoffEliminationData(code,1,{[code]:{w:12,l:7}},series,[{season:1,series:'East First Round 1',game:1,home:code,away:opponent.short,homeScore:83,awayScore:75,rows:[{name:'Scorer',team:code,pts:20,reb:5,ast:4}]}]);
 check(data.record.w===12&&data.wins===2&&data.losses===2&&data.rounds[1].won===false&&data.leaders[0].pts===20,'playoff elimination summary uses series and box data');
 check(playoffEliminationData(code,1,{}, {'won':series['East First Round 1']},[])===null,'no elimination notice for winning team');
 seasonState.series=series;managerData.playoffGameArchive=[{season:1,series:'East First Round 1',game:1,home:code,away:opponent.short,homeScore:83,awayScore:75,rows:[]}];seasonPanel.replaceChildren();renderPlayoffEliminationSummary();check(visit(seasonPanel,s=>s.includes('SEASON SUMMARY · PLAYOFF ELIMINATION')),'elimination report renders');
 // Emergency contract expiry, then replenish if still short
 seasonState.phase='complete';homeTeam.roster=homeTeam.roster.slice(0,3);check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG')),'emergency players still available');
 const emergency=homeTeam.roster.filter(n=>isEmergencyReplacement(n));check(emergency.length===2&&renewPlayerContract(emergency[0],2)===false,'emergency renewal blocked');
 seasonState.seasonNumber++;delete seasonState.contractsSettledSeason;settleExpiringContracts();
 check(homeTeam.roster.length===3&&emergency.every(n=>!homeTeam.roster.includes(n)&&!managerData.contracts[n]),'emergency players automatically released on expiration');
 check(releaseExpiredEmergencyReplacements().length===0,'release idempotent');
 const shortPick={...emptyPackage(opponent.short),givePicks:[pickId(code,seasonState.seasonNumber+1,2)],getPicks:[pickId(opponent.short,seasonState.seasonNumber+1,2)]};
 check(evaluateTradePackage(shortPick).acceptable&&commitTradePackage(shortPick)&&homeTeam.roster.length===3,'short offseason roster can trade picks without changing players');
 const shortage=emergencyRosterPlan().needed;check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG'))&&homeTeam.roster.filter(isEmergencyReplacement).length===shortage&&contractedCount(homeTeam)===5&&emergency.every(n=>!homeTeam.roster.includes(n)),'new replacements only for remaining contracted shortage');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q301-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
