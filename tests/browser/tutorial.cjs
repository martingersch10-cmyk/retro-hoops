const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright-core'),bin=require('@sparticuz/chromium').default;
(async()=>{const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true});try{for(const [width,height] of [[1366,768],[844,390],[667,320]]){const ctx=await b.newContext({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block'}),p=await ctx.newPage();p.setDefaultTimeout(50000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('http://retro.test/**',async r=>{const f=path.join(process.env.RETRO_REPO||path.resolve(__dirname,'..','..'),new URL(r.request().url()).pathname.slice(1)||'index.html');return fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
await p.goto('http://retro.test/',{waitUntil:'domcontentloaded'});const act=l=>width<900?l.tap():l.click();
await act(p.locator('.rh-career-pick').first());await act(p.locator('#create-career-btn'));
await act(p.locator('.rh-menu-header').getByRole('button',{name:'Settings'}));
const tutorial=p.locator('.rh-menu-page:not([hidden])').getByRole('button',{name:'INTERACTIVE TUTORIAL'});
if(process.argv.includes('--baseline')){assert.equal(await tutorial.count(),0);console.log('BASELINE',width,height,'no tutorial button');await ctx.close();continue;}
await act(tutorial);assert.equal(await p.locator('.rh-menu-title').textContent(),'TUTORIAL');
await act(p.getByRole('button',{name:'You must pass or shoot',exact:true}));assert.match(await p.locator('.rh-menu-page:not([hidden])').getByText('Correct! Lesson completed.',{exact:true}).textContent(),/Correct/);
await act(p.locator('.rh-menu-footer').getByRole('button',{name:'Back'}));assert.equal(await p.locator('.rh-menu-title').textContent(),'SETTINGS');
assert.deepEqual(errors,[]);console.log('PASS',width,height,'Settings opens tutorial, first lesson responds, Back restores Settings');await ctx.close();}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
