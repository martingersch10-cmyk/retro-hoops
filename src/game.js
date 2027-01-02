function annualHeightGrowth(age,height,roll=Math.random()){
 return Number.isFinite(height)&&age<21&&height<91&&roll<(age<20?.25:.12)?height+1:height;
}
function draftHeight(p){
 if(Number.isFinite(p.height))return p.height;
 let h=0;for(const c of String(p.name))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;
 return ([74,77,79,81,83][['PG','SG','SF','PF','C'].indexOf(p.position)]||78)+(h%7)-3;
}
function ensureDraftProfile(p){
 p.height=draftHeight(p);
 const keys=['speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'];
 let h=0;for(const c of String(p.name))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;
 for(const k of keys){h=(Math.imul(h,1664525)+1013904223)>>>0;if(!Number.isFinite(p[k]))p[k]=Math.max(45,Math.min(99,p.overall+(h%13)-6));}
 return p;
}
function initializeDraftedStats(player,profile){
 if(!profile)return;
 for(const k of ['height','age','shooting','finishing','passing','rebounding','defense','strength','speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'])if(Number.isFinite(profile[k]))player.stats[k]=profile[k];
 player.stats.naturalPosition=profile.position;
 player.stats.potentialRating=fixedPlayerPotential(player.name,profile);
 player.stats.salary=playerSalary(player.name);
}
function processAnnualRetirement(){if(seasonState.retirementProcessed===seasonState.seasonNumber)return;advanceAIPlayerDevelopment();seasonState.retirementProcessed=seasonState.seasonNumber;const totals=managerData.careerTotals||(managerData.careerTotals={});for(const row of Object.values(seasonState.playerStats||{})){if(!row.name)continue;const v=totals[row.name]||(totals[row.name]={gp:0,pts:0,reb:0,ast:0,stl:0,blk:0,championships:0});for(const k of ['gp','pts','reb','ast','stl','blk'])v[k]+=Number(row[k])||0;if(row.team===seasonState.champion)v.championships++;}const ages=managerData.playerAges||(managerData.playerAges={}),retired=seasonState.retiredPlayers||(seasonState.retiredPlayers=[]),stats=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));for(const team of TEAMS){const keep=[],jerseyNumbers=franchiseJerseyNumbers(team);team.roster.forEach((name,i)=>{const s=team===homeTeam?stats.get(name):null;const rookie=seasonState.draft.find(p=>p.selected&&p.name===name);const age=rookie?rookie.age:(ages[name]??s?.age??managerData.leaguePlayerProfiles?.[name]?.age??createPlayerStats(i).age)+1;ages[name]=age;if(s){if(!rookie){applyAnnualAging(s,name,age-1,s.injuryDaysRemaining>0?.7:1);s.height=annualHeightGrowth(age-1,s.height);}s.age=age;}else if(!rookie){const p=leaguePlayerProfile(name,i);p.height=annualHeightGrowth(age-1,p.height);p.age=age;}const chance=age<33?0:age<=40?[.05,.25,.41,.52,.63,.72,.79,.85][age-33]:Math.min(1-Number.EPSILON,1-.15*Math.pow(.25,(age-40)/5));if(Math.random()<chance){retired.push({name,age,team:team.short,jerseyNumber:jerseyNumbers[name],season:seasonState.seasonNumber,careerStats:{...totals[name]},overall:s?playerOverall({stats:s}):null});delete managerData.contracts[name];}else keep.push(name);});team.roster=keep;}if(homeTeam.roster.length>=5){rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(stats.has(p.name))p.stats=stats.get(p.name);else initializeDraftedStats(p,managerData.leaguePlayerProfiles?.[p.name]);p.stats.age=ages[p.name]??p.stats.age;});}saveCareer();}
function rosterLimit(){return ['draft','complete'].includes(seasonState.phase)?10:8;}
import { createControls, courtPointFromScreen } from './controls.js';
import { TEAMS, EASTERN_CONFERENCE, WESTERN_CONFERENCE, getLineup } from './teams.js';

/* Bundled LZ-String 1.5.0 (https://github.com/pieroxy/lz-string); browser-local, no network dependency.
MIT License

Copyright (c) 2013 pieroxy

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const careerCompression=function(){var r=String.fromCharCode,o="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=",n="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-$",e={};function t(r,o){if(!e[r]){e[r]={};for(var n=0;n<r.length;n++)e[r][r.charAt(n)]=n}return e[r][o]}var i={compressToBase64:function(r){if(null==r)return"";var n=i._compress(r,6,function(r){return o.charAt(r)});switch(n.length%4){default:case 0:return n;case 1:return n+"===";case 2:return n+"==";case 3:return n+"="}},decompressFromBase64:function(r){return null==r?"":""==r?null:i._decompress(r.length,32,function(n){return t(o,r.charAt(n))})},compressToUTF16:function(o){return null==o?"":i._compress(o,15,function(o){return r(o+32)})+" "},decompressFromUTF16:function(r){return null==r?"":""==r?null:i._decompress(r.length,16384,function(o){return r.charCodeAt(o)-32})},compressToUint8Array:function(r){for(var o=i.compress(r),n=new Uint8Array(2*o.length),e=0,t=o.length;e<t;e++){var s=o.charCodeAt(e);n[2*e]=s>>>8,n[2*e+1]=s%256}return n},decompressFromUint8Array:function(o){if(null==o)return i.decompress(o);for(var n=new Array(o.length/2),e=0,t=n.length;e<t;e++)n[e]=256*o[2*e]+o[2*e+1];var s=[];return n.forEach(function(o){s.push(r(o))}),i.decompress(s.join(""))},compressToEncodedURIComponent:function(r){return null==r?"":i._compress(r,6,function(r){return n.charAt(r)})},decompressFromEncodedURIComponent:function(r){return null==r?"":""==r?null:(r=r.replace(/ /g,"+"),i._decompress(r.length,32,function(o){return t(n,r.charAt(o))}))},compress:function(o){return i._compress(o,16,function(o){return r(o)})},_compress:function(r,o,n){if(null==r)return"";var e,t,i,s={},u={},a="",p="",c="",l=2,f=3,h=2,d=[],m=0,v=0;for(i=0;i<r.length;i+=1)if(a=r.charAt(i),Object.prototype.hasOwnProperty.call(s,a)||(s[a]=f++,u[a]=!0),p=c+a,Object.prototype.hasOwnProperty.call(s,p))c=p;else{if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++),s[p]=f++,c=String(a)}if(""!==c){if(Object.prototype.hasOwnProperty.call(u,c)){if(c.charCodeAt(0)<256){for(e=0;e<h;e++)m<<=1,v==o-1?(v=0,d.push(n(m)),m=0):v++;for(t=c.charCodeAt(0),e=0;e<8;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}else{for(t=1,e=0;e<h;e++)m=m<<1|t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t=0;for(t=c.charCodeAt(0),e=0;e<16;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1}0==--l&&(l=Math.pow(2,h),h++),delete u[c]}else for(t=s[c],e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;0==--l&&(l=Math.pow(2,h),h++)}for(t=2,e=0;e<h;e++)m=m<<1|1&t,v==o-1?(v=0,d.push(n(m)),m=0):v++,t>>=1;for(;;){if(m<<=1,v==o-1){d.push(n(m));break}v++}return d.join("")},decompress:function(r){return null==r?"":""==r?null:i._decompress(r.length,32768,function(o){return r.charCodeAt(o)})},_decompress:function(o,n,e){var t,i,s,u,a,p,c,l=[],f=4,h=4,d=3,m="",v=[],g={val:e(0),position:n,index:1};for(t=0;t<3;t+=1)l[t]=t;for(s=0,a=Math.pow(2,2),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;c=r(s);break;case 2:return""}for(l[3]=c,i=c,v.push(c);;){if(g.index>o)return"";for(s=0,a=Math.pow(2,d),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;switch(c=s){case 0:for(s=0,a=Math.pow(2,8),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 1:for(s=0,a=Math.pow(2,16),p=1;p!=a;)u=g.val&g.position,g.position>>=1,0==g.position&&(g.position=n,g.val=e(g.index++)),s|=(u>0?1:0)*p,p<<=1;l[h++]=r(s),c=h-1,f--;break;case 2:return v.join("")}if(0==f&&(f=Math.pow(2,d),d++),l[c])m=l[c];else{if(c!==h)return null;m=i+i.charAt(0)}v.push(m),l[h++]=i+m.charAt(0),i=m,0==--f&&(f=Math.pow(2,d),d++)}}};return i}();

const managerData={cash:8000000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[],tradeHistory:[]};
const DEFAULT_ROSTERS = new Map(TEAMS.map(team => [team.short, team.roster.slice()]));

const canvas = document.getElementById('court');
const ctx = canvas.getContext('2d');
const ui = {
  home: document.getElementById('home-score'), away: document.getElementById('away-score'),
  clock: document.getElementById('clock'), shotClock: document.getElementById('shot-clock'), period: document.getElementById('period'),
  homeName: document.getElementById('home-name'), awayName: document.getElementById('away-name'),
  overlay: document.getElementById('overlay'), pause: document.getElementById('pause-overlay'), timeout: document.getElementById('timeout-btn'),
  hint: document.getElementById('hint'), status: document.getElementById('status')
};
const W = 960, H = 540;
let scale = 1, running = false, paused = false, last = 0, elapsed = 0, remaining = 120, currentQuarter = 1;
let homeScore = 0, awayScore = 0, messageTimer = 0, aiTimer = 0, stealCooldown = 0;
let timeoutsRemaining = 2;
const GAME_SETTINGS_KEY='retro-hoops-settings-v1';
const gameSettings={difficulty:'normal',quarterLength:2,musicVolume:35,sfxVolume:70,joystickSide:'left',actionSide:'right',colorblind:false,motionPreference:'system',adaptiveDifficulty:false,jersey:'auto'};
function normalizeButtonPositions(input){const out={};for(const key of ['dribble','shoot','pass','switch']){const p=input?.[key];if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))out[key]={x:Math.max(5,Math.min(95,p.x)),y:Math.max(10,Math.min(90,p.y))};}return out;}
function applyControlLayout(){const joystick=document.getElementById('joystick'),actions=document.querySelector('.game-actions');if(joystick){joystick.dataset.side=gameSettings.joystickSide;joystick.style.left=gameSettings.joystickSide==='right'?'auto':'18px';joystick.style.right=gameSettings.joystickSide==='right'?'18px':'auto';joystick.style.bottom=gameSettings.joystickSide===gameSettings.actionSide?'112px':'17px';}if(actions){actions.style.left=gameSettings.actionSide==='left'?'16px':'auto';actions.style.right=gameSettings.actionSide==='right'?'16px':'auto';}}
function loadGameSettings(){try{const saved=JSON.parse(localStorage.getItem(GAME_SETTINGS_KEY)||'{}');gameSettings.difficulty=['easy','normal','hard'].includes(saved.difficulty)?saved.difficulty:'normal';const music=Number(saved.musicVolume??35),sfx=Number(saved.sfxVolume??70);gameSettings.quarterLength=[2,3,4,5].includes(Number(saved.quarterLength))?Number(saved.quarterLength):2;gameSettings.musicVolume=Number.isFinite(music)?clamp(music,0,100):35;gameSettings.sfxVolume=Number.isFinite(sfx)?clamp(sfx,0,100):70;gameSettings.colorblind=saved.colorblind===true;gameSettings.motionPreference=['system','reduced','full'].includes(saved.motionPreference)?saved.motionPreference:'system';gameSettings.adaptiveDifficulty=saved.adaptiveDifficulty===true;gameSettings.jersey=['auto','home','away','alternate'].includes(saved.jersey)?saved.jersey:'auto';gameSettings.joystickSide=saved.joystickSide==='right'?'right':'left';gameSettings.actionSide=saved.actionSide==='left'?'left':'right';gameSettings.buttonPositions=normalizeButtonPositions(saved.buttonPositions);applyControlLayout();}catch(e){console.warn('Settings could not be loaded',e);}}
function resetControlLayout(key=null){
 gameSettings.buttonPositions=normalizeButtonPositions(gameSettings.buttonPositions);
 if(key===null){gameSettings.joystickSide='left';gameSettings.actionSide='right';gameSettings.buttonPositions={};}
 else if(key==='joystickSide')gameSettings.joystickSide='left';
 else if(key==='actionSide')gameSettings.actionSide='right';
 else if(['dribble','shoot','pass','switch'].includes(key))delete gameSettings.buttonPositions[key];
 else return;
 saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);controls.setButtonPositions(gameSettings.buttonPositions);
}
function reducedMotionEnabled(){return gameSettings.motionPreference==='reduced'||(gameSettings.motionPreference!=='full'&&!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);}
function applyMotionPreference(){document.documentElement?.setAttribute('data-reduced-motion',String(reducedMotionEnabled()));}
function saveGameSettings(){applyMotionPreference();try{localStorage.setItem(GAME_SETTINGS_KEY,JSON.stringify(gameSettings));}catch(e){console.warn('Settings could not be saved',e);}}
loadGameSettings();applyMotionPreference();
window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',applyMotionPreference);
let shotClock = 24, shotClockShotInFlight = false, lastClockWarning=24;
const clockWarningStyle=document.createElement('style');clockWarningStyle.textContent='@keyframes shotClockFlash{50%{opacity:.35}} #shot-clock.urgent{color:#ff5656;animation:shotClockFlash .5s infinite} :root[data-reduced-motion="true"] #shot-clock.urgent{animation:none}';document.head.appendChild(clockWarningStyle);
let inbound = null;
const customCourtImage = new Image();
let customCourtReady = false;
customCourtImage.onload = () => { customCourtReady = true; };
customCourtImage.onerror = () => { customCourtReady = false; };
customCourtImage.src = new URL('../assets/courts/custom-court.webp', import.meta.url).href;
const hoopSprite = new Image();
let hoopSpriteReady = false;
hoopSprite.onload = () => { hoopSpriteReady = true; };
hoopSprite.onerror = () => { hoopSpriteReady = false; };
hoopSprite.src = new URL('../assets/hoops/retro-hoop.png', import.meta.url).href;
let homeTeam = TEAMS.find(t=>t.short==='BOS') || TEAMS[0];
let awayTeam = TEAMS.find(t=>t.short==='LA') || TEAMS.find(t=>t!==homeTeam);
let matchDifficulty='normal',matchJersey='home';
function jerseyPalette(team,variant){
 if(variant==='away')return {color:'#f7f4ed',dark:team.primary||'#26384b'};
 if(variant==='alternate')return {color:team.secondary||'#26384b',dark:team.primary||'#ffffff'};
 return {color:team.primary||'#26384b',dark:team.secondary||'#f7f4ed'};
}
function applyMatchJerseys(){
 const userHome=activeSeasonFixture?.home===homeTeam.short||!activeSeasonFixture;
 const variant=matchJersey==='auto'?(userHome?'home':'away'):matchJersey;
 const opponentVariant=variant==='away'?'home':'away';
 for(const p of home.concat(benchPlayers))Object.assign(p,jerseyPalette(homeTeam,variant));
 for(const p of away.concat(opponentBench))Object.assign(p,jerseyPalette(awayTeam,opponentVariant));
}
function pregameJerseyPicker(){
 document.getElementById('pregame-jersey')?.remove();
 const wrap=document.createElement('div');wrap.id='pregame-jersey';const label=document.createElement('label');label.textContent='YOUR JERSEY ';
 const select=managerSelect(['auto','home','away','alternate'].map(v=>({value:v,label:v.toUpperCase()})),gameSettings.jersey);
 select.setAttribute('aria-label','Choose jersey');select.onchange=()=>{gameSettings.jersey=select.value;matchJersey=select.value;applyMatchJerseys();saveGameSettings();};const matchup=document.createElement('div');matchup.className='rh-pregame-matchup';for(const t of [homeTeam,awayTeam]){const side=document.createElement('div');const badge=document.createElement('b');badge.className='rh-team-badge';badge.style.background=t.secondary;badge.style.borderColor=t.primary;badge.textContent=t.short;const title=document.createElement('strong');title.textContent=t.city+' '+t.name;const record=document.createElement('small');const st=seasonState.standings[t.short]||{w:0,l:0};record.textContent=st.w+'–'+st.l;side.append(badge,title,record);matchup.appendChild(side);}const list=document.createElement('div');list.className='rh-pregame-lineup';for(const p of home){const row=document.createElement('div');row.textContent=p.position+' · '+p.name+' · '+playerOverall(p)+' OVR';list.appendChild(row);}const heading=document.createElement('h3');heading.textContent='STARTING LINEUP';const sim=document.createElement('button');sim.textContent='SIMULATE';sim.className='secondary-btn';sim.onclick=()=>{if(activeSeasonFixture?.playoffKey){activeSeasonFixture=null;ui.overlay.classList.add('hidden');choosePlayoffGame(false);}else if(simulateNextUserGame()){ui.overlay.classList.add('hidden');ui.overlay.classList.remove('pregame-ready');}};wrap.append(matchup,heading,list,label,select,sim);document.getElementById('start-btn').before(wrap);
}
const arenaSurroundingsCache=new Map();
function arenaSurroundings(team){
 const key=team.short+'|'+team.primary+'|'+team.secondary;
 if(arenaSurroundingsCache.has(key))return arenaSurroundingsCache.get(key);
 const art=document.createElement('canvas');art.width=W;art.height=H;const g=art.getContext('2d');
 const main=team.primary||'#26384b',accent=team.secondary||'#fff4d9';
 g.fillStyle='#101820';g.fillRect(0,0,W,17);g.fillRect(0,H-17,W,17);g.fillRect(0,17,17,H-34);g.fillRect(W-17,17,17,H-34);
 let seed=0;for(const c of team.short)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 const colors=[main,accent,'#2f3743','#b2a89b','#786a5b'];
 const seat=(x,y,i)=>{const k=(Math.imul(i+seed,1664525)+1013904223)>>>0;g.fillStyle=colors[k%colors.length];g.fillRect(x,y,5,4);g.fillStyle='#0d1521';g.fillRect(x,y+4,5,1);};
 for(let x=23,i=0;x<W-22;x+=9,i++){seat(x,3,i);seat(x,10,i+151);seat(x,H-14,i+302);seat(x,H-7,i+453);}
 for(let y=23,i=0;y<H-22;y+=9,i++){seat(3,y,i+604);seat(10,y,i+755);seat(W-15,y,i+906);seat(W-8,y,i+1057);}
 g.fillStyle=main;g.fillRect(340,0,280,17);g.fillRect(340,H-17,280,17);g.fillStyle=accent;g.font='bold 10px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText((team.city+' '+team.name).toUpperCase(),480,8);g.fillText(team.short+' · HOME COURT',480,H-8);
 arenaSurroundingsCache.set(key,art);return art;
}
function drawFranchiseCourtBrand(){
 const team=activeSeasonFixture?seasonTeamByCode[activeSeasonFixture.home]||homeTeam:homeTeam;
 ctx.save();ctx.drawImage(arenaSurroundings(team),0,0);ctx.strokeStyle=team.primary||'#26384b';ctx.lineWidth=8;ctx.strokeRect(18,18,W-36,H-36);
 ctx.strokeStyle=team.secondary||'#fff';ctx.lineWidth=3;ctx.strokeRect(24,24,W-48,H-48);
 ctx.globalAlpha=.75;ctx.fillStyle=team.primary||'#26384b';ctx.beginPath();ctx.arc(W/2,H/2,42,0,Math.PI*2);ctx.fill();
 ctx.globalAlpha=1;ctx.strokeStyle=team.secondary||'#fff';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 25px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(team.short,W/2,H/2);ctx.restore();
}
function adaptiveMatchDifficulty(base,recent,enabled){
 if(!enabled||recent.length<4)return base;
 const window=recent.slice(-6),rate=window.filter(Boolean).length/window.length,levels=['easy','normal','hard'],i=Math.max(0,levels.indexOf(base));
 return levels[Math.max(0,Math.min(2,i+(rate>=.75?1:rate<=.25?-1:0)))];
}
let activeSeasonFixture=null,practiceMode=null,practicePasses=0,practiceStops=0;
const leagueInfo = { teams: TEAMS.length, eastern: EASTERN_CONFERENCE.length, western: WESTERN_CONFERENCE.length };
let lineup = getLineup(homeTeam);
ui.homeName.textContent = `${homeTeam.city.toUpperCase()} ${homeTeam.name.toUpperCase()}`;
ui.awayName.textContent = `${awayTeam.city.toUpperCase()} ${awayTeam.name.toUpperCase()}`;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);
resize();

const homeSpots = [[180,270],[270,150],[270,390],[365,205],[365,335]];
const awaySpots = [[780,270],[690,150],[690,390],[595,205],[595,335]];
const positions = ['PG','SG','SF','PF','C'];
function createPlayerStats(index) {
  return {
    stamina: 92 - index * 2, condition: 100,
    strength: [66,70,75,82,90][index] || 72,
    height: [74,77,79,81,83][index] || 78,
    finishing: [72,78,82,84,86][index] || 75,
    shooting: [86,84,78,70,64][index] || 75,
    age: 21 + ((index * 3 + 2) % 12),
    passing: [88,82,76,70,65][index] || 72,
    rebounding: [62,68,74,86,92][index] || 70,
    defense: [68,72,78,84,90][index] || 72,
    speed: [91,88,83,76,68][index] || 78,
    vertical: [88,84,80,76,70][index] || 75,
    morale: 75, salary: Math.max(1000000, 550000 + index * 95000), injury: null, injuryDaysRemaining: 0, xp: 0, xpLevel: 1, potential: 3 + (index % 3), minutesPlayed: 0
  };
}
const coaching = {
  headCoach: { name: 'Head Coach', level: 1, xp: 0, salary: 1250000, practiceIntensity: 2 },
  trainer: { name: 'Athletic Trainer', level: 1, xp: 0, salary: 425000 },
  day: 1, gamesCompleted: 0
};
function xpNeeded(level){ return level * 100; }
function fixedPlayerPotential(name,stats){
 const registry=managerData.fixedPlayerPotentials||(managerData.fixedPlayerPotentials={});
 if(isEmergencyReplacement(name))return registry[name]=40;
 if(!Number.isFinite(registry[name])){
  const stored=managerData.leaguePlayerProfiles?.[name]?.potential;
  const value=Number.isFinite(stored)&&stored>=40?stored:Number.isFinite(stats?.potentialRating)?stats.potentialRating:(stats?.potential??3)>=40?stats.potential:80+2*(stats?.potential??3);
  registry[name]=clamp(value,40,99);
 }
 return registry[name];
}
function improveHomeAttribute(player,key,amount){
 if(isEmergencyReplacement(player.name))return;
 const a=player.stats,ceiling=fixedPlayerPotential(player.name,a),keys=['shooting','finishing','strength'];
 const headroom=Math.max(0,ceiling*3-keys.reduce((sum,k)=>sum+(a[k]??70),0));
 const gain=keys.includes(key)?Math.min(amount,headroom):headroom>0?amount:0;
 a[key]=Math.min(99,a[key]+gain);
}
function youthDevelopmentFactor(age){return age<=21?1.3:age<=24?1.15:age<=27?1:age<=30?.75:.45;}
function addPlayerXP(player, amount){
  if(isEmergencyReplacement(player.name))return 0;
  const a=player.stats;
  if(a.xpLevel>=a.potential)return 0;
  a.xp+=Math.max(0,Math.round(amount*youthDevelopmentFactor(managerData.playerAges?.[player.name]??a.age??25)));
  let levels=0;
  while(a.xp>=xpNeeded(a.xpLevel)&&a.xpLevel<a.potential){a.xp-=xpNeeded(a.xpLevel);a.xpLevel++;levels++;}
  if(a.xpLevel>=a.potential)a.xp=0;
  if(levels){
    const growth=['shooting','finishing','strength'];
    for(let i=0;i<levels;i++){
      const attribute=growth.reduce((best,key)=>(a[key]??70)<(a[best]??70)?key:best,growth[0]);
      improveHomeAttribute(player,attribute,1);
    }
    // Morale is updated by game results and playing time.
  }
  return levels;
}
function awardGameDevelopment(){
  coaching.gamesCompleted++;
  coaching.headCoach.xp+=25+Math.round(coaching.headCoach.level*8);
  while(!coaching.headCoach.vacant&&coaching.headCoach.level<5&&coaching.headCoach.xp>=coaching.headCoach.level*150){
    coaching.headCoach.xp-=coaching.headCoach.level*150;coaching.headCoach.level++;
  }
  home.concat(benchPlayers).forEach(player=>{
    const minutes=player.stats.minutesPlayed||0;
    const intensityBonus=1+(coaching.headCoach.practiceIntensity-1)*.08;
    const earned=minutes*8*(1+coaching.headCoach.level*.12)*intensityBonus;
    const levels=addPlayerXP(player,earned);
    if(levels)player.stats.lastDevelopment='LEVEL UP';
    const share=minutes/Math.max(1,gameSettings.quarterLength*4);const playingTime=player.stats.injuryDaysRemaining>0?0:share>=.5?2:share>=.2?0:-2;player.stats.morale=clamp(player.stats.morale+personalityMoraleDelta(player.name,(homeScore>=awayScore?2:-2)+playingTime,rosterLeadership(homeTeam)),0,100);
  });
  coaching.trainer.xp+=12;
  while(!coaching.trainer.vacant&&coaching.trainer.level<5&&coaching.trainer.xp>=coaching.trainer.level*180){
    coaching.trainer.xp-=coaching.trainer.level*180;coaching.trainer.level++;
  }
}
function practiceTeam(){
  if(running){setMessage('PRACTICE IS AVAILABLE BETWEEN GAMES');return;}
  const before=trainingSnapshot();
  const intensity=coaching.headCoach.practiceIntensity;
  home.concat(benchPlayers).forEach(player=>{
    const a=player.stats;
    if(a.injuryDaysRemaining>0)return;
    const earned=(8+coaching.headCoach.level*2)*intensity;
    addPlayerXP(player,earned);
    a.condition=Math.max(35,a.condition-(2.5+intensity*2));
    a.stamina=Math.max(25,a.stamina-(3+intensity*3));
  });
  coaching.headCoach.xp+=5*intensity;
  setMessage('PRACTICE COMPLETE · INTENSITY '+intensity);
  renderCoachPanel();saveCareer();showTrainingSummary(before,'TEAM PRACTICE');
}
function takeRestDay(){
  const fixture=nextFranchiseGame();if(fixture&&coaching.day>=nextGameDay(fixture)){setMessage('GAME DAY · TIP OFF FIRST');return;}
  if(running){setMessage('REST DAYS ARE AVAILABLE BETWEEN GAMES');return;}
  coaching.day++;
  const recovery=10+coaching.trainer.level*5;
  home.concat(benchPlayers,away).forEach(player=>{
    player.stats.condition=Math.min(100,player.stats.condition+recovery);
    player.stats.stamina=Math.min(100,player.stats.stamina+recovery*1.4);
    if(player.stats.injuryDaysRemaining>0){
      const daysRecovered=1+Math.floor((coaching.trainer.level-1)/3);
      player.stats.injuryDaysRemaining=Math.max(0,player.stats.injuryDaysRemaining-daysRecovered);
      if(player.stats.injuryDaysRemaining===0){
        seasonState.injuryEvents=seasonState.injuryEvents||[];
        seasonState.injuryEvents.push({type:'recovery',player:player.name,injury:player.stats.injury,day:coaching.day,season:seasonState.seasonNumber});
        player.stats.injury=null;
      }
    }
  });
  coaching.trainer.xp+=8;
  while(!coaching.trainer.vacant&&coaching.trainer.level<5&&coaching.trainer.xp>=coaching.trainer.level*180){
    coaching.trainer.xp-=coaching.trainer.level*180;coaching.trainer.level++;
  }
  setMessage('REST DAY · TEAM RECOVERED');
  renderCoachPanel();saveCareer();
}

const injuryTypes = [
  { name:'Ankle sprain', min:1, max:3 },
  { name:'Knee soreness', min:1, max:4 },
  { name:'Wrist injury', min:1, max:2 },
  { name:'Muscle strain', min:2, max:5 }
];
const seriousInjuryTypes=[{name:'Severe knee sprain',min:25,max:50},{name:'Fracture',min:30,max:55},{name:'Major muscle tear',min:35,max:65}];
function injurePlayer(player){
  if(!player||player.stats.injuryDaysRemaining>0)return;
  const pool=Math.random()<.035?seriousInjuryTypes:injuryTypes;
  const type=pool[Math.floor(Math.random()*pool.length)];
  const days=type.min+Math.floor(Math.random()*(type.max-type.min+1));
  player.stats.injury=type.name;
  player.stats.injuryDaysRemaining=days;
  seasonState.injuryEvents=seasonState.injuryEvents||[];
  seasonState.injuryEvents.push({type:'injury',player:player.name,injury:type.name,day:coaching.day,season:seasonState.seasonNumber});
  player.stats.condition=Math.max(20,player.stats.condition-12);
  // Injury does not directly alter morale.
  setMessage(player.name.toUpperCase()+' INJURED · '+days+' DAYS');
  if(home.includes(player)){
    const slot=home.indexOf(player);
    const reserveIndex=benchPlayers.findIndex(reserve=>reserve.stats.injuryDaysRemaining===0);
    if(reserveIndex>=0)setMessage('INJURY · SUBSTITUTE AT NEXT STOPPAGE');
    else setMessage('INJURY: '+player.name.toUpperCase()+' OUT · SHORT-HANDED');
  }
  renderManagementPanel();if(seriousInjuryTypes.includes(type)&&home.includes(player))stopForSeriousInjury(player);
}
function checkInjuryRisk(dt){
  home.forEach(player=>{
    const a=player.stats;
    if(paused||!player.movingThisFrame||a.injuryDaysRemaining>0)return;
    const fatigueRisk=Math.max(0,(35-a.stamina)/35)+Math.max(0,(65-a.condition)/65);
    const chancePerSecond=.00015+fatigueRisk*.004;
    if(Math.random()<chancePerSecond*dt)injurePlayer(player);
  });
}
function prepareHealthyLineup(){
  if(emergencyRosterPlan().needed||!prepareContractedLineup())return false;
  const stats=new Map(home.concat(benchPlayers).filter(p=>p.name).map(p=>[p.name,p.stats]));
  const ordered=homeTeam.roster.slice();
  const available=name=>!!name&&!contractExpired(name)&&!(stats.get(name)?.injuryDaysRemaining>0);
  for(let slot=0;slot<5;slot++){
    if(available(ordered[slot]))continue;
    const reserve=ordered.findIndex((name,index)=>index>=5&&available(name));
    if(reserve<0)return false;
    [ordered[slot],ordered[reserve]]=[ordered[reserve],ordered[slot]];
  }
  if(ordered.some((name,i)=>name!==homeTeam.roster[i])){
    homeTeam.roster=ordered;rebuildTeams();
    for(const player of home.concat(benchPlayers))if(stats.has(player.name))player.stats=stats.get(player.name);
  }
  return true;
}
function openTipOffRoster(action='TIP OFF'){
  const {needed,eligible}=emergencyRosterPlan();
  activeSeasonFixture=null;
  document.getElementById('pregame-jersey')?.remove();
  document.getElementById('pregame-back-btn').hidden=true;
  ui.overlay.classList.add('hidden');
  ui.overlay.classList.remove('pregame-ready');
  seasonState.lastResult=action+' NEEDS 5 HEALTHY, CONTRACTED PLAYERS · '+Math.max(0,5-needed)+' AVAILABLE. '+(eligible?'Choose emergency replacements below.':'Check injuries, contracts, and roster space below.');
  openDashboardView('roster');
}

function franchiseJerseyNumbers(team){
 const all=managerData.jerseyNumbers||(managerData.jerseyNumbers={});
 const assigned=all[team.short]||(all[team.short]={});
 const blocked=new Set((managerData.retiredJerseys?.[team.short]||[]).map(e=>e.number));
 const used=new Set(blocked),pending=[];
 for(const name of team.roster){
  const n=assigned[name];
  if(Number.isInteger(n)&&n>=0&&n<=99&&!used.has(n))used.add(n);else pending.push(name);
 }
 for(const name of pending){
  const i=team.roster.indexOf(name),priorTeam=managerData.franchiseTenureStarts?.[name]?.team;
  const previous=managerData.jerseyNumbers?.[priorTeam]?.[name]??managerData.leaguePlayerProfiles?.[name]?.jerseyNumber;
  const preferred=Number.isInteger(previous)&&previous>=0&&previous<=99?previous:i<5?[3,7,11,21,24][i]:30+i-5;
  let n=preferred;
  if(used.has(n))n=Array.from({length:100},(_,j)=>(preferred+j)%100).find(j=>!used.has(j));
  if(n===undefined)throw new Error('No available jersey numbers');
  assigned[name]=n;used.add(n);
 }
 return assigned;
}
function franchiseJerseyNumber(team,name){return franchiseJerseyNumbers(team)[name];}
function refreshFranchiseJerseys(){home.concat(benchPlayers).forEach(p=>{p.number=franchiseJerseyNumber(homeTeam,p.name);});away.forEach(p=>{p.number=franchiseJerseyNumber(awayTeam,p.name);});}
function availableJerseyNumbers(team,name){
 if(!team.roster.includes(name))return [];
 const assigned=franchiseJerseyNumbers(team);
 const blocked=new Set((managerData.retiredJerseys?.[team.short]||[]).map(e=>e.number));
 for(const other of team.roster)if(other!==name)blocked.add(assigned[other]);
 return Array.from({length:100},(_,i)=>i).filter(n=>!blocked.has(n));
}
function changeFranchiseJersey(name,number){
 if(running||!Number.isInteger(number)||!availableJerseyNumbers(homeTeam,name).includes(number))return false;
 franchiseJerseyNumbers(homeTeam)[name]=number;
 refreshFranchiseJerseys();saveCareer();return true;
}
function jerseyCeremonySummary(player){
 const name=player.name||player.playerName,stats=player.careerStats||{},avg=playerCareerAverages(name),rings=championshipRings(name),awards=(managerCareer.playerAwards||[]).filter(a=>a.player===name);
 return {name,number:player.jerseyNumber,games:stats.gp??avg.gp,ppg:avg.pts,rpg:avg.reb,apg:avg.ast,spg:avg.stl,bpg:avg.blk,rings,awards};
}
function showJerseyRetirementCeremony(player){
 const data=jerseyCeremonySummary(player);document.getElementById('jersey-ceremony')?.remove();
 const panel=document.createElement('section');panel.id='jersey-ceremony';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Jersey retirement ceremony');panel.style.cssText='position:fixed;inset:0;z-index:99999;background:#101827;color:#fff4d9;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:12px;overflow:auto;text-align:center;padding:24px';
 const header=document.createElement('h2');header.textContent='FOREVER IN THE RAFTERS';
 const jersey=document.createElement('div');jersey.style.cssText='background:'+homeTeam.primary+';border:6px solid '+homeTeam.secondary+';padding:20px 44px;border-radius:15px;font:bold 54px monospace;color:white;text-shadow:2px 2px #000';jersey.textContent='#'+data.number;
 const name=document.createElement('h2');name.textContent=data.name;
 const details=document.createElement('p');details.textContent=homeTeam.city+' '+homeTeam.name+' · Jersey retired in season '+seasonState.seasonNumber;
 const stats=document.createElement('p');stats.textContent='CAREER · '+data.games+' GP · '+data.ppg+' PPG · '+data.rpg+' RPG · '+data.apg+' APG · '+data.spg+' SPG · '+data.bpg+' BPG';
 const championship=document.createElement('p');championship.textContent='CHAMPIONSHIPS · '+data.rings.length+(data.rings.length?' · '+data.rings.map(r=>'S'+r.season+' '+r.team).join(' · '):' recorded');
 const awards=document.createElement('div');awards.textContent=data.awards.length?'CAREER AWARDS: '+data.awards.map(a=>a.type+' (S'+a.season+')').join(' · '):'No individual awards recorded.';
 const close=document.createElement('button');close.textContent='HONOR PLAYER & CONTINUE';close.onclick=()=>panel.remove();
 panel.append(header,jersey,name,details,stats,championship,awards,close);document.body.appendChild(panel);playSfx('score');
}
function retireFranchiseJersey(player){
 if(running||player.team!==homeTeam.short||!Number.isInteger(player.jerseyNumber))return false;
 const all=managerData.retiredJerseys||(managerData.retiredJerseys={});
 const entries=all[player.team]||(all[player.team]=[]);
 if(entries.some(e=>e.number===player.jerseyNumber||e.name===player.name)||entries.length>=90)return false;
 entries.push({number:player.jerseyNumber,name:player.name,season:seasonState.seasonNumber});
 refreshFranchiseJerseys();saveCareer();return true;
}
function makeTeam(spots, color, dark, side, roster) {
  return spots.map(([x,y],i)=>({
    x,y,homeX:x,homeY:y,r:17,speed:side==='home'?1:0.88,color,dark,
    number:franchiseJerseyNumber(side==='home'?homeTeam:awayTeam,roster[i]),name:roster[i],side,dx:0,dy:0,hasBall:false,
    position:positions[i],stats:createPlayerStats(i),movingThisFrame:false
  }));
}
let home = makeTeam(homeSpots,homeTeam.primary,homeTeam.secondary,'home',lineup.starters);
let away = makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));
let controlled = home[0];
let ball = {x:controlled.x,y:controlled.y-18,z:0,owner:controlled,flight:0,totalFlight:.72,start:null,end:null,shot:false,made:false,points:2,lastTouchSide:'home'};
let possession = 'home';
let move = {x:0,y:0};

const controls = createControls(canvas,{
  onMove:(x,y)=>{move={x,y};},
  onPass:(kind='chest',jumpPass=false)=>{if(!running||paused)return; if(inbound&&inbound.side==='home'){passBall(null,kind);return;} if(possession==='home')passBall(null,kind,jumpPass);else attemptSteal();},
  canStartShot:()=>running&&!paused&&!inbound&&possession==='home'&&ball.owner?.side==='home'&&ball.flight<=0,
  onPumpFake:()=>{if(!running||paused||inbound||ball.owner?.side!=='home')return;const p=ball.owner,now=performance.now();if(now-(p.lastFake||-Infinity)<900)return;p.lastFake=now;p.dribblePickedUp=true;p.action='shoot';p.actionUntil=now+240;const def=nearest(away,p);p.fakeCount=(p.fakeCount||0)+1;const hoop=hoopFor(p.side),range=distance(p,hoop),gap=def?distance(def,p):Infinity;const front=def?((def.x-p.x)*(hoop.x-p.x)+(def.y-p.y)*(hoop.y-p.y))/Math.max(1,gap*range):0;const chance=clamp((.30+((p.stats.shooting??70)-(def?.stats.defense??70))*.006)*clamp(1-(range-100)/300,.05,1)*clamp(1-gap/90,.1,1)*(.75+.25*Math.max(0,front))*Math.pow(.55,p.fakeCount-1),.005,.65);const predictability=userMovePredictability('pumpFake',def,p);if(def&&gap<65&&Math.random()<chance*(1-predictability)*(Math.min(shotClock,remaining)<4?.45:1)){def.action='block';def.actionUntil=now+550;def.fakeRecoveryUntil=now+550;}setMessage('PUMP FAKE');},onDribbleMove:kind=>performDribbleMove(kind),onShotWindow:()=>shotWindow(ball.owner),onShotCenter:()=>SHOT_RELEASE_CENTER,onShotDuration:()=>playerReleaseDuration(ball.owner),onShotAnchor:()=>ball.owner?.side==='home'?{x:ball.owner.x,y:ball.owner.y}:null,onShoot:(power)=>{if(!running||paused)return; if(ball.lastShotSide&&!ball.owner)attemptBlock();else if(possession==='home')shoot(power);else attemptBlock();},
  onSwitch:()=>{if(!running||paused||possession!=='away')return;switchDefender();}
});
controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);controls.setButtonPositions(gameSettings.buttonPositions);
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function teamFor(side){return side==='home'?home:away;}
function opponent(side){return side==='home'?'away':'home';}
function hoopFor(side){return side==='home'?{x:850,y:270}:{x:110,y:270};}
function setMessage(t){ui.hint.textContent=t;messageTimer=1.7;}
function nearest(list,point,exclude=null){
  return list.filter(p=>p!==exclude).reduce((best,p)=>!best||distance(p,point)<distance(best,point)?p:best,null);
}
function canUserIntentionalFoul(state){
 return state.running&&!state.paused&&!state.inbound&&state.possession==='away'&&state.carrier&&state.defender&&!state.fouledOut&&state.distance<=45&&state.cooldown<=0;
}
function requestIntentionalFoul(){
 const carrier=ball.owner,defender=controlled;
 if(!canUserIntentionalFoul({running,paused,inbound,possession,carrier:carrier?.side==='away',defender:home.includes(defender)&&eligibleOnCourt(defender),fouledOut:defender?hasFouledOut(defender):true,distance:carrier&&defender?distance(carrier,defender):Infinity,cooldown:stealCooldown})){setMessage('GET CLOSE TO THE BALL HANDLER TO FOUL');return;}
 stealCooldown=1.1;callPersonalFoul(defender,carrier,'INTENTIONAL FOUL',0);
}
function recentShotModifier(results){
 if(!Array.isArray(results)||results.length<3)return 0;
 const recent=results.slice(-5),rate=recent.filter(Boolean).length/recent.length;
 return Math.max(-.035,Math.min(.035,(rate-.5)*.07));
}
function rememberFieldGoal(p,made){if(p)p.recentFieldGoals=[...(p.recentFieldGoals||[]),!!made].slice(-5);}
function substitutionWarning(stats){
 if((stats.injuryDaysRemaining||0)>0)return 'INJURED';
 if((stats.stamina??100)<=25)return 'EXHAUSTED';
 if((stats.condition??100)<=30)return 'LOW CONDITION';
 return '';
}
function inOffensiveLane(p){return p.side==='home'?p.x>=690&&p.x<=902&&Math.abs(p.y-270)<=85:p.x>=58&&p.x<=270&&Math.abs(p.y-270)<=85;}
function advanceLaneTime(previous,inLane,dt){return inLane?previous+dt:0;}
let lanePlayer=null,laneSeconds=0;
function enforceUserLane(dt){const p=ball.owner;if(inbound||practiceMode||possession!=='home'||!p||p!==controlled){lanePlayer=null;laneSeconds=0;return false;}if(lanePlayer!==p){lanePlayer=p;laneSeconds=0;}laneSeconds=advanceLaneTime(laneSeconds,inOffensiveLane(p),dt);if(laneSeconds<3)return false;addGameStat(p,'tov');lanePlayer=null;laneSeconds=0;beginInbound('away',p.x,p.y);setMessage('OFFENSIVE THREE SECOND VIOLATION');return true;}
function switchDefender(){
  const target=ball.owner&&ball.owner.side==='away'?ball.owner:ball;
  const eligible=home.filter(p=>p!==controlled&&eligibleOnCourt(p));const next=nearest(eligible,target);
  if(next){controlled=next;setMessage('CONTROL: '+next.name.toUpperCase());}
}
let lastAssistPass=null;
function gameStat(p){return p.gameBox||(p.gameBox={pts:0,reb:0,ast:0});}
function addGameStat(p,key,amount=1){if(p){const b=gameStat(p);b[key]=(b[key]||0)+amount;if((key==='stl'||key==='blk')&&amount>0)reactCrowd(p.side,key);}}
function recordFieldGoal(p,points,made){
 if(!p)return;
 rememberFieldGoal(p,made);addGameStat(p,'fga');if(points===3)addGameStat(p,'tpa');
 if(made){addGameStat(p,'fgm');if(points===3)addGameStat(p,'tpm');}
}
let backcourtState={side:null,seconds:0,front:false},injuryStopPlayer=null;
function resetBackcourt(side=null){backcourtState={side,seconds:0,front:false};}
function advanceBackcourt(state,side,x,dt,controlledBall=true){
 const next=state.side===side?{...state}:{side,seconds:0,front:false};
 if(!next.front)next.seconds+=dt;
 if(controlledBall){const front=side==='home'?x>=480:x<=480;if(next.front&&!front)return {state:next,violation:'BACKCOURT VIOLATION'};if(front)next.front=true;}
 if(!next.front&&next.seconds>=8)return {state:next,violation:'EIGHT SECOND VIOLATION'};
 return {state:next,violation:null};
}
function enforceBackcourt(dt){
 if(inbound||(practiceMode&&practiceMode!=='scrimmage'))return false;
 const owner=ball.owner,passing=!owner&&ball.flight>0&&!ball.shot&&ball.passer&&!ball.inboundPassSide;
 if(!owner&&!passing)return false;
 const actor=owner||ball.passer,result=advanceBackcourt(backcourtState,actor.side,owner?owner.x:ball.x,dt,!!owner);backcourtState=result.state;
 if(!result.violation)return false;
 addGameStat(actor,'tov');beginInbound(opponent(actor.side),clamp(ball.x,58,902),clamp(ball.y,58,482));setMessage(result.violation);return true;
}
function foulAward(explicit,teamCount){return explicit>0?explicit:teamCount>=5?2:0;}
function reboundShotClock(clock){return Math.max(14,clock);}
function shouldExpireShotClock(clock,shotInFlight,pendingShot){return clock<=0&&!shotInFlight&&!pendingShot;}
function updateInboundCountdown(){
 const live=running&&inbound&&!inbound.confirmed;
 let el=document.getElementById('inbound-countdown');
 if(!live){if(el)el.hidden=true;return;}
 if(!el){el=document.createElement('div');el.id='inbound-countdown';el.style.cssText='position:fixed;top:13%;left:50%;transform:translateX(-50%);z-index:35;background:#142323;color:#fff;padding:6px 12px;border-radius:6px;font:bold 16px monospace;pointer-events:none';document.body.appendChild(el);}
 el.hidden=false;el.textContent='INBOUND · '+Math.max(0,5-(inbound.count||0)).toFixed(1)+' s';
}
function isSeriouslyInjured(player){return (player?.stats?.injuryDaysRemaining||0)>=25;}
function eligibleOnCourt(player){return !!player&&(player.side!=='home'||(player.name&&!contractExpired(player.name)))&&!isSeriouslyInjured(player)&&!hasFouledOut(player);}
function eligibleHomeReserve(p){return !!p?.name&&!contractExpired(p.name)&&!(p.stats.injuryDaysRemaining>0)&&!hasFouledOut(p);}
function stopForSeriousInjury(player){
 if(!running||injuryStopPlayer)return;
 injuryStopPlayer=player;const owner=ball.owner,side=possession;
 if(!inbound)beginInbound(side,clamp(ball.x,58,902),clamp(ball.y,58,482));
 paused=true;controls.reset();controls.setActionsVisible(false);selectedSubSlot=home.indexOf(player);
 const panel=document.createElement('section');panel.id='serious-injury-stop';panel.style.cssText='position:fixed;inset:0;z-index:99998;background:#101827ed;color:white;display:grid;place-content:center;gap:12px;text-align:center;padding:20px';
 const title=document.createElement('h2');title.textContent='INJURY STOPPAGE';
 const info=document.createElement('p');info.textContent=player.name+' · '+player.stats.injury+' · '+player.stats.injuryDaysRemaining+' days';
 const select=document.createElement('select');const eligible=benchPlayers.filter(eligibleHomeReserve);for(const p of eligible)select.add(new Option(p.name,p.name));
 const resume=document.createElement('button');resume.textContent=eligible.length?'SUBSTITUTE & RESUME':'RESUME SHORT-HANDED';
 resume.onclick=()=>{if(eligible.length){const i=benchPlayers.findIndex(p=>p.name===select.value);if(i<0)return;makeSubstitution(home.indexOf(player),i);if(home.includes(player))return;}else{player.x=30;player.y=20;player.hasBall=false;if(controlled===player)controlled=home.find(eligibleOnCourt)||player;if(inbound?.inbounder===player){const replacement=home.find(eligibleOnCourt);if(replacement){inbound.inbounder=replacement;replacement.x=inbound.outX;replacement.y=inbound.outY;}}}panel.remove();injuryStopPlayer=null;paused=false;controls.setActionsVisible(inbound?.side==='home'||!inbound);};
 panel.append(title,info);if(eligible.length)panel.appendChild(select);panel.appendChild(resume);document.body.appendChild(panel);
}
function possessionDisplaySide(active,side,inboundSide,freeThrowSide){
 return active?(freeThrowSide||inboundSide||side):null;
}
let freeThrowDisplaySide=null;
function updatePossessionIndicator(){
 const side=possessionDisplaySide(running,possession,inbound?.side,freeThrowDisplaySide);
 for(const key of ['home','away']){const el=document.getElementById(key+'-possession');if(!el)continue;const active=side===key;const state=active?'true':'false';if(el.dataset.active===state)continue;el.dataset.active=state;el.setAttribute('aria-label',active?'Possession: '+(key==='home'?homeTeam.name:awayTeam.name):'');el.setAttribute('aria-hidden',active?'false':'true');}
}
function givePossession(side,player=null){
 if(side!==possession)offeredPlayKey='';
  const possessionChanged=side!==possession;
  if(possessionChanged){lanePlayer=null;laneSeconds=0;usedPlaysThisPossession.clear();resetBackcourt(side);defenseRotationEvent=null;opponentSwitchMarks=null;opponentSwitchAt=-Infinity;home.concat(away).forEach(p=>p.fakeCount=0);lastAssistPass=null;shotClock=24;shotClockShotInFlight=false;}
  possession=side;updatePossessionIndicator();
  ball.looseControlAssigned=false;
  controls.setActionMode(side==='away');
  const team=teamFor(side);
  const receiver=eligibleOnCourt(player)?player:team.find(eligibleOnCourt)||player||team[0];
  receiver.dribblePickedUp=false;receiver.aiFakeUntil=0;ball.owner=receiver;ball.flight=0;ball.z=0;ball.shot=false;
  ball.x=receiver.x;ball.y=receiver.y-18;
  team.forEach(p=>p.hasBall=p===receiver);
  if(side==='home'){
    controlled=receiver;
    setMessage('YOUR BALL — ATTACK!');
  }else{
    // Preserve the selected defender across changes of possession.
    if(!home.includes(controlled)||!eligibleOnCourt(controlled))controlled=home.find(eligibleOnCourt)||home[0];
    setMessage('DEFEND! TAP SWITCH TO CHANGE DEFENDER.');
  }
}
function beginInbound(side,x,y,baseline=false){
  defenseRotationEvent=null;opponentSwitchMarks=null;opponentSwitchAt=-Infinity;
  opponentSubstitute();
  lastAssistPass=null;
  if(side!==possession){usedPlaysThisPossession.clear();resetBackcourt(side);home.concat(away).forEach(p=>p.fakeCount=0);shotClock=24;shotClockShotInFlight=false;}
  possession=side;ball.owner=null;ball.flight=0;ball.z=0;ball.shot=false;ball.made=false;
  ball.x=baseline?(side==='home'?58:902):clamp(x,42,918);ball.y=baseline?270:clamp(y,42,498);ball.vx=0;ball.vy=0;ball.vz=0;
  ball.target=null;ball.lastShotSide=null;ball.looseControlAssigned=true;
  home.concat(away).forEach(p=>p.hasBall=false);
  const edges=[{d:Math.abs(ball.x-58),x:32,y:ball.y},{d:Math.abs(902-ball.x),x:928,y:ball.y},{d:Math.abs(ball.y-58),x:ball.x,y:32},{d:Math.abs(482-ball.y),x:ball.x,y:508}];
  const edge=baseline?{x:side==='home'?32:928,y:270}:edges.reduce((best,e)=>e.d<best.d?e:best,edges[0]);
  const inbounder=nearest(teamFor(side).filter(eligibleOnCourt),{x:ball.x,y:ball.y})||teamFor(side)[0];
  if(inbounder){inbounder.x=edge.x;inbounder.y=edge.y;}
  const available=teamFor(side).filter(p=>p!==inbounder&&eligibleOnCourt(p));
  const defaultReceiver=baseline?(available.find(p=>p.position==='PG')||available.find(p=>p.position==='SG')||available.find(p=>p.position==='SF')||available[0]):null;
  inbound={side,x:ball.x,y:ball.y,elapsed:0,target:side==='away'?defaultReceiver:null,confirmed:false,inbounder,outX:edge.x,outY:edge.y,baseline,direction:side==='home'?1:-1,defaultReceiver};updatePossessionIndicator();
  controls.setActionMode(side==='away');controls.setInboundMode(side==='home');controls.setActionsVisible(side==='home');controls.reset();
  if(side==='home'){
    controlled=inbounder;
    setMessage('INBOUND · TAP TEAMMATE OR PASS · 5 SECONDS');
  }else{
    setMessage('OPPONENT INBOUND');
  }
}
function selectInboundReceiver(x,y){
  if(!inbound||inbound.side!=='home')return false;
  const receiver=nearest(home.filter(p=>p!==inbound.inbounder&&eligibleOnCourt(p)),{x,y});
  if(!receiver||distance(receiver,{x,y})>58)return true;
  inbound.target=receiver;inbound.confirmed=false;inbound.elapsed=0;
  setMessage('READY TO PASS TO '+receiver.name.toUpperCase()+' · PRESS PASS');
  return true;
}
canvas.addEventListener('pointerdown',e=>{
  if(!running||paused)return;
  const rect=canvas.getBoundingClientRect();
  const {x,y}=courtPointFromScreen(rect,e.clientX,e.clientY,canvas.width,canvas.height);
  if(x<0||x>W||y<0||y>H)return;
  if(possession==='away'){if(inbound)return;const target=nearest(home.filter(eligibleOnCourt),{x,y:y+15});if(target&&distance(target,{x,y:y+15})<28){controls.reset();controlled=target;setMessage('CONTROL: '+target.name.toUpperCase());}return;}
  const candidates=home.filter(p=>p!==(inbound?inbound.inbounder:ball.owner)&&eligibleOnCourt(p));const target=nearest(candidates,{x,y:y+15});if(target&&distance(target,{x,y:y+15})<28){controls.reset();passBall(target);}
});
function inboundApproachTarget(ib,p){const dx=p.x-ib.outX,dy=p.y-ib.outY,d=Math.hypot(dx,dy)||1;return {x:clamp(ib.outX+dx/d*65,80,880),y:clamp(ib.outY+dy/d*65,75,465)};}
function updateInbound(dt){
 if(!inbound)return;const ib=inbound;ib.elapsed+=dt;ib.count=(ib.count||0)+dt;
 const team=teamFor(ib.side),defenders=teamFor(opponent(ib.side)),options=team.filter(p=>p!==ib.inbounder&&eligibleOnCourt(p));
 if(ib.inbounder){ib.inbounder.x=ib.outX;ib.inbounder.y=ib.outY;}
 const ai=ib.side==='away',urgent=ai&&Math.min(remaining,shotClock)<6,hoop=hoopFor(ib.side);
 const cutter=ai?options.slice().sort((a,b)=>(b.stats.speed??70)+(b.stats.finishing??70)-(a.stats.speed??70)-(a.stats.finishing??70))[0]:nearest(options,{x:ib.outX,y:ib.outY});
 const screener=ai?options.filter(p=>p!==cutter).sort((a,b)=>(b.stats.strength??70)-(a.stats.strength??70))[0]:null;
 options.forEach((p,i)=>{const phase=ib.count*3+i*1.65,lane=i%2===0?-1:1,depth=65+Math.floor(i/2)*100;const mark=nearest(defenders,p);const escape=mark&&mark.y>p.y?-1:1;const x=clamp(ib.x+ib.direction*(depth+Math.sin(phase)*48),80,880),y=clamp(ib.y+lane*(55+Math.floor(i/2)*45)+Math.cos(phase)*48+escape*20,75,465);if(ai&&p===cutter&&ib.count>.55){movePlayer(p,urgent?clamp(hoop.x+ib.direction*-75,80,880):clamp(ib.x+ib.direction*120,80,880),urgent?270:clamp(ib.y+escape*85,75,465),dt,1.65);}
 else if(!ai&&p===cutter&&!ib.confirmed){const target=inboundApproachTarget(ib,p);movePlayer(p,target.x,target.y,dt,1.35);}
 else if(ai&&p===screener&&ib.count<1.5&&cutter){const d=nearest(defenders,cutter);movePlayer(p,clamp(d.x+ib.direction*18,80,880),clamp(d.y+20,75,465),dt,1.25);}
 else movePlayer(p,x,y,dt,1.55);});
 defenders.forEach((p,i)=>{const mark=options[i%options.length];if(mark)movePlayer(p,clamp(mark.x-ib.direction*24,72,888),mark.y,dt,.95);});
 const open=()=>options.reduce((best,p)=>!best||distance(nearest(defenders,p),p)-distance(p,ib)*.12>distance(nearest(defenders,best),best)-distance(best,ib)*.12?p:best,null);
 if(!ib.confirmed&&ai&&ib.count<5&&ib.count>(urgent?.55:1.2)){
   const score=p=>{const dx=p.x-ib.x,dy=p.y-ib.y,len=Math.hypot(dx,dy)||1;const blocked=defenders.filter(d=>{const u=((d.x-ib.x)*dx+(d.y-ib.y)*dy)/(len*len);return u>.1&&u<.9&&Math.abs((d.x-ib.x)*dy-(d.y-ib.y)*dx)/len<25;}).length;return distance(nearest(defenders,p),p)-len*.12-blocked*28+(urgent?Math.max(0,200-distance(p,hoop))*.35:0);};
   const target=options.slice().sort((a,b)=>score(b)-score(a))[0];
   if(target&&(score(target)>12||ib.count>4.4||urgent)){ib.target=target;ib.confirmed=true;ib.elapsed=0;}
 }
 if(!ib.confirmed&&ib.count>=5){addGameStat(ib.inbounder,'tov');beginInbound(opponent(ib.side),ib.x,ib.y);setMessage('FIVE SECOND VIOLATION');return;}
 if(ib.confirmed&&ib.target&&ib.elapsed>.18){const receiver=ib.target;inbound=null;controls.setInboundMode(false);controls.setActionsVisible(true);ball.x=clamp(ib.x,58,902);ball.y=clamp(ib.y,58,482);ball.z=0;ball.owner=ib.inbounder;launchBall(receiver.x,receiver.y,receiver,false,2);ball.userPass=true;ball.inboundPassSide=ib.side;ball.passKind=ib.passKind||'chest';if(ball.passKind==='lob'){ball.flight=ball.totalFlight*=1.5;}setMessage('INBOUND PASS!');}
}
function passingError(skill){return Math.max(.02,Math.min(.40,.025+(100-Math.max(0,Math.min(100,skill)))*.0015));}
function ballHandlingFatigue(stamina){return .70+.30*Math.max(0,Math.min(100,stamina??100))/100;}
function passBall(target=null,kind='chest',jumpPass=false){
  if(inbound&&inbound.side==='home'){
    if(inbound.confirmed||inbound.count>=5)return;
    const receiver=(eligibleOnCourt(target)?target:null)||(eligibleOnCourt(inbound.target)?inbound.target:null)||home.filter(p=>p!==inbound.inbounder&&eligibleOnCourt(p)).sort((a,b)=>distance(nearest(away,b),b)-distance(nearest(away,a),a))[0];
    if(!receiver){setMessage('NO RECEIVER AVAILABLE');return;}
    inbound.target=receiver;inbound.passKind=kind;inbound.confirmed=true;inbound.elapsed=0;
    setMessage('INBOUND PASS TO '+receiver.name.toUpperCase());playSfx('pass');return;
  }
  if(!ball.owner||ball.owner.side!=='home'||ball.flight>0)return;
  const passer=ball.owner;
  const options=home.filter(p=>p!==passer&&eligibleOnCourt(p));
  const receiver=options.includes(target)?target:options.reduce((best,p)=>!best||distance(p,controlled)-(p.name===managerData.preferredScorer?25:0)<distance(best,controlled)-(best.name===managerData.preferredScorer?25:0)?p:best,null);
  if(!receiver)return;
  const skill=clamp(passer.stats.passing??70,0,100),dist=distance(passer,receiver),def=nearest(away,passer);
  const travel=clamp(dist/820,.20,.42)*(kind==='lob'?1.5:1),fresh=performance.now()-(receiver.passVelocityAt||0)<100;
  const vx=fresh?(receiver.passVx||0):0,vy=fresh?(receiver.passVy||0):0;
  const leadX=receiver.x+vx*travel,leadY=receiver.y+vy*travel;
  const error=Math.min(.45,passingError(skill)+(jumpPass?.12:0));if(jumpPass){passer.dribblePickedUp=true;passer.action='jump';passer.actionUntil=performance.now()+350;}
  const bad=Math.random()<error,spread=bad?100+(100-skill)*1.2:Math.max(2,(100-skill)*.15);
  const x=leadX+(Math.random()-.5)*spread,y=leadY+(Math.random()-.5)*spread;
  launchBall(bad?x:clamp(x,58,902),bad?y:clamp(y,58,482),bad?null:receiver,false,2);ball.userPass=true;ball.passKind=kind;if(kind==='lob')ball.flight=ball.totalFlight*=1.5;
  playSfx('pass');setMessage(jumpPass?'JUMP PASS!':'PASS!');
}
let lastDribbleMove=-Infinity;
let observedUserMoves=[];
function userMovePredictability(kind,def,p){
 const recent=observedUserMoves.filter(m=>elapsed>=m.time&&elapsed-m.time<=120).slice(-12);
 const same=recent.filter(m=>m.kind===kind).length;
 let streak=0;for(let i=recent.length-1;i>=0&&recent[i].kind===kind;i--)streak++;
 const awareness=clamp((def?.stats.defense??70)/100*aiIntelligence(),.2,1.4);
 const familiarity=clamp((Math.max(0,same-1)*.065+Math.max(0,streak-1)*.035)*awareness,0,.45);
 if(def&&distance(def,p)<85){observedUserMoves.push({kind,time:elapsed});if(observedUserMoves.length>24)observedUserMoves.shift();}
 return familiarity;
}
function performDribbleMove(kind){const p=ball.owner,now=performance.now();if(!running||paused||inbound||!p||p.side!=='home'||p.dribblePickedUp||now-lastDribbleMove<900||p.stats.stamina<5)return;lastDribbleMove=now;const skill=p.stats.dribbling??Math.round((p.stats.speed+p.stats.passing)/2),def=nearest(away,p),predictability=userMovePredictability(kind,def,p),success=Math.random()<clamp((.35+skill*.006)*ballHandlingFatigue(p.stats.stamina)-(def&&distance(def,p)<30 ? .12:0)-(def&&distance(def,p)<65?predictability*.4:0),.2,.95);p.stats.stamina=Math.max(0,p.stats.stamina-(kind==='spin'?4:3));if(!success){if(def&&distance(def,p)<45&&Math.random()<.25){givePossession('away',def);setMessage('LOST THE BALL');}else setMessage('MOVE CONTAINED');return;}const hoop=hoopFor(p.side),dx=hoop.x-p.x,dy=hoop.y-p.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,sign=def&&def.y>p.y?-1:1;const scale=(.65+skill/200)*ballHandlingFatigue(p.stats.stamina);let x=0,y=0;if(kind==='stepback'){x=-ux*55;y=-uy*55;}else if(kind==='spin'){x=ux*38-uy*sign*30;y=uy*38+ux*sign*30;}else{x=ux*18-uy*sign*42;y=uy*18+ux*sign*42;}p.x=clamp(p.x+x*scale,60,900);p.y=clamp(p.y+y*scale,60,480);p.action='dribble';p.actionUntil=now+350;setMessage(kind==='stepback'?'STEPBACK!':kind==='spin'?'SPIN MOVE!':'CROSSOVER!');}
function contactFinish(move,range,gap,vertical,strength){if(range>85||gap>=28||move==='shoot')return move;return range<=48&&vertical>=80&&strength>=78?'contactDunk':'contactLayup';}
function finishingBase(move){return move==='contactDunk'?'dunk':move==='contactLayup'?'layup':move;}
function contactFinishModifier(move,finishing,strength,defStrength,vertical){return move==='contactDunk'?-.12+(finishing-70)*.002+(strength-defStrength)*.003+(vertical-75)*.002:move==='contactLayup'?-.065+(finishing-70)*.003+(strength-defStrength)*.002:0;}
function playerReleaseDuration(p){let seed=0;for(const c of String(p?.name||''))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;return 850+seed%301;}
function finishingMove(p){const d=distance(p,hoopFor(p.side));if(d>85)return 'shoot';const def=nearest(teamFor(opponent(p.side)),p);return d<=48&&(p.stats.vertical||0)>=75&&(!def||distance(def,p)>28)?'dunk':'layup';}
function contestPressure(p){const hoop=hoopFor(p.side),hx=hoop.x-p.x,hy=hoop.y-p.y,hd=Math.hypot(hx,hy)||1;return Math.max(0,...teamFor(opponent(p.side)).filter(eligibleOnCourt).map(def=>{const dx=def.x-p.x,dy=def.y-p.y,d=Math.hypot(dx,dy);const angle=d>0?clamp((dx*hx+dy*hy)/(d*hd),-1,1):0;const direction=.925+.075*angle;return clamp(Math.max(0,1-d/80)*direction*(1+((def.stats.height??78)-(p.stats.height??78))*.025+((def.stats.defense??70)-70)*.008),0,1.25);}));}
const SHOT_RELEASE_CENTER=.775;
function shotWindow(p){if(!p)return .03;const d=distance(p,hoopFor(p.side)),pressure=contestPressure(p);return clamp(.02+(p.stats.shooting||70)*.0003+(p.stats.stamina??100)*.0001-d*.000045-pressure*.018+(finishingMove(p)==='layup'?.008:0),.015,.05);}
function tryAlleyOop(){
 if(inbound||possession!=='home'||ball.shot||ball.passKind!=='lob'||ball.flight<=0||ball.target?.side!=='home')return false;
 const receiver=ball.target,hoop=hoopFor('home');if(!eligibleOnCourt(receiver))return false;if(distance(receiver,hoop)>115&&distance(ball.end,hoop)>95)return false;
 const progress=1-ball.flight/ball.totalFlight,timing=clamp(1-Math.abs(progress-.78)/.24,0,1);
 if(progress<.72||progress>=.98||distance(receiver,ball)>80||(receiver.stats.vertical??75)<75)return false;
 const passer=ball.passer,vertical=receiver.stats.vertical??75,height=receiver.stats.height??78;
 const chance=clamp(.12+timing*.48+(vertical-70)*.008+(height-76)*.018+((receiver.stats.finishing??receiver.stats.shooting??70)-70)*.004-contestPressure(receiver)*.18,.03,.95);
 const made=Math.random()<chance;receiver.action='dunk';receiver.actionUntil=performance.now()+520;
 ball.owner=receiver;launchBall(hoop.x+(made?0:35),hoop.y+(made?0:25),null,true,2,made);ball.shooter=receiver;ball.finishMove='dunk';ball.highlightDunk=true;ball.flight=ball.totalFlight=.28;if(passer)lastAssistPass={passer,receiver,time:elapsed};setMessage('ALLEY-OOP!');playSfx('shot');return true;
}
function opponentFinish(p,hoop,def){
  const range=distance(p,hoop),gap=def?distance(p,def):100;
  if(range>85)return 'shoot';
  const height=p.stats.height??78,vertical=p.stats.vertical??75,finish=p.stats.finishing??70,stamina=p.stats.stamina??100;
  const front=def?((def.x-p.x)*(hoop.x-p.x)+(def.y-p.y)*(hoop.y-p.y))/Math.max(1,gap*range):0;
  const contest=Math.max(0,1-gap/55)*Math.max(0,front);
  const reach=def?(def.stats.height??78)-height:0;
  const approach=Math.max(0,((p.passVx||0)*(hoop.x-p.x)+(p.passVy||0)*(hoop.y-p.y))/Math.max(1,range));
  const dunk=finish*.4+vertical*.35+(height-78)*2+stamina*.15+Math.min(approach,100)*.08-range*.25-contest*(20+Math.max(0,reach)*2);
  const layup=finish*.65+stamina*.15-range*.15-contest*(15+Math.max(0,reach)*2);
  const jumper=(p.stats.midrange??p.stats.shooting??70)*.65+stamina*.12-range*.08-contest*7;
  if(range<55&&height+(vertical-75)*.15>=78&&vertical>=72&&stamina>=30&&dunk*playerTendencies(p).dunk>Math.max(layup,jumper))return 'dunk';
  return layup>=jumper?'layup':'shoot';
}
function shoot(power=.7, shooter=ball.owner){
  if(!eligibleOnCourt(shooter)||ball.owner!==shooter||ball.flight>0)return;
  const hoop=hoopFor(shooter.side),d=distance(shooter,hoop);const defender=nearest(teamFor(opponent(shooter.side)).filter(eligibleOnCourt),shooter);if(defender&&distance(defender,shooter)<35&&Math.random()<.045){callPersonalFoul(defender,shooter,'SHOOTING FOUL',d>224?3:2);return;}
  const rawMove=shooter.side==='away'?opponentFinish(shooter,hoop,defender):finishingMove(shooter),contact=contactFinish(rawMove,d,defender?distance(defender,shooter):100,shooter.stats.vertical??75,shooter.stats.strength??70),move=finishingBase(contact);const timed=shooter.side==='home',window=shotWindow(shooter),error=Math.abs(power-SHOT_RELEASE_CENTER),quality=timed?clamp(1-error/.18,0,1):.65;const accuracy=clamp(.40-d/1250+(shooter.stats.shooting||70)*.003+quality*.40-contestPressure(shooter)*.28+(move==='dunk' ? .12:move==='layup' ? .08:0)-(timed&&error>window/2 ? .22:0)+((shooter.stats.morale??75)-75)*.0008+recentShotModifier(shooter.recentFieldGoals)+liveHomeCourtBonus(shooter)-positionPenalty(shooter)+contactFinishModifier(contact,shooter.stats.finishing??70,shooter.stats.strength??70,defender?.stats.strength??70,shooter.stats.vertical??75),.05,.97);
  const made=Math.random()<accuracy;
  const target={x:hoop.x+(made?0:(Math.random()-.5)*115),y:hoop.y+(made?0:(Math.random()-.5)*85)};
  // Match the scoring radius to the three-point arc drawn on the court (224 units).
  const points=d>224?3:2;
  const scoutShot=shooter.side==='home'?{name:shooter.name,range:d,x:shooter.x,y:shooter.y,play:activeCustomPlay?.name||(calledScreen?'Pick & Roll':null),made:null}:null;
  if(scoutShot){opponentShotHistory.push(scoutShot);if(opponentShotHistory.length>24)opponentShotHistory.shift();if(activeSeasonFixture)seriesGameShots.push(scoutShot);}
  shooter.action=contact;shooter.actionUntil=performance.now()+Math.round(playerReleaseDuration(shooter)*.52);launchBall(target.x,target.y,null,true,points,made);ball.shooter=shooter;ball.scoutShot=scoutShot;ball.aiShotPressure=contestPressure(shooter);ball.finishMove=move;ball.highlightDunk=move==='dunk'&&((shooter.stats.vertical||0)>=85||ball.aiShotPressure>.25);if(shooter.side==='home')showMoment('shot-quality',shotQualityLabel(accuracy));if(move!=='shoot'){ball.totalFlight=move==='dunk' ? .28:.46;ball.flight=ball.totalFlight;}playSfx('shot');
  setMessage(contact==='contactDunk'?'CONTACT DUNK!':contact==='contactLayup'?'CONTACT LAYUP!':move==='dunk'?'DUNK ATTEMPT!':move==='layup'?'LAYUP!':shooter.side==='home'?'SHOT UP!':'THEY SHOOT!');
}
function launchBall(x,y,target,isShot,points=2,made=false){
  const passer=ball.owner;
  if(passer)ball.lastTouchSide=passer.side;
  ball.passer=(!isShot&&passer)?passer:null;
  ball.looseControlAssigned=false;
  ball.owner=null;home.concat(away).forEach(p=>p.hasBall=false);
  const travelDistance=Math.hypot(x-ball.x,y-ball.y);
  // Passes travel quickly and almost flat; only shots use a high arc.
  ball.totalFlight=isShot?.72:clamp(travelDistance/820,.20,.42);
  ball.flight=ball.totalFlight;ball.start={x:ball.x,y:ball.y};ball.end={x,y};
  ball.vx=0;ball.vy=0;ball.vz=0;ball.bounces=0;
  ball.scoutShot=null;ball.aiShotPressure=0;ball.highlightDunk=false;ball.aiOop=false;ball.userPass=false;ball.passKind='chest';ball.inboundPassSide=null;ball.target=target;ball.shot=isShot;ball.aiBlockChecked=false;ball.points=points;ball.made=made;ball.z=0;
}
let teamFouls={home:0,away:0};
function freeThrowReleaseFeedback(position,width){const good=Math.abs(position-.5)<=width/2;return {good,label:good?'ON TARGET':position<.5?'EARLY / OFF TARGET':'LATE / OFF TARGET',probability:good?100:0,randomTimingProbability:Math.round(width*100)};}
function openFreeThrowScreen(p,shots){paused=true;freeThrowDisplaySide=p.side;updatePossessionIndicator();const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;z-index:99999;background:#101827;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:monospace;padding:8px;box-sizing:border-box';panel.innerHTML='<h2 style="margin:0;font-size:18px">FREE THROW</h2><svg viewBox="0 0 320 220" style="width:min(80vw,420px,calc((100dvh - 166px)*1.4545));height:auto;flex:none"><rect width="320" height="220" fill="#18283d"/><rect x="55" y="18" width="210" height="112" fill="#e5e7eb" stroke="#64748b" stroke-width="5"/><rect x="125" y="68" width="70" height="48" fill="none" stroke="#334155" stroke-width="4"/><path d="M116 119 L132 179 L188 179 L204 119 M138 122 L150 179 M182 122 L170 179 M120 140 L195 140 M126 159 L190 159" fill="none" stroke="white" stroke-width="3"/><ellipse cx="160" cy="119" rx="44" ry="10" fill="none" stroke="#f97316" stroke-width="6"/></svg>';const label=document.createElement('div'),meter=document.createElement('div'),zone=document.createElement('div'),needle=document.createElement('div'),btn=document.createElement('button');meter.style.cssText='position:relative;width:min(80vw,360px);height:24px;background:#475569';zone.style.cssText='position:absolute;height:100%;background:#22c55e';needle.style.cssText='position:absolute;width:4px;height:100%;background:white';meter.append(zone,needle);btn.textContent='RELEASE SHOT';btn.style.cssText='padding:18px 32px;font-size:20px';panel.append(label,meter,btn);document.body.append(panel);let n=0,made=0,pos=0,start=performance.now(),raf;btn.disabled=true;const width=clamp(.10+(p.stats.shooting||70)*.002+(p.stats.stamina??100)*.0005+((p.stats.morale??75)-75)*.001-(currentQuarter===4&&Math.abs(homeScore-awayScore)<=5 ? .04:0),.08,.45);zone.style.left=(50-width*50)+'%';zone.style.width=width*100+'%';const probability=document.createElement('div');probability.style.cssText='font-size:12px;color:#ffe29a;text-align:center';probability.textContent='Random-release chance '+Math.round(width*100)+'% · On target: 100%';panel.appendChild(probability);function tick(now){pos=1-Math.abs(((now-start)/650)%2-1);needle.style.left=pos*100+'%';btn.disabled=false;raf=requestAnimationFrame(tick);}function refresh(){label.textContent=(p.side==='home'?homeTeam.short:awayTeam.short)+' BALL · '+p.name+' · SHOT '+(n+1)+' / '+shots+' · MADE '+made;}refresh();raf=requestAnimationFrame(tick);btn.onclick=()=>{if(btn.disabled)return;addGameStat(p,'fta');const feedback=freeThrowReleaseFeedback(pos,width);probability.textContent=feedback.label+' · '+feedback.probability+'% SHOT CHANCE · Random-release chance '+feedback.randomTimingProbability+'%';if(feedback.good){made++;homeScore++;invalidateWinningReplay(homeScore-awayScore);gameStat(p).pts++;addGameStat(p,'ftm');reactCrowd(p.side,'score',1);ui.home.textContent=homeScore;}n++;if(n>=shots||(currentQuarter===7&&made>0)){cancelAnimationFrame(raf);panel.remove();showMoment('free-throw-feedback',feedback.label+' · '+feedback.probability+'% SHOT CHANCE',1100);freeThrowDisplaySide=null;paused=false;beginInbound('away',p.x,p.y,true);setMessage('FREE THROWS · '+made+'/'+n);}else{btn.disabled=true;pos=0;needle.style.left='0%';start=performance.now();refresh();}};}
function callPersonalFoul(defender,victim,type,shots=0){if(!eligibleOnCourt(defender)||!eligibleOnCourt(victim)||inbound)return;playSfx('whistle');const side=defender.side;const box=gameStat(defender);box.fouls=(box.fouls||0)+1;teamFouls[side]++;shots=foulAward(shots,teamFouls[side]);if(shots&&victim.side==='home'){openFreeThrowScreen(victim,shots);return;}let made=0,attempts=0;for(let i=0;i<shots;i++){attempts++;if(Math.random()<clamp(.45+(victim.stats.shooting||70)*.004,.35,.98)){made++;if(currentQuarter===7)break;}}if(shots){if(made>0)reactCrowd(victim.side,'score',made);gameStat(victim).pts+=made;addGameStat(victim,'fta',attempts);addGameStat(victim,'ftm',made);if(victim.side==='home')homeScore+=made;else awayScore+=made;if(made)invalidateWinningReplay(homeScore-awayScore);ui.home.textContent=homeScore;ui.away.textContent=awayScore;}beginInbound(shots?opponent(victim.side):victim.side,victim.x,victim.y,!!shots);setMessage(type+' · '+defender.name+' · '+box.fouls+' PF'+(shots?' · FREE THROWS '+made+'/'+attempts:'')+(box.fouls>=6?' · FOUL LIMIT REACHED':''));}
function attemptSteal(){
  if(possession!=='away'||!ball.owner||inbound||!eligibleOnCourt(controlled))return;
  const defender=controlled,carrier=ball.owner,now=performance.now();
  const recent=(defender.stealAttempts||[]).filter(t=>now-t<4000);defender.stealAttempts=recent;
  if(stealCooldown>0)return;
  recent.push(now);stealCooldown=1.1;
  const d=distance(defender,carrier);
  if(d>=43){setMessage('GET CLOSER TO THE BALL!');return;}
  const defense=defender.stats.stealing??defender.stats.defense??70,dribble=carrier.stats.dribbling??carrier.stats.passing??70;
  const phase=(now/115)%Math.PI,timing=Math.abs(Math.sin(phase));
  const chance=clamp(.24+(defensiveStance(defender)?.025:0)+(43-d)*.005+(defense-dribble)*.006+((defender.stats.stamina??100)-(carrier.stats.stamina??100))*.002+timing*.16-(recent.length-1)*.04,.05,.78);
  defender.stats.stamina=Math.max(0,(defender.stats.stamina??100)-1.5);
  if(Math.random()<chance){addGameStat(defender,'stl');addGameStat(carrier,'tov');givePossession('home',defender);playSfx('steal');setMessage('STEAL! GREAT DEFENSE!');}
  else if(Math.random()<clamp(.12+(recent.length-1)*.12+(1-timing)*.12,.12,.65))callPersonalFoul(defender,carrier,'REACH-IN');
  else{defender.stealRecoveryUntil=now+defensiveRecoveryDuration(defender.stats.defense??70,defender.stats.stamina??100);setMessage('MISSED STEAL — RECOVER!');}
}
function attemptBlock(){
  if(!eligibleOnCourt(controlled))return;
  if(ball.lastShotSide&&!ball.owner&&!inbound&&controlled&&stealCooldown<=0){controlled.reboundJumpUntil=performance.now()+650;controlled.action='jump';controlled.actionUntil=controlled.reboundJumpUntil;stealCooldown=.85;setMessage('JUMP FOR REBOUND');return;}
  if(possession!=='away'||stealCooldown>0)return;
  const defender=controlled;
  if(!ball.shot||ball.flight<=0){setMessage('WAIT FOR THEIR SHOT — STAY CLOSE!');return;}
  const shooter=ball.shooter;
  if(!shooter){setMessage('GET READY TO CONTEST!');return;}
  const d=distance(defender,shooter),progress=clamp(1-ball.flight/(ball.totalFlight||.72),0,1);
  defender.action='block';defender.actionUntil=performance.now()+450;stealCooldown=.85;
  if(d>=68){setMessage('MOVE CLOSER TO THE SHOOTER!');return;}
  const height=defender.stats.height??78,vertical=defender.stats.vertical??75,skill=defender.stats.blocking??defender.stats.defense??70;
  const timing=clamp(1-Math.abs(progress-.12)/.32,0,1);
  const reach=38+(height-78)*2+(vertical-75)*.45;
  const chance=clamp(.12+(height-(shooter.stats.height??78))*.022+(vertical-75)*.004+(skill-70)*.005+(68-d)*.003+timing*.25,.02,.85);
  if(progress<.5&&ball.z<=reach&&Math.random()<chance){
      addGameStat(defender,'blk');recordFieldGoal(shooter,ball.points,false);
      ball.shot=false;ball.made=false;ball.target=null;ball.flight=0;ball.z=0;
      ball.x=clamp(ball.x+(Math.random()-.5)*90,55,905);
      ball.y=clamp(ball.y+(Math.random()-.5)*80,55,485);
      ball.lastShotSide=shooter.side;ball.lastTouchSide=defender.side;shotClockShotInFlight=false;ball.looseTarget=null;playSfx('block');setMessage('BLOCKED! GET THE LOOSE BALL!');
  }else if(progress<.5&&d<35&&Math.random()<.08+(1-timing)*.16)callPersonalFoul(defender,shooter,'SHOOTING FOUL',ball.points||2);
  else setMessage(progress>=.5?'TOO LATE!':'SHOT CONTESTED!');
}
function playerTendencies(p){
  const key=String(p.name||'')+'|'+String(p.position||'');
  if(p.tendencies?.key===key)return p.tendencies;
  let seed=2166136261;for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .75+seed/4294967296*.5;};
  return p.tendencies={key,shoot:next(),pass:next(),drive:next(),dunk:next(),outside:next(),aggression:next(),risk:next(),clutch:next()};
}
function opponentEnergy(p){return clamp((p.stats.stamina??100)/100,0,1);}
function opponentRisk(p){
  const fouls=gameStat(p).fouls||0,late=currentQuarter>=4&&remaining<45;
  return clamp(aiIntelligence()*playerTendencies(p).aggression*playerTendencies(p).risk*(1+opponentIdentity().defense/60)*opponentCoach().risk*(.35+.65*opponentEnergy(p))*(fouls>=5?.25:fouls>=4?.55:1)*(late?(awayScore<homeScore?1.35:awayScore>homeScore?.65:1):1),.1,1.7);
}
function opponentChallenge(p,dt){
  const d=nearest(away.filter(q=>!hasFouledOut(q)&&!(q.fakeRecoveryUntil>performance.now())),p);
  if(!d||distance(d,p)>34||(d.aiChallengePeriod===currentQuarter&&elapsed<(d.nextAIChallenge??-Infinity)))return false;
  const gap=distance(d,p),skill=d.stats.stealing??d.stats.defense??70,handle=p.stats.dribbling??70;
  const exposed=p.dribblePickedUp?1.35:(p.stats.stamina??100)<45?1.25:1;
  if(Math.random()>=dt*.45*opponentRisk(d)*exposed*(1-gap/45)*(shotClock<4?.35:1))return false;
  d.aiChallengePeriod=currentQuarter;d.nextAIChallenge=elapsed+2.5;
  const chance=clamp(.18+(skill-handle)*.008+(34-gap)*.008,.05,.65);
  if(Math.random()<chance){addGameStat(d,'stl');addGameStat(p,'tov');givePossession('away',d);setMessage('OPPONENT STEAL');return true;}
  if(Math.random()<.18*opponentRisk(d)*(shotClock<4?.25:1)){callPersonalFoul(d,p,'REACH-IN',0);return true;}
  return false;
}
function updateBall(dt){
  if(inbound)return;
  if(ball.owner){
    ball.x=ball.owner.x;ball.y=ball.owner.y-18;ball.z=0;
    if(ball.owner.x<58||ball.owner.x>902||ball.owner.y<58||ball.owner.y>482){
      const side=opponent(ball.owner.side);
      addGameStat(ball.owner,'tov');
      beginInbound(side,clamp(ball.owner.x,58,902),clamp(ball.owner.y,58,482));
      return;
    }
    ball.vx=0;ball.vy=0;ball.vz=0;
    if(ball.owner.side==='home')opponentChallenge(ball.owner,dt);
    return;
  }
  if(ball.flight>0){
    ball.flight-=dt;
    const t=clamp(1-ball.flight/(ball.totalFlight||.72),0,1);
    ball.x=ball.start.x+(ball.end.x-ball.start.x)*t;
    ball.y=ball.start.y+(ball.end.y-ball.start.y)*t;
    ball.z=Math.sin(t*Math.PI)*(ball.shot?(ball.finishMove==='dunk'?25:ball.finishMove==='layup'?48:95):ball.passKind==='lob'?85:ball.passKind==='bounce'?0:17);if(!ball.shot&&ball.passKind==='bounce')ball.z=22*Math.abs(Math.cos(t*Math.PI));
    if(ball.shot&&ball.shooter?.side==='home'&&t<.42&&!ball.aiBlockChecked){
      const shooter=ball.shooter,def=nearest(away.filter(p=>!hasFouledOut(p)&&!(p.fakeRecoveryUntil>performance.now())),shooter);
      if(def&&distance(def,shooter)<48&&ball.z<48&&t>.08){
        ball.aiBlockChecked=true;
        const reach=(def.stats.height??78)-(shooter.stats.height??78),skill=def.stats.blocking??def.stats.defense??70;
        const chance=clamp((.10+reach*.018+(skill-70)*.006+(48-distance(def,shooter))*.004)*opponentRisk(def),.02,.65);
        if(Math.random()<chance){addGameStat(def,'blk');recordFieldGoal(shooter,ball.points,false);def.action='block';def.actionUntil=performance.now()+450;ball.shot=false;ball.made=false;ball.target=null;ball.flight=0;ball.z=0;ball.lastShotSide='home';ball.lastTouchSide=def.side;shotClockShotInFlight=false;ball.vx=ball.vy=ball.vz=0;ball.looseTarget=null;setMessage('OPPONENT BLOCK');return;}
      }
    }
    if(ball.userPass&&!ball.shot){const passSide=ball.passer?.side||ball.inboundPassSide||possession;if(ball.x<58||ball.x>902||ball.y<58||ball.y>482){addGameStat(ball.passer,'tov');beginInbound(opponent(passSide),ball.x,ball.y);setMessage('BAD PASS · OUT OF BOUNDS');return;}const defender=nearest(teamFor(opponent(passSide)).filter(eligibleOnCourt),ball);if(defender&&distance(defender,ball)<15&&ball.z<38&&Math.random()<dt*(1+(defender.stats.defense||70)*.045)*(ball.passKind==='bounce' ? .65:1)){addGameStat(defender,'stl');addGameStat(ball.passer,'tov');givePossession(defender.side,defender);setMessage('PASS INTERCEPTED');return;}}
    if(ball.passKind==='lob'&&!ball.shot&&ball.target?.side==='home'&&tryAlleyOop())return;
    if(ball.aiOop&&!ball.shot&&eligibleOnCourt(ball.target)&&ball.target.side==='away'&&t>=.72&&t<.98){
      const p=ball.target,hoop=hoopFor('away');
      if(distance(p,ball)<80&&distance(p,hoop)<105){
        const passer=ball.passer,skill=p.stats.finishing??70,vertical=p.stats.vertical??75,pressure=contestPressure(p);
        const made=Math.random()<clamp(.48+(skill-70)*.006+(vertical-75)*.008+((passer?.stats.passing??70)-70)*.004-pressure*.25,.12,.92);
        p.action='dunk';p.actionUntil=performance.now()+520;ball.owner=p;
        launchBall(hoop.x+(made?0:35),hoop.y+(made?0:25),null,true,2,made);ball.shooter=p;ball.aiShotPressure=pressure;ball.finishMove='dunk';ball.highlightDunk=true;ball.flight=ball.totalFlight=.28;
        if(passer)lastAssistPass={passer,receiver:p,time:elapsed};setMessage('OPPONENT ALLEY-OOP!');playSfx('shot');return;
      }
    }
    if(ball.flight<=0){
      ball.z=0;
      if(ball.shot){
        recordFieldGoal(ball.shooter,ball.points,ball.made);if(ball.scoutShot)ball.scoutShot.made=ball.made;
        if(ball.shooter?.side==='away'){
          const p=ball.shooter;opponentStreaks.set(p,ball.made?(opponentStreaks.get(p)||0)+1:0);
          const old=opponentCold.get(p)||0;opponentCold.set(p,ball.made?Math.max(0,old-1.5):clamp(old*.85+((ball.aiShotPressure??0)>.4?1:0),0,5));
        }
        if(ball.made){
          if(ball.shooter){gameStat(ball.shooter).pts+=ball.points;if(lastAssistPass&&lastAssistPass.receiver===ball.shooter&&elapsed-lastAssistPass.time<=5&&elapsed>=lastAssistPass.time)gameStat(lastAssistPass.passer).ast++;}lastAssistPass=null;
          playSfx(ball.finishMove==='dunk'?'rim':'swish');playSfx('score');
          celebrateScoring(ball.shooter,ball.finishMove,remaining<=.25,ball.highlightDunk);rememberWinningShot(ball.shooter,ball.points);
          if(possession==='home'){homeScore+=ball.points;ui.home.textContent=homeScore;beginInbound('away',902,270,true);}
          else{awayScore+=ball.points;ui.away.textContent=awayScore;beginInbound('home',58,270,true);}
          setMessage(ball.points===3?'THREE POINTER!':'BUCKET!');
        }else{
          lastAssistPass=null;setMessage('MISSED — CRASH THE BOARDS!');
          ball.lastShotSide=possession;
          // Carry the shot's horizontal momentum into a floor bounce instead of stopping at the rim.
          ball.vx=(ball.end.x-ball.start.x)/.72*.38;
          ball.vy=(ball.end.y-ball.start.y)/.72*.38;
          ball.vz=155;ball.bounces=0;
          ball.shot=false;ball.target=null;ball.looseTarget=null;
        }
      }else if(eligibleOnCourt(ball.target)){
        lastAssistPass=ball.passer&&ball.passer.side===ball.target.side&&ball.passer!==ball.target?{passer:ball.passer,receiver:ball.target,time:elapsed}:null;
        if(practiceMode==='passing'&&lastAssistPass?.passer.side==='home')practicePasses++;
        givePossession(ball.target.side,ball.target);
      }else{
        const rebounder=nearest(home.concat(away).filter(eligibleOnCourt),ball);
        if(rebounder)givePossession(rebounder.side,rebounder);
      }
      ball.target=null;
    }
    return;
  }
  if(!ball.owner){
    // Free-ball motion: gravity, diminishing bounce height, court friction and boundary rebound.
    ball.vz-=520*dt;
    ball.z+=ball.vz*dt;
    if(ball.z<=0){
      ball.z=0;
      if(ball.vz < -35 && ball.bounces<4){
        ball.vz=-ball.vz*(ball.bounces===0?.48:.36);
        ball.bounces++;
        playSfx('bounce');
      }else{
        ball.vz=0;
        ball.vx*=Math.exp(-2.15*dt);
        ball.vy*=Math.exp(-2.15*dt);
      }
    }
    ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
    if(ball.x<58||ball.x>902||ball.y<58||ball.y>482){
      const side=opponent(ball.lastTouchSide||possession);
      const ix=clamp(ball.x,58,902),iy=clamp(ball.y,58,482);
      beginInbound(side,ix,iy);
      return;
    }
    const candidates=home.concat(away).filter(p=>{if(!eligibleOnCourt(p))return false;const jump=(p.reboundJumpUntil||0)>performance.now();return distance(p,ball)<(ball.lastShotSide?32:23)&&ball.z<(ball.lastShotSide?22+Math.max(0,(p.stats.height||78)-74)*1.5+(jump?14:0):22);});let rebounder=null;if(candidates.length){if(ball.lastShotSide){const weights=candidates.map(p=>Math.exp(((p.stats.height||78)-78)*.20+((p.stats.rebounding||70)-70)*.035+((p.stats.vertical||75)-75)*.018+((p.stats.strength||70)-70)*.012-distance(p,ball)*.055+boxOutBonus(p,teamFor(opponent(p.side)),ball)+((p.reboundJumpUntil||0)>performance.now() ? .75:0)));let roll=Math.random()*weights.reduce((a,b)=>a+b,0);rebounder=candidates.find((p,i)=>(roll-=weights[i])<=0)||candidates[0];}else rebounder=nearest(candidates,ball);}
    if(rebounder){
      const reboundSide=rebounder.side;
      const offensiveRebound=reboundSide===ball.lastShotSide;
      if(ball.lastShotSide){gameStat(rebounder).reb++;addGameStat(rebounder,offensiveRebound?'oreb':'dreb');}ball.lastShotSide=null;lastAssistPass=null;
      givePossession(reboundSide,rebounder);
      if(offensiveRebound){shotClock=reboundShotClock(shotClock);shotClockShotInFlight=false;}
      ball.looseTarget=null;
    }
  }
}
function contactResistance(p){return Math.max(25,(p.stats.strength??70)*(.75+.25*(p.stats.stamina??100)/100))*(p.dribblePickedUp&&p===ball.owner?3:1);}
function contactDisplacement(a,b,dt,anchoredA=false,anchoredB=false){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),radius=24+((a.stats.height??78)+(b.stats.height??78)-156)*.08;
 if(d>=radius)return null;
 const nx=d>.001?dx/d:1,ny=d>.001?dy/d:0,penetration=Math.min(radius-d,Math.max(0,dt)*170);
 const ra=Math.max(25,(a.stats.strength??70)*(.75+.25*(a.stats.stamina??100)/100)),rb=Math.max(25,(b.stats.strength??70)*(.75+.25*(b.stats.stamina??100)/100));
 const shareA=anchoredA?0:anchoredB?1:rb/(ra+rb),shareB=anchoredB?0:anchoredA?1:ra/(ra+rb);
 return {ax:-nx*penetration*shareA,ay:-ny*penetration*shareA,bx:nx*penetration*shareB,by:ny*penetration*shareB};
}
function contactReactionLevel(a,b,dt){
 if(a.side===b.side||dt<=0)return null;
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<.001)return null;
 const avx=(a.x-(a.animationStartX??a.x))/dt,avy=(a.y-(a.animationStartY??a.y))/dt,bvx=(b.x-(b.animationStartX??b.x))/dt,bvy=(b.y-(b.animationStartY??b.y))/dt;
 const closing=((avx-bvx)*dx+(avy-bvy)*dy)/len;return closing>=260?'knockdown':closing>=155?'stumble':closing>=55?'contact':null;
}
function triggerContactReaction(p,level,dx,dy,now){
 if(!level)return;const old=p.contactReaction;const severity={contact:1,stumble:2,knockdown:3};if(old&&now<old.until+180&&severity[level]<=severity[old.level])return;
 p.contactReaction={level,start:now,until:now+(level==='knockdown'?750:level==='stumble'?420:180),sign:Math.sign(dx)||Math.sign(dy)||1};
}
function activeContactReaction(p,now){const r=p.contactReaction;return r&&now<r.until?r:null;}
function knockedDown(p,now=performance.now()){return !inbound&&activeContactReaction(p,now)?.level==='knockdown';}
let lastContactSound=-Infinity;
function resolvePlayerContact(dt){
 if(inbound||paused||practiceMode&&practiceMode!=='scrimmage')return;
 const players=home.concat(away).filter(eligibleOnCourt);
 const anchor=p=>p===ball.owner&&p.dribblePickedUp||calledScreen?.screener===p&&!calledScreen.roll&&(calledScreen.setTime||0)>0;
 for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
  const a=players[i],b=players[j],anchoredA=anchor(a),anchoredB=anchor(b),d=contactDisplacement(a,b,dt,anchoredA,anchoredB);if(!d)continue;
  const level=contactReactionLevel(a,b,dt),now=performance.now();if(level){if(!anchoredA)triggerContactReaction(a,level,d.ax,d.ay,now);if(!anchoredB)triggerContactReaction(b,level,d.bx,d.by,now);}
  a.x=clamp(a.x+d.ax,72,888);a.y=clamp(a.y+d.ay,72,468);b.x=clamp(b.x+d.bx,72,888);b.y=clamp(b.y+d.by,72,468);
  if(a.side!==b.side&&a.movingThisFrame&&b.movingThisFrame&&Math.hypot(d.ax-d.bx,d.ay-d.by)>1.3&&performance.now()-lastContactSound>600){lastContactSound=performance.now();playSfx('contact');}
 }
}
function defensiveRecoveryDuration(defense,stamina){return Math.round(Math.max(250,Math.min(850,450+(70-defense)*4+(100-stamina)*3)));}
function defensiveRecoveryFactor(p,now){return (p.stealRecoveryUntil||0)>now?Math.max(.40,Math.min(.85,.57+((p.stats.defense??70)-70)*.004+(p.stats.stamina??100)*.0015)):1;}
function movePlayer(p,tx,ty,dt,factor=1){
  if(!eligibleOnCourt(p)||knockedDown(p)||p===ball.owner&&p.dribblePickedUp)return;
  const dx=tx-p.x,dy=ty-p.y,len=Math.hypot(dx,dy)||1;
  const fatigue=(.72+(p.stats.stamina/100)*.28)*(p===ball.owner?ballHandlingFatigue(p.stats.stamina):1);
  const conditionFactor=.75+(p.stats.condition/400);
  const step=Math.min(len,130*p.speed*clamp((p.stats.speed??75)/75,.55,1.32)*factor*fatigue*conditionFactor*defensiveRecoveryFactor(p,performance.now())*dt*(performance.now()<(p.fakeRecoveryUntil||0) ? .35:1));
  const oldX=p.x,oldY=p.y;p.x=clamp(p.x+dx/len*step,45,915);p.y=clamp(p.y+dy/len*step,55,485);p.passVx=(p.x-oldX)/Math.max(dt,.001);p.passVy=(p.y-oldY)/Math.max(dt,.001);p.passVelocityAt=performance.now();
  // Charge only actual motion. Six court units/second preserves the old 0.1-unit threshold at 60 Hz.
  // An AI holding a spot or pressed against the court boundary is not running.
  if(Math.hypot(p.x-oldX,p.y-oldY)>dt*6){p.movingThisFrame=true;p.stats.stamina=Math.max(0,p.stats.stamina-dt*(.7+factor*.5)*(p.side==='away'?.85:1)*agingFatigueMultiplier(p));}
}
function goalSideTarget(mark,hoop,gap=78,lane=0){
  const dx=hoop.x-mark.x,dy=hoop.y-mark.y,len=Math.hypot(dx,dy)||1;
  return {x:clamp(mark.x+dx/len*gap,45,915),y:clamp(mark.y+dy/len*gap+lane,55,485)};
}

let activeCustomPlay=null, queuedCustomPlay=null;
const usedPlaysThisPossession=new Set();
function playProficiencyKey(play){return JSON.stringify([homeTeam.short,play.name]);}
function resetPlayProficiency(play){if(managerData.individualPlayProficiency)delete managerData.individualPlayProficiency[playProficiencyKey(play)];}
function resetTransferredPlaybook(teamCode){const values=managerData.individualPlayProficiency||{};for(const key of Object.keys(values)){try{if(JSON.parse(key)[0]===teamCode)delete values[key];}catch{}}}
function playProficiency(play){return Math.max(0,Math.min(100,managerData.individualPlayProficiency?.[playProficiencyKey(play)]??50));}
function raisePlayProficiency(play,gain){
 const values=managerData.individualPlayProficiency||(managerData.individualPlayProficiency={});
 const key=playProficiencyKey(play);values[key]=Math.min(100,playProficiency(play)+gain);return values[key];
}
function usePlayProficiency(play){
 if(!running||practiceMode||!activeSeasonFixture||!play?.name)return;
 const key=playProficiencyKey(play);if(usedPlaysThisPossession.has(key))return;
 usedPlaysThisPossession.add(key);raisePlayProficiency(play,1);
}
function availablePracticePlays(){return [...new Map([...['Pick & Roll','Wing Cut','Post Entry'].map(name=>({name})),...customPlayLibrary()].map(p=>[p.name,p])).values()];}
function practicePlayProficiency(intensity){for(const p of availablePracticePlays())raisePlayProficiency(p,intensity*1.5);}
function customPlayLibrary(){return managerData.customPlays||(managerData.customPlays=[]);}
function customPlayLimit(){return Math.max(1,Math.floor(coaching.headCoach.level||1));}
function openPlayDesigner(){
 const panel=document.createElement('section');panel.className='rh-play-designer';panel.style.cssText='position:fixed;inset:5%;z-index:9999;background:#142323;color:#fff4d9;padding:12px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const title=document.createElement('h3');title.textContent='PLAY DESIGNER';panel.append(title);
 const name=document.createElement('input');name.placeholder='Play name';panel.append(name);
 let paths=Array.from({length:5},()=>[]),slot=0,drawing=false,editing=-1,previewFrame=0;const screenRoles=['PG','SG','SF','PF','C'];const screenSlot=managerSelect([{value:'',label:'No off-ball screen'},...screenRoles.map((p,i)=>({value:String(i),label:p+' sets screen'}))],'');const screenTarget=managerSelect(screenRoles.map((p,i)=>({value:String(i),label:p+' uses screen'})),'1');panel.append('OFF-BALL SCREEN (at end of screener route)',screenSlot,screenTarget);
 const picker=document.createElement('select');['PG','SG','SF','PF','C'].forEach((p,i)=>picker.add(new Option(p,i)));picker.onchange=()=>slot=Number(picker.value);panel.append(picker);
 const board=document.createElement('canvas');board.width=480;board.height=270;board.style.cssText='display:block;width:min(100%,640px);touch-action:none;margin:8px auto';panel.append(board);const g=board.getContext('2d');
 function draw(){g.fillStyle='#bd8954';g.fillRect(0,0,480,270);g.strokeStyle='white';g.strokeRect(2,2,476,266);g.strokeRect(370,85,108,100);g.beginPath();g.arc(450,135,10,0,Math.PI*2);g.stroke();paths.forEach((path,i)=>{g.strokeStyle=['#fff','#ffe05b','#69e6ff','#ff9bce','#aaff90'][i];g.lineWidth=3;g.beginPath();path.forEach((p,j)=>j?g.lineTo(p.x/2,p.y/2):g.moveTo(p.x/2,p.y/2));g.stroke();if(path.length){g.fillStyle=g.strokeStyle;g.fillText(['PG','SG','SF','PF','C'][i],path[0].x/2,path[0].y/2);}});}
 function point(e){const r=board.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*960/r.width,72,888),y:clamp((e.clientY-r.top)*540/r.height,72,468)};}
 board.onpointerdown=e=>{drawing=true;board.setPointerCapture(e.pointerId);paths[slot]=[point(e)];draw();};board.onpointermove=e=>{if(drawing){const p=point(e),a=paths[slot];if(a.length<150&&distance(a[a.length-1],p)>12)a.push(p);draw();}};board.onpointerup=board.onpointercancel=()=>drawing=false;
 const info=document.createElement('p');panel.append(info);
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.style.margin='4px';b.onclick=fn;panel.append(b);return b;}
 const list=document.createElement('select');panel.append(list);
 function refresh(){const lib=customPlayLibrary();info.textContent='Coach level '+coaching.headCoach.level+' · '+lib.length+'/'+customPlayLimit()+' saved plays';list.replaceChildren(new Option('Choose saved play',''));lib.forEach((p,i)=>list.add(new Option(p.name,i)));draw();}
 list.onchange=()=>{editing=list.value===''?-1:Number(list.value);if(editing<0)return;const p=customPlayLibrary()[editing];name.value=p.name;paths=JSON.parse(JSON.stringify(p.paths));screenSlot.value=p.offBallScreen?String(p.offBallScreen.slot):'';screenTarget.value=String(p.offBallScreen?.target??1);draw();};
 button('FAVORITE PLAYS',()=>{const names=[...new Set([...customPlayLibrary().map(p=>p.name),'Pick & Roll','Wing Cut','Post Entry'])];const max=Math.floor(names.length/2);const favorites=managerData.favoritePlays||(managerData.favoritePlays=[]);const box=document.createElement('section');box.style.cssText='padding:10px;border:1px solid #e8c77b';const heading=document.createElement('p');box.append(heading);const checks=[];function sync(){heading.textContent='Favorites: '+favorites.length+'/'+max;checks.forEach(([input,n])=>{input.checked=favorites.includes(n);input.disabled=!input.checked&&favorites.length>=max;});}names.forEach(n=>{const label=document.createElement('label');label.style.display='block';const input=document.createElement('input');input.type='checkbox';input.onchange=()=>{if(input.checked&&favorites.length<max)favorites.push(n);else if(!input.checked&&favorites.includes(n))favorites.splice(favorites.indexOf(n),1);saveCareer();sync();};label.append(input,document.createTextNode(' '+n));box.append(label);checks.push([input,n]);});for(let i=favorites.length-1;i>=0;i--)if(!names.includes(favorites[i]))favorites.splice(i,1);favorites.splice(max);sync();panel.append(box);});
 button('CLEAR PLAYER PATH',()=>{paths[slot]=[];draw();});
 function current(){const slot=screenSlot.value===''?-1:Number(screenSlot.value),target=Number(screenTarget.value);return {name:name.value.trim()||'Custom play',paths:JSON.parse(JSON.stringify(paths)),offBallScreen:slot>=0&&slot!==target&&paths[slot].length?{slot,target}:null};}
 button('SAVE PLAY',()=>{if(!paths.some(p=>p.length))return;const lib=customPlayLibrary(),next=current();if(['Pick & Roll','Wing Cut','Post Entry'].includes(next.name)||lib.some((p,i)=>i!==editing&&p.name===next.name)){info.textContent='Choose a unique custom play name.';return;}if(editing>=0&&editing<lib.length){const old=lib[editing];resetPlayProficiency(old);resetPlayProficiency(next);if(old.name!==next.name)managerData.favoritePlays=(managerData.favoritePlays||[]).map(n=>n===old.name?next.name:n);lib[editing]=next;}else{resetPlayProficiency(next);if(lib.length>=customPlayLimit()){info.textContent='Playbook full · delete a play or upgrade your coach';return;}lib.push(current());}editing=-1;saveCareer();refresh();});
 button('DELETE SAVED PLAY',()=>{if(list.value==='')return;const removed=customPlayLibrary().splice(Number(list.value),1)[0];if(removed){resetPlayProficiency(removed);managerData.favoritePlays=(managerData.favoritePlays||[]).filter(n=>n!==removed.name);}editing=-1;saveCareer();refresh();});
 button('NEW PLAY',()=>{editing=-1;name.value='';screenSlot.value='';screenTarget.value='1';paths=Array.from({length:5},()=>[]);refresh();});
 button('PRACTICE / PREVIEW',()=>{cancelAnimationFrame(previewFrame);const routes=JSON.parse(JSON.stringify(paths));const start=performance.now();const lengths=routes.map(a=>a.reduce((sum,p,i)=>sum+(i?distance(p,a[i-1]):0),0));function animate(now){if(!panel.isConnected)return;draw();let done=true;routes.forEach((a,i)=>{if(!a.length)return;let d=(now-start)*.15; if(d<lengths[i])done=false;let p=a[0];for(let j=1;j<a.length;j++){const len=distance(a[j-1],a[j]);if(d<=len){const f=len?d/len:0;p={x:a[j-1].x+(a[j].x-a[j-1].x)*f,y:a[j-1].y+(a[j].y-a[j-1].y)*f};break;}d-=len;p=a[j];}g.fillStyle=['#fff','#ffe05b','#69e6ff','#ff9bce','#aaff90'][i];g.beginPath();g.arc(p.x/2,p.y/2,8,0,Math.PI*2);g.fill();g.fillStyle='#142323';g.fillText(['PG','SG','SF','PF','C'][i],p.x/2-6,p.y/2+3);});if(!done)previewFrame=requestAnimationFrame(animate);}previewFrame=requestAnimationFrame(animate);});
 if(running)button('RUN NEXT POSSESSION',()=>{if(!paths.some(p=>p.length))return;queuedCustomPlay=current();panel.remove();});
 button('CLOSE',()=>{cancelAnimationFrame(previewFrame);panel.remove();if(!running&&seasonState.view==='playbook')renderSeasonPanel();}).className='rh-designer-close';document.body.append(panel);refresh();
}
function designedScreenActive(play,slot,ownerSlot){
 return !!play?.offBallScreen&&play.offBallScreen.slot===slot&&slot!==ownerSlot&&play.offBallScreen.target!==ownerSlot&&play.progress[slot]>=(play.paths[slot]?.length||0)&&!play.screenDone;
}
function designedScreenSlowdown(defender,mark){
 const play=activeCustomPlay,slot=play?.offBallScreen?.slot,target=play?.offBallScreen?.target;
 if(!play||!designedScreenActive(play,slot,home.indexOf(ball.owner))||mark!==home[target])return 1;
 const screener=home[slot];return screener&&eligibleOnCourt(screener)&&distance(defender,screener)<30&&distance(mark,screener)<80?.50:1;
}
function customMovement(p,i,dt){if(!activeCustomPlay||p===controlled||p===ball.owner)return false;const path=activeCustomPlay.paths[i]||[];const j=activeCustomPlay.progress[i]||0;if(j>=path.length){if(designedScreenActive(activeCustomPlay,i,home.indexOf(ball.owner))){activeCustomPlay.screenHold=(activeCustomPlay.screenHold||0)+dt;if(activeCustomPlay.screenHold<1.3)return true;activeCustomPlay.screenDone=true;}return false;}const target=path[j];movePlayer(p,target.x,target.y,dt,1.35+playProficiency(activeCustomPlay)*.004);if(distance(p,target)<18)activeCustomPlay.progress[i]=j+1;return true;}

function aiIntelligence(){const d=running?matchDifficulty:gameSettings.difficulty;return d==='easy'?.55:d==='hard'?1.35:1;}
function defensiveAssignments(defenders,attackers,carrier,screen=null){
 const available=attackers.slice(),marks=defenders.map((d,i)=>{const n=available.findIndex(a=>a.position===d.position);return n>=0?available.splice(n,1)[0]:null;});for(let i=0;i<marks.length;i++)if(!marks[i])marks[i]=available.shift()||attackers[i];if(!carrier)return marks;
 const hoop=hoopFor(carrier.side),ci=marks.indexOf(carrier),si=marks.indexOf(screen);
 if(ci>=0&&si>=0&&ci!==si&&distance(screen,defenders[ci])<45&&distance(defenders[si],carrier)<95&&(defenders[si].stats.defense??70)* (defenders[si].side==='away'?aiIntelligence():1)>=65){[marks[ci],marks[si]]=[marks[si],marks[ci]];}
 return marks;
}
function defensiveCommunication(players){
 const team=players.some(p=>p?.side==='home')?homeTeam:awayTeam;
 return .35+.60*franchiseChemistry(team)/100;
}
let defenseRotationEvent=null;
function opponentCloseout(defender,receiver,hoop){
 const range=distance(receiver,hoop),shooting=(range>224?receiver.stats.threePoint:receiver.stats.midrange)??receiver.stats.shooting??70;
 const driving=((receiver.stats.speed??70)+(receiver.stats.dribbling??receiver.stats.passing??70)+(receiver.stats.finishing??70))/3;
 const urgency=Math.min(shotClock,remaining)<4?12:0;
 const aggression=clamp((shooting-70)*.8-(driving-70)*.45+urgency,-20,25);
 const foulRisk=(gameStat(defender).fouls||0)>=4;
 const gap=clamp(40-aggression+(foulRisk?10:0),15,65);
 const distanceTo=distance(defender,receiver),awareness=clamp(aiIntelligence()*(defender.stats.defense??70)/80,.45,1.4);
 const speed=distanceTo>gap+40?clamp(1.12+aggression*.012+awareness*.12,.9,1.6):clamp(.8+aggression*.012,.55,1.12);
 return {target:goalSideTarget(receiver,hoop,gap),speed};
}
function coordinatedDefense(defender,mark,carrier,hoop,defenders,marks){
 const experience=(franchiseChemistry(defender.side==='home'?homeTeam:awayTeam)-50)*.002;
 const awareness=clamp(((defender.stats.defense??70)/100+experience)*(defender.side==='away'?aiIntelligence():1),.2,1),lead=.32*awareness;
 const predicted={x:mark.x+(mark.passVx||0)*lead,y:mark.y+(mark.passVy||0)*lead};
 const target=goalSideTarget(predicted,hoop,mark===carrier?42:55);
 if(mark!==carrier&&carrier){
  const gap=distance(carrier,hoop),primary=defenders[marks.indexOf(carrier)];
  const helpers=defenders.filter(p=>p!==primary&&p!==controlled);
  const helper=nearest(helpers,carrier);
  if(gap<170* (defender.side==='away'?aiIntelligence():1)&&primary&&distance(primary,carrier)>45&&helper===defender&&distance(defender,carrier)<125){return goalSideTarget(carrier,hoop,30);}
  const helping=gap<170* (defender.side==='away'?aiIntelligence():1)&&primary&&distance(primary,carrier)>45&&helper&&distance(helper,carrier)<125;
  const abandoned=helping?marks[defenders.indexOf(helper)]:null;
  if(abandoned&&defender!==helper&&defender!==primary){const rotator=nearest(defenders.filter(p=>p!==helper&&p!==primary&&p!==controlled),abandoned);if(rotator===defender){target.x=target.x*.45+abandoned.x*.55;target.y=target.y*.45+abandoned.y*.55;}}
  target.x=target.x*(1-.18*awareness)+carrier.x*.18*awareness;target.y=target.y*(1-.18*awareness)+carrier.y*.18*awareness;
 }
 return target;
}
let transitionSide=null,transitionTime=0;
function transitionDefense(p,target,carrier,defenders,hoop){
  if(transitionTime<=0)return target;
  const direction=carrier.side==='home'?1:-1;
  const attackers=teamFor(carrier.side);
  const back=defenders.filter(d=>(d.x-carrier.x)*direction>=-12);
  const threats=attackers.filter(a=>a!==carrier&&(a.x-carrier.x)*direction>25);
  const anchor=back.length?nearest(back,hoop):nearest(defenders,hoop);
  const outnumbered=back.length<threats.length+1;
  const pressure=nearest(defenders,carrier);
  if(outnumbered&&p===anchor){
    const receiver=threats.length?nearest(threats,hoop):carrier;
    const depth=clamp(Math.abs(hoop.x-carrier.x)*.38,35,115);
    return {x:clamp(hoop.x-direction*depth,72,888),y:clamp(270+(carrier.y-270)*.35+(receiver.y-270)*.25,110,430)};
  }
  if(p===pressure&&(!outnumbered||back.includes(p)))return goalSideTarget(carrier,hoop,38);
  if((p.x-carrier.x)*direction<0)return {x:clamp(hoop.x-direction*115,72,888),y:clamp(270+(defenders.indexOf(p)-2)*65,72,468)};
  return target;
}
let opponentBench=[],opponentPlay=null,opponentPlayClock=0,opponentPlayScore=0,opponentPlayResults={},opponentShotHistory=[],opponentSubClock=-Infinity;
let intentionalFoulAt=-Infinity,intentionalFoulCount=0,intentionalFoulPeriod=0;
let screenDefenseMemory={},screenDefenseTrial=null,opponentSwitchMarks=null,opponentSwitchAt=-Infinity;
let seriesScout=null,regularScout=null,seriesGameShots=[];
function regularScoutKey(){const g=activeSeasonFixture;return g&&!g.playoffKey?homeTeam.short+':'+awayTeam.short:null;}
function loadRegularScout(){const key=regularScoutKey(),record=key?managerData.regularScouting?.[key]:null;return record&&record.season===seasonState.seasonNumber?record.shots||[]:null;}
function saveRegularScout(){const key=regularScoutKey();if(!key)return;const store=managerData.regularScouting||(managerData.regularScouting={});store[key]={season:seasonState.seasonNumber,shots:[...(regularScout||[]).slice(-12),...seriesGameShots.filter(s=>s.made!==null).map(({name,range,x,y,made})=>({name,range,x,y,made}))].slice(-32)};}
function currentPlayoffScout(){const g=activeSeasonFixture;return g?.playoffKey?seasonState.series?.[g.playoffKey]:null;}
function scoutingShots(limit){return [...(seriesScout?.shots||[]).slice(-Math.ceil(limit/2)),...opponentShotHistory].slice(-limit);}
function savePlayoffScout(){const s=currentPlayoffScout();if(!s)return;finishScreenDefense();s.opponentScout={shots:[...(seriesScout?.shots||[]),...seriesGameShots].slice(-80),screens:JSON.parse(JSON.stringify(screenDefenseMemory)),zones:weakZones.map(z=>({...z}))};}
let weakZones=[],weakZoneClock=0,improviseClock=0;
let opponentStreaks=new Map(),opponentCold=new Map();
function hotBonus(p){return Math.min(16,Math.max(0,(opponentStreaks.get(p)||0)-1)*5)*aiIntelligence();}
function observeWeakZones(dt){
  weakZoneClock+=dt;if(weakZoneClock<1)return;weakZoneClock=0;
  const spots=[{x:135,y:80},{x:135,y:460},{x:330,y:100},{x:330,y:440},{x:195,y:270},{x:380,y:270}];
  weakZones=spots.map((p,i)=>({...p,score:(weakZones[i]?.score??0)*.9+clamp((Math.min(...home.map(d=>distance(d,p)))-45)/80,0,1)*.1}));
}
function finishScreenDefense(){
  if(!screenDefenseTrial)return;
  const {key,score}=screenDefenseTrial,record=screenDefenseMemory[key]||(screenDefenseMemory[key]={count:0,points:0});
  record.count++;record.points+=Math.max(0,homeScore-score);screenDefenseTrial=null;
}
function resetOpponentStrategy({restoring=false}={}){
  observedUserMoves=[];
  opponentBreakPlan={plays:{},coverage:{},perimeter:0,scorer:null,focus:0};
  seriesScout=currentPlayoffScout()?.opponentScout||null;regularScout=loadRegularScout();seriesGameShots=[];
  screenDefenseMemory={};screenDefenseTrial=null;defenseRotationEvent=null;opponentSwitchMarks=null;opponentSwitchAt=-Infinity;weakZones=[];weakZoneClock=0;improviseClock=0;opponentStreaks=new Map();opponentCold=new Map();
  if(seriesScout){screenDefenseMemory=Object.fromEntries(Object.entries(seriesScout.screens||{}).map(([key,v])=>[key,{count:v.count*.65,points:v.points*.65}]));weakZones=(seriesScout.zones||[]).map(z=>({...z,score:z.score*.75}));}
  intentionalFoulAt=-Infinity;intentionalFoulCount=0;intentionalFoulPeriod=0;
  // A quarter checkpoint owns its rotation. Roster protection only runs before a new game.
  if(!practiceMode&&!restoring)ensureAIEligibleRoster(awayTeam);
  away=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));
  opponentBench=awayTeam.roster.slice(5).filter((n,i)=>practiceMode||restoring||aiPlayerEligible(n,i+5)).map((name,i)=>{const p=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',Array(5).fill(name))[i%5];p.number=franchiseJerseyNumber(awayTeam,name);return p;});
  away.concat(opponentBench).forEach((p,i)=>{const profile=leaguePlayerProfile(p.name,i);for(const k of ['strength','height','finishing','shooting','passing','rebounding','defense','speed','vertical','dribbling','stealing','blocking','freeThrow','threePoint','midrange'])if(Number.isFinite(profile[k]))p.stats[k]=profile[k];p.position=profile.position||p.position;p.stats.age=managerData.playerAges?.[p.name]??profile.age;p.stats.salary=managerData.contracts[p.name]?.salary??p.stats.salary;p.stats.stamina=clamp(profile.stamina??100,0,100);p.stats.condition=clamp(profile.condition??100,0,100);p.stats.morale=clamp(profile.morale??75,0,100);});
  opponentPlay=null;opponentPlayClock=0;opponentPlayScore=0;opponentPlayResults={};opponentShotHistory=[];opponentSubClock=-Infinity;
}
function opponentCoachProfile(coachId){
 let seed=2166136261;for(const c of String(coachId))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
 const trait=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 return {id:coachId,pace:.85+trait()*.3,screen:(trait()-.5)*18,isolation:(trait()-.5)*18,perimeter:(trait()-.5)*18,post:(trait()-.5)*18,pass:(trait()-.5)*8,defense:(trait()-.5)*12,adaptability:.65+trait()*.7,risk:.75+trait()*.5,rotation:.7+trait()*.6,trust:.7+trait()*.6};
}
function opponentCoach(team=awayTeam){
 const assignments=managerData.opponentCoachAssignments||(managerData.opponentCoachAssignments={});
 if(!assignments[team.short])assignments[team.short]='coach-'+String(TEAMS.indexOf(team)+1).padStart(3,'0');
 return opponentCoachProfile(assignments[team.short]);
}
function advanceOpponentCoachMarket(){
 const season=seasonState.seasonNumber;
 if(managerData.coachMarketProcessed===season)return;
 const assignments=managerData.opponentCoachAssignments||(managerData.opponentCoachAssignments={});
 const records=managerData.opponentCoachCareers||(managerData.opponentCoachCareers={});
 const news=managerData.opponentCoachNews||(managerData.opponentCoachNews=[]);
 const teams=TEAMS.filter(t=>t!==homeTeam),vacancies=[];
 const record=id=>records[id]||(records[id]={id,age:42+Array.from(id).reduce((s,c)=>s+c.charCodeAt(0),0)%19,seasons:0,winRate:.5,retired:false,history:[]});
 for(const team of teams)opponentCoach(team);
 for(const id of Object.keys(records))if(!records[id].retired&&!Object.values(assignments).includes(id)){records[id].age++;if(records[id].age>=75)records[id].retired=true;}
 for(const team of teams){
  const id=assignments[team.short],c=record(id),s=seasonState.standings[team.short]||{w:0,l:0};
  c.age++;c.seasons++;
  const rate=s.w/Math.max(1,s.w+s.l);c.winRate=c.seasons===1?rate:c.winRate*.7+rate*.3;
  c.history.push({season,team:team.short,w:s.w,l:s.l});
  const retire=c.age>=75||(c.age>=65&&Math.random()<.08+(c.age-65)*.04);
  const champion=seasonState.champion===team.short;
  const dismiss=!champion&&Math.random()<clamp(.04+Math.max(0,.5-rate)*.9,0,.5);
  if(retire||dismiss){c.retired=retire;delete assignments[team.short];vacancies.push(team);news.push({season,team:team.short,coach:id,event:retire?'retired':'dismissed'});}
 }
 for(const team of vacancies){
  const occupied=new Set(Object.values(assignments));
  const available=Object.values(records).filter(c=>!c.retired&&!occupied.has(c.id)&&c.age<75&&c.history.at(-1)?.team!==team.short).sort((a,b)=>b.winRate-a.winRate);
  let c=available.length&&Math.random()<.65?available[Math.floor(Math.random()*Math.min(3,available.length))]:null;
  if(!c){let next=(managerData.nextOpponentCoachId||0)+1;let id='new-coach-'+next;while(records[id])id='new-coach-'+(++next);managerData.nextOpponentCoachId=next;c=record(id);c.age=35+Math.floor(Math.random()*18);}
  assignments[team.short]=c.id;news.push({season,team:team.short,coach:c.id,event:c.seasons?'hired-experienced':'hired-new'});
 }
 managerData.opponentCoachNews=news.slice(-150);
 managerData.coachMarketProcessed=season;
}
function opponentIdentity(){
  const key=String(awayTeam.short||awayTeam.name||'away');
  let seed=0;for(const c of key)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  const profiles=[{pace:1.2,screen:5,isolation:9,perimeter:0,post:0,pass:0,defense:0},{pace:1.05,screen:3,isolation:0,perimeter:18,post:-8,pass:4,defense:0},{pace:.9,screen:8,isolation:0,perimeter:-6,post:18,pass:0,defense:4},{pace:.8,screen:6,isolation:0,perimeter:0,post:6,pass:0,defense:12},{pace:1,screen:12,isolation:-8,perimeter:5,post:4,pass:7,defense:3}];
  const profile=profiles[seed%profiles.length],avg=k=>away.reduce((sum,p)=>sum+(p.stats[k]??70),0)/Math.max(1,away.length);
  const coach=opponentCoach();
  return {...profile,pace:clamp(profile.pace*coach.pace+(avg('speed')-70)*.006,.7,1.4),screen:profile.screen+coach.screen,isolation:profile.isolation+coach.isolation,perimeter:profile.perimeter+coach.perimeter+(avg('threePoint')-70)*.45,post:profile.post+coach.post+(avg('finishing')-70)*.4,pass:profile.pass+coach.pass+(avg('passing')-70)*.2,defense:profile.defense+coach.defense+(avg('defense')-70)*.25};
}
function opponentMismatch(p,d,range){
  if(!d)return 0;
  const a=p.stats,b=d.stats;
  const height=(a.height??78)-(b.height??78),speed=(a.speed??70)-(b.speed??70),strength=(a.strength??70)-(b.strength??70),skill=(range<100?a.finishing??70:a.dribbling??70)-(b.defense??70);
  return clamp((range<130?height*1.6+strength*.35+speed*.15:height*.3+strength*.1+speed*.65)+skill*.4,-22,25)*aiIntelligence();
}
let opponentBreakPlan={plays:{},coverage:{},perimeter:0,scorer:null,focus:0};
function reassessOpponentAtBreak(kind){
 const weight=clamp((kind==='halftime'?.85:kind==='timeout'?.35:.5)*Math.sqrt(aiIntelligence())*opponentCoach().adaptability,0,.95);
 const shots=opponentShotHistory.filter(s=>s.made!==null),prior=opponentBreakPlan;
 const blend=(old,next)=>old*(1-weight)+next*weight;
 const plays={},coverage={};
 for(const k of ['screen','isolation','perimeter','post'])plays[k]=blend(prior.plays[k]||0,clamp((opponentPlayResults[k]||0)*6,-12,12));
 for(const k of ['switch','drop','hedge','under','over']){const v=screenDefenseMemory[k];coverage[k]=blend(prior.coverage[k]||0,v?.count>=1?clamp((1.1-v.points/v.count)*7,-10,10):0);}
 const perimeter=shots.length>=5?clamp((shots.filter(s=>s.range>224).length/shots.length-.4)*30,-12,12):0;
 const totals={};for(const s of shots)if(s.made)totals[s.name]=(totals[s.name]||0)+(s.range>224?3:2);
 const scorer=Object.keys(totals).sort((a,b)=>totals[b]-totals[a])[0]||null;
 opponentBreakPlan={plays,coverage,perimeter:blend(prior.perimeter,perimeter),scorer,focus:scorer?clamp((totals[scorer]||0)*.4*weight,0,8):0};
}
function chooseOpponentPlay(carrier,defender){
  const options=['screen','isolation','perimeter','post'];
  const ratings={screen:65+(away.find(p=>p.position==='C')?.stats.strength??70)*.3,isolation:55+(carrier.stats.speed??70)*.4-((defender.stats.speed??70)-70)*.7,perimeter:45+Math.max(...away.map(p=>p.stats.threePoint??p.stats.shooting??70))*.55,post:45+Math.max(...away.map(p=>p.stats.finishing??70))*.5};
  return options.map(key=>({key,value:ratings[key]+opponentIdentity()[key]+(key==='screen'&&hotBonus(carrier)>0?hotBonus(carrier):key==='isolation'?opponentMismatch(carrier,defender,180):key==='post'?Math.max(...away.map(p=>opponentMismatch(p,nearest(home,p),80))):0)+(opponentPlayResults[key]??0)*8*aiIntelligence()+(opponentBreakPlan.plays[key]||0)+Math.random()*22+(key==='perimeter'&&currentQuarter>=4&&remaining<30&&homeScore-awayScore>=3?25:0)})).sort((a,b)=>b.value-a.value)[0].key;
}
function opponentSubstitute(){
  if(!running||!opponentBench.length)return;
  const clock=currentQuarter*1000+elapsed;
  const urgent=away.some(hasFouledOut);
  const foulPressure=p=>Math.max(0,(gameStat(p).fouls||0)-(currentQuarter>=4?4:Math.min(3,currentQuarter)))* (currentQuarter>=4?9:15);
  const coach=opponentCoach();
  if(!urgent&&clock-opponentSubClock<25/coach.rotation)return;
  const late=currentQuarter>=4&&remaining<45;
  const quality=(p,mark)=>{const s=p.stats,b=gameStat(p);return (s.stamina??100)*.65*coach.rotation+(s.defense??70)*.2+(s.shooting??70)*.15+(b.pts||0)*.15-(b.fouls||0)*5-foulPressure(p)+(late?(awayScore<homeScore?(s.threePoint??s.shooting??70):(s.defense??70))*.45:0)+(mark?Math.min(0,(s.height??78)-(mark.stats.height??78))*1.2:0);};
  let best=null;
  away.forEach((p,i)=>opponentBench.forEach((q,j)=>{if(!eligibleOnCourt(q))return;const gain=quality(q,home[i])-quality(p,home[i])-(q.position===p.position?0:8)+(hasFouledOut(p)?1000:0);if(!best||gain>best.gain)best={i,j,gain};}));
  if(!best||best.gain<(urgent?0:12*coach.trust))return;
  const {i,j}=best,p=away[i],q=opponentBench[j];
  const position=q.position;q.position=p.position;p.position=position;q.x=p.x;q.y=p.y;q.homeX=p.homeX;q.homeY=p.homeY;q.hasBall=false;p.hasBall=false;
  away[i]=q;opponentBench[j]=p;opponentSubClock=clock;
}
function boxOutBonus(p,opponents,landing){const d=distance(p,landing);if(d>65)return 0;return opponents.some(q=>{const qd=distance(q,landing);return qd>d+5&&qd<d+38&&distance(p,q)<30;})?.45:0;}
function defensiveStance(p){return p?.side==='home'&&possession==='away'&&ball.owner?.side==='away'&&distance(p,ball.owner)<55&&!inbound;}
function reboundLanding(){
  if(ball.shot&&ball.end)return {x:clamp(ball.end.x,60,900),y:clamp(ball.end.y,60,480)};
  const time=clamp(((ball.vz||0)+Math.sqrt((ball.vz||0)**2+1040*Math.max(0,ball.z||0)))/520,0,.55);
  return {x:clamp(ball.x+(ball.vx||0)*time,60,900),y:clamp(ball.y+(ball.vy||0)*time,60,480)};
}
function opponentPass(carrier,receiver){
  const dx=receiver.x-carrier.x,dy=receiver.y-carrier.y,len=Math.hypot(dx,dy)||1;
  const obstacles=home.filter(p=>{const u=((p.x-carrier.x)*dx+(p.y-carrier.y)*dy)/(len*len);return u>.12&&u<.9&&Math.abs((p.x-carrier.x)*dy-(p.y-carrier.y)*dx)/len<28;});
  const hoop=hoopFor('away'),range=distance(receiver,hoop),closing=((receiver.passVx||0)*(hoop.x-receiver.x)+(receiver.passVy||0)*(hoop.y-receiver.y))/Math.max(1,range);
  const oop=range<100&&len>55&&len<310&&(receiver.stats.vertical??75)>=78&&(receiver.stats.finishing??70)>=72&&(carrier.stats.passing??70)>=72&&distance(nearest(home,receiver),receiver)>30&&(closing>15||range<55)&&Math.random()<.25*aiIntelligence();
  const kind=oop||len>310||obstacles.length>1?'lob':obstacles.length?'bounce':'chest';
  const travel=clamp(len/820,.20,.42)*(kind==='lob'?1.5:1);
  let x=receiver.x+(receiver.passVx||0)*travel,y=receiver.y+(receiver.passVy||0)*travel;
  const skill=carrier.stats.passing??70,pressure=distance(nearest(home,carrier),carrier);
  const error=passingError(skill);
  const bad=Math.random()<error;
  if(bad){const angle=Math.random()*Math.PI*2,spread=35+Math.random()*85;x+=Math.cos(angle)*spread;y+=Math.sin(angle)*spread;}
  launchBall(bad?x:clamp(x,58,902),bad?y:clamp(y,58,482),bad?null:receiver,false);
  ball.userPass=true;ball.passKind=kind;ball.aiOop=oop&&!bad;
  if(kind==='lob')ball.flight=ball.totalFlight*=1.5;
  setMessage(kind==='lob'?'THEY LOB!':kind==='bounce'?'BOUNCE PASS!':'THEY PASS!');
}
function opponentDribbleMove(p,def,hoop,dt){
  const now=elapsed,skill=p.stats.dribbling??70,gap=distance(p,def),range=distance(p,hoop);
  if(p.dribblePickedUp||gap>48||gap<8||(p.stats.stamina??100)<22||(p.aiMovePeriod===currentQuarter&&now<(p.nextAIMove??-Infinity))||Math.random()>dt*.55*aiIntelligence()*opponentEnergy(p)**2*playerTendencies(p).drive*playerTendencies(p).risk*skill/80)return false;
  const dx=hoop.x-p.x,dy=hoop.y-p.y,len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len;
  const sign=((def.x-p.x)*(-uy)+(def.y-p.y)*ux)>0?-1:1;
  const shooter=p.stats.threePoint??p.stats.shooting??70;
  const kind=range>120&&range<280&&shooter>=75&&shotClock<9?'stepback':gap<24&&skill>=76?'spin':'crossover';
  const forward=kind==='stepback'?-38:kind==='spin'?25:18,lateral=kind==='stepback'?0:kind==='spin'?30:42;
  const x=clamp(p.x+ux*forward-uy*sign*lateral,65,895),y=clamp(p.y+uy*forward+ux*sign*lateral,65,475);
  if(distance(p,{x,y})<15)return false;
  p.aiMovePeriod=currentQuarter;p.nextAIMove=now+3.5;p.stats.stamina=Math.max(0,p.stats.stamina-(kind==='spin'?4:3));
  const chance=clamp((.62+(skill-(def.stats.defense??70))*.008)*ballHandlingFatigue(p.stats.stamina),.25,.9);
  if(Math.random()>chance){if(Math.random()<.12){addGameStat(def,'stl');addGameStat(p,'tov');givePossession('home',def);setMessage('OPPONENT LOST THE BALL');return true;}return false;}
  p.x=x;p.y=y;p.action='dribble';p.actionUntil=performance.now()+350;
  if(kind==='stepback'&&distance(nearest(home,p),p)>38&&shotClock<9){shoot(.65,p);return true;}
  return false;
}
function opponentReboundAI(dt){
  const landing=reboundLanding(),offense=(ball.shooter?.side||ball.lastShotSide)==='away';
  const rank=p=>distance(p,landing)-(p.stats.rebounding??70)*.65-((p.stats.height??78)-78)*3-(p.stats.strength??70)*.22+(1-opponentEnergy(p))*35;
  const eligible=away.filter(p=>!hasFouledOut(p)).sort((a,b)=>rank(a)-rank(b));
  const identity=opponentIdentity(),late=currentQuarter>=4&&remaining<60,margin=awayScore-homeScore;
  const threats=home.filter(p=>p.x>landing.x+100&&(p.stats.speed??70)>75).length;
  const advantage=eligible.filter(p=>distance(p,landing)<120&&opponentEnergy(p)>.4&&(p.stats.rebounding??70)>=75).length;
  const crashScore=advantage*.55-threats*.65+identity.post*.045-identity.defense*.055+(late?(margin<0?.9:margin>0?-1:0):0);
  const count=offense?clamp(2+(crashScore>1?1:crashScore<-.5?-1:0),1,3):3,chasers=eligible.slice(0,count),used=new Set();
  chasers.forEach((p,i)=>{
    const mark=home.filter(q=>!used.has(q)&&distance(q,landing)<105).sort((a,b)=>distance(a,p)-distance(b,p))[0];
    let target={x:landing.x+(i-1)*12,y:landing.y+(i%2?12:-12)};
    if(mark&&distance(p,landing)<85&&distance(mark,landing)>22){used.add(mark);const box=goalSideTarget(mark,landing,20);target={x:box.x*.65+target.x*.35,y:box.y*.65+target.y*.35};}
    if(!ball.shot&&distance(p,ball)<48&&ball.z>12&&(p.reboundJumpUntil||0)<performance.now()&&ball.vz<20){p.reboundJumpUntil=performance.now()+450;p.action='jump';p.actionUntil=p.reboundJumpUntil;}
    movePlayer(p,target.x,target.y,dt,1.18);
  });
  eligible.filter(p=>!chasers.includes(p)).forEach((p,i)=>{const threat=home.slice().sort((a,b)=>b.x-a.x)[i];const x=offense?clamp(Math.max(570+i*28,(threat?.x??480)+45),570,850):clamp(landing.x-100-i*45,75,885);movePlayer(p,x,offense&&threat?clamp(threat.y,90,450):i%2?390:150,dt,1.05);});
}
function opponentClockPlan(quarter,remaining,clock,margin){
 const endgame=quarter>=4&&remaining<65;
 const twoForOne=remaining>=30&&remaining<=39&&clock>remaining-28&&!(endgame&&margin>0);
 const hurry=(endgame&&margin<0)||twoForOne;
 return {endgame,twoForOne,hurry,hold:!hurry&&((remaining<=clock+.3&&remaining>4&&(!endgame||margin>=0))||(endgame&&margin>0&&clock>5&&remaining>5)),needThree:endgame&&margin<=-3&&remaining<=20};
}
function updateAI(dt){
  if(possession!=='home')finishScreenDefense();
  if(inbound){transitionSide=possession;transitionTime=0;}
  if(possession!=='away'&&opponentPlay){opponentPlayResults[opponentPlay]=clamp((opponentPlayResults[opponentPlay]??0)*.8+(awayScore-opponentPlayScore-1)*.2,-2,2);opponentPlay=null;}
  else if(ball.owner&&transitionSide!==possession){transitionSide=possession;transitionTime=3.5;}
  else transitionTime=Math.max(0,transitionTime-dt);
  if(!inbound&&ball.owner?.side==='home')controlled=ball.owner;
  if(possession!=='home')activeCustomPlay=null;
  if(!inbound&&possession==='home'&&ball.owner&&queuedCustomPlay){activeCustomPlay={...queuedCustomPlay,progress:[0,0,0,0,0]};usePlayProficiency(activeCustomPlay);queuedCustomPlay=null;}
  if(activeCustomPlay&&activeCustomPlay.paths.every((p,i)=>i===home.indexOf(controlled)||activeCustomPlay.progress[i]>=p.length)&&!designedScreenActive(activeCustomPlay,activeCustomPlay.offBallScreen?.slot,home.indexOf(ball.owner)))activeCustomPlay=null;
  if(inbound){updateInbound(dt);return;}
  const carrier=ball.owner;
  if(ball.flight>0&&!ball.shot&&ball.passer){
    const passer=ball.passer,receiver=ball.target,attackers=teamFor(passer.side),defenders=teamFor(opponent(passer.side));
    const direction=passer.side==='home'?1:-1;
    attackers.forEach((p,i)=>{
      if(passer.side==='home'&&p!==receiver&&customMovement(p,i,dt))return;
      const lane=i%2===0?-1:1;
      if(p===receiver){
        // The receiver attacks the pass point instead of waiting for the ball to arrive.
        const targetX=clamp((ball.end?.x??p.x)+direction*38,82,878);
        const targetY=clamp((ball.end?.y??p.y)+lane*12,65,475);
        movePlayer(p,targetX,targetY,dt,1.75);
      }else if(p===passer){
        // The passer relocates immediately after releasing the ball.
        movePlayer(p,clamp(p.x+direction*72,82,878),clamp(p.y+lane*38,65,475),dt,1.28);
      }else{
        // All remaining attackers continue cutting up-court into separate lanes.
        const targetX=clamp(p.x+direction*(105+(i%3)*18),105,845);
        const targetY=clamp(p.y+lane*(i%2===0?34:24),65,475);
        movePlayer(p,targetX,targetY,dt,1.5);
      }
    });
    const switchedMarks=passer.side==='home'&&opponentSwitchMarks?.length===defenders.length&&opponentSwitchMarks.every(p=>attackers.includes(p))?opponentSwitchMarks:null;
    defenders.forEach((p,i)=>{
      const mark=switchedMarks?.[i]||attackers[i]||receiver||passer,hoop=hoopFor(opponent(p.side));
      const target=goalSideTarget(mark,hoop,76,i%2===0?-9:9);
      if(p!==controlled){if(p.side==='away'&&mark===receiver&&receiver&&distance(receiver,hoop)>100&&!ball.inboundPassSide){const close=opponentCloseout(p,receiver,hoop);movePlayer(p,close.target.x,close.target.y,dt,close.speed);}else movePlayer(p,target.x,target.y,dt,1.02);}
    });
    return;
  }
  if(possession==='away'&&carrier){
    aiTimer-=dt;
    const hoop=hoopFor('away'),center=away.find(p=>p.position==='C'&&p!==carrier)||away.find(p=>p.position==='PF'&&p!==carrier),phase=(24-shotClock)%8;
    if(!opponentPlay){opponentPlay=chooseOpponentPlay(carrier,nearest(home,carrier));opponentPlayClock=shotClock;opponentPlayScore=awayScore;improviseClock=shotClock;}
    if(improviseClock-shotClock>3&&shotClock>6){
      improviseClock=shotClock;
      const mark=nearest(home,carrier),range=distance(carrier,hoop),pressure=home.filter(p=>distance(p,carrier)<65).length;
      if(Math.random()<.55*aiIntelligence()){
        const next=pressure>=2?'perimeter':opponentMismatch(carrier,mark,range)>12?'isolation':distance(mark,carrier)<35&&center&&opponentEnergy(center)>.5?'screen':null;
        if(next&&next!==opponentPlay){opponentPlay=next;opponentPlayClock=shotClock;}
      }
    }
    const screening=opponentPlay==='screen'&&opponentPlayClock-shotClock<3;
    const hotPlayer=away.filter(p=>hotBonus(p)>0&&opponentEnergy(p)>.4).sort((a,b)=>hotBonus(b)-hotBonus(a))[0];
    if(transitionTime<=0)observeWeakZones(dt);
    const weakSpot=weakZones.filter(z=>z.score>.35/aiIntelligence()).sort((a,b)=>b.score-a.score)[0];
    const exploiter=weakSpot&&away.filter(p=>p!==carrier&&p!==center).sort((a,b)=>((b.stats.threePoint??70)*.7+(b.stats.stamina??100)*.3)-((a.stats.threePoint??70)*.7+(a.stats.stamina??100)*.3))[0];
    const defender=nearest(home,carrier),gap=distance(defender,carrier);
    const lane=defender.y<carrier.y?1:-1;
    const mismatch=(carrier.stats.speed??70)-(defender.stats.speed??70);
    const margin=awayScore-homeScore,plan=opponentClockPlan(currentQuarter,remaining,shotClock,margin),{endgame,twoForOne,hurry}=plan;
    const hold=plan.hold&&carrier.x<480;
    const runners=away.filter(p=>p!==carrier&&p.x<carrier.x-25&&opponentEnergy(p)>.35);
    const recovered=home.filter(p=>p.x<carrier.x-15).length;
    const outlet=runners.filter(p=>distance(nearest(home,p),p)>45).sort((a,b)=>a.x-b.x)[0];
    const fastBreak=!hold&&transitionTime>0&&carrier.x>220&&recovered<Math.min(4,runners.length+2)&&(gap>45||mismatch>5||!!outlet);
    if(transitionTime>0&&!fastBreak)transitionTime=0;
    if(!hold&&opponentDribbleMove(carrier,defender,hoop,dt))return;
    const energy=opponentEnergy(carrier);
    const drive=fastBreak||shotClock<5||(energy>.4&&(gap>45/(playerTendencies(carrier).drive*(.5+.5*energy))||mismatch>8/(playerTendencies(carrier).drive*(.5+.5*energy))||opponentMismatch(carrier,defender,180)>12||opponentPlay==='isolation'||opponentPlay==='post'));
    movePlayer(carrier,hold?clamp(carrier.x,300,460):clamp(carrier.x-(drive?100:25),125,880),hold?clamp(carrier.y+lane*12,100,440):clamp(drive?270+lane*45:carrier.y+lane*35,85,455),dt,hold?.65:fastBreak?1.5:hurry?1.4:drive?1.2:.7);
    away.forEach((p,i)=>{
      if(p===carrier)return;
      const wing=i%2===0?-1:1,cut=opponentEnergy(p)>.45&&(phase+i*1.4)%8>5.8;
      let x,y;
      if(p===center){x=screening?carrier.x-28:hoop.x+55;y=screening?carrier.y+lane*24:270;}
      else if(opponentPlay==='perimeter'){x=clamp(hoop.x+235+(i%2)*35,170,780);y=85+i*90;}
      else{x=cut?hoop.x+75:clamp(carrier.x-100-(i%2)*70,170,780);y=cut?270+wing*55:270+wing*(105+Math.floor(i/2)*35);}
      if(p===hotPlayer&&p!==center&&!screening&&distance(nearest(home,p),p)>35){x=hoop.x+235;y=p.y<270?100:440;}
      if(p===exploiter&&!screening&&opponentEnergy(p)>.35&&weakSpot){x=weakSpot.x;y=weakSpot.y;}
      if(fastBreak&&opponentEnergy(p)>.35){x=clamp(carrier.x-150-(i%2)*55,125,800);y=85+i*90;}
      movePlayer(p,clamp(x,72,888),clamp(y,72,468),dt,.8+.6*opponentEnergy(p));
    });
    const homeMarks=defensiveAssignments(home,away,carrier,screening?center:null);
    home.forEach((defender,i)=>{
      const mark=homeMarks[i]||carrier;
      // Home defenders protect the left basket using the shortest basket-side angle.
      let target=coordinatedDefense(defender,mark,carrier,hoopFor('away'),home,homeMarks);
const scheme=managerData.defensiveScheme||'Man-to-man';
if(scheme==='2–3 zone'||scheme==='1–3–1 zone'){const spots=scheme==='2–3 zone'?[[270,185],[270,355],[150,120],[150,270],[150,420]]:[[335,270],[235,115],[235,270],[235,425],[125,270]];target={x:clamp(spots[i][0]+(carrier.x-300)*.25,80,850),y:clamp(spots[i][1]+(carrier.y-270)*.2,70,470)};}
else if(scheme==='Full-court press')target=goalSideTarget(mark,hoopFor('away'),35,i%2===0?-8:8);
else if(scheme==='Trap defense'){const trappers=home.slice().sort((a,b)=>distance(a,carrier)-distance(b,carrier)).slice(0,2);const rank=trappers.indexOf(defender);if(rank>=0)target={x:clamp(carrier.x-24,72,888),y:clamp(carrier.y+(rank===0?-25:25),72,468)};else{const options=away.filter(p=>p!==carrier);const receiver=options.reduce((best,p)=>distance(p,defender)<distance(best,defender)?p:best,options[0]);target={x:receiver.x*.7+carrier.x*.3,y:receiver.y*.7+carrier.y*.3};}}
      if(doubleTeamActive){
 const helper=home.filter(p=>p!==controlled).reduce((best,p)=>!best||distance(p,carrier)<distance(best,carrier)?p:best,null);
 if(defender===helper)target={x:clamp(carrier.x-22,72,888),y:clamp(carrier.y+(controlled.y<=carrier.y?26:-26),72,468)};
}
      if(defender!==controlled){if(scheme==='Man-to-man'&&!doubleTeamActive)target=transitionDefense(defender,target,carrier,home,hoopFor('away'));movePlayer(defender,target.x,target.y,dt,transitionTime>0?1.25:1.02);}
    });
    if(aiTimer<=0){
      aiTimer=(.65+Math.random()*.65)/(aiIntelligence()*opponentIdentity().pace)*(hurry?.55:1);
      const hoop=hoopFor('away'),d=distance(carrier,hoop);
      const value=p=>{const range=distance(p,hoop),gap=distance(nearest(home,p),p),long=range>230,skill=(range<85?p.stats.finishing:long?p.stats.threePoint:p.stats.midrange)??p.stats.shooting??70;const late=currentQuarter>=4&&remaining<30,needThree=late&&homeScore-awayScore>=3;return skill*.65+Math.min(gap,100)*.55*aiIntelligence()-range*.12+(range<85?25:0)+(needThree&&long?20:0)+(playerTendencies(p).shoot-1)*24+(long?(playerTendencies(p).outside-1)*24:0)+(late?(playerTendencies(p).clutch-1)*12:0)-contestPressure(p)*18+(p.stats.stamina??100)*.20+opponentMismatch(p,nearest(home,p),range)*.65+hotBonus(p)*clamp(gap/45,0,1)-(opponentCold.get(p)||0)*4*clamp(contestPressure(p),0,1)*aiIntelligence();};
      const receiver=away.filter(p=>p!==carrier&&eligibleOnCourt(p)&&(!backcourtState.front||p.x<=480)).sort((a,b)=>value(b)-value(a))[0];
      if(hold&&!carrier.dribblePickedUp&&Math.min(shotClock,remaining)>3)return;
      if(fastBreak&&outlet&&distance(outlet,hoop)+65<d&&value(outlet)>value(carrier)-5&&!carrier.dribblePickedUp&&Math.min(shotClock,remaining)>2){opponentPass(carrier,outlet);return;}
      const now=performance.now(),clock=Math.min(shotClock,remaining);const needThree=plan.needThree;const carrierThree=d>224;
      if(carrier.aiFakeUntil>now&&clock>1.3)return;
      const defenderJumping=defender?.action==='block'&&defender.actionUntil>now;
      const aggressive=(defender?.stats.blocking??defender?.stats.defense??70)/100;
      if(!carrier.dribblePickedUp&&!hurry&&clock>3&&d<240&&gap<55&&gap>12&&!defenderJumping&&Math.random()<.22*aggressive*aiIntelligence()){
        carrier.dribblePickedUp=true;carrier.aiFakeUntil=now+350;carrier.action='shoot';carrier.actionUntil=now+240;
        aiTimer=.38;setMessage('OPPONENT PUMP FAKE');return;
      }
      if(carrier.dribblePickedUp){
        if(clock<1.5||(d<290&&(defenderJumping||!receiver||value(carrier)>=value(receiver)-5)))shoot(.65,carrier);
        else if(receiver){opponentPass(carrier,receiver);}
        else shoot(.65,carrier);
        return;
      }
      if(needThree&&!carrierThree&&clock>2&&receiver&&distance(receiver,hoop)>224&&value(receiver)>=value(carrier)-18){opponentPass(carrier,receiver);return;}
      if(!hold&&clock>4&&receiver&&d<145&&home.filter(p=>distance(p,carrier)<65).length>=2&&distance(receiver,hoop)>180&&distance(nearest(home,receiver),receiver)>48&&value(receiver)>value(carrier)-8){opponentPass(carrier,receiver);return;}
      if(Math.min(shotClock,remaining)<1.3||(twoForOne&&remaining<=32&&d<310)||(d<310&&(shotClock<2||value(carrier)>(twoForOne?43:hurry?49:65)&&(!receiver||value(carrier)>=value(receiver)-(hurry?16:8)))))shoot(.65,carrier);
      else if(receiver&&value(receiver)>value(carrier)+Math.max(2,8-opponentIdentity().pass-6*(1-energy))/playerTendencies(carrier).pass){opponentPass(carrier,receiver);}
      else if(d<100||shotClock<1.5)shoot(.65,carrier);
    }
  }else if(possession==='home'&&carrier){
    if(intentionalFoulPeriod!==currentQuarter){intentionalFoulPeriod=currentQuarter;intentionalFoulAt=-Infinity;intentionalFoulCount=0;}
    const deficit=homeScore-awayScore,ft=carrier.stats.freeThrow??carrier.stats.shooting??70;
    const foulWindow=clamp(12+deficit*3+(75-ft)*.15,10,35);
    if(currentQuarter>=4&&deficit>0&&deficit<=8&&remaining>1&&remaining<=foulWindow&&remaining-shotClock<9&&intentionalFoulCount<5&&elapsed-intentionalFoulAt>2.5){
      const candidates=away.filter(p=>!hasFouledOut(p)&&distance(p,carrier)<45).sort((a,b)=>(distance(a,carrier)+(gameStat(a).fouls||0)*5)-(distance(b,carrier)+(gameStat(b).fouls||0)*5));
      if(candidates.length&&!(carrier.action==='shoot'&&carrier.actionUntil>performance.now())){
        intentionalFoulAt=elapsed;intentionalFoulCount++;
        callPersonalFoul(candidates[0],carrier,'INTENTIONAL FOUL',0);return;
      }
    }
    const pg=home.find(p=>p.position==='PG')||home[0],center=home.find(p=>p.position==='C')||home[4];
    if(calledScreen){calledScreen.time+=dt;if(!home.includes(calledScreen.screener)||calledScreen.time>7)calledScreen=null;}
    const screener=calledScreen?.screener||center;
    if(calledScreen&&!calledScreen.roll){const spot={x:clamp(carrier.x+28,72,888),y:clamp(carrier.y+(carrier.y<270?22:-22),72,468)};if(distance(screener,spot)<20){calledScreen.setTime=(calledScreen.setTime||0)+dt;}if((calledScreen.setTime||0)>.65||calledScreen.time>3)calledScreen.roll=true;}
    const screening=!!calledScreen&&!calledScreen.roll;
    home.forEach((p,i)=>{
      if(p===carrier)return;
      if(customMovement(p,i,dt))return;
      const lane=i%2===0?-1:1;let x,y;
      if(calledScreen&&p===screener){x=screening?carrier.x+28:hoopFor('home').x-55;y=screening?carrier.y+(carrier.y<270?22:-22):270;}
      else if(!calledScreen&&!activeCustomPlay&&transitionTime>0&&carrier.x<650&&away.filter(d=>d.x>carrier.x).length<4){x=clamp(carrier.x+180+(i%2)*65,160,805);y=85+i*90;}
      else if(p===pg){x=clamp(carrier.x-85,110,680);y=carrier.y<270?355:185;}
      else{const cut=!calledScreen&&!activeCustomPlay&&Math.abs(carrier.y-270)>85&&distance(nearest(away,p),p)>45&&((24-shotClock+i*1.7)%7)<1.5;x=cut?hoopFor('home').x-65:clamp(carrier.x+110+(i%2)*65,160,790);y=cut?270+lane*45:lane<0?95:445;}
      movePlayer(p,clamp(x,72,888),clamp(y,72,468),dt,calledScreen&&p===screener?1.35+playProficiency({name:'Pick & Roll'})*.004:1.55);
    });
    const screenActive=!!calledScreen&&!activeCustomPlay&&screener!==carrier&&home.includes(screener);
    const naturalMarks=defensiveAssignments(away,home,carrier);
    if(opponentSwitchMarks&&(!opponentSwitchMarks.every(p=>home.includes(p))||opponentSwitchMarks.length!==away.length))opponentSwitchMarks=null;
    const baseMarks=(opponentSwitchMarks||naturalMarks).slice();
    const primary=away[baseMarks.indexOf(carrier)],big=away[baseMarks.indexOf(screener)];
    if(screenActive&&!calledScreen.coverage&&primary&&big){
      const shooting=carrier.stats.threePoint??carrier.stats.shooting??70;
      const recent=scoutingShots(8),outside=recent.filter(s=>s.range>224).length/Math.max(1,recent.length);
      const mismatch=Math.abs((primary.stats.height??78)-(big.stats.height??78));
      const speed=big.stats.speed??70,roll=screener.stats.finishing??70;
      const choices={switch:75-mismatch*4+(speed-70)*.5,drop:65+(roll-70)*.6+(70-shooting)*.4,hedge:60+(shooting-70)*.7+(speed-70)*.5,under:65+(70-shooting)*1.3,over:65+(shooting-70)*1.1+outside*15};
      const learned=key=>{const r=screenDefenseMemory[key];return r?(1.2-r.points/r.count)*Math.min(1,r.count/2)*18*aiIntelligence():5;};
      calledScreen.coverage=Object.keys(choices).map(key=>({key,v:choices[key]+learned(key)+(opponentBreakPlan.coverage[key]||0)+Math.random()*18/aiIntelligence()})).sort((a,b)=>b.v-a.v)[0].key;
      if(!screenDefenseTrial)screenDefenseTrial={key:calledScreen.coverage,score:homeScore};
    }
    const coverage=screenActive?calledScreen.coverage:null;
    const awayMarks=baseMarks.slice();
    if(coverage==='switch'&&!calledScreen.switched&&primary&&big&&screening&&distance(screener,primary)<48&&distance(big,carrier)<110){
      if(calledScreen.communicationAt==null){const quality=defensiveCommunication([primary,big]);calledScreen.communicationAt=elapsed+.12+(1-quality)*.7+(Math.random()<(1-quality)*.35?.55:0);}
      if(elapsed>=calledScreen.communicationAt){calledScreen.switched=true;const a=away.indexOf(primary),b=away.indexOf(big);[awayMarks[a],awayMarks[b]]=[awayMarks[b],awayMarks[a]];opponentSwitchMarks=awayMarks.slice();opponentSwitchAt=elapsed;}
    }
    if(opponentSwitchMarks&&!screenActive&&transitionTime<=0&&elapsed-opponentSwitchAt>1.5/aiIntelligence()&&shotClock>4){
      const mismatch=(d,p)=>Math.max(0,(p.stats.height??78)-(d.stats.height??78))*2+Math.max(0,(p.stats.speed??70)-(d.stats.speed??70))*.35;
      for(let a=0;a<away.length;a++){
        const b=awayMarks.indexOf(naturalMarks[a]);if(b<0||b===a)continue;
        const p=awayMarks[a],q=awayMarks[b];if(p===carrier||q===carrier||hasFouledOut(away[a])||hasFouledOut(away[b]))continue;
        if(distance(carrier,hoopFor('home'))<140)continue;
        const risk=x=>((x.stats.threePoint??70)>80?42:65);
        if(distance(away[a],q)>risk(q)||distance(away[b],p)>risk(p))continue;
        const improvement=mismatch(away[a],p)+mismatch(away[b],q)-mismatch(away[a],q)-mismatch(away[b],p);
        if(improvement<4)continue;
        [awayMarks[a],awayMarks[b]]=[q,p];opponentSwitchMarks=awayMarks.slice();opponentSwitchAt=elapsed;break;
      }
    }
    const rotationMarks=awayMarks.slice(),rotationHoop=hoopFor('home'),rotationPrimary=away[awayMarks.indexOf(carrier)];
    if(!screenActive&&transitionTime<=0&&rotationPrimary&&distance(carrier,rotationHoop)<170&&distance(rotationPrimary,carrier)>55/Math.sqrt(aiIntelligence())){
      const threat=p=>((p?.stats.threePoint??70)-70)*.65+Math.max(0,130-distance(p||carrier,rotationHoop))*.25;
      const candidates=away.filter(p=>p!==rotationPrimary&&!hasFouledOut(p)&&opponentEnergy(p)>.3&&(gameStat(p).fouls||0)<4&&distance(p,carrier)<125);
      const helper=candidates.sort((a,b)=>(distance(a,carrier)+threat(awayMarks[away.indexOf(a)])-(a.stats.defense??70)*.45)-(distance(b,carrier)+threat(awayMarks[away.indexOf(b)])-(b.stats.defense??70)*.45))[0];
      if(helper){const h=away.indexOf(helper),pr=away.indexOf(rotationPrimary),open=awayMarks[h];rotationMarks[h]=carrier;
        const rotator=candidates.filter(p=>p!==helper).sort((a,b)=>(distance(a,open||carrier)+threat(awayMarks[away.indexOf(a)]))-(distance(b,open||carrier)+threat(awayMarks[away.indexOf(b)])))[0];
        const quality=defensiveCommunication([rotationPrimary,helper,rotator]);
        if(!defenseRotationEvent||defenseRotationEvent.carrier!==carrier){defenseRotationEvent={carrier,ready:elapsed+.08+(1-quality)*.55,miss:Math.random()<(1-quality)*.35};}
        const event=defenseRotationEvent;
        if(elapsed<event.ready){rotationMarks[h]=open;}
        else if(event.miss&&elapsed<event.ready+.75){rotationMarks[pr]=carrier;}
        else if(rotator){const j=away.indexOf(rotator);rotationMarks[j]=open;rotationMarks[pr]=awayMarks[j];}else rotationMarks[pr]=open;
      }
    }else defenseRotationEvent=null;
    const pressEligible=away.filter(p=>!hasFouledOut(p)&&opponentEnergy(p)>.45&&(gameStat(p).fouls||0)<4);
    const press=currentQuarter>=4&&remaining<90&&deficit>0&&deficit<=18&&carrier.x<440&&shotClock>8&&pressEligible.length>=3&&(!screenActive);
    const pressPrimary=away[awayMarks.indexOf(carrier)];
    const trap=press&&pressEligible.includes(pressPrimary)&&(carrier.y<155||carrier.y>385||(carrier.stats.dribbling??carrier.stats.passing??70)<72)&&remaining<55?pressEligible.filter(p=>p!==pressPrimary&&distance(p,carrier)<145).sort((a,b)=>distance(a,carrier)-distance(b,carrier))[0]:null;
    away.forEach((defender,i)=>{
      const mark=awayMarks[i]||carrier;
      // Away defenders protect the right basket using the shortest basket-side angle.
      let target=transitionDefense(defender,coordinatedDefense(defender,mark,carrier,hoopFor('home'),away,awayMarks),carrier,away,hoopFor('home'));
      const sample=scoutingShots(12),strength=aiIntelligence();const currentPlay=activeCustomPlay?.name||(calledScreen?'Pick & Roll':null);if(currentPlay&&sample.filter(x=>x.play===currentPlay).length>=3&&transitionTime<=0){const shade=goalSideTarget(mark,hoopFor('home'),mark===carrier?27:36);target={x:target.x*.55+shade.x*.45,y:target.y*.55+shade.y*.45};}
      if(transitionTime<=0&&sample.length>=Math.ceil(7/strength)){const outside=sample.filter(s=>s.range>224).length/sample.length;if(outside>.6)target=goalSideTarget(mark,hoopFor('home'),mark===carrier?24:32);else if(outside<.25&&mark!==carrier)target={x:target.x*.75+hoopFor('home').x*.25,y:target.y*.75+270*.25};const dominant=sample.filter(s=>s.name===carrier.name).length>=Math.ceil(6/strength);if(dominant&&mark!==carrier&&defender===nearest(away.filter(p=>awayMarks[away.indexOf(p)]!==carrier),carrier)&&distance(defender,carrier)<120)target=goalSideTarget(carrier,hoopFor('home'),28);}
      if(!screenActive&&!press&&transitionTime<=0){
        const plan=opponentBreakPlan,range=distance(mark,hoopFor('home'));
        const emphasis=(range>190?plan.perimeter:-plan.perimeter)+(plan.scorer===mark.name?plan.focus:0);
        if(Math.abs(emphasis)>1){const shade=goalSideTarget(mark,hoopFor('home'),clamp((mark===carrier?38:48)-emphasis,22,65));target={x:target.x*.5+shade.x*.5,y:target.y*.5+shade.y*.5};}
      }
      if(regularScout?.length&&!screenActive&&!press&&transitionTime<=0){
        const own=regularScout.filter(s=>s.name===mark.name),share=own.length/regularScout.length;
        const near=own.filter(s=>s.made&&s.range>150&&Math.hypot(s.x-mark.x,s.y-mark.y)<100).length;
        if((share>=.35&&own.length>=4)||near>=2){const gap=mark===carrier?32:44;const shade=goalSideTarget(mark,hoopFor('home'),gap);const weight=clamp(.25*strength,.1,.4);target={x:target.x*(1-weight)+shade.x*weight,y:target.y*(1-weight)+shade.y*weight};}
      }
      if(seriesScout&&!screenActive&&transitionTime<=0&&mark!==carrier){
        const prior=(seriesScout.shots||[]).filter(s=>s.name===mark.name&&s.made&&s.range>150&&Number.isFinite(s.x)&&Number.isFinite(s.y));
        const nearby=prior.filter(s=>Math.hypot(s.x-mark.x,s.y-mark.y)<90).length;
        const play=activeCustomPlay?.name,successful=play?(seriesScout.shots||[]).filter(s=>s.play===play&&s.name===mark.name&&s.made).length:0;
        if(nearby>=2||successful>=2){const tighter=goalSideTarget(mark,hoopFor('home'),Math.max(24,42-(nearby+successful)*3*strength));target={x:target.x*.3+tighter.x*.7,y:target.y*.3+tighter.y*.7};}
      }
      if(coverage&&primary&&big&&coverage!=='switch'){
        const hoop=hoopFor('home'),near=distance(screener,carrier)<85;
        if(defender===primary&&screening&&near){
          if(coverage==='under')target=goalSideTarget(carrier,hoop,65);
          if(coverage==='over'||coverage==='hedge')target={x:clamp(carrier.x+12,72,888),y:clamp(carrier.y+(screener.y>carrier.y?-28:28),72,468)};
        }
        if(defender===big){
          if(coverage==='drop')target=goalSideTarget(screener,hoop,60);
          if(coverage==='hedge'&&screening&&near)target=goalSideTarget(carrier,hoop,30);
          if(coverage==='over'&&screening&&near)target=goalSideTarget(carrier,hoop,65);
        }
      }
      const ballDefender=away[awayMarks.indexOf(carrier)];
      if(!screenActive&&transitionTime<=0&&ballDefender&&(gameStat(ballDefender).fouls||0)>=4){
        const helper=away.filter(p=>p!==ballDefender&&!hasFouledOut(p)&&(gameStat(p).fouls||0)<4&&distance(p,carrier)<110).sort((a,b)=>distance(a,carrier)-distance(b,carrier))[0];
        if(defender===ballDefender)target=goalSideTarget(carrier,hoopFor('home'),Math.max(38,distance(target,carrier)));
        else if(defender===helper&&distance(carrier,hoopFor('home'))<175)target={x:target.x*.55+carrier.x*.45,y:target.y*.55+carrier.y*.45};
      }
      if(Math.min(shotClock,remaining)<4&&transitionTime<=0&&!hasFouledOut(defender)){
        const foulRisk=(gameStat(defender).fouls||0)>=4;
        target=goalSideTarget(mark,hoopFor('home'),mark===carrier?(foulRisk?32:22):30);
      }
      if(!press&&rotationMarks.some((p,j)=>p!==awayMarks[j])){
        const assignment=rotationMarks[i]||mark;target=goalSideTarget(assignment,rotationHoop,assignment===carrier?25:35);
      }
      if(press&&pressEligible.includes(defender)){
        if(defender===pressPrimary)target=goalSideTarget(carrier,hoopFor('home'),20);
        else if(defender===trap)target={x:clamp(carrier.x+12,72,888),y:clamp(carrier.y+(carrier.y<270?26:-26),72,468)};
        else if(mark.x<carrier.x+150)target=goalSideTarget(mark,carrier,24);
      }
      const screened=screenActive&&screening&&mark===carrier&&distance(screener,defender)<32&&coverage!=='switch'&&coverage!=='under';
      const closing=!press&&!screenActive&&transitionTime<=0&&(rotationMarks[i]||mark)===carrier&&lastAssistPass?.receiver===carrier&&elapsed-lastAssistPass.time<1.2&&distance(carrier,rotationHoop)>100;
      if(closing){const close=opponentCloseout(defender,carrier,rotationHoop);movePlayer(defender,close.target.x,close.target.y,dt,close.speed);}
      else movePlayer(defender,target.x,target.y,dt,(screened?.65:press&&pressEligible.includes(defender)?1.3:transitionTime>0?1.25:1.02)*designedScreenSlowdown(defender,mark));
    });
  }else if(!carrier&&ball.shot&&ball.flight>0){
    opponentReboundAI(dt);
  }else if(!carrier&&ball.flight<=0&&ball.lastShotSide){
    // The shooter stays under manual control. Of the other four teammates, two chase the rebound;
    // the two furthest away sprint back toward their defensive half in transition.
    opponentReboundAI(dt);
    const attacking=teamFor(ball.lastShotSide);
    const chasers=attacking.filter(p=>p!==ball.shooter).sort((a,b)=>distance(a,ball)-distance(b,ball)).slice(0,2);
    const retreaters=attacking.filter(p=>p!==ball.shooter&&!chasers.includes(p));
    chasers.filter(p=>p.side==='home'&&p!==controlled).forEach((p,i)=>movePlayer(p,ball.x+(i===0?-8:8),ball.y+(i===0?-8:8),dt,1.12));
    retreaters.filter(p=>p.side==='home'&&p!==controlled).forEach((p,i)=>{
      const targetX=ball.lastShotSide==='home'?390+i*28:570-i*28;
      const targetY=i===0?145:395;
      movePlayer(p,targetX,targetY,dt,1.08);
    });
    // The defending team holds its shape and shades toward the loose ball.
    teamFor(opponent(ball.lastShotSide)).forEach((p,i)=>{
      if(p.side==='home'&&p!==controlled)movePlayer(p,clamp(ball.x+(i%2===0?-35:35),55,905),clamp(ball.y+(i%2===0?-45:45),65,475),dt,.72);
    });
  }
}

function update(dt){
  ui.timeout.disabled=!running||paused||!inbound||timeoutsRemaining<=0;
  updatePlayCards();
  const canScreen=running&&!paused&&!inbound&&possession==='home'&&ball.owner?.side==='home'&&!ball.shot;pickRollButton.style.display=canScreen?'block':'none';if(possession!=='home'||inbound||!running)calledScreen=null;
  const canDouble=running&&!paused&&!inbound&&possession==='away';
  if(!canDouble){doubleTeamActive=false;doubleTeamButton.textContent='DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed','false');}
  doubleTeamButton.style.display=canDouble?'block':'none';intentionalFoulButton.style.display=canDouble?'block':'none';
  benchToggle.disabled=running&&!inbound&&!quarterBreak;
  if(running&&!inbound&&!quarterBreak)benchPanel.classList.remove('open');
  updateInboundCountdown();if(!running||paused)return;
  checkLiveRecordAlerts();
  const requiredSubSlot=inbound&&!(currentQuarter===7&&homeScore!==awayScore)?home.findIndex(hasFouledOut):-1;
  if(requiredSubSlot>=0&&benchPlayers.some(eligibleHomeReserve)){
    if(forcedSubPlayer!==home[requiredSubSlot]||!benchPanel.classList.contains('open')){
      forcedSubPlayer=home[requiredSubSlot];
      selectedSubSlot=requiredSubSlot;
      benchPanel.classList.add('open');
      renderBenchPanel();
      setMessage('FOULED OUT · SUBSTITUTE BEFORE RESUMING');
    }
    return;
  }
  if(forcedSubPlayer){forcedSubPlayer=null;if(benchPanel.classList.contains('open'))renderBenchPanel();}
  home.concat(away).forEach(p=>{p.movingThisFrame=false;p.animationStartX=p.x;p.animationStartY=p.y;p.stats.condition=Math.max(0,p.stats.condition-dt*.08);});
  if(!inbound)home.concat(away).filter(eligibleOnCourt).forEach(p=>{p.stats.minutesPlayed=(p.stats.minutesPlayed||0)+dt/60;});
  opponentBench.forEach(p=>{p.stats.stamina=Math.min(100,(p.stats.stamina??100)+dt*.35);});
  if(!inbound)elapsed+=dt;remaining=currentQuarter===7?(homeScore===awayScore?1:0):Math.max(0,(currentQuarter>4?60:gameSettings.quarterLength*60)-elapsed);
  ui.period.textContent=currentQuarter===7?'SD':currentQuarter>4?'OT'+(currentQuarter-4):'Q'+currentQuarter;
  ui.clock.textContent=currentQuarter===7?'—':`${Math.floor(remaining/60)}:${String(Math.floor(remaining%60)).padStart(2,'0')}`;
  if(practiceMode&&practiceMode!=='scrimmage'){shotClock=24;remaining=gameSettings.quarterLength*60;ui.clock.textContent='DRILL';}
  if(!inbound&&shotClock>0){shotClock=Math.max(0,shotClock-dt);if(shotClock===0&&ball.flight>0&&ball.shot)shotClockShotInFlight=true;}
  const clockSecond=Math.ceil(shotClock);if(clockSecond!==lastClockWarning){/* Visual warning only. */lastClockWarning=clockSecond;}ui.shotClock.textContent=String(clockSecond);ui.shotClock.classList.toggle('urgent',shotClock<=5);
  if(!practiceMode||practiceMode==='scrimmage')if(!inbound&&shouldExpireShotClock(shotClock,shotClockShotInFlight,ball.shot&&ball.flight>0)){playSfx('buzzer');beginInbound(opponent(possession),clamp(ball.x,58,902),ball.y<270?58:482);setMessage('SHOT CLOCK VIOLATION!');}
  if((!practiceMode||practiceMode==='scrimmage')&&((remaining<=0&&!(ball.shot&&ball.flight>0))||(currentQuarter===7&&homeScore!==awayScore))){playSfx('buzzer');if(currentQuarter>=4&&currentQuarter<7&&homeScore===awayScore){currentQuarter++;elapsed=0;remaining=currentQuarter===7?1:60;shotClock=24;shotClockShotInFlight=false;lastClockWarning=24;teamFouls={home:0,away:0};resetBackcourt();inbound=null;givePossession(currentQuarter%2===0?'away':'home');quarterBreak=true;paused=true;reassessOpponentAtBreak('quarter');home.concat(benchPlayers,away,opponentBench).forEach(p=>p.stats.stamina=Math.min(100,p.stats.stamina+10));controls.setActionsVisible(false);document.getElementById('timeout-title').textContent=currentQuarter===7?'SUDDEN DEATH':'OVERTIME '+(currentQuarter-4);document.getElementById('timeout-message').textContent=currentQuarter===7?'Next score wins':'60 seconds of overtime';refreshBreakStats();ui.pause.classList.remove('hidden');saveCareer();return;}if(currentQuarter<4){const finishedQuarter=currentQuarter;reassessOpponentAtBreak(finishedQuarter===2?'halftime':'quarter');teamFouls={home:0,away:0};currentQuarter++;if(currentQuarter===3){timeoutsRemaining=2;ui.timeout.textContent='TIMEOUT · 2';}elapsed=0;remaining=gameSettings.quarterLength*60;shotClock=24;shotClockShotInFlight=false;ui.shotClock.textContent='24';ui.shotClock.classList.remove('urgent');ui.period.textContent='Q'+currentQuarter;resetBackcourt();inbound=null;givePossession(currentQuarter%2===0?'away':'home',currentQuarter%2===0?away[0]:home[0]);setMessage('END OF Q'+finishedQuarter+' · Q'+currentQuarter);quarterBreak=true;paused=true;home.concat(benchPlayers,away,opponentBench).forEach(p=>p.stats.stamina=Math.min(100,p.stats.stamina+(finishedQuarter===2?25:10)));controls.setActionsVisible(false);document.getElementById('timeout-title').textContent=finishedQuarter===2?'HALFTIME':'QUARTER BREAK';document.getElementById('timeout-message').textContent='Prepare for Q'+currentQuarter;defensePicker.value=managerData.defensiveScheme||'Man-to-man';refreshBreakStats();ui.pause.classList.remove('hidden');saveCareer();return;}checkLiveRecordAlerts();if(practiceMode){endPractice();return;}const wasSeasonGame=!!activeSeasonFixture,wasPlayoff=!!activeSeasonFixture?.playoffKey;running=false;stopMusic();stopCrowd();setInGameMenu(false);controls.setActionsVisible(false);const statsPanel=document.getElementById('player-stats');if(statsPanel)statsPanel.style.display='';saveLiveMatchBox(activeSeasonFixture);awardGameDevelopment();if(activeSeasonFixture)completeSeasonFixture();document.getElementById('play-celebration')?.remove();setMessage(homeScore>=awayScore?'FINAL — '+homeTeam.name.toUpperCase()+' WIN!':'FINAL — '+awayTeam.name.toUpperCase()+' WIN!');if(wasSeasonGame){ui.overlay.classList.add('hidden');seasonState.view='last-game';renderSeasonPanel();seasonPanel.classList.add('open');playWinningReplay();}else{ui.overlay.classList.remove('hidden');document.querySelector('#start-btn').textContent='PLAY AGAIN';}return;}
  if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)ui.hint.textContent='MOVE WITH JOYSTICK • TAP PASS OR SHOOT';}
  stealCooldown=Math.max(0,stealCooldown-dt);
  if(eligibleOnCourt(controlled)&&!knockedDown(controlled)&&!inbound){
    const looseOnFloor=!ball.owner&&ball.flight<=0;
    const userHasBall=possession==='home'&&ball.owner===controlled;
    const userIsDefending=possession==='away';
    if((userHasBall&&!controlled.dribblePickedUp)||userIsDefending||looseOnFloor){
      const tilt=clamp(Math.hypot(move.x,move.y),0,1),sprint=clamp((tilt-.72)/.28,0,1);const speedRating=controlled.stats.speed??75;const fatigue=.65+.35*(controlled.stats.stamina??100)/100;const movementSpeed=defensiveRecoveryFactor(controlled,performance.now())*(95+85*sprint)*(.65+speedRating/200)*fatigue*(controlled===ball.owner?ballHandlingFatigue(controlled.stats.stamina):1)*(defensiveStance(controlled)?.87:1);
      const oldX=controlled.x,oldY=controlled.y;
      controlled.x=clamp(controlled.x+move.x*movementSpeed*dt,72,888);
      controlled.y=clamp(controlled.y+move.y*movementSpeed*dt,72,468);
      if(userIsDefending&&ball.owner?.side==='away'&&Math.hypot(move.x,move.y)>.05){const carrier=ball.owner,dx=carrier.x-controlled.x,dy=carrier.y-controlled.y,d=Math.hypot(dx,dy);if(d>24&&d<65&&(move.x*dx+move.y*dy)/d>.15){const assist=18*dt*clamp((65-d)/25,0,1);controlled.x=clamp(controlled.x+dx/d*assist,72,888);controlled.y=clamp(controlled.y+dy/d*assist,72,468);}}
      if(tilt>.05&&Math.hypot(controlled.x-oldX,controlled.y-oldY)>dt*6){controlled.movingThisFrame=true;controlled.stats.stamina=Math.max(0,controlled.stats.stamina-dt*(.15+.65*tilt+2.2*sprint)*agingFatigueMultiplier(controlled));}
    }else if(ball.owner&&ball.owner.side==='home'){
      movePlayer(controlled,ball.owner.x+35,ball.owner.y,dt,1);
    }
  }
  if(practiceMode==='shooting'||practiceMode==='passing'){if(inbound)updateInbound(dt);}else updateAI(dt);
  resolvePlayerContact(dt);updateLooseBallAnimations(dt);if(!practiceMode)checkInjuryRisk(dt);
  if(paused)return;if(!enforceUserLane(dt)&&!enforceBackcourt(dt)){updateBall(dt);if(!paused&&ball.owner)enforceBackcourt(0);}
  if(practiceMode)updatePracticeDrill();
  home.concat(away).forEach(p=>{if(!p.movingThisFrame)p.stats.stamina=Math.min(100,p.stats.stamina+dt*.55);});
}
function drawCourt(){
  ctx.fillStyle='#101d2c';ctx.fillRect(0,0,W,H);
  if(customCourtReady){
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(customCourtImage,0,0,W,H);
    return;
  }
  const left=28,top=28,cw=W-56,ch=H-56,right=left+cw,bottom=top+ch,midY=H/2;
  ctx.fillStyle='#4a3024';ctx.fillRect(12,12,W-24,H-24);
  ctx.fillStyle='#c58a4e';ctx.fillRect(left,top,cw,ch);
  ctx.save();ctx.beginPath();ctx.rect(left,top,cw,ch);ctx.clip();
  for(let y=top;y<bottom;y+=22){const row=Math.floor((y-top)/22);ctx.fillStyle=row%2?'#dca35f':'#e7b875';ctx.fillRect(left,y,cw,22);ctx.strokeStyle='rgba(117,70,34,.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,y+.5);ctx.lineTo(right,y+.5);ctx.stroke();for(let x=left+(row%2)*56;x<right;x+=168){ctx.strokeStyle='rgba(128,78,40,.18)';ctx.beginPath();ctx.moveTo(x,y+3);ctx.lineTo(x,y+19);ctx.stroke();}}
  ctx.strokeStyle='#fff2d8';ctx.lineWidth=3;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeRect(58,58,W-116,H-116);ctx.beginPath();ctx.moveTo(W/2,58);ctx.lineTo(W/2,482);ctx.stroke();ctx.beginPath();ctx.arc(W/2,midY,76,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff2d8';ctx.beginPath();ctx.arc(W/2,midY,4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(190,45,43,.84)';ctx.fillRect(58,174,160,192);ctx.fillRect(742,174,160,192);ctx.strokeRect(58,174,160,192);ctx.strokeRect(742,174,160,192);ctx.restore();
  ctx.strokeStyle='#30251f';ctx.lineWidth=8;ctx.strokeRect(20,20,W-40,H-40);ctx.strokeStyle='#e8c18b';ctx.lineWidth=3;ctx.strokeRect(28,28,W-56,H-56);
}
function drawHoops(){
  // Backboards sit on the baselines; each orange rim is centered on hoopFor().
  for(const side of ['left','right']){
    const x=side==='left'?110:850,y=270,dir=side==='left'?1:-1,boardX=x-dir*38;
    ctx.save();
    // Mount and padded backboard support.
    ctx.strokeStyle='#4c5662';ctx.lineWidth=9;ctx.lineCap='square';ctx.beginPath();ctx.moveTo(boardX-dir*7,y);ctx.lineTo(boardX-dir*1,y);ctx.stroke();
    // Backboard: dark frame, white glass and target square.
    ctx.fillStyle='#253342';ctx.fillRect(boardX-5,y-40,10,80);
    ctx.fillStyle='#f5f1e8';ctx.fillRect(boardX-3,y-37,6,74);
    ctx.strokeStyle='#8d9aa2';ctx.lineWidth=1.5;ctx.strokeRect(boardX-2,y-36,4,72);
    ctx.strokeStyle='#d65a36';ctx.lineWidth=2;ctx.strokeRect(boardX-2,y-10,4,20);
    // Rim and net are drawn as compact top-down shapes, not oversized sprites.
    ctx.strokeStyle='#9d3e25';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(x,y,19,15,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#f07a3d';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y-1,17,13,0,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='rgba(255,244,220,.85)';ctx.lineWidth=1.3;ctx.beginPath();
    for(let i=-2;i<=2;i++){ctx.moveTo(x+i*5,y+7);ctx.lineTo(x+i*3,y+24);}
    ctx.moveTo(x-10,y+12);ctx.lineTo(x+10,y+12);ctx.moveTo(x-7,y+19);ctx.lineTo(x+7,y+19);ctx.stroke();
    ctx.restore();
  }
}

// PIXEL-ART PLAYER SPRITES// PIXEL-ART PLAYER SPRITES + PROCEDURAL ARCADE AUDIO
const spriteCache=new Map();
const skinPalette=['#b96f4d','#d99a70','#f0c49a','#8c503c','#c98561','#e4ad82'];
function playerSkin(p){let h=0;for(const c of p.name)h=(h*31+c.charCodeAt(0))>>>0;return skinPalette[h%skinPalette.length];}
function pixelSprite(p,pose,frame,gaitStep=0){
 const skin=playerSkin(p),shadow='#34251f',hair='#211d24',jersey=p.color||'#e8c77b',trim=p.dark||'#243b38',accent='#f4e6c9';
 const key=['athletic-pixel-player-v4',jersey,trim,skin,pose,frame,gaitStep].join('|');if(spriteCache.has(key))return spriteCache.get(key);
 // 24x32 athletic pixel character: headband, sleeveless uniform, defined limbs, socks and high-top shoes.
 const c=document.createElement('canvas');c.width=24;c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const px=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const swing=pose==='gait'?Math.round(Math.sin(frame*Math.PI/4)*(1+gaitStep/4)):(pose==='stumble'||pose==='knockdown'||pose==='dive')?[-2,1,-1,2][frame%4]:pose==='contact'?-1:pose==='sprint'?[0,2,0,-2][frame%4]:pose==='run'?[0,1,0,-1][frame%4]:pose==='slide'?[-2,-1,-2,-3][frame%4]:pose==='jump'?-1:0;
 const raised=pose==='jump'||pose==='shoot'||pose==='block';
 // Legs and shorts silhouette.
 px(7,18,10,8,shadow);px(8,18,8,7,trim);px(8,19,3,5,jersey);px(13,19,3,5,jersey);
 px(8+swing,24,3,4,skin);px(13-swing,24,3,4,skin);
 px(8+swing,26,3,5,'#f0eee6');px(13-swing,26,3,5,'#f0eee6');
 px(8+swing,27,3,1,'#b8c8d0');px(13-swing,27,3,1,'#b8c8d0');
 // High-top shoes with bright sole and team-color accents.
 px(6+swing,30,6,2,shadow);px(7+swing,29,5,2,'#e9e9e5');px(7+swing,30,4,1,jersey);px(13-swing,30,6,2,shadow);px(13-swing,29,5,2,'#e9e9e5');px(14-swing,30,4,1,jersey);
 // Arms: broad shoulders and visible forearms, with raised shooting/jumping pose.
 if(pose==='block'){
  px(4,11,3,5,skin);px(3,8,3,4,skin);px(3,3,3,6,skin);px(17,11,3,5,skin);px(18,7,3,5,skin);px(18,2,3,6,skin);
 }else if(raised){
  px(4,11,3,5,skin);px(3,8,3,4,skin);px(2,6,3,3,skin);
  px(17,11,3,5,skin);px(18,8,3,4,skin);px(19,6,3,3,skin);
 }else if(pose==='slide'||pose==='stumble'||pose==='contact'||pose==='knockdown'||pose==='dive'||pose==='reach'){
  px(2,12,5,3,skin);px(0,12,3,2,skin);px(17,12,5,3,skin);px(21,12,3,2,skin);
 }else{
  px(4,11+(['run','sprint','gait'].includes(pose)?swing:0),3,8,skin);px(17,11-(['run','sprint','gait'].includes(pose)?swing:0),3,8,skin);
  px(4,17+(['run','sprint','gait'].includes(pose)?swing:0),3,3,'#a65e43');px(17,17-(['run','sprint','gait'].includes(pose)?swing:0),3,3,'#a65e43');
 }
 // Wrist bands.
 px(4,18,3,1,jersey);px(17,18,3,1,jersey);
 // Jersey outline, broad shoulders and sleeveless armholes.
 px(7,9,10,11,shadow);px(6,10,12,2,shadow);px(7,10,10,9,trim);px(8,10,8,8,jersey);
 px(7,10,2,3,trim);px(15,10,2,3,trim);px(9,9,6,2,jersey);
 px(8,17,8,1,accent);px(11,12,2,3,accent);
 // Neck and square head with hairline and bright headband.
 px(10,7,4,3,skin);px(8,2,8,7,shadow);px(9,2,6,7,skin);px(8,4,1,3,skin);px(15,4,1,3,skin);
 px(8,1,8,3,hair);px(9,2,6,2,hair);px(8,3,8,2,jersey);px(9,3,6,1,accent);
 px(10,6,1,1,'#241c1a');px(13,6,1,1,'#241c1a');px(11,8,2,1,'#704333');
 // Ball cue beside raised hand; live ball is rendered separately by the game.
 if(raised&&pose!=='block'){px(20,3,3,3,'#a94e24');px(21,3,1,3,'#f0a04a');px(20,4,3,1,'#6b321d');}
 const out={canvas:c};spriteCache.set(key,out);return out;
}
let audioContext=null,sfxBus=null,musicBus=null,musicTimer=null,musicStep=0;
function ensureAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;if(!audioContext){audioContext=new AC();sfxBus=audioContext.createGain();musicBus=audioContext.createGain();sfxBus.connect(audioContext.destination);musicBus.connect(audioContext.destination);}sfxBus.gain.setTargetAtTime(gameSettings.sfxVolume/100,audioContext.currentTime,.025);musicBus.gain.setTargetAtTime(gameSettings.musicVolume/100,audioContext.currentTime,.04);if(audioContext.state==='suspended')audioContext.resume();return true;}
function applyAudioSettings(){if(audioContext){sfxBus.gain.setTargetAtTime(gameSettings.sfxVolume/100,audioContext.currentTime,.025);musicBus.gain.setTargetAtTime(gameSettings.musicVolume/100,audioContext.currentTime,.04);}}
function playSfx(type){if(gameSettings.sfxVolume<=0||!ensureAudio())return;try{const now=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.connect(gain);gain.connect(sfxBus);const presets={pass:[540,760,.09,'triangle'],shot:[300,170,.18,'square'],score:[620,980,.28,'triangle'],steal:[420,880,.16,'square'],block:[180,90,.2,'sawtooth'],bounce:[150,95,.07,'sine'],rim:[630,210,.18,'triangle'],swish:[980,170,.13,'triangle'],whistle:[1720,2100,.22,'sine'],contact:[105,55,.07,'triangle'],squeak:[1100,510,.07,'sine'],clockTick:[880,660,.10,'triangle'],buzzer:[480,240,.42,'sawtooth']};const q=presets[type]||presets.pass;osc.type=q[3];osc.frequency.setValueAtTime(q[0],now);osc.frequency.exponentialRampToValueAtTime(q[1],now+q[2]);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.16,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+q[2]);osc.start(now);osc.stop(now+q[2]+.02);}catch(e){console.warn('Audio unavailable',e);}}
function playMusicTone(frequency,duration=.19,level=.09,wave='square'){const now=audioContext.currentTime,osc=audioContext.createOscillator(),env=audioContext.createGain();osc.type=wave;osc.frequency.setValueAtTime(frequency,now);env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(level,now+.012);env.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(env);env.connect(musicBus);osc.start(now);osc.stop(now+duration+.02);}
function startMusic(){if(gameSettings.musicVolume<=0||musicTimer!==null||!ensureAudio())return;const melody=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,523.25,659.25,783.99,987.77,880,783.99,659.25,587.33];musicStep=0;musicTimer=setInterval(()=>{if(!running||paused||gameSettings.musicVolume<=0)return;const note=melody[musicStep%melody.length];playMusicTone(note,.2,.075,'square');if(musicStep%4===0)playMusicTone([130.81,146.83,164.81,146.83][Math.floor(musicStep/4)%4],.32,.11,'triangle');musicStep++;},250);}
function stopMusic(){if(musicTimer!==null){clearInterval(musicTimer);musicTimer=null;}}

let winningReplay=null,recentReplayFrames=[],replayOffer=null,replayLastSample=-Infinity,replayPanel=null,replayInterrupted=false,crowdSource=null,crowdGain=null,crowdLastUpdate=-Infinity,crowdSurgeUntil=0,crowdFanLevel=.65,crowdHome=true,crowdPlayoff=false;
function shotQualityLabel(accuracy){return accuracy>=.8?'EXCELLENT SHOT':accuracy>=.6?'GOOD SHOT':accuracy>=.4?'FAIR SHOT':'POOR SHOT';}
function showMoment(id,message,duration=1500){
 document.getElementById(id)?.remove();
 const el=document.createElement('div');el.id=id;el.setAttribute('role','status');
 el.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:'+(id==='shot-quality'?'26%':'19%')+';z-index:99992;pointer-events:none;background:#142323ed;color:#fff4d9;border:2px solid #e8c77b;border-radius:8px;padding:8px 15px;text-align:center;font:bold 14px monospace;max-width:80vw';
 el.textContent=message;document.body.appendChild(el);setTimeout(()=>el.remove(),duration);
}
function highlightKind(move,remaining,impressive){return remaining<=.25?'BUZZER-BEATER':move==='dunk'&&impressive?'HIGHLIGHT DUNK':null;}
function replayScoreSnapshot(scoringSide=null,points=0){return {home:homeScore+(scoringSide==='home'?points:0),away:awayScore+(scoringSide==='away'?points:0),homeName:homeTeam.short,awayName:awayTeam.short,period:currentQuarter===7?'SD':currentQuarter>4?'OT'+(currentQuarter-4):'Q'+currentQuarter,clock:currentQuarter===7?'—':Math.floor(Math.max(0,remaining)/60)+':'+String(Math.floor(Math.max(0,remaining)%60)).padStart(2,'0')};}
function captureReplayFrame(now,force=false,score=null){
 if(!running||practiceMode||!activeSeasonFixture||(!force&&(paused||now-replayLastSample<100)))return;
 replayLastSample=now;
 const frame=document.createElement('canvas');frame.width=320;frame.height=180;
 const g=frame.getContext('2d');if(!g)return;g.drawImage(canvas,0,0,320,180);
 recentReplayFrames.push({frame,at:now,score:score||replayScoreSnapshot()});while(recentReplayFrames.length>32||recentReplayFrames[0]?.at<now-3200)recentReplayFrames.shift();
}
function offerReplay(label,score=null){
 if(practiceMode||!activeSeasonFixture)return null;
 render();captureReplayFrame(performance.now(),true,score);
 if(recentReplayFrames.length<2)return null;
 return replayOffer={label,frames:recentReplayFrames.map(x=>x.frame),scores:recentReplayFrames.map(x=>x.score||null)};
}
function isLateWinningShot(side,points,quarter,clock,hs,as){
 const before=side==='home'?hs-as:as-hs;
 return quarter>=4&&(quarter===7||clock<=10)&&before<=0&&before+points>0;
}
function invalidateWinningReplay(margin){
 if(!winningReplay||(margin!==0&&(margin>0?'home':'away')===winningReplay.side))return;
 if(replayOffer?.frames===winningReplay.frames)replayOffer=null;
 winningReplay=null;
}
function rememberWinningShot(shooter,points){
 if(practiceMode||!activeSeasonFixture||!shooter)return;
 const side=shooter.side,after=homeScore-awayScore+(side==='home'?points:-points);
 invalidateWinningReplay(after);
 if(!isLateWinningShot(side,points,currentQuarter,remaining,homeScore,awayScore))return;
 const clip=offerReplay('GAME-WINNING SHOT',replayScoreSnapshot(side,points));
 if(clip)winningReplay={...clip,side,slow:true,durationMs:4000};
}
function playWinningReplay(){
 const clip=winningReplay;winningReplay=null;
 if(!clip||homeScore===awayScore||clip.side!==(homeScore>awayScore?'home':'away'))return false;
 replayOffer=clip;playHighlightReplay();return true;
}
function replayAvailable(running,paused,inbound,offer){return !!offer&&(!running||(!paused&&!!inbound));}
function updateReplayButton(){
 let button=document.getElementById('highlight-replay');
 const visible=!practiceMode&&!replayPanel&&replayAvailable(running,paused,inbound,replayOffer);
 if(!visible){if(button)button.hidden=true;return;}
 if(!button){button=document.createElement('button');button.id='highlight-replay';button.type='button';button.style.cssText='position:fixed;right:12px;top:23%;z-index:99993;padding:9px;background:#142323;color:#ffe29a;border:2px solid #e8c77b;border-radius:7px;font:bold 12px monospace';button.onclick=playHighlightReplay;document.body.appendChild(button);}
 button.hidden=false;button.textContent='▶ REPLAY '+replayOffer.label;
}
function replayPlayback(clip,elapsed){
 const duration=clip.durationMs??(clip.frames.length+5)*(clip.slow?175:130);
 const interval=clip.durationMs?Math.max(1,(duration-500)/clip.frames.length):(clip.slow?175:130);
 return {index:Math.min(clip.frames.length-1,Math.max(0,Math.floor(elapsed/interval))),done:elapsed>=duration};
}
function replayScoreText(clip,index){const score=clip.scores?.[index];return score?score.homeName+' '+score.home+' — '+score.away+' '+score.awayName+(score.period&&score.clock?' · '+score.period+' '+score.clock:''):'SCORE UNAVAILABLE';}
function playHighlightReplay(){
 if(!replayAvailable(running,paused,inbound,replayOffer)||replayPanel||practiceMode)return;
 const clip=replayOffer;replayOffer=null;const previousPause=paused;paused=true;replayInterrupted=false;
 const panel=document.createElement('section');replayPanel=panel;panel.style.cssText='position:fixed;inset:0;z-index:99999;background:#101827ed;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:8px;padding:8px;box-sizing:border-box;text-align:center;color:#fff4d9;font:bold 16px monospace';
 const title=document.createElement('strong');title.textContent='INSTANT REPLAY · '+clip.label;
 const scoreline=document.createElement('div');scoreline.className='replay-scoreboard';scoreline.textContent=replayScoreText(clip,0);scoreline.style.cssText='font:bold 15px monospace;color:#ffe29a;white-space:nowrap';
 const screen=document.createElement('canvas');screen.width=320;screen.height=180;screen.style.cssText='width:min(94vw,720px,calc((100vh - 134px)*1.77778));width:min(94vw,720px,calc((100dvh - 134px)*1.77778));height:auto;aspect-ratio:16/9;flex:none;image-rendering:pixelated';
 const g=screen.getContext('2d');const close=document.createElement('button');close.textContent='CLOSE REPLAY';close.setAttribute('aria-label','Skip replay immediately');close.style.cssText='min-height:44px;padding:0 14px;flex:none;';let raf=0;
 function finish(){
  if(replayPanel!==panel)return;
  cancelAnimationFrame(raf);panel.remove();replayPanel=null;paused=previousPause;
  // A replay pauses live play already; honor interruption once the replay closes.
  const interrupted=replayInterrupted;replayInterrupted=false;if(interrupted)manualPause(true);
 }
 close.onclick=finish;panel.append(title,scoreline,screen,close);document.body.appendChild(panel);
 const start=performance.now();function frame(t){const playback=replayPlayback(clip,t-start);g.drawImage(clip.frames[playback.index],0,0);scoreline.textContent=replayScoreText(clip,playback.index);if(!playback.done)raf=requestAnimationFrame(frame);else finish();}g.drawImage(clip.frames[0],0,0);raf=requestAnimationFrame(frame);
}
let crowdReactionStrength=0,crowdRunSide=null,crowdRunPoints=0;
function scoringRun(previousSide,previousPoints,side,points){return {side,points:previousSide===side?previousPoints+points:points};}
function crowdReaction(kind,host,run=0){
 const strength=kind==='blk'?.065:kind==='stl'?.055:kind==='score'?Math.min(.09,.025+Math.max(0,run-4)*.007):0;
 return {strength:strength*(host?1:.45),duration:kind==='score'&&run>=6?2800:kind==='blk'?2000:1500};
}
function reactCrowd(side,kind,points=0){
 if(!running||practiceMode||!activeSeasonFixture)return;
 if(kind==='blk'||kind==='stl')reactBench(side);
 if(kind==='score'){const next=scoringRun(crowdRunSide,crowdRunPoints,side,points);crowdRunSide=next.side;crowdRunPoints=next.points;}
 const host=side==='home'?crowdHome:!crowdHome,r=crowdReaction(kind,host,crowdRunPoints),now=performance.now();
 crowdReactionStrength=Math.max(now<crowdSurgeUntil?crowdReactionStrength:0,r.strength);crowdSurgeUntil=Math.max(now+r.duration,crowdSurgeUntil);
}
function crowdIntensity(fans,home,playoff,close,surge){
 return Math.min(.22,.025+Math.max(0,Math.min(1,fans))*.045+(home?.035:0)+(playoff?.04:0)+(close?.025:0)+(typeof surge==='number'?Math.max(0,surge):surge?.05:0));
}
function venueFanSupport(fixture){
 const host=fixture&&seasonTeamByCode[fixture.home];
 return host?franchiseMetrics(host).fans/100:0;
}
function startCrowd(){
 stopCrowd();if(practiceMode||!activeSeasonFixture||gameSettings.sfxVolume<=0||!ensureAudio())return;
 crowdFanLevel=venueFanSupport(activeSeasonFixture);crowdHome=activeSeasonFixture.home===homeTeam.short;crowdPlayoff=!!activeSeasonFixture.playoffKey;
 try{const buffer=audioContext.createBuffer(1,audioContext.sampleRate*2,audioContext.sampleRate),data=buffer.getChannelData(0);let noise=0;
 for(let i=0;i<data.length;i++){noise=.88*noise+.12*(Math.random()*2-1);data[i]=noise*2.5;}
 const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
 source.buffer=buffer;source.loop=true;filter.type='bandpass';filter.frequency.value=650;filter.Q.value=.5;gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(sfxBus);source.start();
 crowdSource=source;crowdGain=gain;crowdLastUpdate=-Infinity;
 }catch(e){console.warn('Crowd audio unavailable',e);}
}
function stopCrowd(){if(crowdSource){try{crowdSource.stop();crowdSource.disconnect();crowdGain?.disconnect();}catch{}}crowdSource=null;crowdGain=null;}
function updateCrowd(now){
 if(!running||practiceMode){if(crowdSource)stopCrowd();return;}
 if(!crowdGain||now-crowdLastUpdate<200)return;crowdLastUpdate=now;
 const close=Math.abs(homeScore-awayScore)<=5&&currentQuarter>=4;
 const intensity=crowdIntensity(crowdFanLevel,crowdHome,crowdPlayoff,close,now<crowdSurgeUntil?crowdReactionStrength:0);
 crowdGain.gain.setTargetAtTime(paused?.012:intensity,audioContext.currentTime,.15);
}
function celebrateScoring(shooter,move,buzzer,impressive){
 if(!shooter)return;
 reactCrowd(shooter.side,'score',ball.points||2);
 if(practiceMode)return;
 const clutchLead=isLateWinningShot(shooter.side,ball.points||2,currentQuarter,remaining,homeScore,awayScore);
 if(buzzer||move==='dunk'||clutchLead)reactBench(shooter.side);
 if(buzzer||move==='dunk'){
  shooter.celebrationKind=buzzer?'buzzer':'dunk';shooter.celebrationUntil=performance.now()+1200;
  showMoment('play-celebration',buzzer?'★ BUZZER-BEATER! · '+shooter.name:'⚡ DUNK! · '+shooter.name,1800);
 }
 const kind=highlightKind(move,buzzer?0:1,impressive);
 if(kind)offerReplay(kind,replayScoreSnapshot(shooter.side,ball.points||2));
}
function resetMatchPresentation(){
 winningReplay=null;recentReplayFrames=[];replayOffer=null;replayLastSample=-Infinity;freeThrowDisplaySide=null;for(const p of home.concat(away,benchPlayers,opponentBench)){delete p.visualGait;delete p.contactReaction;delete p.looseAnimation;delete p.benchReactUntil;}crowdSurgeUntil=0;crowdReactionStrength=0;crowdRunSide=null;crowdRunPoints=0;
 document.getElementById('highlight-replay')?.remove();document.getElementById('play-celebration')?.remove();document.getElementById('shot-quality')?.remove();document.getElementById('free-throw-feedback')?.remove();
}
function isSidewaysDefense(dx,dy,faceX,faceY){
 if(Math.hypot(dx,dy)<.05)return false;
 if(Math.hypot(faceX,faceY)<.05)return Math.abs(dy)>=Math.abs(dx);
 return Math.abs(dx*faceY-dy*faceX)>=Math.abs(dx*faceX+dy*faceY);
}
function movementPose(moving,defending,sprint,hasBall,sideways=true){
 return moving?(defending&&sideways?'slide':sprint?'sprint':'run'):hasBall?'dribble':'idle';
}
function sprintBodyLean(p,pose){
 if(pose!=='sprint')return 0;
 const dx=p.x-(p.animationStartX??p.x),dy=p.y-(p.animationStartY??p.y);
 // Positive rotation leans toward the right; vertical movement is foreshortened in the court view.
 if(Math.hypot(dx,dy)<.05)return 0;
 return Math.abs(dx)>=Math.abs(dy)*.3?Math.sign(dx)*.26:Math.sign(dy)*.09;
}
function smoothSpriteDirection(p,now){
 const was=p.visualMotion||{x:p.x,y:p.y,angle:0,at:now},dx=p.x-was.x,dy=p.y-was.y;
 const target=Math.abs(dx)+Math.abs(dy)>.05?clamp(dx*.035,-.16,.16):0;
 const t=clamp((now-was.at)/110,0,1);p.visualMotion={x:p.x,y:p.y,at:now,angle:was.angle+(target-was.angle)*t};
 return p.visualMotion.angle;
}
function looseBallPose(p,ballState,dt){
 if(ballState.owner||ballState.flight>0||ballState.z>12||!p.movingThisFrame||dt<=0||knockedDown(p))return null;
 const dx=p.x-(p.animationStartX??p.x),dy=p.y-(p.animationStartY??p.y),tx=ballState.x-p.x,ty=ballState.y-p.y,range=Math.hypot(tx,ty);
 if(range>48||dx*tx+dy*ty<=0)return null;return range<=34&&Math.hypot(dx,dy)/dt>=120?'dive':'reach';
}
function updateLooseBallAnimations(dt,now=performance.now()){
 if(inbound||ball.owner||ball.flight>0)return;for(const p of home.concat(away).filter(eligibleOnCourt)){const pose=looseBallPose(p,ball,dt);if(!pose||p.looseAnimation?.until>now||p.actionUntil>now)continue;p.looseAnimation={pose,until:now+(pose==='dive'?350:180),sign:Math.sign(ball.x-p.x)||1};}
}
function updateVisualGait(p,sprinting,moving,now){
 const old=p.visualGait||{blend:0,phase:0,at:now},dt=clamp(now-old.at,0,200),target=sprinting&&moving?1:0;
 const delta=clamp(target-old.blend,-dt/200,dt/200),blend=clamp(old.blend+delta,0,1);
 const phase=(old.phase+(moving?dt/(420-160*(old.blend+blend)/2):0))%1;
 return p.visualGait={blend,phase,at:now};
}
function drawPlayer(p,reduced=reducedMotionEnabled()){
 if(running&&!eligibleOnCourt(p))return;
 const moving=!!p.movingThisFrame,hasBall=ball.owner===p,celebrating=p.celebrationUntil>performance.now(),action=p.actionUntil&&p.actionUntil>performance.now()?p.action:celebrating&&!reduced?'jump':null;
 const dx=p.x-(p.animationStartX??p.x),dy=p.y-(p.animationStartY??p.y),sideways=isSidewaysDefense(dx,dy,ball.x-p.x,ball.y-p.y);
 const now=performance.now(),reaction=running&&!paused?activeContactReaction(p,now):null,loose=!action&&!reaction&&p.looseAnimation?.until>now?p.looseAnimation:null;
 const basePose=action==='shoot'||action==='layup'||action==='contactLayup'?'shoot':action==='block'?'block':action==='jump'||action==='dunk'||action==='contactDunk'?'jump':movementPose(moving,p.side!==possession,p===controlled?Math.hypot(move.x,move.y)>.9:(Math.hypot(p.passVx||0,p.passVy||0)>130),hasBall,sideways);
 const gait=updateVisualGait(p,basePose==='sprint',basePose==='sprint'||basePose==='run',now),pose=reaction&&(!action||reaction.level==='knockdown')?reaction.level:loose?loose.pose:['run','sprint'].includes(basePose)?'gait':basePose;
 const frame=pose==='gait'?Math.floor(gait.phase*8):reaction?Math.floor((now-reaction.start)/80)%4:pose==='slide'?Math.floor(performance.now()/125)%4:pose==='sprint'?Math.floor(performance.now()/65)%4:pose==='run'?Math.floor(performance.now()/105)%4:pose==='dribble'?Math.floor(performance.now()/145)%4:pose==='idle'?(reduced?0:Math.floor(performance.now()/420)%2):Math.floor(performance.now()/95)%3;
 const visual=gameSettings.colorblind?{...p,color:p.side==='home'?'#0072B2':'#E69F00',dark:p.side==='home'?'#D6EAF8':'#493400'}:p;const sprite=pixelSprite(visual,pose,frame,pose==='gait'?Math.round(gait.blend*4):0).canvas;
 ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.fillStyle='#39291f55';ctx.fillRect(-12,13,24,4);ctx.imageSmoothingEnabled=false;
 const lift=pose==='slide'?-4:defensiveStance(p)&&!action?-3:action==='contactDunk'?15:action==='contactLayup'?7:action==='dunk'?18:action==='layup'?9:(pose==='jump'||pose==='block')?Math.abs(Math.sin(performance.now()/85))*7:pose==='shoot'?Math.abs(Math.sin(performance.now()/100))*4:0;
 const direction=smoothSpriteDirection(p,now);if(!action&&moving)ctx.rotate(direction+(pose==='gait'?sprintBodyLean(p,'sprint')*gait.blend:0));if(reaction&&pose===reaction.level){const progress=clamp((now-reaction.start)/(reaction.until-reaction.start),0,1);ctx.rotate(reaction.sign*(pose==='knockdown'?Math.min(1,progress*5,(1-progress)*5)*1.5:Math.sin(progress*Math.PI)*(pose==='stumble'?.42:.16)));}if(pose==='dive')ctx.rotate(loose.sign*1.15);if(pose==='reach')ctx.rotate(loose.sign*.28);if(action==='contactDunk'||action==='contactLayup')ctx.rotate(.12*Math.sin(performance.now()/70));ctx.drawImage(sprite,-18,pose==='knockdown'||pose==='dive'?-21:-42-lift,36,48);if(celebrating){ctx.fillStyle=p.celebrationKind==='buzzer'?'#ffe36b':'#ff914d';ctx.font='bold 14px monospace';ctx.textAlign='center';ctx.fillText(p.celebrationKind==='buzzer'?'★':'⚡',0,-50-lift);}
 if(gameSettings.colorblind){ctx.strokeStyle=p.side==='home'?'#0072B2':'#E69F00';ctx.lineWidth=3;ctx.beginPath();if(p.side==='home')ctx.arc(0,17,8,0,Math.PI*2);else{ctx.moveTo(0,8);ctx.lineTo(9,24);ctx.lineTo(-9,24);ctx.closePath();}ctx.strokeStyle='#15202b';ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle=p.side==='home'?'#0072B2':'#E69F00';ctx.lineWidth=3;ctx.stroke();}
 if(p===controlled){const label=p.name;ctx.font='bold 13px monospace';ctx.textAlign='center';const w=ctx.measureText(label).width+8;ctx.fillStyle='#142323e8';ctx.fillRect(-w/2,-66-lift,w,17);ctx.fillStyle='#fff';ctx.fillText(label,0,-53-lift);ctx.strokeStyle='#fff4a6';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-5,22,27,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
function drawPixelBall(reduced=reducedMotionEnabled()){
 const bob=ball.owner&&!reduced?Math.abs(Math.sin(performance.now()/115))*3:0;const size=12;
 ctx.save();ctx.translate(Math.round(ball.x),Math.round(ball.y-ball.z-bob));if(!reduced)ctx.rotate(Math.floor(performance.now()/85)%4*Math.PI/2);ctx.fillStyle='#a94e24';ctx.fillRect(-6,-6,12,12);ctx.fillStyle='#f6bd73';ctx.fillRect(-5,-6,10,2);ctx.fillRect(-5,4,10,2);ctx.fillRect(-1,-6,2,12);ctx.fillRect(-6,-1,12,2);ctx.fillStyle='#6b321d';ctx.fillRect(-4,-4,2,2);ctx.fillRect(3,2,2,2);ctx.restore();
}
function reactBench(side,now=performance.now()){for(const p of side==='home'?benchPlayers:opponentBench)p.benchReactUntil=now+900;}
function benchSpriteLayout(count,side){return Array.from({length:count},(_,i)=>({x:(side==='home'?375:585)+(i-(count-1)/2)*25,y:522}));}
function drawReserveBenches(now=performance.now(),reduced=reducedMotionEnabled()){
 if(!running||practiceMode)return;for(const [side,reserves] of [['home',benchPlayers],['away',opponentBench]]){const players=reserves.filter(p=>p.name).slice(0,5),spots=benchSpriteLayout(players.length,side);if(!players.length)continue;const visualTeam=side==='home'?homeTeam:awayTeam;ctx.fillStyle='#293444';ctx.fillRect(spots[0].x-13,516,players.length*25,9);players.forEach((p,i)=>{const excited=p.benchReactUntil>now,sprite=pixelSprite({...p,color:gameSettings.colorblind?(side==='home'?'#0072B2':'#E69F00'):visualTeam.primary},excited?'jump':'idle',excited&&!reduced?Math.floor(now/90)%3:0).canvas;ctx.drawImage(sprite,spots[i].x-9,spots[i].y-(excited?27+(reduced?0:Math.abs(Math.sin(now/90))*4):21),18,excited?26:20);});}
}
function render(){
  const reduced=reducedMotionEnabled();ctx.save();ctx.clearRect(0,0,W,H);drawCourt();drawFranchiseCourtBrand();if(!customCourtReady)drawHoops();drawReserveBenches(performance.now(),reduced);
  // Offseason releases can leave vacant lineup slots until the roster is filled.
  [...home,...away].filter(p=>p.name).sort((a,b)=>a.y-b.y).forEach(p=>drawPlayer(p,reduced));
  drawPixelBall(reduced);
  ctx.restore();
}
function loop(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;update(dt);render();captureReplayFrame(t);updateReplayButton();updatePossessionIndicator();updateCrowd(t);syncManualPauseButton();requestAnimationFrame(loop);}
requestAnimationFrame(loop);

function setInGameMenu(active){
  document.body.classList.toggle('in-game',active);
  if(active){document.querySelectorAll('#franchise-panel.open,#coach-panel.open,#manage-panel.open,#season-panel.open,#bench-panel.open').forEach(panel=>panel.classList.remove('open'));}
  else{const panel=document.getElementById('bench-panel');if(panel)panel.classList.remove('open');}
}

function openJumpBall(){paused=true;controls.reset();controls.setActionsVisible(false);const h=home.find(p=>p.position==='C')||home[4],v=away.find(p=>p.position==='C')||away[4];const panel=document.createElement('div');panel.style.cssText='position:fixed;inset:0;z-index:99999;background:#101827;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:monospace';const title=document.createElement('h2');title.textContent='JUMP BALL';const names=document.createElement('div');names.textContent=h.name+' VS '+v.name;const meter=document.createElement('div');meter.style.cssText='position:relative;width:min(80vw,360px);height:24px;background:#374151;border-radius:6px';const zone=document.createElement('div');zone.style.cssText='position:absolute;left:40%;width:20%;height:100%;background:#45b879';const marker=document.createElement('div');marker.style.cssText='position:absolute;width:4px;height:100%;background:white';meter.append(zone,marker);const button=document.createElement('button');button.textContent='JUMP';button.style.cssText='padding:18px 48px;font-size:22px;touch-action:manipulation';panel.append(title,names,meter,button);document.body.appendChild(panel);const start=performance.now();let pos=0,done=false;function animate(now){if(done)return;pos=1-Math.abs(((now-start)/800)%2-1);marker.style.left=(pos*100)+'%';requestAnimationFrame(animate);}requestAnimationFrame(animate);button.onclick=()=>{if(done)return;done=true;const timing=1-Math.min(1,Math.abs(pos-.5)*2);const chance=clamp(.25+timing*.5+((h.stats.height??78)-(v.stats.height??78))*.035+((h.stats.vertical??75)-(v.stats.vertical??75))*.008,.05,.95);const side=Math.random()<chance?'home':'away';panel.remove();givePossession(side,teamFor(side).find(p=>p.position==='PG')||teamFor(side)[0]);paused=false;controls.setActionsVisible(true);setMessage(side==='home'?'TIP WON!':'OPPONENT WINS TIP');};}
document.getElementById('start-btn').addEventListener('click',()=>{if(running||managerCareer.retired)return;
  if(!practiceMode&&!activeSeasonFixture){setMessage('Choose a career fixture first.');return;}
  if(!practiceMode&&!prepareHealthyLineup()){openTipOffRoster();return;}
  if(practiceMode&&!prepareContractedLineup()){setMessage('NOT ENOUGH CONTRACTED PLAYERS');return;}
  if(!practiceMode&&!saveCareer()){alert('Career save failed. Game not started.');return;}quarterBreak=false;
  matchDifficulty=adaptiveMatchDifficulty(gameSettings.difficulty,managerData.adaptiveResults||[],gameSettings.adaptiveDifficulty&&!practiceMode);matchJersey=gameSettings.jersey;resetOpponentStrategy();refreshHomeCourtBonus();applyMatchJerseys();document.getElementById('pregame-jersey')?.remove();
  away.concat(opponentBench).forEach((p,i)=>{const keys=['strength','finishing','shooting','passing','rebounding','defense','speed','vertical','dribbling','stealing','blocking','freeThrow','threePoint','midrange'];p.baseDifficultyRatings??={};keys.forEach((key,j)=>{if(!Number.isFinite(p.stats[key]))return;if(!(key in p.baseDifficultyRatings))p.baseDifficultyRatings[key]=p.stats[key];p.stats[key]=Math.min(99,p.baseDifficultyRatings[key]+(matchDifficulty==='hard'&&!isEmergencyReplacement(p.name)?3+(i+j)%3:0));});});usedPlaysThisPossession.clear();forcedSubPlayer=null;offeredPlayKey='';activeCustomPlay=null;queuedCustomPlay=null;lastAssistPass=null;home.concat(benchPlayers,away,opponentBench).forEach(p=>{p.gameBox={pts:0,reb:0,ast:0,started:home.includes(p)||away.includes(p)};p.recentFieldGoals=[];p.stats.minutesPlayed=0;});teamFouls={home:0,away:0};homeScore=0;awayScore=0;timeoutsRemaining=2;ui.timeout.textContent='TIMEOUT · 2';ui.timeout.disabled=false;elapsed=0;currentQuarter=1;remaining=gameSettings.quarterLength*60;inbound=null;shotClock=24;shotClockShotInFlight=false;ui.shotClock.textContent='24';ui.shotClock.classList.remove('urgent');ui.period.textContent='Q1';home.forEach(p=>{p.stats.minutesPlayed=0;p.stats.lastDevelopment='';});ui.home.textContent='0';ui.away.textContent='0';ui.clock.textContent=gameSettings.quarterLength+':00';
  home.forEach((p,i)=>{p.x=homeSpots[i][0];p.y=homeSpots[i][1];});
  away.forEach((p,i)=>{p.x=awaySpots[i][0];p.y=awaySpots[i][1];});
  controlled=home[0];move={x:0,y:0};aiTimer=1.5;stealCooldown=0;
  resetBackcourt('home');injuryStopPlayer=null;resetRecordAlerts();resetMatchPresentation();givePossession('home',controlled);running=true;paused=false;startMusic();startCrowd();setInGameMenu(true);controls.setActionsVisible(true);const statsPanel=document.getElementById('player-stats');if(statsPanel)statsPanel.style.display='none';
  ui.overlay.classList.add('hidden');ui.overlay.classList.remove('pregame-ready');document.getElementById('pregame-back-btn').hidden=true;ui.pause.classList.add('hidden');if(practiceMode){installPracticeControls();resetPracticeDrill();}else{setMessage('TIP OFF!');openJumpBall();}
});
document.getElementById('pregame-back-btn').addEventListener('click',()=>{document.getElementById('pregame-jersey')?.remove();activeSeasonFixture=null;ui.overlay.classList.add('hidden');ui.overlay.classList.remove('pregame-ready');document.getElementById('pregame-back-btn').hidden=true;document.getElementById('career-home').hidden=false;document.querySelector('.manager-start-panel small').hidden=false;seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');seasonActionBar.classList.add('visible');});
document.getElementById('timeout-btn').addEventListener('click',()=>{if(!running||paused||!inbound||timeoutsRemaining<=0)return;timeoutsRemaining--;reassessOpponentAtBreak('timeout');defensePicker.value=managerData.defensiveScheme||'Man-to-man';home.concat(benchPlayers,away,opponentBench).forEach(p=>p.stats.stamina=Math.min(100,p.stats.stamina+10));paused=true;refreshBreakStats();controls.setActionsVisible(false);document.getElementById('timeout-title').textContent='TIMEOUT';document.getElementById('timeout-message').textContent=timeoutsRemaining+' TIMEOUT'+(timeoutsRemaining===1?'':'S')+' REMAINING';ui.pause.classList.remove('hidden');ui.timeout.textContent=timeoutsRemaining>0?'TIMEOUT · '+timeoutsRemaining:'NO TIMEOUTS';ui.timeout.disabled=timeoutsRemaining<=0;});
const breakStats=document.createElement('div');breakStats.className='rh-break-stats';breakStats.style.cssText='max-height:30vh;overflow:auto;text-align:left;font-size:12px';document.getElementById('resume-btn').before(breakStats);
function refreshBreakStats(){refreshOffense();breakStats.replaceChildren();const score=document.createElement('p');score.textContent=homeTeam.name+' '+homeScore+' – '+awayScore+' '+awayTeam.name;breakStats.append(score);
 if(quarterBreak){
  breakStats.style.cssText='text-align:left;font-size:12px;display:grid;gap:6px;margin-bottom:12px';
  const heading=document.createElement('strong');heading.textContent='POINT LEADERS';breakStats.append(heading);
  [[homeTeam,home.concat(benchPlayers)],[awayTeam,away.concat(opponentBench)]].forEach(([franchise,players])=>{
   const leader=players.reduce((best,p)=>!best||gameStat(p).pts>gameStat(best).pts?p:best,null);
   const row=document.createElement('div');
   row.textContent=franchise.name+' · '+(leader&&gameStat(leader).pts>0?leader.name+' · '+gameStat(leader).pts+' PTS':'No points yet');
   breakStats.append(row);
  });
  return;
 }
 breakStats.style.cssText='max-height:30vh;overflow:auto;text-align:left;font-size:12px';
 [home.concat(benchPlayers),away.concat(opponentBench)].forEach((team,i)=>{const totals=team.reduce((a,p)=>{const b=gameStat(p);return {pts:a.pts+b.pts,reb:a.reb+b.reb,ast:a.ast+b.ast};},{pts:0,reb:0,ast:0});const h=document.createElement('strong');h.textContent=(i?awayTeam.name:homeTeam.name)+' · '+totals.pts+' PTS · '+totals.reb+' REB · '+totals.ast+' AST';breakStats.append(h);team.forEach(p=>{const b=gameStat(p),row=document.createElement('div');row.textContent=p.name+' · '+b.pts+' PTS · '+b.reb+' REB · '+b.ast+' AST · '+(b.fouls||0)+' PF'+(!i?' · '+Math.round(p.stats.stamina)+'% stamina · '+(p.stats.minutesPlayed||0).toFixed(1)+' MIN':'');breakStats.append(row);});});}
const breakSub=document.createElement('button');breakSub.className='rh-break-sub';breakSub.textContent='SUBSTITUTIONS';breakSub.onclick=()=>{renderBenchPanel();benchPanel.style.zIndex='10000';benchPanel.classList.add('open');};document.getElementById('resume-btn').before(breakSub);
function offenseSelect(label,key,values){const el=document.createElement('select');el.setAttribute('aria-label',label);values.forEach(v=>el.add(new Option(v,v)));el.value=managerData[key]||values[0];el.onchange=()=>{managerData[key]=el.value;saveCareer();};document.getElementById('resume-btn').before(el);return el;}
const offensePicker=offenseSelect('Offensive tactic','offensiveScheme',['Balanced','Inside scoring','Perimeter shooting','Pick-and-roll','Isolation','Post-up','Fast breaks']);
const pacePicker=offenseSelect('Offensive pace','offensivePace',['Normal','Slow','Fast']);
const scorerPicker=offenseSelect('Preferred scorer','preferredScorer',['No preference']);
function refreshOffense(){offensePicker.value=managerData.offensiveScheme||'Balanced';pacePicker.value=managerData.offensivePace||'Normal';scorerPicker.replaceChildren(new Option('No preferred scorer','No preference'));home.concat(benchPlayers).forEach(p=>scorerPicker.add(new Option(p.name,p.name)));scorerPicker.value=managerData.preferredScorer||'No preference';}
const defensePicker=document.createElement('select');defensePicker.setAttribute('aria-label','Defensive tactics');['Man-to-man','Full-court press','Trap defense'].forEach(v=>defensePicker.add(new Option(v,v)));defensePicker.onchange=()=>{managerData.defensiveScheme=defensePicker.value;saveCareer();};document.getElementById('resume-btn').before(defensePicker);
function tacticalSnapshot(){return {offensiveScheme:managerData.offensiveScheme||'Balanced',offensivePace:managerData.offensivePace||'Normal',defensiveScheme:managerData.defensiveScheme||'Man-to-man',preferredScorer:managerData.preferredScorer||'No preference'};}
function validatedTacticalPreset(p,roster){
 if(!p)return null;
 return {offensiveScheme:['Balanced','Inside scoring','Perimeter shooting','Pick-and-roll','Isolation','Post-up','Fast breaks'].includes(p.offensiveScheme)?p.offensiveScheme:'Balanced',offensivePace:['Normal','Slow','Fast'].includes(p.offensivePace)?p.offensivePace:'Normal',defensiveScheme:['Man-to-man','Full-court press','Trap defense'].includes(p.defensiveScheme)?p.defensiveScheme:'Man-to-man',preferredScorer:roster.includes(p.preferredScorer)?p.preferredScorer:'No preference'};
}
const presetPanel=document.createElement('section');presetPanel.className='rh-break-presets';presetPanel.style.cssText='display:flex;flex-wrap:wrap;gap:5px;align-items:center';presetPanel.append(document.createTextNode('TACTICAL PRESETS '));
for(let i=0;i<3;i++){
 const load=document.createElement('button'),save=document.createElement('button');load.textContent='LOAD '+(i+1);save.textContent='SAVE '+(i+1);
 load.onclick=()=>{if(!running||!paused)return;const p=validatedTacticalPreset(managerData.tacticalPresets?.[i],homeTeam.roster);if(!p){setMessage('PRESET EMPTY');return;}Object.assign(managerData,p);refreshOffense();defensePicker.value=p.defensiveScheme;setMessage('TACTICS '+(i+1)+' LOADED');saveCareer();};
 save.onclick=()=>{if(!running||!paused)return;const slots=managerData.tacticalPresets||(managerData.tacticalPresets=[null,null,null]);slots[i]=tacticalSnapshot();saveCareer();save.textContent='SAVED '+(i+1);};
 presetPanel.append(load,save);
}
document.getElementById('resume-btn').before(presetPanel);
const designerButton=document.createElement('button');designerButton.className='rh-break-designer';designerButton.textContent='DRAW UP PLAY';designerButton.onclick=openPlayDesigner;document.getElementById('resume-btn').before(designerButton);
let quarterBreak=false;
let doubleTeamActive=false;
const doubleTeamButton=document.createElement('button');doubleTeamButton.textContent='DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed','false');doubleTeamButton.style.cssText='position:fixed;right:12px;top:140px;z-index:30;display:none';document.body.append(doubleTeamButton);
const intentionalFoulButton=document.createElement('button');intentionalFoulButton.textContent='FOUL';intentionalFoulButton.setAttribute('aria-label','Intentional foul');intentionalFoulButton.style.cssText='position:fixed;right:12px;top:184px;z-index:30;display:none';intentionalFoulButton.onclick=requestIntentionalFoul;document.body.appendChild(intentionalFoulButton);
doubleTeamButton.onclick=()=>{if(!running||paused||inbound||possession!=='away')return;doubleTeamActive=!doubleTeamActive;doubleTeamButton.textContent=doubleTeamActive?'RELEASE DOUBLE':'DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed',String(doubleTeamActive));};
let calledScreen=null;
const pickRollButton=document.createElement('button');pickRollButton.textContent='PICK & ROLL';pickRollButton.style.cssText='position:fixed;left:8px;top:17%;z-index:31;display:none;touch-action:manipulation;font-size:12px;padding:8px';document.body.append(pickRollButton);pickRollButton.addEventListener('pointerdown',e=>e.stopPropagation());pickRollButton.onclick=()=>{const carrier=ball.owner;if(!running||paused||inbound||carrier?.side!=='home')return;const screener=home.find(p=>p.position==='C'&&p!==carrier)||home.find(p=>p.position==='PF'&&p!==carrier);if(!screener)return;activeCustomPlay=null;queuedCustomPlay=null;calledScreen={screener,time:0,setTime:0,roll:false};usePlayProficiency({name:'Pick & Roll'});setMessage('PICK & ROLL');};
const runPlayButton=document.createElement('div');runPlayButton.style.cssText='position:fixed;left:8px;top:25%;z-index:30;display:none;flex-direction:column;gap:6px;max-width:120px;touch-action:manipulation';document.body.append(runPlayButton);
let offeredPlayKey='';
function updatePlayCards(){const pg=home.find(p=>p.position==='PG')||home[0];const visible=running&&!paused&&!inbound&&ball.owner===pg&&pg.x<610&&!activeCustomPlay&&!queuedCustomPlay&&!calledScreen;runPlayButton.style.display=visible?'flex':'none';if(!visible){if(possession!=='home'||inbound)offeredPlayKey='';return;}if(offeredPlayKey)return;offeredPlayKey='shown';const idx=pos=>{const i=home.findIndex(p=>p.position===pos);return i<0?['PG','SG','SF','PF','C'].indexOf(pos):i;};const make=(name,roles,routes)=>{const paths=home.map(()=>[]);routes.forEach(([pos,path])=>{paths[idx(pos)]=path.map(([x,y])=>({x,y}));});return {name,roles,paths};};const built=[make('Pick & Roll','PG + C',[['C',[[pg.x+35,pg.y+25],[790,270]]],['SG',[[700,95]]],['SF',[[700,445]]],['PF',[[620,390]]]]),make('Wing Cut','PG + SG',[['SG',[[650,100],[810,240]]],['C',[[740,350]]],['SF',[[650,440]]],['PF',[[590,330]]]]),make('Post Entry','PG + PF',[['PF',[[760,320],[820,300]]],['C',[[740,180]]],['SG',[[650,90]]],['SF',[[650,450]]]])];const saved=customPlayLibrary().filter(p=>p.paths&&p.paths.some((path,i)=>i!==idx('PG')&&path.length));const pool=[...saved,...built];const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};const favorites=shuffle(pool.filter(p=>(managerData.favoritePlays||[]).includes(p.name))).slice(0,2);const others=shuffle(pool.filter(p=>!favorites.some(f=>f.name===p.name)&&!(managerData.favoritePlays||[]).includes(p.name)));const offers=[...favorites,...others,...shuffle(pool.filter(p=>!favorites.includes(p)&&!others.includes(p)))].filter((p,i,a)=>a.findIndex(q=>q.name===p.name)===i).slice(0,3);runPlayButton.replaceChildren();offers.forEach(p=>{const button=document.createElement('button');button.style.cssText='background:#18283b;color:white;border:1px solid #8da8c5;border-radius:7px;padding:9px 7px;font-size:12px;text-align:left;touch-action:manipulation';const name=document.createElement('strong');name.textContent=p.name+' · '+Math.round(playProficiency(p))+'%';const roles=document.createElement('small');roles.style.display='block';roles.textContent=p.roles||p.paths.map((path,i)=>path.length?home[i]?.position:null).filter(Boolean).join(' + ');const diagram=document.createElement('canvas');diagram.width=180;diagram.height=100;diagram.style.cssText='display:block;width:100%;height:auto;border-radius:3px';const g=diagram.getContext('2d');g.fillStyle='#24394a';g.fillRect(0,0,180,100);g.strokeStyle='#a8b6c3';g.lineWidth=1;g.strokeRect(2,2,176,96);g.strokeRect(138,31,40,38);g.beginPath();g.arc(166,50,5,0,Math.PI*2);g.stroke();const point=q=>({x:8+clamp((q.x-400)/500,0,1)*164,y:5+q.y/540*90});home.forEach((player,i)=>{const route=p.paths[i]||[],start=point(player);let prev=start;g.strokeStyle='#6ee78a';g.fillStyle='#6ee78a';g.lineWidth=1.8;route.forEach(q=>{const next=point(q),dx=next.x-prev.x,dy=next.y-prev.y;if(Math.hypot(dx,dy)>2){g.beginPath();g.moveTo(prev.x,prev.y);g.lineTo(next.x,next.y);g.stroke();const angle=Math.atan2(dy,dx);g.beginPath();g.moveTo(next.x,next.y);g.lineTo(next.x-6*Math.cos(angle-.5),next.y-6*Math.sin(angle-.5));g.lineTo(next.x-6*Math.cos(angle+.5),next.y-6*Math.sin(angle+.5));g.closePath();g.fill();}prev=next;});});home.forEach((player,i)=>{const q=point(player);g.fillStyle=player===pg?'#e8b75d':'#e5edf6';g.beginPath();g.arc(q.x,q.y,7,0,Math.PI*2);g.fill();g.fillStyle='#172334';g.font='bold 7px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(player.position||['PG','SG','SF','PF','C'][i],q.x,q.y);});button.setAttribute('aria-label',p.name);button.append(diagram,name);button.addEventListener('pointerdown',e=>e.stopPropagation());button.onclick=()=>{if(!running||paused||ball.owner!==pg)return;queuedCustomPlay=JSON.parse(JSON.stringify(p));runPlayButton.style.display='none';setMessage('PLAY: '+p.name.toUpperCase());};runPlayButton.append(button);});}

document.getElementById('resume-btn').addEventListener('click',()=>{const overtimeTip=quarterBreak&&currentQuarter>4;quarterBreak=false;benchPanel.classList.remove('open');benchPanel.style.zIndex='';paused=false;controls.setActionsVisible(!inbound||inbound.side==='home');ui.pause.classList.add('hidden');if(gameSettings.musicVolume>0)startMusic();if(overtimeTip)openJumpBall();});
ui.status.textContent='READY';


// MANUAL SIXTH-MAN SUBSTITUTIONS
const subStyle = document.createElement('style');
subStyle.textContent = `
  #bench-toggle{position:fixed;z-index:30;top:72px;right:12px;border:2px solid #f6e4bd;background:#182b2b;color:#fff4d9;padding:10px 15px;font:900 13px Arial,sans-serif;letter-spacing:1px;border-radius:8px;box-shadow:0 3px 0 #0c1718}
  #bench-panel{position:fixed;z-index:29;top:116px;right:12px;width:min(290px,calc(100vw - 24px));max-height:58vh;overflow:auto;background:#142323;color:#fff4d9;border:2px solid #e8c77b;border-radius:10px;padding:12px;box-shadow:0 8px 28px #0009;display:none;font:14px Arial,sans-serif}
  #bench-panel.open{display:block}
  #bench-panel h3{margin:0 0 8px;font-size:16px;letter-spacing:1px}
  #bench-panel .bench-status{padding:8px;background:#243b38;border-radius:6px;margin-bottom:10px;line-height:1.4}
  #bench-panel .sub-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #ffffff22}
  #bench-panel .sub-row small{display:block;color:#c5c9b7;margin-top:3px}
  #bench-panel button{background:#e8c77b;color:#172323;border:0;border-radius:6px;padding:7px 9px;font-weight:800}
  #bench-panel .close-bench{width:100%;margin-top:10px;background:#38504a;color:#fff4d9}
  @media(max-width:520px){#bench-toggle{top:66px;right:8px;padding:8px 11px}#bench-panel{top:108px;right:8px}}
`;
document.head.appendChild(subStyle);
const gameMenuStyle=document.createElement('style');
gameMenuStyle.textContent=`
  #bench-toggle{display:none}
  .in-game #bench-toggle{display:none!important}
   .in-game #timeout-btn{display:block!important}
   .timeout-btn{min-width:64px;padding:5px 8px;font-size:9px;font-weight:900;letter-spacing:.5px;border-color:#f4d9a4;background:#173d4b;color:#fff4d9}
   .timeout-btn:disabled{opacity:.45}
  .in-game #sound-toggle,.in-game #franchise-toggle,.in-game #franchise-panel,
  .in-game #coach-toggle,.in-game #coach-panel,.in-game #manage-toggle,.in-game #manage-panel,
  .in-game #season-toggle,.in-game #season-panel,.in-game #player-stats,.in-game #sound-toggle,.in-game #season-action-bar,.in-game #dashboard-settings-btn,.in-game #dashboard-front-office-btn,.in-game #dashboard-roster-btn,.in-game #dashboard-hall-btn,.in-game #dashboard-profile-btn{display:none!important}
`;
document.head.appendChild(gameMenuStyle);
const benchToggle = document.createElement('button');
benchToggle.id = 'bench-toggle';
benchToggle.type = 'button';
benchToggle.textContent = 'BENCH / SUBS';
benchToggle.setAttribute('aria-label','Open substitutions');
document.body.appendChild(benchToggle);
const benchPanel = document.createElement('section');
benchPanel.id = 'bench-panel';
benchPanel.setAttribute('aria-label','Team substitutions');
document.body.appendChild(benchPanel);

const lineupPositions = ['PG','SG','SF','PF','C'];
let benchPlayers = homeTeam.roster.slice(5).map((name,index)=>({
  ...home[0],x:0,y:0,homeX:0,homeY:0,number:franchiseJerseyNumber(homeTeam,name),name,position:'RESERVE',
  stats:createPlayerStats(5+index),hasBall:false
}));
let selectedSubSlot = 0;
let forcedSubPlayer = null;
function hasFouledOut(player){return (player.gameBox?.fouls||0)>=6;}
function teamPayroll(){return homeTeam.roster.reduce((sum,name)=>sum+playerSalary(name),0)+coaching.headCoach.salary+coaching.trainer.salary;}
function emergencySalaryException(){return homeTeam.roster.filter(n=>isEmergencyReplacement(n)&&!contractExpired(n)).reduce((sum,n)=>sum+playerSalary(n),0);}
function capChargedPayroll(){return teamPayroll()-emergencySalaryException();}
function rosterAvailability(player,matchActive=running){
 const stats=player?.stats||{},reasons=[],warnings=[];
 if(!player?.name)reasons.push('NO PLAYER ASSIGNED');
 else if(contractExpired(player.name))reasons.push('CONTRACT EXPIRED');
 if((stats.injuryDaysRemaining||0)>0)reasons.push('INJURED · '+stats.injuryDaysRemaining+'D');
 if(matchActive&&player&&hasFouledOut(player))reasons.push('FOULED OUT');
 if((stats.stamina??100)<=25)warnings.push('EXHAUSTED');
 if((stats.condition??100)<=30)warnings.push('LOW CONDITION');
 return {reasons,warnings};
}
function rosterAvailabilityText(player,matchActive=running){
 const {reasons,warnings}=rosterAvailability(player,matchActive);
 return (reasons.length?'UNAVAILABLE · '+reasons.join(' · '):'AVAILABLE')+(warnings.length?' · '+warnings.join(' · '):'');
}
function emergencyPlayerBadge(name){
 if(!isEmergencyReplacement(name))return null;
 const badge=document.createElement('span');badge.className='emergency-player-badge';badge.textContent='EMERGENCY';badge.style.cssText='display:inline-block;color:#ffe4a0;border:1px solid #e8b75d;border-radius:4px;padding:2px 5px;font:bold 10px monospace';return badge;
}
function appendEmergencyBadge(container,name){const badge=emergencyPlayerBadge(name);if(badge)container.appendChild(badge);}
function renderBenchPanel() {
  benchPanel.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='TEAM SUBSTITUTIONS';benchPanel.appendChild(heading);
  const status=document.createElement('div');status.className='bench-status';status.textContent='ELIGIBLE STARTERS: '+home.filter(p=>!rosterAvailability(p).reasons.length).length+'  |  RESERVES: '+benchPlayers.length;benchPanel.appendChild(status);
  home.forEach((player,index)=>{
    if(!player.name||contractExpired(player.name)){benchPanel.appendChild(managerCard(lineupPositions[index]+' · VACANT',player.name?player.name+' · '+rosterAvailabilityText(player):'No contracted starter assigned.'));return;}
    const row=document.createElement('div');row.className='sub-row';
    const info=document.createElement('div');const name=document.createElement('strong');name.textContent=player.name;
    const meta=document.createElement('small');meta.textContent=(contractExpired(player.name)?'CONTRACT EXPIRED · INELIGIBLE · ':'')+(running&&hasFouledOut(player)?'FOULED OUT · ':'')+lineupPositions[index]+' · #'+player.number+' · OVR '+playerProfileOverall(player.stats)+' · '+Math.round(player.stats.stamina??100)+'% STA'+(player.stats.injuryDaysRemaining>0?' · INJURED '+player.stats.injuryDaysRemaining+'D':'')+(selectedSubSlot===index?' · SELECTED':'');
    const availability=rosterAvailability(player);if(availability.reasons.length||availability.warnings.length){row.style.border='2px solid #e8b75d';meta.textContent+=' · '+rosterAvailabilityText(player);}info.append(name,meta);appendEmergencyBadge(info,player.name);const action=document.createElement('button');action.type='button';action.textContent=selectedSubSlot===index?'SELECTED':'SELECT SLOT';
    action.addEventListener('click',()=>{selectedSubSlot=index;renderBenchPanel();});row.append(info,action);benchPanel.appendChild(row);
  });
  if(!running){const auto=document.createElement('button');auto.textContent='AUTO LINEUP';auto.onclick=()=>{const score=(p,i)=>{const a=p.stats;return playerProfileOverall(a)+a.stamina*.2+([a.passing+a.speed,a.shooting+a.speed,a.shooting+a.defense,a.strength+a.rebounding,a.height+a.rebounding][i]||0)*.35;};for(let i=0;i<home.length;i++){let best=-1;benchPlayers.forEach((p,j)=>{if(!contractExpired(p.name)&&!p.stats.injuryDaysRemaining&&(best<0||score(p,i)>score(benchPlayers[best],i)))best=j;});if(best>=0&&(contractExpired(home[i].name)||home[i].stats.injuryDaysRemaining||score(benchPlayers[best],i)>score(home[i],i)))makeSubstitution(i,best);}renderBenchPanel();};benchPanel.appendChild(auto);}
  const reserveHeading=document.createElement('h3');reserveHeading.textContent='BENCH · '+benchPlayers.length+' PLAYERS';reserveHeading.style.marginTop='14px';benchPanel.appendChild(reserveHeading);
  benchPlayers.forEach((player,index)=>{
    const row=document.createElement('div');row.className='sub-row';const info=document.createElement('div');
    const name=document.createElement('strong');name.textContent=player.name;const meta=document.createElement('small');meta.textContent='RESERVE · #'+player.number+' · OVR '+playerProfileOverall(player.stats)+' · '+Math.round(player.stats.stamina??100)+'% STA'+(player.stats.injuryDaysRemaining>0?' · INJURED '+player.stats.injuryDaysRemaining+'D':'');
    const availability=rosterAvailability(player);if(availability.reasons.length||availability.warnings.length){row.style.border='2px solid #e8b75d';meta.textContent+=' · '+rosterAvailabilityText(player);}info.append(name,meta);appendEmergencyBadge(info,player.name);const action=document.createElement('button');action.type='button';const fouledOut=running&&hasFouledOut(player);action.textContent=contractExpired(player.name)?'CONTRACT EXPIRED':fouledOut?'FOULED OUT':player.stats.injuryDaysRemaining>0?'OUT':'SUB IN';action.disabled=contractExpired(player.name)||fouledOut||player.stats.injuryDaysRemaining>0;action.addEventListener('click',()=>makeSubstitution(selectedSubSlot,index));row.append(info,action);benchPanel.appendChild(row);
  });
  const close=document.createElement('button');close.type='button';close.className='close-bench';close.textContent='CLOSE';close.addEventListener('click',()=>{benchPanel.classList.remove('open');if(!running&&careerStarted)openDashboardView('roster');});benchPanel.appendChild(close);if(realMenuDOM()){const kids=Array.from(benchPanel.children),benchIndex=kids.indexOf(reserveHeading),start=document.createElement('div'),reserves=document.createElement('div');start.className=reserves.className='rh-sub-column';start.append(...kids.slice(2,benchIndex));reserves.append(...kids.slice(benchIndex,-1));const grid=document.createElement('div');grid.className='rh-sub-grid';grid.append(start,reserves);const stage=document.createElement('div');stage.className='rh-sub-stage';stage.appendChild(grid);benchPanel.replaceChildren(heading,status,stage,close);requestAnimationFrame(fitBenchGrid);}
}
function fitBenchGrid(){
 const stage=benchPanel.querySelector('.rh-sub-stage'),grid=stage?.querySelector('.rh-sub-grid');
 if(!grid||!stage.clientHeight)return;
 grid.style.transform='none';grid.style.transform='scale('+Math.min(1,stage.clientHeight/Math.max(1,grid.scrollHeight))+')';
}
if(typeof window.addEventListener==='function')window.addEventListener('resize',fitBenchGrid);
function makeSubstitution(slot,reserveIndex){if(managerCareer.retired)return;
  if(running&&!inbound&&!quarterBreak)return;
  if(slot<0||slot>=home.length||reserveIndex<0||reserveIndex>=benchPlayers.length)return;
  const outgoing=home[slot],incoming=benchPlayers[reserveIndex];if(contractExpired(incoming.name)){setMessage('CONTRACT EXPIRED · PLAYER INELIGIBLE');return;}positionRecord(outgoing);positionRecord(incoming);
  if(running&&hasFouledOut(incoming)){setMessage('PLAYER HAS FOULED OUT');return;}if(incoming.stats.injuryDaysRemaining>0){setMessage(incoming.name.toUpperCase()+' IS INJURED · '+incoming.stats.injuryDaysRemaining+' DAYS');return;}
  incoming.x=outgoing.x;incoming.y=outgoing.y;incoming.homeX=outgoing.homeX;incoming.homeY=outgoing.homeY;
  incoming.speed=outgoing.speed;incoming.side='home';Object.assign(incoming,jerseyPalette(homeTeam,matchJersey==='auto'?(activeSeasonFixture?.home===homeTeam.short?'home':'away'):matchJersey));incoming.hasBall=outgoing.hasBall;incoming.position=lineupPositions[slot];
  if(controlled===outgoing)controlled=incoming;
  if(inbound){for(const key of ['inbounder','target','defaultReceiver'])if(inbound[key]===outgoing)inbound[key]=incoming;}
  if(ball.owner===outgoing){ball.owner=incoming;ball.x=incoming.x;ball.y=incoming.y-18;}
  outgoing.x=0;outgoing.y=0;outgoing.homeX=0;outgoing.homeY=0;outgoing.hasBall=false;outgoing.position='RESERVE';
  benchPlayers[reserveIndex]=outgoing;home[slot]=incoming;
  [homeTeam.roster[slot],homeTeam.roster[5+reserveIndex]]=[homeTeam.roster[5+reserveIndex],homeTeam.roster[slot]];
  const statA=homeTeam.short+'-'+slot,statB=homeTeam.short+'-'+(5+reserveIndex);
  if(seasonState.playerStats[statA]&&seasonState.playerStats[statB])[seasonState.playerStats[statA],seasonState.playerStats[statB]]=[seasonState.playerStats[statB],seasonState.playerStats[statA]];
  saveCareer();
  setMessage(incoming.name.toUpperCase()+' CHECKS IN!');renderBenchPanel();renderManagementPanel();
}
benchToggle.addEventListener('click',() => {
  if(running&&!inbound&&!quarterBreak)return;
  renderBenchPanel();
  benchPanel.classList.toggle('open');
});

const franchiseStyle=document.createElement('style');franchiseStyle.textContent=`#franchise-toggle{position:fixed;top:72px;left:12px;z-index:31;border:2px solid #e8c77b;border-radius:8px;background:#142323;color:#fff4d9;padding:9px 12px;font-weight:900}#franchise-panel{display:none;position:fixed;top:112px;left:12px;z-index:32;width:min(310px,calc(100vw - 24px));max-height:65vh;overflow:auto;background:#142323;color:#fff4d9;border:2px solid #e8c77b;border-radius:10px;padding:12px;font:13px Arial,sans-serif}#franchise-panel.open{display:block}#franchise-panel label{display:block;margin:9px 0 4px;color:#e8c77b}#franchise-panel select,#franchise-panel button{width:100%;padding:9px;border-radius:6px;margin:4px 0;background:#e8c77b;color:#142323;font-weight:800;border:0}`;document.head.appendChild(franchiseStyle);
const franchiseToggle=document.createElement('button');franchiseToggle.id='franchise-toggle';franchiseToggle.textContent='CHOOSE TEAM';document.body.appendChild(franchiseToggle);
const franchisePanel=document.createElement('section');franchisePanel.id='franchise-panel';document.body.appendChild(franchisePanel);
function rebuildTeams(){lineup=getLineup(homeTeam);home=makeTeam(homeSpots,homeTeam.primary,homeTeam.secondary,'home',lineup.starters);away=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));benchPlayers=homeTeam.roster.slice(5).map((name,index)=>({...home[0],x:0,y:0,homeX:0,homeY:0,number:franchiseJerseyNumber(homeTeam,name),name,position:'RESERVE',stats:createPlayerStats(5+index),hasBall:false}));controlled=home[0];ball={x:controlled.x,y:controlled.y-18,z:0,owner:controlled,flight:0,start:null,end:null,shot:false,made:false,points:2,vx:0,vy:0,vz:0,bounces:0,lastShotSide:null,shooter:null,looseControlAssigned:false};possession='home';ui.homeName.textContent=(homeTeam.city+' '+homeTeam.name).toUpperCase();ui.awayName.textContent=(awayTeam.city+' '+awayTeam.name).toUpperCase();const m=document.querySelector('.matchup');if(m)m.innerHTML='<span>'+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'</span><b>VS</b><span>'+awayTeam.city.toUpperCase()+' '+awayTeam.name.toUpperCase()+'</span>';}
function rebuildOpponent(){away=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));ui.awayName.textContent=(awayTeam.city+' '+awayTeam.name).toUpperCase();const m=document.querySelector('.matchup');if(m)m.innerHTML='<span>'+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'</span><b>VS</b><span>'+awayTeam.city.toUpperCase()+' '+awayTeam.name.toUpperCase()+'</span>'; }
function legacyFranchisePanel(){franchisePanel.replaceChildren();const h=document.createElement('strong');h.textContent='SELECT YOUR FRANCHISE';franchisePanel.appendChild(h);const l=document.createElement('label');l.textContent='YOUR TEAM';franchisePanel.appendChild(l);const hs=document.createElement('select');TEAMS.forEach(t=>{const o=document.createElement('option');o.value=t.short;o.textContent=t.city+' '+t.name;hs.appendChild(o);});hs.value=homeTeam.short;franchisePanel.appendChild(hs);const l2=document.createElement('label');l2.textContent='EXHIBITION OPPONENT';franchisePanel.appendChild(l2);const as=document.createElement('select');TEAMS.filter(t=>t!==homeTeam).forEach(t=>{const o=document.createElement('option');o.value=t.short;o.textContent=t.city+' '+t.name;as.appendChild(o);});as.value=awayTeam.short;franchisePanel.appendChild(as);const apply=document.createElement('button');apply.textContent='APPLY TEAM CHOICES';apply.addEventListener('click',()=>{if(running||careerStarted)return;homeTeam=TEAMS.find(t=>t.short===hs.value);awayTeam=TEAMS.find(t=>t.short===as.value&&t.short!==hs.value)||TEAMS.find(t=>t!==homeTeam);rebuildTeams();franchisePanel.classList.remove('open');saveCareer();});franchisePanel.appendChild(apply);const close=document.createElement('button');close.textContent='CLOSE';close.addEventListener('click',()=>franchisePanel.classList.remove('open'));franchisePanel.appendChild(close);}
franchiseToggle.addEventListener('click',()=>{if(running){setMessage('FINISH THE GAME BEFORE CHANGING FRANCHISE');return;}if(careerStarted){openDashboardView('jobs');return;}legacyFranchisePanel();franchisePanel.classList.toggle('open');});

// LIVE PLAYER ATTRIBUTES + CONDITION PANEL
const statsStyle = document.createElement('style');
statsStyle.textContent = `
  #player-stats{position:absolute;z-index:4;top:48px;left:12px;width:190px;padding:9px 11px;background:#142323eF;color:#fff4d9;border:1px solid #e8c77b;border-radius:8px;box-shadow:0 4px 15px #0006;font:10px Arial,sans-serif;pointer-events:none}
  #player-stats .stats-head{display:flex;justify-content:space-between;gap:8px;font-weight:900;font-size:12px;margin-bottom:7px}
  #player-stats .stats-sub{color:#c8d1c4;font-size:9px;margin-bottom:7px}
  #player-stats .meter-label{display:flex;justify-content:space-between;margin:4px 0 3px}
  #player-stats .meter{height:6px;background:#34443d;border-radius:5px;overflow:hidden}
  #player-stats .meter i{display:block;height:100%;background:#8bd18b;width:100%}
  #player-stats .stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin-top:7px;color:#e8dfc7}
  #player-stats .stats-grid b{color:#fff;font-size:10px}
  @media(max-width:600px){#player-stats{top:43px;left:8px;width:155px;padding:7px 8px}#player-stats .stats-grid{gap:3px 6px}}
`;
document.head.appendChild(statsStyle);
const statsPanel=document.createElement('section');statsPanel.id='player-stats';
statsPanel.innerHTML=`<div class="stats-head"><span id="stats-name">PLAYER</span><span id="stats-position">PG</span></div><div class="stats-sub" id="stats-level">LEVEL 1 · POTENTIAL 3</div><div class="meter-label"><span>STAMINA</span><b id="stats-stamina-value">92%</b></div><div class="meter"><i id="stats-stamina-bar"></i></div><div class="meter-label"><span>CONDITION</span><b id="stats-condition-value">100%</b></div><div class="meter"><i id="stats-condition-bar"></i></div><div class="stats-grid"><span>SHOOTING <b id="stats-shooting">86</b></span><span>FINISHING <b id="stats-finishing">72</b></span><span>STRENGTH <b id="stats-strength">66</b></span><span>MORALE <b id="stats-morale">75</b></span><span>HEIGHT <b id="stats-height">6 ft 2 in</b></span><span>XP <b id="stats-xp">0</b></span></div>`;
canvas.parentElement.appendChild(statsPanel);
function renderPlayerStats(){
  const p=controlled;if(!p||!p.stats)return;
  const a=p.stats;
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
  set('stats-name',p.name.toUpperCase());set('stats-position',p.position||'PLAYER');
  set('stats-level','LEVEL '+a.xpLevel+' · POTENTIAL '+a.potential);
  set('stats-stamina-value',Math.round(a.stamina)+'%');set('stats-condition-value',Math.round(a.condition)+'%');
  const staminaBar=document.getElementById('stats-stamina-bar'),conditionBar=document.getElementById('stats-condition-bar');
  if(staminaBar)staminaBar.style.width=a.stamina+'%';if(conditionBar)conditionBar.style.width=a.condition+'%';
  set('stats-shooting',a.shooting);set('stats-finishing',a.finishing);set('stats-strength',a.strength);set('stats-morale',a.morale);set('stats-height',Math.floor(a.height/12)+' ft '+(a.height%12)+' in');set('stats-xp',a.xp);
}
let statsRefresh=0;
const statsLoop=setInterval(()=>{if(!statsPanel.isConnected){clearInterval(statsLoop);return;}statsRefresh++;renderPlayerStats();},250);
renderPlayerStats();

// COACHING, PRACTICE AND RECOVERY MANAGEMENT
const coachStyle=document.createElement('style');
coachStyle.textContent=`
 #coach-toggle{position:fixed;right:14px;bottom:18px;z-index:20;border:2px solid #e8c77b;border-radius:8px;background:#142323;color:#fff4d9;padding:11px 15px;font-weight:900;letter-spacing:1px}
 #coach-panel{display:none;position:fixed;right:12px;bottom:66px;z-index:21;width:min(310px,calc(100vw - 24px));background:#142323;color:#fff4d9;border:2px solid #e8c77b;border-radius:10px;padding:14px;font:12px Arial,sans-serif;box-shadow:0 8px 24px #0008}
 #coach-panel.open{display:block}#coach-panel h3{margin:0 0 10px;font-size:15px}#coach-panel p{margin:6px 0;color:#d6dfd2;line-height:1.4}
 #coach-panel button{border:1px solid #d5b66f;border-radius:6px;background:#e8c77b;color:#142323;padding:8px 10px;font-weight:800;margin:5px 4px 0 0}
 #coach-panel .coach-actions{display:flex;flex-wrap:wrap;margin-top:8px}#coach-panel .coach-muted{font-size:10px;color:#b9c6b9}
`;
document.head.appendChild(coachStyle);
const coachToggle=document.createElement('button');coachToggle.id='coach-toggle';coachToggle.textContent='COACH';document.body.appendChild(coachToggle);
const coachPanel=document.createElement('section');coachPanel.id='coach-panel';document.body.appendChild(coachPanel);
function renderCoachPanel(){
 const c=coaching.headCoach,t=coaching.trainer;
 coachPanel.replaceChildren();
 const h=document.createElement('h3');h.textContent='TEAM DEVELOPMENT';coachPanel.appendChild(h);
 const info=document.createElement('p');info.textContent='Day '+coaching.day+' · Games completed '+coaching.gamesCompleted;coachPanel.appendChild(info);
 const injuredCount=home.concat(benchPlayers).filter(player=>player.stats.injuryDaysRemaining>0).length;
 const injuryInfo=document.createElement('p');injuryInfo.textContent='INJURY REPORT · '+injuredCount+' player(s) unavailable. Rest days and trainer level speed recovery.';coachPanel.appendChild(injuryInfo);
 const coach=document.createElement('p');coach.textContent='HEAD COACH · Level '+c.level+' · XP '+c.xp+'/'+(c.level*150);coachPanel.appendChild(coach);
 const trainer=document.createElement('p');trainer.textContent='ATHLETIC TRAINER · Level '+t.level+' · XP '+t.xp+'/'+(t.level*180);coachPanel.appendChild(trainer);
 const payroll=document.createElement('p');payroll.textContent='TEAM PAYROLL: $'+teamPayroll().toLocaleString()+' per season (players + both coaches)';coachPanel.appendChild(payroll);
 const intensity=document.createElement('p');intensity.textContent='Practice intensity: '+c.practiceIntensity+'/5. Higher intensity gives more XP but costs more condition and stamina.';coachPanel.appendChild(intensity);
 const actions=document.createElement('div');actions.className='coach-actions';
 const practice=document.createElement('button');practice.textContent='RUN PRACTICE';practice.addEventListener('click',practiceTeam);actions.appendChild(practice);
 const lower=document.createElement('button');lower.textContent='LOWER INTENSITY';lower.addEventListener('click',()=>{c.practiceIntensity=Math.max(1,c.practiceIntensity-1);renderCoachPanel();});actions.appendChild(lower);
 const higher=document.createElement('button');higher.textContent='RAISE INTENSITY';higher.addEventListener('click',()=>{c.practiceIntensity=Math.min(5,c.practiceIntensity+1);renderCoachPanel();});actions.appendChild(higher);
 const rest=document.createElement('button');rest.textContent='CHOOSE OFF-DAY ACTIVITY';rest.addEventListener('click',openOffDayChoice);actions.appendChild(rest);
 const close=document.createElement('button');close.textContent='CLOSE';close.addEventListener('click',()=>coachPanel.classList.remove('open'));actions.appendChild(close);
 coachPanel.appendChild(actions);
 const note=document.createElement('p');note.className='coach-muted';note.textContent='Player XP comes from minutes played and coach level. Players can develop up to their potential. Trainer level improves recovery on rest days.';coachPanel.appendChild(note);
}
coachToggle.addEventListener('click',()=>{renderCoachPanel();coachPanel.classList.toggle('open');});

// EIGHT-PLAYER ROSTER, PLAYER MORALE AND TEAM PAYROLL
const managementStyle=document.createElement('style');
managementStyle.textContent=`
 #manage-toggle{position:fixed;left:14px;bottom:18px;z-index:20;border:2px solid #e8c77b;border-radius:8px;background:#142323;color:#fff4d9;padding:11px 15px;font-weight:900;letter-spacing:1px}
 #manage-panel{display:none;position:fixed;left:12px;bottom:66px;z-index:22;width:min(360px,calc(100vw - 24px));max-height:68vh;overflow:auto;background:#142323;color:#fff4d9;border:2px solid #e8c77b;border-radius:10px;padding:14px;font:12px Arial,sans-serif;box-shadow:0 8px 24px #0008}
 #manage-panel.open{display:block}#manage-panel h3{margin:0 0 9px;font-size:15px}#manage-panel .payroll{background:#29443b;padding:9px;border-radius:7px;margin-bottom:9px;line-height:1.6}
 #manage-panel .roster-row{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #ffffff22}#manage-panel small{display:block;color:#c4d0c4;margin-top:3px}
 #manage-panel button{border:1px solid #d5b66f;border-radius:6px;background:#e8c77b;color:#142323;padding:8px 10px;font-weight:800;margin-top:9px}
`;
document.head.appendChild(managementStyle);
const manageToggle=document.createElement('button');manageToggle.id='manage-toggle';manageToggle.textContent='ROSTER / PAYROLL';document.body.appendChild(manageToggle);
const managePanel=document.createElement('section');managePanel.id='manage-panel';document.body.appendChild(managePanel);
function renderManagementPanel(){
 managePanel.replaceChildren();const title=document.createElement('h3');title.textContent=homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+' · ROSTER';managePanel.appendChild(title);
 const payroll=document.createElement('div');payroll.className='payroll';payroll.innerHTML='<strong>TEAM PAYROLL</strong><br>Players: $'+(home.reduce((a,p)=>a+p.stats.salary,0)+benchPlayers.reduce((a,p)=>a+p.stats.salary,0)).toLocaleString()+'<br>Head coach: $'+coaching.headCoach.salary.toLocaleString()+'<br>Athletic trainer: $'+coaching.trainer.salary.toLocaleString()+'<br><strong>Total: $'+teamPayroll().toLocaleString()+' / season</strong>';managePanel.appendChild(payroll);
 const allPlayers=home.concat(benchPlayers);
 allPlayers.forEach(player=>{const row=document.createElement('div');row.className='roster-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=player.name;const meta=document.createElement('small');meta.textContent=(home.includes(player)?'ACTIVE':'RESERVE')+' · #'+player.number+' · Morale '+player.stats.morale+'/100'+(player.stats.injuryDaysRemaining>0?' · INJURED: '+player.stats.injury+' ('+player.stats.injuryDaysRemaining+' days)':' · FIT');info.append(name,meta);const controls=document.createElement('div');controls.style.textAlign='right';const salary=document.createElement('strong');salary.textContent='$'+playerSalary(player.name).toLocaleString();controls.append(salary);row.append(info,controls);managePanel.appendChild(row);});
 const league=document.createElement('p');league.textContent='LEAGUE · '+leagueInfo.teams+' TEAMS · EAST '+leagueInfo.eastern+' · WEST '+leagueInfo.western;managePanel.appendChild(league);
 const staff=document.createElement('p');staff.textContent='STAFF CONTRACTS · Head Coach (Level '+coaching.headCoach.level+') · Athletic Trainer (Level '+coaching.trainer.level+'). Both salaries are included in payroll.';managePanel.appendChild(staff);
 [['Head coach',coaching.headCoach],['Athletic trainer',coaching.trainer]].forEach(([label,person])=>{const row=document.createElement('div');row.className='roster-row';const name=document.createElement('strong');name.textContent=label;const controls=document.createElement('div');const amount=document.createElement('strong');amount.textContent='$'+person.salary.toLocaleString();const down=document.createElement('button');down.textContent='−$25K';down.style.margin='3px 3px 0 0';down.addEventListener('click',()=>{person.salary=Math.max(150000,person.salary-25000);renderManagementPanel();});const up=document.createElement('button');up.textContent='+$25K';up.style.margin='3px 0 0 0';up.addEventListener('click',()=>{person.salary=Math.min(5000000,person.salary+25000);renderManagementPanel();});controls.append(amount,document.createElement('br'),down,up);row.append(name,controls);managePanel.appendChild(row);});
 const close=document.createElement('button');close.textContent='CLOSE';close.addEventListener('click',()=>managePanel.classList.remove('open'));managePanel.appendChild(close);
}
manageToggle.addEventListener('click',()=>{renderManagementPanel();managePanel.classList.toggle('open');});


// SEASON MODE: 20 regular-season rounds, conference playoffs, finals and rookie draft.
const seasonStyle=document.createElement('style');
seasonStyle.textContent=`
 #season-toggle{position:fixed;right:14px;bottom:18px;z-index:24;border:2px solid #f0cf79;border-radius:8px;background:#8a432c;color:#fff4d9;padding:11px 15px;font-weight:900;letter-spacing:1px}
 #season-panel{display:none;position:fixed;inset:4vh 3vw;z-index:30;overflow:auto;background:#142323;color:#fff4d9;border:3px solid #e8c77b;border-radius:12px;padding:16px;font:13px Arial,sans-serif;box-shadow:0 10px 40px #000b}
 #season-panel.open{display:block}#season-panel h2{margin:0 0 5px;font-size:22px}#season-panel h3{margin:14px 0 7px;color:#f0cf79}#season-panel .season-muted{color:#c3d1c6;font-size:11px}#season-panel .season-card{background:#213b35;border:1px solid #496458;border-radius:8px;padding:10px;margin:8px 0}
 #season-panel button{border:1px solid #e8c77b;border-radius:6px;background:#e8c77b;color:#142323;padding:9px 11px;font-weight:900;margin:4px 4px 4px 0}#season-panel button:disabled{opacity:.4}
 #season-panel table{width:100%;border-collapse:collapse;font-size:11px}#season-panel td,#season-panel th{text-align:left;padding:6px 4px;border-bottom:1px solid #ffffff20}#season-panel th{color:#f0cf79}
 #season-panel .season-tabs{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0}#season-panel .season-tabs button{background:#29443b;color:#fff4d9}#season-panel .season-tabs button.active{background:#e8c77b;color:#142323}
  #season-panel .season-tabs button{flex:1 1 auto;min-width:90px}#season-panel .season-card select{display:block;width:100%;margin:8px 0;padding:9px;border-radius:6px;background:#142323;color:#fff4d9;border:1px solid #e8c77b}#season-panel .season-card p{margin:6px 0;color:#d7e0d5;line-height:1.4}#season-panel .manager-hero{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}
`;
document.head.appendChild(seasonStyle);
const seasonToggle=document.createElement('button');seasonToggle.id='season-toggle';seasonToggle.textContent='FRONT OFFICE';document.body.appendChild(seasonToggle);
const seasonPanel=document.createElement('section');seasonPanel.id='season-panel';document.body.appendChild(seasonPanel);
const seasonActionBar=document.createElement('div');seasonActionBar.id='season-action-bar';
const playNextButton=document.createElement('button');playNextButton.type='button';playNextButton.id='play-next-game-btn';playNextButton.textContent='PLAY NEXT GAME  ▶';
const settingsNav=document.createElement('button');settingsNav.id='dashboard-settings-btn';settingsNav.textContent='🔧';settingsNav.title='Settings';settingsNav.addEventListener('click',()=>openDashboardView('settings'));
const frontOfficeNav=document.createElement('button');frontOfficeNav.id='dashboard-front-office-btn';frontOfficeNav.textContent='FRONT OFFICE';frontOfficeNav.addEventListener('click',()=>openDashboardView('front-office-home'));
const rosterNav=document.createElement('button');rosterNav.id='dashboard-roster-btn';rosterNav.textContent='ROSTER';rosterNav.addEventListener('click',()=>openDashboardView('roster'));
const hallNav=document.createElement('button');hallNav.id='dashboard-hall-btn';hallNav.textContent='HALL OF FAME';hallNav.addEventListener('click',()=>openDashboardView('hall'));
const profileNav=document.createElement('button');profileNav.id='dashboard-profile-btn';profileNav.textContent='👤 PROFILE';profileNav.title='Manager Profile';profileNav.addEventListener('click',()=>openDashboardView('overview'));rosterNav.textContent='👥 ROSTER';hallNav.textContent='🏆 HALL OF FAME';settingsNav.textContent='⚙';seasonActionBar.append(settingsNav,frontOfficeNav,rosterNav,profileNav,hallNav,playNextButton);document.body.appendChild(seasonActionBar);
const seasonState={round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,showDraftedProspects:false,draftSort:'original',scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1};
const managerCareer={name:'Manager',careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]};
function managerCareerRecordGame(game){const key=seasonState.seasonNumber+'-'+game.round+'-'+game.home+'-'+game.away;if(managerCareer.countedGames.includes(key))return;managerCareer.countedGames.push(key);const won=(game.home===homeTeam.short&&game.homeScore>game.awayScore)||(game.away===homeTeam.short&&game.awayScore>game.homeScore);if(won){managerCareer.regularWins++;managerCareer.currentWinStreak++;managerCareer.longestWinStreak=Math.max(managerCareer.longestWinStreak,managerCareer.currentWinStreak);}else{managerCareer.regularLosses++;managerCareer.currentWinStreak=0;}if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);}
function managerCareerRecordPlayoffSeries(){Object.entries(seasonState.series||{}).forEach(([key,series])=>{if(!series||!series.done||![series.a,series.b].includes(homeTeam.short))return;const id=seasonState.seasonNumber+'-'+key;if(managerCareer.countedPlayoffSeries.includes(id))return;managerCareer.countedPlayoffSeries.push(id);if(series.winner===homeTeam.short)managerCareer.playoffSeriesWins++;else managerCareer.playoffSeriesLosses++;});}
function managerCareerAddAward(type,season,team){if(managerCareer.awards.some(a=>a.type===type&&a.season===season&&a.team===team))return;managerCareer.awards.unshift({type,season,team});}
function managerCareerArchiveSeason(){captureDevelopmentOffseason();archiveFanSeasonResults();if(managerCareer.archivedSeasons.includes(seasonState.seasonNumber))return;const standing=seasonState.standings[homeTeam.short]||{w:0,l:0};const qualified=!!(seasonState.playoffSeeds&&Object.values(seasonState.playoffSeeds).some(list=>list.includes(homeTeam.short)));const playoffResult=seasonState.champion===homeTeam.short?'LEAGUE CHAMPION':(seasonState.eastFinal?.winner===homeTeam.short?'EASTERN CHAMPION':seasonState.westFinal?.winner===homeTeam.short?'WESTERN CHAMPION':qualified?'PLAYOFFS':'REGULAR SEASON');const championTeam=seasonTeamByCode[seasonState.champion]||null;managerCareer.history.unshift({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:standing.w,losses:standing.l,playoffResult,champion:seasonState.champion===homeTeam.short,championTeam:championTeam?championTeam.short:null,championCity:championTeam?championTeam.city:null,championName:championTeam?championTeam.name:null,awards:managerCareer.awards.filter(a=>a.season===seasonState.seasonNumber&&a.team===homeTeam.short).map(a=>a.type)});managerCareer.playerSeasonHistory=managerCareer.playerSeasonHistory||[];managerCareer.playerSeasonHistory.push({season:seasonState.seasonNumber,players:Object.values(seasonState.playerStats||{}).map(p=>({...p}))});managerCareer.playerGameHistory=managerCareer.playerGameHistory||[];managerCareer.playerGameHistory.push(...(seasonState.playerGameHistory||[]).map(line=>({...line})));managerCareer.archivedSeasons.push(seasonState.seasonNumber);managerCareer.seasonsManaged=managerCareer.history.length;if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);}
function managerCareerAddPlayerAward(type,player,team){managerCareer.playerAwards=managerCareer.playerAwards||[];if(managerCareer.playerAwards.some(a=>a.type===type&&a.player===player&&a.season===seasonState.seasonNumber))return;managerCareer.playerAwards.push({type,player,team,season:seasonState.seasonNumber});}
function awardPlayerPosition(p){
 const team=seasonTeamByCode[p.team],index=team?.roster.indexOf(p.name)??-1;
 const actual=team===homeTeam?activePlayerByName(p.name):null;
 return managerData.leaguePlayerProfiles?.[p.name]?.position||(positions.includes(actual?.position)?actual.position:null)||(index>=0?positions[index%5]:'SF');
}
function awardPlayerMetrics(p,position=awardPlayerPosition(p)){
 const gp=Math.max(1,p.gp||0),per=k=>(p[k]||0)/gp;
 const attempts=(p.fga||0)+.44*(p.fta||0),ts=attempts>0?(p.pts||0)/(2*attempts):.5;
 const efficiency=clamp((ts-.52)*per('pts')*1.5,-5,6);
 const standing=seasonState.standings[p.team],winRate=standing?standing.w/Math.max(1,standing.w+standing.l):.5;
 const role=position==='PG'||position==='SG'?'guard':position==='PF'||position==='C'?'big':'wing';
 const defensive=per('stl')*(role==='big'?2.5:3.6)+per('blk')*(role==='guard'?4:3)+per('dreb')*(role==='guard'?1.1:.75)-per('pf')*.25;
 const contribution=per('pts')+efficiency+per('oreb')*1.35+per('dreb')*.85+per('ast')*(role==='big'?1.85:1.5)+per('stl')*2.5+per('blk')*2.5-per('tov')*1.35;
 const participation=Math.min(1,gp/Math.max(1,(standing?.w||0)+(standing?.l||0)||19));
 return {contribution,impact:contribution*(.85+.15*participation)+winRate*5,defensive:defensive*(.85+.15*participation)+winRate*2};
}
function recordFinalsBox(team,box){
 const rows=seasonState.finalsPlayerStats||(seasonState.finalsPlayerStats={});
 for(const x of box){
  if(!(x.min>0||x.pts||x.reb||x.ast||x.stl||x.blk))continue;
  const id=team.short+'|'+x.name,row=rows[id]||(rows[id]={team:team.short,name:x.name,gp:0,starts:0});
  row.gp++;
  for(const k of ['min','pts','reb','oreb','dreb','ast','stl','blk','tov','pf','fgm','fga','tpm','tpa','ftm','fta'])row[k]=(row[k]||0)+(x[k]||0);
 }
}
function saveAwardCandidates(type,ranked,season=seasonState.seasonNumber){
 const ledger=managerCareer.awardCandidates||(managerCareer.awardCandidates=[]);
 const index=ledger.findIndex(a=>a.type===type&&a.season===season);
 const record={type,season,candidates:ranked.slice(0,3).map(p=>({player:p.name||null,team:p.team||p.short}))};
 if(!record.candidates.length)return;
 if(index<0)ledger.push(record);else ledger[index]=record;
}
function renderAwardCandidates(season){
 const rows=(managerCareer.awardCandidates||[]).filter(a=>a.season===season);
 if(!rows.length)return;
 const heading=document.createElement('h3');heading.textContent='AWARD CANDIDATES · TOP THREE';seasonPanel.appendChild(heading);
 for(const row of rows){const card=managerCard(row.type,'Ranked by the existing award selection criteria.');row.candidates.forEach((a,i)=>{const p=document.createElement('p');p.textContent=(i===0?'1. WINNER · ':i+1+'. ')+(a.player?a.player+' · ':'')+(seasonTeamByCode[a.team]?.city+' '+seasonTeamByCode[a.team]?.name||a.team);card.appendChild(p);});seasonPanel.appendChild(card);}
}
function managerCareerGeneratePlayerAwards(){
 const entries=Object.values(seasonState.playerStats||{}).filter(p=>p.team&&p.gp>=10);
 if(!entries.length){const finalists=Object.values(seasonState.finalsPlayerStats||{}).filter(p=>p.team===seasonState.champion&&p.gp>0).sort((a,b)=>awardPlayerMetrics(b).contribution-awardPlayerMetrics(a).contribution||b.gp-a.gp||a.name.localeCompare(b.name));if(finalists[0])managerCareerAddPlayerAward('FINALS MVP',finalists[0].name,finalists[0].team);saveAwardCandidates('FINALS MVP',finalists);return;}
 const ppg=p=>(p.pts||0)/p.gp,rpg=p=>(p.reb||0)/p.gp,apg=p=>(p.ast||0)/p.gp;
 const impact=p=>awardPlayerMetrics(p).impact,defense=p=>awardPlayerMetrics(p).defensive;
 const award=(type,p)=>{if(p)managerCareerAddPlayerAward(type,p.name,p.team);};
 const rank=(list,metric)=>list.slice().sort((a,b)=>metric(b)-metric(a)||b.gp-a.gp||a.name.localeCompare(b.name));
 const ranked=rank(entries,impact),defenders=rank(entries,defense);
 const awardRanked=(type,list)=>{award(type,list[0]);saveAwardCandidates(type,list);};
 awardRanked('MVP',ranked);awardRanked('DEFENSIVE PLAYER OF THE YEAR',defenders);
 awardRanked('ROOKIE OF THE YEAR',ranked.filter(p=>managerData.rookieSeasons?.[p.name]===seasonState.seasonNumber));
 awardRanked('SIXTH MAN OF THE YEAR',ranked.filter(p=>(p.starts||0)<p.gp/2));
 const prior=(managerCareer.playerSeasonHistory||[]).find(s=>s.season===seasonState.seasonNumber-1);
 if(prior){
  const old=new Map(prior.players.filter(p=>p.gp>=10).map(p=>[p.name,p]));
  const improvement=p=>awardPlayerMetrics(p).contribution-awardPlayerMetrics(old.get(p.name),awardPlayerPosition(p)).contribution;
  awardRanked('MOST IMPROVED PLAYER',rank(entries.filter(p=>old.has(p.name)&&improvement(p)>0),improvement));
 }
 const finalists=Object.values(seasonState.finalsPlayerStats||{}).filter(p=>p.team===seasonState.champion&&p.gp>0);
 awardRanked('FINALS MVP',rank(finalists,p=>awardPlayerMetrics(p).contribution));
 const lineup=(list)=>{
  const selected=[];
  for(const pos of positions){const p=list.find(x=>awardPlayerPosition(x)===pos&&!selected.includes(x));if(p)selected.push(p);}
  for(const p of list){if(selected.length>=5)break;if(!selected.includes(p))selected.push(p);}
  return selected;
 };
 const first=lineup(ranked),second=lineup(ranked.filter(p=>!first.includes(p)));
 first.forEach(p=>{award('ALL-LEAGUE FIRST TEAM',p);award('ALL-LEAGUE',p);});
 second.forEach(p=>award('ALL-LEAGUE SECOND TEAM',p));
 lineup(defenders).forEach(p=>award('ALL-DEFENSIVE',p));
 awardRanked('SCORING LEADER',rank(entries,ppg));awardRanked('REBOUNDING LEADER',rank(entries,rpg));awardRanked('ASSIST LEADER',rank(entries,apg));
 for(const conf of ['Eastern','Western'])lineup(ranked.filter(p=>seasonTeamByCode[p.team]?.conference===conf)).forEach(p=>award('ALL-STAR',p));
}
function isEmergencyReplacement(name){
 return !!managerData.leaguePlayerProfiles?.[name]?.emergencyReplacement||/^Emergency [A-Z0-9]+ S[0-9]+-[0-9]+$/.test(String(name));
}
function releaseExpiredEmergencyReplacements(){
 const expired=homeTeam.roster.filter(n=>isEmergencyReplacement(n)&&defaultContract(n,activePlayerByName(n)?.stats?.salary).years<=0);
 if(!expired.length)return [];
 const old=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));
 homeTeam.roster=homeTeam.roster.filter(n=>!expired.includes(n));
 for(const name of expired)delete managerData.contracts[name];
 if(homeTeam.roster.length>=5){rebuildTeams();for(const p of home.concat(benchPlayers)){if(old.has(p.name))p.stats=old.get(p.name);else initializeDraftedStats(p,managerData.leaguePlayerProfiles?.[p.name]);}}
 else {home=home.filter(p=>homeTeam.roster.includes(p.name));benchPlayers=benchPlayers.filter(p=>homeTeam.roster.includes(p.name));}
 seasonState.lastResult='EMERGENCY CONTRACTS ENDED · '+expired.join(' · ');
 return expired;
}
function contractExpired(name){return !!name&&Number(managerData.contracts?.[name]?.years)<=0;}
function contractedCount(team){return team.roster.filter(name=>!contractExpired(name)).length;}
function prepareContractedLineup(){
 if(running)return contractedCount(homeTeam)>=5&&home.every(p=>p.name&&!contractExpired(p.name));
 const roster=homeTeam.roster,ordered=roster.slice();
 for(let i=0;i<Math.min(5,ordered.length);i++){
  if(!contractExpired(ordered[i]))continue;
  const j=ordered.findIndex((n,index)=>index>=5&&!contractExpired(n));
  if(j>=0)[ordered[i],ordered[j]]=[ordered[j],ordered[i]];
 }
 if(ordered.some((n,i)=>n!==roster[i])||home.concat(benchPlayers).filter(p=>p.name).map(p=>p.name).join('|')!==ordered.join('|')){
  const old=new Map(home.concat(benchPlayers).map(p=>[p.name,p.stats]));
  // Season totals belong to player records, not slots in the current lineup.
  homeTeam.roster=ordered;rebuildTeams();
  for(const p of home.concat(benchPlayers)){if(old.has(p.name))p.stats=old.get(p.name);else if(p.name)initializeDraftedStats(p,managerData.leaguePlayerProfiles?.[p.name]);}
 }
 return contractedCount(homeTeam)>=5;
}
function settleExpiringContracts(){
 if(seasonState.contractsSettledSeason===seasonState.seasonNumber){releaseExpiredEmergencyReplacements();prepareContractedLineup();return;}
 for(const name of homeTeam.roster){
  const c=defaultContract(name,activePlayerByName(name)?.stats?.salary);
  managerData.contracts[name]={...c,years:Math.max(0,c.years-1)};
 }
 seasonState.contractsSettledSeason=seasonState.seasonNumber;releaseExpiredEmergencyReplacements();prepareContractedLineup();
}
function expiringContracts(roster,contracts){const limit=seasonState.contractsSettledSeason===seasonState.seasonNumber?0:1;return roster.filter(name=>Number(contracts[name]?.years)<=limit);}
function contractExpiryLabel(name){
 const c=defaultContract(name,activePlayerByName(name)?.stats?.salary);
 if(c.years<=0)return ' · CONTRACT EXPIRED';
 if(c.years===1&&seasonState.contractsSettledSeason!==seasonState.seasonNumber)return ' · FINAL CONTRACT SEASON';
 return '';
}
function expiredContractBadge(name){
 if(!(defaultContract(name,activePlayerByName(name)?.stats?.salary).years<=0))return null;
 const badge=document.createElement('span');badge.className='expired-contract-badge';badge.textContent='CONTRACT EXPIRED';badge.style.cssText='align-self:flex-start;display:inline-block;max-width:100%;box-sizing:border-box;padding:4px 6px;background:#7f1d1d;color:#fff;border:1px solid #fca5a5;border-radius:5px;font:700 10px/1.3 Arial,sans-serif;overflow-wrap:anywhere';return badge;
}
function renderContractExpiryNotice(container){const offseason=['draft','complete'].includes(seasonState.phase);const names=homeTeam.roster.filter(name=>contractExpiryLabel(name));if(!offseason&&!names.length)return;const card=managerCard(offseason?'END-OF-SEASON CONTRACT NOTICE':'EXPIRING CONTRACTS',names.length?names.join(' · ')+' · Expiring or expired contracts. Review extensions before the next season.':'No player contracts expiring at this season end.');if(names.length)card.appendChild(seasonButton('REVIEW CONTRACTS',()=>openDashboardView('roster')));container.appendChild(card);}
function managerCareerCompleteSeason(){if(managerCareer.archivedSeasons.includes(seasonState.seasonNumber))return;captureSeasonOverallChanges();recordAchievementEvent('season',false,seasonState.champion===homeTeam.short);managerCareerRecordPlayoffSeries();managerCareerGeneratePlayerAwards();recoverChampionshipMvpHistory();if(seasonState.champion===homeTeam.short){managerCareer.championships++;managerCareerAddAward('LEAGUE CHAMPION',seasonState.seasonNumber,homeTeam.short);}if(seasonState.eastFinal?.winner===homeTeam.short||seasonState.westFinal?.winner===homeTeam.short){managerCareer.conferenceTitles++;managerCareerAddAward('CONFERENCE CHAMPION',seasonState.seasonNumber,homeTeam.short);}managerCareerArchiveSeason();}
function managerCareerGiveCoachAward(){const ranked=TEAMS.slice().sort((a,b)=>{const x=seasonState.standings[a.short]||{w:0,l:0},y=seasonState.standings[b.short]||{w:0,l:0};return (y.w/(y.w+y.l||1))-(x.w/(x.w+x.l||1))||y.w-x.w;});const best=ranked[0];if(best){managerCareerAddAward('COACH OF THE YEAR',seasonState.seasonNumber,best.short);saveAwardCandidates('COACH OF THE YEAR',ranked.map(t=>({team:t.short})));}}


const freeAgents=[{name:'Darius Vaughn',position:'PG',overall:76,salary:1250000},{name:'Malik Rivers',position:'SG',overall:74,salary:1100000},{name:'Trey Coleman',position:'SF',overall:78,salary:1450000},{name:'Andre Bishop',position:'PF',overall:75,salary:1200000},{name:'Cameron Stone',position:'C',overall:77,salary:1350000},{name:'Jalen Price',position:'SG',overall:72,salary:850000}];
function defaultContract(name,salary){return managerData.contracts[name]||{salary:isEmergencyReplacement(name)?0:Math.max(1000000,Number(salary)||0),years:isEmergencyReplacement(name)?1:2,bonus:0};}
function activePlayerByName(name){return home.concat(benchPlayers).find(p=>p.name===name)||null;}
function playerSalary(name){const p=activePlayerByName(name);return defaultContract(name,p?.stats?.salary).salary;}

function playerOverall(p){return Math.round((p.stats.shooting+p.stats.finishing+p.stats.strength)/3);}
function settleFranchiseGame(playedByUser=true){if(playedByUser){managerData.adaptiveResults=[...(managerData.adaptiveResults||[]),homeScore>awayScore].slice(-6);managerData.coachingCredentials=(managerData.coachingCredentials||0)+1;recordAchievementEvent('game',homeScore>awayScore);}coaching.day++;}
function saveManagerState(){return JSON.parse(JSON.stringify(managerData));}

const CAREER_SLOT_KEY='retro-hoops-active-slot';
function careerSlotKey(slot){return slot===1?'retro-hoops-career-v1':'retro-hoops-career-v1-slot-'+slot;}
function selectedCareerSlot(){try{const n=Number(localStorage.getItem(CAREER_SLOT_KEY));return [1,2,3].includes(n)?n:1;}catch{return 1;}}
const ACTIVE_CAREER_SLOT=selectedCareerSlot();
const CAREER_SAVE_KEY=careerSlotKey(ACTIVE_CAREER_SLOT);
const CAREER_PACK_PREFIX='retro-hoops:lz1\n';
const CAREER_COMPRESSION_THRESHOLD=128000;
let lastCareerJson=null,lastCareerEncoded=null,careerSlotRemoved=false;
let encodedHistorySource=null,encodedHistoryLength=0,encodedHistory='';
function decodeCareerSave(raw,cacheHistory=false){
 if(!raw.startsWith(CAREER_PACK_PREFIX))return JSON.parse(raw);
 const headerEnd=raw.indexOf('\n',CAREER_PACK_PREFIX.length),historyStart=raw.indexOf('\n',headerEnd+1);
 if(headerEnd<0||historyStart<0)throw new Error('Missing compressed career header');
 const json=careerCompression.decompressFromUTF16(raw.slice(headerEnd+1,historyStart));
 if(!json)throw new Error('Could not decompress career');
 const payload=JSON.parse(json),historyPart=raw.slice(historyStart+1);
 if(historyPart){
  const history=JSON.parse(careerCompression.decompressFromUTF16(historyPart));
  if(!Array.isArray(history)||!payload.managerCareer)throw new Error('Invalid career history');
  payload.managerCareer.playerGameHistory=history;
  if(cacheHistory){lastCareerEncoded=null;encodedHistorySource=history;encodedHistoryLength=history.length;encodedHistory=historyPart;}
 }
 return payload;
}
function encodeCareerSave(payload){
 // Archived box scores are append-only. Reuse their packed data between season rollovers
 // and after loading a packed career; ordinary autosaves only serialize the live snapshot.
 const history=payload.managerCareer?.playerGameHistory,hasHistory=Array.isArray(history)&&history.length>0;
 const current=hasHistory?{...payload,managerCareer:{...payload.managerCareer,playerGameHistory:[]}}:payload;
 const json=JSON.stringify(current);
 let historyChanged=false;
 if(hasHistory&&(history!==encodedHistorySource||history.length!==encodedHistoryLength)){
  encodedHistory=careerCompression.compressToUTF16(JSON.stringify(history));
  encodedHistorySource=history;encodedHistoryLength=history.length;historyChanged=true;
 }
 if(!hasHistory&&encodedHistorySource!==null){
  encodedHistorySource=null;encodedHistoryLength=0;encodedHistory='';historyChanged=true;
 }
 if(!historyChanged&&json===lastCareerJson&&lastCareerEncoded!==null)return lastCareerEncoded;
 let encoded=json;
 if(hasHistory||json.length>=CAREER_COMPRESSION_THRESHOLD){
  const summary={franchise:payload.franchise,seasonState:{seasonNumber:payload.seasonState.seasonNumber},managerCareer:{name:payload.managerCareer.name}};
  const packed=CAREER_PACK_PREFIX+JSON.stringify(summary)+'\n'+careerCompression.compressToUTF16(json)+'\n'+encodedHistory;
  if(hasHistory||packed.length<json.length)encoded=packed;
 }
 lastCareerJson=json;lastCareerEncoded=encoded;
 return encoded;
}
function careerSlotInfo(slot){
 try{
  const raw=localStorage.getItem(careerSlotKey(slot));
  if(raw===null)return null;
  if(raw.startsWith(CAREER_PACK_PREFIX)){
   const end=raw.indexOf('\n',CAREER_PACK_PREFIX.length);
   if(end<0)throw new Error('Missing compressed career header');
   const summary=JSON.parse(raw.slice(CAREER_PACK_PREFIX.length,end));
   if(typeof summary?.franchise!=='string'||!summary.seasonState)throw new Error('Invalid compressed career header');
   return summary;
  }
  const d=JSON.parse(raw);
  if(d?.version===1&&d.seasonState&&Array.isArray(d.teamRosters))return d;
  throw new Error('Invalid career slot');
 }catch{return {franchise:'Unreadable save',seasonState:{seasonNumber:'?'}};}
}
function switchCareerSlot(slot,erase=false){
 if(running||practiceMode||![1,2,3].includes(slot))return;
 if(erase){
  if(!confirm('Permanently erase career slot '+slot+'?'))return;
  if(!confirm('FINAL CONFIRMATION: Delete career slot '+slot+' and all its saved history? This cannot be undone.'))return;
  localStorage.removeItem(careerSlotKey(slot));
  if(slot===ACTIVE_CAREER_SLOT){careerStarted=false;location.reload();return;}
  // Deleting an inactive slot can free space for an autosave without leaving this career.
  if(careerStarted&&!careerSlotRemoved&&!saveCareer())alert('Slot '+slot+' was erased, but the current career still could not be saved.');
  document.querySelectorAll('[data-career-slots]').forEach(box=>renderCareerSlots(box.parentElement,box));
  return;
 }
 if(careerStarted&&!careerSlotRemoved&&!saveCareer())return alert('Current career could not be saved. You can delete an unused slot to free space.');
 try{localStorage.setItem(CAREER_SLOT_KEY,String(slot));}catch(e){showCareerSaveWarning(e);return;}try{if(typeof sessionStorage!=='undefined')sessionStorage.setItem('retro-hoops-open-selected','1');}catch{}careerStarted=false;location.reload();
}
function renderMainCareerChoices(){
 const host=document.getElementById('career-home'), slots=document.createElement('div');slots.className='rh-career-slots';
 for(const slot of [1,2,3]){
  const saved=careerSlotInfo(slot),row=document.createElement('div');row.className='rh-career-slot';
  const button=document.createElement('button');button.type='button';button.className='rh-career-pick';
  const label=document.createElement('small');label.textContent='CAREER '+slot;
  const title=document.createElement('strong');const team=TEAMS.find(t=>t.short===saved?.franchise);title.textContent=saved?(team?team.city+' '+team.name:saved.franchise):'Empty slot';
  const detail=document.createElement('span');detail.textContent=saved?'Season '+saved.seasonState.seasonNumber+' · '+(saved.managerCareer?.name||'Manager'):'Start a new career';
  const action=document.createElement('b');action.textContent=saved?'CONTINUE':'NEW CAREER';
  button.append(label,title,detail,action);button.onclick=()=>{if(slot===ACTIVE_CAREER_SLOT){if(saved){if(loadCareer())openLoadedCareer();else alert('No valid career save found on this device.');}else{host.classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');}}else{sessionStorage.setItem('retro-hoops-open-selected','1');switchCareerSlot(slot);}};
  row.appendChild(button);
  if(saved){const del=document.createElement('button');del.textContent='DELETE';del.onclick=()=>{if(confirm('Delete career '+slot+'?')&&confirm('Permanently erase this career and all its saved history?')){localStorage.removeItem(careerSlotKey(slot));renderMainCareerChoices();}};row.appendChild(del);}
  slots.appendChild(row);
 }
 const old=host.querySelector('.rh-career-slots');if(old?.className==='rh-career-slots')old.replaceWith(slots);else host.appendChild(slots);
 if(!host.querySelector('#main-settings-btn')){const settings=document.createElement('button');settings.id='main-settings-btn';settings.className='secondary-btn';settings.textContent='SETTINGS';settings.onclick=()=>{ui.overlay.classList.add('hidden');openDashboardView('settings');};host.appendChild(settings);}
}
function renderCareerSlots(container,previous=null){
 const box=document.createElement('section');box.dataset.careerSlots='';box.style.cssText='display:grid;gap:8px;margin:10px 0';
 const h=document.createElement('strong');h.textContent='CAREER SLOTS · '+ACTIVE_CAREER_SLOT+' ACTIVE';box.appendChild(h);
 for(const slot of [1,2,3]){
  const d=careerSlotInfo(slot),row=document.createElement('div');row.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap';
  const b=document.createElement('button');b.type='button';b.className='secondary-btn';b.textContent='SLOT '+slot+' · '+(d?(d.franchise+' · S'+d.seasonState.seasonNumber+' · '+(d.managerCareer?.name||'Manager')):'EMPTY');
  b.disabled=slot===ACTIVE_CAREER_SLOT;b.onclick=()=>switchCareerSlot(slot);row.appendChild(b);
  if(d){const del=document.createElement('button');del.type='button';del.textContent='DELETE';del.onclick=()=>switchCareerSlot(slot,true);row.appendChild(del);}
  box.appendChild(row);
 }
 if(previous)previous.replaceWith(box);else container.appendChild(box);
}
let careerStarted=false;
window.addEventListener('storage',e=>{
 if(e.storageArea===localStorage&&e.key===CAREER_SAVE_KEY&&e.newValue===null&&careerStarted){
  careerSlotRemoved=true;
  showCareerSaveWarning({name:'CareerSlotRemoved'});
 }
});
function showCareerSaveWarning(error){
 let warning=document.getElementById('career-save-warning');
 if(!warning){
  warning=document.createElement('p');warning.id='career-save-warning';warning.setAttribute('role','alert');
  warning.style.cssText='position:fixed;top:8px;left:50%;transform:translateX(-50%);width:max-content;max-width:90vw;margin:0;padding:8px;background:#652b23;color:#fff;border-radius:6px;z-index:99998;pointer-events:none;font:13px monospace';
  document.body.appendChild(warning);
 }
 const message=error?.name==='CareerSlotRemoved'?'This career slot was deleted in another tab. Saving is paused. Reload to choose a career.':error?.name==='QuotaExceededError'?'Autosave failed: browser storage is full. Keep this tab open. You can free space by deleting an unused career slot in Settings.':'Autosave failed. Keep this tab open; the game will retry.';
 if(warning.textContent!==message)warning.textContent=message;
}
let manualPausePanel=null,loadedQuarterCheckpoint=null;
function manualPause(interrupted=false){
 if(interrupted===true&&running&&replayPanel){replayInterrupted=true;return;}
 if(!running||paused||manualPausePanel)return;
 paused=true;controls.reset();controls.setActionsVisible(false);
 const panel=document.createElement('section');manualPausePanel=panel;panel.style.cssText='position:fixed;inset:0;z-index:99998;background:#101827e8;color:white;display:grid;place-content:center;gap:16px;text-align:center';
 const title=document.createElement('h2');title.textContent=interrupted===true?'GAME INTERRUPTED · PAUSED':'GAME PAUSED';
 const note=document.createElement('p');note.textContent=(interrupted===true?'Welcome back. Tap Resume to continue. ':'')+'No stamina recovery. No timeout used.';
 const resume=document.createElement('button');resume.textContent='RESUME';resume.onclick=()=>{panel.remove();manualPausePanel=null;paused=false;controls.setActionsVisible(!inbound||inbound.side==='home');};
 panel.append(title,note,resume);document.body.appendChild(panel);
}
function syncManualPauseButton(){
 let b=document.getElementById('manual-pause-button');if(!b){b=document.createElement('button');b.id='manual-pause-button';b.textContent='Ⅱ PAUSE';b.setAttribute('aria-label','Pause game');b.onclick=manualPause;document.getElementById('game-stoppage-actions').appendChild(b);}
 b.hidden=!running||paused;
}
function quarterPlayerSnapshot(p){
 return {name:p.name,stats:{...p.stats},gameBox:{...p.gameBox},x:p.x,y:p.y,homeX:p.homeX,homeY:p.homeY,position:p.position,number:p.number,baseDifficultyRatings:p.baseDifficultyRatings,recentFieldGoals:(p.recentFieldGoals||[]).slice()};
}
function makeQuarterCheckpoint(){
 if(!running||!quarterBreak||!activeSeasonFixture||practiceMode)return null;
 return {version:1,season:seasonState.seasonNumber,fixture:{home:activeSeasonFixture.home,away:activeSeasonFixture.away,playoffKey:activeSeasonFixture.playoffKey},quarter:currentQuarter,remaining,homeScore,awayScore,timeoutsRemaining,teamFouls:{...teamFouls},possession,backcourt:{...backcourtState},receiver:ball.owner?.name,controlledName:controlled?.name,home:home.map(quarterPlayerSnapshot),bench:benchPlayers.map(quarterPlayerSnapshot),away:away.map(quarterPlayerSnapshot),opponentBench:opponentBench.map(quarterPlayerSnapshot),quarterLength:gameSettings.quarterLength,difficulty:matchDifficulty,jersey:matchJersey,seriesGameShots:JSON.parse(JSON.stringify(seriesGameShots||[]))};
}
function validQuarterCheckpoint(c,season){
 return !!(c?.version===1&&c.season===season&&Number.isInteger(c.quarter)&&c.quarter>=2&&c.quarter<=7&&Number.isFinite(c.homeScore)&&Number.isFinite(c.awayScore)&&Array.isArray(c.home)&&c.home.length===5&&Array.isArray(c.away)&&c.away.length===5&&Array.isArray(c.bench)&&Array.isArray(c.opponentBench));
}
function restoreQuarterCheckpoint(){
 const c=loadedQuarterCheckpoint;loadedQuarterCheckpoint=null;
 if(!validQuarterCheckpoint(c,seasonState.seasonNumber))return false;
 const fixture=c.fixture?.playoffKey?(seasonState.series?.[c.fixture.playoffKey]&&!seasonState.series[c.fixture.playoffKey].done?c.fixture:null):seasonState.fixtures.flatMap(r=>r.games).find(g=>!g.played&&g.home===c.fixture?.home&&g.away===c.fixture?.away);
 if(!fixture||![fixture.home,fixture.away].includes(homeTeam.short))return false;
 activeSeasonFixture=fixture;awayTeam=seasonTeamByCode[fixture.home===homeTeam.short?fixture.away:fixture.home];if(!awayTeam)return false;
 rebuildOpponent();resetOpponentStrategy({restoring:true});
 const restore=(saved,pool)=>saved.map(x=>{const p=pool.find(p=>p.name===x.name);if(!p)throw Error('Missing checkpoint player '+x.name);return Object.assign(p,x,{stats:{...x.stats},gameBox:{...x.gameBox},hasBall:false,dribblePickedUp:false});});
 const hp=home.concat(benchPlayers),ap=away.concat(opponentBench);
 home=restore(c.home,hp);benchPlayers=restore(c.bench,hp);away=restore(c.away,ap);opponentBench=restore(c.opponentBench,ap);normalizeEmergencyReplacements();
 matchDifficulty=c.difficulty||gameSettings.difficulty;matchJersey=c.jersey||'home';refreshHomeCourtBonus();applyMatchJerseys();
 gameSettings.quarterLength=[2,3,4,5].includes(c.quarterLength)?c.quarterLength:gameSettings.quarterLength;
 resetBackcourt();currentQuarter=c.quarter;remaining=c.remaining;elapsed=0;aiTimer=1.5;stealCooldown=0;move={x:0,y:0};homeScore=c.homeScore;awayScore=c.awayScore;timeoutsRemaining=c.timeoutsRemaining;teamFouls=c.teamFouls||{home:0,away:0};inbound=null;shotClock=24;shotClockShotInFlight=false;lastClockWarning=24;seriesGameShots=c.seriesGameShots||[];
 resetRecordAlerts();resetMatchPresentation();givePossession(c.possession,teamFor(c.possession).find(p=>p.name===c.receiver)||teamFor(c.possession)[0]);if(c.backcourt?.side===c.possession)backcourtState={...c.backcourt};if(c.possession==='away')controlled=home.find(p=>p.name===c.controlledName&&eligibleOnCourt(p))||home.find(eligibleOnCourt)||home[0];running=true;paused=true;quarterBreak=true;controls.reset();controls.setActionsVisible(false);setInGameMenu(true);ui.overlay.classList.add('hidden');ui.home.textContent=homeScore;ui.away.textContent=awayScore;ui.period.textContent=currentQuarter===7?'SD':currentQuarter>4?'OT'+(currentQuarter-4):'Q'+currentQuarter;ui.clock.textContent=Math.floor(remaining/60)+':'+String(Math.floor(remaining%60)).padStart(2,'0');ui.shotClock.textContent='24';ui.timeout.textContent='TIMEOUT · '+timeoutsRemaining;
 defensePicker.value=managerData.defensiveScheme||'Man-to-man';document.getElementById('timeout-title').textContent='GAME RESTORED';document.getElementById('timeout-message').textContent='Resume from the saved quarter break.';refreshBreakStats();ui.pause.classList.remove('hidden');startMusic();startCrowd();return true;
}
function openLoadedCareer(){if(managerCareer.retired)loadedQuarterCheckpoint=null;if(loadedQuarterCheckpoint){try{if(restoreQuarterCheckpoint())return;}catch(e){console.warn('Quarter restore failed',e);running=false;paused=false;quarterBreak=false;activeSeasonFixture=null;rebuildTeams();}}ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}
function saveCareer(){if(!careerStarted||practiceMode||careerSlotRemoved)return false;if(running&&!quarterBreak)return true;try{home.concat(benchPlayers).forEach(p=>fixedPlayerPotential(p.name,p.stats));const payload={version:1,quarterCheckpoint:makeQuarterCheckpoint(),franchise:homeTeam.short,opponent:awayTeam.short,teamRosters:TEAMS.map(t=>({short:t.short,roster:t.roster.slice()})),homePlayers:home.map(p=>({name:p.name,stats:p.stats})),benchPlayers:benchPlayers.map(p=>({name:p.name,stats:p.stats})),freeAgents,coaching,managerData,managerCareer,seasonState:managerCareer.archivedSeasons.includes(seasonState.seasonNumber)?{...seasonState,playerGameHistory:[]}:seasonState};const encoded=encodeCareerSave(payload);if(localStorage.getItem(CAREER_SAVE_KEY)!==encoded)localStorage.setItem(CAREER_SAVE_KEY,encoded);ui.status.textContent='SAVED';document.getElementById('career-save-warning')?.remove();return true;}catch(e){ui.status.textContent='SAVE ERROR';showCareerSaveWarning(e);console.warn('Career save failed',e);return false;}}
window.addEventListener('pagehide',()=>{manualPause(true);saveCareer();});
window.addEventListener('beforeunload',()=>saveCareer());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){manualPause(true);saveCareer();}});
// Safety-net autosave: keeps the latest career state even if a UI action misses an explicit save.
setInterval(()=>{if(careerStarted)saveCareer();},5000);
function loadCareer(){try{const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return false;const d=decodeCareerSave(raw,true);if(!d||d.version!==1||!Array.isArray(d.teamRosters)||!d.seasonState)return false;d.teamRosters.forEach(x=>{const t=TEAMS.find(v=>v.short===x.short);if(t&&Array.isArray(x.roster))t.roster=x.roster.slice(0,40);});homeTeam=TEAMS.find(t=>t.short===d.franchise)||homeTeam;awayTeam=TEAMS.find(t=>t.short===d.opponent&&t!==homeTeam)||TEAMS.find(t=>t.short==='LA'&&t!==homeTeam)||TEAMS.find(t=>t!==homeTeam);rebuildTeams();(d.homePlayers||[]).forEach(x=>{const p=home.find(v=>v.name===x.name);if(p&&x.stats)p.stats={...p.stats,...x.stats};});(d.benchPlayers||[]).forEach(x=>{const p=benchPlayers.find(v=>v.name===x.name);if(p&&x.stats)p.stats={...p.stats,...x.stats};});if(Array.isArray(d.freeAgents))freeAgents.splice(0,freeAgents.length,...d.freeAgents);if(d.coaching)Object.assign(coaching,d.coaching);if(d.managerData)Object.assign(managerData,d.managerData);managerData.playoffGameArchive=Array.isArray(d.managerData?.playoffGameArchive)?d.managerData.playoffGameArchive:[];managerData.lastDraftOfferKey=d.managerData?.lastDraftOfferKey??null;managerData.dismissedDraftOfferKey=d.managerData?.dismissedDraftOfferKey??null;managerData.trophyCelebrationKey=d.managerData?.trophyCelebrationKey??null;delete managerData.sponsorIncome;delete managerData.ticketIncome;if(d.managerCareer)Object.assign(managerCareer,d.managerCareer);managerCareer.careerStartSeason=Number(managerCareer.careerStartSeason)||1;managerCareer.currentWinStreak=Number(managerCareer.currentWinStreak)||0;managerCareer.longestWinStreak=Number(managerCareer.longestWinStreak)||0;managerCareer.teamsManaged=managerCareer.teamsManaged||[];managerCareer.awards=managerCareer.awards||[];managerCareer.history=managerCareer.history||[];managerCareer.countedGames=managerCareer.countedGames||[];managerCareer.countedPlayoffSeries=managerCareer.countedPlayoffSeries||[];managerCareer.archivedSeasons=managerCareer.archivedSeasons||[];managerCareer.playerSeasonHistory=managerCareer.playerSeasonHistory||[];managerCareer.playerGameHistory=managerCareer.playerGameHistory||[];managerCareer.playerAwards=managerCareer.playerAwards||[];managerCareer.seasonsManaged=managerCareer.history.length;managerData.coachingCredentials=Number(managerData.coachingCredentials)||0;managerData.salaryCap=Number(managerData.salaryCap)||30000000;managerData.scoutedPlayers=managerData.scoutedPlayers||{};managerData.scoutingReports=managerData.scoutingReports||[];managerData.tradeHistory=managerData.tradeHistory||[];delete seasonState.contractsSettledSeason;Object.assign(seasonState,d.seasonState);seasonState.showDraftedProspects=d.seasonState.showDraftedProspects===true;seasonState.draftSort=['rating','position'].includes(d.seasonState.draftSort)?d.seasonState.draftSort:'original';/* Older offseason saves cannot distinguish expiring deals from newly signed ones. Preserve their terms for this transition. */if(seasonState.contractsSettledSeason==null&&['draft','complete'].includes(seasonState.phase))seasonState.contractsSettledSeason=seasonState.seasonNumber;if(Array.isArray(seasonState.hallOfFame)&&seasonState.hallOfFame.some(e=>!e.playerId&&!e.playerName)){seasonState.championHistory=seasonState.championHistory||[];seasonState.championHistory.push(...seasonState.hallOfFame.filter(e=>!e.playerId&&!e.playerName));seasonState.hallOfFame=seasonState.hallOfFame.filter(e=>e.playerId||e.playerName);}seasonState.playerGameHistory=Array.isArray(seasonState.playerGameHistory)?seasonState.playerGameHistory:[];seasonState.hallOfFame=Array.isArray(seasonState.hallOfFame)?seasonState.hallOfFame:[];seasonState.retiredPlayers=Array.isArray(seasonState.retiredPlayers)?seasonState.retiredPlayers:[];seasonState.championHistory=Array.isArray(seasonState.championHistory)?seasonState.championHistory:[];recoverChampionshipFinalsHistory();if(!Number.isFinite(seasonState.scoutingLimit))seasonState.scoutingLimit=5+2*(Math.max(1,Math.min(5,coaching.headCoach.level||1))-1);if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=seasonState.scoutingLimit;seasonState.trainingAssignments=seasonState.trainingAssignments||{};Object.values(seasonState.playerStats||{}).forEach(p=>{['starts','min','oreb','dreb','blk','tov','pf','fgm','fga','tpm','tpa','ftm','fta'].forEach(k=>{if(!Number.isFinite(p[k]))p[k]=0;});});
seasonState.injuryEvents=Array.isArray(seasonState.injuryEvents)?seasonState.injuryEvents:[];
seasonState.scheduleSelectedDay=Math.max(1,Math.min(30,Number(seasonState.scheduleSelectedDay)||coaching.day||1));
if(Array.isArray(seasonState.fixtures)&&seasonState.fixtures.length>19){
 seasonState.fixtures=seasonState.fixtures.slice(0,19);
}
if(Array.isArray(seasonState.fixtures)&&seasonState.fixtures.length===19){
 const gameDays=[1,2,4,5,7,8,10,11,13,14,16,17,19,20,22,23,25,27,30];
 seasonState.fixtures.forEach((round,i)=>{round.round=i+1;round.day=gameDays[i];});
 seasonState.round=Math.min(Number(seasonState.round)||0,19);
 // Rebuild standings from retained fixtures so removed rematches do not count toward the new season record.
 seasonState.standings=Object.fromEntries(TEAMS.map(t=>[t.short,{w:0,l:0,pf:0,pa:0,conference:t.conference}]));
 seasonState.fixtures.forEach(round=>round.games.forEach(game=>{if(!game.played)return;const h=seasonState.standings[game.home],a=seasonState.standings[game.away];if(!h||!a)return;h.pf+=game.homeScore;h.pa+=game.awayScore;a.pf+=game.awayScore;a.pa+=game.homeScore;if(game.homeScore>game.awayScore){h.w++;a.l++;}else{a.w++;h.l++;}}));
 if(seasonState.round>=19&&seasonState.phase==='regular')startPlayoffs();
}
seasonState.hallOfFame=seasonState.hallOfFame||[];if(['scouting','contracts','freeagents'].includes(seasonState.view))seasonState.view='roster';seasonState.dashboardConference=seasonState.dashboardConference||homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');rememberDraftOrigins();recoverChampionshipMvpHistory();normalizeEmergencyReplacements();if(!d.quarterCheckpoint)prepareContractedLineup();refreshFranchiseJerseys();loadedQuarterCheckpoint=d.quarterCheckpoint||null;ui.status.textContent='CAREER LOADED';return true;}catch(e){console.warn('Career load failed',e);return false;}}
const seasonTeamByCode=Object.fromEntries(TEAMS.map(t=>[t.short,t]));
function makeRoundRobin(list){
 const rotation=list.slice();if(rotation.length%2)rotation.push(null);const rounds=[];const n=rotation.length;const homeCount=Object.fromEntries(list.map(t=>[t.short,0]));
 for(let r=0;r<n-1;r++){const games=[];for(let i=0;i<n/2;i++){const a=rotation[i],b=rotation[n-1-i];if(a&&b){const aHome=homeCount[a.short]<homeCount[b.short]||(homeCount[a.short]===homeCount[b.short]&&(r+i)%2===0);const home=aHome?a:b,away=aHome?b:a;games.push({home:home.short,away:away.short,played:false,homeScore:null,awayScore:null});homeCount[home.short]++;}}rounds.push(games);rotation.splice(1,0,rotation.pop());}
 return rounds;
}
function shuffledRounds(rounds,random=Math.random){
 const copy=rounds.slice();for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;
}
function buildSeasonSchedule(){
 // 20 teams create a 19-round single round robin: every franchise meets all 19 opponents once.
 // The circle rotation already gives each team either 9 or 10 home games (the closest possible balance).
 const rounds=shuffledRounds(makeRoundRobin(TEAMS));
 // Natural pro-basketball rhythm: back-to-backs, single rest days and occasional two-day breaks.
 const gameDays=[1,2,4,5,7,8,10,11,13,14,16,17,19,20,22,23,25,27,30];
 seasonState.fixtures=rounds.map((games,index)=>({round:index+1,day:gameDays[index],games}));
}
function initSeasonStats(){
 seasonState.finalsPlayerStats={};
 seasonState.standings=Object.fromEntries(TEAMS.map(t=>[t.short,{w:0,l:0,pf:0,pa:0,conference:t.conference}]));
 seasonState.playerStats={};seasonState.playerGameHistory=seasonState.playerGameHistory||[];TEAMS.forEach(t=>{t.roster.forEach((name,i)=>{const id=t.short+'-'+i;seasonState.playerStats[id]={team:t.short,name,gp:0,starts:0,min:0,pts:0,oreb:0,dreb:0,reb:0,ast:0,stl:0,blk:0,tov:0,pf:0,fgm:0,fga:0,tpm:0,tpa:0,ftm:0,fta:0};});});
}
function simulationDay(){
 return seasonState.phase==='regular'?(seasonState.fixtures[seasonState.round]?.day??coaching.day):null;
}
function simulatedPlayerFatigue(p){
 const day=simulationDay(),gap=day===null||p.simFatigueDay==null?2:Math.max(0,day-p.simFatigueDay);
 return Math.max(0,(p.simFatigue||0)-gap*7);
}
function aiPlayerEligible(name,index=0){
 const p=leaguePlayerProfile(name,index);
 return !contractExpired(name)&&!(p.injuryDaysRemaining>0)&&!(p.developmentRecoveryGames>0);
}
function ensureAIEligibleRoster(team){
 if(!team||team===homeTeam)return 0;
 const healthy=team.roster.filter((n,i)=>aiPlayerEligible(n,i)&&!isEmergencyReplacement(n));
 const emergency=team.roster.filter(isEmergencyReplacement);
 const needed=Math.max(0,5-healthy.length);
 const keep=emergency.filter(n=>aiPlayerEligible(n)).slice(0,needed);
 for(const n of emergency)if(!keep.includes(n)){delete managerData.contracts[n];}
 team.roster=team.roster.filter(n=>!isEmergencyReplacement(n)||keep.includes(n));
 const absentPositions=positions.filter(pos=>!healthy.some(n=>leaguePlayerProfile(n).position===pos));
 while(keep.length<needed){
  let serial=1,name;do{name='Emergency '+team.short+' S'+seasonState.seasonNumber+'-'+serial++;}while(managerData.leaguePlayerProfiles?.[name]||TEAMS.some(t=>t.roster.includes(name)));
  const pos=absentPositions[keep.length]||positions[(healthy.length+keep.length)%5],stats=emergencyReplacementStats(positions.indexOf(pos));
  managerData.contracts[name]={salary:0,years:1,bonus:0};
  (managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}))[name]={...stats,position:pos,overall:40,potential:40,emergencyReplacement:true};
  (managerData.fixedPlayerPotentials||(managerData.fixedPlayerPotentials={}))[name]=40;
  team.roster.push(name);keep.push(name);recordFranchiseArrival(team,name);
 }
 // Promote eligible players without deleting injured contractual players.
 const starters=team.roster.filter((n,i)=>aiPlayerEligible(n,i)),inactive=team.roster.filter(n=>!starters.includes(n));
 team.roster=starters.concat(inactive);
 return starters.length;
}
function simulatedTeamProfile(team){
 const user=team===homeTeam;
 const available=team.roster.map((name,i)=>{
  const actual=user?activePlayerByName(name):null,p=actual?.stats||leaguePlayerProfile(name,i);
  const injured=contractExpired(name)||(p.injuryDaysRemaining||0)>0||(p.developmentRecoveryGames||0)>0;
  const fatigue=user?((100-(p.stamina??100))*.55+(100-(p.condition??100))*.45):simulatedPlayerFatigue(p)+(100-(p.condition??100))*.25;
  const quality=['shooting','finishing','defense','passing','rebounding','strength'].reduce((s,k)=>s+(p[k]??70),0)/6;
  return {p,injured,fatigue,quality,index:i};
 }).sort((a,b)=>Number(a.injured)-Number(b.injured)||(b.quality-b.fatigue*.14+(b.index<5?3:0))-(a.quality-a.fatigue*.14+(a.index<5?3:0)));
 const healthy=available.filter(x=>!x.injured),rotation=healthy.slice(0,8);
 const missing=Math.max(0,5-rotation.length);
 const totalWeight=rotation.reduce((s,x,i)=>s+(i<5?1:.32),0)||1;
 const avg=k=>rotation.reduce((s,x,i)=>s+(x.p[k]??(k==='threePoint'?x.p.shooting??70:70))*(i<5?1:.32),0)/totalWeight||50;
 const fatigue=rotation.reduce((s,x,i)=>s+x.fatigue*(i<5?1:.32),0)/totalWeight;
 const coach=user?{pace:1,perimeter:0,post:0,pass:0,defense:0,adaptability:1}:opponentCoach(team);
 const experience=user?0:managerData.opponentCoachCareers?.[coach.id]?.seasons??0;
 const coachingQuality=user?(coaching.headCoach.vacant?45:50+(coaching.headCoach.level||1)*8):clamp(65+coach.adaptability*10+Math.min(15,experience)*.8,50,95);
 const chemistry=franchiseChemistry(team);
 const penalty=missing*4+fatigue*.12;
 const outside=avg('threePoint')*.8+avg('passing')*.2;
 const inside=avg('finishing')*.55+avg('strength')*.25+avg('rebounding')*.2;
 const perimeterDefense=avg('defense')*.75+avg('speed')*.25;
 const interiorDefense=avg('defense')*.5+avg('rebounding')*.3+avg('strength')*.2;
 const outsideShare=clamp(.45+(outside-inside)*.009+(coach.perimeter-coach.post)*.012,.22,.72);
 return {outside,inside,perimeterDefense,interiorDefense,outsideShare,pace:coach.pace,chemistry,coachingQuality,penalty,depth:Math.min(3,Math.max(0,healthy.length-5)),passing:avg('passing'),rebounding:avg('rebounding')};
}
function courtAdvantageFromLoyalty(loyalty,playoff){
 const fan=Math.max(0,Math.min(1,(loyalty+20)/50));
 return .008+.014*fan+(playoff?.008:0);
}
let matchHomeCourtBonus=0;
function refreshHomeCourtBonus(){
 const host=activeSeasonFixture&&seasonTeamByCode[activeSeasonFixture.home];
 matchHomeCourtBonus=host&&!practiceMode?courtAdvantageFromLoyalty(franchiseLongTermFanLoyalty(host),!!activeSeasonFixture.playoffKey):0;
}
function liveHomeCourtBonus(player){
 if(practiceMode||!activeSeasonFixture)return 0;
 const team=player.side==='home'?homeTeam:awayTeam;
 return team.short===activeSeasonFixture.home?matchHomeCourtBonus:0;
}
function opponentOverallRating(team){
 const roster=team.roster||[];
 return Math.round(roster.reduce((sum,name,i)=>{const p=leaguePlayerProfile(name,i);return sum+playerOverall({stats:p});},0)/Math.max(1,roster.length));
}
function simulateSeasonScorePair(a,b,playoff=seasonState.phase!=='regular'){
 ensureAIEligibleRoster(a);ensureAIEligibleRoster(b);
 const x=simulatedTeamProfile(a),y=simulatedTeamProfile(b),pace=((x.pace+y.pace)/2-1)*14;
 const score=(u,v)=>{
  const offense=u.outside*u.outsideShare+u.inside*(1-u.outsideShare);
  const defense=v.perimeterDefense*u.outsideShare+v.interiorDefense*(1-u.outsideShare);
  const expected=90+pace+(offense-75)*.85-(defense-75)*.7+(u.passing-75)*.18+(u.rebounding-v.rebounding)*.2+(u.chemistry-50)*.075+(u.coachingQuality-70)*.12+u.depth*.65-u.penalty+v.penalty*.65;
  const variation=(Math.random()+Math.random()+Math.random()-1.5)*25;
  return Math.round(clamp(expected+variation,45,145));
 };
 let as=score(x,y)+Math.round(courtAdvantageFromLoyalty(franchiseLongTermFanLoyalty(a),playoff)*100),bs=score(y,x);
 if(as===bs){if(Math.random()<.5)as++;else bs++;}
 return [as,bs];
}
function simulatedBoxScore(team,score,opponent){
 const user=team===homeTeam,coach=user?{perimeter:0,post:0,pass:0}:opponentCoach(team);
 const profile=simulatedTeamProfile(team),defense=opponent?simulatedTeamProfile(opponent):{perimeterDefense:75,interiorDefense:75};
 const players=team.roster.map((name,i)=>{
  const actual=user?activePlayerByName(name):null,p=actual?.stats||leaguePlayerProfile(name,i),position=actual?.position||p.position||positions[i%5];
  const injured=contractExpired(name)||(p.injuryDaysRemaining||0)>0||(p.developmentRecoveryGames||0)>0;
  const fatigue=user?100-(p.stamina??100):simulatedPlayerFatigue(p);
  const quality=['shooting','finishing','defense','passing','rebounding','strength'].reduce((s,k)=>s+(p[k]??70),0)/6;
  return {name,p,position,injured,fatigue,quality,index:i,t:playerTendencies({name,position}),min:0,pts:0,reb:0,oreb:0,dreb:0,ast:0,stl:0,blk:0,tov:0,pf:0,fgm:0,fga:0,tpm:0,tpa:0,ftm:0,fta:0};
 }).filter(x=>!x.injured).sort((a,b)=>(b.quality-b.fatigue*.14+(b.index<5?3:0))-(a.quality-a.fatigue*.14+(a.index<5?3:0))).slice(0,8);
 if(!players.length)return [];
 const rating=(x,k,fallback=70)=>x.p[k]??fallback;
 const choose=(list,weight)=>{
  const w=list.map(x=>Math.max(0,weight(x))),total=w.reduce((a,b)=>a+b,0);
  if(!list.length||!total)return null;
  let target=Math.random()*total;for(let i=0;i<list.length;i++){target-=w[i];if(target<0)return list[i];}return list.at(-1);
 };
 // Allocate a complete rotation without exceeding 48 minutes per player.
 const totalMinutes=Math.min(240,players.length*48);
 for(let i=0;i<totalMinutes;i++){
  const x=choose(players.filter(x=>x.min<48),x=>(players.indexOf(x)<5?2.1:1)*Math.max(.25,1-x.fatigue/110)*(x.quality/75));
  if(x)x.min++;
 }
 const usage=x=>x.min*x.t.shoot*Math.pow(Math.max(20,(rating(x,'shooting')+rating(x,'finishing'))/2)/75,2);
 let remaining=score;
 while(remaining>0){
  const x=choose(players,usage);if(!x)break;
  const outside=rating(x,'threePoint',rating(x,'shooting')),inside=rating(x,'finishing');
  const outsideChance=clamp(profile.outsideShare*x.t.outside+(outside-inside)*.008+(defense.interiorDefense-defense.perimeterDefense)*.006,.08,.8);
  const points=remaining===1||Math.random()<.12?1:remaining>=3&&Math.random()<outsideChance?3:2;
  remaining-=points;x.pts+=points;
  if(points===1){x.ftm++;x.fta++;}else{x.fgm++;x.fga++;if(points===3){x.tpm++;x.tpa++;}
   if(Math.random()<clamp(.55+coach.pass*.025+(profile.passing-75)*.006,.3,.8)){
    const passer=choose(players.filter(y=>y!==x),y=>y.min*y.t.pass*Math.pow(rating(y,'passing')/75,3)*(y.position==='PG'?1.5:1));
    if(passer)passer.ast++;
   }
  }
 }
 for(const x of players){
  const two=x.fgm-x.tpm,three=x.tpm;
  const p2=clamp(.5+(rating(x,'finishing')-defense.interiorDefense)*.005,.32,.72);
  const p3=clamp(.34+(rating(x,'threePoint',rating(x,'shooting'))-defense.perimeterDefense)*.004,.2,.52);
  const ft=clamp(.75+(rating(x,'freeThrow',rating(x,'shooting'))-75)*.005,.5,.95);
  const attempts=(made,p)=>made?Math.max(made,Math.round(made/p*(.85+Math.random()*.3))):0;
  x.tpa=attempts(three,p3);x.fga=attempts(two,p2)+x.tpa;x.fta=attempts(x.ftm,ft);
 }
 const allocate=(count,key,weight)=>{for(let i=0;i<count;i++){const x=choose(players,weight);if(x)x[key]++;}};
 const rebounds=Math.round(clamp(42+(profile.rebounding-(opponent?simulatedTeamProfile(opponent).rebounding:75))*.3+Math.random()*10-5,22,60));
 allocate(Math.round(rebounds*.27),'oreb',x=>x.min*Math.pow(rating(x,'rebounding')/75,3)*(rating(x,'height',78)/78)**3);
 allocate(rebounds-Math.round(rebounds*.27),'dreb',x=>x.min*Math.pow(rating(x,'rebounding')/75,3)*(rating(x,'height',78)/78)**3);
 allocate(5+Math.floor(Math.random()*6),'stl',x=>x.min*x.t.aggression*Math.pow(rating(x,'stealing',rating(x,'defense'))/75,3));
 allocate(2+Math.floor(Math.random()*5),'blk',x=>x.min*Math.pow(rating(x,'blocking',rating(x,'defense'))/75,2)*(rating(x,'height',78)/78)**5);
 allocate(9+Math.floor(Math.random()*8),'tov',x=>usage(x)*x.t.risk*75/Math.max(40,rating(x,'passing')));
 allocate(12+Math.floor(Math.random()*8),'pf',x=>x.pf<6?x.min*x.t.aggression*(105-rating(x,'defense')*.5):0);
 players.forEach(x=>{x.reb=x.oreb+x.dreb;});
 return players;
}
function playedBoxScore(team){
 const squad=team===homeTeam?home.concat(benchPlayers):away.concat(opponentBench);
 return squad.map(p=>{
  const b=gameStat(p);
  return {...b,name:p.name,min:p.stats.minutesPlayed||0,pf:b.fouls||0};
 }).filter(x=>x.started||x.min>0||x.pts||x.fga||x.fta||x.reb||x.ast||x.stl||x.blk||x.pf||x.tov);
}
function updateSeasonPlayerStats(team,score,game,opponentScore,actualBox=null){
 const opponent=game?seasonTeamByCode[game.home===team.short?game.away:game.home]:null;
 const box=actualBox??simulatedBoxScore(team,score,opponent);
 const keys=['min','pts','reb','oreb','dreb','ast','stl','blk','tov','pf','fgm','fga','tpm','tpa','ftm','fta'];
 for(const [i,x] of box.entries()){
  let row=Object.values(seasonState.playerStats).find(p=>p.name===x.name&&p.team===team.short);
  if(!row){const key=team.short+'-player-'+x.name;row=seasonState.playerStats[key]={team:team.short,name:x.name,gp:0,starts:0};}
  if((x.min||0)<=0&&!(x.started||['pts','reb','ast','stl','blk','fga','fta','pf','tov'].some(k=>x[k]>0)))continue;
  row.gp=(row.gp||0)+1;row.starts=(row.starts||0)+((actualBox?x.started:i<5)?1:0);
  for(const k of keys)row[k]=(row[k]||0)+(x[k]||0);
  if(game){seasonState.playerGameHistory=seasonState.playerGameHistory||[];seasonState.playerGameHistory.push({season:seasonState.seasonNumber,game:Number(game.round||seasonState.round+1),team:team.short,name:x.name,opponent:opponent?.short,score,opponentScore:Number(opponentScore)||0,...Object.fromEntries(keys.map(k=>[k,x[k]||0]))});}
 }
 return box;
}

playNextButton.addEventListener('click',()=>advanceDashboardDay());

function playNextFranchiseFixture(){if(seasonState.phase!=='regular'||running)return;if(emergencyRosterPlan().needed){openTipOffRoster();return;}captureFanExpectations();let round=seasonState.fixtures[seasonState.round];while(round&&round.games.every(g=>g.played)&&seasonState.round<19){seasonState.round++;round=seasonState.fixtures[seasonState.round];}if(!round){if(seasonState.round>=19&&seasonState.phase==='regular')startPlayoffs();renderSeasonPanel();return;}const fixture=round.games.find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));if(!fixture){simulateRound(round);seasonState.round++;if(seasonState.round===19)startPlayoffs();seasonState.lastResult='Round simulated.';saveCareer();renderSeasonPanel();return;}activeSeasonFixture=fixture;awayTeam=seasonTeamByCode[fixture.home===homeTeam.short?fixture.away:fixture.home];rebuildOpponent();ui.overlay.classList.remove('hidden');ui.overlay.classList.add('pregame-ready');document.querySelector('#start-btn').hidden=false;document.querySelector('#start-btn').textContent='TIP OFF';document.getElementById('pregame-back-btn').hidden=false;pregameJerseyPicker();document.querySelector('.manager-start-panel .eyebrow').textContent='SEASON GAME';document.querySelector('.manager-start-panel h1').innerHTML=homeTeam.name+' <em>VS</em> '+awayTeam.name;document.querySelector('.manager-start-panel p').textContent=(fixture.home===homeTeam.short?'HOME':'AWAY')+' · Opponent record: '+(seasonState.standings[awayTeam.short]?.w||0)+'–'+(seasonState.standings[awayTeam.short]?.l||0)+' · Your starting five are ready.';document.getElementById('career-home').hidden=true;document.getElementById('team-picker').hidden=true;document.querySelector('.manager-start-panel small').hidden=true;seasonPanel.classList.remove('open');seasonActionBar.classList.remove('visible');setMessage('SEASON GAME · '+homeTeam.name+' VS '+awayTeam.name);}
function completeSeasonFixture(){const g=activeSeasonFixture;if(!g)return;recordAIPlayerDevelopment(awayTeam,true,awayScore>homeScore);if(g.playoffKey){if(g.playoffKey==='Championship Finals'){recordFinalsBox(homeTeam,playedBoxScore(homeTeam));recordFinalsBox(awayTeam,playedBoxScore(awayTeam));}savePlayoffScout();activeSeasonFixture=null;recordPlayoffGame(g.playoffKey,homeScore>=awayScore);settleFranchiseGame();saveCareer();return;}saveRegularScout();const franchiseIsHome=g.home===homeTeam.short;g.homeScore=franchiseIsHome?homeScore:awayScore;g.awayScore=franchiseIsHome?awayScore:homeScore;g.played=true;if(g.home===homeTeam.short||g.away===homeTeam.short)managerCareerRecordGame({...g,round:seasonState.round+1});const sh=seasonState.standings[g.home],sa=seasonState.standings[g.away];sh.pf+=g.homeScore;sh.pa+=g.awayScore;sa.pf+=g.awayScore;sa.pa+=g.homeScore;if(g.homeScore>g.awayScore){sh.w++;sa.l++;}else{sa.w++;sh.l++;}updateSeasonPlayerStats(seasonTeamByCode[g.home],g.homeScore,g,g.awayScore,playedBoxScore(seasonTeamByCode[g.home]));updateSeasonPlayerStats(seasonTeamByCode[g.away],g.awayScore,g,g.homeScore,playedBoxScore(seasonTeamByCode[g.away]));const round=seasonState.fixtures[seasonState.round];if(round){simulateRound(round);seasonState.round++;}if(seasonState.round===19)startPlayoffs();seasonState.lastResult='Your game: '+homeTeam.name+' '+homeScore+' – '+awayScore+' '+awayTeam.name+'. Other games in the round were simulated.'+(liveRecordHighlights.size?' · NEW FRANCHISE RECORDS: '+[...liveRecordHighlights.values()].map(recordAlertText).join(' | '):'');liveRecordBaseline=null;activeSeasonFixture=null;settleFranchiseGame();saveCareer();}
function simulateRound(round){
 if(!round)return;captureFanExpectations();let franchiseFixtureSimulated=false;round.games.forEach(g=>{if(g.played)return;if(g.home===homeTeam.short||g.away===homeTeam.short)franchiseFixtureSimulated=true;const a=seasonTeamByCode[g.home],b=seasonTeamByCode[g.away];const [as,bs]=simulateSeasonScorePair(a,b);
  g.homeScore=as;g.awayScore=bs;g.played=true;if(g.home===homeTeam.short||g.away===homeTeam.short)managerCareerRecordGame({...g,round:seasonState.round+1});const sa=seasonState.standings[g.home],sb=seasonState.standings[g.away];sa.pf+=as;sa.pa+=bs;sb.pf+=bs;sb.pa+=as;if(as>bs){sa.w++;sb.l++;}else{sb.w++;sa.l++;}const boxA=updateSeasonPlayerStats(a,as,g,bs),boxB=updateSeasonPlayerStats(b,bs,g,as);recordAIPlayerDevelopment(a,false,as>bs,boxA);recordAIPlayerDevelopment(b,false,bs>as,boxB);
  });if(franchiseFixtureSimulated)settleFranchiseGame(false);
}
function standingsOrder(x,y){return y.w-x.w||(y.pf-y.pa)-(x.pf-x.pa);}
function sortedConference(conf){return leagueStandingTeams(TEAMS,seasonState.standings,conf);}
function leagueStandingTeams(teams,standings,conference='All'){
 return teams.filter(t=>conference==='All'||t.conference===conference).slice().sort((a,b)=>standingsOrder(standings[a.short]||{w:0,l:0,pf:0,pa:0},standings[b.short]||{w:0,l:0,pf:0,pa:0})||a.short.localeCompare(b.short));
}
function recentTeamForm(fixtures,code,limit=5){
 const games=fixtures.slice().sort((a,b)=>a.round-b.round).flatMap(r=>r.games||[]).filter(g=>g.played&&(g.home===code||g.away===code)&&Number.isFinite(g.homeScore)&&Number.isFinite(g.awayScore)).slice(-limit);
 return games.map(g=>(g.home===code?g.homeScore>g.awayScore:g.awayScore>g.homeScore)?'W':'L');
}
function playoffProjection(teams,standings,fixtures,seeds=null){
 const result={},remaining=fixtures.flatMap(r=>r.games||[]).filter(g=>!g.played);
 const rate=code=>{const st=standings[code]||{w:0,l:0};return (st.w+2)/(st.w+st.l+4);};
 for(const t of teams){const st=standings[t.short]||{w:0,l:0,pf:0,pa:0};result[t.short]={wins:st.w,remaining:0,expected:st.w,diff:st.pf-st.pa};}
 for(const g of remaining){const a=result[g.home],b=result[g.away];if(!a||!b)continue;const x=rate(g.home),y=rate(g.away),p=x*(1-y)/(x*(1-y)+y*(1-x));a.expected+=p;b.expected+=1-p;a.remaining++;b.remaining++;}
 for(const conf of [...new Set(teams.map(t=>t.conference))]){
  const pool=teams.filter(t=>t.conference===conf),ranked=pool.slice().sort((a,b)=>result[b.short].expected-result[a.short].expected||result[b.short].diff-result[a.short].diff||a.short.localeCompare(b.short));
  ranked.forEach((t,i)=>{const q=result[t.short],others=pool.filter(x=>x.short!==t.short).map(x=>result[x.short]);q.rank=i+1;const ahead=others.filter(x=>x.wins>q.wins+q.remaining).length,threats=others.filter(x=>x.wins+x.remaining>=q.wins).length;
   q.status=seeds?.[conf]?(seeds[conf].includes(t.short)?'QUALIFIED':'ELIMINATED'):!q.remaining&&!remaining.length?(i<4?'QUALIFIED':'ELIMINATED'):ahead>=4?'ELIMINATED':threats<4?'CLINCHED':i<4?'PROJECTED IN':'PROJECTED OUT';
  });
 }return result;
}
function renderExpandedStandings(){
 const conf=['Eastern','Western','All'].includes(seasonState.dashboardConference)?seasonState.dashboardConference:homeTeam.conference||'Eastern';
 const switcher=document.createElement('div');switcher.className='season-tabs';
 for(const c of ['Eastern','Western','All']){const b=seasonButton(c==='All'?'FULL LEAGUE':c.toUpperCase(),()=>{seasonState.dashboardConference=c;renderSeasonPanel();});if(c===conf)b.classList.add('active');switcher.appendChild(b);}seasonPanel.appendChild(switcher);
 const teams=leagueStandingTeams(TEAMS,seasonState.standings,conf),projections=playoffProjection(TEAMS,seasonState.standings,seasonState.fixtures,seasonState.playoffSeeds);
 seasonPanel.appendChild(managerCard('PLAYOFF OUTLOOK','Top four per conference. Projected wins use current win-loss form and remaining opponents, not guaranteed probabilities. Early-season projections are provisional.'));
 const wrap=document.createElement('div');wrap.style.overflowX='auto';const table=document.createElement('table');table.style.cssText='width:100%;min-width:660px;font-size:12px';wrap.appendChild(table);
 const heading=document.createElement('tr');for(const v of ['#','TEAM','W','L','WIN%','GB','PF','PA','DIFF','LAST 5','PROJ W','PLAYOFF OUTLOOK']){const th=document.createElement('th');th.textContent=v;heading.appendChild(th);}table.appendChild(heading);
 const first=seasonState.standings[teams[0]?.short]||{w:0,l:0};
 teams.forEach((t,i)=>{const st=seasonState.standings[t.short]||{w:0,l:0,pf:0,pa:0},q=projections[t.short],gp=st.w+st.l,gb=i===0?'—':Math.max(0,(first.w-st.w+st.l-first.l)/2).toFixed(1);const row=document.createElement('tr');if(['QUALIFIED','CLINCHED','PROJECTED IN'].includes(q.status))row.classList.add('playoff-qualifier');if(t.short===homeTeam.short)row.classList.add('my-team');
  for(const v of [i+1,t.city+' '+t.name,st.w,st.l,gp?(100*st.w/gp).toFixed(1)+'%':'—',gb,st.pf,st.pa,(st.pf-st.pa>0?'+':'')+(st.pf-st.pa),recentTeamForm(seasonState.fixtures,t.short).join(' ')||'—',q.expected.toFixed(1),q.status]){const td=document.createElement('td');td.textContent=String(v);row.appendChild(td);}
  row.onclick=()=>{seasonState.selectedStandingsTeam=t.short;renderSeasonPanel();};table.appendChild(row);
 });seasonPanel.appendChild(wrap);
 const selected=teams.find(t=>t.short===seasonState.selectedStandingsTeam)||teams.find(t=>t===homeTeam)||teams[0];if(selected){const q=projections[selected.short];seasonPanel.appendChild(managerCard('SELECTED TEAM · '+selected.city+' '+selected.name,q.status+' · projected conference seed '+q.rank+' · '+q.remaining+' games remaining'));}
}
function playoffBracketNodes(seeds,series){
 const e=seeds?.Eastern||[],w=seeds?.Western||[];
 const node=(key,a,b,target)=>{const v=series[key];return {key,a:v?.a||a||null,b:v?.b||b||null,aw:v?.aw||0,bw:v?.bw||0,target:v?.target||target,done:!!v?.done,winner:v?.winner||null};};
 const e1=node('East First Round 1',e[0],e[3],1),e2=node('East First Round 2',e[1],e[2],1),w1=node('West First Round 1',w[0],w[3],1),w2=node('West First Round 2',w[1],w[2],1);
 const ef=node('Eastern Conference Finals',e1.winner,e2.winner,2),wf=node('Western Conference Finals',w1.winner,w2.winner,2),f=node('Championship Finals',ef.winner,wf.winner,2);
 return {e1,e2,w1,w2,ef,wf,f};
}
function playoffTeamLogo(team,eliminated=false){
 const logo=document.createElement('span');logo.className='playoff-team-logo';logo.setAttribute('role','img');logo.setAttribute('aria-label',team.name+' logo');
 const size=eliminated?16:24;logo.dataset.logoSize=String(size);logo.style.cssText='display:inline-grid;place-items:center;width:'+size+'px;height:'+size+'px;flex:0 0 '+size+'px;border:2px solid '+team.primary+';background:'+team.secondary+';color:#fff;font-size:'+(eliminated?9:13)+'px;font-weight:900;border-radius:5px 5px 10px 10px;box-sizing:border-box';
 logo.textContent=team.name.slice(0,1).toUpperCase();return logo;
}
function renderVisualPlayoffBracket(){
 const projected=!seasonState.playoffSeeds,seeds=seasonState.playoffSeeds||Object.fromEntries(['Eastern','Western'].map(c=>[c,sortedConference(c).slice(0,4).map(t=>t.short)])),nodes=playoffBracketNodes(seeds,seasonState.series||{});
 const eliminated=new Set(Object.values(nodes).filter(n=>n.done&&n.winner).flatMap(n=>[n.a,n.b].filter(c=>c&&c!==n.winner)));
 const scroll=document.createElement('div');scroll.style.overflowX='auto';const board=document.createElement('div');board.className='rh-playoff-bracket';board.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(112px,1fr));grid-template-rows:26px repeat(4,64px);gap:10px;min-width:660px;position:relative;padding:8px 4px;isolation:isolate';
 const ns='http://www.w3.org/2000/svg',lines=document.createElementNS(ns,'svg');lines.setAttribute('viewBox','0 0 500 292');lines.setAttribute('preserveAspectRatio','none');lines.style.cssText='position:absolute;inset:8px 4px;width:calc(100% - 8px);height:calc(100% - 16px);z-index:-1;pointer-events:none';for(const d of ['M92 100 H103 V173 H110 M92 248 H103 V173','M192 173 H207','M408 100 H397 V173 H390 M408 248 H397 V173','M308 173 H293']){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('stroke','#bfa86c');p.setAttribute('stroke-width','2');p.setAttribute('fill','none');lines.appendChild(p);}board.appendChild(lines);
 ['EAST R1','EAST FINAL','FINALS','WEST FINAL','WEST R1'].forEach((label,i)=>{const h=document.createElement('strong');h.textContent=label;h.style.cssText='grid-row:1;grid-column:'+(i+1)+';text-align:center;font-size:11px';board.appendChild(h);});
 function card(n,col,row,span){const box=document.createElement('section');box.className='season-card';box.style.cssText='grid-column:'+col+';grid-row:'+row+' / span '+span+';align-self:center;margin:0;padding:7px;min-width:0;background:#1b2d40;border:1px solid #9e8651;font-size:12px';for(const [code,score] of [[n.a,n.aw],[n.b,n.bw]]){const line=document.createElement('div');line.style.cssText='display:flex;justify-content:space-between;gap:4px;padding:3px;color:'+(code&&n.winner===code?'#8de9a5':'#fff4d9');const name=document.createElement('span'),num=document.createElement('strong');name.textContent=code||'TBD';if(eliminated.has(code)){line.className='playoff-eliminated';line.style.opacity='.48';line.setAttribute('aria-label',code+' eliminated');}num.textContent=code?String(score):'—';if(code===homeTeam.short){line.style.outline='2px solid '+homeTeam.primary;line.style.borderRadius='4px';line.style.alignItems='center';line.dataset.userFranchise='true';}const franchise=seasonTeamByCode[code];if(franchise){line.style.alignItems='center';line.appendChild(playoffTeamLogo(franchise,eliminated.has(code)));}line.append(name,num);box.appendChild(line);}const foot=document.createElement('small');foot.textContent=n.done?'WINNER '+n.winner:'BEST OF '+(n.target*2-1);box.appendChild(foot);board.appendChild(box);}
 card(nodes.e1,1,2,2);card(nodes.e2,1,4,2);card(nodes.ef,2,3,2);card(nodes.f,3,3,2);card(nodes.wf,4,3,2);card(nodes.w1,5,2,2);card(nodes.w2,5,4,2);scroll.appendChild(board);seasonPanel.appendChild(scroll);
 if(projected)seasonPanel.appendChild(managerCard('PROJECTED MATCHUPS','Based on current standings. Final seeds are decided at the end of the regular season.'));
}
function draftOrderTeams(teams,standings){return teams.slice().sort((a,b)=>{const x=standings[a.short]||{w:0,pf:0,pa:0},y=standings[b.short]||{w:0,pf:0,pa:0};return x.w-y.w||(x.pf-x.pa)-(y.pf-y.pa)||a.short.localeCompare(b.short);});}
function draftOwnershipRows(teams,standings,ledger,current,year,slots=[],nextPick=0){
 if(year===current&&slots.length)return slots.map((p,i)=>({number:i+1,round:p.round||1,original:p.originalTeam,owner:p.team,status:i<nextPick?(p.passed?'PASSED':'USED'):'AVAILABLE'}));
 const order=year===current?draftOrderTeams(teams,standings):teams.slice().sort((a,b)=>a.short.localeCompare(b.short)),rows=[];
 for(let round=1;round<=3;round++)order.forEach((t,i)=>rows.push({number:year===current?(round-1)*teams.length+i+1:null,round,original:t.short,owner:pickOwner(ledger,t.short,year,round),status:year===current?'PROJECTED':'FUTURE'}));
 return rows;
}
const DRAFT_PICK_HORIZON=3;
function renderDraftOwnership(){
 const current=seasonState.seasonNumber,card=managerCard('DRAFT ORDER & PICK OWNERSHIP','Current draft order follows reverse standings. Future pick numbers are unknown; ownership is shown for the next three seasons.');card.classList.add('rh-own-picks');const select=managerSelect(Array.from({length:DRAFT_PICK_HORIZON+1},(_,i)=>current+i).map(y=>({value:String(y),label:'SEASON '+y})),String(current));card.appendChild(select);
 const wrap=document.createElement('div');card.appendChild(wrap);seasonPanel.appendChild(card);let index=0;
 const draw=()=>{wrap.replaceChildren();const year=Number(select.value),rows=draftOwnershipRows(TEAMS,seasonState.standings,managerData.acquiredPicks||[],current,year,seasonState.draft||[],seasonState.draftPick||0),size=realMenuDOM()?(window.innerHeight<=475?4:8):rows.length||8,table=document.createElement('table');table.style.cssText='width:100%;font-size:12px';index=Math.min(index,Math.max(0,Math.ceil(rows.length/size)-1));
 for(const [i,values] of [['PICK','ROUND','ORIGINAL','OWNER','STATUS'],...rows.slice(index*size,(index+1)*size).map(p=>[p.number??'TBD',p.round,p.original,p.owner,p.status])].entries()){const tr=document.createElement('tr');if(i&&values[3]===homeTeam.short)tr.className='my-team';for(const v of values){const td=document.createElement(i?'td':'th');td.textContent=String(v);tr.appendChild(td);}table.appendChild(tr);}wrap.appendChild(table);
 if(rows.length>size){const pager=document.createElement('div');pager.className='rh-pager';const count=document.createElement('small');count.textContent=(index*size+1)+'–'+Math.min(rows.length,(index+1)*size)+' / '+rows.length;pager.append(seasonButton('‹ Previous picks',()=>{index--;draw();compactFit();},index===0),count,seasonButton('Next picks ›',()=>{index++;draw();compactFit();},(index+1)*size>=rows.length));wrap.appendChild(pager);}};
 select.onchange=()=>{index=0;draw();if(realMenuDOM())compactFit();};draw();
}
function findLeaguePlayers(teams,query){const q=String(query||'').trim().toLowerCase();if(!q)return [];return teams.flatMap(team=>team.roster.map((name,index)=>({team:team.short,name,index}))).filter(p=>p.name.toLowerCase().includes(q)).sort((a,b)=>a.name.localeCompare(b.name)||a.team.localeCompare(b.team));}
let compactSearchResultPage=0;
function renderLeaguePlayerSearch(initialQuery=''){
 let index=initialQuery?compactSearchResultPage:0;
 const card=managerCard('LEAGUE PLAYER SEARCH','Search active players by name across all 20 franchises. Scouting requirements remain unchanged.');const input=document.createElement('input');input.type='search';input.placeholder='Enter player name';input.setAttribute('aria-label','Search player name');input.style.width='100%';card.appendChild(input);seasonPanel.appendChild(card);const list=document.createElement('div');seasonPanel.appendChild(list);
 const draw=()=>{list.replaceChildren();const q=input.value.trim(),matches=findLeaguePlayers(TEAMS,q);if(!q){list.appendChild(managerCard('SEARCH BY NAME','Enter all or part of a player name.'));return;}if(!matches.length){list.appendChild(managerCard('NO MATCHES','Try a different name.'));return;}const size=realMenuDOM()?(window.innerHeight<=475?2:5):matches.length;index=Math.max(0,Math.min(index,Math.ceil(matches.length/size)-1));compactSearchResultPage=index;for(const p of matches.slice(index*size,(index+1)*size)){const team=seasonTeamByCode[p.team],row=managerCard(p.name,team.city+' '+team.name+' · '+(p.index<5?'STARTER':'RESERVE'));if(team===homeTeam){row.appendChild(seasonButton('VIEW PLAYER PROFILE',()=>{const player=activePlayerByName(p.name);if(player){const query=input.value,scroll=seasonPanel.scrollTop||0,resultPage=index;renderRosterProfile(player,p.index,null,()=>{seasonState.view='player-search';compactSearchResultPage=resultPage;renderSeasonPanel(query);seasonPanel.scrollTop=scroll;});}}));}else{const stat=Object.values(seasonState.playerStats||{}).find(x=>x.team===p.team&&x.name===p.name);if(stat?.gp)row.appendChild(managerCard('SEASON STATS',stat.gp+' GP · '+((stat.pts||0)/stat.gp).toFixed(1)+' PPG · '+((stat.reb||0)/stat.gp).toFixed(1)+' RPG · '+((stat.ast||0)/stat.gp).toFixed(1)+' APG'));const scouted=managerData.scoutedPlayers?.[p.team+'|'+p.name];if(scouted?.scouted){const profile=prospectProfile(p.team,p.name,p.index);row.appendChild(managerCard('SCOUTED PROFILE','OVR '+profile.overall+' · POT '+profile.potential));}}list.appendChild(row);}
 if(matches.length>size){const pager=document.createElement('div');pager.className='rh-pager';const count=document.createElement('small');count.textContent=(index*size+1)+'–'+Math.min(matches.length,(index+1)*size)+' / '+matches.length;pager.append(seasonButton('‹ Previous results',()=>{index--;draw();},index===0),count,seasonButton('Next results ›',()=>{index++;draw();},(index+1)*size>=matches.length));list.appendChild(pager);}
 if(realMenuDOM())requestAnimationFrame(compactFit);};
 input.value=initialQuery;input.oninput=()=>{index=0;draw();if(realMenuDOM())requestAnimationFrame(compactFit);};draw();
}

function startPlayoffs(){seasonState.finalsPlayerStats={};seasonState.phase='playoffs';seasonState.playoffSeeds={Eastern:sortedConference('Eastern').slice(0,4).map(t=>t.short),Western:sortedConference('Western').slice(0,4).map(t=>t.short)};seasonState.series={};if(Object.values(seasonState.playoffSeeds).some(list=>list.includes(homeTeam.short)))managerCareer.playoffAppearances++;managerCareerGiveCoachAward();seasonState.lastResult='Regular season complete. Top four teams in each conference qualify.';}
function playoffHost(series,standings){
 const a=standings[series.a]||{},b=standings[series.b]||{};
 const better=(b.w||0)-(a.w||0)||((b.pf||0)-(b.pa||0))-((a.pf||0)-(a.pa||0));
 const first=better>0?series.b:series.a,other=first===series.a?series.b:series.a;
 return ((series.aw||0)+(series.bw||0))%2===0?first:other;
}
function simulatePlayoffScorePair(a,b,series){
 const host=playoffHost(series,seasonState.standings);
 if(host===a.short)return simulateSeasonScorePair(a,b,true);
 const [bs,as]=simulateSeasonScorePair(b,a,true);return [as,bs];
}
function recordFinalsGameResult(series,home,away,homeScore,awayScore){
 if(!series||series.done||home===away||![series.a,series.b].includes(home)||![series.a,series.b].includes(away)||!Number.isFinite(homeScore)||!Number.isFinite(awayScore)||homeScore===awayScore)return false;
 const game=(series.aw||0)+(series.bw||0)+1,games=series.games||(series.games=[]);
 if(games.some(g=>g.game===game))return false;
 games.push({game,home,away,homeScore,awayScore});return true;
}
function playSeries(name,a,b,target){const key=name;if(!seasonState.series[key])seasonState.series[key]={a,b,aw:0,bw:0,target,done:false};const s=seasonState.series[key];if(s.done)return s;if([s.a,s.b].includes(homeTeam.short))return s;while(s.aw<target&&s.bw<target){const a=seasonTeamByCode[s.a],b=seasonTeamByCode[s.b],[sa,sb]=simulatePlayoffScorePair(a,b,s);if(key==='Championship Finals'){const host=playoffHost(s,seasonState.standings);recordFinalsGameResult(s,host,host===s.a?s.b:s.a,host===s.a?sa:sb,host===s.a?sb:sa);}if(sa>sb)s.aw++;else s.bw++;const boxA=simulatedBoxScore(a,sa,b),boxB=simulatedBoxScore(b,sb,a);if(key==='Championship Finals'){recordFinalsBox(a,boxA);recordFinalsBox(b,boxB);}recordAIPlayerDevelopment(a,false,sa>sb,boxA);recordAIPlayerDevelopment(b,false,sb>sa,boxB);}s.done=true;s.winner=s.aw>s.bw?s.a:s.b;return s;}
function pendingPlayoffSeries(){return Object.entries(seasonState.series||{}).find(([k,s])=>!s.done&&[s.a,s.b].includes(homeTeam.short));}
function recordPlayoffGame(key,won){const s=seasonState.series[key];if(!s||s.done)return;if((s.a===homeTeam.short)===won)s.aw++;else s.bw++;if(s.aw>=s.target||s.bw>=s.target){s.done=true;s.winner=s.aw>s.bw?s.a:s.b;}simulatePlayoffStage();saveCareer();}
function playoffOpponentPreview(team=homeTeam.short){
 if(!['playoffs','conferenceFinals','finals'].includes(seasonState.phase))return null;
 const rounds=seasonState.phase==='playoffs'?[
  ['East First Round 1',seasonState.playoffSeeds?.Eastern?.[0],seasonState.playoffSeeds?.Eastern?.[3]],['East First Round 2',seasonState.playoffSeeds?.Eastern?.[1],seasonState.playoffSeeds?.Eastern?.[2]],
  ['West First Round 1',seasonState.playoffSeeds?.Western?.[0],seasonState.playoffSeeds?.Western?.[3]],['West First Round 2',seasonState.playoffSeeds?.Western?.[1],seasonState.playoffSeeds?.Western?.[2]]
 ]:seasonState.phase==='conferenceFinals'?[['Eastern Conference Finals',seasonState.eastFinal?.a,seasonState.eastFinal?.b],['Western Conference Finals',seasonState.westFinal?.a,seasonState.westFinal?.b]]:[['Championship Finals',seasonState.eastFinal?.winner,seasonState.westFinal?.winner]];
 const entry=rounds.find(([key,a,b])=>a&&b&&[a,b].includes(team)&&!seasonState.series?.[key]?.done);
 if(!entry)return null;const [name,a,b]=entry,opponent=a===team?b:a,record=seasonState.standings[opponent]||{w:0,l:0};
 return {name,opponent,record,headToHead:regularHeadToHead(team,opponent,seasonState.fixtures)};
}
function regularHeadToHead(team,opponent,fixtures){
 const games=(fixtures||[]).flatMap(r=>r.games||[]).filter(g=>g.played&&((g.home===team&&g.away===opponent)||(g.home===opponent&&g.away===team))&&Number.isFinite(g.homeScore)&&Number.isFinite(g.awayScore)&&g.homeScore!==g.awayScore);
 const wins=games.filter(g=>g.home===team?g.homeScore>g.awayScore:g.awayScore>g.homeScore).length;
 return {wins,losses:games.length-wins,games:games.length};
}
function playoffHeadToHeadText(h){return h.games?'REGULAR-SEASON HEAD-TO-HEAD: '+h.wins+'–'+h.losses+' (your team)':'REGULAR-SEASON HEAD-TO-HEAD: No completed meetings';}
function renderPlayoffOpponentPreview(){
 const p=playoffOpponentPreview();if(!p)return;
 const t=seasonTeamByCode[p.opponent];seasonPanel.appendChild(managerCard('NEXT PLAYOFF OPPONENT',p.name+' · '+t.city+' '+t.name+' · SEASON RECORD '+p.record.w+'–'+p.record.l+' · '+playoffHeadToHeadText(p.headToHead)));
}
function choosePlayoffGame(play){if(emergencyRosterPlan().needed){openTipOffRoster(play?'TIP OFF':'SIMULATION');return;}if(!prepareContractedLineup()){setMessage('NOT ENOUGH CONTRACTED PLAYERS');return;}simulatePlayoffStage();const entry=pendingPlayoffSeries();if(!entry){renderSeasonPanel();return;}const [key,s]=entry;const opponent=seasonTeamByCode[s.a===homeTeam.short?s.b:s.a];if(!play){const [us,them]=simulatePlayoffScorePair(homeTeam,opponent,s);const userBox=simulatedBoxScore(homeTeam,us,opponent),opponentBox=simulatedBoxScore(opponent,them,homeTeam);if(key==='Championship Finals'){recordFinalsBox(homeTeam,userBox);recordFinalsBox(opponent,opponentBox);}recordAIPlayerDevelopment(opponent,false,them>us,opponentBox);const userHosts=playoffHost(s,seasonState.standings)===homeTeam.short;seasonState.lastMatchBox={home:userHosts?homeTeam.short:opponent.short,away:userHosts?opponent.short:homeTeam.short,homeScore:userHosts?us:them,awayScore:userHosts?them:us,rows:[...userBox.map(x=>({...x,team:homeTeam.short})),...opponentBox.map(x=>({...x,team:opponent.short}))]};home.concat(benchPlayers).forEach(p=>{const minutes=userBox.find(x=>x.name===p.name)?.min||0;p.stats.stamina=clamp((p.stats.stamina??100)-minutes*.55,0,100);p.stats.condition=clamp((p.stats.condition??100)-minutes*.12,0,100);p.stats.morale=clamp((p.stats.morale??75)+(us>them?2:-2),0,100);});archivePlayoffBox(key,seasonState.lastMatchBox);settleFranchiseGame(false);recordPlayoffGame(key,us>them);saveCareer();openDashboardView('last-game');return;}const userHosts=playoffHost(s,seasonState.standings)===homeTeam.short;activeSeasonFixture={home:userHosts?homeTeam.short:opponent.short,away:userHosts?opponent.short:homeTeam.short,playoffKey:key};awayTeam=opponent;rebuildOpponent();ui.overlay.classList.remove('hidden');ui.overlay.classList.add('pregame-ready');document.querySelector('#start-btn').hidden=false;document.querySelector('#start-btn').textContent='TIP OFF';document.getElementById('pregame-back-btn').hidden=false;pregameJerseyPicker();document.querySelector('.manager-start-panel .eyebrow').textContent='PLAYOFF GAME';document.querySelector('.manager-start-panel h1').textContent=homeTeam.name+' VS '+awayTeam.name;document.querySelector('.manager-start-panel p').textContent='Series '+s.aw+'–'+s.bw+' · '+(userHosts?'HOME':'AWAY')+' · Opponent team rating: '+opponentOverallRating(awayTeam)+' OVR · Season record: '+(seasonState.standings[opponent.short]?.w||0)+'–'+(seasonState.standings[opponent.short]?.l||0)+' · '+playoffHeadToHeadText(regularHeadToHead(homeTeam.short,opponent.short,seasonState.fixtures));document.getElementById('career-home').hidden=true;document.getElementById('team-picker').hidden=true;seasonPanel.classList.remove('open');seasonActionBar.classList.remove('visible');}
function simulatePlayoffStage(){
 if(seasonState.phase==='playoffs'){
  const e=seasonState.playoffSeeds.Eastern,w=seasonState.playoffSeeds.Western;
  const e1=playSeries('East First Round 1',e[0],e[3],1),e2=playSeries('East First Round 2',e[1],e[2],1),w1=playSeries('West First Round 1',w[0],w[3],1),w2=playSeries('West First Round 2',w[1],w[2],1);
  if(![e1,e2,w1,w2].every(s=>s.done))return;seasonState.eastFinal={a:e1.winner,b:e2.winner};seasonState.westFinal={a:w1.winner,b:w2.winner};seasonState.phase='conferenceFinals';seasonState.lastResult='First Round complete. The Conference Finals are next.';
 }else if(seasonState.phase==='conferenceFinals'){
  seasonState.eastFinal=playSeries('Eastern Conference Finals',seasonState.eastFinal.a,seasonState.eastFinal.b,2);seasonState.westFinal=playSeries('Western Conference Finals',seasonState.westFinal.a,seasonState.westFinal.b,2);if(!seasonState.eastFinal.done||!seasonState.westFinal.done)return;seasonState.phase='finals';seasonState.lastResult='Conference champions: '+seasonTeamByCode[seasonState.eastFinal.winner].name+' and '+seasonTeamByCode[seasonState.westFinal.winner].name+'.';
 }else if(seasonState.phase==='finals'){
  const final=playSeries('Championship Finals',seasonState.eastFinal.winner,seasonState.westFinal.winner,2);if(!final.done)return;seasonState.champion=final.winner;managerCareerRecordPlayoffSeries();seasonState.hallOfFame=seasonState.hallOfFame||[];seasonState.championHistory=seasonState.championHistory||[];seasonState.championHistory.unshift({season:seasonState.seasonNumber,team:final.winner,city:seasonTeamByCode[final.winner].city,name:seasonTeamByCode[final.winner].name,roster:seasonTeamByCode[final.winner].roster.map(name=>({name,number:franchiseJerseyNumber(seasonTeamByCode[final.winner],name)})),finals:championshipFinalsDetails(final.winner,seasonState.seasonNumber,final)});seasonState.phase='draft';managerCareerCompleteSeason();seasonState.lastResult='CHAMPIONS: '+seasonTeamByCode[final.winner].city+' '+seasonTeamByCode[final.winner].name+'!';buildDraft();seasonState.view='ceremony';
 }
}
function buildDraft(){rememberDraftOrigins();settleExpiringContracts();captureOffseasonChemistryBaseline();TEAMS.filter(t=>t!==homeTeam).forEach(t=>opponentFranchiseStrategy(t));const order=draftOrderTeams(TEAMS,seasonState.standings);const picks=(managerData.acquiredPicks||[]).filter(p=>p.season===seasonState.seasonNumber);const names=['KJ Rivers','Darius Cole','Malik Stone','Trey Jackson','Andre Wells','Cameron Price','Jalen Brooks','Noah Carter'];const positions=['PG','SG','SF','PF','C'];seasonState.draft=Array.from({length:60},(_,i)=>{const round=Math.floor(i/20)+1;const t=order[i%20];const ranges=[[73,85],[63,77],[53,67]],range=ranges[round-1];const overall=round===1?(Math.random()<.10?80+Math.floor(Math.random()*6):73+Math.floor(Math.random()*7)):range[0]+Math.floor(Math.random()*(range[1]-range[0]+1));const roll=Math.random(),elite=[.20,.07,.02][round-1],high=[.40,.20,.10][round-1];const potential=roll<elite?95+Math.floor(Math.random()*5):roll<high?90+Math.floor(Math.random()*5):Math.max(overall,overall+Math.floor(Math.random()*(90-overall)));const attr=()=>clamp(overall+Math.floor(Math.random()*13)-6,45,99);return {round,originalTeam:t.short,team:picks.find(p=>p.team===t.short&&(p.round||1)===round)?.owner||t.short,name:(names[i%8]+' '+(seasonState.seasonNumber*100+i+1)),age:19+Math.floor(Math.random()*4),position:positions[i%5],overall,shooting:attr(),finishing:attr(),passing:attr(),rebounding:attr(),defense:attr(),strength:attr(),potential,scouted:false,selected:false};}).map(ensureDraftProfile);seasonState.draftPick=0;seasonState.showDraftedProspects=false;seasonState.draftSort='original';seasonState.scoutingLimit=5+2*(Math.max(1,Math.min(5,coaching.headCoach.level||1))-1);seasonState.scoutingRemaining=seasonState.scoutingLimit;}
function prospectPositionRank(p,prospects=seasonState.draft){
 const peers=prospects.filter(x=>x.position===p.position);
 return {rank:1+peers.filter(x=>x.overall>p.overall).length,total:peers.length};
}
function draftPositionRankLabel(p){
 if(!p.scouted)return 'UNKNOWN';
 const {rank,total}=prospectPositionRank(p);
 return '#'+rank+' / '+total+' '+p.position+' prospects';
}
function draftComparisonData(p){
 const publicData={POSITION:p.position,AGE:p.age,HEIGHT:Math.floor(draftHeight(p)/12)+"' "+draftHeight(p)%12+'"',OVERALL:p.overall};
 for(const k of ['shooting','finishing','passing','rebounding','defense','strength'])publicData[k.toUpperCase()]=p[k]??'—';
 publicData.POTENTIAL=p.scouted?p.potential:'UNKNOWN';publicData['POSITION RANK']=draftPositionRankLabel(p);
 for(const k of ['speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'])publicData[k.toUpperCase()]=p.scouted?(ensureDraftProfile(p)[k]??'—'):'UNKNOWN';
 return publicData;
}
function visibleDraftProspects(){
 const list=seasonState.draft.map((p,i)=>({p,i})).filter(({p})=>!p.selected||seasonState.showDraftedProspects===true);
 if(seasonState.draftSort==='rating')list.sort((a,b)=>b.p.overall-a.p.overall||a.i-b.i);
 if(seasonState.draftSort==='position')list.sort((a,b)=>positions.indexOf(a.p.position)-positions.indexOf(b.p.position)||b.p.overall-a.p.overall||a.i-b.i);
 return list;
}
function renderDraftSort(){
 const card=managerCard('SORT PROSPECTS','Rating uses public overall ratings. Position groups PG, SG, SF, PF and C.');
 const sort=managerSelect([{value:'original',label:'Original draft board order'},{value:'rating',label:'Overall rating (highest first)'},{value:'position',label:'Position, then overall rating'}],seasonState.draftSort||'original');
 sort.setAttribute('aria-label','Sort draft prospects');sort.onchange=()=>{seasonState.draftSort=sort.value;renderSeasonPanel();};card.appendChild(sort);seasonPanel.appendChild(card);
}
function renderDraftComparison(){
 const prospects=seasonState.draft,visible=visibleDraftProspects();if(visible.length<2)return;
 const card=managerCard('COMPARE DRAFT PROSPECTS','Select two players. Potential and advanced ratings remain hidden until scouted.');
 const choices=visible.map(({p,i})=>({value:String(i),label:p.name+' · '+p.position+(p.selected?' · DRAFTED BY '+p.draftedBy:'')}));
 const initial=visible.slice().sort((a,b)=>Number(!!a.p.selected)-Number(!!b.p.selected)).map(x=>x.i);
 const left=managerSelect(choices,String(initial[0])),right=managerSelect(choices,String(initial[1]));
 left.setAttribute('aria-label','First draft prospect');right.setAttribute('aria-label','Second draft prospect');
 const picks=document.createElement('div');picks.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px';left.style.minWidth=right.style.minWidth='0';picks.append(left,right);card.appendChild(picks);
 const table=document.createElement('table');table.style.cssText='width:100%;table-layout:fixed;font-size:12px;text-align:left';card.appendChild(table);
 const draw=changed=>{if(left.value===right.value){const other=choices.find(x=>x.value!==left.value).value;if(changed==='right')left.value=other;else right.value=other;}
  const a=prospects[Number(left.value)],b=prospects[Number(right.value)];if(!a||!b)return;const x=draftComparisonData(a),y=draftComparisonData(b);
  table.replaceChildren();for(const values of [['ATTRIBUTE',a.name,b.name],...Object.keys(x).map(key=>[key,x[key],y[key]])]){const row=document.createElement('tr');values.forEach(v=>{const cell=document.createElement('td');cell.textContent=String(v);cell.style.cssText='padding:6px 3px;border-bottom:1px solid #52616e;overflow-wrap:anywhere';row.appendChild(cell);});table.appendChild(row);}
 };
 left.onchange=()=>draw('left');right.onchange=()=>draw('right');draw();seasonPanel.appendChild(card);
}
function scoutDraftProspect(index){const p=seasonState.draft[index];if(!p||p.selected||p.scouted||seasonState.scoutingRemaining<=0)return; ensureDraftProfile(p);p.scouted=true;seasonState.scoutingRemaining--;seasonState.lastResult='SCOUTING REPORT · '+p.name+' potential: '+p.potential+'.';saveCareer();}
function currentDraftSlot(){return seasonState.draft[seasonState.draftPick];}
function franchisePayroll(team){return team===homeTeam?capChargedPayroll():team.roster.reduce((sum,name)=>sum+(managerData.contracts[name]?.salary??1000000),0);}
function franchiseCap(team){return team===homeTeam?(managerData.salaryCap||30000000):30000000;}
function draftSalary(slot){return ([4,2,1][(slot.round||1)-1]||1)*1000000;}
function canAffordDraft(team,slot){return team.roster.length<10&&franchisePayroll(team)+draftSalary(slot)<=franchiseCap(team);}
function passDraftSlot(){const slot=currentDraftSlot();if(seasonState.phase!=='draft'||!slot)return;slot.passed=true;seasonState.lastResult='PICK '+(seasonState.draftPick+1)+' · '+slot.team+' passed.';seasonState.draftPick++;if(seasonState.draftPick>=seasonState.draft.length)seasonState.phase='complete';saveCareer();}
function rememberDraftOrigins(){
 const origins=managerData.draftOrigins||(managerData.draftOrigins={});
 for(const p of seasonState.draft||[]){
  if(!p.selected||!p.draftedBy||!Number.isInteger(p.selectionNumber)||p.selectionNumber<1)continue;
  origins[p.name]??={team:p.draftedBy,pick:p.selectionNumber,round:p.draftRound||Math.ceil(p.selectionNumber/TEAMS.length),season:seasonState.seasonNumber};
 }
 return origins;
}
function draftCompletionSummary(){
 const selections=(seasonState.draft||[]).filter(p=>p.selected&&p.draftedBy===homeTeam.short).sort((a,b)=>a.selectionNumber-b.selectionNumber);
 const rows=selections.map(p=>({name:p.name,pick:p.selectionNumber,round:p.draftRound||Math.ceil(p.selectionNumber/TEAMS.length),salary:p.salary??([4,2,1][Math.ceil(p.selectionNumber/TEAMS.length)-1]||1)*1000000,years:p.draftContractYears||2}));
 return {rows,acquired:(managerData.draftPlayerAcquisitions||[]).filter(p=>p.season===seasonState.seasonNumber&&p.team===homeTeam.short).map(p=>p.name),annual:rows.reduce((s,p)=>s+p.salary,0),total:rows.reduce((s,p)=>s+p.salary*p.years,0)};
}
function archiveDraftCompletion(){
 if(seasonState.phase!=='complete'||!seasonState.draft?.length||seasonState.draftPick<seasonState.draft.length)return;
 const history=managerData.recentDraftSummary||(managerData.recentDraftSummary={});
 history[homeTeam.short]={season:seasonState.seasonNumber,team:homeTeam.short,report:JSON.parse(JSON.stringify(draftCompletionSummary()))};
}
function retainedDraftReports(){
 const record=managerData.recentDraftSummary?.[homeTeam.short];
 return record&&record.season===seasonState.seasonNumber-1?[record]:[];
}
function openDraftSummaryProfile(name){
 const previousView=seasonState.view,previousScroll=seasonPanel.scrollTop||0;
 const goBack=()=>{seasonState.view=previousView;renderSeasonPanel();seasonPanel.scrollTop=previousScroll;};
 const index=homeTeam.roster.indexOf(name),player=activePlayerByName(name);
 if(index>=0&&player){renderRosterProfile(player,index,null,goBack);return;}
 const team=TEAMS.find(t=>t.roster.includes(name)),origin=rememberDraftOrigins()[name];
 seasonPanel.replaceChildren();seasonPanel.appendChild(seasonButton('← BACK TO DRAFT SUMMARY',goBack));
 const card=managerCard('PLAYER PROFILE · '+name,team?team.city+' '+team.name:'Not on an active roster');appendRookieStatus(card,name);
 if(origin)card.appendChild(managerCard('DRAFT INFORMATION','SEASON '+origin.season+' · ROUND '+origin.round+' · PICK '+origin.pick+' · '+origin.team));
 const avg=playerCareerAverages(name);card.appendChild(managerCard('CAREER STATISTICS',avg.gp+' GP · '+avg.pts+' PPG · '+avg.reb+' RPG · '+avg.ast+' APG'));
 const awards=finalsMvpAwardCard(name);if(awards)card.appendChild(awards);
 seasonPanel.appendChild(card);
}
function renderDraftCompletion(){
 const current=seasonState.phase==='complete'&&seasonState.draft?.length&&seasonState.draftPick>=seasonState.draft.length;
 if(current)renderDraftReport(draftCompletionSummary(),seasonState.seasonNumber,false);
 for(const entry of retainedDraftReports())renderDraftReport(entry.report,entry.season,true);
}
function renderDraftReport(report,season,archived){
 const format=n=>'$'+(n/1000000).toLocaleString()+'M';
 const card=managerCard((archived?'PREVIOUS DRAFT · SEASON '+season:'DRAFT COMPLETE')+' · '+homeTeam.name,report.rows.length+' selections · '+format(report.annual)+' annual rookie salary · '+format(report.total)+' total rookie contract commitments');
 for(const p of report.rows){const row=managerCard('PICK '+p.pick+' · ROUND '+p.round,p.name+' · '+format(p.salary)+'/YR · '+p.years+' YEARS');row.appendChild(seasonButton('VIEW PROFILE · '+p.name,()=>openDraftSummaryProfile(p.name)));card.appendChild(row);}
 if(!report.rows.length)card.appendChild(document.createTextNode('No rookies selected.'));
 const acquired=managerCard('PLAYERS ACQUIRED VIA DRAFT-DAY TRADES',report.acquired.length?report.acquired.join(' · '):'None');for(const name of report.acquired)acquired.appendChild(seasonButton('VIEW PROFILE · '+name,()=>openDraftSummaryProfile(name)));card.appendChild(acquired);
 seasonPanel.appendChild(card);
}
function draftPlayer(index,ai=false){if(seasonState.phase!=='draft')return;const prospect=seasonState.draft[index],slot=currentDraftSlot();if(!prospect||prospect.selected||!slot||(!ai&&slot.team!==homeTeam.short))return;const team=slot.team,franchise=seasonTeamByCode[team];if(!franchise)return;if(!canAffordDraft(franchise,slot)){if(ai){passDraftSlot();return;}seasonState.lastResult='Draft blocked: insufficient salary cap space or offseason roster limit reached.';return;}ensureDraftProfile(prospect);franchise.roster.forEach((name,i)=>leaguePlayerProfile(name,i));(managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}))[prospect.name]={...prospect};(managerData.fixedPlayerPotentials||(managerData.fixedPlayerPotentials={}))[prospect.name]=prospect.potential;prospect.selected=true;prospect.draftedBy=team;prospect.selectionNumber=seasonState.draftPick+1;prospect.draftRound=slot.round||1;prospect.draftContractYears=2;rememberDraftOrigins();(managerData.rookieSeasons||(managerData.rookieSeasons={}))[prospect.name]=seasonState.seasonNumber+1;prospect.salary=([4,2,1][(slot.round||1)-1])*1000000;managerData.contracts[prospect.name]={salary:prospect.salary,years:2};if(franchise.roster.length<40){franchise.roster.push(prospect.name);franchiseJerseyNumber(franchise,prospect.name);recordFranchiseArrival(franchise,prospect.name);}if(franchise===homeTeam)prepareContractedLineup();seasonState.lastResult='PICK '+prospect.selectionNumber+' · '+team+' selects '+prospect.name;seasonState.draftPick++;if(seasonState.draftPick>=seasonState.draft.length)seasonState.phase='complete';saveCareer();}
function leaguePlayerProfile(name,index=0){
 const profiles=managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={});
 if(!profiles[name]){
  const i=index%5,s=createPlayerStats(i);
  profiles[name]={...s,position:positions[i],overall:Math.round((s.shooting+s.finishing+s.strength+s.defense+s.passing+s.rebounding)/6),potential:Math.min(99,80+(s.potential||3)*2),age:managerData.playerAges?.[name]??s.age};
 }
 return profiles[name];
}
function recordAIPlayerDevelopment(team,live=false,won=null,simBox=null){
 if(team===homeTeam)return;
 const chemistry=franchiseChemistry(team);managerData.opponentTeamChemistry[team.short]=Math.min(100,chemistry+.5*personalityChemistry(team));
 const season=seasonState.seasonNumber,ledger=managerData.aiDevelopmentLedger||(managerData.aiDevelopmentLedger={});
 const gameMinutes=Math.max(1,gameSettings.quarterLength*4);
 team.roster.forEach((name,i)=>{
  const p=leaguePlayerProfile(name,i),age=managerData.playerAges?.[name]??p.age??25;
  let record=ledger[name];if(!record||record.season!==season)record=ledger[name]={season,games:0,minutes:0,performance:0,injuryGames:0};
  const actual=live?away.concat(opponentBench).find(q=>q.name===name):null;
  const simulated=simBox?.find(x=>x.name===name);
  const minutes=live?clamp((actual?.stats.minutesPlayed||0)/gameMinutes*48,0,48):simBox?(simulated?.min||0):(i<5?24+Math.random()*10:8+Math.random()*10);
  const box=actual?gameStat(actual):simulated||null;
  const performance=box?clamp(((box.pts||0)+(box.reb||0)*.7+(box.ast||0)*1.1)/Math.max(1,minutes)*2,.15,1.3):clamp(.65+(p.overall-70)*.018+Math.random()*.4,.3,1.3);
  const health=p.developmentRecoveryGames||0;
  if(!isEmergencyReplacement(name)&&!health&&Math.random()<.025+Math.max(0,age-29)*.007+minutes*.0005)p.developmentRecoveryGames=1+Math.floor(Math.random()*4);
  const recovering=(p.developmentRecoveryGames||0)>0;
  if(recovering){p.developmentRecoveryGames--;record.injuryGames++;}if(p.injuryDaysRemaining>0)p.injuryDaysRemaining=Math.max(0,p.injuryDaysRemaining-1);
  if(won!==null){const playingTime=recovering?0:minutes>=24?2:minutes>=9.6?0:-2;p.morale=clamp((p.morale??75)+personalityMoraleDelta(name,(won?2:-2)+playingTime,rosterLeadership(team)),0,100);}
  p.simFatigue=clamp(simulatedPlayerFatigue(p)+minutes*(recovering?.18:.42),0,60);p.simFatigueDay=simulationDay();
  record.games++;record.minutes+=minutes*(recovering?.45:1);record.performance+=performance*(recovering?.5:1);
 });
}
function playerAgingProfile(name){
 let hash=2166136261;for(const c of String(name))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 return {delay:(hash%5)-2,rate:.7+((hash>>>8)%61)/100};
}
function applyAnnualAging(stats,name,age,health=1){
 const curve=playerAgingProfile(name);
 const rates={speed:[28,1.05],vertical:[27,1.15],strength:[32,.55],finishing:[31,.65],rebounding:[32,.55],defense:[34,.40],shooting:[35,.28],passing:[36,.22],threePoint:[35,.28],midrange:[35,.28],freeThrow:[37,.15],dribbling:[32,.55],stealing:[31,.6],blocking:[30,.7]};
 for(const [key,[start,rate]] of Object.entries(rates)){
  if(!Number.isFinite(stats[key]))continue;
  const years=age-start-curve.delay;
  if(years>=0)stats[key]=clamp(stats[key]-Math.min(5,rate*(1+years*.24)*curve.rate*(1+(1-health)*.4)),40,99);
 }
}
function agingFatigueMultiplier(p){const curve=playerAgingProfile(p.name),years=Math.max(0,(p.stats.age??25)-30-curve.delay);return 1+Math.min(.45,years*.035*curve.rate);}
function advanceAIPlayerDevelopment(){
 const season=seasonState.seasonNumber;
 if(managerData.aiDevelopmentProcessed===season)return;
 const ledger=managerData.aiDevelopmentLedger||{},history=managerData.aiDevelopmentHistory||(managerData.aiDevelopmentHistory=[]);
 for(const team of TEAMS.filter(t=>t!==homeTeam)){
  const coach=opponentCoach(team),experience=managerData.opponentCoachCareers?.[coach.id]?.seasons??0;
  const coachingQuality=clamp(.85+coach.adaptability*.22+Math.min(15,experience)*.012,.85,1.35);
  team.roster.forEach((name,i)=>{
   if(isEmergencyReplacement(name)||managerData.rookieSeasons?.[name]===season+1)return;
   const p=leaguePlayerProfile(name,i),age=managerData.playerAges?.[name]??p.age??25,old=p.overall??70;
   const row=Object.values(seasonState.playerStats||{}).find(r=>r.name===name&&r.team===team.short);
   const rec=ledger[name]?.season===season?ledger[name]:null;
   const minutes=rec?rec.minutes/Math.max(1,rec.games):row?.gp?(row.min||0)/row.gp:0;
   const performance=rec?rec.performance/Math.max(1,rec.games):.75;
   const health=rec?1-.65*rec.injuryGames/Math.max(1,rec.games):1;
   // Development rate is determined by circumstances, not player identity.
   delete p.developmentSpeed;
   const ceiling=fixedPlayerPotential(name,p),headroom=Math.max(0,ceiling-['shooting','finishing','strength','defense','passing','rebounding'].reduce((s,k)=>s+(p[k]??old),0)/6);
   const ageFactor=age<=22?1.25:age<=25?1:age<=28?.65:age<=30?.25:0;
   const growth=clamp(headroom*.23,0,5)*ageFactor*(.35+.65*clamp(minutes/30,0,1))*coachingQuality*(.7+.3*performance)*health;
   const change=clamp(growth,0,Math.min(6,headroom)),keys=['shooting','finishing','strength','defense','passing','rebounding'];
   const focus=coach.perimeter>coach.post?'shooting':coach.post>coach.perimeter?'finishing':'defense';
   const priorities={shooting:focus==='shooting'?1.4:.9,finishing:focus==='finishing'?1.4:.9,defense:focus==='defense'?1.4:.9,passing:coach.pass>0?1.15:.9,rebounding:coach.post>0?1.15:.9,strength:1};
   const sum=keys.reduce((s,k)=>s+priorities[k],0);
   for(const k of keys)p[k]=clamp((p[k]??old)+change*(change>0?priorities[k]*6/sum:1),40,99);
   for(const k of ['speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'])if(Number.isFinite(p[k]))p[k]=clamp(p[k]+change*(change<0&&['speed','vertical'].includes(k)?1.3:.65),40,99);
   applyAnnualAging(p,name,age,health);
   p.overall=Math.min(99,Math.round(keys.reduce((s,k)=>s+p[k],0)/6));
   p.age=age;
   history.push({season,team:team.short,name,from:old,to:p.overall,minutes:Math.round(minutes),injuryGames:rec?.injuryGames||0,focus});
  });
 }
 managerData.aiDevelopmentHistory=history.slice(-2000);
 managerData.aiDevelopmentProcessed=season;
}
function opponentFranchiseStrategy(team){
 const records=managerData.opponentFranchiseStrategies||(managerData.opponentFranchiseStrategies={});
 const season=seasonState.seasonNumber,previous=records[team.short];
 if(previous?.season===season)return previous.mode;
 const roster=team.roster.map((name,i)=>({...leaguePlayerProfile(name,i),name}));
 const core=roster.slice().sort((a,b)=>b.overall-a.overall).slice(0,5);
 const avg=(list,fn)=>list.reduce((s,p)=>s+fn(p),0)/Math.max(1,list.length);
 const age=avg(core,p=>managerData.playerAges?.[p.name]??p.age??25),quality=avg(core,p=>p.overall??70),upside=avg(roster,p=>Math.max(0,(p.potential??p.overall)-(p.overall??70)));
 const payroll=roster.reduce((s,p)=>s+(managerData.contracts[p.name]?.salary??1000000),0);
 const standing=seasonState.standings[team.short],games=(standing?.w||0)+(standing?.l||0),winRate=games?standing.w/games:.5;
 const contending=(winRate>=.60&&games>=5&&quality>=72)||(previous?.mode==='contending'&&winRate>=.50&&quality>=72);
 const rebuilding=(games>=5&&winRate<.36&&(age>=27||quality<74||payroll>26000000))||(previous?.mode==='rebuilding'&&winRate<.48&&upside>=5);
 const mode=contending?'contending':rebuilding?'rebuilding':'developing';
 records[team.short]={season,mode,winRate,age,quality,payroll,upside,previousMode:previous?.mode??null};
 return mode;
}
function opponentRosterValue(team,p,roster=team.roster,round=1){
 const coach=opponentCoach(team),age=managerData.playerAges?.[p.name]??p.age??25,overall=p.overall??70;
 const potential=p.potential??overall,role=p.position||'SF';
 const count=roster.filter((name,i)=>leaguePlayerProfile(name,i).position===role).length;
 const salary=p.salary??managerData.contracts[p.name]?.salary??([4,2,1][round-1]||1)*1000000;
 const fit=(coach.perimeter*(p.shooting??overall-0)+coach.post*((p.finishing??overall)+(p.rebounding??overall))/2+coach.pass*(p.passing??overall)+coach.defense*(p.defense??overall))/85;
 const mode=opponentFranchiseStrategy(team),weights=mode==='contending'?{now:1.18,growth:.12,youth:.1,decline:.7,cost:.5}:mode==='rebuilding'?{now:.85,growth:.85,youth:1.3,decline:2,cost:1.5}:{now:1,growth:.35,youth:.55,decline:1.1,cost:.8};
 return overall*weights.now+(count===0?13:count===1?5:-4*(count-1))+Math.max(0,potential-overall)*weights.growth+Math.max(0,25-age)*weights.youth-Math.max(0,age-30)*weights.decline-salary/1000000*weights.cost+fit;
}
function registerUndraftedProspects(){
 if(seasonState.phase!=='complete'||seasonState.draftPick<(seasonState.draft||[]).length)return [];
 const profiles=managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}),origins=managerData.undraftedOrigins||(managerData.undraftedOrigins={}),potentials=managerData.fixedPlayerPotentials||(managerData.fixedPlayerPotentials={});
 return (seasonState.draft||[]).filter(p=>!p.selected&&!TEAMS.some(t=>t.roster.includes(p.name))).map(p=>{
  ensureDraftProfile(p);
  if(!origins[p.name]){origins[p.name]={season:seasonState.seasonNumber};profiles[p.name]={...p};potentials[p.name]=p.potential;}
  return p.name;
 });
}
function undraftedRecruitmentEligible(name,season=seasonState.seasonNumber){
 const origin=managerData.undraftedOrigins?.[name];
 return !origin||!!origin.signedTeam||origin.season===season;
}
function constructOpponentRosters(){
 if(seasonState.phase!=='complete')return;
 const season=seasonState.seasonNumber;if(managerData.rosterMarketProcessed===season)return;
 const teams=TEAMS.filter(t=>t!==homeTeam),pool=[];
 for(const team of teams)opponentFranchiseStrategy(team);
 for(const team of teams){
  const roster=team.roster.slice();roster.forEach((name,i)=>leaguePlayerProfile(name,i));
  const keep=[];
  for(const name of roster){
   const p=leaguePlayerProfile(name),c=managerData.contracts[name]||{salary:1000000,years:2};
   const rookie=managerData.rookieSeasons?.[name]===season+1;
   if(!rookie)c.years=Math.max(0,(c.years||0)-1);
   if(c.years===0&&isEmergencyReplacement(name)){delete managerData.contracts[name];continue;}
   if(c.years===0){const demand=contractSalaryDemand({...p,age:managerData.playerAges?.[name]??p.age,potential:fixedPlayerPotential(name,p)});if(keep.length<8&&opponentRosterValue(team,{...p,name,salary:demand},keep)>(opponentFranchiseStrategy(team)==='contending'?78:opponentFranchiseStrategy(team)==='rebuilding'?64:68)){c.salary=demand;c.years=2;keep.push(name);}else pool.push(name);}
   else keep.push(name);
   managerData.contracts[name]=c;
  }
  team.roster=keep;
  while(team.roster.length>8||franchisePayroll(team)+Math.max(0,5-team.roster.length)*1000000>30000000){
   const ranked=team.roster.map(name=>({name,value:opponentRosterValue(team,{...leaguePlayerProfile(name),name},team.roster.filter(x=>x!==name))})).sort((a,b)=>a.value-b.value);
   pool.push(ranked[0].name);team.roster=team.roster.filter(name=>name!==ranked[0].name);
  }
 }
 const available=managerData.opponentFreeAgents||(managerData.opponentFreeAgents=[]);
 const currentUndrafted=registerUndraftedProspects();
 const candidates=[...new Set([...pool,...available,...currentUndrafted])].filter(name=>undraftedRecruitmentEligible(name,season)&&!isEmergencyReplacement(name)&&!TEAMS.some(t=>t.roster.includes(name))&&!(seasonState.retiredPlayers||[]).some(p=>p.name===name));
 for(const team of teams){
  while(team.roster.length<8){
   const payroll=team.roster.reduce((s,name)=>s+(managerData.contracts[name]?.salary??1000000),0);
   const ranked=candidates.map(name=>{const p=leaguePlayerProfile(name);return {name,p,salary:contractSalaryDemand({...p,age:managerData.playerAges?.[name]??p.age,potential:fixedPlayerPotential(name,p)})};}).filter(x=>payroll+x.salary+Math.max(0,4-team.roster.length)*1000000<=30000000).sort((a,b)=>opponentRosterValue(team,{...b.p,name:b.name,salary:b.salary},team.roster)-opponentRosterValue(team,{...a.p,name:a.name,salary:a.salary},team.roster));
   if(!ranked.length&&team.roster.length>=5)break;
   let name=ranked[0]?.name;
   if(!name){name='Reserve '+team.short+' '+season+'-'+team.roster.length;const i=positions.findIndex(pos=>!team.roster.some(n=>leaguePlayerProfile(n).position===pos));const p=leaguePlayerProfile(name,Math.max(0,i));for(const k of ['shooting','finishing','strength','defense','passing','rebounding'])p[k]=60;p.overall=60;p.age=24;p.potential=72;managerData.contracts[name]={salary:1000000,years:1};}
   else {candidates.splice(candidates.indexOf(name),1);managerData.contracts[name]={salary:ranked[0].salary,years:2};const origin=managerData.undraftedOrigins?.[name];if(origin&&!origin.signedTeam){origin.signedTeam=team.short;origin.signedSeason=season+1;(managerData.rookieSeasons||(managerData.rookieSeasons={}))[name]=season+1;}}
   team.roster.push(name);franchiseJerseyNumber(team,name);recordFranchiseArrival(team,name);
  }
  const remaining=team.roster.slice(),starters=[];
  for(const role of positions){const pick=remaining.slice().sort((a,b)=>{const score=name=>{const p=leaguePlayerProfile(name);return p.overall+(p.position===role?18:0);};return score(b)-score(a);})[0];if(pick){starters.push(pick);remaining.splice(remaining.indexOf(pick),1);}}
  team.roster=starters.concat(remaining);
 }
 managerData.opponentFreeAgents=candidates;
 managerData.rosterMarketProcessed=season;
}
function simulateOffseasonOpponentTrades(){
 const season=seasonState.seasonNumber;
 if(seasonState.phase!=='complete'||managerData.aiTradeProcessed===season)return;
 const teams=TEAMS.filter(t=>t!==homeTeam&&t.roster.length>=5),used=new Set(),history=managerData.aiTradeHistory||(managerData.aiTradeHistory=[]);
 const salary=name=>managerData.contracts[name]?.salary??1000000;
 const payroll=team=>team.roster.reduce((sum,name)=>sum+salary(name),0);
 const value=(team,name,out)=>opponentRosterValue(team,{...leaguePlayerProfile(name),name,salary:salary(name)},team.roster.filter(n=>n!==out));
 const limit=Math.floor(Math.random()*4);
 for(let k=0;k<limit;k++){
  let best=null;
  for(let i=0;i<teams.length;i++)for(let j=i+1;j<teams.length;j++){
   const a=teams[i],b=teams[j];if(used.has(a.short)||used.has(b.short))continue;
   for(const p of tradablePlayers(a))for(const q of tradablePlayers(b)){
    if(payroll(a)-salary(p)+salary(q)>30000000||payroll(b)-salary(q)+salary(p)>30000000)continue;
    if((managerData.contracts[p]?.years??2)<1||(managerData.contracts[q]?.years??2)<1)continue;
    const gainA=value(a,q,p)-value(a,p,p),gainB=value(b,p,q)-value(b,q,q);
    if(gainA<2||gainB<2)continue;
    const score=gainA+gainB;
    if(!best||score>best.score)best={a,b,p,q,score};
   }
  }
  if(!best)break;
  const {a,b,p,q}=best;
  a.roster[a.roster.indexOf(p)]=q;b.roster[b.roster.indexOf(q)]=p;
  applyRetradeMorale(a,p,q);applyRetradeMorale(b,q,p);recordTradeAcquisition(b,p);recordTradeAcquisition(a,q);
  used.add(a.short);used.add(b.short);
  history.unshift({season,teamA:a.short,teamB:b.short,playerA:p,playerB:q});
 }
 managerData.aiTradeHistory=history.slice(0,100);managerData.aiTradeProcessed=season;
}
function advanceDraft(skip=false){do{const slot=currentDraftSlot();if(seasonState.phase!=='draft'||!slot||slot.team===homeTeam.short)return;if(!canAffordDraft(seasonTeamByCode[slot.team],slot)){passDraftSlot();continue;}const best=seasonState.draft.map((p,i)=>({p,i})).filter(x=>!x.p.selected).sort((a,b)=>opponentRosterValue(seasonTeamByCode[slot.team],b.p,seasonTeamByCode[slot.team].roster,slot.round)-opponentRosterValue(seasonTeamByCode[slot.team],a.p,seasonTeamByCode[slot.team].roster,slot.round))[0];if(!best)return;draftPlayer(best.i,true);}while(skip);}

function seasonTable(conf){const teams=sortedConference(conf);return '<table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th></tr></thead><tbody>'+teams.map((t,i)=>{const s=seasonState.standings[t.short];return '<tr><td>'+(i+1)+'</td><td>'+t.city+' '+t.name+'</td><td>'+s.w+'-'+s.l+'</td><td>'+s.pf+'</td><td>'+s.pa+'</td></tr>';}).join('')+'</tbody></table>';}
function seasonButton(label,fn,disabled=false,allowRetiredNavigation=false){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.addEventListener('click',()=>{if(managerCareer.retired&&!allowRetiredNavigation)return;fn();saveCareer();});return b;}
function signFreeAgent(){seasonState.lastResult='Free-agent signing is disabled. Use trades and the draft.';return false;}
function contractSalaryDemand(profile){
 const rating=profile.overall??70,age=profile.age??25,potential=profile.potential??rating;
 const base=rating<65?1:rating<70?2:rating<75?3:rating<80?4:rating<85?6:rating<90?9:rating<95?12:15;
 const youth=clamp((29-age)/10,0,1),upside=Math.max(0,potential-rating);
 const multiplier=1+Math.min(.22,upside*.012)*youth-clamp((age-31)*.025,0,.22);
 return Math.max(1000000,Math.round(base*multiplier*4)*250000);
}
function contractDurationSelect(currentYears=0){const min=Math.max(1,Math.floor(Number(currentYears)||0)+1);return managerSelect(Array.from({length:Math.max(0,5-min)},(_,i)=>({value:String(min+i),label:(min+i)+' years total'})),String(min));}
function rejectContractExtension(reason){seasonState.lastResult='CONTRACT NOT EXTENDED · REASON: '+reason;return false;}
function renewPlayerContract(name,totalYears=null){if(isEmergencyReplacement(name)){return rejectContractExtension('Emergency contracts end automatically after one season.');}const p=activePlayerByName(name);const c=defaultContract(name,p?.stats?.salary);if(c.years>=4){return rejectContractExtension(name+' already has the maximum four-year deal.');}if(!homeTeam.roster.includes(name))return rejectContractExtension('Player is no longer on your roster.');const years=totalYears===null?Math.max(1,c.years+1):Number(totalYears);if(!Number.isInteger(years)||years<1||years>4||years<=c.years){return rejectContractExtension('Choose a longer contract of one to four years.');}const salary=contractSalaryDemand(tradePlayerProfile(homeTeam,name));if(capChargedPayroll()-c.salary+salary>(managerData.salaryCap||30000000)){return rejectContractExtension('Renewal exceeds salary cap.');}c.salary=salary;if(p)p.stats.salary=salary;c.years=years;delete c.bonus;managerData.contracts[name]=c;prepareContractedLineup();seasonState.lastResult='CONTRACT EXTENSION CONFIRMED · '+name+' · '+c.years+' '+(c.years===1?'year':'years')+' at $'+c.salary.toLocaleString()+' per season.';saveCareer();return true;}
function canReleaseExpired(name){return !running&&!managerCareer.retired&&['draft','complete'].includes(seasonState.phase)&&homeTeam.roster.includes(name)&&contractExpired(name);}
function canReleaseEmergency(name){
 return !running&&!practiceMode&&!managerCareer.retired&&homeTeam.roster.includes(name)&&isEmergencyReplacement(name)&&homeTeam.roster.filter(n=>n!==name&&!contractExpired(n)&&!(activePlayerByName(n)?.stats?.injuryDaysRemaining>0)).length>=5;
}
function releaseReserve(name){const index=homeTeam.roster.indexOf(name);
 if(isEmergencyReplacement(name)&&!canReleaseExpired(name)){
  if(!canReleaseEmergency(name)){seasonState.lastResult='Keep at least five healthy contracted players before releasing an emergency replacement.';return false;}
  const roster=homeTeam.roster.slice(),reserve=index<5?roster.findIndex((n,i)=>i>=5&&!contractExpired(n)&&activePlayerByName(n)?.stats?.injuryDaysRemaining===0):-1;
  if(reserve>=0){roster[index]=roster[reserve];roster.splice(reserve,1);}else roster.splice(index,1);
  homeTeam.roster=roster;delete managerData.contracts[name];prepareContractedLineup();seasonState.lastResult=name+' released. No contract buyout is charged.';saveCareer();return true;
 }
const expired=canReleaseExpired(name);if(index<0||(!expired&&(index<5||homeTeam.roster.length<=5))){seasonState.lastResult='Only reserve players can be released. Keep at least five players.';return;}homeTeam.roster.splice(index,1);benchPlayers=benchPlayers.filter(p=>p.name!==name);delete managerData.contracts[name];if(expired)prepareContractedLineup();seasonState.lastResult=name+' released. No contract buyout is charged.';saveCareer();}
function tradeDeadlineRound(){return Math.ceil((seasonState.fixtures?.length||19)/2);}
function tradingOpen(){return !managerCareer.retired&&!running&&(seasonState.phase==='regular'?seasonState.round<tradeDeadlineRound():['draft','complete'].includes(seasonState.phase));}
function tradeWindowMessage(){return running?'Finish the current game before changing your roster.':seasonState.phase==='regular'?'Roster deadline passed. Trades and signings reopen in the offseason.':'Trades and signings are closed during the playoffs.';}
function tradePlayerProfile(team,name){
 const i=team.roster.indexOf(name),actual=team===homeTeam?activePlayerByName(name):null,p=actual?.stats||leaguePlayerProfile(name,i);
 const overall=['shooting','finishing','strength','defense','passing','rebounding'].reduce((s,k)=>s+(p[k]??70),0)/6;
 const contract=defaultContract(name,p.salary);
 return {...p,name,position:positions.includes(actual?.position)?actual.position:p.position||positions[Math.max(0,i)%5],overall,potential:fixedPlayerPotential(name,p),age:managerData.playerAges?.[name]??p.age??25,salary:contract.salary,years:contract.years};
}
function intrinsicTradeValue(p){
 return p.overall+Math.max(0,p.potential-p.overall)*.3+Math.max(0,26-p.age)*.5-Math.max(0,p.age-30)*.9-p.salary/1000000*.65+(p.years||0)*.35;
}
function storeTradedPlayer(profile){
 (managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}))[profile.name]={...profile};
}
function tradeGameClock(team){
 const standing=seasonState.standings[team.short]||{};
 return (seasonState.seasonNumber-1)*19+(standing.w||0)+(standing.l||0);
}
function recentTradeMoralePenalty(team,name){
 const acquisition=managerData.tradeAcquisitions?.[name];
 if(!acquisition||acquisition.team!==team.short)return 0;
 const games=Math.max(0,tradeGameClock(team)-acquisition.game);
 return games<5?10-games*2:0;
}
function veteranTradeImpact(team,name){
 const current=seasonState.seasonNumber,arrival=managerData.franchiseTenureStarts?.[name];
 const earliest=arrival?.team===team.short?arrival.season:1;
 const seasons=new Map((managerCareer.playerSeasonHistory||[]).filter(s=>s.season>=earliest&&s.season<=current).map(s=>[s.season,s.players]));
 if(!seasons.has(current))seasons.set(current,Object.values(seasonState.playerStats||{}));
 let tenure=0,titles=0,starterYears=0;
 for(let s=current;s>=earliest;s--){
  const rows=(seasons.get(s)||[]).filter(p=>p.name===name&&p.team===team.short);
  const gp=rows.reduce((v,p)=>v+(p.gp||0),0),starts=rows.reduce((v,p)=>v+(p.starts||0),0);
  if(gp<10){if(s===current)continue;break;}
  tenure++;if(starts>=gp/2)starterYears++;
  if((seasonState.championHistory||[]).some(c=>c.season===s&&c.team===team.short))titles++;
 }
 if(tenure<3)return {morale:0,fans:0,tenure,titles};
 const starter=starterYears>=tenure/2;
 return {tenure,titles,morale:Math.min(14,2+(tenure-3)*2+(starter?3:0)+titles*2),fans:Math.min(9,1+(tenure-3)+(starter?2:0)+titles*2)};
}
function fanTradePenalty(team){
 const entry=managerData.fanTradeImpact?.[team.short];if(!entry)return 0;
 return Math.max(0,entry.points-Math.max(0,tradeGameClock(team)-entry.game)*.5);
}
function franchiseSeasons(team,name){
 const arrival=managerData.franchiseTenureStarts?.[name];
 if(arrival?.team===team.short&&Number.isFinite(arrival.season))return Math.max(0,seasonState.seasonNumber-arrival.season+1);
 if(arrival&&arrival.team!==team.short)return 1;
 const seasons=new Set((managerCareer.playerSeasonHistory||[]).filter(s=>s.players?.some(p=>p.name===name&&p.team===team.short)).map(s=>s.season));
 let count=1;
 while(seasons.has(seasonState.seasonNumber-count))count++;
 return count;
}
function franchiseTenureBadge(team,name){
 const seasons=franchiseSeasons(team,name),milestone=seasons>=10?10:seasons>=5?5:0;
 if(!milestone)return null;
 const badge=document.createElement('span');badge.className='franchise-tenure-badge';badge.style.cssText='display:inline-block;border:1px solid #e8c77b;color:#e8c77b;border-radius:5px;padding:4px 7px;font-weight:900';badge.textContent=milestone+'-SEASON FRANCHISE VETERAN';return badge;
}
function recordFranchiseArrival(team,name){
 const previousTeam=managerData.franchiseTenureStarts?.[name]?.team;
 if(previousTeam&&previousTeam!==team.short&&team.roster.includes(name)){
  const previous=managerData.jerseyNumbers?.[previousTeam]?.[name];
  if(Number.isInteger(previous)&&availableJerseyNumbers(team,name).includes(previous)){
   franchiseJerseyNumbers(team)[name]=previous;
   if(team===homeTeam){const player=activePlayerByName(name);if(player)player.number=previous;}
   else if(team===awayTeam){const player=away.find(p=>p.name===name);if(player)player.number=previous;}
  }
 }
 (managerData.franchiseTenureStarts||(managerData.franchiseTenureStarts={}))[name]={team:team.short,season:seasonState.seasonNumber+(['draft','complete'].includes(seasonState.phase)?1:0)};
}
function totalTradeMoralePenalty(team,name){return recentTradeMoralePenalty(team,name)+veteranTradeImpact(team,name).morale;}
function applyRetradeMorale(team,outgoing,incoming=null){
 const veteran=veteranTradeImpact(team,outgoing),penalty=recentTradeMoralePenalty(team,outgoing)+veteran.morale;
 if(veteran.fans){
  const impacts=managerData.fanTradeImpact||(managerData.fanTradeImpact={});
  impacts[team.short]={points:Math.min(30,fanTradePenalty(team)+veteran.fans),game:tradeGameClock(team)};
 }

 if(!penalty)return 0;
 team.roster.forEach((name,i)=>{
  if(name===outgoing||name===incoming)return;
  const p=team===homeTeam?activePlayerByName(name)?.stats:leaguePlayerProfile(name,i);
  if(p)p.morale=clamp((p.morale??75)-penalty*personalityFor(name).loyalty,0,100);
 });
 return penalty;
}
function recordTradeAcquisition(team,name){
 recordFranchiseArrival(team,name);
 if(seasonState.phase==='draft'&&team===homeTeam){
  const rows=managerData.draftPlayerAcquisitions||(managerData.draftPlayerAcquisitions=[]);
  if(!rows.some(p=>p.season===seasonState.seasonNumber&&p.team===team.short&&p.name===name))rows.push({season:seasonState.seasonNumber,team:team.short,name});
 }
 (managerData.tradeAcquisitions||(managerData.tradeAcquisitions={}))[name]={team:team.short,game:tradeGameClock(team)};
}
function pickId(team,season,round){return [team,season,round].join('|');}
function pickOwner(ledger,team,season,round){
 return ledger.find(p=>p.team===team&&p.season===season&&(p.round||1)===round)?.owner||team;
}
function transferPick(ledger,id,from,to){
 const [team,year,r]=id.split('|'),season=Number(year),round=Number(r);
 if(pickOwner(ledger,team,season,round)!==from||from===to)return false;
 const index=ledger.findIndex(p=>p.team===team&&p.season===season&&(p.round||1)===round);
 const entry={team,season,round,owner:to};if(index<0)ledger.push(entry);else ledger[index]=entry;return true;
}
function tradablePicks(owner){
 const result=[],current=seasonState.seasonNumber,ledger=managerData.acquiredPicks||[];
 for(let year=current;year<=current+DRAFT_PICK_HORIZON;year++)for(const t of TEAMS)for(let round=1;round<=3;round++){
  if(year===current&&seasonState.phase!=='regular'){
   if(seasonState.phase!=='draft')continue;
   const index=seasonState.draft.findIndex(p=>p.originalTeam===t.short&&p.round===round);
   if(index<seasonState.draftPick||index<0)continue;
  }
  if(pickOwner(ledger,t.short,year,round)===owner)result.push(pickId(t.short,year,round));
 }return result;
}
function pickDescription(id){const [team,year,round]=id.split('|');return team+' · S'+year+' · Round '+round;}
function packageKey(p){return JSON.stringify([p.team,...['givePlayers','getPlayers','givePicks','getPicks'].map(k=>[...p[k]].sort())]);}
function packageRosterCheck(a,b,give,get,limit){
 if(new Set(give).size!==give.length||new Set(get).size!==get.length||give.some(n=>!a.includes(n))||get.some(n=>!b.includes(n)))return false;
 const aa=a.filter(n=>!give.includes(n)).concat(get),bb=b.filter(n=>!get.includes(n)).concat(give);
 return aa.length>=5&&bb.length>=5&&aa.length<=limit&&bb.length<=limit&&new Set(aa).size===aa.length&&new Set(bb).size===bb.length;
}
function protectedTradeAsset(kind,id){return (managerData.tradeUntouchables?.[kind]||[]).includes(id);}
function packageProtected(p){return p.givePlayers.some(n=>protectedTradeAsset('players',n))||p.givePicks.some(n=>protectedTradeAsset('picks',n));}
function pickMarketValue(id,mode='developing'){
 const [,year,round]=id.split('|'),future=Number(year)-seasonState.seasonNumber;
 return ([0,68,49,33][Number(round)]||0)*Math.pow(.86,future)*(mode==='rebuilding'?1.13:mode==='contending'?.91:1);
}
function rosterChemistryPenalty(before,after){
 return before.slice(0,5).filter(n=>!after.includes(n)).length*7+before.slice(5).filter(n=>!after.includes(n)).length*3;
}
function tradeChemistryPreview(p,team=homeTeam){
 const user=team===homeTeam,remove=user?p.givePlayers:p.getPlayers,add=user?p.getPlayers:p.givePlayers;
 const before=team.roster.slice(),after=before.filter(n=>!remove.includes(n)).concat(add),current=franchiseChemistry(team);
 const offseason=['draft','complete'].includes(seasonState.phase);
 const baseline=offseason&&managerData.chemistryBaseline?.season===seasonState.seasonNumber?managerData.chemistryBaseline.teams[team.short]:null;
 const original=baseline?[...baseline.starters,...baseline.reserves]:before;
 const coachPenalty=baseline&&baseline.coach!==chemistryCoachId(team)?10:0;
 const prior=clamp(current-rosterChemistryPenalty(original,before)-coachPenalty,0,100),next=clamp(current-rosterChemistryPenalty(original,after)-coachPenalty,0,100);
 return {before:prior,after:next,delta:next-prior,offseason};
}
function tradeChemistryText(p){
 const a=tradeChemistryPreview(p);
 return (a.offseason?'PROJECTED NEXT-SEASON CHEMISTRY':'TEAM CHEMISTRY')+' · '+a.before.toFixed(1)+' → '+a.after.toFixed(1)+' ('+(a.delta>=0?'+':'')+a.delta.toFixed(1)+')';
}
function tradablePlayers(team){return team.roster.filter(name=>!isEmergencyReplacement(name));}
function packageHasEmergencyPlayer(p){return [...p.givePlayers,...p.getPlayers].some(isEmergencyReplacement);}
function evaluateTradePackage(p){
 const team=seasonTeamByCode[p.team];if(!tradingOpen()||!team||team===homeTeam)return {error:tradeWindowMessage()};
 if(!p.givePlayers.length&&!p.givePicks.length||!p.getPlayers.length&&!p.getPicks.length)return {error:'Each franchise must give at least one asset.'};
 if(packageHasEmergencyPlayer(p))return {error:'Emergency replacements cannot be traded.'};
 const pickOnlyOffseason=['draft','complete'].includes(seasonState.phase)&&!p.givePlayers.length&&!p.getPlayers.length;
 const released=p.buyerRelease;if(released&&(!validPlayerSale(p)||team.roster.length<rosterLimit()||team.roster.indexOf(released)<5||isEmergencyReplacement(released)||tradePlayerProfile(homeTeam,p.givePlayers[0]).overall+2<tradePlayerProfile(team,released).overall))return {error:'Buyer roster conditions changed.'};
 const buyerRoster=released?team.roster.filter(n=>n!==released):team.roster;
 if(!pickOnlyOffseason&&!packageRosterCheck(homeTeam.roster,buyerRoster,p.givePlayers,p.getPlayers,rosterLimit()))return {error:'Invalid players or roster size. Both teams must retain 5–'+rosterLimit()+' players.'};
 const validGive=new Set(tradablePicks(homeTeam.short)),validGet=new Set(tradablePicks(team.short));
 if(new Set(p.givePicks).size!==p.givePicks.length||new Set(p.getPicks).size!==p.getPicks.length||p.givePicks.some(id=>!validGive.has(id))||p.getPicks.some(id=>!validGet.has(id)))return {error:'A draft pick is no longer available.'};
 const outgoing=p.givePlayers.map(n=>tradePlayerProfile(homeTeam,n)),incoming=p.getPlayers.map(n=>tradePlayerProfile(team,n));
 const salary=arr=>arr.reduce((s,x)=>s+x.salary,0),delta=salary(incoming)-salary(outgoing);
 if(franchisePayroll(homeTeam)+delta>franchiseCap(homeTeam)||franchisePayroll(team)-delta-(released?playerSalary(released):0)>franchiseCap(team))return {error:'Trade exceeds a salary cap.'};
 const mode=opponentFranchiseStrategy(team),remainingRoster=team.roster.filter(n=>!p.getPlayers.includes(n));
 const value=arr=>arr.reduce((s,x)=>s+intrinsicTradeValue(x),0);
 const giveValue=value(outgoing)+p.givePicks.reduce((s,id)=>s+pickMarketValue(id,mode),0),getValue=value(incoming)+p.getPicks.reduce((s,id)=>s+pickMarketValue(id,mode),0);
 const fit=outgoing.reduce((s,x)=>s+opponentRosterValue(team,x,remainingRoster),0)-incoming.reduce((s,x)=>s+opponentRosterValue(team,x,remainingRoster),0);
 const balance=giveValue-getValue,score=balance*.75+fit*.25;
 return {team,outgoing,incoming,score,balance,acceptable:score>=-12&&Math.abs(balance)<=Math.max(20,Math.min(giveValue,getValue)*.30),mode};
}
function commitTradePackage(p){
 const assessment=evaluateTradePackage(p);if(assessment.error||!assessment.acceptable){seasonState.lastResult=assessment.error||'Trade terms are not acceptable.';return false;}
 const {team,outgoing,incoming}=assessment,ledger=(managerData.acquiredPicks||[]).map(x=>({...x}));if(['draft','complete'].includes(seasonState.phase))captureOffseasonChemistryBaseline();const userChemistry=tradeChemistryPreview(p),opponentChemistry=tradeChemistryPreview(p,team);
 for(const id of p.givePicks)if(!transferPick(ledger,id,homeTeam.short,team.short))return false;
 for(const id of p.getPicks)if(!transferPick(ledger,id,team.short,homeTeam.short))return false;
 const old=new Map(home.concat(benchPlayers).map(x=>[x.name,{...x.stats}]));
 for(const x of [...outgoing,...incoming]){storeTradedPlayer(x);managerData.contracts[x.name]={salary:x.salary,years:x.years};}
 let morale=0,fans=0;
 for(const x of outgoing){fans+=veteranTradeImpact(homeTeam,x.name).fans;morale+=applyRetradeMorale(homeTeam,x.name);}
 for(const x of incoming)applyRetradeMorale(team,x.name);
 for(const q of home.concat(benchPlayers))if(old.has(q.name))old.set(q.name,{...q.stats});
 homeTeam.roster=homeTeam.roster.filter(n=>!p.givePlayers.includes(n)).concat(p.getPlayers);
 if(p.buyerRelease){const waived=tradePlayerProfile(team,p.buyerRelease);storeTradedPlayer(waived);(managerData.aiWaivedPlayers||=[]).push({name:waived.name,team:team.short,season:seasonState.seasonNumber});}
 team.roster=team.roster.filter(n=>!p.getPlayers.includes(n)&&n!==p.buyerRelease).concat(p.givePlayers);
 managerData.acquiredPicks=ledger;
 if(!userChemistry.offseason){managerData.teamChemistry=userChemistry.after;managerData.playExecution=clamp((managerData.playExecution??50)+userChemistry.delta,0,100);(managerData.opponentTeamChemistry||(managerData.opponentTeamChemistry={}))[team.short]=opponentChemistry.after;}
 if(seasonState.phase==='draft')for(let i=seasonState.draftPick;i<seasonState.draft.length;i++){const slot=seasonState.draft[i];slot.team=pickOwner(ledger,slot.originalTeam,seasonState.seasonNumber,slot.round);}
 if(outgoing.length||incoming.length){rebuildTeams();
 home.concat(benchPlayers).forEach(q=>{const profile=incoming.find(x=>x.name===q.name);if(profile){const position=q.position;q.stats={...q.stats,...profile,potentialRating:profile.potential};q.position=position;}else if(old.has(q.name))q.stats=old.get(q.name);});}
 for(const x of outgoing)recordTradeAcquisition(team,x.name);for(const x of incoming)recordTradeAcquisition(homeTeam,x.name);
 if(managerData.tradeUntouchables){managerData.tradeUntouchables.players=(managerData.tradeUntouchables.players||[]).filter(n=>homeTeam.roster.includes(n));managerData.tradeUntouchables.picks=(managerData.tradeUntouchables.picks||[]).filter(id=>!p.givePicks.includes(id));}
 managerData.tradeRequests=(managerData.tradeRequests||[]).filter(x=>homeTeam.roster.includes(x.name));
 const describe=(players,picks)=>[...players,...picks.map(pickDescription)].join(' + ');
 const give=describe(p.givePlayers,p.givePicks),get=describe(p.getPlayers,p.getPicks);
 seasonState.lastResult='TRADE COMPLETE · '+give+' for '+get+(morale?' · Morale −'+morale:'')+(fans?' · Fan support −'+fans:'');
 (managerData.tradeHistory||(managerData.tradeHistory=[])).unshift({day:coaching.day,season:seasonState.seasonNumber,team:team.short,outgoing:give,incoming:get});managerData.tradeHistory=managerData.tradeHistory.slice(0,50);
 managerData.incomingTradeOffers=(managerData.incomingTradeOffers||[]).filter(x=>!evaluateTradePackage(x.package).error&&!packageProtected(x.package));
 saveCareer();return true;
}
function counterPackage(p,seen){
 const candidates=[],keys=['givePlayers','getPlayers','givePicks','getPicks'],team=seasonTeamByCode[p.team];if(!team)return null;
 const pools=[tradablePlayers(homeTeam),tradablePlayers(team),tradablePicks(homeTeam.short),tradablePicks(team.short)];
 keys.forEach((k,i)=>{for(const item of p[k])candidates.push({...p,[k]:p[k].filter(x=>x!==item)});for(const item of pools[i])if(!p[k].includes(item)){candidates.push({...p,[k]:[...p[k],item]});for(const old of p[k])candidates.push({...p,[k]:p[k].map(x=>x===old?item:x)});}});
 return candidates.filter(c=>!seen.has(packageKey(c))).map(c=>({c,a:evaluateTradePackage(c)})).filter(x=>x.a.acceptable).sort((a,b)=>Math.abs(a.a.score)-Math.abs(b.a.score))[0]?.c||null;
}
function emptyPackage(team){return {team,givePlayers:[],getPlayers:[],givePicks:[],getPicks:[]};}
function packageDescription(p){const side=(players,picks)=>[...players,...picks.map(pickDescription)].join(' + ')||'—';return side(p.givePlayers,p.givePicks)+' ↔ '+side(p.getPlayers,p.getPicks);}
function tradeRequestChance(morale){return morale<45?.08:morale<55?.025:0;}
function draftOfferKey(){
 const slot=currentDraftSlot();
 return seasonState.phase==='draft'&&slot?.team===homeTeam.short?seasonState.seasonNumber+':'+seasonState.draftPick+':'+slot.originalTeam+':'+slot.round:null;
}
function refreshDraftPickOffers(){
 const key=draftOfferKey(),offers=managerData.incomingTradeOffers||[];
 managerData.incomingTradeOffers=offers.filter(o=>!packageHasEmergencyPlayer(o.package)&&(!o.draftOfferKey||o.draftOfferKey===key&&!packageProtected(o.package)&&!evaluateTradePackage(o.package).error));
 if(!key||managerData.lastDraftOfferKey===key)return;
 managerData.lastDraftOfferKey=key;
 if(managerData.incomingTradeOffers.some(o=>o.draftOfferKey===key))return;
 const slot=currentDraftSlot(),id=pickId(slot.originalTeam,seasonState.seasonNumber,slot.round);
 if(protectedTradeAsset('picks',id)||!tradablePicks(homeTeam.short).includes(id))return;
 const candidates=[];
 for(const team of TEAMS.filter(t=>t!==homeTeam)){
  const later=seasonState.draft.slice(seasonState.draftPick+1).filter(p=>p.team===team.short).map(p=>pickId(p.originalTeam,seasonState.seasonNumber,p.round));
  const future=tradablePicks(team.short).filter(p=>Number(p.split('|')[1])>seasonState.seasonNumber);
  const available=[...later,...future],futureSet=new Set(future);
  const consider=getPicks=>{
   const p={...emptyPackage(team.short),givePicks:[id],getPicks};
   const a=evaluateTradePackage(p);if(a.acceptable)candidates.push({p,a,future:getPicks.some(x=>futureSet.has(x))});
  };
  for(const pick of future)consider([pick]);
  for(let i=0;i<available.length;i++)for(let j=i+1;j<available.length;j++)consider([available[i],available[j]]);
 }
 const chosen=candidates.sort((a,b)=>Math.abs(a.a.score)-Math.abs(b.a.score)||Number(b.future)-Number(a.future)||a.p.team.localeCompare(b.p.team))[0];
 if(chosen)managerData.incomingTradeOffers.push({package:chosen.p,mode:chosen.a.mode,day:coaching.day,season:seasonState.seasonNumber,draftOfferKey:key});
}
function renderDraftOfferNotice(container=seasonPanel){
 if(seasonState.phase!=='draft'||!careerStarted||running||practiceMode)return;
 refreshDraftPickOffers();
 const key=draftOfferKey(),offer=key&&(managerData.incomingTradeOffers||[]).find(o=>o.draftOfferKey===key);
 if(!offer||managerData.dismissedDraftOfferKey===key)return;
 const team=seasonTeamByCode[offer.package.team],card=managerCard('NEW DRAFT TRADE OFFER',team.city+' '+team.name+' wants your current pick. '+packageDescription(offer.package));
 card.setAttribute('role','status');
 card.append(seasonButton('REVIEW OFFER',()=>openDashboardView('trades')),seasonButton('DISMISS NOTIFICATION',()=>{managerData.dismissedDraftOfferKey=key;card.remove();saveCareer();}));
 container.appendChild(card);
}
function refreshTradeInbox(){
 if(!careerStarted||running||practiceMode)return;
 managerData.tradeRequests=(managerData.tradeRequests||[]).filter(x=>!isEmergencyReplacement(x.name));managerData.incomingTradeOffers=(managerData.incomingTradeOffers||[]).filter(o=>validPlayerSale(o.package)&&saleEligible(o.package.givePlayers[0])&&!evaluateTradePackage(o.package).error);if(seasonState.phase==='draft')return;
 const stamp=seasonState.seasonNumber+':'+coaching.day;
 if(managerData.lastTradeInboxDay===stamp)return;managerData.lastTradeInboxDay=stamp;
 const requests=(managerData.tradeRequests||[]).filter(x=>{const p=activePlayerByName(x.name);return p&&p.stats.morale<65;});
 for(const p of home.concat(benchPlayers))if(!isEmergencyReplacement(p.name)&&!requests.some(x=>x.name===p.name)&&Math.random()<tradeRequestChance(p.stats.morale??75)/personalityFor(p.name).loyalty)requests.push({name:p.name,season:seasonState.seasonNumber,day:coaching.day});
 managerData.tradeRequests=requests;
 const offers=(managerData.incomingTradeOffers||[]).filter(x=>validPlayerSale(x.package)&&!packageProtected(x.package)&&!evaluateTradePackage(x.package).error);
 if(tradingOpen()&&offers.length<3&&Math.random()<.25){const names=tradablePlayers(homeTeam).filter(n=>saleEligible(n)&&!offers.some(x=>x.package.givePlayers[0]===n));names.sort((a,b)=>Number(tradeStatus(b)==='shopping')-Number(tradeStatus(a)==='shopping')||a.localeCompare(b));const declined=new Set(managerData.declinedPlayerSales||[]);for(const name of names){const chosen=stableSaleQuote(name);if(!chosen||declined.has(packageKey(chosen)))continue;offers.push({package:chosen,mode:'player sale',day:coaching.day,season:seasonState.seasonNumber});break;}}

 managerData.incomingTradeOffers=offers;
}
function renderPackageTradeCenter(){
 refreshTradeInbox();
 const inbox=managerCard('TRADE INBOX','Opponents pursue roster needs and their franchise strategy. Regular offers expire after five days; draft offers expire when the pick moves on.');seasonPanel.appendChild(inbox);if(seasonState.phase==='draft')seasonPanel.appendChild(seasonButton('← BACK TO DRAFT',()=>openDashboardView('draft')));
 for(const x of managerData.tradeRequests||[])inbox.appendChild(managerCard('TRADE REQUEST · '+x.name,'Unhappy with the current situation · S'+x.season+' · Day '+x.day));
 let draft=emptyPackage(TEAMS.find(t=>t!==homeTeam).short),round=0,seen=new Set(),agreed=null;
 const editor=document.createElement('div');editor.className='season-card';seasonPanel.appendChild(editor);
 const status=document.createElement('p');status.setAttribute('role','status');
 function draw(){
  editor.replaceChildren();const team=seasonTeamByCode[draft.team];const select=managerSelect(TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name})),draft.team);
  select.onchange=()=>{draft=emptyPackage(select.value);round=0;seen.clear();agreed=null;status.textContent='';draw();};editor.append('TRADE PARTNER',select);
  for(const [key,title,items,kind] of [['givePlayers','YOUR PLAYERS',tradablePlayers(homeTeam),'players'],['getPlayers','THEIR PLAYERS',tradablePlayers(team),null],['givePicks','YOUR DRAFT PICKS',tradablePicks(homeTeam.short),'picks'],['getPicks','THEIR DRAFT PICKS',tradablePicks(team.short),null]]){
   const box=document.createElement('div');box.style.cssText='max-height:180px;overflow:auto;display:grid;gap:4px';const heading=document.createElement('strong');heading.textContent=title;editor.appendChild(heading);
   for(const id of items){const row=document.createElement('label');row.style.cssText='display:flex;gap:8px;align-items:center';const cb=document.createElement('input');cb.type='checkbox';cb.checked=draft[key].includes(id);cb.onchange=()=>{draft={...draft,[key]:cb.checked?[...draft[key],id]:draft[key].filter(x=>x!==id)};agreed=null;status.textContent='Terms changed. Propose again.';accept.disabled=true;preview.textContent=packageDescription(draft)+' · '+tradeChemistryText(draft);};row.append(cb,document.createTextNode(key.endsWith('Picks')?pickDescription(id):id));
    if(kind){const lock=document.createElement('button');lock.type='button';lock.textContent=protectedTradeAsset(kind,id)?'LOCKED':'LOCK';lock.onclick=()=>{const all=managerData.tradeUntouchables||(managerData.tradeUntouchables={players:[],picks:[]});all[kind]=protectedTradeAsset(kind,id)?all[kind].filter(x=>x!==id):[...(all[kind]||[]),id];managerData.incomingTradeOffers=(managerData.incomingTradeOffers||[]).filter(o=>!packageProtected(o.package));saveCareer();lock.textContent=protectedTradeAsset(kind,id)?'LOCKED':'LOCK';};row.appendChild(lock);}box.appendChild(row);
   }editor.appendChild(box);
  }
  const preview=document.createElement('p');preview.textContent=packageDescription(draft)+' · '+tradeChemistryText(draft);editor.append(preview,status);
  const propose=seasonButton('PROPOSE / COUNTEROFFER',()=>{round++;seen.add(packageKey(draft));const a=evaluateTradePackage(draft);if(a.acceptable){agreed=draft;status.textContent='ROUND '+round+' · ACCEPTED. Confirm to complete.';accept.disabled=false;return;}const counter=counterPackage(draft,seen);if(!counter){agreed=null;status.textContent='ROUND '+round+' · '+(a.error||'No acceptable counteroffer. Revise the package.');accept.disabled=true;return;}draft=counter;seen.add(packageKey(counter));agreed=counter;status.textContent='ROUND '+round+' · COUNTEROFFER: '+packageDescription(counter);draw();},!tradingOpen());
  const accept=seasonButton('CONFIRM TRADE',()=>{if(agreed&&packageKey(agreed)===packageKey(draft)&&confirm('Complete '+packageDescription(draft)+'?\n'+tradeChemistryText(draft))&&commitTradePackage(draft))renderSeasonPanel();else status.textContent=seasonState.lastResult||'Trade not completed.';},!agreed||!tradingOpen());
  editor.append(propose,accept,seasonButton('RESET NEGOTIATION',()=>{draft=emptyPackage(draft.team);round=0;seen.clear();agreed=null;status.textContent='';draw();}));
 }
 for(const offer of managerData.incomingTradeOffers||[]){const c=managerCard((offer.draftOfferKey?'DRAFT PICK OFFER · ':'')+offer.package.team+' · '+offer.mode.toUpperCase(),packageDescription(offer.package)+' · '+tradeChemistryText(offer.package));c.append(seasonButton('REVIEW / COUNTER',()=>{if(packageProtected(offer.package)||evaluateTradePackage(offer.package).error){renderSeasonPanel();return;}draft=JSON.parse(JSON.stringify(offer.package));agreed=evaluateTradePackage(draft).acceptable?draft:null;round=0;seen.clear();status.textContent='Incoming offer · Review or counter.';draw();}),seasonButton('DECLINE',()=>{managerData.incomingTradeOffers=managerData.incomingTradeOffers.filter(x=>x!==offer);saveCareer();renderSeasonPanel();}));inbox.appendChild(c);}
 draw();
}
function trainFranchisePlayer(name,focus){const p=activePlayerByName(name);if(!p&&!homeTeam.roster.includes(name))return;if(p?.stats.injuryDaysRemaining>0&&!['draft','complete'].includes(seasonState.phase)){seasonState.lastResult=name+' cannot train while injured.';return;}if(!['shooting','finishing','passing','defense','rebounding','speed','strength','vertical'].includes(focus)){seasonState.lastResult='Choose a valid training focus.';return;}seasonState.trainingAssignments=seasonState.trainingAssignments||{};seasonState.trainingAssignments[name]=focus;seasonState.lastResult=name+' assigned to '+focus+' training. Progress is applied during individual practice.';saveCareer();}

function upgradeStaff(role){const staff=coaching[role];if(!staff||staff.level>=5){seasonState.lastResult='This staff member is already at the maximum level.';return;}const cost=staff.level*600000;if(managerData.cash<cost){seasonState.lastResult='Not enough cash for this staff upgrade.';return;}const nextSalary=Math.round(staff.salary*1.12);if(capChargedPayroll()-staff.salary+nextSalary>(managerData.salaryCap||30000000)){seasonState.lastResult='Staff upgrade exceeds salary cap.';return;}managerData.cash-=cost;staff.level++;staff.salary=nextSalary;managerData.transactions.unshift({day:coaching.day,label:staff.name+' upgraded to level '+staff.level,amount:-cost});seasonState.lastResult=staff.name+' upgraded to level '+staff.level+'.';saveCareer();}
function managerSelect(options,value){const el=document.createElement('select');options.forEach(o=>{const op=document.createElement('option');op.value=o.value;op.textContent=o.label;el.appendChild(op);});if(value!==undefined)el.value=value;return el;}
function managerCard(title,detail){const card=document.createElement('div');card.className='season-card';const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=detail;card.append(strong,p);return card;}
function prospectProfile(teamCode,name,index){
 const key=teamCode+'|'+name,team=seasonTeamByCode[teamCode],p=leaguePlayerProfile(name,team?.roster.indexOf(name)??index);
 const profile=tradePlayerProfile(team,name);
 return {...p,...profile,key,teamCode,name,index,scouted:!!managerData.scoutedPlayers[key]?.scouted};
}
function scoutProspect(teamCode,name,index){const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name;if(!team||team===homeTeam||team.roster.indexOf(name)<5)return;if(managerData.scoutedPlayers[key]?.scouted)return;if(managerData.cash<50000){seasonState.lastResult='Scouting a player costs $50,000.';return;}managerData.cash-=50000;const profile=prospectProfile(teamCode,name,index);profile.scouted=true;managerData.scoutedPlayers[key]=profile;managerData.scoutingReports.unshift({day:coaching.day,player:name,team:teamCode,cost:50000});managerData.scoutingReports=managerData.scoutingReports.slice(0,20);seasonState.lastResult='SCOUTING REPORT COMPLETE · '+name+' · OVR '+profile.overall+' · POT '+profile.potential;saveCareer();}
function recruitProspect(teamCode,name,index,years=2){if(isEmergencyReplacement(name)){seasonState.lastResult='Emergency replacements cannot change franchises.';return false;}if(!tradingOpen()){seasonState.lastResult=tradeWindowMessage();return;}const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name,profile=team&&managerData.scoutedPlayers[key]?.scouted?prospectProfile(teamCode,name,index):null;if(!team||!profile?.scouted){seasonState.lastResult='Scout this player before making a recruitment offer.';return;}const rosterIndex=team.roster.indexOf(name);if(rosterIndex<5){seasonState.lastResult='Only reserve players are currently available on the transfer market.';return;}if(homeTeam.roster.length>=rosterLimit()){seasonState.lastResult='Roster limit reached. Release a reserve first.';return;}if(team.roster.length<=5){seasonState.lastResult='The other team must keep at least five players.';return;}if(capChargedPayroll()+profile.salary>(managerData.salaryCap||30000000)){seasonState.lastResult='Recruitment offer exceeds your current salary cap.';return;}const existingStats=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));team.roster.splice(rosterIndex,1);homeTeam.roster.push(name);recordFranchiseArrival(homeTeam,name);managerData.contracts[name]={salary:profile.salary,years:Math.min(4,Math.max(1,Number(years)||2)),bonus:0};delete managerData.scoutedPlayers[key];rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(existingStats.has(p.name))p.stats={...p.stats,...existingStats.get(p.name)};});const recruited=benchPlayers.find(p=>p.name===name);if(recruited){initializeDraftedStats(recruited,profile);recruited.stats.salary=profile.salary;}managerData.transactions.unshift({day:coaching.day,label:'Recruited '+name+' from '+team.city,amount:0});seasonState.lastResult='RECRUITMENT COMPLETE · '+name+' joins on a '+managerData.contracts[name].years+'-year deal.';saveCareer();}

let compactContractsParent='front-office-home',compactPlaybookParent='front-office-home';
function openDashboardView(view){
 const from=seasonState.view;
 if(view==='contracts'&&from!=='contracts')compactContractsParent=['roster','roster-stats'].includes(from)?'dashboard':'front-office-home';
 if(view==='playbook'&&from!=='playbook')compactPlaybookParent=from==='practice-team'?'practice-team':'front-office-home';
 seasonState.view=view;renderSeasonPanel();seasonPanel.classList.add('open');
}
function nextFranchiseGame(){if(seasonState.phase!=='regular')return null;return seasonState.fixtures.filter(r=>Number.isFinite(r.day)).flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));}
function nextGameDay(game){if(!game)return Infinity;const fixture=seasonState.fixtures.find(r=>r.round===game.round);return fixture?(fixture.day||game.day||Infinity):Infinity;}
function updateNextActionButton(){const game=nextFranchiseGame(),gameToday=!!game&&coaching.day>=nextGameDay(game);if(game)playNextButton.textContent='CONTINUE';else if(seasonState.phase==='regular')playNextButton.textContent='SEASON COMPLETE';else if(seasonState.phase==='complete')playNextButton.textContent='SEASON COMPLETE';else if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))playNextButton.textContent='PLAYOFFS ▶';else playNextButton.textContent='📅 NEXT DAY';playNextButton.disabled=running||(!game&&seasonState.phase==='regular')||seasonState.phase==='complete';}
function archiveFanSeasonResults(){
 const history=managerData.fanSeasonResults||(managerData.fanSeasonResults={});
 if(history[seasonState.seasonNumber])return;
 history[seasonState.seasonNumber]=Object.fromEntries(TEAMS.map(t=>{
  const s=seasonState.standings[t.short]||{w:0,l:0};
  return [t.short,{w:s.w,l:s.l,qualified:Object.values(seasonState.playoffSeeds||{}).some(list=>list.includes(t.short)),finalist:seasonState.eastFinal?.winner===t.short||seasonState.westFinal?.winner===t.short,champion:seasonState.champion===t.short}];
 }));
}
function fanRosterStrength(team){
 const ratings=team.roster.map((name,i)=>{
  const p=(team===homeTeam?activePlayerByName(name)?.stats:null)||leaguePlayerProfile(name,i);
  return ['shooting','finishing','strength','defense','passing','rebounding'].reduce((sum,k)=>sum+(p[k]??70),0)/6;
 }).sort((a,b)=>b-a).slice(0,5);
 return ratings.reduce((s,v)=>s+v,0)/Math.max(1,ratings.length);
}
function captureFanExpectations(){
 const season=seasonState.seasonNumber;
 if(managerData.fanExpectations?.season===season)return;
 const strengths=Object.fromEntries(TEAMS.map(t=>[t.short,fanRosterStrength(t)]));
 const mean=Object.values(strengths).reduce((a,b)=>a+b,0)/Math.max(1,TEAMS.length);
 const teams={};
 for(const t of TEAMS){
  const previous=[];
  for(let y=season-1;y>=Math.max(1,season-3);y--){
   const stored=managerData.fanSeasonResults?.[y]?.[t.short];
   const old=stored||managerCareer.history?.find(h=>h.season===y&&h.team===t.short);
   if(old){const w=old.w??old.wins??0,l=old.l??old.losses??0;if(w+l>0)previous.push(w/(w+l));}
  }
  const prior=previous.length?previous.reduce((s,v,i)=>s+v*(previous.length-i),0)/(previous.length*(previous.length+1)/2):.5;
  const roster=clamp(.5+(strengths[t.short]-mean)*.045,.18,.82);
  const titles=(seasonState.championHistory||[]).filter(c=>c.team===t.short&&c.season<season&&c.season>=season-3).length;
  const pastMode=managerData.opponentFranchiseStrategies?.[t.short]?.mode;
  const mode=(roster>=.62||prior>=.63||(pastMode==='contending'&&roster>=.5))?'contending':(roster<.4||prior<.36||(pastMode==='rebuilding'&&roster<.5))?'rebuilding':'developing';
  const target=clamp(roster*.6+prior*.4+Math.min(.09,titles*.035)+(mode==='contending'?.045:mode==='rebuilding'?-.045:0),.2,.85);
  teams[t.short]={target,mode,titles,roster,prior};
 }
 managerData.fanExpectations={season,teams};
}
function franchiseFanExpectation(team){
 captureFanExpectations();
 return managerData.fanExpectations.teams[team.short]||{target:.5,mode:'developing'};
}
function franchiseLongTermFanLoyalty(team){
 const season=seasonState.seasonNumber,code=team.short;
 let loyalty=0;
 for(let y=1;y<season;y++){
  const archived=managerData.fanSeasonResults?.[y]?.[code];
  const career=(managerCareer.history||[]).find(h=>h.season===y&&h.team===code);
  const w=archived?.w??career?.wins??0,l=archived?.l??career?.losses??0;
  if(!(w+l))continue;
  const champion=archived?.champion??(career?.champion||(seasonState.championHistory||[]).some(c=>c.season===y&&c.team===code));
  const finalist=archived?.finalist??(['EASTERN CHAMPION','WESTERN CHAMPION','LEAGUE CHAMPION'].includes(career?.playoffResult));
  const qualified=archived?.qualified??(career?.playoffResult?career.playoffResult!=='REGULAR SEASON':false);
  const change=(w/(w+l)-.5)*12+(champion?8:finalist?4:qualified?2:0);
  loyalty=clamp(loyalty*.88+change*(change<0&&loyalty>0?.6:1),-20,25);
 }
 const retained=team.roster.reduce((total,name)=>total+Math.min(3,veteranTradeImpact(team,name).fans*.5),0);
 return clamp(loyalty+Math.min(10,retained),-20,30);
}
function franchiseMetrics(team=homeTeam){const players=team===homeTeam?home.concat(benchPlayers):team.roster.map((name,i)=>({stats:leaguePlayerProfile(name,i)})),rating=Math.round(players.reduce((sum,p)=>sum+playerOverall(p),0)/Math.max(1,players.length)),morale=Math.round(players.reduce((sum,p)=>sum+(p.stats.morale??75),0)/Math.max(1,players.length)),record=seasonState.standings[team.short]||{w:0,l:0},games=record.w+record.l,winRate=games?record.w/games:.5,expectation=franchiseFanExpectation(team),relative=games?(winRate-expectation.target)*Math.min(1,games/5):0,loyalty=franchiseLongTermFanLoyalty(team),fans=clamp(Math.round(65+loyalty+relative*55*(relative<0&&loyalty>0?.8:1)+(morale-75)*.18-fanTradePenalty(team)+(seasonState.champion===team.short?8:(seasonState.eastFinal?.winner===team.short||seasonState.westFinal?.winner===team.short)?4:Object.values(seasonState.playoffSeeds||{}).some(list=>list.includes(team.short))?2:0)),0,100);return {rating,morale,fans,expectation};}
function upcomingGameWarnings(game,fixtures,roster,teamCode){
 if(!game)return {backToBack:false,lowCondition:[]};
 const day=fixtures.find(r=>r.round===game.round)?.day??game.day;
 const backToBack=fixtures.some(r=>Math.abs(r.day-day)===1&&r.games.some(g=>g.home===teamCode||g.away===teamCode));
 return {backToBack,lowCondition:roster.filter(p=>(p.stats.condition??100)<=30).map(p=>({name:p.name,condition:Math.round(p.stats.condition)}))};
}
function renderDashboard(){
 refreshManagerOffers();refreshTradeInbox();
 document.body.classList.add('dashboard-active');
 const game=nextFranchiseGame(),metrics=franchiseMetrics(),conf=seasonState.dashboardConference||(homeTeam.conference||'Eastern');
 const players=home.concat(benchPlayers),avg=k=>Math.round(players.reduce((v,p)=>v+(p.stats[k]||70),0)/Math.max(1,players.length));
 const offense=Math.round((avg('shooting')+avg('finishing'))/2),defense=avg('strength');
 const record=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const title=document.createElement('div');title.className='dashboard-heading';
 const identity=document.createElement('div');identity.innerHTML='<span class="dashboard-kicker">FRANCHISE HQ</span><h2>'+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'</h2><span class="dashboard-sub">SEASON '+seasonState.seasonNumber+' · DAY '+coaching.day+'</span>';title.appendChild(identity);
 const metricRow=document.createElement('div');metricRow.className='team-metrics';
 for(const [label,value] of [['TEAM RATING',metrics.rating],['MORALE',metrics.morale],['FAN SCORE',metrics.fans],['OFFENSE',offense],['DEFENSE',defense]]){
  const card=document.createElement('div');card.className='team-metric';
  const name=document.createElement('span');name.textContent=label;
  const number=document.createElement('strong');number.textContent=value+'/100';
  const track=document.createElement('div');track.className='metric-track';const fill=document.createElement('i');fill.style.width=clamp(value,0,100)+'%';track.appendChild(fill);
  card.append(name,number,track);metricRow.appendChild(card);
 }
 const expectation=managerCard('FAN EXPECTATIONS',metrics.expectation.mode.toUpperCase()+' · TARGET '+Math.round(metrics.expectation.target*(seasonState.fixtures?.length||19))+' WINS');
 const timeline=document.createElement('section');timeline.className='dashboard-timeline';
 const timelineTitle=document.createElement('div');timelineTitle.className='dashboard-section-title';timelineTitle.textContent='FRANCHISE CALENDAR';timeline.appendChild(timelineTitle);
 const days=document.createElement('div');days.className='timeline-days';
 for(let i=0;i<5;i++){
  const seasonDay=coaching.day+i,offset=seasonDay-coaching.day;
  const day=document.createElement('div');day.className='timeline-day'+(offset===0?' today':offset<0?' yesterday':'');
  const label=document.createElement('span');label.textContent=offset===0?'TODAY':'DAY '+seasonDay;
  const number=document.createElement('strong');number.textContent='D'+seasonDay;
  const event=document.createElement('small');const scheduled=seasonState.fixtures.find(r=>r.day===seasonDay)?.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);
  if(scheduled){const isHome=scheduled.home===homeTeam.short;event.textContent=(isHome?'vs ':'@ ')+(seasonTeamByCode[isHome?scheduled.away:scheduled.home]?.short||'');}else event.textContent='REST / TRAIN';
  day.append(label,number,event);days.appendChild(day);
 }
 timeline.append(days);
 const standings=document.createElement('section');standings.className='dashboard-standings';
 const heading=document.createElement('div');heading.className='standings-heading';
 const standingsTitle=document.createElement('h3');standingsTitle.textContent=conf==='All'?'FULL LEAGUE':conf.toUpperCase()+' CONFERENCE';
 const switcher=document.createElement('button');switcher.className='conference-switch';switcher.textContent=conf==='Eastern'?'WEST →':conf==='Western'?'LEAGUE →':'EAST →';switcher.addEventListener('click',()=>{seasonState.dashboardConference=conf==='Eastern'?'Western':conf==='Western'?'All':'Eastern';renderSeasonPanel();});heading.append(standingsTitle,switcher);
 const tableWrap=document.createElement('div');tableWrap.className='dashboard-table-wrap';
 const table=document.createElement('table');table.innerHTML='<thead><tr><th>#</th><th>TEAM</th><th>W</th><th>L</th><th>LAST 5</th></tr></thead>';
 const tbody=document.createElement('tbody');sortedConference(conf).forEach((t,i)=>{
  const st=seasonState.standings[t.short]||{w:0,l:0};const tr=document.createElement('tr');if(t.short===homeTeam.short)tr.className='my-team';
  for(const value of [i+1,t.city+' '+t.name,st.w,st.l,recentTeamForm(seasonState.fixtures,t.short).join('')||'—']){const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td);}tbody.appendChild(tr);
 });table.appendChild(tbody);tableWrap.appendChild(table);standings.append(heading,tableWrap,seasonButton('FULL STANDINGS',()=>openDashboardView('standings')));
 const summary=document.createElement('div');summary.className='dashboard-record';summary.textContent='YOUR TEAM · '+record.w+'–'+record.l+' · '+seasonState.phase.toUpperCase();
 const recentChamp=(seasonState.championHistory||[])[0];const news=managerCard('LEAGUE NEWS',seasonState.lastResult||(recentChamp?'S'+recentChamp.season+' CHAMPIONS: '+recentChamp.city+' '+recentChamp.name:'THE LEAGUE IS READY FOR TIP-OFF'));
 const injuryCount=players.filter(p=>p.stats.injuryDaysRemaining>0).length;
 const rosterButton=document.getElementById('dashboard-roster-btn');if(rosterButton)rosterButton.textContent='ROSTER'+(injuryCount?' ⚠ '+injuryCount:'');
 if(injuryCount)news.appendChild(seasonButton(injuryCount+' INJURY UPDATE'+(injuryCount===1?'':'S'),()=>openDashboardView('roster')));
 const inboxCount=reviewableSaleOffers().length;if(inboxCount)news.appendChild(seasonButton('TRADE INBOX · '+inboxCount,()=>{compactTradeTab='Offers';compactMenuKey='';openDashboardView('trades');}));
 const tiles=document.createElement('div');tiles.className='rh-dashboard-tiles';for(const [label,view] of [['ROSTER','roster'],['LEAGUE','standings'],['DEVELOPMENT','development'],['FRONT OFFICE','front-office-home']])tiles.appendChild(seasonButton(label,()=>openDashboardView(view)));
 title.appendChild(summary);seasonPanel.append(title,timeline,metricRow,news,tiles);renderPlayoffOpponentPreview();
 if(game){const opponent=seasonTeamByCode[game.home===homeTeam.short?game.away:game.home],r=seasonState.standings[opponent.short]||{w:0,l:0};const warnings=upcomingGameWarnings(game,seasonState.fixtures,players,homeTeam.short);if(warnings.backToBack)seasonPanel.appendChild(managerCard('BACK-TO-BACK GAMES','The next fixture is adjacent to another scheduled game day.'));if(warnings.lowCondition.length){const alert=managerCard('LOW CONDITION · '+warnings.lowCondition.length+' PLAYERS',warnings.lowCondition.map(p=>p.name+' · '+p.condition+'%').join(' | '));alert.appendChild(seasonButton('REVIEW ROSTER',()=>openDashboardView('roster')));seasonPanel.appendChild(alert);}}renderContractExpiryNotice(seasonPanel);renderPlayoffEliminationSummary();if(['draft','complete'].includes(seasonState.phase))seasonPanel.appendChild(seasonButton('COACHING CAREER · '+(managerData.managerOffers||[]).length+' OFFERS',()=>openDashboardView('jobs')));if(canSimulateFixture(game,coaching.day,nextGameDay(game),seasonState.phase,running))seasonPanel.appendChild(seasonButton('SIMULATE NEXT GAME',simulateNextUserGame));seasonPanel.appendChild(seasonButton('TUTORIAL',()=>openDashboardView('tutorial')));if(seasonState.lastMatchBox)seasonPanel.appendChild(seasonButton('LAST GAME BOX SCORE',()=>openDashboardView('last-game')));const banners=(seasonState.championHistory||[]).filter(c=>c.team===homeTeam.short);if(banners.length){const banner=managerCard('CHAMPIONSHIP BANNERS',banners.map(c=>'🏆 S'+c.season).join(' · '));banner.addEventListener('click',()=>openDashboardView('championship-history'));seasonPanel.appendChild(banner);}
 updateNextActionButton();
}

const trainingSummaryAttributes=['shooting','finishing','passing','rebounding','defense','strength','speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'];
function trainingSnapshot(){
 return {chemistry:managerData.teamChemistry??50,players:home.concat(benchPlayers).map(p=>({name:p.name,stats:{...p.stats}}))};
}
function trainingChanges(before,after){
 const players=after.players.map(p=>{const old=before.players.find(x=>x.name===p.name);if(!old)return null;
 const changes=trainingSummaryAttributes.filter(k=>Number.isFinite(p.stats[k])&&Number.isFinite(old.stats[k])&&p.stats[k]-old.stats[k]>=.005).map(k=>k+' +'+(p.stats[k]-old.stats[k]).toFixed(2));
 if(p.stats.xpLevel>old.stats.xpLevel)changes.push('LEVEL +'+(p.stats.xpLevel-old.stats.xpLevel));
 return {name:p.name,changes};}).filter(p=>p&&p.changes.length);
 return {chemistry:after.chemistry-before.chemistry,players};
}
function showTrainingSummary(before,label){
 const result=trainingChanges(before,trainingSnapshot()),panel=document.createElement('section');panel.id='training-summary';panel.className='rh-compact-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.style.cssText='position:fixed;inset:10%;z-index:9999;background:#142323;color:#fff4d9;padding:20px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const heading=managerCard(label+' COMPLETE','TEAM CHEMISTRY '+(result.chemistry>=0?'+':'')+result.chemistry.toFixed(2)+' · NOW '+(managerData.teamChemistry??50).toFixed(2));
 heading.id='training-summary-title';panel.setAttribute('aria-labelledby',heading.id);
 const rows=document.createElement('div');rows.className='rh-training-summary-rows';
 const footer=document.createElement('footer');footer.className='rh-training-summary-footer';
 const count=document.createElement('small');count.setAttribute('aria-live','polite');
 function control(text,action){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',action);return b;}
 let page=0;const size=2,pages=Math.max(1,Math.ceil(result.players.length/size));
 const prev=control('Previous',()=>show(page-1)),next=control('Next',()=>show(page+1)),done=control('CONTINUE',()=>{panel.remove();seasonPanel.querySelector('.rh-menu-footer .rh-primary')?.focus();});
 prev.hidden=next.hidden=count.hidden=pages<2;
 function show(index){
  page=Math.max(0,Math.min(pages-1,index));
  rows.replaceChildren(...(result.players.length?result.players.slice(page*size,(page+1)*size).map(p=>managerCard(p.name,p.changes.join(' · '))):[managerCard('INDIVIDUAL IMPROVEMENTS','No attribute increases this session.')]));
  prev.disabled=page===0;next.disabled=page===pages-1;count.textContent=(page+1)+' / '+pages;
 }
 footer.append(prev,count,next,done);panel.append(heading,rows,footer);show(0);document.body.append(panel);done.focus({preventScroll:true});
}
function openOffDayChoice(){
 if(running||document.getElementById('off-day-choice'))return;
 const game=nextFranchiseGame();if(!game||coaching.day>=nextGameDay(game))return;
 const panel=document.createElement('section');panel.id='off-day-choice';panel.className='rh-compact-dialog';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','off-day-title');panel.style.cssText='position:fixed;inset:10%;z-index:9999;background:#142323;color:#fff4d9;padding:20px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const title=document.createElement('h3');title.id='off-day-title';title.textContent='DAY '+coaching.day+' · CHOOSE ACTIVITY · NEXT GAME DAY '+nextGameDay(game);panel.append(title);
 const intensity=document.createElement('select');['Light','Normal','Intensive'].forEach(v=>intensity.add(new Option(v,v)));intensity.value='Normal';intensity.setAttribute('aria-label','Training intensity');const intensityRow=document.createElement('label');intensityRow.className='rh-offday-intensity';intensityRow.append(document.createTextNode('Training intensity'),intensity);panel.append(intensityRow);const options=document.createElement('div');options.className='rh-offday-options';panel.append(options);
 function choice(label,description,mode){const p=document.createElement('p');p.textContent=description;const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const next=nextFranchiseGame();if(running||!next||coaching.day>=nextGameDay(next)){panel.remove();return;}const before=trainingSnapshot();if(mode==='rest'){takeRestDay();seasonState.lastResult='REST DAY · TEAM RECOVERED';}else{const n=intensity.value==='Light'?1:intensity.value==='Intensive'?3:2;coaching.day++;if(mode==='team'){managerData.teamChemistry=Math.min(100,(managerData.teamChemistry??50)+n*personalityChemistry(homeTeam));managerData.playExecution=Math.min(100,(managerData.playExecution??50)+n);practicePlayProficiency(n);}home.concat(benchPlayers).forEach(p=>{if(p.stats.injuryDaysRemaining>0){p.stats.injuryDaysRemaining=Math.max(0,p.stats.injuryDaysRemaining-1);if(!p.stats.injuryDaysRemaining)p.stats.injury=null;return;}p.stats.condition=Math.max(20,p.stats.condition-n*(mode==='team'?2:3));p.stats.stamina=Math.max(0,p.stats.stamina-n*4);if(mode==='individual')trainPlayerPosition(p,n*5);if(mode==='individual'&&p.stats.xpLevel<p.stats.potential){['shooting','strength',seasonState.trainingAssignments?.[p.name]].filter((v,i,a)=>v&&a.indexOf(v)===i).forEach(k=>{if(Number.isFinite(p.stats[k]))improveHomeAttribute(p,k,n*.25*youthDevelopmentFactor(managerData.playerAges?.[p.name]??p.stats.age??25));});addPlayerXP(p,n*6);}if(Math.random()<n*.005*(1+(100-p.stats.condition)/30))injurePlayer(p);});seasonState.lastResult=label+' COMPLETE · '+intensity.value.toUpperCase();}panel.remove();renderSeasonPanel();saveCareer();if(mode!=='rest')showTrainingSummary(before,label);};const option=document.createElement('div');option.className='rh-offday-option';option.append(b,p);options.append(option);}
 choice('TEAM PRACTICE','Improve chemistry and play execution. Costs condition and stamina.','team');choice('INDIVIDUAL PRACTICE','Improve shooting, strength and assigned focus. Higher fatigue and injury risk.','individual');choice('REST DAY','Recover condition and stamina, and heal injuries.','rest');const close=document.createElement('button');close.textContent='CANCEL';close.className='rh-offday-cancel';close.onclick=()=>panel.remove();panel.append(close);document.body.append(panel);
}
function dashboardContinueCaption(){
 if(['draft','complete'].includes(seasonState.phase))return 'DRAFT · OFFSEASON';
 if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))return 'PLAYOFFS · ADVANCE';
 const game=nextFranchiseGame();
 if(!game)return 'SEASON COMPLETE';
 if(coaching.day<nextGameDay(game))return 'OFF DAY · CHOOSE ACTIVITY';
 const {needed}=emergencyRosterPlan();
 return needed?'ROSTER · '+Math.max(0,5-needed)+'/5 ELIGIBLE':'GAME DAY · TIP OFF';
}
function advanceDashboardDay(){if(running||managerCareer.retired)return;const game=nextFranchiseGame();if(game&&coaching.day>=nextGameDay(game)){playNextFranchiseFixture();return;}if(game&&coaching.day<nextGameDay(game)){openOffDayChoice();return;}if(seasonState.phase!=='regular'){simulatePlayoffStage();if(pendingPlayoffSeries()){openDashboardView('playoffs');return;}coaching.day++;seasonState.lastResult='DAY ADVANCED';renderSeasonPanel();saveCareer();}}
function rosterPortrait(player,index){
 const a=player.stats||{},hash=Array.from(player.name).reduce((n,ch)=>((n*31)+ch.charCodeAt(0))>>>0,7);
 const skin=['#8d573b','#c8875b','#e0ad82','#6c402f','#b87551','#a16849','#edc29e','#573b2d'][(hash>>>3)%8],hair=['#211b1a','#3b251b','#171717','#6b432b','#8a5a32','#ba965b','#4f3527'][(hash>>>7)%7],jersey=homeTeam.primary||'#2864f6';
 const hairStyle=hash%8,faceX=48+(hash%5-2),eyeY=47+(hash%4);const extras=hairStyle===3?'<rect x="28" y="9" width="40" height="13" rx="5" fill="'+hair+'"/>':hairStyle===4?'<path d="M28 26 Q48 -4 68 26 L65 12 L31 12Z" fill="'+hair+'"/>':hairStyle===5?'<path d="M27 27 L69 27" stroke="#fff4d9" stroke-width="5"/>':hairStyle===6?'<path d="M31 52 Q48 80 65 52 L63 66 Q48 77 33 66Z" fill="'+hair+'"/>':hairStyle===7?'<path d="M29 24 L34 9 L41 16 L48 3 L55 16 L63 8 L68 24Z" fill="'+hair+'"/>':'';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" shape-rendering="crispEdges"><rect width="96" height="96" fill="#17304c"/><path d="M10 96 Q13 68 34 65 L62 65 Q84 69 88 96Z" fill="${jersey}"/><path d="M33 67 L48 82 L63 67 L59 61 L37 61Z" fill="${skin}"/><path d="M${faceX-20} 25 Q${faceX-18} 8 ${faceX} 10 Q${faceX+21} 9 ${faceX+20} 29 L${faceX+17} 54 Q${faceX+12} 67 ${faceX} 68 Q${faceX-14} 66 ${faceX-18} 53Z" fill="${skin}"/><path d="M${faceX-20} 30 Q${faceX-25} 5 ${faceX} 7 Q${faceX+25} 5 ${faceX+21} 32 L${faceX+14} 23 Q${hairStyle===0?faceX:faceX-4} 15 ${faceX-7} 20 L${faceX-17} 34Z" fill="${hair}"/>${hairStyle===1?`<path d="M${faceX-20} 22 L${faceX-25} 39 L${faceX-18} 43 L${faceX-14} 27 M${faceX+17} 24 L${faceX+24} 40 L${faceX+17} 43Z" fill="${hair}"/>`:''}<rect x="${faceX-10}" y="${eyeY}" width="5" height="4" fill="#171717"/><rect x="${faceX+6}" y="${eyeY}" width="5" height="4" fill="#171717"/><path d="M${faceX-5} 57 Q${faceX} 61 ${faceX+6} 57" stroke="#542d28" stroke-width="2" fill="none"/><path d="M10 96 L18 78 L31 70 L42 83 L48 96 M86 96 L78 78 L65 70 L54 83 L48 96" fill="${jersey}"/><path d="M36 73 L48 86 L60 73" fill="none" stroke="#fff" stroke-width="3"/>${extras}<rect x="0" y="91" width="96" height="5" fill="#0b1e32"/></svg>`;
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function playerProfileOverall(a){return Math.round((a.shooting+a.finishing+a.passing+a.rebounding+a.defense+a.strength)/6);}
function developmentRatings(stats){const result={};for(const k of ['shooting','finishing','passing','rebounding','defense','strength','speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'])if(Number.isFinite(stats?.[k]))result[k]=stats[k];return result;}
function developmentSnapshot(){
 const result={},counts=new Map();
 for(const team of TEAMS)for(const name of team.roster)counts.set(name,(counts.get(name)||0)+1);
 for(const team of TEAMS)for(const [i,name] of team.roster.entries()){
  const p=team===homeTeam?activePlayerByName(name)?.stats:null;
  const key=counts.get(name)>1?JSON.stringify([team.short,name]):name;
  result[key]=developmentRatings(p||leaguePlayerProfile(name,i));
 }
 return result;
}
function developmentBaseline(snapshot,team,name){
 if(!snapshot)return undefined;
 const exact=snapshot[JSON.stringify([team.short,name])];
 if(exact)return exact;
 // Older snapshots could overwrite one of two players with the same name.
 return TEAMS.filter(t=>t.roster.includes(name)).length>1?undefined:snapshot[name];
}
function developmentDelta(current,before,key){return Number.isFinite(current?.[key])&&Number.isFinite(before?.[key])?Math.round((current[key]-before[key])*10)/10:null;}
function overallFromDevelopment(stats){
 if(!stats||!['shooting','finishing','passing','rebounding','defense','strength'].every(k=>Number.isFinite(stats[k])))return null;
 return playerProfileOverall(stats);
}
function seasonOverallChanges(team=homeTeam,start=managerData.developmentTracking?.seasonStart,end=developmentSnapshot()){
 return team.roster.map(name=>{const before=overallFromDevelopment(developmentBaseline(start,team,name)),after=overallFromDevelopment(developmentBaseline(end,team,name));return {name,before,after,delta:before===null||after===null?null:after-before};});
}
function captureSeasonOverallChanges(){
 const tracking=managerData.developmentTracking||(managerData.developmentTracking={});
 if(tracking.seasonEndOverall?.season===seasonState.seasonNumber&&tracking.seasonEndOverall.team===homeTeam.short)return;
 tracking.seasonEndOverall={season:seasonState.seasonNumber,team:homeTeam.short,rows:seasonOverallChanges(homeTeam,tracking.season===seasonState.seasonNumber?tracking.seasonStart:null)};
}
function renderSeasonOverallChanges(){
 const tracking=managerData.developmentTracking||{};let report=tracking.seasonEndOverall;
 if(!['draft','complete'].includes(seasonState.phase))return;
 if(!report||report.season!==seasonState.seasonNumber||report.team!==homeTeam.short){
  // Old saves may already have a season-end snapshot from the existing archive flow.
  if(tracking.offseasonSeason===seasonState.seasonNumber&&tracking.offseasonBefore){
   report={rows:seasonOverallChanges(homeTeam,tracking.season===seasonState.seasonNumber?tracking.seasonStart:null,tracking.offseasonBefore).filter(x=>x.after!==null)};
  }else{
   seasonPanel.appendChild(managerCard('SEASON PLAYER DEVELOPMENT','Season-end rating snapshot unavailable for this older career. Future completed seasons will show rating changes.'));return;
  }
 }
 const card=managerCard('SEASON PLAYER DEVELOPMENT','Overall rating changes from the season opening to its conclusion. — means no recorded baseline.');
 for(const row of report.rows){const delta=row.delta===null?'—':(row.delta>0?'+':'')+row.delta;card.appendChild(managerCard(row.name,(row.before??'—')+' → '+(row.after??'—')+' OVR · CHANGE '+delta));}
 seasonPanel.appendChild(card);
}
function developmentChangesCard(player){
 const history=managerData.developmentTracking||{},baseline=snapshot=>developmentBaseline(snapshot,homeTeam,player.name),start=history.season===seasonState.seasonNumber?baseline(history.seasonStart):undefined,offBefore=baseline(history.offseasonBefore),offAfter=baseline(history.offseasonAfter);
 const card=managerCard('ATTRIBUTE DEVELOPMENT','Changes since season start / previous offseason. — means no historical baseline.');
 const table=document.createElement('table');table.style.cssText='width:100%;font-size:12px;text-align:right';
 const fmt=v=>v===null?'—':v>0?'+'+v:String(v);
 for(const values of [['ATTRIBUTE','SEASON','OFFSEASON'],...Object.keys(developmentRatings(player.stats)).map(k=>[k.toUpperCase(),fmt(developmentDelta(player.stats,start,k)),fmt(developmentDelta(offAfter,offBefore,k))])]){
  const tr=document.createElement('tr');values.forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;td.style.cssText='padding:5px;'+(i===0?'text-align:left':'');tr.appendChild(td);});table.appendChild(tr);
 }card.appendChild(table);return card;
}
function startDevelopmentSeason(){home.concat(benchPlayers).forEach(positionRecord);const tracking=managerData.developmentTracking||(managerData.developmentTracking={});tracking.seasonStart=developmentSnapshot();tracking.season=seasonState.seasonNumber;}
function captureDevelopmentOffseason(){const tracking=managerData.developmentTracking||(managerData.developmentTracking={});if(tracking.offseasonSeason!==seasonState.seasonNumber){tracking.offseasonSeason=seasonState.seasonNumber;tracking.offseasonBefore=developmentSnapshot();}}
function retirementAgeNotice(age){
 return age>=33?'Annual retirement is now possible. Retirement probability increases with age.':'';
}
function finalsMvpAwardCard(name){
 const awards=(managerCareer.playerAwards||[]).filter(a=>a.player===name&&a.type==='FINALS MVP');
 if(!awards.length)return null;
 return managerCard('FINALS MVP · '+awards.length,awards.map(a=>'SEASON '+a.season+' · '+a.team).join(' | '));
}
function isRookieProfile(name){
 const first=managerData.rookieSeasons?.[name],season=seasonState.seasonNumber,offseason=['draft','complete'].includes(seasonState.phase);
 return !isEmergencyReplacement(name)&&(first===season&&!offseason||first===season+1&&offseason);
}
function appendRookieStatus(card,name){
 if(!isRookieProfile(name))return;
 const badge=document.createElement('span');badge.className='rookie-status-badge';badge.textContent='ROOKIE';badge.style.cssText='display:inline-block;align-self:flex-start;padding:4px 8px;border:1px solid #e8c77b;border-radius:4px;color:#e8c77b;font:bold 12px monospace';card.appendChild(badge);
}
function renderRosterProfile(player,index,contractFeedback=null,goBack=null){
 if(!goBack){const view=seasonState.view,scroll=seasonPanel.scrollTop||0;goBack=()=>{seasonState.view=view;renderSeasonPanel();seasonPanel.scrollTop=scroll;};}
 seasonPanel.replaceChildren();
 const a=player.stats,contract=defaultContract(player.name,a.salary),profile=document.createElement('section');profile.className='roster-profile';
 const back=seasonButton(seasonState.view==='draft'?'← BACK TO DRAFT SUMMARY':seasonState.view==='roster'?'← BACK TO ROSTER':'← BACK',goBack||(()=>renderSeasonPanel()));profile.appendChild(back);
 if(contractFeedback)profile.appendChild(managerCard(contractFeedback.success?'CONTRACT EXTENSION CONFIRMED':'CONTRACT NOT EXTENDED',contractFeedback.message));
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=rosterPortrait(player,index);portrait.alt=player.name+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>PLAYER PROFILE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=player.name;identity.querySelector('strong').textContent='#'+player.number+' · '+(contractExpired(player.name)?'INELIGIBLE':player.position||'RESERVE')+' · '+playerProfileOverall(a)+' OVR';hero.append(portrait,identity);profile.appendChild(hero);appendEmergencyBadge(profile,player.name);appendRookieStatus(profile,player.name);
 const summary=document.createElement('div');summary.className='roster-profile-summary';[['AGE',a.age+' YEARS'],['SALARY','$'+contract.salary.toLocaleString()+'/YR'],['CONTRACT',contract.years+' YEARS LEFT'+(contract.years>0?contractExpiryLabel(player.name):'')],['POTENTIAL',fixedPlayerPotential(player.name,a)+' / 99']].forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small>'+label+'</small><b></b>';item.querySelector('b').textContent=value;summary.appendChild(item);});profile.appendChild(summary);const tenure=franchiseSeasons(homeTeam,player.name);profile.appendChild(managerCard('SEASONS WITH TEAM',tenure===0?'0 · JOINS NEXT SEASON':String(tenure)));const tenureBadge=franchiseTenureBadge(homeTeam,player.name);if(tenureBadge)profile.appendChild(tenureBadge);const origin=rememberDraftOrigins()[player.name];profile.appendChild(managerCard('ORIGINAL DRAFTING FRANCHISE',origin?(seasonTeamByCode[origin.team]?.name||origin.team)+' ('+origin.team+') · ROUND '+origin.round+' · PICK '+origin.pick+' · DRAFT SEASON '+origin.season:managerData.undraftedOrigins?.[player.name]?'UNDRAFTED · DRAFT SEASON '+managerData.undraftedOrigins[player.name].season:'Draft information not recorded'));const expiredBadge=expiredContractBadge(player.name);if(expiredBadge)profile.appendChild(expiredBadge);if(retirementAgeNotice(a.age))profile.appendChild(managerCard('RETIREMENT MILESTONE',retirementAgeNotice(a.age)));profile.appendChild(championshipRingCard(player.name));const finalsAward=finalsMvpAwardCard(player.name);if(finalsAward)profile.appendChild(finalsAward);profile.appendChild(developmentChangesCard(player));profile.appendChild(playerRoleCard(player,index,goBack));
 if(!running){
  const jerseyCard=managerCard('JERSEY NUMBER · #'+player.number,'Choose any unused, non-retired number from 0 to 99.');
  const numbers=availableJerseyNumbers(homeTeam,player.name);
  const numberSelect=managerSelect(numbers.map(n=>({value:String(n),label:'#'+n})),String(player.number));
  jerseyCard.appendChild(numberSelect);
  jerseyCard.appendChild(seasonButton('CHANGE JERSEY NUMBER',()=>{if(changeFranchiseJersey(player.name,Number(numberSelect.value)))renderRosterProfile(player,index,null,goBack);},numbers.length<2));
  profile.appendChild(jerseyCard);
 }
 const season=Object.values(seasonState.playerStats||{}).find(p=>p.team===homeTeam.short&&p.name===player.name)||{};const avg=k=>season.gp?((season[k]||0)/season.gp).toFixed(1):'—';const pct=(m,a)=>season[a]?((season[m]||0)*100/season[a]).toFixed(1)+'%':'—';
 const careerAvg=playerCareerAverages(player.name),highs=playerCareerHighs(player.name,homeTeam.short);const groups=[['CAREER HIGHS · RECORDED GAMES',[['POINTS',highs?.pts??'—'],['REBOUNDS',highs?.reb??'—'],['ASSISTS',highs?.ast??'—'],['STEALS',highs?.stl??'—'],['BLOCKS',highs?.blk??'—']]],['CAREER AVERAGES',[['GP',String(careerAvg.gp)],['PPG',careerAvg.pts],['RPG',careerAvg.reb],['APG',careerAvg.ast],['SPG',careerAvg.stl],['BPG',careerAvg.blk],['MPG',careerAvg.min],['FG%',careerAvg.fg],['3PT%',careerAvg.three],['FT%',careerAvg.ft]]],['SEASON STATISTICS',[['PPG',avg('pts')],['RPG',avg('reb')],['APG',avg('ast')],['SPG',avg('stl')],['BPG',avg('blk')],['MPG',avg('min')],['FG%',pct('fgm','fga')],['3PT%',pct('tpm','tpa')],['FT%',pct('ftm','fta')]]],['BASKETBALL SKILLS',[['THREE-POINT',a.threePoint??a.shooting??70],['TWO-POINT',a.shooting],['MIDRANGE',a.midrange??a.shooting??70],['FINISHING',a.finishing],['FREE THROW',a.freeThrow??a.shooting??70],['PASSING',a.passing],['DRIBBLING',a.dribbling??a.passing??70],['REBOUNDING',a.rebounding],['DEFENSE',a.defense],['STEALING',a.stealing??a.defense??70],['BLOCKING',a.blocking??a.defense??70]]],['PHYSICAL ATTRIBUTES',[['HEIGHT',Math.floor(a.height/12)+"' "+(a.height%12)+'"'],['STRENGTH',a.strength],['SPEED',a.speed],['VERTICAL',a.vertical],['STAMINA',Math.round(a.stamina)+'%'],['CONDITION',Math.round(a.condition)+'%']]]];
 groups.forEach(([title,items])=>{const group=document.createElement('div');group.className='roster-stat-group';const h=document.createElement('h3');h.textContent=title;group.appendChild(h);const grid=document.createElement('div');grid.className='roster-stat-grid';items.forEach(([label,value])=>{const cell=document.createElement('div');cell.className='roster-stat';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=value;cell.append(name,val);if(typeof value==='number'){const meter=document.createElement('i');meter.style.width=Math.max(0,Math.min(100,value))+'%';cell.appendChild(meter);}grid.appendChild(cell);});group.appendChild(grid);profile.appendChild(group);});
 const extra=document.createElement('p');extra.className='roster-profile-extra';extra.textContent='MORALE '+Math.round(a.morale)+'% · XP LEVEL '+a.xpLevel+' · '+rosterAvailabilityText(player)+injuryReturnLabel(a);profile.appendChild(extra);const contractInfo=document.createElement('section');contractInfo.className='season-card';const expiration=seasonState.seasonNumber+Math.max(0,contract.years);contractInfo.appendChild(document.createTextNode('CONTRACT DETAILS · $'+contract.salary.toLocaleString()+'/YEAR · '+contract.years+' YEARS REMAINING · $'+(contract.salary*contract.years).toLocaleString()+' REMAINING VALUE · EXPIRES AFTER SEASON '+expiration));if(!isEmergencyReplacement(player.name))contractInfo.appendChild(document.createTextNode(' · EXTENSION DEMAND $'+contractSalaryDemand(tradePlayerProfile(homeTeam,player.name)).toLocaleString()+'/YEAR'));const duration=contractDurationSelect(contract.years);duration.disabled=contract.years>=4||isEmergencyReplacement(player.name);contractInfo.appendChild(duration);contractInfo.appendChild(seasonButton('EXTEND CONTRACT',()=>{const success=renewPlayerContract(player.name,duration.value);renderRosterProfile(player,index,{success,message:seasonState.lastResult},goBack);},contract.years>=4||isEmergencyReplacement(player.name)));if(isEmergencyReplacement(player.name))contractInfo.appendChild(managerCard('EMERGENCY CONTRACT','Automatically released at the end of this season. Cannot be traded.'));contractInfo.appendChild(seasonButton('OPEN TRADE MENU',()=>{seasonState.view='trades';seasonState.lastResult='Select a trade partner for '+player.name+'.';renderSeasonPanel();},isEmergencyReplacement(player.name)));if(isEmergencyReplacement(player.name)&&!canReleaseExpired(player.name))contractInfo.appendChild(seasonButton('RELEASE EMERGENCY PLAYER',()=>{if(confirm('Release '+player.name+'?')&&releaseReserve(player.name))(goBack||renderSeasonPanel)();},!canReleaseEmergency(player.name)));else if(index>=5||canReleaseExpired(player.name))contractInfo.appendChild(seasonButton('CUT PLAYER',()=>{if(confirm('Cut '+player.name+' from the roster? This action cannot be undone.')){releaseReserve(player.name);goBack();}},homeTeam.roster.length<=5&&!canReleaseExpired(player.name)));else contractInfo.appendChild(document.createTextNode('Starting players cannot currently be cut from this roster.'));profile.appendChild(contractInfo);seasonPanel.appendChild(profile);compactPlayerProfile(profile,player.name,goBack);
}
function injuryReturnLabel(stats){
 if(!(stats.injuryDaysRemaining>0))return '';
 const day=scheduleReturnDay(coaching.day,stats.injuryDaysRemaining);
 return day===null?' · EXPECTED RETURN: AFTER REGULAR SEASON':' · EXPECTED RETURN: DAY '+(day+1);
}
function scheduleReturnDay(startDay,remaining){
 const gameDays=new Set((seasonState.fixtures||[]).map(r=>r.day));let left=Math.max(0,Number(remaining)||0),day=Math.max(1,Number(startDay)||1);
 while(left>0&&day<=30){if(!gameDays.has(day))left--;if(left>0)day++;}
  return left===0?Math.min(day,30):null;
}
function renderScheduleCalendar(){
 const wrap=document.createElement('section');wrap.className='schedule-calendar-wrap';
 const top=document.createElement('div');top.className='schedule-calendar-top';
 const title=document.createElement('div');title.innerHTML='<small>REGULAR SEASON</small><h3>SEASON CALENDAR</h3><p>ALL 19 MATCHUPS · 30 SEASON DAYS</p>';
 const current=document.createElement('span');current.className='schedule-current-day';current.textContent='CURRENT · DAY '+String(Math.min(30,coaching.day)).padStart(2,'0');top.append(title,current);wrap.appendChild(top);
 const legend=document.createElement('div');legend.className='schedule-legend';legend.innerHTML='<span><b class="schedule-win">W</b> WIN</span><span><b class="schedule-loss">L</b> LOSS</span><span><b class="schedule-upcoming">VS</b> UPCOMING</span><span><b class="schedule-injury">!</b> INJURY</span>';wrap.appendChild(legend);
 const grid=document.createElement('div');grid.className='schedule-calendar-grid';
 ['SUN','MON','TUE','WED','THU','FRI','SAT'].forEach(label=>{const d=document.createElement('div');d.className='schedule-weekday';d.textContent=label;grid.appendChild(d);});
 const gamesByDay=new Map();(seasonState.fixtures||[]).forEach(round=>{const game=round.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);if(game)gamesByDay.set(round.day,{game,round});});
 const events=home.concat(benchPlayers).filter(p=>p.stats.injuryDaysRemaining>0).map(p=>({type:'injury',player:p.name,injury:p.stats.injury,day:coaching.day,season:seasonState.seasonNumber}));
 const eventsByDay=new Map();events.forEach(e=>{if(!eventsByDay.has(e.day))eventsByDay.set(e.day,[]);eventsByDay.get(e.day).push(e);});
 const selected=Math.max(1,Math.min(30,Number(seasonState.scheduleSelectedDay)||coaching.day||1));
 for(let day=1;day<=42;day++){
  if(day>40){const empty=document.createElement('div');empty.className='schedule-day-empty';grid.appendChild(empty);continue;}
  const cell=document.createElement('button');cell.type='button';cell.className='schedule-day'+(day===selected?' selected':'')+(day===coaching.day?' today':'');cell.setAttribute('aria-label','Season day '+day);
  const num=document.createElement('span');num.className='schedule-day-number';num.textContent=String(day);cell.appendChild(num);
  const match=gamesByDay.get(day);
  if(match){const g=match.game,homeGame=g.home===homeTeam.short,oppCode=homeGame?g.away:g.home,opponent=seasonTeamByCode[oppCode];const meta=document.createElement('span');meta.className='schedule-matchup';meta.textContent=(homeGame?'VS ':'@ ')+(opponent?opponent.city+' '+opponent.name:oppCode);cell.appendChild(meta);
   if(g.played){const won=homeGame?g.homeScore>g.awayScore:g.awayScore>g.homeScore;const result=document.createElement('span');result.className='schedule-result '+(won?'schedule-win':'schedule-loss');result.textContent=won?'W':'L';const score=document.createElement('span');score.className='schedule-score';score.textContent=(homeGame?g.homeScore+'-'+g.awayScore:g.awayScore+'-'+g.homeScore);cell.append(result,score);}else{const upcoming=document.createElement('span');upcoming.className='schedule-result schedule-upcoming';upcoming.textContent='GAME';cell.appendChild(upcoming);}
  }
  const dayEvents=eventsByDay.get(day)||[];if(dayEvents.length){const markers=document.createElement('span');markers.className='schedule-event-markers';dayEvents.forEach(e=>{const mark=document.createElement('b');mark.className=e.type==='recovery'?'schedule-return':'schedule-injury';mark.textContent=e.type==='recovery'?'↗':'!';mark.title=(e.type==='recovery'?'Return: ':'Injury: ')+e.player;markers.appendChild(mark);});cell.appendChild(markers);}
  if(day===coaching.day){const today=document.createElement('span');today.className='schedule-today-tag';today.textContent='TODAY';cell.appendChild(today);}
  cell.addEventListener('click',()=>{seasonState.scheduleSelectedDay=day;renderSeasonPanel();});grid.appendChild(cell);
 }
 wrap.appendChild(grid);
 const detail=document.createElement('section');detail.className='schedule-day-detail';const dayTitle=document.createElement('h4');dayTitle.textContent='DAY '+String(selected).padStart(2,'0')+(gamesByDay.has(selected)?' · GAME DAY':' · '+(selected===coaching.day?'CURRENT DAY':'REST DAY'));detail.appendChild(dayTitle);
 const match=gamesByDay.get(selected);
 if(match){const g=match.game,homeGame=g.home===homeTeam.short,oppCode=homeGame?g.away:g.home,opponent=seasonTeamByCode[oppCode];const gameLine=document.createElement('div');gameLine.className='schedule-detail-game';const matchup=document.createElement('strong');matchup.textContent=(homeGame?'HOME VS ':'AWAY AT ')+(opponent?opponent.city+' '+opponent.name:oppCode);gameLine.appendChild(matchup);const result=document.createElement('span');if(g.played){const won=homeGame?g.homeScore>g.awayScore:g.awayScore>g.homeScore;result.className=won?'schedule-win':'schedule-loss';result.textContent=(won?'W  ':'L  ')+(homeGame?g.homeScore+'-'+g.awayScore:g.awayScore+'-'+g.homeScore);}else{result.className='schedule-upcoming';result.textContent='UPCOMING';}gameLine.appendChild(result);detail.appendChild(gameLine);
 }else{const rest=document.createElement('p');rest.className='schedule-detail-muted';rest.textContent='No game scheduled · Team rest / preparation day';detail.appendChild(rest);}
 const dayEvents=eventsByDay.get(selected)||[];if(dayEvents.length){const eventTitle=document.createElement('h5');eventTitle.textContent='INJURY / RECOVERY UPDATES';detail.appendChild(eventTitle);dayEvents.forEach(e=>{const line=document.createElement('p');line.className='schedule-injury-line';line.textContent=(e.type==='recovery'?'RETURNED · ':'INJURED · ')+e.player+(e.injury?' · '+e.injury:'');detail.appendChild(line);});}
 const active=selected===coaching.day?events:[];if(active.length){const activeTitle=document.createElement('h5');activeTitle.textContent='PLAYERS OUT';detail.appendChild(activeTitle);active.forEach(e=>{const recovery=events.find(r=>r.type==='recovery'&&r.player===e.player&&r.day>selected);const player=(home.concat(benchPlayers)).find(p=>p.name===e.player);const remaining=player&&player.stats.injuryDaysRemaining>0?player.stats.injuryDaysRemaining:null;const expected=recovery?recovery.day:(selected===coaching.day&&remaining!==null?scheduleReturnDay(coaching.day,remaining):null);const line=document.createElement('p');line.className='schedule-injury-line';line.textContent=e.player+' · '+e.injury+' · '+(expected?'Expected back Day '+expected:'Recovery date pending');detail.appendChild(line);});}
 if(!dayEvents.length&&!active.length){const noEvents=document.createElement('p');noEvents.className='schedule-detail-muted';noEvents.textContent='No injury or recovery updates for this day.';detail.appendChild(noEvents);}
 wrap.appendChild(detail);
 const note=document.createElement('p');note.className='schedule-calendar-note';note.textContent='Select any day to view its matchup, result, injuries and player return updates.';wrap.appendChild(note);
 seasonPanel.appendChild(wrap);
}
function renderHallOfFameProfile(entry){
 const scroll=seasonPanel.scrollTop||0;seasonPanel.replaceChildren();const profile=document.createElement('section');profile.className='roster-profile';
 profile.appendChild(seasonButton('← BACK TO HALL OF FAME',()=>{renderSeasonPanel();seasonPanel.scrollTop=scroll;}));
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},0);portrait.alt=(entry.playerName||entry.name)+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>HALL OF FAME INDUCTEE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=entry.playerName||entry.name;identity.querySelector('strong').textContent=(entry.position||'PLAYER')+' · '+(entry.careerLength||'Career record');hero.append(portrait,identity);profile.appendChild(hero);
 const stats=entry.careerStats||entry.statsSummary||{},averages=entry.careerAverages||{};const averageRows=[['POINTS PER GAME',averages.pts],['REBOUNDS PER GAME',averages.reb],['ASSISTS PER GAME',averages.ast],['STEALS PER GAME',averages.stl],['BLOCKS PER GAME',averages.blk]];
 const addSection=(title,rows)=>{const heading=document.createElement('h3');heading.className='manager-profile-section';heading.textContent=title;profile.appendChild(heading);const grid=document.createElement('div');grid.className='roster-profile-summary';rows.forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small></small><b></b>';item.querySelector('small').textContent=label;item.querySelector('b').textContent=value===undefined||value===null?'—':String(value);grid.appendChild(item);});profile.appendChild(grid);};
 const historical=playerCareerAverages(entry.playerName||entry.name);addSection('CAREER AVERAGES',averageRows.map(([label,value],i)=>[label,value??historical[['pts','reb','ast','stl','blk'][i]]]));profile.appendChild(championshipRingCard(entry.playerName||entry.name));const highs=entry.highestAverages||{};addSection('HIGHEST SEASON AVERAGES',[['POINTS PER GAME',highs.pts],['REBOUNDS PER GAME',highs.reb],['ASSISTS PER GAME',highs.ast]]);
 const accomplishments=Array.isArray(entry.accomplishments)?entry.accomplishments:[];const honors=document.createElement('h3');honors.className='manager-profile-section';honors.textContent='ACCOMPLISHMENTS';profile.appendChild(honors);if(accomplishments.length){accomplishments.forEach(item=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent='🏆 '+item;profile.appendChild(row);});}else profile.appendChild(managerCard('NO ACCOMPLISHMENTS RECORDED','No career accomplishments were saved for this player.'));
 if(entry.teamHistory?.length){const teams=document.createElement('h3');teams.className='manager-profile-section';teams.textContent='TEAM HISTORY';profile.appendChild(teams);entry.teamHistory.forEach(team=>profile.appendChild(managerCard(team.team||team,team.seasons||'')));}
 seasonPanel.appendChild(profile);
}
function renderHallOfFame(){
 seasonPanel.replaceChildren();const h=document.createElement('h3');h.textContent='RETRO HOOPS · HALL OF FAME';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='YOUR PERSONAL COLLECTION OF RETIRED PLAYERS · SELECT A PLAYER TO VIEW HIS CAREER';seasonPanel.appendChild(note);
 const retiredNumbers=managerData.retiredJerseys?.[homeTeam.short]||[];
 seasonPanel.appendChild(managerCard('RETIRED JERSEY NUMBERS · '+homeTeam.name,retiredNumbers.length?retiredNumbers.map(e=>'#'+e.number+' '+e.name).join(' · '):'No retired numbers yet. Choose a retired franchise player below.'));
 for(const p of seasonState.retiredPlayers||[]){
  if(p.team!==homeTeam.short||!Number.isInteger(p.jerseyNumber)||retiredNumbers.some(e=>e.number===p.jerseyNumber||e.name===p.name))continue;
  const card=managerCard('#'+p.jerseyNumber+' · '+p.name,'Retired in season '+p.season+'. This number will be permanently unavailable to this franchise.');
  card.appendChild(seasonButton('RETIRE #'+p.jerseyNumber,()=>{if(retireFranchiseJersey(p)){renderHallOfFame();showJerseyRetirementCeremony(p);}},retiredNumbers.length>=90));seasonPanel.appendChild(card);
 }
 const retired=(seasonState.retiredPlayers||[]).filter(p=>{const s=p.careerStats||{};return (s.gp>=100&&(s.pts/s.gp>=18||s.reb/s.gp>=9||s.ast/s.gp>=7))||s.championships>=2||(managerCareer.playerAwards||[]).filter(a=>a.player===p.name&&['MVP','FINALS MVP','DEFENSIVE PLAYER OF THE YEAR','ALL-LEAGUE FIRST TEAM'].includes(a.type)).length>=3;}).filter(p=>!(seasonState.hallOfFame||[]).some(e=>(e.playerId||e.playerName||e.name)===(p.playerId||p.name)));
 if(retired.length){const addTitle=document.createElement('h3');addTitle.className='manager-profile-section';addTitle.textContent='RETIRED PLAYERS · ELIGIBLE FOR INDUCTION';seasonPanel.appendChild(addTitle);const addGrid=document.createElement('div');addGrid.className='roster-grid';retired.forEach((p,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';const img=document.createElement('img');img.className='roster-portrait';img.src=p.portrait||rosterPortrait({name:p.name,stats:p.stats||{}},i);img.alt=p.name+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=p.name;const sub=document.createElement('small');sub.textContent=(p.position||'PLAYER')+' · RETIRED';const action=document.createElement('span');action.textContent='ADD TO HALL OF FAME';info.append(name,sub,action);card.append(img,info);card.addEventListener('click',()=>{const entry={...p,playerName:p.name,inductedSeason:seasonState.seasonNumber};seasonState.hallOfFame.push(entry);saveCareer();renderHallOfFame();});addGrid.appendChild(card);});seasonPanel.appendChild(addGrid);}
 const entries=seasonState.hallOfFame||[];const grid=document.createElement('div');grid.className='roster-grid';entries.forEach((entry,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';card.addEventListener('click',()=>renderHallOfFameProfile(entry));const img=document.createElement('img');img.className='roster-portrait';img.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},i);img.alt=(entry.playerName||entry.name)+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=entry.playerName||entry.name;const small=document.createElement('small');small.textContent=(entry.position||'PLAYER')+' · HALL OF FAME';info.append(name,small);card.append(img,info);grid.appendChild(card);});if(entries.length)seasonPanel.appendChild(grid);else seasonPanel.appendChild(managerCard('NO INDUCTEES YET','When a player retires, you can add him to your personal Hall of Fame here.'));
}
function playChampionshipSound(){
 if(gameSettings.sfxVolume<=0||!ensureAudio())return false;
 try{
  const now=audioContext.currentTime;
  [523.25,659.25,783.99,1046.5].forEach((freq,i)=>{
   const osc=audioContext.createOscillator(),gain=audioContext.createGain(),at=now+i*.16;
   osc.type='triangle';osc.frequency.value=freq;gain.gain.setValueAtTime(.001,at);gain.gain.linearRampToValueAtTime(.12,at+.035);gain.gain.exponentialRampToValueAtTime(.001,at+.5);
   osc.connect(gain);gain.connect(sfxBus);osc.start(at);osc.stop(at+.51);
   osc.onended=()=>{osc.disconnect();gain.disconnect();};
  });
  const duration=1.8,buffer=audioContext.createBuffer(1,Math.ceil(audioContext.sampleRate*duration),audioContext.sampleRate),data=buffer.getChannelData(0);let sample=0;
  for(let i=0;i<data.length;i++){sample=.88*sample+.12*(Math.random()*2-1);data[i]=sample*2.5;}
  const source=audioContext.createBufferSource(),filter=audioContext.createBiquadFilter(),gain=audioContext.createGain();
  source.buffer=buffer;filter.type='bandpass';filter.frequency.value=750;filter.Q.value=.55;gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.25,now+.25);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
  source.connect(filter);filter.connect(gain);gain.connect(sfxBus);source.start(now);source.stop(now+duration);
  source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  return true;
 }catch(e){console.warn('Championship audio unavailable',e);return false;}
}
function renderTrophyCelebration(container,champion){
 if(!champion)return;
 const card=managerCard('CHAMPIONSHIP TROPHY',champion.city+' '+champion.name+' · SEASON '+seasonState.seasonNumber);
 card.style.cssText='position:relative;overflow:hidden;text-align:center';
 const trophy=document.createElement('div');trophy.textContent='🏆';trophy.setAttribute('role','img');trophy.setAttribute('aria-label','Championship trophy');trophy.style.cssText='font-size:76px;line-height:1.2;margin:8px auto';card.appendChild(trophy);container.appendChild(card);
 const key=seasonState.seasonNumber+':'+champion.short;
 if(managerData.trophyCelebrationKey===key)return;
 managerData.trophyCelebrationKey=key;playChampionshipSound();
 if(reducedMotionEnabled()||typeof trophy.animate!=='function')return;
 const animations=[],dots=[];
 animations.push(trophy.animate([{transform:'translateY(14px) scale(.65)',opacity:.2},{transform:'translateY(-8px) scale(1.12)',opacity:1,offset:.55},{transform:'translateY(0) scale(1)',opacity:1}],{duration:3000,easing:'ease-out'}));
 const skip=seasonButton('SKIP CELEBRATION',()=>{if(!skip.disabled)finish();},true);card.appendChild(skip);
 let finished=false,enableTimer,finishTimer;
 function finish(){if(finished)return;finished=true;clearTimeout(enableTimer);clearTimeout(finishTimer);for(const anim of animations)anim?.cancel?.();for(const dot of dots)dot.remove();skip.remove();}
 for(let i=0;i<18;i++){const dot=document.createElement('span');dot.style.cssText='position:absolute;pointer-events:none;top:-10px;left:'+(i*37%100)+'%;width:6px;height:9px;background:'+['#f7c948','#fff','#ef4444','#60a5fa'][i%4];card.appendChild(dot);dots.push(dot);animations.push(dot.animate([{transform:'translateY(0) rotate(0deg)'},{transform:'translateY(230px) rotate(540deg)',opacity:0}],{duration:2700,delay:(i%6)*80}));}
 // Slow frames can delay both timers. Start the dismissal countdown only once Skip is usable.
 enableTimer=setTimeout(()=>{if(!finished){skip.disabled=false;finishTimer=setTimeout(finish,1200);}},2000);
}
function renderSeasonCeremony(){renderContractExpiryNotice(seasonPanel);const champion=seasonTeamByCode[seasonState.champion];const hero=managerCard('🏆 CHAMPIONSHIP CELEBRATION',champion?champion.city+' '+champion.name+' · SEASON '+seasonState.seasonNumber+' CHAMPIONS':'Season awards');hero.style.position='relative';hero.style.overflow='hidden';seasonPanel.appendChild(hero);if(champion){const roster=document.createElement('div');roster.className='roster-grid';champion.roster.forEach((name,i)=>{const card=document.createElement('div');card.className='roster-player-card';const img=document.createElement('img');img.className='roster-portrait';img.src=rosterPortrait({name,stats:{}},i);img.alt=name;const label=document.createElement('strong');label.textContent=name;card.append(img,label);roster.appendChild(card);});hero.appendChild(roster);renderTrophyCelebration(hero,champion);}renderSeasonOverallChanges();const heading=document.createElement('h3');heading.textContent='SEASON AWARDS';seasonPanel.appendChild(heading);const awards=(managerCareer.playerAwards||[]).filter(a=>a.season===seasonState.seasonNumber);awards.forEach((a,i)=>{const p=Object.values(seasonState.playerStats||{}).find(p=>p.name===a.player)||{};const gp=p.gp||1;const card=managerCard('🏆 '+a.type,a.player+' · '+a.team+' · '+((p.pts||0)/gp).toFixed(1)+' PPG · '+((p.reb||0)/gp).toFixed(1)+' RPG · '+((p.ast||0)/gp).toFixed(1)+' APG');const img=document.createElement('img');img.className='roster-portrait';img.src=rosterPortrait({name:a.player,stats:{}},i);img.alt=a.player;card.prepend(img);seasonPanel.appendChild(card);});(managerCareer.awards||[]).filter(a=>a.season===seasonState.seasonNumber&&a.type==='COACH OF THE YEAR').forEach(a=>seasonPanel.appendChild(managerCard('🏆 COACH OF THE YEAR',seasonTeamByCode[a.team]?.city+' '+seasonTeamByCode[a.team]?.name)));renderAwardCandidates(seasonState.seasonNumber);seasonPanel.appendChild(seasonButton('CONTINUE TO DRAFT',()=>{seasonState.view='draft';renderSeasonPanel();}));}
let liveRecordBaseline=null,liveRecordHighlights=new Map(),liveRecordToastTimer=null;
function resetRecordAlerts(){
 liveRecordBaseline=activeSeasonFixture&&!activeSeasonFixture.playoffKey?franchiseRecordBook(homeTeam.short):null;
 liveRecordHighlights=new Map();
 clearTimeout(liveRecordToastTimer);document.getElementById('franchise-record-toast')?.remove();
}
function collectRecordBreaks(baseline,players,season,highlights){
 const newAlerts=[];
 for(const entry of baseline||[]){
  for(const type of ['game','season','career']){
   const prior=Number(entry[type]?.[entry.key])||0;
   if(prior<=0)continue;
   const id=type+'-'+entry.key,previous=highlights.get(id);
   let best=previous||null;
   for(const p of players){
    const inGame=Number(p.gameBox?.[entry.key])||0;
    if(!inGame)continue;
    const start=type==='game'?0:type==='career'?Number(entry.careerTotals.find(r=>r.name===p.name)?.[entry.key])||0:Number(entry.seasonTotals.find(r=>r.name===p.name&&r.season===season)?.[entry.key])||0;
    const value=start+inGame;
    if(value>prior&&(!best||value>best.value))best={id,type,key:entry.key,name:p.name,value};
   }
   if(best){highlights.set(id,best);if(!previous||previous.name!==best.name)newAlerts.push(best);}
  }
 }
 return newAlerts;
}
function recordAlertText(a){return a.name+' · '+a.value+' '+({pts:'PTS',reb:'REB',ast:'AST',stl:'STL',blk:'BLK'}[a.key])+' · '+a.type.toUpperCase()+' RECORD';}
function checkLiveRecordAlerts(){
 if(!liveRecordBaseline)return;
 const alerts=collectRecordBreaks(liveRecordBaseline,home.concat(benchPlayers),seasonState.seasonNumber,liveRecordHighlights);
 if(!alerts.length)return;
 let toast=document.getElementById('franchise-record-toast');
 if(!toast){toast=document.createElement('div');toast.id='franchise-record-toast';toast.setAttribute('role','status');toast.style.cssText='position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:99990;pointer-events:none;background:#142323;color:#ffe29a;border:2px solid #e8c77b;border-radius:8px;padding:10px 14px;text-align:center;font:bold 13px monospace;max-width:90vw';document.body.appendChild(toast);}
 toast.textContent='NEW FRANCHISE RECORD! '+alerts.map(recordAlertText).join(' | ');
 clearTimeout(liveRecordToastTimer);liveRecordToastTimer=setTimeout(()=>toast.remove(),3000);
}
function seasonLeaderMinimum(scheduleLength){return Math.ceil(Math.max(1,scheduleLength)/2);}
function combinedLeaderRows(rows,duplicateNames=new Set()){
 const combined=new Map(),keys=['gp','pts','reb','ast','stl','blk','min','fgm','fga','tpm','tpa','ftm','fta'];
 for(const p of rows){const id=duplicateNames.has(p.name)?JSON.stringify([p.name,p.team]):p.name;const t=combined.get(id)||{name:p.name,teams:[]};if(!t.teams.includes(p.team))t.teams.push(p.team);for(const k of keys)t[k]=(t[k]||0)+(Number(p[k])||0);combined.set(id,t);}
 return [...combined.values()].map(p=>({...p,team:p.teams.join('/')})); 
}
function seasonLeaderRows(rows,scheduleLength){
 const eligible=rows.filter(p=>p.gp>=seasonLeaderMinimum(scheduleLength));
 const metrics=[['POINTS PER GAME','pts'],['REBOUNDS PER GAME','reb'],['ASSISTS PER GAME','ast'],['STEALS PER GAME','stl'],['BLOCKS PER GAME','blk'],['MINUTES PER GAME','min'],['FIELD GOAL %','fgm','fga'],['THREE-POINT %','tpm','tpa'],['FREE THROW %','ftm','fta']];
 return metrics.map(([label,key,attempts])=>{
  const rated=eligible.filter(p=>!attempts||p[attempts]>0).map(p=>({player:p,value:attempts?100*(p[key]||0)/p[attempts]:(p[key]||0)/p.gp})).sort((a,b)=>b.value-a.value||b.player.gp-a.player.gp||a.player.name.localeCompare(b.player.name));
  return {label,percent:!!attempts,leader:rated[0]||null};
 });
}
function careerAverageRecords(seasons,completed){
 const byName=new Map();
 for(const p of seasons){if(!p.gp)continue;const t=byName.get(p.name)||{name:p.name,gp:0,completed:new Set(),pts:0,reb:0,ast:0,stl:0,blk:0};t.gp+=p.gp;for(const k of ['pts','reb','ast','stl','blk'])t[k]+=Number(p[k])||0;if(completed.has(p.season))t.completed.add(p.season);byName.set(p.name,t);}
 return ['pts','reb','ast','stl','blk'].map(key=>{const top=[...byName.values()].filter(p=>p.completed.size>=3).sort((a,b)=>b[key]/b.gp-a[key]/a.gp||b.gp-a.gp||a.name.localeCompare(b.name))[0];return {key,record:top?{name:top.name,value:top[key]/top.gp,gp:top.gp,seasons:top.completed.size}:null};});
}
function franchiseRecordBook(teamCode=null){
 const keys=['pts','reb','ast','stl','blk'],seasonTotals=new Map(),careerTotals=new Map(),games=[];
 const archived=new Set((managerCareer.playerSeasonHistory||[]).map(s=>s.season));
 const current=seasonState.seasonNumber;
 const rows=[...(managerCareer.playerGameHistory||[]),...(!archived.has(current)?seasonState.playerGameHistory||[]:[])];
 const seen=new Set();
 const add=(target,row)=>{for(const k of keys)target[k]=(target[k]||0)+(Number(row[k])||0);};
 for(const row of rows){
  if((teamCode&&row.team!==teamCode)||!row.name||!Number.isFinite(row.season))continue;
  const id=JSON.stringify([row.season,row.game,row.team,row.name]);
  if(seen.has(id))continue;seen.add(id);
  games.push(row);
  const key=JSON.stringify([row.season,row.team,row.name]);
  if(!seasonTotals.has(key))seasonTotals.set(key,{name:row.name,team:row.team,season:row.season,gp:0});
  const total=seasonTotals.get(key);total.gp++;add(total,row);
 }
 const seasonRows=[...(managerCareer.playerSeasonHistory||[]),...(!archived.has(current)?[{season:current,players:Object.values(seasonState.playerStats||{})}]:[])];
 for(const {season,players} of seasonRows){
  for(const p of players||[]){
   if((teamCode&&p.team!==teamCode)||!p.name||!(p.gp>0))continue;
   const key=JSON.stringify([season,p.team,p.name]);
   if(!seasonTotals.has(key))seasonTotals.set(key,{...p,season});
   else if(p.gp>seasonTotals.get(key).gp)seasonTotals.set(key,{...p,season});
  }
 }
 const combined=new Map();for(const row of seasonTotals.values()){const id=JSON.stringify([row.season,row.name]);if(!combined.has(id))combined.set(id,{name:row.name,season:row.season,gp:0});const t=combined.get(id);t.gp+=row.gp;add(t,row);}
 const seasons=[...combined.values()].sort((a,b)=>a.season-b.season);
 for(const row of seasons){
  if(!careerTotals.has(row.name))careerTotals.set(row.name,{name:row.name,firstSeason:row.season,season:row.season,gp:0});
  const total=careerTotals.get(row.name);total.season=row.season;total.gp+=row.gp;add(total,row);
 }
 const best=(list,k)=>list.reduce((winner,row)=>Number(row[k])>0&&(!winner||Number(row[k])>Number(winner[k]))?row:winner,null);
 return keys.map(key=>({key,career:best([...careerTotals.values()],key),season:best(seasons,key),game:best(games,key),careerTotals:[...careerTotals.values()],seasonTotals:seasons}));
}
let compactRecordTeam=null;
function renderFranchiseRecords(){
 const heading=document.createElement('h3');heading.textContent='FRANCHISE & LEAGUE RECORD BOOK';seasonPanel.appendChild(heading);
 seasonPanel.appendChild(managerCard('ALL-TIME PLAYER RECORDS','Regular-season totals and averages. Career average records require three completed seasons in the selected franchise (or across the league). Current-season records update automatically.'));
 const selector=managerSelect([{value:'',label:'ENTIRE LEAGUE'},...TEAMS.map(t=>({value:t.short,label:t.city+' '+t.name}))],compactRecordTeam??homeTeam.short);
 seasonPanel.appendChild(selector);
 const content=document.createElement('div');if(!realMenuDOM())seasonPanel.appendChild(content);
 const group=()=>{if(!realMenuDOM())return content;const el=document.createElement('section');el.className='rh-record-group';seasonPanel.appendChild(el);return el;};
 const labels={pts:'POINTS',reb:'REBOUNDS',ast:'ASSISTS',stl:'STEALS',blk:'BLOCKS'};
 const draw=()=>{
  content.replaceChildren();
  const records=franchiseRecordBook(selector.value);
  for(const [type,title] of [['career','CAREER TOTALS'],['season','SINGLE-SEASON TOTALS'],['game','SINGLE-GAME RECORDS']]){
   const section=group(),h=document.createElement('h3');h.textContent=title;section.appendChild(h);
   for(const entry of records){
    const row=entry[type];
    const detail=!row?'No record yet':row.name+' · '+Number(row[entry.key]).toLocaleString()+' · '+(type==='career'?'Seasons '+row.firstSeason+'–'+row.season:type==='game'?'Season '+row.season+', Game '+row.game:'Season '+row.season);
    section.appendChild(managerCard(labels[entry.key],detail));
   }
  }
  const section=group(),h=document.createElement('h3');h.textContent='CAREER AVERAGE RECORDS';section.appendChild(h);
  const averages=careerAverageRecords(records[0]?.seasonTotals||[],new Set(managerCareer.archivedSeasons||[]));
  for(const {key,record} of averages)section.appendChild(managerCard(labels[key]+' PER GAME',record?record.name+' · '+record.value.toFixed(1)+' · '+record.seasons+' completed seasons':'No eligible record yet'));
 };
 selector.addEventListener('change',()=>{if(realMenuDOM()){compactRecordTeam=selector.value;compactMenuPage=0;renderSeasonPanel();}else draw();});draw();
}
function championshipRings(name){
 return (seasonState.championHistory||[]).filter(c=>Array.isArray(c.roster)&&c.roster.some(p=>p.name===name)).map(c=>({season:c.season,team:c.team})).sort((a,b)=>a.season-b.season);
}
function championshipRingCard(name){
 const rings=championshipRings(name);
 return managerCard('CHAMPIONSHIP RINGS · '+rings.length,rings.length?rings.map(c=>'S'+c.season+' · '+(seasonTeamByCode[c.team]?.name||c.team)).join(' | '):'No recorded rings.');
}
function renderRetiredJerseyNumbers(container,team=homeTeam){
 const retired=(managerData.retiredJerseys?.[team.short]||[]).slice().sort((a,b)=>a.number-b.number);
 container.appendChild(managerCard('RETIRED JERSEY NUMBERS · '+team.name,retired.length?retired.map(e=>'#'+e.number+' '+e.name+' · S'+e.season).join(' | '):'No retired jersey numbers.'));
}
function championshipFinalsDetails(team,season,final=null,archive=managerData.playoffGameArchive||[]){
 const knownFinal=final?.done&&final.winner===team&&[final.a,final.b].includes(team)?final:null;
 const validGame=g=>Number.isInteger(g.game)&&g.game>0&&g.home!==g.away&&[g.home,g.away].includes(team)&&Number.isFinite(g.homeScore)&&Number.isFinite(g.awayScore)&&g.homeScore!==g.awayScore;
 const archived=archive.filter(g=>g.season===season&&g.series==='Championship Finals'&&validGame(g));
 const first=archived[0],opponent=knownFinal?(knownFinal.a===team?knownFinal.b:knownFinal.a):first?(first.home===team?first.away:first.home):null;
 if(!opponent)return null;
 const byGame=new Map();
 for(const g of [...archived,...(knownFinal?.games||[])])if(validGame(g)&&[g.home,g.away].includes(opponent))byGame.set(g.game,{game:g.game,home:g.home,away:g.away,homeScore:g.homeScore,awayScore:g.awayScore});
 const games=[...byGame.values()].sort((a,b)=>a.game-b.game);
 const won=games.filter(g=>g.home===team?g.homeScore>g.awayScore:g.awayScore>g.homeScore).length,lost=games.length-won;
 // Legacy saves can recover a series result only when the complete best-of-three is present.
 const last=games[games.length-1],lastWon=last&&(last.home===team?last.homeScore>last.awayScore:last.awayScore>last.homeScore);
 const complete=won===2&&lost<=1&&lastWon&&games.every((g,i)=>g.game===i+1);
 const wins=knownFinal?(knownFinal.a===team?knownFinal.aw:knownFinal.bw):complete?won:null;
 const losses=knownFinal?(knownFinal.a===team?knownFinal.bw:knownFinal.aw):complete?lost:null;
 return {opponent,wins,losses,games};
}
function recoverChampionshipFinalsHistory(){
 for(const c of seasonState.championHistory||[]){
  if(c.finals)continue;
  const final=championshipFinalsDetails(c.team,c.season,c.season===seasonState.seasonNumber?seasonState.series?.['Championship Finals']:null);
  if(final)c.finals=final;
 }
}
function recoverChampionshipMvpHistory(){
 for(const c of seasonState.championHistory||[]){
  const award=(managerCareer.playerAwards||[]).find(a=>a.type==='FINALS MVP'&&a.season===c.season&&a.team===c.team);
  if(award&&!c.finalsMvp)c.finalsMvp=award.player;
 }
}
function renderChampionshipHistory(){
 recoverChampionshipMvpHistory();
 const h=document.createElement('h3');h.textContent='CHAMPIONSHIP HISTORY';seasonPanel.appendChild(h);renderRetiredJerseyNumbers(seasonPanel);
 const wins=(seasonState.championHistory||[]).filter(c=>c.team===homeTeam.short);
 seasonPanel.appendChild(managerCard(homeTeam.name+' · CHAMPIONSHIP BANNERS',wins.length?wins.map(c=>'🏆 S'+c.season).join(' · '):'No championships yet.'));
 for(const c of seasonState.championHistory||[]){
  const card=managerCard('SEASON '+c.season+' · '+c.city+' '+c.name,c.roster?c.roster.map(p=>'#'+p.number+' '+p.name).join(' · '):'Historical roster not recorded.');
  card.appendChild(managerCard('FINALS MVP',c.finalsMvp||'Not recorded'));
  const final=c.finals||championshipFinalsDetails(c.team,c.season,c.season===seasonState.seasonNumber?seasonState.series?.['Championship Finals']:null);
  if(final){
   const opponent=seasonTeamByCode[final.opponent],known=Number.isFinite(final.wins)&&Number.isFinite(final.losses);
   const detail=managerCard('FINALS OPPONENT', (opponent?opponent.city+' '+opponent.name:final.opponent)+' · FINAL SERIES '+(known?final.wins+'–'+final.losses:'not fully recorded'));
   const expected=known?final.wins+final.losses:null;
   for(const g of final.games||[]){const home=g.home===c.team,us=home?g.homeScore:g.awayScore,them=home?g.awayScore:g.homeScore;const line=document.createElement('p');line.textContent='GAME '+g.game+' · '+(us>them?'W':'L')+' · '+c.team+' '+us+'–'+them+' '+final.opponent+' · '+(home?'HOME':'AWAY');detail.appendChild(line);}
   if(!final.games?.length||expected!==null&&final.games.length<expected||expected===null)detail.appendChild(document.createTextNode('Some or all historical game scores were not recorded.'));
   card.appendChild(detail);
  }else card.appendChild(managerCard('FINALS DETAILS','Opponent and game results were not recorded in this older career.'));
  seasonPanel.appendChild(card);
 }
}
const careerHighKeys=['pts','reb','ast','stl','blk'];
function recordedCareerHighs(name,team,regularRows,playoffGames,ambiguous=false){
 const rows=[...regularRows,...playoffGames.flatMap(g=>g.rows||[])].filter(p=>p.name===name&&(!ambiguous||p.team===team));
 if(!rows.length)return null;
 return Object.fromEntries(careerHighKeys.map(k=>[k,Math.max(0,...rows.map(p=>Number(p[k])||0))]));
}
function playerCareerHighs(name,team){
 const ambiguous=TEAMS.filter(t=>t.roster.includes(name)).length>1;
 return recordedCareerHighs(name,team,[...(managerCareer.playerGameHistory||[]),...(seasonState.playerGameHistory||[])],managerData.playoffGameArchive||[],ambiguous);
}
function playerCareerAverages(name){
 const keys=['pts','reb','ast','stl','blk','min','fgm','fga','tpm','tpa','ftm','fta'];
 const archived=new Set((managerCareer.playerSeasonHistory||[]).map(s=>s.season)),totals={gp:0};
 const seasonRows=[...(managerCareer.playerSeasonHistory||[]),...(!archived.has(seasonState.seasonNumber)?[{season:seasonState.seasonNumber,players:Object.values(seasonState.playerStats||{})}]:[])];
 const unique=new Map();
 for(const {season,players} of seasonRows)for(const p of players||[]){if(p.name!==name||!p.gp)continue;const id=JSON.stringify([season,p.team]);if(!unique.has(id)||p.gp>unique.get(id).gp)unique.set(id,p);}
 const gameGroups=new Map(),seen=new Set();
 for(const p of [...(managerCareer.playerGameHistory||[]),...(!archived.has(seasonState.seasonNumber)?seasonState.playerGameHistory||[]:[])]){
  if(p.name!==name)continue;
  const gameId=JSON.stringify([p.season,p.game,p.team]);if(seen.has(gameId))continue;seen.add(gameId);
  const id=JSON.stringify([p.season,p.team]),t=gameGroups.get(id)||{gp:0};t.gp++;for(const k of keys)t[k]=(t[k]||0)+(Number(p[k])||0);gameGroups.set(id,t);
 }
 for(const [id,p] of gameGroups)if(!unique.has(id)||p.gp>=unique.get(id).gp)unique.set(id,p);
 for(const p of unique.values()){totals.gp+=p.gp;for(const k of keys)totals[k]=(totals[k]||0)+(Number(p[k])||0);}
 const avg=k=>totals.gp?((totals[k]||0)/totals.gp).toFixed(1):'—',pct=(m,a)=>totals[a]?((totals[m]||0)*100/totals[a]).toFixed(1)+'%':'—';
 return {gp:totals.gp,pts:avg('pts'),reb:avg('reb'),ast:avg('ast'),stl:avg('stl'),blk:avg('blk'),min:avg('min'),fg:pct('fgm','fga'),three:pct('tpm','tpa'),ft:pct('ftm','fta')};
}
function comparisonData(team,name){
 const p=tradePlayerProfile(team,name),career=playerCareerAverages(name),stat=Object.values(seasonState.playerStats||{}).find(r=>r.team===team.short&&r.name===name)||{};
 const avg=k=>stat.gp?((stat[k]||0)/stat.gp).toFixed(1):'—';
 const result={TEAM:team.city+' '+team.name,POSITION:p.position,AGE:p.age,OVERALL:Math.round(p.overall),POTENTIAL:p.potential,SALARY:'$'+p.salary.toLocaleString(),CONTRACT:p.years+' years'};
 for(const k of ['shooting','finishing','defense','passing','rebounding','strength','speed','height','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow','stamina','condition','morale'])result[k.toUpperCase()]=p[k]??'—';
 for(const [k,label] of [['pts','PPG'],['reb','RPG'],['ast','APG'],['stl','SPG'],['blk','BPG']]){result['SEASON '+label]=avg(k);result['CAREER '+label]=career[k];}
 result.RINGS=championshipRings(name).length;return result;
}
let compactComparisonSelection=null;
function renderPlayerComparison(){
 const h=document.createElement('h3');h.textContent='PLAYER COMPARISON';seasonPanel.appendChild(h);
 const options=TEAMS.flatMap(t=>t.roster.map(name=>({value:JSON.stringify([t.short,name]),label:name+' · '+t.short})));
 if(options.length<2){seasonPanel.appendChild(managerCard('NO COMPARISON','At least two active players are needed.'));return;}
 const defaults=[homeTeam.roster[0]?JSON.stringify([homeTeam.short,homeTeam.roster[0]]):options[0].value,homeTeam.roster[1]?JSON.stringify([homeTeam.short,homeTeam.roster[1]]):options[1].value];
 const selection=defaults.map((v,i)=>options.some(o=>o.value===compactComparisonSelection?.[i])?compactComparisonSelection[i]:v);
 const left=managerSelect(options,selection[0]),right=managerSelect(options,selection[1]);left.setAttribute('aria-label','First player');right.setAttribute('aria-label','Second player');
 seasonPanel.append(left,right);const table=document.createElement('table');table.style.cssText='width:100%;table-layout:fixed;text-align:left;font-size:12px';seasonPanel.appendChild(table);
 const draw=()=>{const [ta,na]=JSON.parse(left.value),[tb,nb]=JSON.parse(right.value);const a=comparisonData(seasonTeamByCode[ta],na),b=comparisonData(seasonTeamByCode[tb],nb);table.replaceChildren();for(const values of [['ATTRIBUTE',na,nb],...Object.keys(a).map(k=>[k,a[k]??'—',b[k]??'—'])]){const tr=document.createElement('tr');for(const v of values){const td=document.createElement('td');td.textContent=String(v);td.style.cssText='padding:7px 4px;border-bottom:1px solid #52616e;overflow-wrap:anywhere';tr.appendChild(td);}table.appendChild(tr);}};
 left.onchange=right.onchange=()=>{if(realMenuDOM()){compactComparisonSelection=[left.value,right.value];compactMenuPage=0;renderSeasonPanel();}else draw();};draw();
}
function renderAwardArchive(){
 const h=document.createElement('h3');h.textContent='INDIVIDUAL AWARD HISTORY';seasonPanel.appendChild(h);
 const awards=[...(managerCareer.playerAwards||[]),...(managerCareer.awards||[]).filter(a=>a.type==='COACH OF THE YEAR')];
 const seasons=[...new Set(awards.map(a=>a.season))].sort((a,b)=>b-a);
 if(!seasons.length)seasonPanel.appendChild(managerCard('NO AWARDS YET','Awards will be saved as seasons are completed.'));
 for(const season of seasons){const title=document.createElement('h3');title.textContent='SEASON '+season;seasonPanel.appendChild(title);for(const a of awards.filter(a=>a.season===season))seasonPanel.appendChild(managerCard(a.type,(a.player?a.player+' · ':'')+(seasonTeamByCode[a.team]?.name||a.team)));renderAwardCandidates(season);}
}
const ACHIEVEMENT_KEY='retro-hoops-achievement-book-v1';
function readAchievementBook(){try{return JSON.parse(localStorage.getItem(ACHIEVEMENT_KEY)||'null')||{games:0,wins:0,seasons:0,titles:0,franchises:{},unlocked:{}};}catch{return {games:0,wins:0,seasons:0,titles:0,franchises:{},unlocked:{}};}}
function achievementDefinitions(book){
 return [['first','Getting Started',book.games,1,'Play your first game'],['games100','Veteran',book.games,100,'Play 100 games'],['seasons10','Dedicated Manager',book.seasons,10,'Complete 10 seasons'],['titles5','Dynasty',book.titles,5,'Win five championships'],['franchise20','Franchise Legend',Math.max(0,...Object.values(book.franchises||{})),20,'Complete 20 seasons with one franchise'],['wins500','Master Tactician',book.wins,500,'Win 500 games']];
}
function advanceAchievementBook(book,event,season,team,won=false,champion=false,date=new Date().toISOString().slice(0,10)){
 if(event==='game'){book.games++;if(won)book.wins++;}
 if(event==='season'){book.seasons++;book.franchises[team]=(book.franchises[team]||0)+1;if(champion)book.titles++;}
 for(const [id,title,progress,target] of achievementDefinitions(book))if(progress>=target&&!book.unlocked[id])book.unlocked[id]={date,season,team};
 return book;
}
function recordAchievementEvent(event,won=false,champion=false){if(practiceMode)return;try{const book=advanceAchievementBook(readAchievementBook(),event,seasonState.seasonNumber,homeTeam.short,won,champion);localStorage.setItem(ACHIEVEMENT_KEY,JSON.stringify(book));}catch(e){console.warn('Achievement book unavailable',e);}}
function renderAchievementBook(){
 const h=document.createElement('h3');h.textContent='ACHIEVEMENT BOOK';seasonPanel.appendChild(h);
 const book=readAchievementBook();
 seasonPanel.appendChild(managerCard('LIFETIME PROGRESS',book.games+' games played · '+book.wins+' wins · '+book.seasons+' completed seasons · '+book.titles+' championships. No rewards or gameplay effects.'));
 for(const [id,title,progress,target,description] of achievementDefinitions(book)){const unlock=book.unlocked[id];const card=managerCard((unlock?'✓ ':'')+title,description+' · '+Math.min(progress,target)+' / '+target+(unlock?' · Unlocked '+unlock.date+' (S'+unlock.season+' · '+unlock.team+')':''));const bar=document.createElement('progress');bar.max=target;bar.value=Math.min(progress,target);bar.style.width='100%';card.appendChild(bar);seasonPanel.appendChild(card);}
}
function practiceCanStart(team){return Array.isArray(team?.roster)&&contractedCount(team)>=5;}
function beginPractice(mode){if(managerCareer.retired)return;
 if(running||practiceMode||!careerStarted||!practiceCanStart(homeTeam)||!['shooting','passing','defense','scrimmage'].includes(mode))return;
 // Persist the real career before any practice-only changes. Reloading restores that exact save.
 if(!saveCareer()){alert('Career could not be saved. Practice was not started.');return;}
 practiceMode=mode;practicePasses=0;practiceStops=0;activeSeasonFixture=null;
 home.concat(benchPlayers).forEach(p=>{p.stats.injuryDaysRemaining=0;p.stats.stamina=100;p.stats.condition=100;});
 document.getElementById('start-btn').click();
}
function resetPracticeDrill(){
 if(!practiceMode||!running)return;
 resetBackcourt();inbound=null;paused=false;quarterBreak=false;shotClock=24;shotClockShotInFlight=false;
 home.concat(away,benchPlayers,opponentBench).forEach(p=>{p.stats.stamina=100;p.stats.condition=100;p.dribblePickedUp=false;});
 if(practiceMode==='shooting'||practiceMode==='passing'){
  const spots=[[690,270],[650,125],[650,415],[770,155],[775,360]];
  home.forEach((p,i)=>{p.x=spots[i][0];p.y=spots[i][1];});
  away.forEach((p,i)=>{p.x=150+i*32;p.y=100+i*70;});
  givePossession('home',home[0]);setMessage(practiceMode==='shooting'?'SHOOTING DRILL · Move and shoot from any range':'PASSING DRILL · Pass between teammates');
 }else if(practiceMode==='defense'){
  const spots=[[355,270],[260,125],[260,415],[175,155],[175,360]];
  away.forEach((p,i)=>{p.x=spots[i][0];p.y=spots[i][1];});
  home.forEach((p,i)=>{p.x=spots[i][0]-35;p.y=spots[i][1];});
  givePossession('away',away[0]);setMessage('DEFENSIVE DRILL · Force a turnover or rebound');
 }else{givePossession('home',home[0]);setMessage('PRACTICE SCRIMMAGE · No career effects');}
 controls.setActionsVisible(true);ui.pause.classList.add('hidden');
}
function installPracticeControls(){
 const panel=document.createElement('div');panel.id='practice-controls';panel.style.cssText='position:fixed;left:50%;top:2%;transform:translateX(-50%);z-index:99991;background:#142323;color:#fff4d9;padding:6px;border:1px solid #e8c77b;border-radius:8px;text-align:center;font:12px monospace;display:flex;gap:5px;align-items:center;max-width:95vw';
 const status=document.createElement('span');status.id='practice-status';status.textContent='PRACTICE';panel.appendChild(status);
 if(practiceMode!=='scrimmage'){const reset=document.createElement('button');reset.textContent='RESET DRILL';reset.onclick=()=>{if(!paused)resetPracticeDrill();};panel.appendChild(reset);}
 const exit=document.createElement('button');exit.textContent='EXIT PRACTICE';exit.onclick=endPractice;panel.appendChild(exit);document.body.appendChild(panel);
}
function updatePracticeDrill(){
 if(practiceMode==='shooting'||practiceMode==='passing'){
  if(possession==='away'||inbound?.side==='away')resetPracticeDrill();
 }else if(practiceMode==='defense'){
  if(possession==='home'){practiceStops++;resetPracticeDrill();}
  else if(inbound){resetPracticeDrill();}
 }
 const status=document.getElementById('practice-status');if(status){const shots=home.concat(benchPlayers).reduce((n,p)=>n+(p.gameBox?.fga||0),0),made=home.concat(benchPlayers).reduce((n,p)=>n+(p.gameBox?.fgm||0),0);status.textContent=practiceMode==='shooting'?'SHOOTING · '+made+'/'+shots:practiceMode==='passing'?'PASSES · '+practicePasses:practiceMode==='defense'?'STOPS · '+practiceStops:'SCRIMMAGE';}
}
function endPractice(){if(!practiceMode)return;running=false;paused=true;stopMusic();stopCrowd();location.reload();}
function renderPracticeMenu(team=false){
 const grid=document.createElement('div');grid.className='rh-dashboard-tiles';
 const actions=team?[
  ['5V5 SCRIMMAGE','Play a full team practice match',()=>beginPractice('scrimmage')],
  ['CREATE NEW PLAY','Design and rehearse a team play',()=>openPlayDesigner()],
  ['PLAYBOOK','Review and rehearse saved team plays',()=>openDashboardView('playbook')]
 ]:[
  ['INDIVIDUAL PRACTICE','View individual training assignments',()=>openDashboardView('development')],
  ['TEAM PRACTICE','Scrimmage, design plays or open the playbook',()=>openDashboardView('practice-team')]
 ];
 for(const [label,desc,action] of actions){const card=managerCard(label,desc);card.appendChild(seasonButton(label,action));grid.appendChild(card);}seasonPanel.appendChild(grid);
}
function canSimulateFixture(game,day,gameDay,phase,busy){
 return !busy&&phase==='regular'&&!!game&&!game.played&&day>=gameDay;
}
function simulateNextUserGame(){
 const game=nextFranchiseGame();
 if(!canSimulateFixture(game,coaching.day,nextGameDay(game),seasonState.phase,running||!!practiceMode))return false;
 if(emergencyRosterPlan().needed){openTipOffRoster('SIMULATION');return false;}
 if(!prepareContractedLineup()){setMessage('NOT ENOUGH CONTRACTED PLAYERS');return false;}
 const round=seasonState.fixtures.find(r=>r.round===game.round);
 if(!round||!confirm('Simulate this game? No coaching credits or played-game achievements will be awarded.'))return false;
 activeSeasonFixture=null;captureFanExpectations();simulateRound(round);
 seasonState.round=seasonState.fixtures.findIndex(r=>r.games.some(g=>!g.played));if(seasonState.round<0)seasonState.round=seasonState.fixtures.length;
 const completed=round.games.find(g=>g.home===game.home&&g.away===game.away);
 if(completed){const us=completed.home===homeTeam.short?completed.homeScore:completed.awayScore,them=completed.home===homeTeam.short?completed.awayScore:completed.homeScore;
  seasonState.lastResult='SIMULATED · '+homeTeam.name+' '+us+' – '+them+' '+seasonTeamByCode[completed.home===homeTeam.short?completed.away:completed.home].name;
  const rows=(seasonState.playerGameHistory||[]).filter(x=>x.season===seasonState.seasonNumber&&x.game===round.round&&[completed.home,completed.away].includes(x.team));
  seasonState.lastMatchBox={home:completed.home,away:completed.away,homeScore:completed.homeScore,awayScore:completed.awayScore,rows};
  home.concat(benchPlayers).forEach(p=>{const minutes=rows.find(x=>x.name===p.name&&x.team===homeTeam.short)?.min||0;p.stats.stamina=clamp((p.stats.stamina??100)-minutes*.55,0,100);p.stats.condition=clamp((p.stats.condition??100)-minutes*.12,0,100);p.stats.morale=clamp((p.stats.morale??75)+(us>them?2:-2),0,100);});
 }
 if(seasonState.round>=seasonState.fixtures.length)startPlayoffs();
 saveCareer();openDashboardView('last-game');return true;
}
function saveLiveMatchBox(fixture){
 if(!fixture||practiceMode)return;
 const rows=[...playedBoxScore(homeTeam).map(x=>({...x,team:homeTeam.short})),...playedBoxScore(awayTeam).map(x=>({...x,team:awayTeam.short}))];
 const userHome=fixture.home===homeTeam.short;
 seasonState.lastMatchBox={home:fixture.home,away:fixture.away,homeScore:userHome?homeScore:awayScore,awayScore:userHome?awayScore:homeScore,rows};archivePlayoffBox(fixture.playoffKey,seasonState.lastMatchBox);
}
function careerStatisticsData(career,season,playoffGames=[]){
 const archived=new Set(career.archivedSeasons||[]),includeCurrent=!archived.has(season.seasonNumber);
 return {schemaVersion:1,manager:career.name,record:{wins:career.regularWins,losses:career.regularLosses,championships:career.championships,playoffSeriesWins:career.playoffSeriesWins,playoffSeriesLosses:career.playoffSeriesLosses},seasons:career.history||[],playerSeasons:[...(career.playerSeasonHistory||[]),...(includeCurrent?[{season:season.seasonNumber,players:Object.values(season.playerStats||{})}]:[])],regularSeasonGames:[...(career.playerGameHistory||[]),...(includeCurrent?season.playerGameHistory||[]:[])],recordedPlayoffGames:playoffGames,championships:season.championHistory||[],playerAwards:career.playerAwards||[],managerAwards:career.awards||[],retiredPlayers:season.retiredPlayers||[]};
}
function exportCareerStatistics(){
 const payload=careerStatisticsData(managerCareer,seasonState,managerData.playoffGameArchive||[]);
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),link=document.createElement('a');
 link.href=url;link.download='retro-hoops-career-statistics.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function archivePlayoffBox(key,box){if(!key||!box)return;const rows=managerData.playoffGameArchive||(managerData.playoffGameArchive=[]);const series=seasonState.series[key];if(key==='Championship Finals')recordFinalsGameResult(series,box.home,box.away,box.homeScore,box.awayScore);const game=(series?.aw||0)+(series?.bw||0)+1;const id=JSON.stringify([seasonState.seasonNumber,key,game]);if(!rows.some(r=>r.id===id))rows.push({id,season:seasonState.seasonNumber,series:key,game,...JSON.parse(JSON.stringify(box))});}
function playoffEliminationData(team,season,standings,series,games){
 const rounds=Object.entries(series||{}).filter(([key,s])=>s.done&&[s.a,s.b].includes(team)).map(([key,s])=>({key,opponent:s.a===team?s.b:s.a,wins:s.a===team?s.aw:s.bw,losses:s.a===team?s.bw:s.aw,won:s.winner===team}));
 if(!rounds.some(r=>!r.won))return null;
 const boxes=games.filter(g=>g.season===season&&[g.home,g.away].includes(team));
 const rows=boxes.map(g=>({series:g.series,game:g.game,opponent:g.home===team?g.away:g.home,points:g.home===team?g.homeScore:g.awayScore,against:g.home===team?g.awayScore:g.homeScore}));
 const totals={};for(const box of boxes)for(const p of box.rows||[])if(p.team===team){const r=totals[p.name]||(totals[p.name]={name:p.name,pts:0,reb:0,ast:0});for(const k of ['pts','reb','ast'])r[k]+=Number(p[k])||0;}
 const leaders=Object.values(totals).sort((a,b)=>b.pts-a.pts).slice(0,3);
 return {record:standings[team]||{w:0,l:0},rounds,rows,leaders,wins:rounds.reduce((n,r)=>n+r.wins,0),losses:rounds.reduce((n,r)=>n+r.losses,0)};
}
function renderPlayoffEliminationSummary(){
 const data=playoffEliminationData(homeTeam.short,seasonState.seasonNumber,seasonState.standings,seasonState.series,managerData.playoffGameArchive||[]);
 if(!data)return;
 const card=managerCard('SEASON SUMMARY · PLAYOFF ELIMINATION','REGULAR SEASON '+data.record.w+'–'+data.record.l+' · PLAYOFF RECORD '+data.wins+'–'+data.losses);
 for(const r of data.rounds)card.appendChild(managerCard(r.key,(r.won?'WON':'LOST')+' '+r.wins+'–'+r.losses+' vs '+(seasonTeamByCode[r.opponent]?.name||r.opponent)));
 for(const g of data.rows)card.appendChild(managerCard(g.series+' · GAME '+g.game,(g.points>g.against?'W':'L')+' '+g.points+'–'+g.against+' vs '+(seasonTeamByCode[g.opponent]?.name||g.opponent)));
 if(data.leaders.length)card.appendChild(managerCard('PLAYOFF PLAYER TOTALS · RECORDED GAMES',data.leaders.map(p=>p.name+' · '+p.pts+' PTS · '+p.reb+' REB · '+p.ast+' AST').join(' | ')));
 seasonPanel.appendChild(card);
}
function renderLastMatchBox(){
 const box=seasonState.lastMatchBox;
 if(!box){seasonPanel.appendChild(managerCard('NO COMPLETED GAME','Play or simulate a game first.'));return;}
 const h=document.createElement('h3');h.textContent='LAST GAME · '+box.home+' '+box.homeScore+' – '+box.awayScore+' '+box.away;seasonPanel.appendChild(h);if(seasonState.phase==='draft'&&seasonState.champion){if(seasonState.champion===homeTeam.short)renderTrophyCelebration(seasonPanel,homeTeam);seasonPanel.appendChild(seasonButton('SEASON AWARDS',()=>openDashboardView('ceremony')));}
 for(const team of [box.home,box.away]){
  const title=document.createElement('h3');title.textContent=seasonTeamByCode[team]?.name||team;seasonPanel.appendChild(title);
  const table=document.createElement('table');table.style.cssText='width:100%;font-size:12px;text-align:right';
  for(const values of [['PLAYER','PTS','REB','AST','STL','BLK','PF'],...box.rows.filter(r=>r.team===team).map(r=>[r.name,r.pts||0,r.reb||0,r.ast||0,r.stl||0,r.blk||0,r.pf||0])]){
   const tr=document.createElement('tr');values.forEach((v,i)=>{const td=document.createElement('td');td.textContent=String(v);td.style.cssText='padding:6px 2px;'+(i===0?'text-align:left':'');tr.appendChild(td);});table.appendChild(tr);
  }seasonPanel.appendChild(table);
 }
 renderPlayoffEliminationSummary();
}
// Preserve the original six indexes: completed lessons in older saves remain valid.
const tutorialLessons=[
 {title:'Movement and shooting',text:'The joystick moves the ball handler on offense; full tilt sprints and uses stamina. Tap Shoot to pump fake, then pass or shoot without dribbling again. Hold and release Shoot in the green zone. Swipe Dribble sideways for crossover, up for spin, down for stepback.',q:'What happens after a pump fake?',choices:['You can keep dribbling','You must pass or shoot','You automatically shoot'],answer:1,mode:'shooting'},
 {title:'Passing',text:'Tap a teammate to target a pass. Tap Pass for a chest pass, or hold and swipe up for a lob or down for a bounce pass. Hold Shoot and use Pass for a jump pass. Badly timed passes can go out of bounds.',q:'Which gesture makes a lob pass?',choices:['Swipe up while holding Pass','Swipe down while holding Pass','Tap Shoot'],answer:0,mode:'passing'},
 {title:'Defense',text:'Use Switch or tap a defender to control them. Stay between the shooter and basket. Steal when close; repeatedly reaching risks fouls. Time Block to contest or jump for a rebound. Trap and double-team pressure the ball.',q:'Which position gives the better shot contest?',choices:['Behind the shooter','Far from the shooter','In front of the shooter'],answer:2,mode:'defense'},
 {title:'Team tactics',text:'Choose one of the offered plays. Pick & Roll calls the center for a screen. Use spacing to find open teammates. In Team Practice, rehearse 5v5 or design a play in Create New Play; no season progress is advanced.',q:'What does Pick & Roll do?',choices:['Calls a screen from the center','Uses a timeout','Automatically shoots'],answer:0,mode:'scrimmage'},
 {title:'Franchise management',text:'Use Roster and player profiles to set the lineup and manage contracts. Use 5 coaching credits in Finances to increase the budget and salary cap by $1m; fan support does not generate income. Ordinary contracts start at the $1m minimum.',q:'What increases the salary cap?',choices:['Ticket sales','Coaching credits','Winning a single game'],answer:1,view:'finances'},
 {title:'Season planning',text:'Use off days for team practice, individual training or rest. Scout prospects before the draft and manage payroll. Continue advances the day or opens the matchup; playing and simulating both count. Free court practice does not advance the career.',q:'Which choice helps players recover?',choices:['Rest day','Trading a draft pick','Playing a practice scrimmage'],answer:0,view:'development'},
 {title:'Shot timing and free throws',text:'Hold Shoot, then release in the moving meter’s green zone, centered around 77.5%. Range, defense, ratings and stamina affect normal shots. In a free throw, tap Release Shot when the needle enters the green zone for an on-target make.',q:'When should you release a free throw?',choices:['When the needle enters the green zone','Immediately every time','Only when the needle reaches the far edge'],answer:0,mode:'shooting'},
 {title:'Clocks and possession',text:'Watch the possession arrow and 24-second shot clock. Move the ball across half court within eight seconds; do not return to the backcourt. The controlled ball handler cannot stay in the offensive lane for three seconds. When the ball goes out, possession goes to the team that did not touch it last.',q:'What happens if you run out of shot-clock time?',choices:['The other team receives possession','The game clock stops permanently','You keep the ball with a new clock'],answer:0,mode:'scrimmage'},
 {title:'Fouls, timeouts and overtime',text:'Six personal fouls end a player’s current game, including overtime; the player can return next game. Use timeouts only at dead balls, unlike Pause. Use breaks to recover stamina and make eligible substitutions. Two one-minute overtimes are followed by sudden death if still tied.',q:'When can a player who fouled out return?',choices:['At halftime of the same game','In the next game if otherwise eligible','Never'],answer:1,view:'roster'},
 {title:'Roster and injuries',text:'Keep five healthy contracted players available. Injured or expired players cannot enter; check return dates and renew or release contracts. Emergency replacements are available for a shortage, are 40 OVR and cost $0. Normal roster limits are 8 in season and 10 in offseason.',q:'When are emergency replacements offered?',choices:['Whenever you want a stronger player','If you have fewer than five healthy contracted players','Only after winning a championship'],answer:1,view:'roster'},
 {title:'Trading and drafting',text:'In Trade Center, set players available, untouchable or actively shopping. Sell one player for draft picks; review and accept or decline the stable offer. The deadline is mid-season. The draft has three rounds. Scout prospects to reveal potential in their profiles.',q:'What can you receive for selling a player?',choices:['Draft picks','An unlimited salary budget','Another club’s player directly'],answer:0,view:'trades'},
 {title:'Career saves and replays',text:'Progress autosaves in the current browser career slot; in a match it checkpoints at quarter breaks. Stay in the browser to keep live progress. Career statistics export is a JSON report, not a full save. Replays show the recorded moment; Skip returns to the live game or menu.',q:'When is an unfinished game autosaved for reload?',choices:['At quarter breaks','Every time you touch the ball','Only when you take a screenshot'],answer:0,view:'settings'}
];
function renderTutorial(){
 const completed=new Set((Array.isArray(managerData.tutorialCompleted)?managerData.tutorialCompleted:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<tutorialLessons.length));
 const cards=[];
 const updateProgress=()=>cards.forEach(({progress,heading,lesson,index})=>{
  progress.textContent='LESSON '+(index+1)+' / '+tutorialLessons.length+' · '+completed.size+' COMPLETED · NO CAREER REWARDS';
  heading.textContent=(completed.has(index)?'✓ ':'')+lesson.title;
 });
 tutorialLessons.forEach((lesson,i)=>{
  const card=managerCard(lesson.title,lesson.text);
  card.classList.add('rh-tutorial-lesson');card.dataset.lessonIndex=i;
  const heading=card.children[0],progress=document.createElement('small');progress.className='season-muted';
  card.prepend(progress);cards.push({progress,heading,lesson,index:i});
  const question=document.createElement('p');question.textContent=lesson.q;
  question.style.fontWeight='700';const status=document.createElement('p');status.setAttribute('role','status');card.appendChild(question);
  lesson.choices.forEach((choice,j)=>card.appendChild(seasonButton(choice,()=>{if(j===lesson.answer){completed.add(i);managerData.tutorialCompleted=[...completed];updateProgress();status.textContent='Correct! Lesson completed.';}else status.textContent='Not quite. Review the explanation and try again.';if(realMenuDOM())requestAnimationFrame(compactFit);})));
  card.appendChild(status);
  if(lesson.mode)card.appendChild(seasonButton('TRY IT ON THE COURT',()=>beginPractice(lesson.mode),!practiceCanStart(homeTeam)));
  if(lesson.view)card.appendChild(seasonButton('OPEN RELATED MENU',()=>openDashboardView(lesson.view)));
  seasonPanel.appendChild(card);
 });
 updateProgress();
}
function personalityFor(name){
 let h=2166136261;for(const c of String(name))h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 return [{label:'Team-first',leadership:1.3,loyalty:1.25,sensitivity:.8,chemistry:1.2},{label:'Competitive',leadership:1.05,loyalty:.9,sensitivity:1.2,chemistry:1},{label:'Reserved',leadership:.7,loyalty:1.15,sensitivity:.85,chemistry:.9},{label:'Ambitious',leadership:.9,loyalty:.75,sensitivity:1.3,chemistry:.8},{label:'Veteran-minded',leadership:1.5,loyalty:1.2,sensitivity:.9,chemistry:1.25}][h%5];
}
function personalityMoraleDelta(name,delta,leadership=1){return delta*personalityFor(name).sensitivity*(delta<0?1/Math.max(1,leadership):1);}
function rosterLeadership(team){return team.roster.reduce((n,name)=>n+personalityFor(name).leadership,0)/Math.max(1,team.roster.length);}
function personalityChemistry(team){return team.roster.reduce((n,name)=>n+personalityFor(name).chemistry,0)/Math.max(1,team.roster.length);}
function positionRecord(player){
 const records=managerData.positionTraining||(managerData.positionTraining={});
 if(!records[player.name]){
  const primary=player.stats?.naturalPosition||managerData.leaguePlayerProfiles?.[player.name]?.position||(lineupPositions.includes(player.position)?player.position:lineupPositions[Math.max(0,homeTeam.roster.indexOf(player.name))%5]);
  records[player.name]={primary:lineupPositions.includes(primary)?primary:'SF',progress:{},focus:null};
 }return records[player.name];
}
function positionProficiency(record,position){return record.primary===position?100:Math.max(0,Math.min(100,record.progress?.[position]||0));}
function trainPositionProgress(record,amount){if(record.focus&&record.focus!==record.primary){record.progress[record.focus]=Math.min(100,(record.progress[record.focus]||0)+amount);if(record.progress[record.focus]>=100)record.focus=null;}return record;}
function trainPlayerPosition(player,amount){if(!isEmergencyReplacement(player.name))trainPositionProgress(positionRecord(player),amount);}
function positionPenalty(player){if(player.side!=='home'||!lineupPositions.includes(player.position))return 0;return (100-positionProficiency(positionRecord(player),player.position))/100*.06;}
function captainName(){const n=managerData.teamCaptains?.[homeTeam.short];return homeTeam.roster.includes(n)?n:null;}
function playerRoleCard(player,index,goBack=null){
 const traits=personalityFor(player.name),rec=positionRecord(player);
 const card=managerCard('PERSONALITY · '+traits.label,'Loyalty '+Math.round(traits.loyalty*100)+' · Morale sensitivity '+Math.round(traits.sensitivity*100));
 const role=managerCard('POSITION PROFICIENCY','Primary '+rec.primary+' · '+lineupPositions.filter(p=>p!==rec.primary).map(p=>p+' '+Math.round(positionProficiency(rec,p))+'%').join(' · '));
 const select=managerSelect([{value:'',label:'No secondary-position focus'},...lineupPositions.filter(p=>p!==rec.primary&&positionProficiency(rec,p)<100).map(p=>({value:p,label:p}))],rec.focus||'');
 const emergency=isEmergencyReplacement(player.name);
 select.disabled=emergency;
 role.appendChild(select);role.appendChild(seasonButton('SET POSITION TRAINING',()=>{if(emergency)return;rec.focus=select.value||null;renderRosterProfile(player,index,null,goBack);},running||emergency));
 if(emergency)role.appendChild(document.createTextNode('Emergency replacements do not develop secondary positions.'));
 const captain=captainName(),btn=seasonButton(captain===player.name?'REMOVE CAPTAIN':'APPOINT CAPTAIN',()=>{const all=managerData.teamCaptains||(managerData.teamCaptains={});all[homeTeam.short]=captain===player.name?null:player.name;renderRosterProfile(player,index,null,goBack);},running);
 card.appendChild(managerCard('CAPTAIN',captain||'Not appointed'));card.appendChild(btn);card.appendChild(role);return card;
}
function managerReputation(wins,losses,titles,seasons){return Math.min(100,Math.max(0,35+((wins+losses)?wins/(wins+losses)-.5:0)*65+Math.min(20,seasons*3)+titles*12));}
function eligibleJobTeams(teams,current,reputation){return teams.filter(t=>t.short!==current&&t.roster.length>=5).sort((a,b)=>a.short.localeCompare(b.short)).filter(t=>reputation>=45);}
function refreshManagerOffers(){
 if(!['draft','complete'].includes(seasonState.phase)||managerCareer.retired)return;
 if(managerData.jobOfferSeason===seasonState.seasonNumber)return;
 managerData.jobOfferSeason=seasonState.seasonNumber;
 const reputation=managerReputation(managerCareer.regularWins,managerCareer.regularLosses,managerCareer.championships,managerCareer.seasonsManaged);
 const pool=eligibleJobTeams(TEAMS,homeTeam.short,reputation).sort((a,b)=>{const wa=seasonState.standings[a.short]?.w||0,wb=seasonState.standings[b.short]?.w||0;return wa-wb;});
 managerData.managerOffers=pool.slice(0,reputation>=80?4:reputation>=60?2:1).map(t=>({team:t.short,season:seasonState.seasonNumber,reputation}));
}
function selectManagerOffer(code){
 refreshManagerOffers();if(running||managerCareer.retired||!['draft','complete'].includes(seasonState.phase)||!(managerData.managerOffers||[]).some(o=>o.team===code&&o.season===seasonState.seasonNumber))return false;
 managerData.pendingManagerTeam=code;seasonState.lastResult='Accepted '+seasonTeamByCode[code].name+' offer · joins next season.';saveCareer();return true;
}
function changeManagerFranchise(){
 const code=managerData.pendingManagerTeam,next=seasonTeamByCode[code];if(!next||next===homeTeam)return false;if(next.roster.length<5||next.roster.length>8){managerData.pendingManagerTeam=null;managerData.managerOffers=[];return false;}
 const old=homeTeam,staff=managerData.franchiseStaff||(managerData.franchiseStaff={}),budgets=managerData.franchiseBudgets||(managerData.franchiseBudgets={});
 for(const p of home.concat(benchPlayers))if(old.roster.includes(p.name)){positionRecord(p);storeTradedPlayer({...tradePlayerProfile(old,p.name),naturalPosition:positionRecord(p).primary,xpLevel:p.stats.xpLevel,xp:p.stats.xp,potentialRating:fixedPlayerPotential(p.name,p.stats)});}
 staff[old.short]=JSON.parse(JSON.stringify({headCoach:coaching.headCoach,trainer:coaching.trainer}));budgets[old.short]={cash:managerData.cash,salaryCap:managerData.salaryCap};(managerData.opponentTeamChemistry||(managerData.opponentTeamChemistry={}))[old.short]=managerData.teamChemistry??50;
 const incoming=next.roster.map((name,i)=>({name,stats:{...leaguePlayerProfile(name,i)}}));
 const chemistry=franchiseChemistry(next);
 resetTransferredPlaybook(next.short);homeTeam=next;awayTeam=TEAMS.find(t=>t!==next);rebuildTeams();
 for(const p of home.concat(benchPlayers)){const saved=incoming.find(x=>x.name===p.name)?.stats;if(saved){const defaults=p.stats;p.stats={...defaults,...saved,salary:playerSalary(p.name),potential:Math.max(3,Math.min(7,saved.potential>=40?defaults.potential:saved.potential??defaults.potential)),potentialRating:fixedPlayerPotential(p.name,saved),naturalPosition:saved.naturalPosition||saved.position};}}
 const st=staff[next.short]||{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000}};
 coaching.headCoach={...st.headCoach};coaching.trainer={...st.trainer};
 const budget=budgets[next.short]||{cash:8000000,salaryCap:30000000};managerData.cash=budget.cash;managerData.salaryCap=budget.salaryCap;
 managerData.teamChemistry=clamp(chemistry-10,0,100);managerData.playExecution=50;managerData.adaptiveResults=[];managerData.tradeUntouchables={players:[],picks:[]};managerData.playerTradeStatus={};managerData.playerSaleQuotes={};managerData.declinedPlayerSales=[];managerData.tradeRequests=[];managerData.incomingTradeOffers=[];managerData.scoutedPlayers={};managerData.preferredScorer='No preference';managerData.pendingManagerTeam=null;managerData.managerOffers=[];seasonState.trainingAssignments={};delete seasonState.lastMatchBox;refreshFranchiseJerseys();
 return true;
}
function retireManagerCareer(){
 if(running||practiceMode||managerCareer.retired||!confirm('Permanently retire this manager? This career slot will remain available as a read-only archive.'))return;
 managerCareer.retired={season:seasonState.seasonNumber,day:coaching.day,team:homeTeam.short};managerData.pendingManagerTeam=null;managerData.managerOffers=[];saveCareer();renderSeasonPanel();
}
function renderManagerJobs(){
 refreshManagerOffers();const h=managerCard('COACHING CAREER','You cannot be fired. Offers are voluntary and take effect when the next season begins.');seasonPanel.appendChild(h);
 if(!['draft','complete'].includes(seasonState.phase))h.appendChild(document.createTextNode(' Job offers arrive in the offseason.'));
 else for(const o of managerData.managerOffers||[]){const team=seasonTeamByCode[o.team];if(!team)continue;const card=managerCard(team.city+' '+team.name,'Reputation '+Math.round(o.reputation)+' / 100'+(managerData.pendingManagerTeam===o.team?' · ACCEPTED':''));card.appendChild(seasonButton('ACCEPT NEXT-SEASON JOB',()=>{if(confirm('Join '+team.name+' next season?')){selectManagerOffer(o.team);renderSeasonPanel();}},managerData.pendingManagerTeam===o.team));h.appendChild(card);}
 if(managerData.pendingManagerTeam)h.appendChild(seasonButton('STAY WITH CURRENT FRANCHISE',()=>{managerData.pendingManagerTeam=null;renderSeasonPanel();}));
 h.appendChild(seasonButton('RETIRE MANAGER',retireManagerCareer));
}
function renderRetiredManager(){
 document.body.classList.remove('dashboard-active');seasonActionBar.classList.remove('visible');playNextButton.disabled=true;
 const a=managerCareer.retired;seasonPanel.appendChild(managerCard('RETIRED MANAGER · '+managerCareer.name,'Retired S'+a.season+' · Day '+a.day+' · '+a.team+' · Read-only career archive.'));
 seasonPanel.appendChild(managerCard('CAREER RECORD',managerCareer.regularWins+'–'+managerCareer.regularLosses+' · '+managerCareer.championships+' championships · '+managerCareer.seasonsManaged+' completed seasons'));
 for(const row of managerCareer.history||[])seasonPanel.appendChild(managerCard('S'+row.season+' · '+row.team,row.wins+'–'+row.losses+' · '+row.playoffResult));
 for(const award of managerCareer.awards||[])if((managerCareer.history||[]).some(row=>row.season===award.season&&row.team===award.team))seasonPanel.appendChild(managerCard(award.type,'S'+award.season+' · '+award.team));
 const exportButton=document.createElement('button');exportButton.textContent='EXPORT CAREER STATISTICS (JSON)';exportButton.onclick=exportCareerStatistics;seasonPanel.appendChild(exportButton);
}
/* Menu presentation lives above the existing career/game engine. No sample saves or
   simulated UI-only results: every action uses the existing career functions. */
const RH_MENU_NAMES={'career-slots':'MANAGE CAREERS',dashboard:'FRANCHISE HQ',roster:'ROSTER',contracts:'CONTRACTS','roster-stats':'ROSTER STATISTICS',standings:'LEAGUE STANDINGS',stats:'LEAGUE STATISTICS',playoffs:'PLAYOFFS',development:'DEVELOPMENT',practice:'PRACTICE','practice-team':'TEAM PRACTICE',trades:'TRADE CENTER',draft:'DRAFT BOARD','front-office-home':'FRONT OFFICE',overview:'MANAGER CAREER',jobs:'COACHING JOBS',staff:'COACHING STAFF',finances:'FINANCES',settings:'SETTINGS',tutorial:'INTERACTIVE TUTORIAL',playbook:'PLAYBOOK',hall:'HALL OF FAME','last-game':'GAME RESULTS','career-history':'CAREER HISTORY','career-stats':'CAREER STATISTICS'};
function menuTitle(view){return RH_MENU_NAMES[view]||view.replaceAll('-',' ').toUpperCase();}
function realMenuDOM(){return typeof document.createElement('div').getClientRects==='function';}
let compactMenuPage=0,compactMenuKey='',compactProfileTab='Attributes',compactDraftPane='Prospects',compactTradeTab='New trade';
function returnToMainCareer(){
 seasonPanel.classList.remove('open');seasonState.view='dashboard';document.body.classList.remove('dashboard-active');
 document.getElementById('team-picker').classList.add('hidden');document.getElementById('career-home').classList.remove('hidden');
 ui.overlay.classList.remove('hidden');renderMainCareerChoices();
}
function openMainMenu(){
 if(!careerStarted){returnToMainCareer();return;}
 // HQ is the main menu. Navigating within a career must not reload or change slots.
 compactMenuKey='';compactMenuPage=0;openDashboardView('dashboard');
}
function menuBack(){
 const v=seasonState.view;
 if(v==='settings'&&!careerStarted){returnToMainCareer();return;}if(v==='career-slots'){openDashboardView('settings');return;}
 openDashboardView(v==='contracts'?compactContractsParent:v==='playbook'?compactPlaybookParent:['career-history','career-stats'].includes(v)?'overview':['trades','draft','finances','staff','jobs','overview','player-search','comparison'].includes(v)?'front-office-home':v==='practice-team'?'practice':v==='practice'?'development':v==='tutorial'?'settings':'dashboard');
}
function menuNav(items,active){const nav=document.createElement('div');nav.className='rh-menu-tabs';for(const [label,fn] of items){const b=seasonButton(label,fn);if(label===active)b.classList.add('active');nav.appendChild(b);}return nav;}
function menuTablePages(node,size=8){
 const table=node.matches('table')?node:node.querySelector('table');
 if(!table||table.rows.length<=size+1)return [node];
 // Retain the actual row objects and their click listeners; repeat only the header.
 const rows=Array.from(table.rows),head=rows.shift(),pages=[];
 for(let i=0;i<rows.length;i+=size){const copy=table.cloneNode(false);const thead=document.createElement('thead');thead.appendChild(head.cloneNode(true));const body=document.createElement('tbody');body.append(...rows.slice(i,i+size));copy.append(thead,body);pages.push(copy);}
 return pages;
}
function chunkGrid(node,size){const kids=Array.from(node.children);if(kids.length<=size)return [node];const parts=[];for(let i=0;i<kids.length;i+=size){const grid=node.cloneNode(false);grid.append(...kids.slice(i,i+size));parts.push(grid);}return parts;}
function compactFit(){
 const stage=seasonPanel.querySelector('.rh-menu-stage'), page=stage?.querySelector('.rh-menu-page:not([hidden])');if(!stage||!page||!stage.clientHeight)return;
 page.style.transform='none';page.style.width='100%';const cs=getComputedStyle(stage),h=stage.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),w=stage.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);const sc=Math.min(1,h/Math.max(1,page.scrollHeight),w/Math.max(1,page.scrollWidth));page.style.transform='scale('+sc+')';page.dataset.scale=sc.toFixed(3);
}
if(typeof window.addEventListener==='function')window.addEventListener('resize',()=>{if(realMenuDOM())compactFit();});
function compactFrame(nodes,{title=null,nav=null,back=menuBack,primary=null,key=seasonState.view,dashboard=false}={}){
 if(!realMenuDOM())return;
 if(compactMenuKey!==key){compactMenuKey=key;compactMenuPage=0;}
 seasonPanel.classList.add('rh-menu');seasonPanel.dataset.menuView=key;seasonPanel.replaceChildren();
 const top=document.createElement('header');top.className='rh-menu-header';
 const brand=document.createElement('strong');brand.textContent='RETRO HOOPS';const team=document.createElement('small');team.textContent=careerStarted?'SEASON '+seasonState.seasonNumber+' · '+homeTeam.city+' '+homeTeam.name:'GLOBAL SETTINGS';
 const settings=seasonButton('Settings',()=>openDashboardView('settings'),false,true);const main=seasonButton('Main menu',openMainMenu,false,true);top.append(brand,team,main,settings);seasonPanel.appendChild(top);
 if(title){const h=document.createElement('h2');h.className='rh-menu-title';h.textContent=title;seasonPanel.appendChild(h);}
 if(nav)seasonPanel.appendChild(nav);
 const stage=document.createElement('div');stage.className='rh-menu-stage';seasonPanel.appendChild(stage);
 const shortMenu=window.innerHeight<=475&&window.innerWidth>window.innerHeight;
 const pages=[];function page(items){if(!items.length)return;const el=document.createElement('div');el.className='rh-menu-page';el.append(...items);pages.push(el);stage.appendChild(el);}
 let batch=[];
 const flush=()=>{page(batch);batch=[];};
 // Primary dashboard and roster are arranged as single screens. Overflow details
 // remain reachable on additional pages. Everything else is split by content.
 if(dashboard){const mainNodes=nodes.slice(0,5);const sim=nodes.find(n=>n.textContent==='SIMULATE NEXT GAME');if(sim)mainNodes.push(sim);page(mainNodes);nodes=nodes.filter(n=>!mainNodes.includes(n));}
 if(key==='roster'){const last=nodes.findIndex(n=>n.classList?.contains('roster-grid')&&nodes.slice(0,nodes.indexOf(n)).some(x=>x.classList?.contains('roster-grid')));if(last>=0){const main=nodes.slice(0,last+1).filter(n=>!n.classList?.contains('season-card'));page(main);nodes=nodes.filter((n,i)=>i>last||!main.includes(n));}}
 for(const node of nodes){
  if(node.classList?.contains('manager-actions'))continue;
  if(node.classList.contains('rh-tutorial-lesson')){flush();page([node]);continue;}
  if(node.classList.contains('rh-record-group')||node.classList.contains('rh-control-edit')){flush();page([node]);continue;}
  if(node.classList.contains('rh-own-picks')){const leading=batch;batch=[];page([...leading,node]);continue;}
  if(node.matches('table')||node.querySelector('table')){const leading=batch;batch=[];const tp=menuTablePages(node,shortMenu?4:8);tp.forEach((t,i)=>page(i===0?[...leading,t]:[t]));continue;}
  if(shortMenu&&node.classList.contains('rh-training-grid')){const leading=key==='trades'?batch:[];if(key==='trades')batch=[];else flush();chunkGrid(node,2).forEach((g,i)=>page(i===0?[...leading,g]:[g]));continue;}
  if(node.classList.contains('rh-draft-grid')){const leading=batch;batch=[];chunkGrid(node,5).forEach((g,i)=>page(i===0?[...leading,g]:[g]));continue;}
  if(node.classList.contains('front-office-home-grid')){const leading=batch;batch=[];chunkGrid(node,10).forEach((g,i)=>page(i===0?[...leading,g]:[g]));continue;}
  batch.push(node);
  if(batch.length>=(shortMenu?3:5)&&key!=='draft'&&key!=='player-search'&&key!=='comparison'&&!(shortMenu&&key==='trades'&&compactTradeTab==='New trade'))flush();
 }
 flush();if(!pages.length)page([managerCard('NO ITEMS','There is nothing to display yet.')]);
 const footer=document.createElement('footer');footer.className='rh-menu-footer';
 const b=seasonButton(dashboard?'Main menu':'Back',dashboard?openMainMenu:back,false,true);
 const pager=document.createElement('div');pager.className='rh-pager';const prev=seasonButton('‹ Previous',()=>show(compactMenuPage-1),false,true),next=seasonButton('Next ›',()=>show(compactMenuPage+1),false,true),count=document.createElement('small');pager.append(prev,count,next);footer.append(b,pager);
 if(primary)footer.append(primary);else if(dashboard&&!managerCareer.retired){const c=seasonButton('CONTINUE',()=>{if(seasonState.phase==='draft'||seasonState.phase==='complete')openDashboardView('draft');else advanceDashboardDay();});c.className='rh-primary';const action=document.createElement('div');action.className='rh-dashboard-continue';action.style.cssText='display:flex;flex-direction:column;align-items:center;gap:2px;flex:none';const caption=document.createElement('small');caption.className='rh-continue-caption';caption.id='dashboard-continue-caption';caption.style.cssText='font-size:9px;font-weight:700;line-height:1.1;color:#e2e8f0;text-align:center;white-space:nowrap';caption.textContent=dashboardContinueCaption();c.setAttribute('aria-describedby',caption.id);action.append(c,caption);footer.appendChild(action);}else{const spacer=document.createElement('span');footer.appendChild(spacer);}
 seasonPanel.appendChild(footer);
 function show(n){compactMenuPage=Math.max(0,Math.min(pages.length-1,n));pages.forEach((x,i)=>x.hidden=i!==compactMenuPage);prev.disabled=compactMenuPage===0;next.disabled=compactMenuPage===pages.length-1;count.textContent=(compactMenuPage+1)+' / '+pages.length;pager.hidden=pages.length<2;requestAnimationFrame(compactFit);}
 show(compactMenuPage);
}
function renderSeasonPanel(searchQuery=''){
 renderSeasonPanelLegacy(searchQuery);if(!realMenuDOM())return;
 const view=seasonState.view,nodes=Array.from(seasonPanel.children);
 const title=view==='dashboard'?null:menuTitle(view);
 const filtered=nodes.filter((n,i)=>view==='dashboard'||!(i<2&&(n.tagName==='H2'||n.classList.contains('season-muted'))));
 let nav=null,items=filtered;
 if(['standings','playoffs','stats','championship-history','franchise-records','award-history','hall','achievements'].includes(view))nav=menuNav([['Standings',()=>openDashboardView('standings')],['Playoffs',()=>openDashboardView('playoffs')],['Statistics',()=>openDashboardView('stats')],['History',()=>openDashboardView('championship-history')],['Records',()=>openDashboardView('franchise-records')],['Awards',()=>openDashboardView('award-history')],['Hall of fame',()=>openDashboardView('hall')],['Achievements',()=>openDashboardView('achievements')]],({standings:'Standings',playoffs:'Playoffs',stats:'Statistics','championship-history':'History','franchise-records':'Records','award-history':'Awards',hall:'Hall of fame',achievements:'Achievements'})[view]);
 if(['roster','roster-stats','contracts'].includes(view))nav=menuNav([['Lineup',()=>openDashboardView('roster')],['Statistics',()=>openDashboardView('roster-stats')],['Contracts',()=>openDashboardView('contracts')]],view==='roster'?'Lineup':view==='roster-stats'?'Statistics':'Contracts');
 if(view==='tutorial')items=items.filter(n=>n.classList.contains('rh-tutorial-lesson'));
 if(view==='trades'){nav=items.find(n=>n.classList.contains('rh-menu-tabs'));items=items.filter(n=>n!==nav);}
 if(view==='standings'){const conf=items.find(n=>n.classList.contains('season-tabs'));if(conf){items=items.filter(n=>n!==conf);const group=document.createElement('div');group.className='rh-subnav';group.append(nav,conf);nav=group;}}
 if(view==='development'){const players=items.filter(n=>n.classList.contains('season-card')&&n.querySelector('select'));if(players.length){const grid=document.createElement('div');grid.className='rh-training-grid';grid.append(...players);items=items.filter(n=>!players.includes(n));items.splice(Math.min(2,items.length),0,grid);}}
 if(view==='draft'){const board=items.find(n=>n.classList.contains('rh-draft-grid')),sort=items.find(n=>n.querySelector('select[aria-label="Sort draft prospects"]'));nav=menuNav([['Prospects',()=>{compactDraftPane='Prospects';compactMenuKey='';renderSeasonPanel();}],['Owned picks',()=>{compactDraftPane='Owned picks';compactMenuKey='';renderSeasonPanel();}]],compactDraftPane);if(compactDraftPane==='Prospects'&&board){const rest=items.filter(n=>n!==board&&n!==sort);const actions=rest.filter(n=>['NEXT PICK','SKIP TO YOUR PICK','PASS PICK'].includes(n.textContent)||n.textContent.startsWith('SHOW DRAFTED PROSPECTS')||n.textContent.startsWith('HIDE DRAFTED PROSPECTS'));items=[...(sort?[sort]:[]),...actions,board,...rest.filter(n=>!actions.includes(n))];}else if(compactDraftPane==='Owned picks'){const ownership=items.find(n=>n.classList.contains('rh-own-picks'));items=ownership?[ownership,...items.filter(n=>n!==ownership&&n!==board&&n!==sort)]:items.filter(n=>n!==board&&n!==sort);}}
 const rotation=view==='roster'?items.find(n=>n.textContent==='MANAGE SUBSTITUTIONS'):view==='draft'?items.find(n=>n.textContent.includes('START NEXT SEASON'))||items.find(n=>n.textContent==='SKIP TO YOUR PICK'&&!n.disabled):null;if(rotation){items=items.filter(n=>n!==rotation);rotation.classList.add('rh-primary');}
 compactFrame(items,{title,nav,key:view,dashboard:view==='dashboard',primary:rotation});
}
function compactPlayerProfile(profile,name,goBack){
 if(!realMenuDOM())return;
 const nodes=Array.from(profile.children),hero=nodes.find(n=>n.classList.contains('roster-profile-hero')),summary=nodes.find(n=>n.classList.contains('roster-profile-summary')),back=nodes[0],extra=nodes.find(n=>n.classList.contains('roster-profile-extra'));
 const stats=nodes.filter(n=>n.classList.contains('roster-stat-group')),attributes=stats.filter(n=>/BASKETBALL SKILLS|PHYSICAL ATTRIBUTES/.test(n.firstChild.textContent)),statistics=stats.filter(n=>!attributes.includes(n)),contract=nodes.at(-1);
 const info=nodes.filter(n=>![back,hero,summary,extra,contract,...stats].includes(n));
 const key='profile:'+name;if(compactMenuKey!==key&& !compactMenuKey.startsWith(key+':'))compactProfileTab='Attributes';
 const nav=menuNav(['Attributes','Statistics','Contract','History'].map(label=>[label,()=>{compactProfileTab=label;compactMenuKey=key+':'+label;compactMenuPage=0;const p=activePlayerByName(name);if(p)renderRosterProfile(p,homeTeam.roster.indexOf(name),null,goBack);}]),compactProfileTab);
 const availability=managerCard('TRADE STATUS','Choose whether this player is available for trade. Actively shopping slightly lowers morale.');const select=managerSelect([{value:'untouchable',label:'Untouchable'},{value:'available',label:'Available'},{value:'shopping',label:'Actively shopping'}],tradeStatus(name));select.onchange=()=>{setTradeStatus(name,select.value);};availability.appendChild(select);const items=[hero,summary,extra,...(compactProfileTab==='Attributes'?attributes:compactProfileTab==='Statistics'?statistics:compactProfileTab==='Contract'?[availability,contract]:info)].filter(Boolean);
 compactFrame(items,{title:name.toUpperCase(),nav,back:()=>back.click(),key:key+':'+compactProfileTab});
}
function draftCategoryRatings(p){return [['OFF',Math.round((p.shooting+p.finishing+p.passing)/3)],['DEF',Math.round((p.defense+p.rebounding)/2)],['PHY',Math.round(p.strength)]];}
function openDraftProspectProfile(p,i){
 const card=managerCard(p.name.toUpperCase(),p.position+' · Age '+p.age+' · '+draftCategoryRatings(p).map(([k,v])=>k+' '+v).join(' · '));
 const img=document.createElement('img');img.className='roster-portrait';img.src=rosterPortrait({name:p.name,stats:p},i);img.alt=p.name+' portrait';card.prepend(img);
 const pot=managerCard('POTENTIAL',p.scouted?String(p.potential):'??? · Scout to reveal');
 pot.appendChild(seasonButton('SCOUT PLAYER',()=>{scoutDraftProspect(i);openDraftProspectProfile(p,i);},p.scouted||p.selected||seasonState.scoutingRemaining<=0||seasonState.phase!=='draft'));
 const select=seasonButton('SELECT PROSPECT',()=>{draftPlayer(i);openDashboardView('draft');},p.selected||seasonState.phase!=='draft'||currentDraftSlot()?.team!==homeTeam.short||!canAffordDraft(homeTeam,currentDraftSlot()));select.className='rh-primary';
 compactFrame([card,pot],{title:'DRAFT PROSPECT',key:'prospect:'+i,back:()=>openDashboardView('draft'),primary:select});
}
function tradeStatus(name){return managerData.playerTradeStatus?.[name]||(protectedTradeAsset('players',name)?'untouchable':'available');}
function setTradeStatus(name,status){if(!['untouchable','available','shopping'].includes(status)||!homeTeam.roster.includes(name))return;const old=tradeStatus(name);(managerData.playerTradeStatus||={})[name]=status;const locks=managerData.tradeUntouchables||(managerData.tradeUntouchables={players:[],picks:[]});locks.players=(locks.players||[]).filter(n=>n!==name);if(status==='untouchable')locks.players.push(name);if(status==='shopping'&&old!=='shopping'){const p=activePlayerByName(name);if(p)p.stats.morale=Math.max(0,p.stats.morale-2);}saveCareer();}
function validPlayerSale(p){return !!p&&p.givePlayers.length===1&&!p.getPlayers.length&&!p.givePicks.length&&p.getPicks.length>0;}
function saleEligible(name){const p=activePlayerByName(name);return tradingOpen()&&!!p&&!isEmergencyReplacement(name)&&tradeStatus(name)!=='untouchable'&&!contractExpired(name)&&!p.stats.injuryDaysRemaining&&home.concat(benchPlayers).filter(q=>q.name!==name&&!contractExpired(q.name)&&!q.stats.injuryDaysRemaining).length>=5;}
function stableSaleQuote(name){
 if(!saleEligible(name))return null;
 const quotes=managerData.playerSaleQuotes||(managerData.playerSaleQuotes={}),prior=quotes[name],profile=tradePlayerProfile(homeTeam,name),signature=[seasonState.seasonNumber,profile.overall,profile.age,profile.years,profile.salary].join('|');
 if(prior?.signature===signature&&!evaluateTradePackage(prior.package).error&&evaluateTradePackage(prior.package).acceptable)return prior.package;
 let best=null;for(const t of TEAMS.filter(t=>t!==homeTeam)){const reserve=t.roster.length>=rosterLimit()?t.roster.slice(5).filter(n=>!isEmergencyReplacement(n)).sort((a,b)=>tradePlayerProfile(t,a).overall-tradePlayerProfile(t,b).overall)[0]:null;if(t.roster.length>=rosterLimit()&&(!reserve||profile.overall+2<tradePlayerProfile(t,reserve).overall))continue;const picks=tradablePicks(t.short).slice(0,18);for(let i=0;i<picks.length;i++){for(let j=i;j<picks.length;j++){const p={...emptyPackage(t.short),givePlayers:[name],getPicks:i===j?[picks[i]]:[picks[i],picks[j]],...(reserve?{buyerRelease:reserve}:{})};const a=evaluateTradePackage(p);if(a.acceptable){const score=Math.abs(a.balance);if(!best||score<best.score)best={package:p,score};}}}}
 if(best){quotes[name]={signature,package:best.package};saveCareer();return best.package;}return null;
}
function showSaleOffer(p,incoming=false){
 const player=p.givePlayers[0],team=seasonTeamByCode[p.team],card=managerCard(team.city+' '+team.name,'ACCEPTED · '+tradeChemistryText(p)+(p.buyerRelease?' · Buyer releases '+p.buyerRelease+' to make roster space.':''));const pair=document.createElement('div');pair.className='rh-dashboard-tiles';pair.append(managerCard('YOU SEND',player),managerCard('YOU RECEIVE',p.getPicks.map(pickDescription).join(' · ')));const confirmButton=seasonButton('CONFIRM TRADE',()=>{if(validPlayerSale(p)&&saleEligible(player)&&!packageProtected(p)&&commitTradePackage(p)){delete managerData.playerSaleQuotes?.[player];openDashboardView('trades');}else alert('Trade conditions changed. Request an updated offer.');},!saleEligible(player));confirmButton.className='rh-primary';
 const decline=seasonButton('DECLINE',()=>{if(incoming){(managerData.declinedPlayerSales||=[]).push(packageKey(p));managerData.incomingTradeOffers=(managerData.incomingTradeOffers||[]).filter(o=>packageKey(o.package)!==packageKey(p));saveCareer();}openDashboardView('trades');});compactFrame([card,pair,decline],{title:'TRADE OFFER',key:'sale:'+player,back:()=>openDashboardView('trades'),primary:confirmButton});
}
function reviewableSaleOffers(){return (managerData.incomingTradeOffers||[]).filter(o=>validPlayerSale(o.package)&&saleEligible(o.package.givePlayers[0]));}
function renderDraftPickSaleCenter(){
 refreshTradeInbox();
 const nav=menuNav(['New trade','Offers','History'].map(label=>[label,()=>{compactTradeTab=label;compactMenuKey='';renderSeasonPanel();}]),compactTradeTab);seasonPanel.appendChild(nav);
 if(compactTradeTab==='Offers'){const offers=reviewableSaleOffers();for(const offer of offers){const p=offer.package,card=managerCard(p.givePlayers[0],seasonTeamByCode[p.team].city+' · '+p.getPicks.map(pickDescription).join(' · '));card.appendChild(seasonButton('REVIEW OFFER',()=>showSaleOffer(p,true)));seasonPanel.appendChild(card);}if(!offers.length)seasonPanel.appendChild(managerCard('NO INCOMING OFFERS','Check again as the season progresses.'));return;}
 if(compactTradeTab==='History'){for(const t of managerData.tradeHistory||[])seasonPanel.appendChild(managerCard(t.outgoing+' → '+t.team,t.incoming));if(!managerData.tradeHistory?.length)seasonPanel.appendChild(managerCard('NO COMPLETED TRADES','Your trade history will appear here.'));return;}
 const grid=document.createElement('div');grid.className='rh-training-grid';for(const name of homeTeam.roster){const player=activePlayerByName(name);if(!player||isEmergencyReplacement(name))continue;const card=managerCard(name,playerOverall(player)+' OVR');const sel=managerSelect([{value:'untouchable',label:'Untouchable'},{value:'available',label:'Available'},{value:'shopping',label:'Actively shopping'}],tradeStatus(name));sel.onchange=()=>{setTradeStatus(name,sel.value);renderSeasonPanel();};card.append(sel,seasonButton('GET OFFER',()=>{const p=stableSaleQuote(name);if(p)showSaleOffer(p);else alert('No eligible franchise currently has a fair offer.');},!saleEligible(name)));grid.appendChild(card);}seasonPanel.appendChild(grid);
}
function renderSeasonPanelLegacy(searchQuery=''){
 seasonPanel.replaceChildren();
 if(managerCareer.retired&&!['settings','career-slots'].includes(seasonState.view)){renderRetiredManager();return;}
 seasonActionBar.classList.add('visible');
 if(seasonState.view==='ceremony'){renderSeasonCeremony();saveCareer();return;}if(seasonState.view==='dashboard'){renderDashboard();saveCareer();return;}
 document.body.classList.remove('dashboard-active');
 const teamTitle=homeTeam.city+' '+homeTeam.name;
 const head=document.createElement('h2');head.textContent=menuTitle(seasonState.view);seasonPanel.appendChild(head);
 const sub=document.createElement('div');sub.className='season-muted';sub.textContent=teamTitle.toUpperCase()+' · SEASON '+seasonState.seasonNumber;seasonPanel.appendChild(sub);
 const tabs=document.createElement('div');tabs.className='season-tabs';[['overview','MANAGER PROFILE'],['jobs','COACHING CAREER'],['roster','ROSTER'],['player-search','PLAYER SEARCH'],['schedule','SCHEDULE'],['standings','STANDINGS'],['stats','STATS'],['franchise-records','RECORDS'],['comparison','COMPARE'],['practice','PRACTICE'],['tutorial','TUTORIAL'],['last-game','LAST GAME'],['championship-history','TITLES'],['award-history','AWARD HISTORY'],['achievements','ACHIEVEMENTS'],['trades','TRADES'],['development','PLAYER DEVELOPMENT'],['staff','STAFF'],['playbook','PLAYBOOK'],['finances','FINANCES'],['playoffs','PLAYOFFS'],['draft','DRAFT'],['ceremony','AWARDS'] ].forEach(([v,label])=>{const b=seasonButton(label,()=>{seasonState.view=v;renderSeasonPanel();});if(seasonState.view===v)b.classList.add('active');tabs.appendChild(b);});tabs.classList.add('rh-legacy-tabs');
 const standing=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const nextGame=seasonState.fixtures.flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));
 updateNextActionButton();
 const phase=document.createElement('div');phase.className='season-card';phase.textContent='SEASON PHASE: '+seasonState.phase.toUpperCase()+' · '+Math.min(seasonState.round,19)+' OF 19 ROUNDS'+(seasonState.champion?' · CHAMPION: '+seasonTeamByCode[seasonState.champion].name:'');if(['draft','playoffs','ceremony','contracts'].includes(seasonState.view))seasonPanel.appendChild(phase);renderContractExpiryNotice(seasonPanel);

 if(seasonState.lastResult){const result=document.createElement('p');result.textContent=seasonState.lastResult;seasonPanel.appendChild(result);}
 if(seasonState.view==='jobs'){renderManagerJobs();
 }else if(seasonState.view==='franchise-records'){renderFranchiseRecords();
 }else if(seasonState.view==='player-search'){renderLeaguePlayerSearch(typeof searchQuery==='string'?searchQuery:'');
 }else if(seasonState.view==='comparison'){renderPlayerComparison();
 }else if(['practice','practice-team'].includes(seasonState.view)){renderPracticeMenu(seasonState.view==='practice-team');
 }else if(seasonState.view==='tutorial'){renderTutorial();
 }else if(seasonState.view==='last-game'){renderLastMatchBox();
 }else if(seasonState.view==='championship-history'){renderChampionshipHistory();
 }else if(seasonState.view==='award-history'){renderAwardArchive();
 }else if(seasonState.view==='achievements'){renderAchievementBook();
 }else if(seasonState.view==='front-office-home'){
  const money=managerCard('SALARY CAP USAGE','$'+capChargedPayroll().toLocaleString()+' / $'+(managerData.salaryCap||30000000).toLocaleString());seasonPanel.appendChild(money);
  const menu=document.createElement('div');menu.className='front-office-home-grid';[['TRADES','trades'],['DRAFT','draft'],['FINANCES','finances'],['COACHING STAFF','staff'],['MANAGER CAREER','overview'],['COACHING JOBS','jobs'],['PLAYBOOK','playbook'],['CONTRACTS','contracts'],['PLAYER SEARCH','player-search'],['COMPARE PLAYERS','comparison']].forEach(([label,view])=>menu.appendChild(seasonButton(label,()=>openDashboardView(view))));seasonPanel.appendChild(menu);
  }else if(seasonState.view==='playbook'){
const h=document.createElement('h3');h.textContent='PLAYBOOK';seasonPanel.append(h);const note=document.createElement('p');note.textContent=customPlayLibrary().length+' / '+customPlayLimit()+' saved plays · Coach level determines capacity';seasonPanel.append(note);availablePracticePlays().forEach(p=>{const row=document.createElement('p');row.textContent=p.name+' · PROFICIENCY '+Math.round(playProficiency(p))+' / 100';seasonPanel.append(row);});seasonPanel.append(seasonButton('OPEN PLAYBOOK / PRACTICE COURT',()=>openPlayDesigner()));
}else if(seasonState.view==='overview'){
  seasonPanel.appendChild(seasonButton('EXPORT COMPLETE CAREER STATISTICS (JSON)',exportCareerStatistics));
  const profileStyle=document.getElementById('manager-profile-style')||document.createElement('style');profileStyle.id='manager-profile-style';profileStyle.textContent='.manager-profile-hero{background:linear-gradient(135deg,#172b43,#294d69);border:2px solid #e4bd69;border-radius:12px;padding:16px;color:#fff4d9;margin:12px 0}.manager-profile-name{font-size:clamp(22px,5vw,30px);font-weight:1000;letter-spacing:1px;margin:0 0 8px}.manager-profile-input{width:100%;box-sizing:border-box;padding:10px;border:2px solid #d4b66e;border-radius:7px;background:#fff8e8;color:#1c2632;font-weight:800;font-size:16px}.manager-profile-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:12px 0}.manager-profile-stat{background:#13243a;border:1px solid #46617c;border-radius:9px;padding:12px;color:#f8eac7}.manager-profile-stat b{display:block;font-size:24px;color:#fff;font-weight:1000}.manager-profile-stat small{font-size:10px;letter-spacing:1px;color:#c6d3df;font-weight:900}.manager-profile-section{margin:18px 0 8px;font-size:15px;font-weight:1000;letter-spacing:1px}.manager-profile-row{background:#fff7e7;color:#26384b;border-radius:7px;padding:10px;margin:7px 0;font-size:13px}.manager-profile-row strong{display:block;margin-bottom:3px}.manager-profile-muted{color:#9caec0;font-size:12px}';if(!profileStyle.isConnected)document.head.appendChild(profileStyle);
  const regularGames=managerCareer.regularWins+managerCareer.regularLosses,winPct=regularGames?Math.round(managerCareer.regularWins/regularGames*100):0,seasonsCount=managerCareer.history.length+(managerCareer.archivedSeasons.includes(seasonState.seasonNumber)?0:1);
  const hero=document.createElement('section');hero.className='manager-profile-hero';
  const nameTitle=document.createElement('div');nameTitle.className='manager-profile-name';nameTitle.textContent=(managerCareer.name||'MANAGER').toUpperCase();hero.appendChild(nameTitle);
  const role=document.createElement('div');role.className='manager-profile-muted';role.textContent='HEAD COACH & GENERAL MANAGER · '+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+' · SEASON '+seasonState.seasonNumber+' · CAREER START S'+managerCareer.careerStartSeason;hero.appendChild(role);
  const nameLabel=document.createElement('label');nameLabel.textContent='MANAGER NAME';nameLabel.style.display='block';nameLabel.style.fontSize='11px';nameLabel.style.fontWeight='900';nameLabel.style.margin='14px 0 5px';
  const nameInput=document.createElement('input');nameInput.className='manager-profile-input';nameInput.type='text';nameInput.maxLength=28;nameInput.value=managerCareer.name||'Manager';nameInput.setAttribute('aria-label','Manager name');nameInput.addEventListener('change',()=>{managerCareer.name=nameInput.value.trim()||'Manager';nameInput.value=managerCareer.name;saveCareer();renderSeasonPanel();});hero.append(nameLabel,nameInput);seasonPanel.appendChild(hero);
  const profileLinks=document.createElement('div');profileLinks.className='manager-profile-links';[['📊 CAREER STATISTICS','career-stats'],['📜 CAREER HISTORY','career-history']].forEach(([label,view])=>{const button=seasonButton(label,()=>openDashboardView(view));button.classList.add('manager-profile-link');profileLinks.appendChild(button);});seasonPanel.appendChild(profileLinks);
  const heading=document.createElement('h3');heading.className='manager-profile-section';heading.textContent='CAREER STATISTICS';seasonPanel.appendChild(heading);
  const grid=document.createElement('div');grid.className='manager-profile-grid';
  [[managerCareer.regularWins+'–'+managerCareer.regularLosses,'OVERALL RECORD'],[winPct+'%','WIN PERCENTAGE'],[managerCareer.championships,'CHAMPIONSHIPS'],[managerCareer.conferenceTitles,'CONFERENCE TITLES'],[managerCareer.playoffAppearances,'PLAYOFF APPEARANCES'],[managerCareer.playoffSeriesWins+'–'+managerCareer.playoffSeriesLosses,'PLAYOFF SERIES RECORD'],[seasonsCount,'SEASONS MANAGED'],[managerCareer.teamsManaged.length,'TEAMS MANAGED']].forEach(([value,label])=>{const card=document.createElement('div');card.className='manager-profile-stat';const b=document.createElement('b');b.textContent=value;const small=document.createElement('small');small.textContent=label;card.append(b,small);grid.appendChild(card);});seasonPanel.appendChild(grid);
  const awardsTitle=document.createElement('h3');awardsTitle.className='manager-profile-section';awardsTitle.textContent='TROPHIES & INDIVIDUAL AWARDS';seasonPanel.appendChild(awardsTitle);
  if(managerCareer.awards.length){managerCareer.awards.forEach(a=>{const team=seasonTeamByCode[a.team];const row=document.createElement('div');row.className='manager-profile-row';const strong=document.createElement('strong');strong.textContent='🏆 '+a.type;row.append(strong,document.createTextNode('SEASON '+a.season+(team?' · '+team.city+' '+team.name:'')));seasonPanel.appendChild(row);});}else{const empty=document.createElement('div');empty.className='season-card';empty.textContent='No awards yet. Your first achievements will appear here.';seasonPanel.appendChild(empty);}
  const historyTitle=document.createElement('h3');historyTitle.className='manager-profile-section';historyTitle.textContent='CAREER HISTORY';seasonPanel.appendChild(historyTitle);
  const current=seasonState.standings[homeTeam.short]||{w:0,l:0};if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber)){const row=document.createElement('div');row.className='manager-profile-row';const strong=document.createElement('strong');strong.textContent='SEASON '+seasonState.seasonNumber+' · '+homeTeam.city+' '+homeTeam.name;row.append(strong,document.createTextNode('CURRENT SEASON · '+current.w+'–'+current.l));seasonPanel.appendChild(row);}managerCareer.history.forEach(entry=>{const row=document.createElement('div');row.className='manager-profile-row';const strong=document.createElement('strong');strong.textContent='SEASON '+entry.season+' · '+entry.city+' '+entry.name;const details=document.createElement('div');details.textContent='REGULAR SEASON '+entry.wins+'–'+entry.losses+' · '+entry.playoffResult;row.append(strong,details);if(entry.awards?.length){const honors=document.createElement('div');honors.className='manager-profile-muted';honors.style.color='#52677d';honors.style.marginTop='5px';honors.textContent='AWARDS: '+entry.awards.join(' · ');row.appendChild(honors);}seasonPanel.appendChild(row);});
  const milestonesTitle=document.createElement('h3');milestonesTitle.className='manager-profile-section';milestonesTitle.textContent='CAREER RECORDS & MILESTONES';seasonPanel.appendChild(milestonesTitle);
  const currentStanding=seasonState.standings[homeTeam.short]||{w:0,l:0};let best=managerCareer.history.reduce((top,e)=>!top||e.wins>top.wins?e:top,null);if(!best||currentStanding.w>best.wins)best={wins:currentStanding.w,city:homeTeam.city,name:homeTeam.name};const pctOf=e=>(e.wins+e.losses)?e.wins/(e.wins+e.losses):0;let bestPct=managerCareer.history.reduce((top,e)=>!top||pctOf(e)>pctOf(top)?e:top,null);const currentPct={wins:currentStanding.w,losses:currentStanding.l,city:homeTeam.city,name:homeTeam.name};if(!bestPct||pctOf(currentPct)>pctOf(bestPct))bestPct=currentPct;const runRank={'REGULAR SEASON':0,'PLAYOFFS':1,'EASTERN CHAMPION':2,'WESTERN CHAMPION':2,'LEAGUE CHAMPION':3};let bestRun=managerCareer.history.reduce((top,e)=>(!top||(runRank[e.playoffResult]||0)>(runRank[top.playoffResult]||0))?e:top,null);const currentRun=seasonState.champion===homeTeam.short?'LEAGUE CHAMPION':(seasonState.eastFinal?.winner===homeTeam.short?'EASTERN CHAMPION':seasonState.westFinal?.winner===homeTeam.short?'WESTERN CHAMPION':(seasonState.phase==='playoffs'&&seasonState.playoffSeeds&&Object.values(seasonState.playoffSeeds).some(list=>list.includes(homeTeam.short))?'PLAYOFFS':'REGULAR SEASON'));if(!bestRun||(runRank[currentRun]||0)>(runRank[bestRun.playoffResult]||0))bestRun={playoffResult:currentRun,city:homeTeam.city,name:homeTeam.name};const bestPctValue=bestPct?Math.round(pctOf(bestPct)*100)+'% · '+bestPct.city+' '+bestPct.name:'Not recorded yet';const bestRunValue=bestRun?bestRun.playoffResult+' · '+bestRun.city+' '+bestRun.name:'Not recorded yet';const milestoneRows=[['MOST WINS IN A SEASON',best?best.wins+' · '+best.city+' '+best.name:'Not recorded yet'],['BEST SEASON WIN PERCENTAGE',bestPctValue],['BEST PLAYOFF RUN',bestRunValue],['LONGEST WINNING STREAK',managerCareer.longestWinStreak+' games'],['CAREER WIN MILESTONES',managerCareer.regularWins+' regular-season wins']];milestoneRows.forEach(([label,value])=>{const row=document.createElement('div');row.className='manager-profile-row';const strong=document.createElement('strong');strong.textContent=label;row.append(strong,document.createTextNode(value));seasonPanel.appendChild(row);});
  const note=document.createElement('p');note.className='season-muted';note.textContent='Career totals follow you across seasons and teams. Your profile is included in your saved career.';seasonPanel.appendChild(note);
  }else if(seasonState.view==='career-stats'){
  const back=seasonButton('← MANAGER PROFILE',()=>openDashboardView('overview'));seasonPanel.appendChild(back);
  const title=document.createElement('h3');title.textContent='CAREER STATISTICS';seasonPanel.appendChild(title);
  const games=managerCareer.regularWins+managerCareer.regularLosses,pct=games?Math.round(managerCareer.regularWins/games*100):0;
  const statsGrid=document.createElement('div');statsGrid.className='manager-profile-grid';
  [[managerCareer.regularWins+'–'+managerCareer.regularLosses,'CAREER RECORD'],[pct+'%','WIN PERCENTAGE'],[managerCareer.championships,'CHAMPIONSHIPS'],[managerCareer.conferenceTitles,'CONFERENCE TITLES'],[managerCareer.playoffAppearances,'PLAYOFF APPEARANCES'],[managerCareer.playoffSeriesWins+'–'+managerCareer.playoffSeriesLosses,'PLAYOFF SERIES RECORD'],[managerCareer.longestWinStreak+' GAMES','LONGEST WIN STREAK'],[managerCareer.teamsManaged.length,'TEAMS MANAGED']].forEach(([v,l])=>{const card=document.createElement('div');card.className='manager-profile-stat';card.innerHTML='<b></b><small></small>';card.querySelector('b').textContent=v;card.querySelector('small').textContent=l;statsGrid.appendChild(card);});seasonPanel.appendChild(statsGrid);
  const addRows=(heading,rows)=>{const h=document.createElement('h3');h.className='manager-profile-section';h.textContent=heading;seasonPanel.appendChild(h);if(!rows.length){seasonPanel.appendChild(managerCard('NO RECORDS YET','Records will appear automatically as seasons are completed.'));return;}rows.forEach(([label,value,detail])=>{const row=document.createElement('div');row.className='manager-profile-row';const strong=document.createElement('strong');strong.textContent=label;row.append(strong,document.createTextNode(value+(detail?' · '+detail:'')));seasonPanel.appendChild(row);});};
  const seasons=managerCareer.history||[];const allSeasons=seasons.slice();if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber)){const st=seasonState.standings[homeTeam.short]||{w:0,l:0};allSeasons.push({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:st.w,losses:st.l,playoffResult:'IN PROGRESS'});}
  const bestWins=allSeasons.slice().sort((a,b)=>b.wins-a.wins)[0];const bestPct=allSeasons.slice().sort((a,b)=>(b.wins/(b.wins+b.losses||1))-(a.wins/(a.wins+a.losses||1)))[0];
  const runRank={'REGULAR SEASON':0,'PLAYOFFS':1,'EASTERN CHAMPION':2,'WESTERN CHAMPION':2,'LEAGUE CHAMPION':3};const bestRun=allSeasons.slice().sort((a,b)=>(runRank[b.playoffResult]||0)-(runRank[a.playoffResult]||0))[0];
  addRows('SEASON RECORDS',[[ 'MOST WINS',bestWins?bestWins.wins+' WINS':'—',bestWins?'Season '+bestWins.season+' · '+bestWins.city+' '+bestWins.name:'' ],['BEST WIN PERCENTAGE',bestPct?Math.round(bestPct.wins/(bestPct.wins+bestPct.losses||1)*100)+'%':'—',bestPct?'Season '+bestPct.season+' · '+bestPct.city+' '+bestPct.name:''],['LONGEST WINNING STREAK',managerCareer.longestWinStreak+' GAMES','Career best'],['BEST PLAYOFF RUN',bestRun?bestRun.playoffResult:'NOT RECORDED',bestRun?'Season '+bestRun.season+' · '+bestRun.city+' '+bestRun.name:'']])
  const teamRows=(managerCareer.teamsManaged||[]).map(code=>{const t=seasonTeamByCode[code];const rows=allSeasons.filter(e=>e.team===code);return [t?t.city+' '+t.name:code,rows.reduce((n,e)=>n+e.wins,0)+'–'+rows.reduce((n,e)=>n+e.losses,0),rows.length+' SEASONS · '+rows.filter(e=>e.champion).length+' TITLES'];});addRows('TEAM RECORDS',teamRows);
  addRows('PLAYOFF RECORDS',[[ 'PLAYOFF SERIES',managerCareer.playoffSeriesWins+'–'+managerCareer.playoffSeriesLosses,'Career record'],['PLAYOFF APPEARANCES',String(managerCareer.playoffAppearances),'Seasons'],['CHAMPIONSHIPS',String(managerCareer.championships),'League titles'],['CONFERENCE TITLES',String(managerCareer.conferenceTitles),'Conference titles']]);
  const playerRows=[];(managerCareer.playerSeasonHistory||[]).forEach(season=>season.players.filter(p=>p.gp>=10&&(managerCareer.teamsManaged||[]).includes(p.team)).forEach(p=>{const g=p.gp||1;playerRows.push({name:p.name,team:p.team,season:season.season,pts:p.pts/g,reb:p.reb/g,ast:p.ast/g,gp:p.gp});}));if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber))Object.entries(seasonState.playerStats||{}).forEach(([id,p])=>{if(p.gp>=10&&(managerCareer.teamsManaged||[]).includes(id.slice(0,id.lastIndexOf('-')))){const g=p.gp||1;playerRows.push({name:p.name,team:id.slice(0,id.lastIndexOf('-')),season:seasonState.seasonNumber,pts:p.pts/g,reb:p.reb/g,ast:p.ast/g,gp:p.gp});}});
  const leaders=(key,label,suffix)=>{const best=playerRows.slice().sort((a,b)=>b[key]-a[key])[0];return best?[label,(best[key].toFixed(1)+' '+suffix),best.name+' · Season '+best.season+' · '+(seasonTeamByCode[best.team]?.city||best.team)]:null;};
  const playerRecords=[leaders('pts','HIGHEST POINTS PER GAME','PPG'),leaders('reb','HIGHEST REBOUNDS PER GAME','RPG'),leaders('ast','HIGHEST ASSISTS PER GAME','APG')].filter(Boolean);addRows('PLAYER SEASON RECORDS',playerRecords);
  if(!playerRows.length)seasonPanel.appendChild(managerCard('PLAYER HISTORY NOT YET AVAILABLE','Player season averages will be archived from completed seasons going forward.'));
  else {const managedTeams=managerCareer.teamsManaged||[];const gameRows=[...(managerCareer.playerGameHistory||[]),...(seasonState.playerGameHistory||[])].filter(line=>managedTeams.includes(line.team));const gameLeaders=[['MOST POINTS IN ONE GAME','pts'],['MOST REBOUNDS IN ONE GAME','reb'],['MOST ASSISTS IN ONE GAME','ast']];gameLeaders.forEach(([label,key])=>{const best=gameRows.slice().sort((a,b)=>(b[key]||0)-(a[key]||0))[0];if(!best)return;const row=document.createElement('div');row.className='manager-profile-row';const team=seasonTeamByCode[best.team],opp=seasonTeamByCode[best.opponent];const strong=document.createElement('strong');strong.textContent=label+' · '+best[key];row.append(strong,document.createTextNode(best.name+' · Season '+best.season+', Game '+best.game+' · '+(team?team.city:best.team)+' vs '+(opp?opp.city:best.opponent)+' · '+best.score+'–'+best.opponentScore));seasonPanel.appendChild(row);});if(!gameRows.length)seasonPanel.appendChild(managerCard('SINGLE-GAME RECORDS','Game-by-game player records will appear after completed games are archived.'));}
  const awardCounts={};(managerCareer.awards||[]).forEach(a=>awardCounts[a.type]=(awardCounts[a.type]||0)+1);addRows('MANAGER AWARDS',Object.entries(awardCounts).map(([name,count])=>['🏆 '+name,count+'×','Career total']));
  const byPlayer={};(managerCareer.playerAwards||[]).filter(a=>(managerCareer.teamsManaged||[]).includes(a.team)).forEach(a=>{byPlayer[a.player]=byPlayer[a.player]||{};byPlayer[a.player][a.type]=(byPlayer[a.player][a.type]||0)+1;});const playerAwardRows=Object.entries(byPlayer).map(([player,counts])=>[player,Object.entries(counts).map(([type,count])=>((type==='MVP'?'🏆 ':type==='DEFENSIVE PLAYER OF THE YEAR'?'🛡️ ':'⭐ ')+count+'× '+type)).join(' · '),'Career totals']);addRows('PLAYER AWARDS',playerAwardRows);
 }else if(seasonState.view==='career-history'){
  const back=seasonButton('← MANAGER PROFILE',()=>openDashboardView('overview'));seasonPanel.appendChild(back);
  const title=document.createElement('h3');title.textContent='CAREER HISTORY';seasonPanel.appendChild(title);renderRetiredJerseyNumbers(seasonPanel);
  const history=(managerCareer.history||[]).slice();if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber)){const st=seasonState.standings[homeTeam.short]||{w:0,l:0};history.unshift({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:st.w,losses:st.l,playoffResult:'CURRENT SEASON'});}
  let priorTeam=null;history.forEach(entry=>{const card=document.createElement('section');card.className='manager-profile-row';const h=document.createElement('strong');h.textContent='🏀 SEASON '+entry.season+' · '+entry.city+' '+entry.name;card.appendChild(h);const detail=document.createElement('div');detail.textContent='REGULAR SEASON '+entry.wins+'–'+entry.losses+' · '+entry.playoffResult;card.appendChild(detail);if(entry.champion){const champ=document.createElement('div');champ.textContent='🏆 YOUR TEAM WON THE CHAMPIONSHIP';card.appendChild(champ);}else if(entry.championCity){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+entry.championCity+' '+entry.championName;card.appendChild(champ);}else if(entry.season<seasonState.seasonNumber){const oldChamp=(seasonState.championHistory||[]).find(c=>c.season===entry.season);if(oldChamp){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+oldChamp.city+' '+oldChamp.name;card.appendChild(champ);}}if(priorTeam&&priorTeam!==entry.team){const move=document.createElement('small');move.textContent='TEAM CHANGE: '+(seasonTeamByCode[entry.team]?.city||entry.city)+' · JOINED IN SEASON '+entry.season;card.appendChild(move);}priorTeam=entry.team;seasonPanel.appendChild(card);});
  const events=document.createElement('h3');events.className='manager-profile-section';events.textContent='CAREER MILESTONES';seasonPanel.appendChild(events);[['🏆 CHAMPIONSHIPS',managerCareer.championships],['🥇 CONFERENCE TITLES',managerCareer.conferenceTitles],['📈 CAREER WINS',managerCareer.regularWins],['🔥 LONGEST WINNING STREAK',managerCareer.longestWinStreak]].forEach(([label,value])=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent=label+' · '+value;seasonPanel.appendChild(row);});
}else if(seasonState.view==='roster'){
  const h=document.createElement('h3');h.textContent='TEAM ROSTER · '+homeTeam.roster.length+' PLAYERS';seasonPanel.appendChild(h);renderRetiredJerseyNumbers(seasonPanel);
  const note=document.createElement('p');note.className='season-muted';note.textContent='SELECT A PLAYER TO VIEW HIS COMPLETE PROFILE';seasonPanel.appendChild(note);
  const grid=document.createElement('div');grid.className='roster-grid';
  const starters=document.createElement('h3');starters.textContent='STARTING FIVE';seasonPanel.appendChild(starters);seasonPanel.appendChild(grid);
  const benchGrid=document.createElement('div');benchGrid.className='roster-grid';
  homeTeam.roster.forEach((name,i)=>{const player=home.concat(benchPlayers).find(p=>p.name===name);if(!player)return;
   const card=seasonButton('',()=>renderRosterProfile(player,i));card.className='roster-player-card rh-player-card';
   const title=document.createElement('strong');title.textContent=name;
   const meta=document.createElement('small');meta.textContent=(i<5?player.position:'RESERVE')+' · '+playerProfileOverall(player.stats)+' OVR';
   const middle=document.createElement('div');middle.className='rh-player-middle';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait(player,i);portrait.alt=name+' portrait';
   const stats=document.createElement('div');stats.className='rh-player-stats';const row=Object.values(seasonState.playerStats||{}).find(p=>p.name===name&&p.team===homeTeam.short);
   for(const [label,k] of [['PPG','pts'],['APG','ast'],['RPG','reb']]){const x=document.createElement('div');const b=document.createElement('b');b.textContent=row?.gp?((row[k]||0)/row.gp).toFixed(1):'—';const l=document.createElement('small');l.textContent=label;x.append(b,l);stats.appendChild(x);}
   middle.append(portrait,stats);const bottom=document.createElement('div');bottom.className='rh-player-bottom';const morale=Math.round(player.stats.morale??75),condition=Math.round(player.stats.condition??100);const mood=document.createElement('span');mood.textContent=(morale>=75?'☺':morale>=50?'☉':'☹')+' '+morale+'%';mood.title='Morale';const cond=document.createElement('span');cond.textContent=condition+'%';cond.title='Condition';bottom.append(mood,cond);
   const status=document.createElement('small');status.className='rh-player-status';status.textContent=rosterAvailabilityText(player)+injuryReturnLabel(player.stats)+(defaultContract(name,player.stats?.salary).years>0?contractExpiryLabel(name):'');card.append(title,meta,middle,bottom,status);appendEmergencyBadge(card,name);const expired=expiredContractBadge(name);if(expired)card.appendChild(expired);(i<5?grid:benchGrid).appendChild(card);
  });
  const label=document.createElement('h3');label.textContent='BENCH';seasonPanel.append(label,benchGrid);
  renderEmergencyRosterOffer();
  seasonPanel.appendChild(seasonButton('MANAGE SUBSTITUTIONS',()=>{seasonPanel.classList.remove('open');renderBenchPanel();benchPanel.classList.add('open');}));
 }else if(seasonState.view==='roster-stats'){
 const table=document.createElement('table');const header=document.createElement('tr');for(const title of ['PLAYER','OVR','PPG','APG','RPG','SPG','BPG']){const th=document.createElement('th');th.textContent=title;header.appendChild(th);}table.appendChild(header);for(const p of home.concat(benchPlayers)){const stats=Object.values(seasonState.playerStats||{}).find(r=>r.name===p.name&&r.team===homeTeam.short);const avg=k=>stats?.gp?((stats[k]||0)/stats.gp).toFixed(1):'—';const row=document.createElement('tr');for(const value of [p.name,playerOverall(p),avg('pts'),avg('ast'),avg('reb'),avg('stl'),avg('blk')]){const td=document.createElement('td');td.textContent=value;row.appendChild(td);}row.onclick=()=>renderRosterProfile(p,homeTeam.roster.indexOf(p.name));table.appendChild(row);}seasonPanel.appendChild(table);
 }else if(seasonState.view==='schedule'){
  renderScheduleCalendar();
 }else if(seasonState.view==='standings'){
   renderExpandedStandings();
}else if(seasonState.view==='stats'){
   const h=document.createElement('h3');h.textContent='TRADITIONAL PLAYER STATISTICS';seasonPanel.appendChild(h);const players=Object.values(seasonState.playerStats).filter(p=>p.gp).sort((a,b)=>b.pts-a.pts);const table=document.createElement('div');table.innerHTML='<table><thead><tr><th>PLAYER</th><th>TEAM</th><th>GP</th><th>MIN</th><th>PTS</th><th>OREB</th><th>DREB</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TOV</th><th>PF</th><th>FG%</th><th>3P%</th><th>FT%</th></tr></thead><tbody>'+players.map(p=>{const pct=(a,b)=>b?((a/b)*100).toFixed(1)+'%':'—';return '<tr><td>'+p.name+'</td><td>'+p.team+'</td><td>'+p.gp+'</td><td>'+p.min+'</td><td>'+p.pts+'</td><td>'+p.oreb+'</td><td>'+p.dreb+'</td><td>'+p.reb+'</td><td>'+p.ast+'</td><td>'+p.stl+'</td><td>'+p.blk+'</td><td>'+p.tov+'</td><td>'+p.pf+'</td><td>'+pct(p.fgm,p.fga)+'</td><td>'+pct(p.tpm,p.tpa)+'</td><td>'+pct(p.ftm,p.fta)+'</td></tr>';}).join('')+'</tbody></table>';seasonPanel.appendChild(table);const leaders=document.createElement('h3');leaders.textContent='LEAGUE LEADERS';seasonPanel.appendChild(leaders);const scheduled=seasonState.fixtures.length||19;seasonPanel.appendChild(managerCard('LEADER ELIGIBILITY','Minimum '+seasonLeaderMinimum(scheduled)+' appearances ('+scheduled+' scheduled games). Shooting percentages require at least one attempt.'));const nameCounts=new Map();for(const t of TEAMS)for(const name of t.roster)nameCounts.set(name,(nameCounts.get(name)||0)+1);const duplicateNames=new Set([...nameCounts].filter(([,n])=>n>1).map(([name])=>name));for(const {label,percent,leader} of seasonLeaderRows(combinedLeaderRows(players,duplicateNames),scheduled))seasonPanel.appendChild(managerCard(label,leader?leader.player.name+' · '+leader.player.team+' · '+leader.value.toFixed(1)+(percent?'%':'')+' · '+leader.player.gp+' GP':'No eligible player yet'));
}else if(seasonState.view==='freeagents'){
 seasonPanel.appendChild(managerCard('FREE AGENCY CLOSED','Use trades and the draft. Emergency 40 OVR players can be signed for $0 only when fewer than five healthy contracted players remain.'));
 seasonPanel.appendChild(seasonButton('ROSTER',()=>openDashboardView('roster')));
}else if(seasonState.view==='scouting'){
   const h=document.createElement('h3');h.textContent='LEAGUE SCOUTING & RECRUITMENT';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='Browse reserve players across the league. Scouting costs $50,000 per player and reveals overall, attributes and potential. Recruits sign for a fixed annual salary.';seasonPanel.appendChild(note);const teamSelect=managerSelect(TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name})));const teamBar=managerCard('SELECT A FRANCHISE','Choose a team to inspect its available reserve players.');teamBar.appendChild(teamSelect);seasonPanel.appendChild(teamBar);const list=document.createElement('div');const drawPlayers=()=>{list.replaceChildren();const team=seasonTeamByCode[teamSelect.value];if(!team)return;team.roster.slice(5).filter(n=>!isEmergencyReplacement(n)).forEach((name,i)=>{const profile=prospectProfile(team.short,name,i+5),scouted=managerData.scoutedPlayers[profile.key]?.scouted;const card=managerCard(name+' · '+team.city,scouted?'OVR '+profile.overall+' · SHO '+profile.shooting+' · FIN '+profile.finishing+' · STR '+profile.strength+' · POT '+profile.potential+' · $'+profile.salary.toLocaleString()+'/year':'UNSCOUTED · Scouting reveals ratings and potential.');if(scouted){const details=['age','height','passing','rebounding','defense','speed','vertical','threePoint','midrange','dribbling','stealing','blocking','freeThrow'].filter(k=>Number.isFinite(profile[k])).map(k=>k.toUpperCase()+' '+profile[k]);card.appendChild(managerCard('EXACT SCOUTING REPORT',details.join(' · ')));}if(!scouted){card.appendChild(seasonButton('SCOUT PLAYER · $50K',()=>{scoutProspect(team.short,name,i+5);renderSeasonPanel();},managerData.cash<50000));}else{const years=managerSelect([{value:'1',label:'1 year'},{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],'2');card.append('CONTRACT LENGTH',years);card.appendChild(seasonButton('MAKE RECRUITMENT OFFER',()=>{recruitProspect(team.short,name,i+5,years.value);renderSeasonPanel();},!tradingOpen()||homeTeam.roster.length>=rosterLimit()||team.roster.length<=5||capChargedPayroll()+profile.salary>(managerData.salaryCap||30000000)));}list.appendChild(card);});if(!team.roster.slice(5).some(n=>!isEmergencyReplacement(n)))list.appendChild(managerCard('NO AVAILABLE RESERVES','This franchise has no reserve players currently available.'));};teamSelect.addEventListener('change',drawPlayers);seasonPanel.appendChild(list);drawPlayers();
  }else if(seasonState.view==='contracts'){
  const h=document.createElement('h3');h.textContent='PLAYER CONTRACTS · $'+(managerData.salaryCap||30000000).toLocaleString()+' SALARY CAP';seasonPanel.appendChild(h);
  homeTeam.roster.forEach((name,i)=>{const p=activePlayerByName(name);const c=defaultContract(name,p?.stats?.salary);const row=managerCard('#'+(i+1)+' '+name,'$'+c.salary.toLocaleString()+' / season · '+c.years+' years remaining'+(contractExpired(name)?' · INELIGIBLE':i<5?' · STARTER':' · RESERVE'));if(isEmergencyReplacement(name)&&!canReleaseExpired(name)){row.appendChild(seasonButton('RELEASE EMERGENCY PLAYER',()=>{if(confirm('Release '+name+'?')){releaseReserve(name);renderSeasonPanel();}},!canReleaseEmergency(name)));}else if(i>=5||canReleaseExpired(name)){const duration=contractDurationSelect(c.years);duration.disabled=c.years>=4||isEmergencyReplacement(name);row.appendChild(duration);row.appendChild(seasonButton('EXTEND CONTRACT',()=>{renewPlayerContract(name,duration.value);renderSeasonPanel();},c.years>=4||isEmergencyReplacement(name)));row.appendChild(seasonButton(canReleaseExpired(name)?'RELEASE EXPIRED PLAYER':'RELEASE RESERVE',()=>{if(confirm('Release '+name+'?')){releaseReserve(name);renderSeasonPanel();}}));}else{const note=document.createElement('small');note.textContent='Starter contract · starters cannot be released here.';row.appendChild(note);}seasonPanel.appendChild(row);});
  renderEmergencyRosterOffer();const total=document.createElement('p');total.textContent='TOTAL TEAM PAYROLL: $'+teamPayroll().toLocaleString()+' per season';seasonPanel.appendChild(total);
 }else if(seasonState.view==='trades'){
   const h=document.createElement('h3');h.textContent='TRADE CENTER';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard(tradingOpen()?'TRADE WINDOW OPEN':'TRADE WINDOW CLOSED',seasonState.phase==='regular'&&tradingOpen()?'Deadline: after game '+tradeDeadlineRound()+' of '+(seasonState.fixtures?.length||19)+'. '+Math.max(0,tradeDeadlineRound()-seasonState.round)+' game(s) until the deadline.':tradingOpen()?'Offseason trading is open.':tradeWindowMessage()));seasonPanel.appendChild(managerCard('NEW TRADE','Sell one player for draft picks. One franchise generates a fair offer, including future picks when appropriate.'));
   renderDraftPickSaleCenter();
}else if(seasonState.view==='development'){
   renderSeasonOverallChanges();
   const h=document.createElement('h3');h.textContent='PLAYER DEVELOPMENT';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard('TEAM CHEMISTRY',Math.round(managerData.teamChemistry??50)+' / 100'));seasonPanel.appendChild(managerCard('TRAINING','Assign one training focus to each player. Attributes improve gradually during individual practice. There is no training currency.'));if(['draft','complete'].includes(seasonState.phase))seasonPanel.appendChild(managerCard('OFFSEASON TRAINING','Set individual priorities here before starting the next season. Each player receives one offseason training block. Unassigned players train their weakest core skill.'));
   const focusOptions=[{value:'shooting',label:'Shooting'},{value:'finishing',label:'Finishing'},{value:'passing',label:'Playmaking'},{value:'defense',label:'Defense'},{value:'rebounding',label:'Rebounding'},{value:'speed',label:'Speed'},{value:'strength',label:'Strength'},{value:'vertical',label:'Vertical jump'}];
   home.concat(benchPlayers).forEach(p=>{const current=seasonState.trainingAssignments?.[p.name]||'';const card=managerCard(p.name,'OVR '+playerOverall(p)+' · POTENTIAL '+fixedPlayerPotential(p.name,p.stats)+' · '+(p.stats.injuryDaysRemaining>0?'INJURED':'AVAILABLE')+' · ACTIVE FOCUS: '+(current||'NONE'));const focus=managerSelect(focusOptions,current||'shooting');card.appendChild(focus);card.appendChild(seasonButton('ASSIGN TRAINING',()=>{trainFranchisePlayer(p.name,focus.value);renderSeasonPanel();},p.stats.injuryDaysRemaining>0&&!['draft','complete'].includes(seasonState.phase)));if(current)card.appendChild(seasonButton('REMOVE TRAINING',()=>{delete seasonState.trainingAssignments[p.name];renderSeasonPanel();}));seasonPanel.appendChild(card);});if(['draft','complete'].includes(seasonState.phase))homeTeam.roster.filter(name=>!activePlayerByName(name)).forEach(name=>{const p=leaguePlayerProfile(name,homeTeam.roster.indexOf(name)),current=seasonState.trainingAssignments?.[name];const card=managerCard(name,'ROOKIE · POTENTIAL '+fixedPlayerPotential(name,p)+' · ACTIVE FOCUS: '+(current||'NONE'));const focus=managerSelect(focusOptions,current||'shooting');card.appendChild(focus);card.appendChild(seasonButton('ASSIGN TRAINING',()=>{trainFranchisePlayer(name,focus.value);renderSeasonPanel();}));seasonPanel.appendChild(card);});
 seasonPanel.appendChild(seasonButton('PRACTICE',()=>openDashboardView('practice')));
}else if(seasonState.view==='staff'){
   const h=document.createElement('h3');h.textContent='TEAM STAFF';seasonPanel.appendChild(h);const roles=[['headCoach','BASKETBALL COACH',['Player Development','Tactical Knowledge','Experience']],['trainer','ATHLETIC TRAINER',['Fitness','Injury Prevention','Recovery']]];
   roles.forEach(([key,label,attrs])=>{const person=coaching[key];if(!Number.isFinite(person.contractYears))person.contractYears=2;if(!Number.isFinite(person.level))person.level=1;if(!Number.isFinite(person.age))person.age=key==='headCoach'?45:39;const rating=Math.max(1,Math.min(100,person.level*18+12));const card=managerCard(label,person.name+' · AGE '+person.age+' · '+(person.vacant?'VACANT':'ACTIVE')+' · OVERALL '+rating+' · $'+person.salary.toLocaleString()+'/year · '+person.contractYears+' years remaining · EXPIRES S'+(seasonState.seasonNumber+person.contractYears));attrs.forEach((a,i)=>{const line=document.createElement('p');line.textContent=a.toUpperCase()+' · '+Math.max(1,Math.min(100,rating+(i-1)*5))+'/100';card.appendChild(line);});card.appendChild(seasonButton('EXTEND CONTRACT',()=>{person.contractYears++;seasonState.lastResult=label+' contract extended.';renderSeasonPanel();},person.vacant));card.appendChild(seasonButton('HIRE REPLACEMENT',()=>{if(capChargedPayroll()-person.salary+(key==='headCoach'?1250000:425000)>(managerData.salaryCap||30000000)){seasonState.lastResult='Staff hire exceeds salary cap.';renderSeasonPanel();return;}if(key==='headCoach')managerData.headCoachRevision=(managerData.headCoachRevision||0)+1;person.name=key==='headCoach'?'New Basketball Coach':'New Athletic Trainer';person.vacant=false;person.level=1;person.salary=key==='headCoach'?1250000:425000;person.contractYears=2;seasonState.lastResult=label+' replacement hired.';renderSeasonPanel();}));card.appendChild(seasonButton('DISMISS',()=>{if(key==='headCoach')managerData.headCoachRevision=(managerData.headCoachRevision||0)+1;person.name='Vacant';person.vacant=true;person.salary=0;person.contractYears=0;seasonState.lastResult=label+' position is now vacant.';renderSeasonPanel();},person.vacant));seasonPanel.appendChild(card);});
}else if(seasonState.view==='finances'){
   const h=document.createElement('h3');h.textContent='TEAM FINANCES';seasonPanel.appendChild(h);const playerPayroll=homeTeam.roster.reduce((sum,n)=>sum+playerSalary(n),0),staffPayroll=coaching.headCoach.salary+coaching.trainer.salary,total=playerPayroll+staffPayroll,available=(managerData.salaryCap||30000000)-capChargedPayroll();
   const stats=document.createElement('div');stats.className='manager-hero';[['AVAILABLE BUDGET','$'+managerData.cash.toLocaleString()],['ANNUAL TEAM PAYROLL','$'+total.toLocaleString()],['PLAYER PAYROLL','$'+playerPayroll.toLocaleString()],['STAFF PAYROLL','$'+staffPayroll.toLocaleString()],['EMERGENCY CAP EXCEPTION','$'+emergencySalaryException().toLocaleString()],['REMAINING SALARY CAP','$'+available.toLocaleString()]].forEach(([label,value])=>{const card=document.createElement('div');card.className='manager-stat';card.textContent=label;const b=document.createElement('b');b.textContent=value;card.appendChild(b);stats.appendChild(card);});seasonPanel.appendChild(stats);
   seasonPanel.appendChild(managerCard('COACHING CREDITS',String(managerData.coachingCredentials||0)+' · 5 credits increase the spending budget and salary cap by $1,000,000. No ticket, merchandise or sponsorship income. Fan support does not affect finances.'));
   seasonPanel.appendChild(seasonButton('UPGRADE BUDGET · 5 CREDITS',()=>{if((managerData.coachingCredentials||0)<5)return;managerData.coachingCredentials-=5;managerData.cash+=1000000;managerData.salaryCap=(managerData.salaryCap||30000000)+1000000;managerData.transactions.unshift({day:coaching.day,label:'Budget upgrade',amount:1000000});saveCareer();renderSeasonPanel();},(managerData.coachingCredentials||0)<5));
   const payroll=document.createElement('h3');payroll.textContent='PLAYER PAYROLL';seasonPanel.appendChild(payroll);homeTeam.roster.forEach(n=>seasonPanel.appendChild(managerCard(n,'$'+playerSalary(n).toLocaleString()+' per year')));const staff=document.createElement('h3');staff.textContent='STAFF PAYROLL';seasonPanel.appendChild(staff);seasonPanel.appendChild(managerCard('BASKETBALL COACH','$'+coaching.headCoach.salary.toLocaleString()+' per year'));seasonPanel.appendChild(managerCard('ATHLETIC TRAINER','$'+coaching.trainer.salary.toLocaleString()+' per year'));const history=document.createElement('h3');history.textContent='FINANCIAL HISTORY';seasonPanel.appendChild(history);managerData.transactions.slice(0,12).forEach(t=>seasonPanel.appendChild(managerCard('DAY '+t.day+' · '+t.label,(t.amount<0?'-':'+')+'$'+Math.abs(t.amount).toLocaleString())));if(!managerData.transactions.length)seasonPanel.appendChild(managerCard('NO FINANCIAL HISTORY','Transactions will appear here as your season progresses.'));
}else if(seasonState.view==='playoffs'){
   const h=document.createElement('h3');h.textContent='PLAYOFF BRACKET · TOP FOUR PER CONFERENCE';seasonPanel.appendChild(h);
   seasonPanel.appendChild(managerCard('POSTSEASON FORMAT','First Round: one game. Conference Finals: best of three. Championship Finals: best of three. Maximum: 7 games per championship team.'));
   renderVisualPlayoffBracket();renderPlayoffOpponentPreview();renderPlayoffEliminationSummary();
   if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase)){seasonPanel.appendChild(seasonButton('PLAY GAME',()=>choosePlayoffGame(true)));seasonPanel.appendChild(seasonButton('SIMULATE GAME',()=>choosePlayoffGame(false)));}
   if(seasonState.champion)seasonPanel.appendChild(managerCard('LEAGUE CHAMPION',seasonTeamByCode[seasonState.champion].city+' '+seasonTeamByCode[seasonState.champion].name));
}else if(seasonState.view==='settings'){
  seasonActionBar.classList.remove("visible");
  const h=document.createElement('h3');h.textContent='GAME SETTINGS';seasonPanel.appendChild(h);
  if(careerStarted){seasonPanel.appendChild(seasonButton('MANAGE CAREERS',()=>openDashboardView('career-slots'),false,true));if(!managerCareer.retired)seasonPanel.appendChild(seasonButton('INTERACTIVE TUTORIAL',()=>openDashboardView('tutorial')));}
  const matchCard=managerCard('MATCH SETTINGS','Choose how long each of the four quarters lasts. Changes apply to your next game.');const quarterLabel=document.createElement('label');quarterLabel.textContent='QUARTER LENGTH';quarterLabel.style.display='block';quarterLabel.style.fontWeight='900';quarterLabel.style.marginTop='8px';const quarterSelect=managerSelect([2,3,4,5].map(v=>({value:String(v),label:v+' minutes'})),String(gameSettings.quarterLength));quarterSelect.setAttribute('aria-label','Quarter length');quarterSelect.addEventListener('change',()=>{gameSettings.quarterLength=Number(quarterSelect.value);saveGameSettings();});const difficultyLabel=document.createElement('label');difficultyLabel.textContent='DIFFICULTY';difficultyLabel.style.display='block';difficultyLabel.style.marginTop='12px';const difficultySelect=managerSelect(['easy','normal','hard'].map(v=>({value:v,label:v[0].toUpperCase()+v.slice(1)})),gameSettings.difficulty);difficultySelect.setAttribute('aria-label','Difficulty');difficultySelect.addEventListener('change',()=>{gameSettings.difficulty=difficultySelect.value;saveGameSettings();});matchCard.append(quarterLabel,quarterSelect,difficultyLabel,difficultySelect);const adaptive=document.createElement('label');const check=document.createElement('input');check.type='checkbox';check.checked=gameSettings.adaptiveDifficulty;check.onchange=()=>{gameSettings.adaptiveDifficulty=check.checked;saveGameSettings();};adaptive.append(check,document.createTextNode(' Adaptive difficulty (adjusts between games)'));matchCard.appendChild(adaptive);const access=managerCard('ACCESSIBILITY','Blue/orange teams with outlined symbols. Motion effects do not change controls or timing.');const cb=document.createElement('input');cb.type='checkbox';cb.checked=gameSettings.colorblind;cb.onchange=()=>{gameSettings.colorblind=cb.checked;saveGameSettings();};const label=document.createElement('label');label.append(cb,document.createTextNode(' Colorblind-friendly mode'));access.appendChild(label);const motionLabel=document.createElement('label');motionLabel.textContent='Motion effects';motionLabel.style.display='block';const motionSelect=managerSelect([{value:'system',label:'System setting'},{value:'reduced',label:'Reduced motion'},{value:'full',label:'Full motion'}],gameSettings.motionPreference);motionSelect.setAttribute('aria-label','Motion effects');motionSelect.addEventListener('change',()=>{gameSettings.motionPreference=motionSelect.value;saveGameSettings();});motionLabel.appendChild(motionSelect);access.appendChild(motionLabel);seasonPanel.append(matchCard,access);
  const audioCard=managerCard('AUDIO SETTINGS','Adjust music and sound effects independently. Championship victory audio and crowd cheers use the sound effects volume. Set either slider to 0 to mute it.');
  const addVolumeControl=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const line=document.createElement('div');line.style.display='flex';line.style.justifyContent='space-between';line.style.alignItems='center';line.style.gap='8px';const name=document.createElement('label');name.textContent=label;name.style.fontWeight='900';const value=document.createElement('strong');value.textContent=gameSettings[key]+'%';line.append(name,value);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(gameSettings[key]);slider.style.width='100%';slider.setAttribute('aria-label',label);slider.addEventListener('input',()=>{gameSettings[key]=Number(slider.value);value.textContent=slider.value+'%';saveGameSettings();applyAudioSettings();if(key==='musicVolume'&&running&&gameSettings.musicVolume>0)startMusic();});wrap.append(line,slider);audioCard.appendChild(wrap);};
  addVolumeControl('MUSIC VOLUME','musicVolume');addVolumeControl('SOUND EFFECTS VOLUME','sfxVolume');seasonPanel.appendChild(audioCard);
  const controlCard=managerCard('TOUCH CONTROLS','Choose which side of the screen the joystick and action buttons use. Changes apply immediately in gameplay.');
  const addSideSelect=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const name=document.createElement('label');name.textContent=label;name.style.display='block';name.style.fontWeight='900';name.style.marginBottom='6px';const select=document.createElement('select');select.style.width='100%';select.style.padding='10px';select.style.borderRadius='6px';[['left','Bottom left'],['right','Bottom right']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o);});select.value=gameSettings[key];select.addEventListener('change',()=>{gameSettings[key]=select.value;saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);updateControlPreview();});const reset=document.createElement('button');reset.textContent='RESET '+label;reset.onclick=()=>{resetControlLayout(key);renderSeasonPanel();};wrap.append(name,select,reset);controlCard.appendChild(wrap);};
  addSideSelect('JOYSTICK POSITION','joystickSide');addSideSelect('ACTION BUTTONS POSITION','actionSide');
  const buttonEditor=document.createElement('section');const buttonHeading=document.createElement('h3');buttonHeading.textContent='INDIVIDUAL ACTION BUTTON POSITIONS';buttonEditor.append(buttonHeading);
  const buttonHint=document.createElement('p');buttonHint.textContent='Set custom horizontal and vertical positions for each action button. Default keeps it in the action group.';buttonEditor.append(buttonHint);
  for(const key of ['dribble','shoot','pass','switch']){
    const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:10px 0';const name=document.createElement('strong');name.textContent=key.toUpperCase();const custom=document.createElement('input');custom.type='checkbox';custom.checked=!!gameSettings.buttonPositions?.[key];const checkLabel=document.createElement('label');checkLabel.append(custom,' Custom position');row.append(name,checkLabel);
    const x=document.createElement('input'),y=document.createElement('input');for(const [el,min,max,value,label] of [[x,5,95,gameSettings.buttonPositions?.[key]?.x??75,'Horizontal %'],[y,10,90,gameSettings.buttonPositions?.[key]?.y??80,'Vertical %']]){el.type='range';el.min=min;el.max=max;el.value=value;el.setAttribute('aria-label',key+' '+label);const lab=document.createElement('label');const caption=document.createElement('span');caption.textContent=label+' '+el.value;el.addEventListener('input',()=>{caption.textContent=label+' '+el.value;});lab.append(caption,el);row.append(lab);}
    function sync(){x.disabled=y.disabled=!custom.checked;gameSettings.buttonPositions=normalizeButtonPositions(gameSettings.buttonPositions);if(custom.checked)gameSettings.buttonPositions[key]={x:Number(x.value),y:Number(y.value)};else delete gameSettings.buttonPositions[key];saveGameSettings();controls.setButtonPositions(gameSettings.buttonPositions);}
    x.disabled=y.disabled=!custom.checked;custom.onchange=sync;x.onchange=sync;y.onchange=sync;const reset=document.createElement('button');reset.textContent='RESET '+key.toUpperCase();reset.onclick=()=>{resetControlLayout(key);renderSeasonPanel();};row.appendChild(reset);buttonEditor.append(row);
  }
  const resetButtons=document.createElement('button');resetButtons.textContent='RESET ENTIRE CONTROL LAYOUT';resetButtons.onclick=()=>{resetControlLayout();renderSeasonPanel();};buttonEditor.append(resetButtons);if(!realMenuDOM())controlCard.appendChild(buttonEditor);
  const preview=document.createElement('div');preview.className='control-layout-preview';preview.innerHTML='<span>JOYSTICK</span><span>SHOOT · PASS · SWITCH</span>';const updateControlPreview=()=>{const same=gameSettings.joystickSide===gameSettings.actionSide;preview.style.flexDirection=same?'column':'row';preview.style.alignItems=same?(gameSettings.joystickSide==='left'?'flex-start':'flex-end'):'center';preview.style.justifyContent=same?'center':'space-between';preview.firstElementChild.style.order=gameSettings.joystickSide==='left'?0:2;preview.lastElementChild.style.order=gameSettings.actionSide==='left'?0:2;};updateControlPreview();controlCard.appendChild(preview);seasonPanel.appendChild(controlCard);
  if(realMenuDOM()){
   seasonPanel.appendChild(buttonHeading);seasonPanel.appendChild(buttonHint);
   Array.from(buttonEditor.children).forEach(row=>{row.classList.add('rh-control-edit');seasonPanel.appendChild(row);});
  }
  }else if(seasonState.view==='career-slots'){
   seasonActionBar.classList.remove('visible');
   seasonPanel.appendChild(managerCard('CAREER MANAGEMENT','Switch or start a separate career. Your current career is saved before switching.'));
   renderCareerSlots(seasonPanel);
  }else if(seasonState.view==='hall'){
  renderHallOfFame();
  }else if(seasonState.view==='draft'){
   const h=document.createElement('h3');h.textContent='ROOKIE DRAFT · DRAFT BOARD';seasonPanel.appendChild(h);renderDraftCompletion();renderDraftOwnership();
   if(!seasonState.draft.length)seasonPanel.appendChild(managerCard('PROSPECTS NOT OPEN','The prospect selection board becomes available after the Championship Finals. Projected order and pick ownership are available above.'));
   else {
    if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=3;
    seasonPanel.appendChild(managerCard('SCOUTING OPPORTUNITIES',seasonState.scoutingRemaining+' of '+seasonState.scoutingLimit+' scouting opportunities remaining. Scouting reveals potential, not guaranteed future performance.'));
    const slot=currentDraftSlot();if(seasonState.phase==='draft'&&slot){seasonPanel.appendChild(managerCard('ON THE CLOCK · PICK '+(seasonState.draftPick+1),'ROUND '+(slot.round||1)+' · '+slot.team+' · '+(slot.team===homeTeam.short?'YOUR TURN':'CPU TURN')));seasonPanel.appendChild(managerCard('YOUR UPCOMING PICKS',seasonState.draft.map((p,i)=>({p,i})).filter(x=>x.i>=seasonState.draftPick&&x.p.team===homeTeam.short).map(x=>'#'+(x.i+1)).join(', ')||'None'));seasonPanel.appendChild(seasonButton('NEXT PICK',()=>{advanceDraft();renderSeasonPanel();},slot.team===homeTeam.short));seasonPanel.appendChild(seasonButton('SKIP TO YOUR PICK',()=>{advanceDraft(true);renderSeasonPanel();},slot.team===homeTeam.short));if(slot.team===homeTeam.short&&!canAffordDraft(homeTeam,slot)){seasonPanel.appendChild(managerCard('DRAFT BLOCKED','Free cap space or a roster slot, or pass this pick.'));seasonPanel.appendChild(seasonButton('PASS PICK',()=>{passDraftSlot();renderSeasonPanel();}));}}
    const draftedCount=seasonState.draft.filter(p=>p.selected).length;seasonPanel.appendChild(seasonButton((seasonState.showDraftedProspects?'HIDE':'SHOW')+' DRAFTED PROSPECTS · '+draftedCount,()=>{seasonState.showDraftedProspects=!seasonState.showDraftedProspects;renderSeasonPanel();}));
    renderDraftSort();
    const board=document.createElement('div');board.className='rh-draft-grid';visibleDraftProspects().forEach(({p,i})=>{const card=seasonButton('',()=>openDraftProspectProfile(p,i));card.className='rh-player-card rh-draft-card';const name=document.createElement('strong');name.textContent=p.name;const meta=document.createElement('small');meta.textContent=p.position+' · Age '+p.age+(p.selected?' · DRAFTED':'');const middle=document.createElement('div');middle.className='rh-player-middle';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait({name:p.name,stats:p},i);portrait.alt=p.name+' portrait';const stats=document.createElement('div');stats.className='rh-player-stats';for(const [label,value] of draftCategoryRatings(p)){const row=document.createElement('div');const b=document.createElement('b');b.textContent=value;const l=document.createElement('small');l.textContent=label;row.append(b,l);stats.appendChild(row);}middle.append(portrait,stats);const potential=document.createElement('small');potential.textContent='POTENTIAL · '+(p.scouted?p.potential:'???');card.append(name,meta,middle,potential);board.appendChild(card);});seasonPanel.appendChild(board);
    renderDraftComparison();

    if(seasonState.phase==='complete')seasonPanel.appendChild(seasonButton('START NEXT SEASON ▶',()=>startNextSeason()));
   }
  }
  const footer=document.createElement('div');footer.className='manager-actions';footer.appendChild(seasonButton('BACK TO DASHBOARD',()=>openDashboardView('dashboard')));seasonPanel.appendChild(footer);
  updateNextActionButton();
  saveCareer();
}
initSeasonStats();buildSeasonSchedule();
seasonToggle.addEventListener('click',()=>{renderSeasonPanel();seasonPanel.classList.add('open');});

function resetSeasonForNewCareer(){delete managerData.lastDraftOfferKey;delete managerData.dismissedDraftOfferKey;delete managerData.trophyCelebrationKey;managerData.tacticalPresets=[null,null,null];managerData.playoffGameArchive=[];delete seasonState.contractsSettledSeason;managerData.individualPlayProficiency={};delete managerCareer.retired;managerData.managerOffers=[];managerData.jobOfferSeason=null;managerData.pendingManagerTeam=null;managerData.franchiseStaff={};managerData.franchiseBudgets={};managerData.positionTraining={};managerData.teamCaptains={};managerData.acquiredPicks=[];managerData.tradeUntouchables={players:[],picks:[]};managerData.tradeRequests=[];managerData.incomingTradeOffers=[];managerData.lastTradeInboxDay=null;managerData.developmentTracking={};managerData.adaptiveResults=[];managerData.tutorialCompleted=[];delete seasonState.lastMatchBox;managerData.fanExpectations=null;managerData.fanSeasonResults={};managerData.franchiseTenureStarts=Object.fromEntries(TEAMS.flatMap(t=>t.roster.map(name=>[name,{team:t.short,season:1}])));managerData.draftOrigins={};managerData.recentDraftSummary={};managerData.undraftedOrigins={};managerData.draftPlayerAcquisitions=[];managerData.fanTradeImpact={};managerData.tradeAcquisitions={};managerData.chemistryBaseline=null;managerData.chemistryProcessed=0;managerData.lastChemistryReport={};managerData.opponentTeamChemistry={};managerData.headCoachRevision=0;managerData.teamChemistry=50;managerData.playExecution=50;managerData.offseasonTrainingProcessed=0;managerData.offseasonTrainingHistory=[];managerData.fixedPlayerPotentials={};managerData.aiDevelopmentLedger={};managerData.aiDevelopmentHistory=[];managerData.aiDevelopmentProcessed=0;managerData.aiTradeProcessed=0;managerData.aiTradeHistory=[];managerData.opponentFranchiseStrategies={};managerData.leaguePlayerProfiles={};managerData.opponentFreeAgents=[];managerData.rosterMarketProcessed=0;managerData.opponentCoachAssignments={};managerData.opponentCoachCareers={};managerData.opponentCoachNews=[];managerData.nextOpponentCoachId=0;managerData.coachMarketProcessed=0;Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,showDraftedProspects:false,draftSort:'original',scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;Object.assign(coaching,{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000},day:1,gamesCompleted:0});initSeasonStats();buildSeasonSchedule();}
function applyOffseasonTraining(){
 const season=seasonState.seasonNumber;
 if(managerData.offseasonTrainingProcessed===season)return;
 const keys=['shooting','finishing','strength','defense','passing','rebounding'];
 const options=[...keys,'speed','vertical'];
 const history=managerData.offseasonTrainingHistory||(managerData.offseasonTrainingHistory=[]);
 const ageFactor=age=>age<=22?1.15:age<=25?1:age<=28?.65:age<=31?.3:.12;
 const weakest=(p,list)=>list.reduce((best,k)=>(p[k]??70)<(p[best]??70)?k:best,list[0]);
 const existing=new Map(home.concat(benchPlayers).map(p=>[p.name,p.stats]));
 if(homeTeam.roster.some(name=>!existing.has(name))){
  rebuildTeams();
  home.concat(benchPlayers).forEach(p=>{
   if(existing.has(p.name)){p.stats=existing.get(p.name);return;}
   const profile=leaguePlayerProfile(p.name,homeTeam.roster.indexOf(p.name));
   initializeDraftedStats(p,profile);
   p.stats.potentialRating=fixedPlayerPotential(p.name,profile);
   p.stats.salary=managerData.contracts[p.name]?.salary??p.stats.salary;
  });
 }
 for(const player of home.concat(benchPlayers)){
  if(!homeTeam.roster.includes(player.name)||isEmergencyReplacement(player.name))continue;
  const p=player.stats,age=managerData.playerAges?.[player.name]??p.age??25;
  trainPlayerPosition(player,35);const focus=seasonState.trainingAssignments?.[player.name]||weakest(p,keys);
  if(!options.includes(focus))continue;
  const ceiling=fixedPlayerPotential(player.name,p),headroom=Math.max(0,ceiling-keys.reduce((s,k)=>s+(p[k]??70),0)/6);
  const health=p.injuryDaysRemaining>0?.5:1;
  const quality=coaching.headCoach.vacant?.65:.85+.1*(coaching.headCoach.level||1);
  const amount=Math.min(2.5,headroom*.35)*ageFactor(age)*quality*health;
  const before=p[focus]??70;
  p[focus]=before;
  improveHomeAttribute(player,focus,amount);
  if(keys.includes(focus))p[focus]=Math.min(p[focus],before+headroom*6);
  history.push({season,team:homeTeam.short,name:player.name,focus,gain:p[focus]-before});
 }
 for(const team of TEAMS.filter(t=>t!==homeTeam)){
  const coach=opponentCoach(team),quality=.8+coach.adaptability*.25;
  team.roster.forEach((name,i)=>{
   if(isEmergencyReplacement(name))return;
   const p=leaguePlayerProfile(name,i),age=managerData.playerAges?.[name]??p.age??25;
   const emphasis=coach.perimeter>coach.post?['shooting','passing','speed']:['finishing','strength','rebounding'];
   const focus=weakest(p,coach.defense>5?['defense',...emphasis]:[...emphasis,'defense']);
   const ceiling=fixedPlayerPotential(name,p),headroom=Math.max(0,ceiling-keys.reduce((s,k)=>s+(p[k]??70),0)/6);
   const before=p[focus]??70,health=p.developmentRecoveryGames>0?.5:1;
   const gain=Math.min(2.5,headroom*.35)*ageFactor(age)*quality*health;
   p[focus]=Math.min(99,before+gain);
   p.overall=Math.round(keys.reduce((s,k)=>s+(p[k]??70),0)/6);
   history.push({season,team:team.short,name,focus,gain:p[focus]-before});
  });
 }
 managerData.offseasonTrainingHistory=history.slice(-2000);
 managerData.offseasonTrainingProcessed=season;
}
function offseasonMorale(value){return clamp((clamp(Number.isFinite(value)?value:75,0,100)+75)/2,0,100);}
function franchiseChemistry(team){
 if(team===homeTeam)return clamp(managerData.teamChemistry??50,0,100);
 const values=managerData.opponentTeamChemistry||(managerData.opponentTeamChemistry={});
 if(!Number.isFinite(values[team.short])){
  let seed=0;for(const c of String(team.short))seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  values[team.short]=clamp(team.chemistry??(50+seed%41),0,100);
 }
 return values[team.short];
}
function chemistryCoachId(team){return team===homeTeam?'user-'+(managerData.headCoachRevision||0)+'-'+(coaching.headCoach.vacant?'vacant':coaching.headCoach.name):opponentCoach(team).id;}
function captureOffseasonChemistryBaseline(){
 if(managerData.chemistryBaseline?.season===seasonState.seasonNumber)return;
 managerData.chemistryBaseline={season:seasonState.seasonNumber,teams:Object.fromEntries(TEAMS.map(t=>[t.short,{starters:t.roster.slice(0,5),reserves:t.roster.slice(5),coach:chemistryCoachId(t)}]))};
}
function applyOffseasonChemistry(){
 const baseline=managerData.chemistryBaseline,season=seasonState.seasonNumber;
 if(!baseline||baseline.season!==season||managerData.chemistryProcessed===season)return;
 const values=managerData.opponentTeamChemistry||(managerData.opponentTeamChemistry={}),report={};
 for(const t of TEAMS){
  const before=baseline.teams[t.short];if(!before)continue;
  const starters=before.starters.filter(name=>!t.roster.includes(name)).length,reserves=before.reserves.filter(name=>!t.roster.includes(name)).length;
  const coachChanged=before.coach!==chemistryCoachId(t);
  const penalty=rosterChemistryPenalty([...before.starters,...before.reserves],t.roster)+(coachChanged?10:0);
  const old=franchiseChemistry(t),next=clamp(old-penalty,0,100);
  if(t===homeTeam){managerData.teamChemistry=next;managerData.playExecution=clamp((managerData.playExecution??50)-penalty,0,100);}
  else values[t.short]=next;
  report[t.short]={before:old,after:next,starters,reserves,coachChanged,penalty};
 }
 managerData.lastChemistryReport=report;managerData.chemistryProcessed=season;
}
function applyOffseasonRecovery(){
 const recoveryDays=30;
 const carried=[];
 for(const player of home.concat(benchPlayers)){
  const a=player.stats;
  a.stamina=100;a.condition=100;a.morale=offseasonMorale(a.morale);
  a.injuryDaysRemaining=Math.max(0,(a.injuryDaysRemaining||0)-recoveryDays);
  if(!a.injuryDaysRemaining)a.injury=null;
  else carried.push({type:'injury',player:player.name,injury:a.injury,day:1,season:seasonState.seasonNumber+1,carriedOver:true});
 }
 for(const team of TEAMS.filter(t=>t!==homeTeam))team.roster.forEach((name,i)=>{
  const p=leaguePlayerProfile(name,i);p.stamina=100;p.condition=100;p.morale=offseasonMorale(p.morale);p.simFatigue=0;p.simFatigueDay=null;
  p.developmentRecoveryGames=Math.max(0,(p.developmentRecoveryGames||0)-15);
  p.injuryDaysRemaining=Math.max(0,(p.injuryDaysRemaining||0)-recoveryDays);
  if(!p.injuryDaysRemaining)p.injury=null;
 });
 return carried;
}
function emergencyReplacementCount(roster,statsByName,recoveryDays=0){
 return Math.max(0,5-roster.filter(name=>(statsByName.get(name)?.injuryDaysRemaining||0)<=recoveryDays).length);
}
function emergencyReplacementStats(index){
 const stats=createPlayerStats(index%5);
 for(const key of trainingSummaryAttributes)stats[key]=40;
 return {...stats,age:24,stamina:100,condition:100,salary:0,potential:1,potentialRating:40,naturalPosition:positions[index%5]};
}
// Convert active replacements in legacy saves without changing contract duration,
 // injuries, condition, stamina, position or historical game records.
function normalizeEmergencyReplacements(){
 for(const team of TEAMS)for(const name of team.roster){
  if(!isEmergencyReplacement(name))continue;
  const contract=managerData.contracts[name]||{years:1,bonus:0};contract.salary=0;contract.bonus=0;managerData.contracts[name]=contract;
  const profile=leaguePlayerProfile(name,team.roster.indexOf(name));
  for(const key of trainingSummaryAttributes)profile[key]=40;
  Object.assign(profile,{overall:40,potential:40,potentialRating:40,salary:0,emergencyReplacement:true});
  (managerData.fixedPlayerPotentials||(managerData.fixedPlayerPotentials={}))[name]=40;
  const position=managerData.positionTraining?.[name];if(position){position.progress={};position.focus=null;}
 }
 for(const p of home.concat(benchPlayers,away,opponentBench)){
  if(!isEmergencyReplacement(p.name))continue;
  for(const key of trainingSummaryAttributes)p.stats[key]=40;
  Object.assign(p.stats,{salary:0,potential:1,potentialRating:40,xp:0,xpLevel:1});
 }
}
function emergencyRosterPlan(recoveryDays=0){
 const roster=homeTeam.roster,stats=new Map(home.concat(benchPlayers).filter(p=>p.name).map(p=>[p.name,p.stats]));
 const contracted=roster.filter(n=>!contractExpired(n)),needed=emergencyReplacementCount(contracted,stats,recoveryDays);
 const signable=Math.min(needed,Math.max(0,rosterLimit()-roster.length));
 const eligible=careerStarted&&!running&&!practiceMode&&!managerCareer.retired&&signable>0;
 return {needed,signable,eligible};
}
function renderEmergencyRosterOffer(container=seasonPanel){
 const plan=emergencyRosterPlan();if(!plan.needed||running||practiceMode||managerCareer.retired)return;
 const card=managerCard('EMERGENCY REPLACEMENTS',plan.needed+' minimum-rated player'+(plan.needed===1?'':'s')+' needed · 40 OVR · $0 salary for one season. '+(plan.eligible?'Choose a position for each of '+plan.signable+' available roster slots.':'Free roster slots first.'));
 const selectors=[];
 for(let i=0;i<plan.signable;i++){
  const label=document.createElement('label');label.textContent='REPLACEMENT '+(i+1)+' POSITION';
  const select=managerSelect([{value:'',label:'Choose position'},...positions.map(pos=>({value:pos,label:pos}))],'');select.setAttribute('aria-label',label.textContent);label.appendChild(select);card.appendChild(label);selectors.push(select);
 }
 const sign=seasonButton('SIGN EMERGENCY REPLACEMENTS',()=>{if(ensureEmergencyRoster(selectors.map(el=>el.value)))seasonState.lastResult='EMERGENCY REPLACEMENTS SIGNED';renderSeasonPanel();},true);
 for(const el of selectors){el.disabled=!plan.eligible;el.addEventListener('change',()=>{sign.disabled=!plan.eligible||selectors.some(x=>!positions.includes(x.value));});}
 card.appendChild(sign);container.appendChild(card);
}
function ensureEmergencyRoster(chosenPositions){
 if(!careerStarted||running||practiceMode||managerCareer.retired)return false;
 const old=new Map(home.concat(benchPlayers).filter(p=>homeTeam.roster.includes(p.name)).map(p=>[p.name,{...p.stats}]));
 const plan=emergencyRosterPlan(),needed=plan.signable;
 if(!plan.needed)return true;
 if(!plan.eligible){seasonState.lastResult='Emergency replacements need an available roster slot.';seasonState.view='roster';return false;}
 if(!Array.isArray(chosenPositions)||chosenPositions.length!==needed||chosenPositions.some(pos=>!positions.includes(pos))){
  seasonState.lastResult='Choose a position for each emergency replacement in the roster menu.';seasonState.view='roster';return false;
 }
 const available=homeTeam.roster.filter(n=>!contractExpired(n)&&!(old.get(n)?.injuryDaysRemaining>0)),unavailable=homeTeam.roster.filter(n=>!available.includes(n));
 const nextSeason=seasonState.seasonNumber+(['draft','complete'].includes(seasonState.phase)?1:0);
 for(let i=0;i<needed;i++){
  let serial=i+1,name;
  do{name='Emergency '+homeTeam.short+' S'+nextSeason+'-'+serial++;}while(TEAMS.some(t=>t.roster.includes(name))||managerData.contracts[name]||managerData.playerAges?.[name]);
  const stats=emergencyReplacementStats(positions.indexOf(chosenPositions[i]));
  old.set(name,stats);available.push(name);
  managerData.contracts[name]={salary:0,years:1,bonus:0};(managerData.playerAges||(managerData.playerAges={}))[name]=stats.age;
  (managerData.leaguePlayerProfiles||(managerData.leaguePlayerProfiles={}))[name]={...stats,position:stats.naturalPosition,overall:40,potential:40,emergencyReplacement:true};
  recordFranchiseArrival(homeTeam,name);
 }
 homeTeam.roster=available.concat(unavailable);rebuildTeams();
 for(const p of home.concat(benchPlayers)){if(old.has(p.name))p.stats={...p.stats,...old.get(p.name)};else if(p.name)initializeDraftedStats(p,managerData.leaguePlayerProfiles?.[p.name]);}
 saveCareer();return true;
}
function startNextSeason(){if(managerCareer.retired||seasonState.phase!=='complete')return;recoverChampionshipFinalsHistory();rememberDraftOrigins();settleExpiringContracts();captureDevelopmentOffseason();captureOffseasonChemistryBaseline();processAnnualRetirement();if(homeTeam.roster.some(n=>defaultContract(n,activePlayerByName(n)?.stats?.salary).years<=0)){seasonState.lastResult='Renew or release expired contracts first.';seasonState.view='roster';renderSeasonPanel();return;}if(emergencyRosterPlan(30).needed){seasonState.lastResult='Choose eligible emergency replacements before starting the next season.';seasonState.view='roster';renderSeasonPanel();return;}if(capChargedPayroll()>(managerData.salaryCap||30000000)){seasonState.lastResult='Reduce payroll below the salary cap before starting the season.';seasonState.view='roster';renderSeasonPanel();return;}if(homeTeam.roster.length>8){seasonState.lastResult='Reduce your roster to eight players before starting the season.';seasonState.view='roster';renderSeasonPanel();return;}if(homeTeam.roster.some(n=>defaultContract(n,activePlayerByName(n)?.stats?.salary).years<=0)){seasonState.lastResult='Renew or release expired contracts first.';seasonState.view='roster';renderSeasonPanel();return;}archiveDraftCompletion();advanceOpponentCoachMarket();constructOpponentRosters();/* AI-to-AI trades disabled by the new trade rules. */applyOffseasonChemistry();applyOffseasonTraining();const carriedInjuries=applyOffseasonRecovery();managerData.developmentTracking.offseasonAfter=developmentSnapshot();const changedTeam=changeManagerFranchise();const nextNumber=seasonState.seasonNumber+1,hallOfFame=seasonState.hallOfFame||[],retiredPlayers=seasonState.retiredPlayers||[],championHistory=seasonState.championHistory||[];Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,showDraftedProspects:false,draftSort:'original',champion:null,hallOfFame,retiredPlayers,championHistory,dashboardConference:homeTeam.conference||'Eastern',view:'overview',lastResult:'WELCOME TO SEASON '+nextNumber,seasonNumber:nextNumber,injuryEvents:changedTeam?[]:carriedInjuries,scheduleSelectedDay:1});managerData.draftPlayerAcquisitions=[];delete seasonState.eastFinal;delete seasonState.westFinal;coaching.day=1;activeSeasonFixture=null;managerData.acquiredPicks=(managerData.acquiredPicks||[]).filter(p=>p.season>=nextNumber);managerData.incomingTradeOffers=[];if(managerData.tradeUntouchables)managerData.tradeUntouchables.picks=(managerData.tradeUntouchables.picks||[]).filter(id=>Number(id.split('|')[1])>=nextNumber);initSeasonStats();buildSeasonSchedule();startDevelopmentSeason();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);saveCareer();renderSeasonPanel();}
function beginNewCareer(teamCode){if(careerSlotInfo(ACTIVE_CAREER_SLOT))return;const savedManagerName=managerCareer.name||'Manager';Object.assign(managerCareer,{name:savedManagerName,careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[],awardCandidates:[]});TEAMS.forEach(t=>t.roster=(DEFAULT_ROSTERS.get(t.short)||[]).slice());homeTeam=TEAMS.find(t=>t.short===teamCode)||TEAMS[0];awayTeam=TEAMS.find(t=>t!==homeTeam);freeAgents.forEach(p=>p.signed=false);Object.assign(managerData,{cash:8000000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[]});TEAMS.forEach(t=>t.roster.forEach((name,i)=>{managerData.contracts[name]={salary:Math.max(1000000,550000+i*95000),years:2,bonus:0};}));managerData.jerseyNumbers={};managerData.retiredJerseys={};rebuildTeams();resetSeasonForNewCareer();startDevelopmentSeason();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);seasonState.dashboardConference=homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');saveCareer();document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.add('hidden');document.getElementById('start-btn').hidden=false;document.getElementById('start-btn').textContent='TIP OFF';ui.overlay.classList.remove('hidden');seasonPanel.classList.remove('open');}

const teamSelect=document.getElementById('career-team-select');TEAMS.forEach(t=>{const option=document.createElement('option');option.value=t.short;option.textContent=t.city+' '+t.name;teamSelect.appendChild(option);});
renderMainCareerChoices();
const cancelCareer=document.createElement('button');cancelCareer.textContent='BACK';cancelCareer.className='secondary-btn';cancelCareer.onclick=()=>{document.getElementById('team-picker').classList.add('hidden');document.getElementById('career-home').classList.remove('hidden');};document.getElementById('team-picker').appendChild(cancelCareer);
document.getElementById('new-career-btn').addEventListener('click',()=>{if(careerSlotInfo(ACTIVE_CAREER_SLOT)){alert('Choose an empty career slot or delete the existing career first.');return;}document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');});
document.getElementById('create-career-btn').addEventListener('click',()=>{beginNewCareer(teamSelect.value);ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');});
document.getElementById('load-career-btn').addEventListener('click',()=>{if(loadCareer()){openLoadedCareer();}else alert('No valid career save found on this device.');});
document.getElementById('load-career-btn').disabled=!localStorage.getItem(CAREER_SAVE_KEY);
let explicitlySelectedCareer=false;
try{if(typeof sessionStorage!=='undefined'&&sessionStorage.getItem('retro-hoops-open-selected')==='1'){sessionStorage.removeItem('retro-hoops-open-selected');explicitlySelectedCareer=true;}}catch{}
if(realMenuDOM()&&localStorage.getItem(CAREER_SAVE_KEY)){
 // Never overwrite a corrupt save or silently switch to a different slot.
 // A valid saved career opens straight to HQ (or its existing quarter checkpoint).
 if(loadCareer())openLoadedCareer();
 else{
  careerStarted=false;document.body.classList.add('manager-start');
  const warning=document.createElement('small');warning.className='career-open-warning';
  warning.textContent='The selected career could not be opened. Its save has not been changed.';
  document.getElementById('career-home').prepend(warning);
 }
}else if(explicitlySelectedCareer&&!localStorage.getItem(CAREER_SAVE_KEY))document.getElementById('new-career-btn').click();
