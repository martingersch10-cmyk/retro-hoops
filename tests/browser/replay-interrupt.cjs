const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),bin=require('@sparticuz/chromium').default;
const repo=process.env.RETRO_REPO||path.resolve(__dirname,'..','..');
// The fixture seeds a made dunk through the real scoring/ball handler, never a fake replay panel.
// Headless Chromium keeps tabs visible; emulate the OS visibility/pagehide notification in the
// actual browser, and switch tabs. Real iOS app-switch behavior remains a device acceptance test.
const hook=`
const originalUpdateForTest=update;let freezeForTest=false;
update=dt=>originalUpdateForTest(freezeForTest?0:dt);
window.qa={
  makeHighlight(scoringSide,final=false){
    freezeForTest=true;resetMatchPresentation();inbound=null;currentQuarter=final?4:1;
    remaining=final?1:60;elapsed=gameSettings.quarterLength*60-remaining;homeScore=final?60:0;awayScore=final?61:0;
    for(let i=0;i<24;i++)captureReplayFrame(performance.now()-(24-i)*100,true);
    const p=teamFor(scoringSide)[0],h=hoopFor(scoringSide);
    givePossession(scoringSide,p);launchBall(h.x,h.y,null,true,2,true);
    ball.shooter=p;ball.finishMove='dunk';ball.highlightDunk=true;ball.flight=ball.totalFlight=.01;ball.aiBlockChecked=true;
    updateBall(.02);updateReplayButton();
    if(final){remaining=0;elapsed=gameSettings.quarterLength*60;originalUpdateForTest(0);}
  },
  unfreeze(){freezeForTest=false;},
  state(){return {paused,running,inbound:inbound?.side??null,inboundElapsed:inbound?.elapsed??null,replay:!!replayPanel,interrupted:!!manualPausePanel,remaining,elapsed,ball:[ball.x,ball.y,ball.z,ball.flight,ball.owner?.name??null],score:[homeScore,awayScore],stamina:home.map(p=>p.stats.stamina),timeouts:timeoutsRemaining,actions:document.querySelector('.game-actions').style.display!=='none'};},
  interrupt(kind){if(kind==='pagehide'){window.dispatchEvent(new Event('pagehide'));return;}Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));},
  visible(){Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));},
  freeze(){freezeForTest=true;}
};
`;
(async()=>{
 const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true});
 const failures=[];
 try{
 for(const [width,height] of [[1280,720],[844,390],[667,320]]){
  const ctx=await b.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block'}),p=await ctx.newPage(),other=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://retro.test/**',r=>{const n=new URL(r.request().url()).pathname.slice(1)||'index.html',f=path.join(repo,n);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return n==='src/game.js'?r.fulfill({body:fs.readFileSync(f,'utf8')+hook,contentType:'text/javascript'}):r.fulfill({path:f});});
  const act=l=>width<900?l.tap():l.click(),state=()=>p.evaluate(()=>qa.state());
  await p.goto('http://retro.test/',{waitUntil:'domcontentloaded'});await other.goto('data:text/html,Background tab');await p.bringToFront();
  for(const s of ['.rh-career-pick','#create-career-btn','.rh-menu-footer .rh-primary','#start-btn'])await act(p.locator(s).first());
  await act(p.getByRole('button',{name:'JUMP',exact:true}));
  const replay=p.locator('.replay-scoreboard'),skip=p.getByRole('button',{name:'Skip replay immediately'}),resume=p.getByRole('button',{name:'RESUME',exact:true}).filter({visible:true});
  for(const [scoring,mode] of [['home','natural'],['away','skip'],['home','skip'],['away','natural'],['home','pagehide'],['away','ordinary']]){
   await p.evaluate(s=>qa.makeHighlight(s),scoring);
   const expectedSide=scoring==='home'?'away':'home',earned=await state();assert.equal(earned.inbound,expectedSide);assert.equal(earned.score[scoring==='home'?0:1],2);
   await act(p.locator('#highlight-replay'));await replay.waitFor();assert.match(await replay.textContent(),/Q1/);
   await p.evaluate(()=>qa.unfreeze());const before=await state();assert(before.paused);
   if(mode!=='ordinary'){
    await p.evaluate(kind=>qa.interrupt(kind),mode==='pagehide'?'pagehide':'visibilitychange');
    if(mode==='pagehide')await p.evaluate(()=>qa.interrupt('visibilitychange')); // duplicate lifecycle delivery
    await other.bringToFront();
    if(mode!=='skip')await new Promise(r=>setTimeout(r,4500));
    await p.bringToFront();await p.evaluate(()=>qa.visible());
   }
   if(mode==='skip'||mode==='ordinary')await act(skip);
   await replay.waitFor({state:'detached'});
   const result=await state();
   if(mode==='ordinary'){assert(!result.paused&&!result.interrupted);console.log('PASS',width,height,mode);continue;}
   if(!result.interrupted||!result.paused){failures.push([width,height,scoring,mode]);console.log('FAIL',width,height,scoring,mode,'replay resumed play without tap');continue;}
   assert.equal(await resume.count(),1,'exactly one Resume panel');
   await p.waitForTimeout(400);const frozen=await state();
   for(const key of ['remaining','elapsed','inbound','inboundElapsed','ball','score','stamina','timeouts'])assert.deepEqual(frozen[key],before[key],key+' must stay frozen until Resume');
   assert.equal(frozen.actions,false);
   await p.evaluate(()=>qa.freeze());await act(resume);const after=await state();assert(!after.paused&&!after.interrupted);assert.equal(after.actions,expectedSide==='home');
   await p.evaluate(()=>qa.unfreeze());await p.waitForFunction(b=>qa.state().inboundElapsed!==b,after.inboundElapsed);
   console.log('PASS',width,height,scoring,mode,'frozen until Resume');
  }
  // Ordinary interruptions still pause even with no replay.
  await p.evaluate(()=>{qa.freeze();qa.interrupt('visibilitychange');qa.visible();});
  assert((await state()).interrupted);await act(resume);assert(!(await state()).paused);
  // Real game-winning basket -> automatic postgame replay must not add a live-game Pause.
  await p.evaluate(()=>qa.makeHighlight('home',true));await replay.waitFor();
  assert(!(await state()).running);await p.evaluate(()=>{qa.interrupt('visibilitychange');qa.visible();});
  await act(skip);await replay.waitFor({state:'detached'});assert(!(await state()).interrupted);
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',width,height,'ordinary interruption and postgame replay');
 }
 }finally{await b.close()}
 assert.deepEqual(failures,[],'interrupted highlight must wait for Resume');
})().catch(e=>{console.error(e);process.exitCode=1});
