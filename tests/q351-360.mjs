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
 beginNewCareer(TEAMS[0].short);const team=homeTeam,code=team.short,other=TEAMS.find(t=>t!==team),name=team.roster[0];
 managerCareer.playerAwards=[{type:'FINALS MVP',player:name,team:code,season:1},{type:'FINALS MVP',player:name,team:code,season:2},{type:'MVP',player:name,team:code,season:2}];
 check(has(finalsMvpAwardCard(name),'FINALS MVP · 2')&&has(finalsMvpAwardCard(name),'SEASON 2')&&!finalsMvpAwardCard('Never Awarded'),'Finals MVP award count and seasons on profile');
 renderRosterProfile(activePlayerByName(name),0);check(has(seasonPanel,'FINALS MVP · 2'),'Finals MVP profile integration');
 // Expired contract and an injured reserve are separate restrictions; fatigue warnings are shown without banning a tired player.
 const p=activePlayerByName(name);managerData.contracts[name].years=0;p.stats.injuryDaysRemaining=7;p.stats.stamina=20;p.stats.condition=25;p.gameBox={fouls:6};
 const availability=rosterAvailability(p,true);check(availability.reasons.length===3&&availability.warnings.length===2,'all simultaneous reasons and warnings visible');
 check(!rosterAvailability(p,false).reasons.includes('FOULED OUT'),'fouling out not carried to next game');
 renderRosterProfile(p,0);check(has(seasonPanel,'CONTRACT EXPIRED')&&has(seasonPanel,'INJURED · 7D')&&has(seasonPanel,'LOW CONDITION')&&has(seasonPanel,'EXHAUSTED'),'profile shows all current reasons and warnings');
 // Emergency offer during regular season and offseason, counting signed players.
 team.roster=team.roster.slice(0,6);managerData.contracts[team.roster[1]].years=0;prepareContractedLineup();
 managerData.salaryCap=100000000;check(emergencyRosterPlan().eligible,'regular-season emergency signing eligible');
 seasonState.phase='complete';seasonState.contractsSettledSeason=seasonState.seasonNumber;
 check(emergencyRosterPlan().needed===1&&emergencyRosterPlan().eligible,'expired starter shortage makes emergency offer eligible');
 seasonPanel.replaceChildren();renderEmergencyRosterOffer();check(has(seasonPanel,'SIGN EMERGENCY REPLACEMENTS'),'replacement offer shown');
 const cap=managerData.salaryCap;managerData.salaryCap=teamPayroll();check(!emergencyRosterPlan().eligible&&!ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG')),'replacement cannot bypass cap');
 managerData.salaryCap=cap;check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG'))&&contractedCount(team)===5&&team.roster.filter(isEmergencyReplacement).length===1,'replacement signs at minimum contract and fills shortage');
 const emergency=team.roster.find(isEmergencyReplacement);check(managerData.contracts[emergency].salary===1000000&&managerData.contracts[emergency].years===1,'emergency contract terms unchanged');
 check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG'))&&team.roster.filter(isEmergencyReplacement).length===1,'duplicate replacement prevented');
 check(canReleaseExpired(name),'expired player can be released during offseason');releaseReserve(name);check(!team.roster.includes(name),'expired player released explicitly');
 // Draft summary scoped to actual acquired players and current draft.
 seasonState.phase='draft';seasonState.seasonNumber=3;
 recordTradeAcquisition(team,'Traded Rookie');recordTradeAcquisition(team,'Traded Rookie');recordTradeAcquisition(other,'Other Trade');
 check(draftCompletionSummary().acquired.join('|')==='Traded Rookie','draft acquisitions recorded once for user franchise');
 const prior=team.roster.slice(),rookie='Test Rookie';
 seasonState.draft=[{name:rookie,round:1,team:code,originalTeam:code,position:'PG',overall:75,age:19,potential:90}];seasonState.draftPick=0;
 draftPlayer(0);check(team.roster.at(-1)===rookie&&team.roster.slice(0,-1).join('|')===prior.join('|'),'rookie appended without reshuffling contracted lineup');
 check(seasonState.phase==='complete','draft completed');seasonPanel.replaceChildren();renderDraftCompletion();check(has(seasonPanel,'PLAYERS ACQUIRED VIA DRAFT-DAY TRADES')&&has(seasonPanel,'Traded Rookie'),'draft completion includes acquired players');
 renderRosterProfile(activePlayerByName(rookie),team.roster.indexOf(rookie));check(has(seasonPanel,'DRAFT SEASON 3'),'draft season shown on profile');
 check(franchiseSeasons(team,rookie)===0,'rookie current stint begins next season');
 seasonState.phase='regular';seasonState.seasonNumber=4;check(franchiseSeasons(team,rookie)===1,'rookie first season counted');
 recordFranchiseArrival(other,rookie);seasonState.seasonNumber=6;recordFranchiseArrival(team,rookie);check(franchiseSeasons(team,rookie)===1,'returning franchise stint resets tenure');
 // Playoff outline and logo apply to user's team; eliminated rows remain dim.
 const e=TEAMS.filter(t=>t.conference==='Eastern').slice(0,4).map(t=>t.short),w=TEAMS.filter(t=>t.conference==='Western').slice(0,4).map(t=>t.short);
 seasonState.playoffSeeds={Eastern:e,Western:w};seasonState.series={'East First Round 1':{a:e[0],b:e[3],done:true,winner:e[3],aw:0,bw:1}};
 seasonPanel.replaceChildren();renderVisualPlayoffBracket();const userRows=all(seasonPanel,x=>x.dataset?.userFranchise==='true');
 check(userRows.length>0&&userRows.every(x=>x.style.outline.includes(team.primary)&&all(x,y=>y.className==='playoff-team-logo').length===1),'own franchise receives outline and monogram logo');
 check(userRows.every(x=>x.className==='playoff-eliminated'&&x.style.opacity==='.48'),'user franchise remains dimmed if eliminated');
 // AI market receives only genuinely undrafted prospects; high-rated prospect signed via AI market.
 seasonState.phase='complete';seasonState.draft=[{name:'Unpicked Gem',position:'PG',age:19,overall:95,potential:99,shooting:95,finishing:95,defense:95,passing:95,rebounding:95,strength:95},{name:'Already Selected',selected:true,position:'C'}];seasonState.draftPick=2;
 check(registerUndraftedProspects().join('|')==='Unpicked Gem'&&managerData.undraftedOrigins['Unpicked Gem'].season===6&&!managerData.draftOrigins['Unpicked Gem'],'undrafted prospects registered without false draft pick');
 // Guarantee one AI roster vacancy and salary room.
 other.roster=other.roster.slice(0,3);other.roster.forEach(n=>managerData.contracts[n]={salary:1000000,years:4});managerData.rosterMarketProcessed=0;
 constructOpponentRosters();
 const signed=TEAMS.filter(t=>t.roster.includes('Unpicked Gem'));
 check(signed.length===1&&signed[0]!==team&&managerData.undraftedOrigins['Unpicked Gem'].signedTeam===signed[0].short,'AI recruits a unique undrafted rookie');
 check(managerData.rookieSeasons['Unpicked Gem']===7&&managerData.contracts['Unpicked Gem'].years===2,'undrafted AI rookie uses existing market contract and rookie tracking');
 check(!registerUndraftedProspects().includes('Unpicked Gem'),'already signed rookie not offered again');
 gameSettings.sfxVolume=0;check(!playChampionshipSound(),'championship audio respects sound effects mute');
 const proto=Object.getPrototypeOf(document.createElement('div'));Object.defineProperties(proto,{firstElementChild:{get(){return this.children[0]||document.createElement('span');}},lastElementChild:{get(){return this.children.at(-1)||document.createElement('span');}}});seasonState.view='settings';renderSeasonPanel();check(has(seasonPanel,'Championship victory audio'),'audio settings explain championship volume');
 // A release can leave a vacant roster slot before emergency signings are made.
 seasonState.phase='complete';team.roster=team.roster.slice(0,5);
 const expiring=team.roster[0];managerData.contracts[expiring].years=0;releaseReserve(expiring);
 check(team.roster.length===4&&home.some(p=>!p.name),'releasing an expired starter can leave a vacant lineup slot');
 render();check(true,'a vacant lineup slot does not stop the game renderer');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q351-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
