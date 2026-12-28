const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),bin=require('@sparticuz/chromium').default;
const repo=process.env.RETRO_REPO||path.resolve(__dirname,'..','..');
(async()=>{const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true});try{for(const [width,height] of [[1280,720],[844,390],[667,320]]){const ctx=await b.newContext({viewport:{width,height},hasTouch:width<1100,serviceWorkers:'block'}),p=await ctx.newPage();p.setDefaultTimeout(25000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('http://retro.test/**',async r=>{const n=new URL(r.request().url()).pathname.slice(1)||'index.html',f=path.join(repo,n);return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort();});await p.goto('http://retro.test/',{waitUntil:'domcontentloaded'});const act=l=>width<1100?l.tap():l.click();
const snapshot=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=='retro-hoops-settings-v1')));
const visibleSlots=()=>p.evaluate(()=>Array.from(document.querySelectorAll('.rh-career-pick,#main-settings-btn')).map(e=>{const r=e.getBoundingClientRect();return {label:e.textContent,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),inside:r.bottom<=innerHeight+1&&r.top>=0};}));
for(const occupied of [false,true]){
 if(occupied){await act(p.locator('.rh-career-pick').first());await act(p.locator('#create-career-btn'));await act(p.locator('.rh-menu-header').getByRole('button',{name:'Main menu'}));await p.locator('#main-settings-btn').waitFor();}
 const before=await snapshot(),slots=await visibleSlots();assert.equal(slots.length,4);assert(slots.every(x=>x.hit&&x.inside),JSON.stringify(slots));
 await act(p.locator('#main-settings-btn'));assert.equal(await p.locator('.rh-menu-title').textContent(),'SETTINGS');assert.equal(await p.locator('[data-career-slots]').count(),0);
 await p.getByRole('combobox',{name:'Difficulty',exact:true}).selectOption(occupied?'easy':'hard');
 await act(p.locator('.rh-menu-footer').getByRole('button',{name:'Back',exact:true}));assert.deepEqual(await snapshot(),before);assert((await visibleSlots()).every(x=>x.hit&&x.inside));console.log('PASS',width,height,occupied?'occupied slot':'all empty','all slot/settings buttons visible, settings Back, no career-storage mutation');
}
assert.deepEqual(errors,[]);await ctx.close();}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
