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
 const results=[],check=(b,m)=>{if(!b)throw Error(m);results.push(m)},all=(el,p)=>{if(!el)return [];if(typeof el==='string')return p(el)?[el]:[];return [ ...(p(el)?[el]:[]),...(el.children||[]).flatMap(x=>all(x,p)) ]},has=(el,t)=>all(el,x=>typeof x==='string'?x.includes(t):typeof x.textContent==='string'&&x.textContent.includes(t)).length>0;
 beginNewCareer(TEAMS[0].short);const code=homeTeam.short,opponent=TEAMS.find(t=>t!==homeTeam);
 // Contract feedback in the player's profile, actual salary and years; failed requests never display success.
 const player=home[0],c=defaultContract(player.name,player.stats.salary);
 managerData.salaryCap=100000000;c.years=1;managerData.contracts[player.name]=c;
 const success=renewPlayerContract(player.name,3),newContract=managerData.contracts[player.name];
 check(success&&newContract.years===3&&seasonState.lastResult.includes('CONTRACT EXTENSION CONFIRMED')&&seasonState.lastResult.includes(newContract.salary.toLocaleString())&&seasonState.lastResult.includes('3 years'),'extension confirmation matches stored salary and duration');
 renderRosterProfile(player,0,{success,message:seasonState.lastResult});
 check(has(seasonPanel,'CONTRACT EXTENSION CONFIRMED')&&has(seasonPanel,newContract.salary.toLocaleString()),'profile displays successful extension feedback');
 check(renewPlayerContract(player.name,2)===false&&!seasonState.lastResult.includes('CONFIRMED'),'invalid extension is not confirmed');
 renderRosterProfile(player,0,{success:false,message:seasonState.lastResult});
 check(has(seasonPanel,'CONTRACT NOT EXTENDED'),'profile displays failed extension without success');
 // Emergency trade prohibition, both directions and legacy records. Ordinary roster stays tradable.
 const emergency='Emergency '+code+' S1-99',theirEmergency='Other Emergency';
 homeTeam.roster.push(emergency);opponent.roster.push(theirEmergency);
 (managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}))[theirEmergency]={emergencyReplacement:true};
 managerData.contracts[emergency]={salary:1000000,years:1};managerData.contracts[theirEmergency]={salary:1000000,years:1};
 const base=emptyPackage(opponent.short);
 const give={...base,givePlayers:[emergency],getPlayers:[opponent.roster[0]]},get={...base,givePlayers:[homeTeam.roster[0]],getPlayers:[theirEmergency]};
 check(!tradablePlayers(homeTeam).includes(emergency)&&!tradablePlayers(opponent).includes(theirEmergency)&&tradablePlayers(homeTeam).includes(player.name),'emergency and legacy players excluded from trade pools');
 check(evaluateTradePackage(give).error.includes('Emergency')&&evaluateTradePackage(get).error.includes('Emergency'),'both directions rejected by trade validation');
 check(!commitTradePackage(give)&&!commitTradePackage(get)&&homeTeam.roster.includes(emergency)&&opponent.roster.includes(theirEmergency),'rejected transfers cannot mutate ownership');
 check(recruitProspect(opponent.short,theirEmergency,opponent.roster.length-1,2)===false&&opponent.roster.includes(theirEmergency),'recruitment cannot bypass trade restriction');
 managerData.incomingTradeOffers=[{package:give,mode:'developing',day:coaching.day,season:seasonState.seasonNumber}];managerData.lastTradeInboxDay=seasonState.seasonNumber+':'+coaching.day;managerData.tradeRequests=[{name:emergency,season:seasonState.seasonNumber,day:coaching.day}];
 seasonState.view='trades';renderSeasonPanel();
 check(!all(seasonPanel,x=>x.tagName==='LABEL').some(x=>has(x,emergency)||has(x,theirEmergency))&&!managerData.incomingTradeOffers.some(o=>o.package===give)&&!managerData.tradeRequests.some(x=>x.name===emergency),'trade UI excludes emergency players and removes stale offer');
 homeTeam.roster.pop();opponent.roster.pop();
 // Last pick has no later current-season picks, so future picks are essential.
 seasonState.phase='draft';buildDraft();
 seasonState.draftPick=seasonState.draft.length-1;
 const slot=currentDraftSlot(),id=pickId(slot.originalTeam,seasonState.seasonNumber,slot.round);
 if(slot.team!==code){check(transferPick(managerData.acquiredPicks,id,slot.team,code),'last pick acquired in ledger');slot.team=code;}
 const key=draftOfferKey();managerData.incomingTradeOffers=[];delete managerData.lastDraftOfferKey;
 refreshDraftPickOffers();const offer=managerData.incomingTradeOffers.find(o=>o.draftOfferKey===key);
 check(!!offer&&offer.package.givePicks[0]===id&&offer.package.getPicks.every(p=>Number(p.split('|')[1])>seasonState.seasonNumber)&&evaluateTradePackage(offer.package).acceptable,'legal future-only offer at last current draft pick');
 check(offer.package.getPicks.every(p=>Number(p.split('|')[1])<=seasonState.seasonNumber+2),'future picks stay within existing two-season limit');
 refreshDraftPickOffers();check(managerData.incomingTradeOffers.filter(o=>o.draftOfferKey===key).length===1,'one offer maximum on repeated visits');
 managerData.incomingTradeOffers=[];refreshDraftPickOffers();check(!managerData.incomingTradeOffers.length,'declined offer does not regenerate');
 check(saveCareer()&&decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY),true).managerData.lastDraftOfferKey===key,'decline marker persists in career save');
 // Acceptance of recorded valid package updates current pick and future pick ownership atomically.
 check(commitTradePackage(offer.package)&&slot.team===offer.package.team&&offer.package.getPicks.every(p=>{const [t,y,r]=p.split('|');return pickOwner(managerData.acquiredPicks,t,Number(y),Number(r))===code}),'accepted future-pick trade transfers both sides of ledger');
 refreshDraftPickOffers();check(!managerData.incomingTradeOffers.some(o=>o.draftOfferKey===key),'no stale offer after acceptance');
 // Selected players excluded from board and selectors by default; preserve indices and scouting.
 const a=seasonState.draft[0],b=seasonState.draft[1];a.selected=true;a.draftedBy=opponent.short;a.selectionNumber=1;
 check(seasonState.showDraftedProspects===false&&visibleDraftProspects()[0].i===1,'selected prospect hidden by default without reindexing');
 seasonState.view='draft';renderSeasonPanel();check(!has(seasonPanel,a.name)&&has(seasonPanel,b.name),'draft board and comparison hide drafted prospect');
 const show=all(seasonPanel,x=>x.textContent==='SHOW DRAFTED PROSPECTS · 1')[0];check(!!show,'reveal toggle exists');
 show.listeners.click[0]();check(has(seasonPanel,a.name)&&has(seasonPanel,'DRAFTED BY '+opponent.short)&&seasonState.showDraftedProspects,'reveal shows drafted player with team');
 check(decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY),true).seasonState.showDraftedProspects===true,'reveal choice persists in career save');
 const hide=all(seasonPanel,x=>x.textContent==='HIDE DRAFTED PROSPECTS · 1')[0];hide.listeners.click[0]();
 check(!has(seasonPanel,a.name)&&!seasonState.showDraftedProspects,'hide toggle removes drafted prospect again');
 const available=seasonState.draft.findIndex(p=>!p.selected);seasonState.draft.forEach((p,i)=>p.selected=i!==available);
 seasonPanel.replaceChildren();renderDraftComparison();check(!has(seasonPanel,'COMPARE DRAFT PROSPECTS'),'comparison omitted safely with only one visible prospect');
 buildDraft();check(seasonState.showDraftedProspects===false,'new draft resets visibility preference');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q311-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
