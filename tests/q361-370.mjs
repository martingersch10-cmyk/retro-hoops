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
 team.roster=team.roster.slice(0,6);prepareContractedLineup();managerData.salaryCap=100000000;
 const hurt=home[0],alsoHurt=home[1];hurt.stats.injuryDaysRemaining=1;alsoHurt.stats.injuryDaysRemaining=10;
 check(seasonState.phase==='regular'&&emergencyRosterPlan().needed===1&&emergencyRosterPlan().eligible,'regular season shortage counts even short injuries');
 check(emergencyRosterPlan(30).needed===0,'offseason recovery projection remains distinct from current eligibility');
 seasonState.phase='playoffs';check(emergencyRosterPlan().eligible,'playoff injury shortage eligible');
 running=true;check(!emergencyRosterPlan().eligible&&!ensureEmergencyRoster(['C']),'no signing during an active game');running=false;
 seasonState.phase='regular';check(!ensureEmergencyRoster()&&!ensureEmergencyRoster(['invalid'])&&!ensureEmergencyRoster(['PG','C']),'explicit valid position selection required for exact shortage');
 seasonPanel.replaceChildren();renderEmergencyRosterOffer();
 const selectors=all(seasonPanel,x=>x.tagName==='SELECT'),sign=all(seasonPanel,x=>x.textContent==='SIGN EMERGENCY REPLACEMENTS')[0];
 check(selectors.length===1&&selectors[0].children.map(x=>x.value).join('|')==='|PG|SG|SF|PF|C'&&sign.disabled,'position selection list includes all five positions');
 selectors[0].value='C';selectors[0].listeners.change[0]();check(!sign.disabled,'signing enabled only after selecting a position');
 const payroll=teamPayroll();sign.listeners.click[0]();
 const replacement=team.roster.find(isEmergencyReplacement);
 check(replacement&&managerData.leaguePlayerProfiles[replacement].naturalPosition==='C'&&activePlayerByName(replacement).stats.naturalPosition==='C','selected position persisted on replacement');
 check(teamPayroll()===payroll+1000000&&managerData.contracts[replacement].years===1,'emergency contract and cap accounting unchanged');
 check(emergencyRosterPlan().needed===0&&ensureEmergencyRoster([])&&team.roster.filter(isEmergencyReplacement).length===1,'no duplicate or unnecessary emergency signing');
 check(managerData.franchiseTenureStarts[replacement].season===seasonState.seasonNumber,'midseason replacement belongs to current season');
 // Contract expires at current season end, not the following offseason.
 const original=team.roster.find(n=>!isEmergencyReplacement(n));delete seasonState.contractsSettledSeason;settleExpiringContracts();
 check(!team.roster.includes(replacement)&&!managerData.contracts[replacement],'midseason emergency released at season end');
 // Tenure milestones are durable during current stint and disappear on trade/rejoin.
 seasonState.seasonNumber=4;managerData.franchiseTenureStarts[original]={team:code,season:1};
 check(!franchiseTenureBadge(team,original),'four seasons below milestone');
 seasonState.seasonNumber=5;check(franchiseTenureBadge(team,original).textContent==='5-SEASON FRANCHISE VETERAN','five-season milestone');
 seasonState.seasonNumber=10;check(franchiseTenureBadge(team,original).textContent==='10-SEASON FRANCHISE VETERAN','ten-season milestone');
 renderRosterProfile(activePlayerByName(original),team.roster.indexOf(original));check(has(seasonPanel,'10-SEASON FRANCHISE VETERAN'),'milestone rendered in profile');
 recordFranchiseArrival(other,original);recordFranchiseArrival(team,original);check(!franchiseTenureBadge(team,original),'new stint resets milestone');
 // Draft profile navigation and automatically reserved jersey number.
 seasonState.phase='draft';seasonState.draft=[{name:'Draft Prospect',round:1,team:code,originalTeam:code,position:'C',overall:76,age:20,potential:90}];seasonState.draftPick=0;
 const oldNums={...franchiseJerseyNumbers(team)};const retired=30+Math.max(0,team.roster.length-5);managerData.retiredJerseys[code]=[{number:retired,name:'Legend'}];
 draftPlayer(0);const drafted='Draft Prospect',assigned=franchiseJerseyNumbers(team),number=assigned[drafted];
 check(Number.isInteger(number)&&number!==retired&&team.roster.filter(n=>n!==drafted).every(n=>assigned[n]!==number),'rookie receives available non-retired jersey number');
 check(team.roster.filter(n=>n!==drafted&&oldNums[n]!==retired).every(n=>assigned[n]===oldNums[n]),'existing valid jersey assignments preserved');
 recordTradeAcquisition(team,'Previously Acquired');managerData.draftPlayerAcquisitions=[{team:code,season:seasonState.seasonNumber,name:original},{team:code,season:seasonState.seasonNumber,name:'Previously Acquired'}];
 seasonState.view='draft';seasonPanel.replaceChildren();renderDraftCompletion();
 const view=all(seasonPanel,x=>x.tagName==='BUTTON'&&x.textContent==='VIEW PROFILE · '+drafted)[0];
 check(!!view&&all(seasonPanel,x=>x.tagName==='BUTTON'&&x.textContent==='VIEW PROFILE · '+original).length===1,'drafted and acquired player links rendered');
 view.listeners.click[0]();check(has(seasonPanel,'DRAFT SEASON 10')&&has(seasonPanel,'← BACK TO DRAFT SUMMARY'),'draft summary opens full active player profile');
 openDraftSummaryProfile('Previously Acquired');check(has(seasonPanel,'PLAYER PROFILE · Previously Acquired')&&has(seasonPanel,'Not on an active roster'),'departed player links to recorded read-only profile');
 // Bracket shows every team and smaller logos for eliminated teams.
 const e=TEAMS.filter(t=>t.conference==='Eastern').slice(0,4).map(t=>t.short),w=TEAMS.filter(t=>t.conference==='Western').slice(0,4).map(t=>t.short);
 seasonState.playoffSeeds={Eastern:e,Western:w};seasonState.series={'East First Round 1':{a:e[0],b:e[3],done:true,winner:e[3],aw:0,bw:1}};
 seasonPanel.replaceChildren();renderVisualPlayoffBracket();const logos=all(seasonPanel,x=>x.className==='playoff-team-logo');
 check(logos.length>=8&&logos.some(x=>x.dataset.logoSize==='16')&&logos.some(x=>x.dataset.logoSize==='24'),'all bracket teams have logos with smaller eliminated logos');
 check(all(seasonPanel,x=>x.className==='playoff-eliminated').every(x=>all(x,y=>y.className==='playoff-team-logo').every(y=>y.dataset.logoSize==='16')),'only eliminated team rows use small logo');
 // No changes to championship history navigation or pregame warning.
 seasonState.championHistory=[{season:10,team:code,city:team.city,name:team.name,finalsMvp:original}];seasonPanel.replaceChildren();renderChampionshipHistory();
 check(has(seasonPanel,'FINALS MVP')&&!all(seasonPanel,x=>x.tagName==='BUTTON'&&String(x.textContent).includes('PROFILE')).length,'championship MVP remains non-clickable');
 // Existing AI valuation and normal development for undrafted prospects.
 seasonState.phase='complete';seasonState.draft=[{name:'Undrafted High Potential',position:'PG',age:19,overall:85,potential:99,shooting:85,finishing:85,defense:85,passing:85,rebounding:85,strength:85}];seasonState.draftPick=1;other.roster=other.roster.slice(0,3);other.roster.forEach(n=>managerData.contracts[n]={salary:1000000,years:4});managerData.rosterMarketProcessed=0;
 const u=registerUndraftedProspects()[0],uProfile=leaguePlayerProfile(u),expected=contractSalaryDemand({...uProfile,age:19,potential:fixedPlayerPotential(u,uProfile)});
 constructOpponentRosters();const signed=TEAMS.find(t=>t.roster.includes(u));
 check(signed&&signed!==team&&managerData.contracts[u].salary===expected,'undrafted rookie retains ordinary AI contract valuation');
 check(Number.isInteger(franchiseJerseyNumber(signed,u)),'AI undrafted rookie receives jersey number');
 const d='Drafted Development Control';signed.roster.push(d);managerData.leaguePlayerProfiles[d]={...uProfile};managerData.fixedPlayerPotentials[d]=managerData.fixedPlayerPotentials[u];managerData.rookieSeasons[d]=managerData.rookieSeasons[u];
 seasonState.seasonNumber++;managerData.aiDevelopmentProcessed=0;managerData.aiDevelopmentLedger={[u]:{season:seasonState.seasonNumber,games:10,minutes:300,performance:10,injuryGames:0},[d]:{season:seasonState.seasonNumber,games:10,minutes:300,performance:10,injuryGames:0}};
 advanceAIPlayerDevelopment();const otherProfile=leaguePlayerProfile(d);check(['shooting','finishing','defense','passing','rebounding','strength'].every(k=>uProfile[k]===otherProfile[k]),'drafted and undrafted same development for identical inputs');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q361-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
