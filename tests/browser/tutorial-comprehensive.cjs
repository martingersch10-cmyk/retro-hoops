const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright-core'),bin=require('@sparticuz/chromium').default;
const src=process.argv[2]||path.resolve(__dirname,'..','..');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),relative=url.pathname.replace(/^\/retro-hoops\//,'')||'index.html',file=path.join(src,relative);
 const types={'.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
 if(!url.pathname.startsWith('/retro-hoops/')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
 res.writeHead(200,{'content-type':types[path.extname(file)]||'text/html'}).end(relative==='src/game.js'?fs.readFileSync(file,'utf8')+'\nwindow.qaCareerSnapshot=()=>{const d=decodeCareerSave(localStorage.getItem(CAREER_SAVE_KEY));return {franchise:d.franchise,day:d.coaching.day,round:d.seasonState.round,season:d.seasonState.seasonNumber,homePlayers:d.homePlayers,benchPlayers:d.benchPlayers,tutorialCompleted:d.managerData.tutorialCompleted,fixtures:d.seasonState.fixtures};};':fs.readFileSync(file));
});
const correct=['You must pass or shoot','Swipe up while holding Pass','In front of the shooter','Calls a screen from the center','Coaching credits','Rest day','When the needle enters the green zone','The other team receives possession','In the next game if otherwise eligible','If you have fewer than five healthy contracted players','Draft picks','At quarter breaks'];
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({args:bin.args,executablePath:await bin.executablePath(),headless:true});
 try{
 for(const viewport of [{width:1280,height:720},{width:844,height:390},{width:667,height:320}]){
  const c=await b.newContext({viewport,hasTouch:viewport.width!==1280});
  await c.addInitScript(()=>{Math.random=()=>.5});
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
  const url='http://127.0.0.1:'+server.address().port+'/retro-hoops/';
  const btn=(name,root=p)=>root.getByRole('button',{name,exact:true});
  const active=()=>p.locator('#season-panel .rh-menu-page:not([hidden])');
  const click=async l=>{await l.waitFor();if(viewport.width===1280){await l.click();return;}const bb=await l.boundingBox();assert(bb&&bb.width>3&&bb.height>3);const x=bb.x+bb.width/2,y=bb.y+bb.height/2;assert(await l.evaluate((el,pt)=>el.contains(document.elementFromPoint(pt.x,pt.y)),{x,y}),'button actually receives tap');await p.touchscreen.tap(x,y);};
  const settings=async()=>{await click(btn('Settings'));await click(btn('INTERACTIVE TUTORIAL',active()));};
  await p.goto(url);await click(p.locator('.rh-career-pick').first());await click(p.locator('#create-career-btn'));await settings();
  let minScale=1;
  for(let i=0;i<correct.length;i++){
    const card=active().locator('.rh-tutorial-lesson');assert.equal(await card.count(),1);assert.equal(await card.getAttribute('data-lesson-index'),String(i));
    const scale=Number(await active().getAttribute('data-scale'));if(scale)minScale=Math.min(minScale,scale);
    const geom=await active().evaluate(el=>{const stage=el.parentElement,r=el.getBoundingClientRect(),s=stage.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,sTop:s.top,sBottom:s.bottom,sLeft:s.left,sRight:s.right,scale:el.dataset.scale};});
    assert(geom.bottom<=geom.sBottom+2&&geom.top>=geom.sTop-2&&geom.left>=geom.sLeft-2&&geom.right<=geom.sRight+2,'lesson fits stage: '+JSON.stringify(geom));
    assert((await card.innerText()).includes(i+' COMPLETED'));
    if(i===0){await click(btn('You can keep dribbling',card));assert(/Not quite/.test(await card.getByRole('status').innerText()));assert((await card.innerText()).includes('0 COMPLETED'));}
    await click(btn(correct[i],card));assert(/Correct/.test(await card.getByRole('status').innerText()));assert((await card.innerText()).includes((i+1)+' COMPLETED'));
    if(i===0){await click(btn(correct[i],card));assert((await card.innerText()).includes('1 COMPLETED'));}
    if(i<correct.length-1)await click(btn('Next ›'));else assert(await btn('Next ›').isDisabled());
  }
  await click(btn('Back'));await p.locator('#season-panel[data-menu-view=settings]').waitFor();
  await p.reload();await p.locator('#season-panel.open[data-menu-view=dashboard]').waitFor();await settings();assert((await active().innerText()).includes('12 COMPLETED'));
  // Test each of the existing instructional drills, using unchanged career autosave.
  for(let i=0;i<4;i++){
    for(let j=0;j<i;j++)await click(btn('Next ›'));
    const before=await p.evaluate(()=>JSON.stringify(window.qaCareerSnapshot()));
    await click(btn('TRY IT ON THE COURT',active()));
    await p.locator('#practice-controls').waitFor();
    const practiceLabel=await p.locator('#practice-status').innerText();assert(['SHOOTING','PASSES','STOPS','SCRIMMAGE'].some(l=>practiceLabel.startsWith(l)),practiceLabel);
    await click(btn('EXIT PRACTICE'));await p.locator('#season-panel.open[data-menu-view=dashboard]').waitFor();
    const after=await p.evaluate(()=>JSON.stringify(window.qaCareerSnapshot()));
    assert(after===before,'practice must not change the persisted gameplay career');
    await settings();
  }
  // Go to related menu and validate destinations.
  for(const [i,view] of [[4,'finances'],[5,'development'],[8,'roster'],[9,'roster'],[10,'trades'],[11,'settings']]){
    for(let j=0;j<i;j++)await click(btn('Next ›'));
    await click(btn('OPEN RELATED MENU',active()));await p.locator('#season-panel[data-menu-view='+view+']').waitFor();await settings();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',viewport,'12 lessons, wrong/correct/repeat feedback, pagination, save reload, four existing practice routes, six related menus, career unchanged. Minimum page scale',minScale);
  await c.close();
 }
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
