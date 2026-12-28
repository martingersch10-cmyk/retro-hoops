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




 beginNewCareer(TEAMS[0].short);const team=homeTeam,other=TEAMS.find(t=>t!==team),code=team.short;
 home.concat(benchPlayers,away,opponentBench).forEach(q=>{q.gameBox={pts:0,reb:6,ast:2};});
 home[0].gameBox.pts=7;benchPlayers[0].gameBox.pts=12;away[0].gameBox.pts=9;
 quarterBreak=true;refreshBreakStats();
 check(breakStats.children.length===4&&has(breakStats,benchPlayers[0].name+' · 12 PTS')&&has(breakStats,away[0].name+' · 9 PTS'),'quarter break shows only each team scoring leader, including reserves');
 check(!has(breakStats,'REB')&&!has(breakStats,'AST')&&!has(breakStats,home[0].name+' · 7 PTS'),'quarter break omits full statistics and other scorers');
 away[0].gameBox.pts=0;refreshBreakStats();
 check(has(breakStats,'No points yet'),'scoreless team has no artificial leader');
 quarterBreak=false;refreshBreakStats();
 check(has(breakStats,'REB')&&has(breakStats,'AST'),'normal timeout statistics remain unchanged');
 home.concat(benchPlayers,away,opponentBench).forEach(q=>{q.gameBox={pts:0,reb:0,ast:0};});
 const p=home[0];delete p.visualGait;
 check(updateVisualGait(p,false,true,0).blend===0,'walk starts at zero sprint blend');
 const quarter=updateVisualGait(p,true,true,50);check(quarter.blend===.25&&quarter.phase>0,'transition smoothly reaches one quarter after 50ms');
 const midpoint=updateVisualGait(p,true,true,100);check(midpoint.blend===.5&&midpoint.phase!==quarter.phase,'gait retains continuous phase through speed change');
 check(updateVisualGait(p,true,true,200).blend===1,'full sprint reached after 200ms');
 check(updateVisualGait(p,false,true,300).blend===.5&&updateVisualGait(p,false,true,400).blend===0,'return to walk also transitions over 200ms');
 check(possessionDisplaySide(false,'home','away',null)===null&&possessionDisplaySide(true,'home',null,null)==='home','possession marker hidden outside play and tracks live possession');
 check(possessionDisplaySide(true,'home','away',null)==='away'&&possessionDisplaySide(true,'away',null,'home')==='home','inbounds and free throws show entitled side');
 running=true;activeSeasonFixture={home:code,away:other.short};possession='home';inbound=null;updatePossessionIndicator();
 check(document.getElementById('home-possession').dataset.active==='true'&&document.getElementById('away-possession').dataset.active==='false','only possessing team marker visible');
 beginInbound('away',902,270,true);check(document.getElementById('away-possession').dataset.active==='true','stoppage immediately changes marker');
 inbound=null;homeScore=60;awayScore=62;currentQuarter=4;remaining=2.8;recentReplayFrames=[];captureReplayFrame(performance.now()-100,true);
 remaining=1.1;rememberWinningShot(home[0],3);const clip=winningReplay;
 check(clip.scores[0].home===60&&clip.scores.at(-1).home===63&&clip.scores.at(-1).away===62,'replay captures score before and after game-winning basket');
 check(clip.scores[0].clock==='0:02'&&clip.scores.at(-1).clock==='0:01'&&clip.scores.at(-1).period==='Q4','original game clock recorded with every replay frame');
 homeScore=99;awayScore=70;remaining=0;check(replayScoreText(clip,0).includes('60')&&replayScoreText(clip,0).includes('Q4 0:02')&&!replayScoreText(clip,0).includes('99'),'historical replay scoreboard independent of live score');
 running=false;replayOffer=clip;playHighlightReplay();const line=all(replayPanel,x=>x.className==='replay-scoreboard')[0];check(line.textContent===replayScoreText(clip,0),'replay renders historical score and clock');
 all(replayPanel,x=>x.textContent==='CLOSE REPLAY')[0].onclick();resetMatchPresentation();
 const a={side:'home',x:100,y:100,animationStartX:98,animationStartY:100},b={side:'away',x:120,y:100,animationStartX:120,animationStartY:100};
 check(contactReactionLevel(a,b,.02)==='contact','moderate closing speed triggers contact reaction');
 a.animationStartX=96;check(contactReactionLevel(a,b,.02)==='stumble','strong contact triggers stumble');
 a.animationStartX=92;check(contactReactionLevel(a,b,.02)==='knockdown','severe contact triggers knockdown');
 a.animationStartX=105;check(!contactReactionLevel(a,b,.02),'separating players do not trigger reaction');
 b.side='home';check(!contactReactionLevel(a,b,.02),'teammates do not trigger knockdowns');
 triggerContactReaction(p,'knockdown',-3,0,performance.now());check(knockedDown(p),'severe contact briefly prevents movement');
 const px=p.x,py=p.y;movePlayer(p,px+100,py,.016);check(p.x===px&&p.y===py,'knockdown stops movement without altering possession or player availability');
 check(!knockedDown(p,p.contactReaction.until),'automatic recovery after 750ms');
 delete p.contactReaction;
 p.x=100;p.y=100;p.animationStartX=97;p.animationStartY=100;p.movingThisFrame=true;
 const loose={owner:null,flight:0,z:0,x:128,y:100};check(looseBallPose(p,loose,.02)==='dive','nearby sprinting player dives toward loose ball');
 p.animationStartX=99;check(looseBallPose(p,loose,.02)==='reach','nearby slower player reaches');
 check(!looseBallPose(p,{...loose,z:45},.02)&&!looseBallPose(p,{...loose,owner:home[1]},.02),'no dive for airborne rebound or possessed ball');
 const target=inboundApproachTarget({outX:32,outY:270},{x:250,y:270});check(target.x===97&&target.y===270,'inbound receiver approaches while staying within court');
 const block=pixelSprite(p,'block',0).canvas,jump=pixelSprite(p,'jump',0).canvas;check(block!==jump,'block uses distinct sprite from ordinary jump');
 const spots=benchSpriteLayout(3,'home');check(spots.every(s=>s.y>482&&s.y<540)&&spots[0].x<spots[1].x,'bench reserves positioned outside court boundary');
 reactBench('home',100);check(benchPlayers.every(q=>q.benchReactUntil===1000)&&opponentBench.every(q=>q.benchReactUntil!==1000),'only appropriate team bench reacts');
 running=true;inbound=null;currentQuarter=4;homeScore=60;awayScore=62;remaining=1.1;ball.points=3;
 benchPlayers.forEach(p=>{p.benchReactUntil=0;});opponentBench.forEach(p=>{p.benchReactUntil=0;});
 celebrateScoring(home[0],null,false,false);
 check(benchPlayers.every(p=>p.benchReactUntil>performance.now())&&opponentBench.every(p=>p.benchReactUntil===0),'bench reacts to the clutch go-ahead basket captured in a winning replay, even before the buzzer');
 benchPlayers.forEach(p=>{p.benchReactUntil=0;});remaining=30;
 celebrateScoring(home[0],null,false,false);
 check(benchPlayers.every(p=>p.benchReactUntil===0),'ordinary shots do not trigger a bench celebration');
 check(freeThrowReleaseFeedback(.5,.2).good&&freeThrowReleaseFeedback(.5,.2).probability===100,'on-target free throw correctly reports guaranteed success');
 check(!freeThrowReleaseFeedback(.2,.2).good&&freeThrowReleaseFeedback(.2,.2).probability===0&&freeThrowReleaseFeedback(.8,.2).label.startsWith('LATE'),'off-target release reports timing and actual chance');
 check(freeThrowReleaseFeedback(.5,.28).randomTimingProbability===28,'random-release probability matches actual meter width');
 function lateLead(side='home'){
  resetMatchPresentation();running=true;currentQuarter=4;inbound=null;homeScore=side==='home'?60:61;awayScore=side==='away'?60:61;
  remaining=5.5;captureReplayFrame(performance.now()-100,true);
  rememberWinningShot(side==='home'?home[0]:away[0],2);
  if(side==='home')homeScore+=2;else awayScore+=2;
 }
 function cpuThrows(outcomes){
  inbound=null;const random=Math.random;Math.random=()=>outcomes.shift()??.99;
  try{callPersonalFoul(home[1],away[0],'QA SHOOTING FOUL',2);}finally{Math.random=random;}
 }
 function userThrows(positions){
  inbound=null;const raf=requestAnimationFrame,no=cancelAnimationFrame;let callback;
  globalThis.requestAnimationFrame=fn=>{callback=fn;return 1;};globalThis.cancelAnimationFrame=()=>{};
  try{
   callPersonalFoul(away[1],home[0],'QA SHOOTING FOUL',2);
   const button=all(document.body,x=>x.textContent==='RELEASE SHOT').at(-1);
   for(const pos of positions){const now=performance.now();callback(now+pos*650);button.onclick();}
  }finally{globalThis.requestAnimationFrame=raf;globalThis.cancelAnimationFrame=no;}
 }
 lateLead();remaining=3.5;cpuThrows([0,.99]);
 check(awayScore===62&&!winningReplay&&!replayOffer,'CPU free throw that ties the game clears both winning replay paths');
 remaining=1.5;userThrows([.5,.95]);
 check(homeScore===63&&!playWinningReplay(),'winning free throw does not replay the earlier field goal');
 lateLead();const held=winningReplay;cpuThrows([.99,.99]);
 check(awayScore===61&&winningReplay===held,'two missed CPU free throws preserve an unbroken winning lead');
 lateLead();cpuThrows([0,0]);
 check(awayScore===63&&!winningReplay,'CPU free throws that take the lead clear the stale clip');
 lateLead('away');remaining=3.5;userThrows([.5,.95]);
 check(homeScore===62&&!winningReplay&&!replayOffer,'user free throw that ties the game clears the away winning replay');
 remaining=1.5;rememberWinningShot(home[0],2);
 check(winningReplay?.side==='home'&&winningReplay.scores.at(-1).home===64,'later genuine winning field goal can record a fresh replay');
 resetMatchPresentation();
 // Sudden death ends on the first successful free throw, even on a multi-shot foul.
 running=true;paused=false;currentQuarter=7;homeScore=50;awayScore=50;remaining=1;
 home.concat(away,benchPlayers,opponentBench).forEach(p=>{p.gameBox={pts:0,fouls:0,fta:0,ftm:0};});
 userThrows([.5]);
 check(homeScore===51&&gameStat(home[0]).fta===1&&!has(document.body,'RELEASE SHOT')&&!paused,'sudden death home first made free throw closes remaining attempts');
 running=true;paused=false;currentQuarter=7;homeScore=50;awayScore=50;remaining=1;
 cpuThrows([0,0]);
 check(awayScore===51&&gameStat(away[0]).fta===1,'sudden death CPU first made free throw ends series');
 running=true;paused=false;currentQuarter=7;homeScore=50;awayScore=50;remaining=1;
 away[0].gameBox={pts:0,fouls:0,fta:0,ftm:0};home[1].gameBox.fouls=5;
 cpuThrows([.99,0]);
 check(awayScore===51&&gameStat(away[0]).fta===2,'sudden death missed first attempt retains second attempt');
 activeSeasonFixture=null;update(.016);
 check(!running,'sudden death winning free throw cannot be blocked by forced substitution');
 resetMatchPresentation();
 return results;
}
`;
const temp=path.replace('game.js','game.test-q401-temp.mjs');fs.writeFileSync(temp,code+hook);
try{const m=await import('file://'+temp);console.log(m.runTests());}finally{fs.unlinkSync(temp)}
process.exit(0);
