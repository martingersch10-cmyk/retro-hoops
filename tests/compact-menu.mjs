import fs from 'node:fs';
import assert from 'node:assert/strict';
const ids=new Map(),handlers=new Map();
const context=new Proxy({measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData:()=>({data:new Uint8ClampedArray(4)})},{get:(o,k)=>o[k]??(()=>{})});
class Element {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.style={setProperty(){},removeProperty(){}};this.dataset={};this.children=[];this.hidden=false;this.value='';this.textContent='';this._classes=new Set();this.classList={add:(...a)=>a.forEach(x=>this._classes.add(x)),remove:(...a)=>a.forEach(x=>this._classes.delete(x)),contains:x=>this._classes.has(x),toggle:(x,b)=>{let yes=b??!this._classes.has(x);yes?this._classes.add(x):this._classes.delete(x);return yes}};this.listeners={};}
 set className(v){this._classes=new Set(String(v).split(/\s+/).filter(Boolean))} get className(){return [...this._classes].join(' ')} get firstChild(){return this.children[0]} click(){for(const fn of this.listeners.click||[])fn();this.onclick?.();}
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
 const checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 beginNewCareer('BOS');const name=home[0].name,player=activePlayerByName(name);
 check(homeTeam.roster.length===8,'eight-player initial roster');
 check(TEAMS.every(team=>team.roster.every(name=>managerData.contracts[name].salary>=1000000)),'all new career contracts meet the one-million minimum');
 check(home.concat(benchPlayers).every(p=>p.stats.salary>=1000000),'all initial active player salaries meet minimum');
 check(defaultContract('Missing Player',550000).salary===1000000,'fallback new normal contract meets minimum');
 const morale=player.stats.morale;setTradeStatus(name,'shopping');
 check(player.stats.morale===morale-2&&tradeStatus(name)==='shopping','shopping lowers morale once');
 setTradeStatus(name,'shopping');check(player.stats.morale===morale-2,'repeat selection has no extra penalty');
 setTradeStatus(name,'untouchable');check(!saleEligible(name)&&stableSaleQuote(name)===null,'locked player cannot be sold');setTradeStatus(name,'available');
 const quote=stableSaleQuote(name);check(quote&&validPlayerSale(quote)&&evaluateTradePackage(quote).acceptable,'one accepted player-for-picks offer');check(packageKey(quote)===packageKey(stableSaleQuote(name)),'offer remains stable');
 // Dashboard notifications must represent actual reviewable player-sale offers.
 Math.random=()=>.5;managerData.lastTradeInboxDay=seasonState.seasonNumber+':'+coaching.day;
 managerData.tradeRequests=[{name,season:seasonState.seasonNumber,day:coaching.day}];
 managerData.incomingTradeOffers=[];
 const button=(root,label)=>{if(root?.tagName==='BUTTON'&&root.textContent===label)return root;for(const child of root?.children||[]){const hit=button(child,label);if(hit)return hit;}};
 seasonState.view='dashboard';renderSeasonPanel();
 check(!button(seasonPanel,'TRADE INBOX · 1'),'request alone is not an incoming offer');
 managerData.incomingTradeOffers=[{package:quote,mode:'player sale',day:coaching.day,season:seasonState.seasonNumber}];
 renderSeasonPanel();
 const news=seasonPanel.children.find(card=>card.children?.[0]?.textContent==='LEAGUE NEWS');
 const notification=button(news,'TRADE INBOX · 1');
 check(!!notification,'incoming offer lives in first-page League News card');
 compactTradeTab='History';notification.listeners.click[0]();
 check(seasonState.view==='trades'&&compactTradeTab==='Offers'&&!!button(seasonPanel,'REVIEW OFFER'),'dashboard notification opens reviewable offer from History');
 setTradeStatus(name,'untouchable');openDashboardView('dashboard');
 check(!button(seasonPanel,'TRADE INBOX · 1')&&reviewableSaleOffers().length===0,'protected player clears notification');
 setTradeStatus(name,'available');
 // Declining one stable package must not suppress offers for unrelated players.
 managerData.incomingTradeOffers=[];managerData.declinedPlayerSales=[];managerData.lastTradeInboxDay=null;
 Math.random=()=>.1;openDashboardView('dashboard');
 const first=reviewableSaleOffers()[0];check(!!first,'daily chance generates an offer');
 const firstName=first.package.givePlayers[0],firstKey=packageKey(first.package);
 // The real compact-frame decline flow is covered by the browser test.
 managerData.declinedPlayerSales.push(firstKey);managerData.incomingTradeOffers=[];
 check(reviewableSaleOffers().length===0&&managerData.declinedPlayerSales.includes(firstKey),'declined package fixture');
 openDashboardView('dashboard');check(reviewableSaleOffers().length===0,'same day does not generate another offer');
 coaching.day++;Math.random=()=>.5;refreshTradeInbox();
 check(reviewableSaleOffers().length===0,'daily chance is unchanged');
 Math.random=()=>.1;coaching.day++;refreshTradeInbox();
 check(reviewableSaleOffers().length===1&&reviewableSaleOffers()[0].package.givePlayers[0]!==firstName,'declining a package does not block other players on future days');
 check(packageKey(stableSaleQuote(firstName))===firstKey,'declined player retains the same direct quote');
 for(let i=0;i<4;i++){coaching.day++;refreshTradeInbox();}
 const nextOffers=reviewableSaleOffers();
 check(nextOffers.length===3&&new Set(nextOffers.map(o=>o.package.givePlayers[0])).size===3&&!nextOffers.some(o=>packageKey(o.package)===firstKey),'three distinct incoming offers max, declined package not reposted');
 managerData.incomingTradeOffers=[];Math.random=()=>.5;
 // Exercise the actual compact profile tab and Back callbacks, using the
 // stub DOM for search rendering and capturing only the frame layout.
 const originalRealDOM=realMenuDOM,originalFrame=compactFrame;let profileFrame;
 const findInput=root=>{if(root?.tagName==='INPUT'&&root.type==='search')return root;for(const child of root?.children||[]){const found=findInput(child);if(found)return found;}};
 try{
  realMenuDOM=()=>seasonPanel.children.some(n=>n.className==='roster-profile');
  compactFrame=(nodes,options)=>{profileFrame=options;};
  for(const tabs of [[],['Statistics'],['Contract'],['History'],['Statistics','Contract','History','Attributes']]){
   seasonState.view='player-search';renderSeasonPanel('Eddie');button(seasonPanel,'VIEW PLAYER PROFILE').click();
   for(const tab of tabs)button(profileFrame.nav,tab).click();
   profileFrame.back();
   check(seasonState.view==='player-search'&&findInput(seasonPanel)?.value==='Eddie'&&!!button(seasonPanel,'VIEW PLAYER PROFILE'),'profile Back preserves search after '+(tabs.join(' / ')||'direct opening'));
  }
  seasonState.view='roster';renderRosterProfile(player,homeTeam.roster.indexOf(name));button(profileFrame.nav,'Statistics').click();profileFrame.back();
  check(seasonState.view==='roster','profile Back retains roster origin after tab change');
  seasonState.view='roster-stats';renderRosterProfile(player,homeTeam.roster.indexOf(name));button(profileFrame.nav,'Contract').click();profileFrame.back();
  check(seasonState.view==='roster-stats','profile Back retains statistics origin after tab change');
 }finally{realMenuDOM=originalRealDOM;compactFrame=originalFrame;}
 const buyer=seasonTeamByCode[quote.team],old=homeTeam.roster.length,oldPicks=tradablePicks(homeTeam.short).length;check(commitTradePackage(quote),'trade commits through existing career ledger');check(homeTeam.roster.length===old-1&&buyer.roster.includes(name)&&buyer.roster.length<=rosterLimit(),'both rosters valid after sale');check(tradablePicks(homeTeam.short).length===oldPicks+quote.getPicks.length,'picks transferred to seller');
 const other=activePlayerByName(homeTeam.roster[0]);home.concat(benchPlayers).filter(p=>p.name!==other.name).slice(0,3).forEach(p=>p.stats.injuryDaysRemaining=10);
 check(!saleEligible(other.name),'no voluntary sale below five eligible players');
 seasonState.view='dashboard';renderSeasonPanel();return checks;
}
`;
const temp=path.replace('game.js','game.test-compact-temp.mjs');fs.writeFileSync(temp,code+hook);
try {const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}

process.exit(0);
