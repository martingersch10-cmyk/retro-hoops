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
export {draftComparisonData,recordedCareerHighs};
export function runTests(){
 const results=[],check=(b,m)=>{if(!b)throw Error(m);results.push(m)};
 const visit=(el,p)=>!!el&&((typeof el.textContent==='string'&&p(el.textContent))||(el.children||[]).some(x=>visit(x,p)));
 beginNewCareer(TEAMS[0].short);
 const name=homeTeam.roster[0],other=homeTeam.roster[1];managerData.contracts[name].years=1;
 check(contractExpiryLabel(name).includes('FINAL CONTRACT SEASON')&&!contractExpiryLabel(other),'contract expiry final season only');
 seasonState.view='dashboard';renderSeasonPanel();check(visit(seasonPanel,s=>s==='EXPIRING CONTRACTS'),'contract notice on regular dashboard');
 seasonState.view='roster';renderSeasonPanel();check(visit(seasonPanel,s=>s.includes('FINAL CONTRACT SEASON')),'contract notice on roster');
 managerData.contracts[name].years=2;check(!contractExpiryLabel(name),'renewal clears expiry label');
 managerData.contracts[name].years=0;check(contractExpiryLabel(name).includes('EXPIRED'),'expired contract indicator');managerData.contracts[name].years=2;
 const make=(name,scouted)=>({name,position:'PG',age:20,overall:70,potential:93,shooting:70,finishing:68,passing:71,rebounding:62,defense:74,strength:70,height:74,speed:81,scouted});
 seasonState.draft=[make('Avery',false),make('Blake',true)];
 const x=draftComparisonData(seasonState.draft[0]),y=draftComparisonData(seasonState.draft[1]);
 check(x.POTENTIAL==='UNKNOWN'&&x.SPEED==='UNKNOWN'&&y.POTENTIAL===93&&y.SPEED===81,'draft comparison respects scouting permissions');
 seasonPanel.replaceChildren();renderDraftComparison();check(visit(seasonPanel,s=>s==='COMPARE DRAFT PROSPECTS')&&visit(seasonPanel,s=>s==='Blake')&&visit(seasonPanel,s=>s==='Avery'),'two prospect comparison UI');
 managerCareer.playerGameHistory=[{name,team:homeTeam.short,pts:10,reb:7,ast:3,stl:2,blk:1}];seasonState.playerGameHistory=[{name,team:homeTeam.short,pts:20,reb:4,ast:5,stl:1,blk:3}];managerData.playoffGameArchive=[{rows:[{name,team:homeTeam.short,pts:15,reb:8,ast:2,stl:4,blk:2}]}];
 const h=playerCareerHighs(name,homeTeam.short);check(h.pts===20&&h.reb===8&&h.ast===5&&h.stl===4&&h.blk===3,'five career highs from recorded regular and playoff games');
 check(playerCareerHighs('No games',homeTeam.short)===null,'no fabricated highs');
 seasonState.playerStats=Object.fromEntries(homeTeam.roster.slice(0,4).map((n,i)=>[i,{name:n,team:homeTeam.short,gp:10,starts:10,pts:250-i*40,reb:50,ast:40,stl:10,blk:5,fga:150,fta:40}]));
 managerCareerGeneratePlayerAwards();managerCareerGiveCoachAward();
 const candidates=managerCareer.awardCandidates.find(x=>x.type==='MVP'),winner=managerCareer.playerAwards.find(x=>x.type==='MVP');
 check(candidates.candidates.length===3&&candidates.candidates[0].player===winner.player,'top three candidates match actual winner');
 const coach=managerCareer.awardCandidates.find(x=>x.type==='COACH OF THE YEAR');check(coach.candidates.length===3&&coach.candidates[0].team===managerCareer.awards.find(x=>x.type==='COACH OF THE YEAR').team,'coach candidate ranking matches winner');
 managerCareerGeneratePlayerAwards();check(managerCareer.awardCandidates.filter(x=>x.type==='MVP').length===1,'award candidates idempotent');
 seasonPanel.replaceChildren();renderAwardArchive();check(visit(seasonPanel,s=>s==='AWARD CANDIDATES · TOP THREE'),'award candidate archive renders');
 gameSettings.joystickSide='right';gameSettings.actionSide='left';gameSettings.buttonPositions={shoot:{x:65,y:45},pass:{x:70,y:60}};gameSettings.sfxVolume=30;
 resetControlLayout('shoot');check(!gameSettings.buttonPositions.shoot&&gameSettings.buttonPositions.pass.x===70&&gameSettings.joystickSide==='right','individual button reset preserves others');
 resetControlLayout('joystickSide');check(gameSettings.joystickSide==='left'&&gameSettings.actionSide==='left','individual joystick reset');
 resetControlLayout();check(gameSettings.joystickSide==='left'&&gameSettings.actionSide==='right'&&Object.keys(gameSettings.buttonPositions).length===0&&gameSettings.sfxVolume===30,'full control reset preserves non-layout settings');
 const settings=JSON.parse(localStorage.getItem(GAME_SETTINGS_KEY));check(settings.sfxVolume===30&&Object.keys(settings.buttonPositions).length===0,'layout reset persisted');
 // Legacy settings follow the system, and explicit overrides survive reload without touching game controls.
 const oldMedia=window.matchMedia;let systemReduced=true;window.matchMedia=()=>({matches:systemReduced});
 gameSettings.motionPreference='system';check(reducedMotionEnabled(),'system reduced motion honoured');systemReduced=false;
 check(!reducedMotionEnabled(),'system full motion honoured when preference changes');
 const timing=playerReleaseDuration(home[0]),windowWidth=shotWindow(home[0]),center=SHOT_RELEASE_CENTER;
 gameSettings.motionPreference='reduced';gameSettings.colorblind=true;gameSettings.musicVolume=15;gameSettings.sfxVolume=30;
 saveGameSettings();gameSettings.motionPreference='full';gameSettings.colorblind=false;gameSettings.musicVolume=35;gameSettings.sfxVolume=70;loadGameSettings();
 check(reducedMotionEnabled()&&gameSettings.motionPreference==='reduced'&&gameSettings.colorblind&&gameSettings.musicVolume===15&&gameSettings.sfxVolume===30,'reduced motion, colorblind mode and independent audio volumes survive reload');
 check(playerReleaseDuration(home[0])===timing&&shotWindow(home[0])===windowWidth&&SHOT_RELEASE_CENTER===center,'reduced motion leaves shot timing and accuracy unchanged');
 const previousAudio=[audioContext,sfxBus,musicBus],gains={};audioContext={currentTime:5};
 sfxBus={gain:{setTargetAtTime:v=>{gains.sfx=v}}};musicBus={gain:{setTargetAtTime:v=>{gains.music=v}}};applyAudioSettings();
 check(gains.sfx===.3&&gains.music===.15,'audio sliders independently set their actual buses');
 gameSettings.musicVolume=0;applyAudioSettings();check(gains.music===0&&gains.sfx===.3,'muting music leaves sound effects active');
 gameSettings.musicVolume=15;gameSettings.sfxVolume=0;applyAudioSettings();check(gains.music===.15&&gains.sfx===0,'muting sound effects leaves music active');
 [audioContext,sfxBus,musicBus]=previousAudio;gameSettings.sfxVolume=30;

 resetControlLayout();check(gameSettings.motionPreference==='reduced'&&gameSettings.colorblind&&gameSettings.musicVolume===15&&gameSettings.sfxVolume===30,'control layout reset preserves accessibility and audio settings');
 systemReduced=true;gameSettings.motionPreference='full';saveGameSettings();loadGameSettings();check(!reducedMotionEnabled(),'explicit full motion overrides system and survives reload');
 const legacy=JSON.parse(localStorage.getItem(GAME_SETTINGS_KEY));delete legacy.motionPreference;localStorage.setItem(GAME_SETTINGS_KEY,JSON.stringify(legacy));loadGameSettings();
 check(gameSettings.motionPreference==='system'&&reducedMotionEnabled(),'legacy settings without preference safely follow system');
 window.matchMedia=oldMedia;
 saveCareer();const saved=decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY));check(saved.managerCareer.awardCandidates.some(x=>x.type==='MVP'),'award candidate rankings persisted');
 seasonState.phase='complete';homeTeam.roster=homeTeam.roster.slice(0,3);check(ensureEmergencyRoster(Array(emergencyRosterPlan().needed).fill('PG')),'emergency replacements available');
 const emergencies=homeTeam.roster.filter(n=>n.startsWith('Emergency '));check(emergencies.length===2&&emergencies.every(n=>managerData.contracts[n].salary===0&&managerData.contracts[n].years===1),'emergency contract exactly one season at zero salary');
 return results;
}
`;
const temp=path.replace('game.js','game.test-q291-temp.mjs');
fs.writeFileSync(temp,code+hook);
try{
 const m=await import('file://'+temp);
 assert.deepEqual(m.recordedCareerHighs('Same','A',[{name:'Same',team:'A',pts:10},{name:'Same',team:'B',pts:99}],[],true),{pts:10,reb:0,ast:0,stl:0,blk:0});
 console.log(m.runTests());
}finally{fs.unlinkSync(temp)}
process.exit(0);
