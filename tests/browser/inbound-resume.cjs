const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),bin=require('@sparticuz/chromium').default;
const repo=process.env.RETRO_REPO||path.resolve(__dirname,'..','..');
const hook=`
const originalUpdateForTest=update;
let freezeForTest=false;
update=dt=>originalUpdateForTest(freezeForTest?0:dt);
window.qa={
 setup(side){freezeForTest=true;inbound=null;if(side)beginInbound(side,side==='home'?58:902,270,true);else{givePossession('home',home[0]);controls.setActionsVisible(true);}syncManualPauseButton();},
 state(){return {paused,running,inbound:inbound?.side??null,actions:document.querySelector('.game-actions').style.display!=='none',timeouts:timeoutsRemaining,quarter:currentQuarter,stamina:home[0].stats.stamina};},
 finishInbound(){if(inbound?.side==='home')passBall();freezeForTest=false;},
 interrupt(){Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));},
 endPeriod(q){freezeForTest=true;inbound=null;givePossession('home',home[0]);currentQuarter=q;homeScore=awayScore=20;elapsed=q>4?60:gameSettings.quarterLength*60;originalUpdateForTest(0);},
};
`;
(async()=>{
 const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true});
 const failures=[];
 try{
 for(const [width,height] of [[1280,720],[844,390],[667,320]]){
  const ctx=await b.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('http://retro.test/**',async r=>{const n=new URL(r.request().url()).pathname.slice(1)||'index.html',f=path.join(repo,n);if(!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return n==='src/game.js'?r.fulfill({body:fs.readFileSync(f,'utf8')+hook,contentType:'text/javascript'}):r.fulfill({path:f});});
  const act=l=>width<900?l.tap():l.click(),state=()=>p.evaluate(()=>qa.state());
  await p.goto('http://retro.test/',{waitUntil:'domcontentloaded'});
  for(const s of ['.rh-career-pick','#create-career-btn','.rh-menu-footer .rh-primary','#start-btn'])await act(p.locator(s).first());
  await act(p.getByRole('button',{name:'JUMP',exact:true}));
  for(const [side,mode] of [['away','manual'],['away','timeout'],['away','interrupt'],['home','manual'],['home','timeout'],[null,'manual']]){
   await p.evaluate(s=>qa.setup(s),side);
   const before=await state();assert.equal(before.actions,side!=='away');
   if(mode==='interrupt')await p.evaluate(()=>qa.interrupt());
   else await act(p.locator(mode==='timeout'?'#timeout-btn':'#manual-pause-button'));
   const during=await state();assert(during.paused);assert(!during.actions);
   assert.equal(during.timeouts,before.timeouts-(mode==='timeout'?1:0));
   if(mode!=='timeout')assert.equal(during.stamina,before.stamina);
   await act(mode==='timeout'?p.locator('#resume-btn'):p.getByRole('button',{name:'RESUME',exact:true}).filter({visible:true}));
   const after=await state();
   assert.equal(after.paused,false);assert.equal(after.inbound,side);
   if(after.actions!==(side!=='away'))failures.push([width,height,side,mode,after]);
   console.log(after.actions===(side!=='away')?'PASS':'FAIL',width,height,side,mode,'actions',after.actions);
   if(side){await p.evaluate(()=>qa.finishInbound());await p.waitForFunction(()=>qa.state().inbound===null);assert((await state()).actions);}
  }
  await p.evaluate(()=>qa.endPeriod(1));assert((await state()).paused);await act(p.locator('#resume-btn'));assert((await state()).actions);assert.equal((await state()).quarter,2);
  await p.evaluate(()=>qa.endPeriod(4));assert((await state()).paused);await act(p.locator('#resume-btn'));assert(!(await state()).actions);await act(p.getByRole('button',{name:'JUMP',exact:true}));assert((await state()).actions);assert.equal((await state()).quarter,5);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 }finally{await b.close()}
 assert.deepEqual(failures,[],'Resume unexpectedly revealed controls during opponent inbound');
})().catch(e=>{console.error(e);process.exitCode=1});
