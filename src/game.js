import { createControls } from './controls.js';
import { TEAMS, EASTERN_CONFERENCE, WESTERN_CONFERENCE, getLineup } from './teams.js';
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
const gameSettings={quarterLength:2,musicVolume:35,sfxVolume:70,joystickSide:'left',actionSide:'right'};
function applyControlLayout(){const joystick=document.getElementById('joystick'),actions=document.querySelector('.game-actions');if(joystick){joystick.dataset.side=gameSettings.joystickSide;joystick.style.left=gameSettings.joystickSide==='right'?'auto':'18px';joystick.style.right=gameSettings.joystickSide==='right'?'18px':'auto';joystick.style.bottom=gameSettings.joystickSide===gameSettings.actionSide?'112px':'17px';}if(actions){actions.style.left=gameSettings.actionSide==='left'?'16px':'auto';actions.style.right=gameSettings.actionSide==='right'?'16px':'auto';}}
function loadGameSettings(){try{const saved=JSON.parse(localStorage.getItem(GAME_SETTINGS_KEY)||'{}');const music=Number(saved.musicVolume??35),sfx=Number(saved.sfxVolume??70);gameSettings.quarterLength=[2,3,4,5].includes(Number(saved.quarterLength))?Number(saved.quarterLength):2;gameSettings.musicVolume=Number.isFinite(music)?clamp(music,0,100):35;gameSettings.sfxVolume=Number.isFinite(sfx)?clamp(sfx,0,100):70;gameSettings.joystickSide=saved.joystickSide==='right'?'right':'left';gameSettings.actionSide=saved.actionSide==='left'?'left':'right';applyControlLayout();}catch(e){console.warn('Settings could not be loaded',e);}}
function saveGameSettings(){try{localStorage.setItem(GAME_SETTINGS_KEY,JSON.stringify(gameSettings));}catch(e){console.warn('Settings could not be saved',e);}}
loadGameSettings();
let shotClock = 24, shotClockShotInFlight = false;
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
let activeSeasonFixture=null;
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
    morale: 75, salary: 550000 + index * 95000, injury: null, injuryDaysRemaining: 0, xp: 0, xpLevel: 1, potential: 3 + (index % 3), minutesPlayed: 0
  };
}
const coaching = {
  headCoach: { name: 'Head Coach', level: 1, xp: 0, salary: 1250000, practiceIntensity: 2 },
  trainer: { name: 'Athletic Trainer', level: 1, xp: 0, salary: 425000 },
  day: 1, gamesCompleted: 0
};
function xpNeeded(level){ return level * 100; }
function addPlayerXP(player, amount){
  const a=player.stats;
  if(a.xpLevel>=a.potential)return 0;
  a.xp+=Math.max(0,Math.round(amount));
  let levels=0;
  while(a.xp>=xpNeeded(a.xpLevel)&&a.xpLevel<a.potential){a.xp-=xpNeeded(a.xpLevel);a.xpLevel++;levels++;}
  if(a.xpLevel>=a.potential)a.xp=0;
  if(levels){
    const growth=['shooting','finishing','strength'];
    const attribute=growth[(player.number+levels)%growth.length];
    a[attribute]=Math.min(99,a[attribute]+levels);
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
    const share=minutes/Math.max(1,gameSettings.quarterLength*4);const playingTime=player.stats.injuryDaysRemaining>0?0:share>=.5?2:share>=.2?0:-2;player.stats.morale=clamp(player.stats.morale+(homeScore>=awayScore?2:-2)+playingTime,0,100);
  });
  coaching.trainer.xp+=12;
  while(!coaching.trainer.vacant&&coaching.trainer.level<5&&coaching.trainer.xp>=coaching.trainer.level*180){
    coaching.trainer.xp-=coaching.trainer.level*180;coaching.trainer.level++;
  }
}
function practiceTeam(){
  if(running){setMessage('PRACTICE IS AVAILABLE BETWEEN GAMES');return;}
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
  renderCoachPanel();saveCareer();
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
function injurePlayer(player){
  if(!player||player.stats.injuryDaysRemaining>0)return;
  const type=injuryTypes[Math.floor(Math.random()*injuryTypes.length)];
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
  renderManagementPanel();
}
function checkInjuryRisk(dt){
  home.forEach(player=>{
    const a=player.stats;
    if(!player.movingThisFrame||a.injuryDaysRemaining>0)return;
    const fatigueRisk=Math.max(0,(35-a.stamina)/35)+Math.max(0,(65-a.condition)/65);
    const chancePerSecond=.00015+fatigueRisk*.004;
    if(Math.random()<chancePerSecond*dt)injurePlayer(player);
  });
}
function prepareHealthyLineup(){
  return home.every(player=>player.stats.injuryDaysRemaining===0);
}
function unusedPrepareHealthyLineup(){
  home.forEach((player,slot)=>{
    if(player.stats.injuryDaysRemaining>0){
      const reserveIndex=benchPlayers.findIndex(reserve=>reserve.stats.injuryDaysRemaining===0);
      if(reserveIndex>=0)makeSubstitution(slot,reserveIndex);
    }
  });
  return home.filter(player=>player.stats.injuryDaysRemaining===0).length===5;
}

function makeTeam(spots, color, dark, side, roster) {
  return spots.map(([x,y],i)=>({
    x,y,homeX:x,homeY:y,r:17,speed:side==='home'?1:0.88,color,dark,
    number:[3,7,11,21,24][i],name:roster[i],side,dx:0,dy:0,hasBall:false,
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
  onPass:()=>{if(!running||paused)return; if(inbound&&inbound.side==='home'){passBall();return;} if(possession==='home')passBall();else attemptSteal();},
  onShoot:(power)=>{if(!running||paused)return; if(possession==='home')shoot(power);else attemptBlock();},
  onSwitch:()=>{if(!running||paused||possession!=='away')return;switchDefender();}
});
controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function teamFor(side){return side==='home'?home:away;}
function opponent(side){return side==='home'?'away':'home';}
function hoopFor(side){return side==='home'?{x:850,y:270}:{x:110,y:270};}
function setMessage(t){ui.hint.textContent=t;messageTimer=1.7;}
function nearest(list,point,exclude=null){
  return list.filter(p=>p!==exclude).reduce((best,p)=>!best||distance(p,point)<distance(best,point)?p:best,null);
}
function switchDefender(){
  const target=ball.owner&&ball.owner.side==='away'?ball.owner:ball;
  const next=nearest(home,target);
  if(next){controlled=next;setMessage('CONTROL: '+next.name.toUpperCase());}
}
let lastAssistPass=null;
function gameStat(p){return p.gameBox||(p.gameBox={pts:0,reb:0,ast:0});}
function givePossession(side,player=null){
  const possessionChanged=side!==possession;
  if(possessionChanged){lastAssistPass=null;shotClock=24;shotClockShotInFlight=false;}
  possession=side;
  ball.looseControlAssigned=false;
  controls.setActionMode(side==='away');
  const team=teamFor(side);
  const receiver=player||team[0];
  ball.owner=receiver;ball.flight=0;ball.z=0;ball.shot=false;
  ball.x=receiver.x;ball.y=receiver.y-18;
  team.forEach(p=>p.hasBall=p===receiver);
  if(side==='home'){
    controlled=receiver;
    setMessage('YOUR BALL — ATTACK!');
  }else{
    // Select a defender only when possession first changes to the opponent.
    // Opponent passes and same-team rebounds must never steal manual control.
    if(possessionChanged||!controlled||controlled.side!=='home')controlled=nearest(home,receiver);
    setMessage('DEFEND! TAP SWITCH TO CHANGE DEFENDER.');
  }
}
function beginInbound(side,x,y,baseline=false){
  lastAssistPass=null;
  if(side!==possession){shotClock=24;shotClockShotInFlight=false;}
  possession=side;ball.owner=null;ball.flight=0;ball.z=0;ball.shot=false;ball.made=false;
  ball.x=baseline?(side==='home'?58:902):clamp(x,42,918);ball.y=baseline?270:clamp(y,42,498);ball.vx=0;ball.vy=0;ball.vz=0;
  ball.target=null;ball.lastShotSide=null;ball.looseControlAssigned=true;
  home.concat(away).forEach(p=>p.hasBall=false);
  const edges=[{d:Math.abs(ball.x-58),x:32,y:ball.y},{d:Math.abs(902-ball.x),x:928,y:ball.y},{d:Math.abs(ball.y-58),x:ball.x,y:32},{d:Math.abs(482-ball.y),x:ball.x,y:508}];
  const edge=baseline?{x:side==='home'?32:928,y:270}:edges.reduce((best,e)=>e.d<best.d?e:best,edges[0]);
  const inbounder=nearest(teamFor(side),{x:ball.x,y:ball.y});
  if(inbounder){inbounder.x=edge.x;inbounder.y=edge.y;}
  const available=teamFor(side).filter(p=>p!==inbounder);
  const defaultReceiver=baseline?(available.find(p=>p.position==='PG')||available.find(p=>p.position==='SG')||available.find(p=>p.position==='SF')||available[0]):null;
  inbound={side,x:ball.x,y:ball.y,elapsed:0,target:side==='away'?defaultReceiver:null,confirmed:false,inbounder,outX:edge.x,outY:edge.y,baseline,direction:side==='home'?1:-1,defaultReceiver};
  controls.setActionMode(side==='away');controls.setInboundMode(side==='home');controls.setActionsVisible(side==='home');controls.reset();
  if(side==='home'){
    controlled=inbounder;
    setMessage('INBOUND · SELECT A TEAMMATE, THEN PRESS PASS');
  }else{
    setMessage('OPPONENT INBOUND');
  }
}
function selectInboundReceiver(x,y){
  if(!inbound||inbound.side!=='home')return false;
  const receiver=nearest(home.filter(p=>p!==inbound.inbounder),{x,y});
  if(!receiver||distance(receiver,{x,y})>58)return true;
  inbound.target=receiver;inbound.confirmed=false;inbound.elapsed=0;
  setMessage('READY TO PASS TO '+receiver.name.toUpperCase()+' · PRESS PASS');
  return true;
}
canvas.addEventListener('pointerdown',e=>{
  if(!running||paused||!inbound)return;
  const rect=canvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width*W;
  const y=(e.clientY-rect.top)/rect.height*H;
  if(inbound.side==='home'){
    controls.reset();
    selectInboundReceiver(x,y);
  }
});
function updateInbound(dt){
  if(!inbound)return;
  inbound.elapsed+=dt;
  const team=teamFor(inbound.side),receiver=inbound.target;
  if(inbound.inbounder){inbound.inbounder.x=inbound.outX;inbound.inbounder.y=inbound.outY;}
  if(inbound.baseline){
    team.forEach((p,i)=>{
      if(p===inbound.inbounder)return;
      if(p.position==='PF'||p.position==='C'){
        // Only the power forward and center sprint up-court before the inbound.
        const lane=p.position==='PF'?-1:1;
        const advance=p.position==='PF'?205:260;
        const targetX=clamp(inbound.x+inbound.direction*advance,82,878);
        const targetY=clamp(270+lane*92,76,464);
        movePlayer(p,targetX,targetY,dt,1.78);
      }else{
        // Guards and the small forward use short V-cuts near the baseline to shake free.
        const lane=(p.position==='SG'||i%2===0)?-1:1;
        const separation=62+(p.position==='SF'?24:0)+Math.sin(inbound.elapsed*3.2+(i*1.4))*24;
        const targetX=clamp(inbound.x+inbound.direction*(48+(i%2)*34),82,878);
        const targetY=clamp(270+lane*separation,76,464);
        movePlayer(p,targetX,targetY,dt,1.28);
      }
    });
  }else{
    team.forEach((p,i)=>{
      if(p===receiver||p===inbound.inbounder)return;
      const lane=i%2===0?-1:1;
      const targetX=inbound.x+(inbound.side==='home'?65:-65)+(i%2)*34;
      const targetY=clamp(inbound.y+lane*(65+Math.floor(i/2)*48),82,458);
      movePlayer(p,clamp(targetX,82,878),targetY,dt,.95);
    });
    if(receiver){
      const cutX=clamp(inbound.x+(inbound.side==='home'?118:-118),82,878);
      const cutY=clamp(receiver.y+(receiver.y<270?48:-48),82,458);
      movePlayer(receiver,cutX,cutY,dt,1.18);
    }
  }
  if(inbound.side==='away'&&!inbound.confirmed&&inbound.elapsed>.55){
    const candidates=away.filter(p=>p!==inbound.inbounder);
    inbound.target=inbound.baseline?(inbound.defaultReceiver||candidates[0]):(candidates.find(p=>p.x>130&&p.x<830)||candidates[0]);
    inbound.confirmed=true;inbound.elapsed=0;
  }
  if(receiver&&inbound.confirmed&&inbound.elapsed>.34){
    const from={x:inbound.x,y:inbound.y};
    inbound=null;controls.setInboundMode(false);controls.setActionsVisible(true);
    ball.x=from.x;ball.y=from.y;ball.z=0;
    launchBall(receiver.x,receiver.y,receiver,false,2);
    setMessage('INBOUND PASS!');
  }
}
function passBall(){
  if(inbound&&inbound.side==='home'){
    const receiver=inbound.target||inbound.defaultReceiver;
    if(!receiver){setMessage('NO RECEIVER AVAILABLE');return;}
    inbound.target=receiver;inbound.confirmed=true;inbound.elapsed=0;
    setMessage('INBOUND PASS TO '+receiver.name.toUpperCase());playSfx('pass');return;
  }
  if(!ball.owner||ball.owner.side!=='home'||ball.flight>0)return;
  const passer=ball.owner;
  const options=home.filter(p=>p!==passer);
  const receiver=options.reduce((best,p)=>!best||distance(p,controlled)-(p.name===managerData.preferredScorer?25:0)<distance(best,controlled)-(best.name===managerData.preferredScorer?25:0)?p:best,null);
  const lead=passer.side==='home'?1:-1;
  launchBall(receiver.x+lead*24,receiver.y,receiver,false,2);
  playSfx('pass');setMessage('PASS!');
}
function shoot(power=.7, shooter=ball.owner){
  if(!shooter||ball.owner!==shooter||ball.flight>0)return;
  const hoop=hoopFor(shooter.side),d=distance(shooter,hoop);
  const accuracy=clamp(.84-d/1250+power*.10+((shooter.stats.morale??75)-75)*.0008,.30,.90);
  const made=Math.random()<accuracy;
  const target={x:hoop.x+(made?0:(Math.random()-.5)*115),y:hoop.y+(made?0:(Math.random()-.5)*85)};
  // Match the scoring radius to the three-point arc drawn on the court (224 units).
  const points=d>224?3:2;
  shooter.action='shoot';shooter.actionUntil=performance.now()+520;launchBall(target.x,target.y,null,true,points,made);ball.shooter=shooter;playSfx('shot');
  setMessage(shooter.side==='home'?'SHOT UP!':'THEY SHOOT!');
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
  ball.target=target;ball.shot=isShot;ball.points=points;ball.made=made;ball.z=0;
}
function attemptSteal(){
  if(possession!=='away'||!ball.owner||stealCooldown>0)return;
  const defender=controlled;
  const carrier=ball.owner;
  if(distance(defender,carrier)<43){
    stealCooldown=1.1;
    if(Math.random()<.48){
      givePossession('home',defender);playSfx('steal');setMessage('STEAL! GREAT DEFENSE!');
    }else setMessage('REACH-IN — STAY WITH THEM!');
  }else setMessage('GET CLOSER TO THE BALL!');
}
function attemptBlock(){
  if(possession!=='away'||stealCooldown>0)return;
  const defender=controlled;
  if(!ball.shot||ball.flight<=0){setMessage('WAIT FOR THEIR SHOT — STAY CLOSE!');return;}
  const shooter=ball.shooter;
  if(!shooter){setMessage('GET READY TO CONTEST!');return;}
  if(distance(defender,shooter)<68){
    stealCooldown=.85;
    if(Math.random()<.38){
      ball.shot=false;ball.made=false;ball.target=null;ball.flight=0;ball.z=0;
      ball.x=clamp(ball.x+(Math.random()-.5)*90,55,905);
      ball.y=clamp(ball.y+(Math.random()-.5)*80,55,485);
      ball.looseTarget=null;playSfx('block');setMessage('BLOCKED! GET THE LOOSE BALL!');
    }else setMessage('SHOT CONTESTED!');
  }else setMessage('MOVE CLOSER TO THE SHOOTER!');
}
function updateBall(dt){
  if(inbound)return;
  if(ball.owner){
    ball.x=ball.owner.x;ball.y=ball.owner.y-18;ball.z=0;
    if(ball.owner.x<58||ball.owner.x>902||ball.owner.y<58||ball.owner.y>482){
      const side=opponent(ball.owner.side);
      beginInbound(side,clamp(ball.owner.x,58,902),clamp(ball.owner.y,58,482));
      return;
    }
    ball.vx=0;ball.vy=0;ball.vz=0;
    return;
  }
  if(ball.flight>0){
    ball.flight-=dt;
    const t=clamp(1-ball.flight/(ball.totalFlight||.72),0,1);
    ball.x=ball.start.x+(ball.end.x-ball.start.x)*t;
    ball.y=ball.start.y+(ball.end.y-ball.start.y)*t;
    ball.z=Math.sin(t*Math.PI)*(ball.shot?95:17);
    if(ball.flight<=0){
      ball.z=0;
      if(ball.shot){
        if(ball.made){
          if(ball.shooter){gameStat(ball.shooter).pts+=ball.points;if(lastAssistPass&&lastAssistPass.receiver===ball.shooter&&elapsed-lastAssistPass.time<=5&&elapsed>=lastAssistPass.time)gameStat(lastAssistPass.passer).ast++;}lastAssistPass=null;
          playSfx('score');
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
      }else if(ball.target){
        lastAssistPass=ball.passer&&ball.passer.side===ball.target.side&&ball.passer!==ball.target?{passer:ball.passer,receiver:ball.target,time:elapsed}:null;
        givePossession(ball.target.side,ball.target);
      }else{
        const rebounder=nearest(home.concat(away),ball);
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
    const rebounder=nearest(home.concat(away),ball);
    if(rebounder&&distance(rebounder,ball)<23&&ball.z<22){
      const reboundSide=rebounder.side;
      const offensiveRebound=reboundSide===ball.lastShotSide;
      if(ball.lastShotSide)gameStat(rebounder).reb++;ball.lastShotSide=null;lastAssistPass=null;
      givePossession(reboundSide,rebounder);
      if(offensiveRebound){shotClock=14;shotClockShotInFlight=false;}
      ball.looseTarget=null;
    }
  }
}
function movePlayer(p,tx,ty,dt,factor=1){
  const dx=tx-p.x,dy=ty-p.y,len=Math.hypot(dx,dy)||1;
  const fatigue=.72+(p.stats.stamina/100)*.28;
  const conditionFactor=.75+(p.stats.condition/400);
  const step=Math.min(len,130*p.speed*factor*fatigue*conditionFactor*dt);
  p.x=clamp(p.x+dx/len*step,45,915);p.y=clamp(p.y+dy/len*step,55,485);
  if(step>.1){p.movingThisFrame=true;p.stats.stamina=Math.max(0,p.stats.stamina-dt*(.7+factor*.5));}
}
function goalSideTarget(mark,hoop,gap=78,lane=0){
  const dx=hoop.x-mark.x,dy=hoop.y-mark.y,len=Math.hypot(dx,dy)||1;
  return {x:clamp(mark.x+dx/len*gap,45,915),y:clamp(mark.y+dy/len*gap+lane,55,485)};
}

let activeCustomPlay=null, queuedCustomPlay=null;
function customPlayLibrary(){return managerData.customPlays||(managerData.customPlays=[]);}
function customPlayLimit(){return Math.max(1,Math.floor(coaching.headCoach.level||1));}
function openPlayDesigner(){
 const panel=document.createElement('section');panel.style.cssText='position:fixed;inset:5%;z-index:9999;background:#142323;color:#fff4d9;padding:12px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const title=document.createElement('h3');title.textContent='PLAY DESIGNER';panel.append(title);
 const name=document.createElement('input');name.placeholder='Play name';panel.append(name);
 let paths=Array.from({length:5},()=>[]),slot=0,drawing=false,editing=-1,previewFrame=0;
 const picker=document.createElement('select');['PG','SG','SF','PF','C'].forEach((p,i)=>picker.add(new Option(p,i)));picker.onchange=()=>slot=Number(picker.value);panel.append(picker);
 const board=document.createElement('canvas');board.width=480;board.height=270;board.style.cssText='display:block;width:min(100%,640px);touch-action:none;margin:8px auto';panel.append(board);const g=board.getContext('2d');
 function draw(){g.fillStyle='#bd8954';g.fillRect(0,0,480,270);g.strokeStyle='white';g.strokeRect(2,2,476,266);g.strokeRect(370,85,108,100);g.beginPath();g.arc(450,135,10,0,Math.PI*2);g.stroke();paths.forEach((path,i)=>{g.strokeStyle=['#fff','#ffe05b','#69e6ff','#ff9bce','#aaff90'][i];g.lineWidth=3;g.beginPath();path.forEach((p,j)=>j?g.lineTo(p.x/2,p.y/2):g.moveTo(p.x/2,p.y/2));g.stroke();if(path.length){g.fillStyle=g.strokeStyle;g.fillText(['PG','SG','SF','PF','C'][i],path[0].x/2,path[0].y/2);}});}
 function point(e){const r=board.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*960/r.width,72,888),y:clamp((e.clientY-r.top)*540/r.height,72,468)};}
 board.onpointerdown=e=>{drawing=true;board.setPointerCapture(e.pointerId);paths[slot]=[point(e)];draw();};board.onpointermove=e=>{if(drawing){const p=point(e),a=paths[slot];if(a.length<150&&distance(a[a.length-1],p)>12)a.push(p);draw();}};board.onpointerup=board.onpointercancel=()=>drawing=false;
 const info=document.createElement('p');panel.append(info);
 function button(label,fn){const b=document.createElement('button');b.textContent=label;b.style.margin='4px';b.onclick=fn;panel.append(b);return b;}
 const list=document.createElement('select');panel.append(list);
 function refresh(){const lib=customPlayLibrary();info.textContent='Coach level '+coaching.headCoach.level+' · '+lib.length+'/'+customPlayLimit()+' saved plays';list.replaceChildren(new Option('Choose saved play',''));lib.forEach((p,i)=>list.add(new Option(p.name,i)));draw();}
 list.onchange=()=>{editing=list.value===''?-1:Number(list.value);if(editing<0)return;const p=customPlayLibrary()[editing];name.value=p.name;paths=JSON.parse(JSON.stringify(p.paths));draw();};
 button('CLEAR PLAYER PATH',()=>{paths[slot]=[];draw();});
 function current(){return {name:name.value.trim()||'Custom play',paths:JSON.parse(JSON.stringify(paths))};}
 button('SAVE PLAY',()=>{if(!paths.some(p=>p.length))return;const lib=customPlayLibrary();if(editing>=0&&editing<lib.length){lib[editing]=current();}else{if(lib.length>=customPlayLimit()){info.textContent='Playbook full · delete a play or upgrade your coach';return;}lib.push(current());}editing=-1;saveCareer();refresh();});
 button('DELETE SAVED PLAY',()=>{if(list.value==='')return;customPlayLibrary().splice(Number(list.value),1);editing=-1;saveCareer();refresh();});
 button('NEW PLAY',()=>{editing=-1;name.value='';paths=Array.from({length:5},()=>[]);refresh();});
 button('PRACTICE / PREVIEW',()=>{cancelAnimationFrame(previewFrame);const routes=JSON.parse(JSON.stringify(paths));const start=performance.now();const lengths=routes.map(a=>a.reduce((sum,p,i)=>sum+(i?distance(p,a[i-1]):0),0));function animate(now){if(!panel.isConnected)return;draw();let done=true;routes.forEach((a,i)=>{if(!a.length)return;let d=(now-start)*.15; if(d<lengths[i])done=false;let p=a[0];for(let j=1;j<a.length;j++){const len=distance(a[j-1],a[j]);if(d<=len){const f=len?d/len:0;p={x:a[j-1].x+(a[j].x-a[j-1].x)*f,y:a[j-1].y+(a[j].y-a[j-1].y)*f};break;}d-=len;p=a[j];}g.fillStyle=['#fff','#ffe05b','#69e6ff','#ff9bce','#aaff90'][i];g.beginPath();g.arc(p.x/2,p.y/2,8,0,Math.PI*2);g.fill();g.fillStyle='#142323';g.fillText(['PG','SG','SF','PF','C'][i],p.x/2-6,p.y/2+3);});if(!done)previewFrame=requestAnimationFrame(animate);}previewFrame=requestAnimationFrame(animate);});
 if(running)button('RUN NEXT POSSESSION',()=>{if(!paths.some(p=>p.length))return;queuedCustomPlay=current();panel.remove();});
 button('CLOSE',()=>{cancelAnimationFrame(previewFrame);panel.remove();if(!running&&seasonState.view==='playbook')renderSeasonPanel();});document.body.append(panel);refresh();
}
function customMovement(p,i,dt){if(!activeCustomPlay||p===controlled||p===ball.owner)return false;const path=activeCustomPlay.paths[i]||[];const j=activeCustomPlay.progress[i]||0;if(j>=path.length)return false;const target=path[j];movePlayer(p,target.x,target.y,dt,1.35+(managerData.playExecution??50)*.004);if(distance(p,target)<18)activeCustomPlay.progress[i]=j+1;return true;}

function updateAI(dt){
  if(possession!=='home')activeCustomPlay=null;
  if(!inbound&&possession==='home'&&ball.owner&&queuedCustomPlay){activeCustomPlay={...queuedCustomPlay,progress:[0,0,0,0,0]};queuedCustomPlay=null;}
  if(activeCustomPlay&&activeCustomPlay.paths.every((p,i)=>i===home.indexOf(controlled)||activeCustomPlay.progress[i]>=p.length))activeCustomPlay=null;
  if(inbound){updateInbound(dt);return;}
  const carrier=ball.owner;
  if(ball.flight>0&&!ball.shot&&ball.passer){
    const passer=ball.passer,receiver=ball.target,attackers=teamFor(passer.side),defenders=teamFor(opponent(passer.side));
    const direction=passer.side==='home'?1:-1;
    attackers.forEach((p,i)=>{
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
    defenders.forEach((p,i)=>{
      const mark=attackers[i]||receiver||passer,hoop=hoopFor(opponent(p.side));
      const target=goalSideTarget(mark,hoop,76,i%2===0?-9:9);
      if(p!==controlled||Math.hypot(move.x,move.y)<.05)movePlayer(p,target.x,target.y,dt,1.02);
    });
    return;
  }
  if(possession==='away'&&carrier){
    aiTimer-=dt;
    movePlayer(carrier,carrier.x-100,270,dt,1);
    away.forEach((p,i)=>{
      if(p===carrier)return;
      const lane=i%2===0?-1:1;
      const targetX=clamp(carrier.x-145-(Math.floor(i/2)*38),125,760);
      const targetY=clamp(270+lane*(78+Math.floor(i/2)*46),75,465);
      movePlayer(p,targetX,targetY,dt,1.55);
    });
    home.forEach((defender,i)=>{
      const mark=away[i]||carrier;
      // Home defenders protect the left basket using the shortest basket-side angle.
      let target=goalSideTarget(mark,hoopFor('away'),82,i%2===0?-10:10);
const scheme=managerData.defensiveScheme||'Man-to-man';
if(scheme==='2–3 zone'||scheme==='1–3–1 zone'){const spots=scheme==='2–3 zone'?[[270,185],[270,355],[150,120],[150,270],[150,420]]:[[335,270],[235,115],[235,270],[235,425],[125,270]];target={x:clamp(spots[i][0]+(carrier.x-300)*.25,80,850),y:clamp(spots[i][1]+(carrier.y-270)*.2,70,470)};}
else if(scheme==='Full-court press')target=goalSideTarget(mark,hoopFor('away'),35,i%2===0?-8:8);
else if(scheme==='Trap defense'){const trappers=home.slice().sort((a,b)=>distance(a,carrier)-distance(b,carrier)).slice(0,2);const rank=trappers.indexOf(defender);if(rank>=0)target={x:clamp(carrier.x-24,72,888),y:clamp(carrier.y+(rank===0?-25:25),72,468)};else{const options=away.filter(p=>p!==carrier);const receiver=options.reduce((best,p)=>distance(p,defender)<distance(best,defender)?p:best,options[0]);target={x:receiver.x*.7+carrier.x*.3,y:receiver.y*.7+carrier.y*.3};}}
      if(doubleTeamActive){
 const helper=home.filter(p=>p!==controlled).reduce((best,p)=>!best||distance(p,carrier)<distance(best,carrier)?p:best,null);
 if(defender===helper)target={x:clamp(carrier.x-22,72,888),y:clamp(carrier.y+(controlled.y<=carrier.y?26:-26),72,468)};
}
      if(defender!==controlled||Math.hypot(move.x,move.y)<.05)movePlayer(defender,target.x,target.y,dt,1.02);
    });
    if(aiTimer<=0){
      aiTimer=1.15+Math.random()*.85;
      const hoop=hoopFor('away'),d=distance(carrier,hoop);
      if(d<330&&Math.random()<.48)shoot(.65,carrier);
      else{
        const receiver=away.filter(p=>p!==carrier).reduce((best,p)=>!best||distance(p,hoop)<distance(best,hoop)?p:best,null);
        if(receiver){launchBall(receiver.x-24,receiver.y,receiver,false);setMessage('THEY PASS!');}
      }
    }
  }else if(possession==='home'&&carrier){
    home.forEach((p,i)=>{
      if(p===carrier)return;
      if(customMovement(p,i,dt))return;
      const lane=i%2===0?-1:1;
      let targetX=clamp(carrier.x+145+(Math.floor(i/2)*38),140,875);
      let targetY=clamp(270+lane*(78+Math.floor(i/2)*46),70,470);
      const tactic=managerData.offensiveScheme||'Balanced';
      const preferred=home.find(q=>q.name===managerData.preferredScorer);
      if(tactic==='Inside scoring'){targetX=clamp(hoopFor('home').x-75-i*24,140,875);targetY=270+lane*(35+i*12);}
      else if(tactic==='Perimeter shooting'){targetX=clamp(hoopFor('home').x-235+i*25,140,875);targetY=clamp(270+lane*(135+i*12),70,470);}
      else if(tactic==='Isolation'){targetX=clamp(carrier.x-55+i*28,140,875);targetY=lane<0?75:465;}
      else if(tactic==='Post-up'){targetX=i>=3?820:650;targetY=270+lane*(i>=3?45:155);}
      else if(tactic==='Fast breaks'){targetX=clamp(carrier.x+240+i*15,140,875);targetY=270+lane*(65+i*25);}
      else if(tactic==='Pick-and-roll'){const screener=home.filter(q=>q!==carrier).sort((a,b)=>b.stats.strength-a.stats.strength)[0];if(p===screener){targetX=clamp(carrier.x+45,140,875);targetY=clamp(carrier.y+25,70,470);}else{targetX=clamp(carrier.x+180,140,875);targetY=lane<0?85:455;}}
      if(p===preferred){targetX=clamp(carrier.x+110,140,850);targetY=clamp(carrier.y+lane*80,70,470);}
      const pace=(managerData.offensivePace==='Slow'?1.1:managerData.offensivePace==='Fast'?1.85:1.55)*(.9+(managerData.teamChemistry??50)*.002);
      movePlayer(p,targetX,targetY,dt,pace);
    });
    away.forEach((defender,i)=>{
      const mark=home[i]||carrier;
      // Away defenders protect the right basket using the shortest basket-side angle.
      const target=goalSideTarget(mark,hoopFor('home'),82,i%2===0?-10:10);
      if(defender!==controlled||Math.hypot(move.x,move.y)<.05)movePlayer(defender,target.x,target.y,dt,1.02);
    });
  }else if(!carrier&&ball.flight<=0&&ball.lastShotSide){
    // The shooter stays under manual control. Of the other four teammates, two chase the rebound;
    // the two furthest away sprint back toward their defensive half in transition.
    const attacking=teamFor(ball.lastShotSide);
    const chasers=attacking.filter(p=>p!==ball.shooter).sort((a,b)=>distance(a,ball)-distance(b,ball)).slice(0,2);
    const retreaters=attacking.filter(p=>p!==ball.shooter&&!chasers.includes(p));
    chasers.forEach((p,i)=>movePlayer(p,ball.x+(i===0?-8:8),ball.y+(i===0?-8:8),dt,1.12));
    retreaters.forEach((p,i)=>{
      const targetX=ball.lastShotSide==='home'?390+i*28:570-i*28;
      const targetY=i===0?145:395;
      movePlayer(p,targetX,targetY,dt,1.08);
    });
    // The defending team holds its shape and shades toward the loose ball.
    teamFor(opponent(ball.lastShotSide)).forEach((p,i)=>{
      if(p!==controlled)movePlayer(p,clamp(ball.x+(i%2===0?-35:35),55,905),clamp(ball.y+(i%2===0?-45:45),65,475),dt,.72);
    });
  }
}

function update(dt){
  ui.timeout.disabled=!running||paused||!inbound||timeoutsRemaining<=0;
  runPlayButton.style.display=running&&!paused&&possession==='home'?'block':'none';
  const canDouble=running&&!paused&&!inbound&&possession==='away';
  if(!canDouble){doubleTeamActive=false;doubleTeamButton.textContent='DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed','false');}
  doubleTeamButton.style.display=canDouble?'block':'none';
  benchToggle.disabled=running&&!inbound&&!quarterBreak;
  if(running&&!inbound&&!quarterBreak)benchPanel.classList.remove('open');
  if(!running||paused)return;
  home.concat(away).forEach(p=>{p.movingThisFrame=false;p.stats.condition=Math.max(0,p.stats.condition-dt*.08);});
  home.forEach(p=>{p.stats.minutesPlayed=(p.stats.minutesPlayed||0)+dt/60;});
  elapsed+=dt;remaining=Math.max(0,gameSettings.quarterLength*60-elapsed);
  ui.period.textContent='Q'+currentQuarter;
  ui.clock.textContent=`${Math.floor(remaining/60)}:${String(Math.floor(remaining%60)).padStart(2,'0')}`;
  if(shotClock>0){shotClock=Math.max(0,shotClock-dt);if(shotClock===0&&ball.flight>0&&ball.shot)shotClockShotInFlight=true;}
  ui.shotClock.textContent=String(Math.ceil(shotClock));ui.shotClock.classList.toggle('urgent',shotClock<=5);
  if(shotClock<=0&&!shotClockShotInFlight){givePossession(opponent(possession));setMessage('SHOT CLOCK VIOLATION!');}
  if(remaining<=0){playSfx('buzzer');if(currentQuarter<4){const finishedQuarter=currentQuarter;currentQuarter++;if(currentQuarter===3){timeoutsRemaining=2;ui.timeout.textContent='TIMEOUT · 2';}elapsed=0;remaining=gameSettings.quarterLength*60;shotClock=24;shotClockShotInFlight=false;ui.shotClock.textContent='24';ui.shotClock.classList.remove('urgent');ui.period.textContent='Q'+currentQuarter;givePossession(currentQuarter%2===0?'away':'home',currentQuarter%2===0?away[0]:home[0]);setMessage('END OF Q'+finishedQuarter+' · Q'+currentQuarter);quarterBreak=true;paused=true;home.concat(benchPlayers,away).forEach(p=>p.stats.stamina=Math.min(100,p.stats.stamina+(finishedQuarter===2?25:10)));controls.setActionsVisible(false);document.getElementById('timeout-title').textContent=finishedQuarter===2?'HALFTIME':'QUARTER BREAK';document.getElementById('timeout-message').textContent='Prepare for Q'+currentQuarter;defensePicker.value=managerData.defensiveScheme||'Man-to-man';refreshBreakStats();ui.pause.classList.remove('hidden');return;}const wasSeasonGame=!!activeSeasonFixture;running=false;stopMusic();setInGameMenu(false);controls.setActionsVisible(false);const statsPanel=document.getElementById('player-stats');if(statsPanel)statsPanel.style.display='';awardGameDevelopment();if(activeSeasonFixture)completeSeasonFixture();setMessage(homeScore>=awayScore?'FINAL — '+homeTeam.name.toUpperCase()+' WIN!':'FINAL — '+awayTeam.name.toUpperCase()+' WIN!');if(wasSeasonGame){ui.overlay.classList.add('hidden');seasonState.view='overview';renderSeasonPanel();seasonPanel.classList.add('open');}else{ui.overlay.classList.remove('hidden');document.querySelector('#start-btn').textContent='PLAY AGAIN';}return;}
  if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)ui.hint.textContent='MOVE WITH JOYSTICK • TAP PASS OR SHOOT';}
  stealCooldown=Math.max(0,stealCooldown-dt);
  if(controlled&&!inbound){
    const looseOnFloor=!ball.owner&&ball.flight<=0;
    const userHasBall=possession==='home'&&ball.owner===controlled;
    const userIsDefending=possession==='away';
    if(userHasBall||userIsDefending||looseOnFloor){
      controlled.x=clamp(controlled.x+move.x*155*dt,72,888);
      controlled.y=clamp(controlled.y+move.y*155*dt,72,468);
      if(Math.hypot(move.x,move.y)>.05){controlled.movingThisFrame=true;controlled.stats.stamina=Math.max(0,controlled.stats.stamina-dt*1.2);}
    }else if(ball.owner&&ball.owner.side==='home'){
      movePlayer(controlled,ball.owner.x+35,ball.owner.y,dt,1);
    }
  }
  updateAI(dt);
  checkInjuryRisk(dt);
  updateBall(dt);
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
function pixelSprite(p,pose,frame){
 const skin=playerSkin(p),shadow='#34251f',hair='#211d24',jersey=p.color||'#e8c77b',trim=p.dark||'#243b38',accent='#f4e6c9';
 const key=['athletic-pixel-player-v3',jersey,trim,skin,pose,frame].join('|');if(spriteCache.has(key))return spriteCache.get(key);
 // 24x32 athletic pixel character: headband, sleeveless uniform, defined limbs, socks and high-top shoes.
 const c=document.createElement('canvas');c.width=24;c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 const px=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const swing=pose==='run'?[0,1,0,-1][frame%4]:pose==='jump'?-1:0;
 const raised=pose==='jump'||pose==='shoot';
 // Legs and shorts silhouette.
 px(7,18,10,8,shadow);px(8,18,8,7,trim);px(8,19,3,5,jersey);px(13,19,3,5,jersey);
 px(8+swing,24,3,4,skin);px(13-swing,24,3,4,skin);
 px(8+swing,26,3,5,'#f0eee6');px(13-swing,26,3,5,'#f0eee6');
 px(8+swing,27,3,1,'#b8c8d0');px(13-swing,27,3,1,'#b8c8d0');
 // High-top shoes with bright sole and team-color accents.
 px(6+swing,30,6,2,shadow);px(7+swing,29,5,2,'#e9e9e5');px(7+swing,30,4,1,jersey);px(13-swing,30,6,2,shadow);px(13-swing,29,5,2,'#e9e9e5');px(14-swing,30,4,1,jersey);
 // Arms: broad shoulders and visible forearms, with raised shooting/jumping pose.
 if(raised){
  px(4,11,3,5,skin);px(3,8,3,4,skin);px(2,6,3,3,skin);
  px(17,11,3,5,skin);px(18,8,3,4,skin);px(19,6,3,3,skin);
 }else{
  px(4,11+(pose==='run'?swing:0),3,8,skin);px(17,11-(pose==='run'?swing:0),3,8,skin);
  px(4,17+(pose==='run'?swing:0),3,3,'#a65e43');px(17,17-(pose==='run'?swing:0),3,3,'#a65e43');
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
 if(raised){px(20,3,3,3,'#a94e24');px(21,3,1,3,'#f0a04a');px(20,4,3,1,'#6b321d');}
 const out={canvas:c};spriteCache.set(key,out);return out;
}
let audioContext=null,sfxBus=null,musicBus=null,musicTimer=null,musicStep=0;
function ensureAudio(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;if(!audioContext){audioContext=new AC();sfxBus=audioContext.createGain();musicBus=audioContext.createGain();sfxBus.connect(audioContext.destination);musicBus.connect(audioContext.destination);}sfxBus.gain.setTargetAtTime(gameSettings.sfxVolume/100,audioContext.currentTime,.025);musicBus.gain.setTargetAtTime(gameSettings.musicVolume/100,audioContext.currentTime,.04);if(audioContext.state==='suspended')audioContext.resume();return true;}
function applyAudioSettings(){if(audioContext){sfxBus.gain.setTargetAtTime(gameSettings.sfxVolume/100,audioContext.currentTime,.025);musicBus.gain.setTargetAtTime(gameSettings.musicVolume/100,audioContext.currentTime,.04);}}
function playSfx(type){if(gameSettings.sfxVolume<=0||!ensureAudio())return;try{const now=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.connect(gain);gain.connect(sfxBus);const presets={pass:[540,760,.09,'triangle'],shot:[300,170,.18,'square'],score:[620,980,.28,'triangle'],steal:[420,880,.16,'square'],block:[180,90,.2,'sawtooth'],bounce:[150,95,.07,'sine'],buzzer:[480,240,.42,'sawtooth']};const q=presets[type]||presets.pass;osc.type=q[3];osc.frequency.setValueAtTime(q[0],now);osc.frequency.exponentialRampToValueAtTime(q[1],now+q[2]);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.16,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+q[2]);osc.start(now);osc.stop(now+q[2]+.02);}catch(e){console.warn('Audio unavailable',e);}}
function playMusicTone(frequency,duration=.19,level=.09,wave='square'){const now=audioContext.currentTime,osc=audioContext.createOscillator(),env=audioContext.createGain();osc.type=wave;osc.frequency.setValueAtTime(frequency,now);env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(level,now+.012);env.gain.exponentialRampToValueAtTime(.0001,now+duration);osc.connect(env);env.connect(musicBus);osc.start(now);osc.stop(now+duration+.02);}
function startMusic(){if(gameSettings.musicVolume<=0||musicTimer!==null||!ensureAudio())return;const melody=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,523.25,659.25,783.99,987.77,880,783.99,659.25,587.33];musicStep=0;musicTimer=setInterval(()=>{if(!running||paused||gameSettings.musicVolume<=0)return;const note=melody[musicStep%melody.length];playMusicTone(note,.2,.075,'square');if(musicStep%4===0)playMusicTone([130.81,146.83,164.81,146.83][Math.floor(musicStep/4)%4],.32,.11,'triangle');musicStep++;},250);}
function stopMusic(){if(musicTimer!==null){clearInterval(musicTimer);musicTimer=null;}}

function drawPlayer(p){
 const moving=!!p.movingThisFrame,hasBall=ball.owner===p,action=p.actionUntil&&p.actionUntil>performance.now()?p.action:null;
 const pose=action==='shoot'?'shoot':action==='jump'?'jump':moving?'run':hasBall?'dribble':'idle';
 const frame=pose==='run'?Math.floor(performance.now()/105)%4:pose==='dribble'?Math.floor(performance.now()/145)%4:pose==='idle'?Math.floor(performance.now()/420)%2:Math.floor(performance.now()/95)%3;
 const sprite=pixelSprite(p,pose,frame).canvas;
 ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));ctx.fillStyle='#39291f55';ctx.fillRect(-12,13,24,4);ctx.imageSmoothingEnabled=false;
 const lift=pose==='jump'?Math.abs(Math.sin(performance.now()/85))*7:pose==='shoot'?Math.abs(Math.sin(performance.now()/100))*4:0;
 ctx.drawImage(sprite,-18, -42-lift,36,48);
 if(p===controlled){ctx.strokeStyle='#fff4a6';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-5,22,27,0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
function drawPixelBall(){
 const bob=ball.owner?Math.abs(Math.sin(performance.now()/115))*3:0;const size=12;
 ctx.save();ctx.translate(Math.round(ball.x),Math.round(ball.y-ball.z-bob));ctx.rotate(Math.floor(performance.now()/85)%4*Math.PI/2);ctx.fillStyle='#a94e24';ctx.fillRect(-6,-6,12,12);ctx.fillStyle='#f6bd73';ctx.fillRect(-5,-6,10,2);ctx.fillRect(-5,4,10,2);ctx.fillRect(-1,-6,2,12);ctx.fillRect(-6,-1,12,2);ctx.fillStyle='#6b321d';ctx.fillRect(-4,-4,2,2);ctx.fillRect(3,2,2,2);ctx.restore();
}
function render(){
  ctx.save();ctx.clearRect(0,0,W,H);drawCourt();if(!customCourtReady)drawHoops();
  [...home,...away].sort((a,b)=>a.y-b.y).forEach(drawPlayer);
  drawPixelBall();
  ctx.restore();
}
function loop(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);

function setInGameMenu(active){
  document.body.classList.toggle('in-game',active);
  if(active){document.querySelectorAll('#franchise-panel.open,#coach-panel.open,#manage-panel.open,#season-panel.open,#bench-panel.open').forEach(panel=>panel.classList.remove('open'));}
  else{const panel=document.getElementById('bench-panel');if(panel)panel.classList.remove('open');}
}

document.getElementById('start-btn').addEventListener('click',()=>{
  if(!prepareHealthyLineup()){setMessage('NOT ENOUGH HEALTHY PLAYERS · TAKE REST DAYS');return;}
  activeCustomPlay=null;queuedCustomPlay=null;lastAssistPass=null;home.concat(benchPlayers,away).forEach(p=>{p.gameBox={pts:0,reb:0,ast:0};p.stats.minutesPlayed=0;});homeScore=0;awayScore=0;timeoutsRemaining=2;ui.timeout.textContent='TIMEOUT · 2';ui.timeout.disabled=false;elapsed=0;currentQuarter=1;remaining=gameSettings.quarterLength*60;inbound=null;shotClock=24;shotClockShotInFlight=false;ui.shotClock.textContent='24';ui.shotClock.classList.remove('urgent');ui.period.textContent='Q1';home.forEach(p=>{p.stats.minutesPlayed=0;p.stats.lastDevelopment='';});ui.home.textContent='0';ui.away.textContent='0';ui.clock.textContent=gameSettings.quarterLength+':00';
  home.forEach((p,i)=>{p.x=homeSpots[i][0];p.y=homeSpots[i][1];});
  away.forEach((p,i)=>{p.x=awaySpots[i][0];p.y=awaySpots[i][1];});
  controlled=home[0];move={x:0,y:0};aiTimer=1.5;stealCooldown=0;
  givePossession('home',controlled);running=true;paused=false;startMusic();setInGameMenu(true);controls.setActionsVisible(true);const statsPanel=document.getElementById('player-stats');if(statsPanel)statsPanel.style.display='none';
  ui.overlay.classList.add('hidden');ui.overlay.classList.remove('pregame-ready');document.getElementById('pregame-back-btn').hidden=true;ui.pause.classList.add('hidden');setMessage('TIP OFF!');
});
document.getElementById('pregame-back-btn').addEventListener('click',()=>{ui.overlay.classList.add('hidden');ui.overlay.classList.remove('pregame-ready');document.getElementById('pregame-back-btn').hidden=true;document.getElementById('career-home').hidden=false;document.querySelector('.manager-start-panel small').hidden=false;seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');seasonActionBar.classList.add('visible');});
document.getElementById('timeout-btn').addEventListener('click',()=>{if(!running||paused||!inbound||timeoutsRemaining<=0)return;timeoutsRemaining--;defensePicker.value=managerData.defensiveScheme||'Man-to-man';home.concat(benchPlayers).forEach(p=>p.stats.stamina=Math.min(100,p.stats.stamina+10));paused=true;refreshBreakStats();controls.setActionsVisible(false);document.getElementById('timeout-title').textContent='TIMEOUT';document.getElementById('timeout-message').textContent=timeoutsRemaining+' TIMEOUT'+(timeoutsRemaining===1?'':'S')+' REMAINING';ui.pause.classList.remove('hidden');ui.timeout.textContent=timeoutsRemaining>0?'TIMEOUT · '+timeoutsRemaining:'NO TIMEOUTS';ui.timeout.disabled=timeoutsRemaining<=0;});
const breakStats=document.createElement('div');breakStats.style.cssText='max-height:30vh;overflow:auto;text-align:left;font-size:12px';document.getElementById('resume-btn').before(breakStats);
function refreshBreakStats(){refreshOffense();breakStats.replaceChildren();const score=document.createElement('p');score.textContent=homeTeam.name+' '+homeScore+' – '+awayScore+' '+awayTeam.name;breakStats.append(score);[home.concat(benchPlayers),away].forEach((team,i)=>{const totals=team.reduce((a,p)=>{const b=gameStat(p);return {pts:a.pts+b.pts,reb:a.reb+b.reb,ast:a.ast+b.ast};},{pts:0,reb:0,ast:0});const h=document.createElement('strong');h.textContent=(i?awayTeam.name:homeTeam.name)+' · '+totals.pts+' PTS · '+totals.reb+' REB · '+totals.ast+' AST';breakStats.append(h);team.forEach(p=>{const b=gameStat(p),row=document.createElement('div');row.textContent=p.name+' · '+b.pts+' PTS · '+b.reb+' REB · '+b.ast+' AST'+(!i?' · '+Math.round(p.stats.stamina)+'% stamina · '+(p.stats.minutesPlayed||0).toFixed(1)+' MIN':'');breakStats.append(row);});});}
const breakSub=document.createElement('button');breakSub.textContent='SUBSTITUTIONS';breakSub.onclick=()=>{renderBenchPanel();benchPanel.style.zIndex='10000';benchPanel.classList.add('open');};document.getElementById('resume-btn').before(breakSub);
function offenseSelect(label,key,values){const el=document.createElement('select');el.setAttribute('aria-label',label);values.forEach(v=>el.add(new Option(v,v)));el.value=managerData[key]||values[0];el.onchange=()=>{managerData[key]=el.value;saveCareer();};document.getElementById('resume-btn').before(el);return el;}
const offensePicker=offenseSelect('Offensive tactic','offensiveScheme',['Balanced','Inside scoring','Perimeter shooting','Pick-and-roll','Isolation','Post-up','Fast breaks']);
const pacePicker=offenseSelect('Offensive pace','offensivePace',['Normal','Slow','Fast']);
const scorerPicker=offenseSelect('Preferred scorer','preferredScorer',['No preference']);
function refreshOffense(){offensePicker.value=managerData.offensiveScheme||'Balanced';pacePicker.value=managerData.offensivePace||'Normal';scorerPicker.replaceChildren(new Option('No preferred scorer','No preference'));home.concat(benchPlayers).forEach(p=>scorerPicker.add(new Option(p.name,p.name)));scorerPicker.value=managerData.preferredScorer||'No preference';}
const defensePicker=document.createElement('select');defensePicker.setAttribute('aria-label','Defensive tactics');['Man-to-man','2–3 zone','1–3–1 zone','Full-court press','Trap defense'].forEach(v=>defensePicker.add(new Option(v,v)));defensePicker.onchange=()=>{managerData.defensiveScheme=defensePicker.value;saveCareer();};document.getElementById('resume-btn').before(defensePicker);
const designerButton=document.createElement('button');designerButton.textContent='DRAW UP PLAY';designerButton.onclick=openPlayDesigner;document.getElementById('resume-btn').before(designerButton);
let quarterBreak=false;
let doubleTeamActive=false;
const doubleTeamButton=document.createElement('button');doubleTeamButton.textContent='DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed','false');doubleTeamButton.style.cssText='position:fixed;right:12px;top:140px;z-index:30;display:none';document.body.append(doubleTeamButton);
doubleTeamButton.onclick=()=>{if(!running||paused||inbound||possession!=='away')return;doubleTeamActive=!doubleTeamActive;doubleTeamButton.textContent=doubleTeamActive?'RELEASE DOUBLE':'DOUBLE TEAM';doubleTeamButton.setAttribute('aria-pressed',String(doubleTeamActive));};
const runPlayButton=document.createElement('button');runPlayButton.textContent='PLAYS';runPlayButton.style.cssText='position:fixed;right:12px;top:100px;z-index:30;display:none';document.body.append(runPlayButton);runPlayButton.onclick=()=>{if(!running||paused)return;const lib=customPlayLibrary();if(!lib.length){setMessage('NO SAVED PLAYS');return;}const choice=prompt(lib.map((p,i)=>(i+1)+'. '+p.name).join('\n'));const p=lib[Number(choice)-1];if(p)queuedCustomPlay=JSON.parse(JSON.stringify(p));};
document.getElementById('resume-btn').addEventListener('click',()=>{quarterBreak=false;benchPanel.classList.remove('open');benchPanel.style.zIndex='';paused=false;controls.setActionsVisible(true);ui.pause.classList.add('hidden');if(gameSettings.musicVolume>0)startMusic();});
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
  ...home[0],x:0,y:0,homeX:0,homeY:0,number:30+index,name,position:'RESERVE',
  stats:{...createPlayerStats(5+index),salary:725000+index*125000},hasBall:false
}));
let selectedSubSlot = 0;
function teamPayroll(){return homeTeam.roster.reduce((sum,name)=>sum+playerSalary(name),0)+coaching.headCoach.salary+coaching.trainer.salary;}
function renderBenchPanel() {
  benchPanel.replaceChildren();
  const heading=document.createElement('h3');heading.textContent='TEAM SUBSTITUTIONS';benchPanel.appendChild(heading);
  const status=document.createElement('div');status.className='bench-status';status.textContent='ON COURT: 5  |  RESERVES: '+benchPlayers.length;benchPanel.appendChild(status);
  home.forEach((player,index)=>{
    const row=document.createElement('div');row.className='sub-row';
    const info=document.createElement('div');const name=document.createElement('strong');name.textContent=player.name;
    const meta=document.createElement('small');meta.textContent=lineupPositions[index]+' · #'+player.number+(player.stats.injuryDaysRemaining>0?' · INJURED '+player.stats.injuryDaysRemaining+'D':'')+(selectedSubSlot===index?' · SELECTED':'');
    info.append(name,meta);const action=document.createElement('button');action.type='button';action.textContent=selectedSubSlot===index?'SELECTED':'SELECT SLOT';
    action.addEventListener('click',()=>{selectedSubSlot=index;renderBenchPanel();});row.append(info,action);benchPanel.appendChild(row);
  });
  if(!running){const auto=document.createElement('button');auto.textContent='AUTO LINEUP';auto.onclick=()=>{const score=(p,i)=>{const a=p.stats;return playerProfileOverall(a)+a.stamina*.2+([a.passing+a.speed,a.shooting+a.speed,a.shooting+a.defense,a.strength+a.rebounding,a.height+a.rebounding][i]||0)*.35;};for(let i=0;i<5;i++){let best=-1;benchPlayers.forEach((p,j)=>{if(!p.stats.injuryDaysRemaining&&(best<0||score(p,i)>score(benchPlayers[best],i)))best=j;});if(best>=0&&(home[i].stats.injuryDaysRemaining||score(benchPlayers[best],i)>score(home[i],i)))makeSubstitution(i,best);}renderBenchPanel();};benchPanel.appendChild(auto);}
  const reserveHeading=document.createElement('h3');reserveHeading.textContent='BENCH · '+benchPlayers.length+' PLAYERS';reserveHeading.style.marginTop='14px';benchPanel.appendChild(reserveHeading);
  benchPlayers.forEach((player,index)=>{
    const row=document.createElement('div');row.className='sub-row';const info=document.createElement('div');
    const name=document.createElement('strong');name.textContent=player.name;const meta=document.createElement('small');meta.textContent='RESERVE · #'+player.number+' · OVR '+Math.round((player.stats.shooting+player.stats.finishing+player.stats.strength)/3)+(player.stats.injuryDaysRemaining>0?' · INJURED '+player.stats.injuryDaysRemaining+'D':'');
    info.append(name,meta);const action=document.createElement('button');action.type='button';action.textContent=player.stats.injuryDaysRemaining>0?'OUT':'SUB IN';action.disabled=player.stats.injuryDaysRemaining>0;action.addEventListener('click',()=>makeSubstitution(selectedSubSlot,index));row.append(info,action);benchPanel.appendChild(row);
  });
  const close=document.createElement('button');close.type='button';close.className='close-bench';close.textContent='CLOSE';close.addEventListener('click',()=>benchPanel.classList.remove('open'));benchPanel.appendChild(close);
}
function makeSubstitution(slot,reserveIndex){
  if(running&&!inbound&&!quarterBreak)return;
  if(slot<0||slot>=home.length||reserveIndex<0||reserveIndex>=benchPlayers.length)return;
  const outgoing=home[slot],incoming=benchPlayers[reserveIndex];
  if(incoming.stats.injuryDaysRemaining>0){setMessage(incoming.name.toUpperCase()+' IS INJURED · '+incoming.stats.injuryDaysRemaining+' DAYS');return;}
  incoming.x=outgoing.x;incoming.y=outgoing.y;incoming.homeX=outgoing.homeX;incoming.homeY=outgoing.homeY;
  incoming.speed=outgoing.speed;incoming.side='home';incoming.color=homeTeam.primary;incoming.dark=homeTeam.secondary;incoming.hasBall=outgoing.hasBall;incoming.position=lineupPositions[slot];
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
function rebuildTeams(){lineup=getLineup(homeTeam);home=makeTeam(homeSpots,homeTeam.primary,homeTeam.secondary,'home',lineup.starters);away=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));benchPlayers=homeTeam.roster.slice(5).map((name,index)=>({...home[0],x:0,y:0,homeX:0,homeY:0,number:30+index,name,position:'RESERVE',stats:{...createPlayerStats(5+index),salary:725000+index*125000},hasBall:false}));controlled=home[0];ball={x:controlled.x,y:controlled.y-18,z:0,owner:controlled,flight:0,start:null,end:null,shot:false,made:false,points:2,vx:0,vy:0,vz:0,bounces:0,lastShotSide:null,shooter:null,looseControlAssigned:false};possession='home';ui.homeName.textContent=(homeTeam.city+' '+homeTeam.name).toUpperCase();ui.awayName.textContent=(awayTeam.city+' '+awayTeam.name).toUpperCase();const m=document.querySelector('.matchup');if(m)m.innerHTML='<span>'+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'</span><b>VS</b><span>'+awayTeam.city.toUpperCase()+' '+awayTeam.name.toUpperCase()+'</span>';}
function rebuildOpponent(){away=makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away',awayTeam.roster.slice(0,5));ui.awayName.textContent=(awayTeam.city+' '+awayTeam.name).toUpperCase();const m=document.querySelector('.matchup');if(m)m.innerHTML='<span>'+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'</span><b>VS</b><span>'+awayTeam.city.toUpperCase()+' '+awayTeam.name.toUpperCase()+'</span>'; }
function renderFranchisePanel(){franchisePanel.replaceChildren();const h=document.createElement('strong');h.textContent='SELECT YOUR FRANCHISE';franchisePanel.appendChild(h);const l=document.createElement('label');l.textContent='YOUR TEAM';franchisePanel.appendChild(l);const hs=document.createElement('select');TEAMS.forEach(t=>{const o=document.createElement('option');o.value=t.short;o.textContent=t.city+' '+t.name;hs.appendChild(o);});hs.value=homeTeam.short;franchisePanel.appendChild(hs);const l2=document.createElement('label');l2.textContent='EXHIBITION OPPONENT';franchisePanel.appendChild(l2);const as=document.createElement('select');TEAMS.filter(t=>t!==homeTeam).forEach(t=>{const o=document.createElement('option');o.value=t.short;o.textContent=t.city+' '+t.name;as.appendChild(o);});as.value=awayTeam.short;franchisePanel.appendChild(as);const apply=document.createElement('button');apply.textContent='APPLY TEAM CHOICES';apply.addEventListener('click',()=>{if(running)return;homeTeam=TEAMS.find(t=>t.short===hs.value);awayTeam=TEAMS.find(t=>t.short===as.value&&t.short!==hs.value)||TEAMS.find(t=>t!==homeTeam);rebuildTeams();franchisePanel.classList.remove('open');saveCareer();});franchisePanel.appendChild(apply);const close=document.createElement('button');close.textContent='CLOSE';close.addEventListener('click',()=>franchisePanel.classList.remove('open'));franchisePanel.appendChild(close);}
franchiseToggle.addEventListener('click',()=>{if(running){setMessage('FINISH THE GAME BEFORE CHANGING FRANCHISE');return;}renderFranchisePanel();franchisePanel.classList.toggle('open');});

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
 allPlayers.forEach(player=>{const row=document.createElement('div');row.className='roster-row';const info=document.createElement('div');const name=document.createElement('strong');name.textContent=player.name;const meta=document.createElement('small');meta.textContent=(home.includes(player)?'ACTIVE':'RESERVE')+' · #'+player.number+' · Morale '+player.stats.morale+'/100'+(player.stats.injuryDaysRemaining>0?' · INJURED: '+player.stats.injury+' ('+player.stats.injuryDaysRemaining+' days)':' · FIT');info.append(name,meta);const controls=document.createElement('div');controls.style.textAlign='right';const salary=document.createElement('strong');salary.textContent='$'+player.stats.salary.toLocaleString();const adjust=document.createElement('div');const down=document.createElement('button');down.textContent='−$50K';down.style.margin='3px 3px 0 0';down.addEventListener('click',()=>{player.stats.salary=Math.max(300000,player.stats.salary-50000);renderManagementPanel();});const up=document.createElement('button');up.textContent='+$50K';up.style.margin='3px 0 0 0';up.addEventListener('click',()=>{player.stats.salary=Math.min(5000000,player.stats.salary+50000);renderManagementPanel();});adjust.append(down,up);controls.append(salary,adjust);row.append(info,controls);managePanel.appendChild(row);});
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
const seasonState={round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1};
const managerCareer={name:'Manager',careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]};
function managerCareerRecordGame(game){const key=seasonState.seasonNumber+'-'+game.round+'-'+game.home+'-'+game.away;if(managerCareer.countedGames.includes(key))return;managerCareer.countedGames.push(key);const won=(game.home===homeTeam.short&&game.homeScore>game.awayScore)||(game.away===homeTeam.short&&game.awayScore>game.homeScore);if(won){managerCareer.regularWins++;managerCareer.currentWinStreak++;managerCareer.longestWinStreak=Math.max(managerCareer.longestWinStreak,managerCareer.currentWinStreak);}else{managerCareer.regularLosses++;managerCareer.currentWinStreak=0;}if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);}
function managerCareerRecordPlayoffSeries(){Object.entries(seasonState.series||{}).forEach(([key,series])=>{if(!series||!series.done||![series.a,series.b].includes(homeTeam.short))return;const id=seasonState.seasonNumber+'-'+key;if(managerCareer.countedPlayoffSeries.includes(id))return;managerCareer.countedPlayoffSeries.push(id);if(series.winner===homeTeam.short)managerCareer.playoffSeriesWins++;else managerCareer.playoffSeriesLosses++;});}
function managerCareerAddAward(type,season,team){if(managerCareer.awards.some(a=>a.type===type&&a.season===season&&a.team===team))return;managerCareer.awards.unshift({type,season,team});}
function managerCareerArchiveSeason(){if(managerCareer.archivedSeasons.includes(seasonState.seasonNumber))return;const standing=seasonState.standings[homeTeam.short]||{w:0,l:0};const qualified=!!(seasonState.playoffSeeds&&Object.values(seasonState.playoffSeeds).some(list=>list.includes(homeTeam.short)));const playoffResult=seasonState.champion===homeTeam.short?'LEAGUE CHAMPION':(seasonState.eastFinal?.winner===homeTeam.short?'EASTERN CHAMPION':seasonState.westFinal?.winner===homeTeam.short?'WESTERN CHAMPION':qualified?'PLAYOFFS':'REGULAR SEASON');const championTeam=seasonTeamByCode[seasonState.champion]||null;managerCareer.history.unshift({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:standing.w,losses:standing.l,playoffResult,champion:seasonState.champion===homeTeam.short,championTeam:championTeam?championTeam.short:null,championCity:championTeam?championTeam.city:null,championName:championTeam?championTeam.name:null,awards:managerCareer.awards.filter(a=>a.season===seasonState.seasonNumber&&a.team===homeTeam.short).map(a=>a.type)});managerCareer.playerSeasonHistory=managerCareer.playerSeasonHistory||[];managerCareer.playerSeasonHistory.push({season:seasonState.seasonNumber,players:Object.entries(seasonState.playerStats||{}).map(([id,p])=>({...p,team:id.slice(0,id.lastIndexOf('-'))}))});managerCareer.playerGameHistory=managerCareer.playerGameHistory||[];managerCareer.playerGameHistory.push(...(seasonState.playerGameHistory||[]).map(line=>({...line})));managerCareer.archivedSeasons.push(seasonState.seasonNumber);managerCareer.seasonsManaged=managerCareer.history.length;if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);}
function managerCareerAddPlayerAward(type,player,team){managerCareer.playerAwards=managerCareer.playerAwards||[];if(managerCareer.playerAwards.some(a=>a.type===type&&a.player===player&&a.season===seasonState.seasonNumber))return;managerCareer.playerAwards.push({type,player,team,season:seasonState.seasonNumber});}
function managerCareerGeneratePlayerAwards(){const entries=Object.entries(seasonState.playerStats||{}).map(([id,p])=>({...p,team:id.slice(0,id.lastIndexOf('-'))})).filter(p=>p.gp>=10);if(!entries.length)return;const ppg=p=>p.pts/(p.gp||1),rpg=p=>p.reb/(p.gp||1),apg=p=>p.ast/(p.gp||1),dpg=p=>(p.stl+p.blk)/(p.gp||1);const award=(type,player)=>managerCareerAddPlayerAward(type,player.name,player.team);award('MVP',entries.slice().sort((a,b)=>ppg(b)-ppg(a))[0]);award('DEFENSIVE PLAYER OF THE YEAR',entries.slice().sort((a,b)=>dpg(b)-dpg(a))[0]);award('SCORING LEADER',entries.slice().sort((a,b)=>ppg(b)-ppg(a))[0]);award('REBOUNDING LEADER',entries.slice().sort((a,b)=>rpg(b)-rpg(a))[0]);award('ASSIST LEADER',entries.slice().sort((a,b)=>apg(b)-apg(a))[0]);['Eastern','Western'].forEach(conf=>{entries.filter(p=>seasonTeamByCode[p.team]?.conference===conf).sort((a,b)=>ppg(b)-ppg(a)).slice(0,5).forEach(p=>award('ALL-STAR',p));});entries.slice().sort((a,b)=>ppg(b)-ppg(a)).slice(0,5).forEach(p=>award('ALL-LEAGUE',p));entries.slice().sort((a,b)=>dpg(b)-dpg(a)).slice(0,5).forEach(p=>award('ALL-DEFENSIVE',p));}
function managerCareerCompleteSeason(){managerCareerRecordPlayoffSeries();managerCareerGeneratePlayerAwards();if(seasonState.champion===homeTeam.short){managerCareer.championships++;managerCareerAddAward('LEAGUE CHAMPION',seasonState.seasonNumber,homeTeam.short);}if(seasonState.eastFinal?.winner===homeTeam.short||seasonState.westFinal?.winner===homeTeam.short){managerCareer.conferenceTitles++;managerCareerAddAward('CONFERENCE CHAMPION',seasonState.seasonNumber,homeTeam.short);}managerCareerArchiveSeason();}
function managerCareerGiveCoachAward(){const best=TEAMS.slice().sort((a,b)=>{const x=seasonState.standings[a.short]||{w:0,l:0},y=seasonState.standings[b.short]||{w:0,l:0};return (y.w/(y.w+y.l||1))-(x.w/(x.w+x.l||1))||y.w-x.w;})[0];if(best&&best.short===homeTeam.short)managerCareerAddAward('COACH OF THE YEAR',seasonState.seasonNumber,homeTeam.short);}


const freeAgents=[{name:'Darius Vaughn',position:'PG',overall:76,salary:1250000},{name:'Malik Rivers',position:'SG',overall:74,salary:1100000},{name:'Trey Coleman',position:'SF',overall:78,salary:1450000},{name:'Andre Bishop',position:'PF',overall:75,salary:1200000},{name:'Cameron Stone',position:'C',overall:77,salary:1350000},{name:'Jalen Price',position:'SG',overall:72,salary:850000}];
const managerData={cash:8000000,sponsorIncome:1100000,ticketIncome:350000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[],tradeHistory:[]};
function defaultContract(name,salary){return managerData.contracts[name]||{salary:salary||650000,years:2,bonus:0};}
function activePlayerByName(name){return home.concat(benchPlayers).find(p=>p.name===name)||null;}
function playerSalary(name){const p=activePlayerByName(name);return defaultContract(name,p?.stats?.salary).salary;}

function playerOverall(p){return Math.round((p.stats.shooting+p.stats.finishing+p.stats.strength)/3);}
function settleFranchiseGame(playedByUser=true){if(playedByUser)managerData.coachingCredentials=(managerData.coachingCredentials||0)+1;coaching.day++;}
function saveManagerState(){return JSON.parse(JSON.stringify(managerData));}

const CAREER_SAVE_KEY='retro-hoops-career-v1';
let careerStarted=false;
function saveCareer(){if(!careerStarted)return false;try{const payload={version:1,franchise:homeTeam.short,opponent:awayTeam.short,teamRosters:TEAMS.map(t=>({short:t.short,roster:t.roster.slice()})),homePlayers:home.map(p=>({name:p.name,stats:p.stats})),benchPlayers:benchPlayers.map(p=>({name:p.name,stats:p.stats})),freeAgents,coaching,managerData,managerCareer,seasonState};localStorage.setItem(CAREER_SAVE_KEY,JSON.stringify(payload));ui.status.textContent='SAVED';return true;}catch(e){ui.status.textContent='SAVE ERROR';console.warn('Career save failed',e);return false;}}
window.addEventListener('pagehide',()=>saveCareer());
window.addEventListener('beforeunload',()=>saveCareer());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveCareer();});
// Safety-net autosave: keeps the latest career state even if a UI action misses an explicit save.
setInterval(()=>{if(careerStarted)saveCareer();},5000);
function loadCareer(){try{const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return false;const d=JSON.parse(raw);if(!d||d.version!==1||!Array.isArray(d.teamRosters)||!d.seasonState)return false;d.teamRosters.forEach(x=>{const t=TEAMS.find(v=>v.short===x.short);if(t&&Array.isArray(x.roster))t.roster=x.roster.slice(0,40);});homeTeam=TEAMS.find(t=>t.short===d.franchise)||homeTeam;awayTeam=TEAMS.find(t=>t.short===d.opponent&&t!==homeTeam)||TEAMS.find(t=>t.short==='LA'&&t!==homeTeam)||TEAMS.find(t=>t!==homeTeam);rebuildTeams();(d.homePlayers||[]).forEach(x=>{const p=home.find(v=>v.name===x.name);if(p&&x.stats)p.stats={...p.stats,...x.stats};});(d.benchPlayers||[]).forEach(x=>{const p=benchPlayers.find(v=>v.name===x.name);if(p&&x.stats)p.stats={...p.stats,...x.stats};});if(Array.isArray(d.freeAgents))freeAgents.splice(0,freeAgents.length,...d.freeAgents);if(d.coaching)Object.assign(coaching,d.coaching);if(d.managerData)Object.assign(managerData,d.managerData);if(d.managerCareer)Object.assign(managerCareer,d.managerCareer);managerCareer.careerStartSeason=Number(managerCareer.careerStartSeason)||1;managerCareer.currentWinStreak=Number(managerCareer.currentWinStreak)||0;managerCareer.longestWinStreak=Number(managerCareer.longestWinStreak)||0;managerCareer.teamsManaged=managerCareer.teamsManaged||[];managerCareer.awards=managerCareer.awards||[];managerCareer.history=managerCareer.history||[];managerCareer.countedGames=managerCareer.countedGames||[];managerCareer.countedPlayoffSeries=managerCareer.countedPlayoffSeries||[];managerCareer.archivedSeasons=managerCareer.archivedSeasons||[];managerCareer.playerSeasonHistory=managerCareer.playerSeasonHistory||[];managerCareer.playerGameHistory=managerCareer.playerGameHistory||[];managerCareer.playerAwards=managerCareer.playerAwards||[];managerCareer.seasonsManaged=managerCareer.history.length;managerData.coachingCredentials=Number(managerData.coachingCredentials)||0;managerData.salaryCap=Number(managerData.salaryCap)||30000000;managerData.scoutedPlayers=managerData.scoutedPlayers||{};managerData.scoutingReports=managerData.scoutingReports||[];managerData.tradeHistory=managerData.tradeHistory||[];Object.assign(seasonState,d.seasonState);if(Array.isArray(seasonState.hallOfFame)&&seasonState.hallOfFame.some(e=>!e.playerId&&!e.playerName)){seasonState.championHistory=seasonState.championHistory||[];seasonState.championHistory.push(...seasonState.hallOfFame.filter(e=>!e.playerId&&!e.playerName));seasonState.hallOfFame=seasonState.hallOfFame.filter(e=>e.playerId||e.playerName);}seasonState.playerGameHistory=Array.isArray(seasonState.playerGameHistory)?seasonState.playerGameHistory:[];seasonState.hallOfFame=Array.isArray(seasonState.hallOfFame)?seasonState.hallOfFame:[];seasonState.retiredPlayers=Array.isArray(seasonState.retiredPlayers)?seasonState.retiredPlayers:[];seasonState.championHistory=Array.isArray(seasonState.championHistory)?seasonState.championHistory:[];if(!Number.isFinite(seasonState.scoutingLimit))seasonState.scoutingLimit=5+2*(Math.max(1,Math.min(5,coaching.headCoach.level||1))-1);if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=seasonState.scoutingLimit;seasonState.trainingAssignments=seasonState.trainingAssignments||{};Object.values(seasonState.playerStats||{}).forEach(p=>{['starts','min','oreb','dreb','blk','tov','pf','fgm','fga','tpm','tpa','ftm','fta'].forEach(k=>{if(!Number.isFinite(p[k]))p[k]=0;});});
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
seasonState.hallOfFame=seasonState.hallOfFame||[];if(['scouting','contracts'].includes(seasonState.view))seasonState.view='freeagents';seasonState.dashboardConference=seasonState.dashboardConference||homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');ui.status.textContent='CAREER LOADED';return true;}catch(e){console.warn('Career load failed',e);return false;}}
const seasonTeamByCode=Object.fromEntries(TEAMS.map(t=>[t.short,t]));
function makeRoundRobin(list){
 const rotation=list.slice();if(rotation.length%2)rotation.push(null);const rounds=[];const n=rotation.length;const homeCount=Object.fromEntries(list.map(t=>[t.short,0]));
 for(let r=0;r<n-1;r++){const games=[];for(let i=0;i<n/2;i++){const a=rotation[i],b=rotation[n-1-i];if(a&&b){const aHome=homeCount[a.short]<homeCount[b.short]||(homeCount[a.short]===homeCount[b.short]&&(r+i)%2===0);const home=aHome?a:b,away=aHome?b:a;games.push({home:home.short,away:away.short,played:false,homeScore:null,awayScore:null});homeCount[home.short]++;}}rounds.push(games);rotation.splice(1,0,rotation.pop());}
 return rounds;
}
function buildSeasonSchedule(){
 // 20 teams create a 19-round single round robin: every franchise meets all 19 opponents once.
 // The circle rotation already gives each team either 9 or 10 home games (the closest possible balance).
 const rounds=makeRoundRobin(TEAMS);
 // Natural pro-basketball rhythm: back-to-backs, single rest days and occasional two-day breaks.
 const gameDays=[1,2,4,5,7,8,10,11,13,14,16,17,19,20,22,23,25,27,30];
 seasonState.fixtures=rounds.map((games,index)=>({round:index+1,day:gameDays[index],games}));
}
function initSeasonStats(){
 seasonState.standings=Object.fromEntries(TEAMS.map(t=>[t.short,{w:0,l:0,pf:0,pa:0,conference:t.conference}]));
 seasonState.playerStats={};seasonState.playerGameHistory=seasonState.playerGameHistory||[];TEAMS.forEach(t=>{t.roster.forEach((name,i)=>{const id=t.short+'-'+i;seasonState.playerStats[id]={team:t.short,name,gp:0,starts:0,min:0,pts:0,oreb:0,dreb:0,reb:0,ast:0,stl:0,blk:0,tov:0,pf:0,fgm:0,fga:0,tpm:0,tpa:0,ftm:0,fta:0};});});
}
function seasonRandomScore(team,opponent){const base=82+Math.round((team.roster.length+opponent.roster.length)/2);return Math.max(65,base+Math.floor(Math.random()*34)-17);}
function updateSeasonPlayerStats(team,score,game,opponentScore){
 const players=team.roster.map((name,i)=>seasonState.playerStats[team.short+'-'+i]).filter(Boolean);
 let pointsLeft=score,rebLeft=35+Math.floor(Math.random()*16),astLeft=17+Math.floor(Math.random()*14);
 players.forEach((p,i)=>{p.gp++;p.starts+=i<5?1:0;p.min+=i<5?24+Math.floor(Math.random()*10):8+Math.floor(Math.random()*10);const share=i<5?1.15:.55;const pts=i===4?Math.min(pointsLeft,Math.floor(score*.22)):Math.min(pointsLeft,Math.floor((score*.78/5)*share));p.pts+=pts;pointsLeft-=pts;const reb=i<5?Math.floor(rebLeft/5):Math.floor(Math.random()*3);p.reb+=reb;p.oreb+=Math.floor(reb*.28);p.dreb+=reb-Math.floor(reb*.28);rebLeft-=reb;const ast=i<5?Math.floor(astLeft/5):Math.floor(Math.random()*2);p.ast+=ast;astLeft-=ast;const stl=Math.random()<.45?1:0,blk=Math.random()<.32?1:0,tov=Math.floor(Math.random()*3),pf=Math.floor(Math.random()*3);p.stl+=stl;p.blk+=blk;p.tov+=tov;p.pf+=pf;const fga=Math.max(1,Math.round(pts/(1.1+Math.random()*.5)));const fgm=Math.min(fga,Math.round(fga*(.38+Math.random()*.18)));const tpa=Math.floor(fga*(.2+Math.random()*.2));const tpm=Math.min(tpa,Math.round(tpa*(.25+Math.random()*.18)));const fta=Math.max(0,Math.round(pts*.16));const ftm=Math.min(fta,Math.round(fta*(.65+Math.random()*.25)));p.fga+=fga;p.fgm+=fgm;p.tpa+=tpa;p.tpm+=tpm;p.fta+=fta;p.ftm+=ftm;if(game){const opponent=game.home===team.short?game.away:game.home;seasonState.playerGameHistory=seasonState.playerGameHistory||[];seasonState.playerGameHistory.push({season:seasonState.seasonNumber,game:Number(game.round||seasonState.round+1),team:team.short,name:p.name,opponent,score,opponentScore:Number(opponentScore)||0,pts,reb,ast,stl,blk,tov,pf,min:p.min});}});
}
playNextButton.addEventListener('click',()=>advanceDashboardDay());

function playNextFranchiseFixture(){if(seasonState.phase!=='regular'||running)return;let round=seasonState.fixtures[seasonState.round];while(round&&round.games.every(g=>g.played)&&seasonState.round<19){seasonState.round++;round=seasonState.fixtures[seasonState.round];}if(!round){if(seasonState.round>=19&&seasonState.phase==='regular')startPlayoffs();renderSeasonPanel();return;}const fixture=round.games.find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));if(!fixture){simulateRound(round);seasonState.round++;if(seasonState.round===19)startPlayoffs();seasonState.lastResult='Round simulated.';saveCareer();renderSeasonPanel();return;}activeSeasonFixture=fixture;awayTeam=seasonTeamByCode[fixture.home===homeTeam.short?fixture.away:fixture.home];rebuildOpponent();ui.overlay.classList.remove('hidden');ui.overlay.classList.add('pregame-ready');document.querySelector('#start-btn').hidden=false;document.querySelector('#start-btn').textContent='TIP OFF';document.getElementById('pregame-back-btn').hidden=false;document.querySelector('.manager-start-panel .eyebrow').textContent='SEASON GAME';document.querySelector('.manager-start-panel h1').innerHTML=homeTeam.name+' <em>VS</em> '+awayTeam.name;document.querySelector('.manager-start-panel p').textContent='Your starting five are ready.';document.getElementById('career-home').hidden=true;document.getElementById('team-picker').hidden=true;document.querySelector('.manager-start-panel small').hidden=true;seasonPanel.classList.remove('open');seasonActionBar.classList.remove('visible');setMessage('SEASON GAME · '+homeTeam.name+' VS '+awayTeam.name);}
function completeSeasonFixture(){const g=activeSeasonFixture;if(!g)return;const franchiseIsHome=g.home===homeTeam.short;g.homeScore=franchiseIsHome?homeScore:awayScore;g.awayScore=franchiseIsHome?awayScore:homeScore;g.played=true;if(g.home===homeTeam.short||g.away===homeTeam.short)managerCareerRecordGame({...g,round:seasonState.round+1});const sh=seasonState.standings[g.home],sa=seasonState.standings[g.away];sh.pf+=g.homeScore;sh.pa+=g.awayScore;sa.pf+=g.awayScore;sa.pa+=g.homeScore;if(g.homeScore>g.awayScore){sh.w++;sa.l++;}else{sa.w++;sh.l++;}updateSeasonPlayerStats(seasonTeamByCode[g.home],g.homeScore,g,g.awayScore);updateSeasonPlayerStats(seasonTeamByCode[g.away],g.awayScore,g,g.homeScore);const round=seasonState.fixtures[seasonState.round];if(round){simulateRound(round);seasonState.round++;}if(seasonState.round===19)startPlayoffs();seasonState.lastResult='Your game: '+homeTeam.name+' '+homeScore+' – '+awayScore+' '+awayTeam.name+'. Other games in the round were simulated.';activeSeasonFixture=null;settleFranchiseGame();saveCareer();}
function simulateRound(round){
 if(!round)return;let franchiseFixtureSimulated=false;round.games.forEach(g=>{if(g.played)return;if(g.home===homeTeam.short||g.away===homeTeam.short)franchiseFixtureSimulated=true;const a=seasonTeamByCode[g.home],b=seasonTeamByCode[g.away];let as=seasonRandomScore(a,b),bs=seasonRandomScore(b,a);if(as===bs)as++;
  g.homeScore=as;g.awayScore=bs;g.played=true;if(g.home===homeTeam.short||g.away===homeTeam.short)managerCareerRecordGame({...g,round:seasonState.round+1});const sa=seasonState.standings[g.home],sb=seasonState.standings[g.away];sa.pf+=as;sa.pa+=bs;sb.pf+=bs;sb.pa+=as;if(as>bs){sa.w++;sb.l++;}else{sb.w++;sa.l++;}updateSeasonPlayerStats(a,as,g,bs);updateSeasonPlayerStats(b,bs,g,as);
  });if(franchiseFixtureSimulated)settleFranchiseGame(false);
}
function sortedConference(conf){return TEAMS.filter(t=>t.conference===conf).sort((a,b)=>{const x=seasonState.standings[a.short],y=seasonState.standings[b.short];return y.w-x.w||(y.pf-y.pa)-(x.pf-x.pa);});}
function startPlayoffs(){seasonState.phase='playoffs';seasonState.playoffSeeds={Eastern:sortedConference('Eastern').slice(0,4).map(t=>t.short),Western:sortedConference('Western').slice(0,4).map(t=>t.short)};seasonState.series={};if(Object.values(seasonState.playoffSeeds).some(list=>list.includes(homeTeam.short)))managerCareer.playoffAppearances++;managerCareerGiveCoachAward();seasonState.lastResult='Regular season complete. Top four teams in each conference qualify.';}
function playSeries(name,a,b,target){const key=name;if(!seasonState.series[key])seasonState.series[key]={a,b,aw:0,bw:0,target,done:false};const s=seasonState.series[key];if(s.done)return s;while(s.aw<target&&s.bw<target){const sa=seasonRandomScore(seasonTeamByCode[s.a],seasonTeamByCode[s.b]),sb=seasonRandomScore(seasonTeamByCode[s.b],seasonTeamByCode[s.a]);if(sa>=sb)s.aw++;else s.bw++;}s.done=true;s.winner=s.aw>s.bw?s.a:s.b;return s;}
function simulatePlayoffStage(){
 if(seasonState.phase==='playoffs'){
  const e=seasonState.playoffSeeds.Eastern,w=seasonState.playoffSeeds.Western;
  const e1=playSeries('East First Round 1',e[0],e[3],1),e2=playSeries('East First Round 2',e[1],e[2],1),w1=playSeries('West First Round 1',w[0],w[3],1),w2=playSeries('West First Round 2',w[1],w[2],1);
  seasonState.eastFinal={a:e1.winner,b:e2.winner};seasonState.westFinal={a:w1.winner,b:w2.winner};seasonState.phase='conferenceFinals';seasonState.lastResult='First Round complete. The Conference Finals are next.';
 }else if(seasonState.phase==='conferenceFinals'){
  seasonState.eastFinal=playSeries('Eastern Conference Finals',seasonState.eastFinal.a,seasonState.eastFinal.b,2);seasonState.westFinal=playSeries('Western Conference Finals',seasonState.westFinal.a,seasonState.westFinal.b,2);seasonState.phase='finals';seasonState.lastResult='Conference champions: '+seasonTeamByCode[seasonState.eastFinal.winner].name+' and '+seasonTeamByCode[seasonState.westFinal.winner].name+'.';
 }else if(seasonState.phase==='finals'){
  const final=playSeries('Championship Finals',seasonState.eastFinal.winner,seasonState.westFinal.winner,2);seasonState.champion=final.winner;managerCareerRecordPlayoffSeries();seasonState.hallOfFame=seasonState.hallOfFame||[];seasonState.championHistory=seasonState.championHistory||[];seasonState.championHistory.unshift({season:seasonState.seasonNumber,team:final.winner,city:seasonTeamByCode[final.winner].city,name:seasonTeamByCode[final.winner].name});seasonState.phase='draft';managerCareerCompleteSeason();seasonState.lastResult='CHAMPIONS: '+seasonTeamByCode[final.winner].city+' '+seasonTeamByCode[final.winner].name+'!';buildDraft();
 }
}
function buildDraft(){const order=TEAMS.slice().sort((a,b)=>seasonState.standings[a.short].w-seasonState.standings[b.short].w||a.short.localeCompare(b.short));const picks=(managerData.acquiredPicks||[]).filter(p=>p.season===seasonState.seasonNumber);const names=['KJ Rivers','Darius Cole','Malik Stone','Trey Jackson','Andre Wells','Cameron Price','Jalen Brooks','Noah Carter'];const positions=['PG','SG','SF','PF','C'];seasonState.draft=Array.from({length:60},(_,i)=>{const round=Math.floor(i/20)+1;const t=order[i%20];const ranges=[[73,85],[63,77],[53,67]],range=ranges[round-1];const overall=round===1?(Math.random()<.10?80+Math.floor(Math.random()*6):73+Math.floor(Math.random()*7)):range[0]+Math.floor(Math.random()*(range[1]-range[0]+1));const roll=Math.random(),elite=[.20,.07,.02][round-1],high=[.40,.20,.10][round-1];const potential=roll<elite?95+Math.floor(Math.random()*5):roll<high?90+Math.floor(Math.random()*5):Math.max(overall,overall+Math.floor(Math.random()*(90-overall)));const attr=()=>clamp(overall+Math.floor(Math.random()*13)-6,45,99);return {round,originalTeam:t.short,team:picks.find(p=>p.team===t.short&&(p.round||1)===round)?.owner||t.short,name:(names[i%8]+' '+(seasonState.seasonNumber*100+i+1)),age:19+Math.floor(Math.random()*4),position:positions[i%5],overall,shooting:attr(),finishing:attr(),passing:attr(),rebounding:attr(),defense:attr(),strength:attr(),potential,scouted:false,selected:false};});seasonState.draftPick=0;seasonState.scoutingLimit=5+2*(Math.max(1,Math.min(5,coaching.headCoach.level||1))-1);seasonState.scoutingRemaining=seasonState.scoutingLimit;}
function scoutDraftProspect(index){const p=seasonState.draft[index];if(!p||p.selected||p.scouted||seasonState.scoutingRemaining<=0)return; p.scouted=true;seasonState.scoutingRemaining--;seasonState.lastResult='SCOUTING REPORT · '+p.name+' potential: '+p.potential+'.';saveCareer();}
function currentDraftSlot(){return seasonState.draft[seasonState.draftPick];}
function draftPlayer(index,ai=false){if(seasonState.phase!=='draft')return;const prospect=seasonState.draft[index],slot=currentDraftSlot();if(!prospect||prospect.selected||!slot||(!ai&&slot.team!==homeTeam.short))return;const team=slot.team,franchise=seasonTeamByCode[team];if(!franchise)return;prospect.selected=true;prospect.draftedBy=team;prospect.selectionNumber=seasonState.draftPick+1;if(franchise.roster.length<40)franchise.roster.push(prospect.name);seasonState.playerStats[team+'-'+(franchise.roster.length-1)]={team,name:prospect.name,gp:0,starts:0,min:0,pts:0,reb:0,ast:0};seasonState.lastResult='PICK '+prospect.selectionNumber+' · '+team+' selects '+prospect.name;seasonState.draftPick++;if(seasonState.draftPick>=seasonState.draft.length)seasonState.phase='complete';saveCareer();}
function advanceDraft(skip=false){do{const slot=currentDraftSlot();if(seasonState.phase!=='draft'||!slot||slot.team===homeTeam.short)return;const best=seasonState.draft.map((p,i)=>({p,i})).filter(x=>!x.p.selected).sort((a,b)=>b.p.overall-a.p.overall)[0];if(!best)return;draftPlayer(best.i,true);}while(skip);}

function seasonTable(conf){const teams=sortedConference(conf);return '<table><thead><tr><th>#</th><th>Team</th><th>W-L</th><th>PF</th><th>PA</th></tr></thead><tbody>'+teams.map((t,i)=>{const s=seasonState.standings[t.short];return '<tr><td>'+(i+1)+'</td><td>'+t.city+' '+t.name+'</td><td>'+s.w+'-'+s.l+'</td><td>'+s.pf+'</td><td>'+s.pa+'</td></tr>';}).join('')+'</tbody></table>';}
function seasonButton(label,fn,disabled=false){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.addEventListener('click',()=>{fn();saveCareer();});return b;}
function signFreeAgent(index,offerSalary=freeAgents[index]?.salary,offerYears=2){const player=freeAgents[index];if(!player||player.signed)return;if(homeTeam.roster.length>=10){seasonState.lastResult='Roster limit reached: 10 players. Release a reserve before signing.';return;}offerSalary=player.salary;offerYears=Math.max(1,Math.min(4,Number(offerYears)||2));if(teamPayroll()+offerSalary>(managerData.salaryCap||30000000)){seasonState.lastResult='CONTRACT OFFER REJECTED · Offer exceeds the salary cap.';return;}player.signed=true;homeTeam.roster.push(player.name);managerData.contracts[player.name]={salary:offerSalary,years:offerYears,bonus:0};seasonState.playerStats[homeTeam.short+'-'+(homeTeam.roster.length-1)]={team:homeTeam.short,name:player.name,gp:0,pts:0,reb:0,ast:0,stl:0};benchPlayers.push({...home[0],x:0,y:0,homeX:0,homeY:0,number:40+benchPlayers.length,name:player.name,position:'RESERVE',stats:{...createPlayerStats(5+benchPlayers.length),salary:player.salary,shooting:player.overall,finishing:player.overall,strength:player.overall},hasBall:false});seasonState.lastResult=player.name+' signed for $'+player.salary.toLocaleString()+' per season.';saveCareer();}
function renewPlayerContract(name){const p=activePlayerByName(name);const c=defaultContract(name,p?.stats?.salary);if(c.years>=4){seasonState.lastResult=name+' already has the maximum four-year deal.';return;}c.years++;delete c.bonus;managerData.contracts[name]=c;seasonState.lastResult=name+' extended for '+c.years+' years at 
function releaseReserve(name){const index=homeTeam.roster.indexOf(name);if(index<5||homeTeam.roster.length<=5){seasonState.lastResult='Only reserve players can be released. Keep at least five players.';return;}homeTeam.roster.splice(index,1);benchPlayers=benchPlayers.filter(p=>p.name!==name);delete managerData.contracts[name];seasonState.lastResult=name+' released. No contract buyout is charged.';saveCareer();}
function tradeWithPick(teamCode,ownName,otherName,includePick){
 const other=seasonTeamByCode[teamCode],p=activePlayerByName(ownName);if(!other||!p||other===homeTeam)return;
 const picks=managerData.acquiredPicks||(managerData.acquiredPicks=[]);
 if(includePick&&(seasonState.phase!=='regular'||picks.some(x=>x.team===teamCode&&x.season===seasonState.seasonNumber))){seasonState.lastResult='That team has no available pick for this draft.';return;}
 const incoming=otherName?prospectProfile(teamCode,otherName,other.roster.indexOf(otherName)).overall:0;
 const value=playerOverall(p),received=incoming+(includePick?(otherName?8:70):0);
 if(Math.abs(value-received)>12){seasonState.lastResult='Trade declined · player and pick values are too far apart.';return;}
 if(otherName){executeTrade(teamCode,ownName,otherName);if(!seasonState.lastResult.startsWith('TRADE COMPLETE'))return;}
 else{if(!includePick||homeTeam.roster.length<=5||other.roster.length>=10){seasonState.lastResult='Trade declined · roster limit.';return;}const stats=new Map(home.concat(benchPlayers).map(q=>[q.name,{...q.stats}]));homeTeam.roster.splice(homeTeam.roster.indexOf(ownName),1);other.roster.push(ownName);rebuildTeams();home.concat(benchPlayers).forEach(q=>{if(stats.has(q.name))q.stats=stats.get(q.name);});seasonState.lastResult='TRADE COMPLETE · '+ownName+' for a draft pick.';(managerData.tradeHistory||(managerData.tradeHistory=[])).unshift({day:coaching.day,season:seasonState.seasonNumber,team:teamCode,outgoing:ownName,incoming:'Draft pick'});}
 if(includePick){picks.push({team:teamCode,round:1,season:seasonState.seasonNumber,owner:homeTeam.short});if(otherName)seasonState.lastResult+=' Plus draft pick.';}saveCareer();
}
function executeTrade(teamCode,ownName,otherName){const other=seasonTeamByCode[teamCode];if(!other||other===homeTeam||!ownName||!otherName){seasonState.lastResult='Choose both players for the trade.';return;}const ownIndex=homeTeam.roster.indexOf(ownName),otherIndex=other.roster.indexOf(otherName);if(ownIndex<0||otherIndex<0){seasonState.lastResult='Choose players who are currently on their teams.';return;}const ownSalary=playerSalary(ownName),otherSalary=managerData.contracts[otherName]?.salary||700000;if(teamPayroll()-ownSalary+otherSalary>(managerData.salaryCap||30000000)){seasonState.lastResult='Trade declined: this would exceed your $'+(managerData.salaryCap||30000000).toLocaleString()+' salary cap.';return;}const statsByName=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));homeTeam.roster[ownIndex]=otherName;other.roster[otherIndex]=ownName;const oldContract=managerData.contracts[ownName]||{salary:ownSalary,years:2};managerData.contracts[ownName]={...(managerData.contracts[otherName]||{salary:otherSalary,years:2})};managerData.contracts[otherName]=oldContract;rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(statsByName.has(p.name))p.stats={...p.stats,...statsByName.get(p.name)};});seasonState.lastResult='TRADE COMPLETE · '+ownName+' exchanged for '+otherName+'.';managerData.tradeHistory=managerData.tradeHistory||[];managerData.tradeHistory.unshift({day:coaching.day,season:seasonState.seasonNumber,team:teamCode,outgoing:ownName,incoming:otherName,outgoingSalary:ownSalary,incomingSalary:otherSalary});managerData.tradeHistory=managerData.tradeHistory.slice(0,50);managerData.transactions.unshift({day:coaching.day,label:'Player trade completed',amount:0});saveCareer();}
function trainFranchisePlayer(name,focus){const p=activePlayerByName(name);if(!p)return;if(p.stats.injuryDaysRemaining>0){seasonState.lastResult=name+' cannot train while injured.';return;}if(!['shooting','finishing','passing','defense','rebounding','speed'].includes(focus)){seasonState.lastResult='Choose a valid training focus.';return;}seasonState.trainingAssignments=seasonState.trainingAssignments||{};seasonState.trainingAssignments[name]=focus;seasonState.lastResult=name+' assigned to '+focus+' training. Progress is applied during individual practice.';saveCareer();}

function upgradeStaff(role){const staff=coaching[role];if(!staff||staff.level>=5){seasonState.lastResult='This staff member is already at the maximum level.';return;}const cost=staff.level*600000;if(managerData.cash<cost){seasonState.lastResult='Not enough cash for this staff upgrade.';return;}managerData.cash-=cost;staff.level++;staff.salary=Math.round(staff.salary*1.12);managerData.transactions.unshift({day:coaching.day,label:staff.name+' upgraded to level '+staff.level,amount:-cost});seasonState.lastResult=staff.name+' upgraded to level '+staff.level+'.';saveCareer();}
function managerSelect(options,value){const el=document.createElement('select');options.forEach(o=>{const op=document.createElement('option');op.value=o.value;op.textContent=o.label;el.appendChild(op);});if(value!==undefined)el.value=value;return el;}
function managerCard(title,detail){const card=document.createElement('div');card.className='season-card';const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=detail;card.append(strong,p);return card;}
function prospectProfile(teamCode,name,index){const key=teamCode+'|'+name;if(managerData.scoutedPlayers[key])return managerData.scoutedPlayers[key];let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;const base=65+(hash%17);return {key,teamCode,name,overall:base,shooting:Math.min(96,base+((hash>>>3)%9)-4),finishing:Math.min(96,base+((hash>>>7)%9)-4),strength:Math.min(96,base+((hash>>>11)%9)-4),potential:Math.min(99,base+8+((hash>>>15)%13)),salary:Math.round((450000+base*11500)/50000)*50000,scouted:false,index};}
function scoutProspect(teamCode,name,index){const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name;if(!team||team===homeTeam||team.roster.indexOf(name)<5)return;if(managerData.scoutedPlayers[key]?.scouted)return;if(managerData.cash<50000){seasonState.lastResult='Scouting a player costs $50,000.';return;}managerData.cash-=50000;const profile=prospectProfile(teamCode,name,index);profile.scouted=true;managerData.scoutedPlayers[key]=profile;managerData.scoutingReports.unshift({day:coaching.day,player:name,team:teamCode,cost:50000});managerData.scoutingReports=managerData.scoutingReports.slice(0,20);seasonState.lastResult='SCOUTING REPORT COMPLETE · '+name+' · OVR '+profile.overall+' · POT '+profile.potential;saveCareer();}
function recruitProspect(teamCode,name,index,years=2){const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name,profile=managerData.scoutedPlayers[key];if(!team||!profile?.scouted){seasonState.lastResult='Scout this player before making a recruitment offer.';return;}const rosterIndex=team.roster.indexOf(name);if(rosterIndex<5){seasonState.lastResult='Only reserve players are currently available on the transfer market.';return;}if(homeTeam.roster.length>=10){seasonState.lastResult='Roster limit reached: 10 players. Release a reserve first.';return;}if(team.roster.length<=5){seasonState.lastResult='The other team must keep at least five players.';return;}if(teamPayroll()+profile.salary>(managerData.salaryCap||30000000)){seasonState.lastResult='Recruitment offer exceeds your current salary cap.';return;}const existingStats=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));team.roster.splice(rosterIndex,1);homeTeam.roster.push(name);managerData.contracts[name]={salary:profile.salary,years:Math.min(4,Math.max(1,Number(years)||2)),bonus:0};delete managerData.scoutedPlayers[key];rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(existingStats.has(p.name))p.stats={...p.stats,...existingStats.get(p.name)};});const recruited=benchPlayers.find(p=>p.name===name);if(recruited){recruited.stats.shooting=profile.shooting;recruited.stats.finishing=profile.finishing;recruited.stats.strength=profile.strength;recruited.stats.potential=profile.potential;recruited.stats.salary=profile.salary;}seasonState.playerStats[homeTeam.short+'-'+(homeTeam.roster.length-1)]={team:homeTeam.short,name,gp:0,pts:0,reb:0,ast:0,stl:0};managerData.transactions.unshift({day:coaching.day,label:'Recruited '+name+' from '+team.city,amount:0});seasonState.lastResult='RECRUITMENT COMPLETE · '+name+' joins on a '+managerData.contracts[name].years+'-year deal.';saveCareer();}

function openDashboardView(view){seasonState.view=view;renderSeasonPanel();seasonPanel.classList.add('open');}
function nextFranchiseGame(){return seasonState.fixtures.flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));}
function nextGameDay(game){if(!game)return Infinity;const fixture=seasonState.fixtures.find(r=>r.round===game.round);return fixture?(fixture.day||game.day||Infinity):Infinity;}
function updateNextActionButton(){const game=nextFranchiseGame(),gameToday=!!game&&coaching.day>=nextGameDay(game);if(game)playNextButton.textContent=gameToday?'TIP OFF':'NEXT DAY';else if(seasonState.phase==='regular')playNextButton.textContent='SEASON COMPLETE';else if(seasonState.phase==='complete')playNextButton.textContent='SEASON COMPLETE';else playNextButton.textContent='📅 NEXT DAY';playNextButton.disabled=running||(!game&&seasonState.phase==='regular')||seasonState.phase==='complete';}
function franchiseMetrics(){const players=home.concat(benchPlayers),rating=Math.round(players.reduce((sum,p)=>sum+playerOverall(p),0)/Math.max(1,players.length)),morale=Math.round(players.reduce((sum,p)=>sum+(p.stats.morale||75),0)/Math.max(1,players.length)),record=seasonState.standings[homeTeam.short]||{w:0,l:0},games=record.w+record.l,winRate=games?record.w/games:.5,fans=clamp(Math.round(48+winRate*34+morale*.18+(rating-70)*.35),0,100);return {rating,morale,fans};}
function renderDashboard(){
 document.body.classList.add('dashboard-active');
 const game=nextFranchiseGame(),metrics=franchiseMetrics(),conf=seasonState.dashboardConference||(homeTeam.conference||'Eastern');
 const players=home.concat(benchPlayers),avg=k=>Math.round(players.reduce((v,p)=>v+(p.stats[k]||70),0)/Math.max(1,players.length));
 const offense=Math.round((avg('shooting')+avg('finishing'))/2),defense=avg('strength');
 const record=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const header=document.createElement('header');header.className='rb-header';
 const rating=document.createElement('div');rating.className='rb-chip';rating.innerHTML='<strong>'+metrics.rating+'</strong><span>🏀</span>';
 const brand=document.createElement('div');brand.className='rb-brand';brand.innerHTML='<span class="rb-stars left">★<b>★</b>★</span><strong>RETRO HOOPS</strong><span class="rb-stars right">★<b>★</b>★</span>';
 const season=document.createElement('div');season.className='rb-chip rb-season-chip';season.textContent='S'+String(seasonState.seasonNumber).padStart(2,'0');
 header.append(rating,brand,season);
 const timeline=document.createElement('section');timeline.className='rb-timeline';
 const line=document.createElement('div');line.className='rb-timeline-line';timeline.appendChild(line);
 const timelineDays=document.createElement('div');timelineDays.className='rb-timeline-days';
 for(let index=0;index<6;index++){const seasonDay=Math.max(1,coaching.day-1)+index,offset=seasonDay-coaching.day;const day=document.createElement('div');day.className='rb-day '+(offset===0?'current':offset<0?'past':'future');const label=document.createElement('span');label.textContent='DAY '+seasonDay;const scheduledRound=seasonState.fixtures.find(r=>r.day===seasonDay);const scheduledGame=scheduledRound?.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);const event=document.createElement('small');if(scheduledGame){const homeGame=scheduledGame.home===homeTeam.short,opponent=seasonTeamByCode[homeGame?scheduledGame.away:scheduledGame.home];event.textContent=(homeGame?'vs ':'@ ')+opponent.city.toUpperCase();}else event.textContent=offset===0?'TRAINING':'REST / TRAINING';day.append(label,event);timelineDays.appendChild(day);}timelineDays.title='Open full season schedule';timelineDays.style.cursor='pointer';timelineDays.addEventListener('click',()=>openDashboardView('schedule'));timeline.appendChild(timelineDays);
 const main=document.createElement('div');main.className='rb-main-grid';
 const standings=document.createElement('section');standings.className='rb-panel rb-standings';
 const standingsTitle=document.createElement('h2');standingsTitle.innerHTML='<span>CONF '+(conf==='Eastern'?'A':'B')+' '+conf.toUpperCase()+'</span><span class="rb-table-label">W&nbsp;&nbsp; L&nbsp;&nbsp; T</span>';
 const switcher=document.createElement('button');switcher.className='rb-conference-switch';switcher.textContent=conf==='Eastern'?'WEST →':'← EAST';switcher.title='Switch conference';switcher.addEventListener('click',()=>{seasonState.dashboardConference=conf==='Eastern'?'Western':'Eastern';renderSeasonPanel();});standingsTitle.appendChild(switcher);standings.appendChild(standingsTitle);
 const table=document.createElement('table');table.className='rb-table';table.innerHTML='<thead><tr><th></th><th>TEAM</th><th>W</th><th>L</th><th>T</th></tr></thead>';
 const tbody=document.createElement('tbody');sortedConference(conf).forEach((t,i)=>{const st=seasonState.standings[t.short]||{w:0,l:0};const tr=document.createElement('tr');if(t.short===homeTeam.short)tr.className='my-team';const rank=document.createElement('td');rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('td');name.textContent=(t.city+' '+t.name).toUpperCase();const w=document.createElement('td');w.textContent=st.w;const l=document.createElement('td');l.textContent=st.l;const tie=document.createElement('td');tie.textContent='0';tr.append(rank,name,w,l,tie);tbody.appendChild(tr);});table.appendChild(tbody);table.title='Open full league standings';table.style.cursor='pointer';table.addEventListener('click',()=>openDashboardView('standings'));standings.appendChild(table);
 const right=document.createElement('section');right.className='rb-right-column';
 const fans=document.createElement('div');fans.className='rb-panel rb-fans';const fansTitle=document.createElement('h2');fansTitle.textContent='FANS '+metrics.fans+'%';const fanMeter=document.createElement('div');fanMeter.className='rb-fan-meter';const hand=document.createElement('span');hand.textContent='👍';const bar=document.createElement('div');bar.className='rb-fan-bar';const fill=document.createElement('i');fill.style.width=metrics.fans+'%';bar.appendChild(fill);fans.append(fansTitle,hand,bar);
 const attributes=document.createElement('div');attributes.className='rb-attributes';
 [['MORALE',metrics.morale,'☻','morale'],['OFFENSE',offense,'★','offense'],['DEFENSE',defense,'★','defense']].forEach(([label,value,symbol,kind])=>{const card=document.createElement('div');card.className='rb-panel rb-attribute '+kind;const h=document.createElement('h2');h.textContent=label;const v=document.createElement('strong');v.textContent=value+'%';const stars=document.createElement('div');stars.className='rb-stars-row';stars.textContent=kind==='morale'?'☻':('★'.repeat(Math.max(1,Math.min(5,Math.round(value/20)))));card.append(h,v,stars);attributes.appendChild(card);});
 attributes.title='Open traditional player and team statistics';attributes.style.cursor='pointer';attributes.addEventListener('click',()=>openDashboardView('stats'));right.append(fans,attributes);main.append(standings,right);
 const tagline=document.createElement('div');tagline.className='rb-tagline';tagline.textContent='FOLLOW YOUR FRANCHISE  ·  '+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'  ·  '+record.w+'-'+record.l;
 const news=document.createElement('section');news.className='rb-news-strip';const newsLabel=document.createElement('strong');newsLabel.textContent='📰 LEAGUE NEWS';news.appendChild(newsLabel);const recentChamp=(seasonState.championHistory||[])[0];const latestHeadline=seasonState.lastResult|| (recentChamp?'S'+recentChamp.season+' CHAMPIONS: '+recentChamp.city+' '+recentChamp.name:'THE LEAGUE IS READY FOR TIP-OFF');const newsText=document.createElement('span');newsText.textContent=latestHeadline;news.appendChild(newsText);
 const injuryCount=(seasonState.injuryEvents||[]).filter(e=>e.type==='injury'&&e.day<=coaching.day&&!seasonState.injuryEvents.some(r=>r.type==='recovery'&&r.player===e.player&&r.day<=coaching.day)).length;
 const rosterButton=document.getElementById('dashboard-roster-btn');if(rosterButton)rosterButton.textContent='👥 ROSTER'+(injuryCount?' ⚠ '+injuryCount:'');if(injuryCount){const badge=document.createElement('span');badge.className='rb-news-alert';badge.textContent='⚠ '+injuryCount+' INJURY UPDATE'+(injuryCount===1?'':'S');news.appendChild(badge);}
 seasonPanel.append(header,timeline,main,tagline,news);
 updateNextActionButton();
}

function openOffDayChoice(){
 if(running||document.getElementById('off-day-choice'))return;
 const game=nextFranchiseGame();if(!game||coaching.day>=nextGameDay(game))return;
 const panel=document.createElement('section');panel.id='off-day-choice';panel.style.cssText='position:fixed;inset:10%;z-index:9999;background:#142323;color:#fff4d9;padding:20px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const title=document.createElement('h3');title.textContent='DAY '+coaching.day+' · CHOOSE ACTIVITY';panel.append(title);
 const intensity=document.createElement('select');['Light','Normal','Intensive'].forEach(v=>intensity.add(new Option(v,v)));intensity.value='Normal';panel.append(intensity);
 function choice(label,description,mode){const p=document.createElement('p');p.textContent=description;const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const next=nextFranchiseGame();if(running||!next||coaching.day>=nextGameDay(next)){panel.remove();return;}if(mode==='rest'){takeRestDay();seasonState.lastResult='REST DAY · TEAM RECOVERED';}else{const n=intensity.value==='Light'?1:intensity.value==='Intensive'?3:2;coaching.day++;if(mode==='team'){managerData.teamChemistry=Math.min(100,(managerData.teamChemistry??50)+n);managerData.playExecution=Math.min(100,(managerData.playExecution??50)+n);}home.concat(benchPlayers).forEach(p=>{if(p.stats.injuryDaysRemaining>0){p.stats.injuryDaysRemaining=Math.max(0,p.stats.injuryDaysRemaining-1);if(!p.stats.injuryDaysRemaining)p.stats.injury=null;return;}p.stats.condition=Math.max(20,p.stats.condition-n*(mode==='team'?2:3));p.stats.stamina=Math.max(0,p.stats.stamina-n*4);if(mode==='individual'&&p.stats.xpLevel<p.stats.potential){['shooting','strength',seasonState.trainingAssignments?.[p.name]].filter((v,i,a)=>v&&a.indexOf(v)===i).forEach(k=>{if(Number.isFinite(p.stats[k]))p.stats[k]=Math.min(99,p.stats[k]+n*.25);});p.stats.xp=(p.stats.xp||0)+n*6;}if(Math.random()<n*.005*(1+(100-p.stats.condition)/30))injurePlayer(p);});seasonState.lastResult=label+' COMPLETE · '+intensity.value.toUpperCase();}panel.remove();renderSeasonPanel();saveCareer();};panel.append(b,p);}
 choice('TEAM PRACTICE','Improve chemistry and play execution. Costs condition and stamina.','team');choice('INDIVIDUAL PRACTICE','Improve shooting, strength and assigned focus. Higher fatigue and injury risk.','individual');choice('REST DAY','Recover condition and stamina, and heal injuries.','rest');const close=document.createElement('button');close.textContent='CANCEL';close.onclick=()=>panel.remove();panel.append(close);document.body.append(panel);
}
function advanceDashboardDay(){if(running)return;const game=nextFranchiseGame();if(game&&coaching.day>=nextGameDay(game)){playNextFranchiseFixture();return;}if(game&&coaching.day<nextGameDay(game)){openOffDayChoice();return;}if(seasonState.phase!=='regular'){simulatePlayoffStage();coaching.day++;seasonState.lastResult='DAY ADVANCED';renderSeasonPanel();saveCareer();}}
function rosterPortrait(player,index){
 const a=player.stats||{},hash=Array.from(player.name).reduce((n,ch)=>((n*31)+ch.charCodeAt(0))>>>0,7);
 const skin=['#8d573b','#c8875b','#e0ad82','#6c402f','#b87551'][(hash>>>3)%5],hair=['#211b1a','#3b251b','#171717','#6b432b','#8a5a32'][(hash>>>7)%5],jersey=homeTeam.primary||'#2864f6';
 const hairStyle=hash%3,faceX=48+(hash%5-2),eyeY=47+(hash%4);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" shape-rendering="crispEdges"><rect width="96" height="96" fill="#17304c"/><path d="M10 96 Q13 68 34 65 L62 65 Q84 69 88 96Z" fill="${jersey}"/><path d="M33 67 L48 82 L63 67 L59 61 L37 61Z" fill="${skin}"/><path d="M${faceX-20} 25 Q${faceX-18} 8 ${faceX} 10 Q${faceX+21} 9 ${faceX+20} 29 L${faceX+17} 54 Q${faceX+12} 67 ${faceX} 68 Q${faceX-14} 66 ${faceX-18} 53Z" fill="${skin}"/><path d="M${faceX-20} 30 Q${faceX-25} 5 ${faceX} 7 Q${faceX+25} 5 ${faceX+21} 32 L${faceX+14} 23 Q${hairStyle===0?faceX:faceX-4} 15 ${faceX-7} 20 L${faceX-17} 34Z" fill="${hair}"/>${hairStyle===1?`<path d="M${faceX-20} 22 L${faceX-25} 39 L${faceX-18} 43 L${faceX-14} 27 M${faceX+17} 24 L${faceX+24} 40 L${faceX+17} 43Z" fill="${hair}"/>`:''}<rect x="${faceX-10}" y="${eyeY}" width="5" height="4" fill="#171717"/><rect x="${faceX+6}" y="${eyeY}" width="5" height="4" fill="#171717"/><path d="M${faceX-5} 57 Q${faceX} 61 ${faceX+6} 57" stroke="#542d28" stroke-width="2" fill="none"/><path d="M10 96 L18 78 L31 70 L42 83 L48 96 M86 96 L78 78 L65 70 L54 83 L48 96" fill="${jersey}"/><path d="M36 73 L48 86 L60 73" fill="none" stroke="#fff" stroke-width="3"/><rect x="0" y="91" width="96" height="5" fill="#0b1e32"/></svg>`;
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function playerProfileOverall(a){return Math.round((a.shooting+a.finishing+a.passing+a.rebounding+a.defense+a.strength)/6);}
function renderRosterProfile(player,index){
 seasonPanel.replaceChildren();
 const a=player.stats,contract=defaultContract(player.name,a.salary),profile=document.createElement('section');profile.className='roster-profile';
 const back=seasonButton('← BACK TO ROSTER',()=>renderSeasonPanel());profile.appendChild(back);
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=rosterPortrait(player,index);portrait.alt=player.name+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>PLAYER PROFILE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=player.name;identity.querySelector('strong').textContent=(player.position||'RESERVE')+' · '+playerProfileOverall(a)+' OVR';hero.append(portrait,identity);profile.appendChild(hero);
 const summary=document.createElement('div');summary.className='roster-profile-summary';[['AGE',a.age+' YEARS'],['SALARY','$'+contract.salary.toLocaleString()+'/YR'],['CONTRACT',contract.years+' YEARS LEFT'],['POTENTIAL',a.potential+'/5']].forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small>'+label+'</small><b></b>';item.querySelector('b').textContent=value;summary.appendChild(item);});profile.appendChild(summary);
 const season=seasonState.playerStats[homeTeam.short+'-'+index]||{};const avg=k=>season.gp?((season[k]||0)/season.gp).toFixed(1):'—';const pct=(m,a)=>season[a]?((season[m]||0)*100/season[a]).toFixed(1)+'%':'—';
 const groups=[['SEASON STATISTICS',[['PPG',avg('pts')],['RPG',avg('reb')],['APG',avg('ast')],['SPG',avg('stl')],['BPG',avg('blk')],['MPG',avg('min')],['FG%',pct('fgm','fga')],['3PT%',pct('tpm','tpa')],['FT%',pct('ftm','fta')]]],['BASKETBALL SKILLS',[['SHOOTING',a.shooting],['FINISHING',a.finishing],['PASSING',a.passing],['REBOUNDING',a.rebounding],['DEFENSE',a.defense]]],['PHYSICAL ATTRIBUTES',[['HEIGHT',Math.floor(a.height/12)+"' "+(a.height%12)+'"'],['STRENGTH',a.strength],['SPEED',a.speed],['VERTICAL',a.vertical],['STAMINA',Math.round(a.stamina)+'%'],['CONDITION',Math.round(a.condition)+'%']]]];
 groups.forEach(([title,items])=>{const group=document.createElement('div');group.className='roster-stat-group';const h=document.createElement('h3');h.textContent=title;group.appendChild(h);const grid=document.createElement('div');grid.className='roster-stat-grid';items.forEach(([label,value])=>{const cell=document.createElement('div');cell.className='roster-stat';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=value;cell.append(name,val);if(typeof value==='number'){const meter=document.createElement('i');meter.style.width=Math.max(0,Math.min(100,value))+'%';cell.appendChild(meter);}grid.appendChild(cell);});group.appendChild(grid);profile.appendChild(group);});
 const extra=document.createElement('p');extra.className='roster-profile-extra';extra.textContent='MORALE '+Math.round(a.morale)+'% · XP LEVEL '+a.xpLevel+' · '+(a.injuryDaysRemaining>0?'INJURED: '+a.injury+' ('+a.injuryDaysRemaining+' DAYS)':'AVAILABLE');profile.appendChild(extra);const contractInfo=document.createElement('section');contractInfo.className='season-card';const expiration=seasonState.seasonNumber+Math.max(0,contract.years);contractInfo.appendChild(document.createTextNode('CONTRACT DETAILS · $'+contract.salary.toLocaleString()+'/YEAR · '+contract.years+' YEARS REMAINING · $'+(contract.salary*contract.years).toLocaleString()+' REMAINING VALUE · EXPIRES AFTER SEASON '+expiration));contractInfo.appendChild(seasonButton('EXTEND CONTRACT',()=>{renewPlayerContract(player.name);renderRosterProfile(player,index);},contract.years>=4));contractInfo.appendChild(seasonButton('OPEN TRADE MENU',()=>{seasonState.view='trades';seasonState.lastResult='Select a trade partner for '+player.name+'.';renderSeasonPanel();}));if(index>=5)contractInfo.appendChild(seasonButton('CUT PLAYER',()=>{if(confirm('Cut '+player.name+' from the roster? This action cannot be undone.')){releaseReserve(player.name);renderSeasonPanel();}},homeTeam.roster.length<=5));else contractInfo.appendChild(document.createTextNode('Starting players cannot currently be cut from this roster.'));profile.appendChild(contractInfo);seasonPanel.appendChild(profile);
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
 const legend=document.createElement('div');legend.className='schedule-legend';legend.innerHTML='<span><b class="schedule-win">W</b> WIN</span><span><b class="schedule-loss">L</b> LOSS</span><span><b class="schedule-upcoming">VS</b> UPCOMING</span><span><b class="schedule-injury">!</b> INJURY</span><span><b class="schedule-return">↗</b> RETURN</span>';wrap.appendChild(legend);
 const grid=document.createElement('div');grid.className='schedule-calendar-grid';
 ['SUN','MON','TUE','WED','THU','FRI','SAT'].forEach(label=>{const d=document.createElement('div');d.className='schedule-weekday';d.textContent=label;grid.appendChild(d);});
 const gamesByDay=new Map();(seasonState.fixtures||[]).forEach(round=>{const game=round.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);if(game)gamesByDay.set(round.day,{game,round});});
 const events=(seasonState.injuryEvents||[]).filter(e=>e.season===undefined||e.season===seasonState.seasonNumber);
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
 const active=events.filter(e=>e.type==='injury'&&e.day<=selected&&!events.some(r=>r.type==='recovery'&&r.player===e.player&&r.day<=selected));if(active.length){const activeTitle=document.createElement('h5');activeTitle.textContent='PLAYERS OUT';detail.appendChild(activeTitle);active.forEach(e=>{const recovery=events.find(r=>r.type==='recovery'&&r.player===e.player&&r.day>selected);const player=(home.concat(benchPlayers)).find(p=>p.name===e.player);const remaining=player&&player.stats.injuryDaysRemaining>0?player.stats.injuryDaysRemaining:null;const expected=recovery?recovery.day:(selected===coaching.day&&remaining!==null?scheduleReturnDay(coaching.day,remaining):null);const line=document.createElement('p');line.className='schedule-injury-line';line.textContent=e.player+' · '+e.injury+' · '+(expected?'Expected back Day '+expected:'Recovery date pending');detail.appendChild(line);});}
 if(!dayEvents.length&&!active.length){const noEvents=document.createElement('p');noEvents.className='schedule-detail-muted';noEvents.textContent='No injury or recovery updates for this day.';detail.appendChild(noEvents);}
 wrap.appendChild(detail);
 const note=document.createElement('p');note.className='schedule-calendar-note';note.textContent='Select any day to view its matchup, result, injuries and player return updates.';wrap.appendChild(note);
 seasonPanel.appendChild(wrap);
}
function renderHallOfFameProfile(entry){
 seasonPanel.replaceChildren();const profile=document.createElement('section');profile.className='roster-profile';
 profile.appendChild(seasonButton('← BACK TO HALL OF FAME',renderHallOfFame));
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},0);portrait.alt=(entry.playerName||entry.name)+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>HALL OF FAME INDUCTEE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=entry.playerName||entry.name;identity.querySelector('strong').textContent=(entry.position||'PLAYER')+' · '+(entry.careerLength||'Career record');hero.append(portrait,identity);profile.appendChild(hero);
 const stats=entry.careerStats||entry.statsSummary||{},averages=entry.careerAverages||{};const averageRows=[['POINTS PER GAME',averages.pts],['REBOUNDS PER GAME',averages.reb],['ASSISTS PER GAME',averages.ast],['STEALS PER GAME',averages.stl],['BLOCKS PER GAME',averages.blk]];
 const addSection=(title,rows)=>{const heading=document.createElement('h3');heading.className='manager-profile-section';heading.textContent=title;profile.appendChild(heading);const grid=document.createElement('div');grid.className='roster-profile-summary';rows.forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small></small><b></b>';item.querySelector('small').textContent=label;item.querySelector('b').textContent=value===undefined||value===null?'—':String(value);grid.appendChild(item);});profile.appendChild(grid);};
 addSection('CAREER AVERAGES',averageRows);const highs=entry.highestAverages||{};addSection('HIGHEST SEASON AVERAGES',[['POINTS PER GAME',highs.pts],['REBOUNDS PER GAME',highs.reb],['ASSISTS PER GAME',highs.ast]]);
 const accomplishments=Array.isArray(entry.accomplishments)?entry.accomplishments:[];const honors=document.createElement('h3');honors.className='manager-profile-section';honors.textContent='ACCOMPLISHMENTS';profile.appendChild(honors);if(accomplishments.length){accomplishments.forEach(item=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent='🏆 '+item;profile.appendChild(row);});}else profile.appendChild(managerCard('NO ACCOMPLISHMENTS RECORDED','No career accomplishments were saved for this player.'));
 if(entry.teamHistory?.length){const teams=document.createElement('h3');teams.className='manager-profile-section';teams.textContent='TEAM HISTORY';profile.appendChild(teams);entry.teamHistory.forEach(team=>profile.appendChild(managerCard(team.team||team,team.seasons||'')));}
 seasonPanel.appendChild(profile);
}
function renderHallOfFame(){
 seasonPanel.replaceChildren();const h=document.createElement('h3');h.textContent='RETRO HOOPS · HALL OF FAME';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='YOUR PERSONAL COLLECTION OF RETIRED PLAYERS · SELECT A PLAYER TO VIEW HIS CAREER';seasonPanel.appendChild(note);
 const retired=(seasonState.retiredPlayers||[]).filter(p=>!(seasonState.hallOfFame||[]).some(e=>(e.playerId||e.playerName||e.name)===(p.playerId||p.name)));
 if(retired.length){const addTitle=document.createElement('h3');addTitle.className='manager-profile-section';addTitle.textContent='RETIRED PLAYERS · ELIGIBLE FOR INDUCTION';seasonPanel.appendChild(addTitle);const addGrid=document.createElement('div');addGrid.className='roster-grid';retired.forEach((p,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';const img=document.createElement('img');img.className='roster-portrait';img.src=p.portrait||rosterPortrait({name:p.name,stats:p.stats||{}},i);img.alt=p.name+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=p.name;const sub=document.createElement('small');sub.textContent=(p.position||'PLAYER')+' · RETIRED';const action=document.createElement('span');action.textContent='ADD TO HALL OF FAME';info.append(name,sub,action);card.append(img,info);card.addEventListener('click',()=>{const entry={...p,playerName:p.name,inductedSeason:seasonState.seasonNumber};seasonState.hallOfFame.push(entry);saveCareer();renderHallOfFame();});addGrid.appendChild(card);});seasonPanel.appendChild(addGrid);}
 const entries=seasonState.hallOfFame||[];const grid=document.createElement('div');grid.className='roster-grid';entries.forEach((entry,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';card.addEventListener('click',()=>renderHallOfFameProfile(entry));const img=document.createElement('img');img.className='roster-portrait';img.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},i);img.alt=(entry.playerName||entry.name)+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=entry.playerName||entry.name;const small=document.createElement('small');small.textContent=(entry.position||'PLAYER')+' · HALL OF FAME';info.append(name,small);card.append(img,info);grid.appendChild(card);});if(entries.length)seasonPanel.appendChild(grid);else seasonPanel.appendChild(managerCard('NO INDUCTEES YET','When a player retires, you can add him to your personal Hall of Fame here.'));
}
function renderSeasonPanel(){
 seasonPanel.replaceChildren();
 seasonActionBar.classList.add('visible');
 if(seasonState.view==='dashboard'){renderDashboard();saveCareer();return;}
 document.body.classList.remove('dashboard-active');
 const teamTitle=homeTeam.city+' '+homeTeam.name;
 const head=document.createElement('h2');head.textContent=teamTitle.toUpperCase()+' · FRONT OFFICE';seasonPanel.appendChild(head);
 const sub=document.createElement('div');sub.className='season-muted';sub.textContent='SEASON '+seasonState.seasonNumber+' · 20 TEAMS';seasonPanel.appendChild(sub);
 const tabs=document.createElement('div');tabs.className='season-tabs';[['overview','MANAGER PROFILE'],['roster','ROSTER'],['schedule','SCHEDULE'],['standings','STANDINGS'],['stats','STATS'],['freeagents','FREE AGENTS'],['trades','TRADES'],['development','PLAYER DEVELOPMENT'],['staff','STAFF'],['playbook','PLAYBOOK'],['finances','FINANCES'],['playoffs','PLAYOFFS'],['draft','DRAFT'] ].forEach(([v,label])=>{const b=seasonButton(label,()=>{seasonState.view=v;renderSeasonPanel();});if(seasonState.view===v)b.classList.add('active');tabs.appendChild(b);});seasonPanel.appendChild(tabs);
 const standing=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const nextGame=seasonState.fixtures.flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));
 updateNextActionButton();
 const phase=document.createElement('div');phase.className='season-card';phase.textContent='SEASON PHASE: '+seasonState.phase.toUpperCase()+' · '+Math.min(seasonState.round,19)+' OF 19 ROUNDS'+(seasonState.champion?' · CHAMPION: '+seasonTeamByCode[seasonState.champion].name:'');seasonPanel.appendChild(phase);
 if(seasonState.lastResult){const result=document.createElement('p');result.textContent=seasonState.lastResult;seasonPanel.appendChild(result);}
 if(seasonState.view==='front-office-home'){
  const h=document.createElement('h3');h.textContent='FRONT OFFICE';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='MANAGE YOUR TEAM, ROSTER AND SEASON.';seasonPanel.appendChild(note);const menu=document.createElement('div');menu.className='front-office-home-grid';[['👥 ROSTER','roster'],['📅 SCHEDULE','schedule'],['🏆 STANDINGS','standings'],['📊 STATS','stats'],['🤝 FREE AGENTS','freeagents'],['🔄 TRADES','trades'],['📈 PLAYER DEVELOPMENT','development'],['🧑‍🏫 STAFF','staff'],['🏀 PLAYBOOK','playbook'],['💰 FINANCES','finances'],['🏀 PLAYOFFS','playoffs'],['🎓 DRAFT','draft']].forEach(([label,view])=>{const button=seasonButton(label,()=>openDashboardView(view));menu.appendChild(button);});seasonPanel.appendChild(menu);
  }else if(seasonState.view==='playbook'){
const h=document.createElement('h3');h.textContent='PLAYBOOK';seasonPanel.append(h);const note=document.createElement('p');note.textContent=customPlayLibrary().length+' / '+customPlayLimit()+' saved plays · Coach level determines capacity';seasonPanel.append(note);customPlayLibrary().forEach(p=>{const row=document.createElement('p');row.textContent=p.name;seasonPanel.append(row);});seasonPanel.append(seasonButton('OPEN PLAYBOOK / PRACTICE COURT',()=>openPlayDesigner()));
}else if(seasonState.view==='overview'){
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
  const title=document.createElement('h3');title.textContent='CAREER HISTORY';seasonPanel.appendChild(title);
  const history=(managerCareer.history||[]).slice();if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber)){const st=seasonState.standings[homeTeam.short]||{w:0,l:0};history.unshift({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:st.w,losses:st.l,playoffResult:'CURRENT SEASON'});}
  let priorTeam=null;history.forEach(entry=>{const card=document.createElement('section');card.className='manager-profile-row';const h=document.createElement('strong');h.textContent='🏀 SEASON '+entry.season+' · '+entry.city+' '+entry.name;card.appendChild(h);const detail=document.createElement('div');detail.textContent='REGULAR SEASON '+entry.wins+'–'+entry.losses+' · '+entry.playoffResult;card.appendChild(detail);if(entry.champion){const champ=document.createElement('div');champ.textContent='🏆 YOUR TEAM WON THE CHAMPIONSHIP';card.appendChild(champ);}else if(entry.championCity){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+entry.championCity+' '+entry.championName;card.appendChild(champ);}else if(entry.season<seasonState.seasonNumber){const oldChamp=(seasonState.championHistory||[]).find(c=>c.season===entry.season);if(oldChamp){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+oldChamp.city+' '+oldChamp.name;card.appendChild(champ);}}if(priorTeam&&priorTeam!==entry.team){const move=document.createElement('small');move.textContent='TEAM CHANGE: '+(seasonTeamByCode[entry.team]?.city||entry.city)+' · JOINED IN SEASON '+entry.season;card.appendChild(move);}priorTeam=entry.team;seasonPanel.appendChild(card);});
  const events=document.createElement('h3');events.className='manager-profile-section';events.textContent='CAREER MILESTONES';seasonPanel.appendChild(events);[['🏆 CHAMPIONSHIPS',managerCareer.championships],['🥇 CONFERENCE TITLES',managerCareer.conferenceTitles],['📈 CAREER WINS',managerCareer.regularWins],['🔥 LONGEST WINNING STREAK',managerCareer.longestWinStreak]].forEach(([label,value])=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent=label+' · '+value;seasonPanel.appendChild(row);});
}else if(seasonState.view==='roster'){
  const h=document.createElement('h3');h.textContent='TEAM ROSTER · '+homeTeam.roster.length+' PLAYERS';seasonPanel.appendChild(h);
  const note=document.createElement('p');note.className='season-muted';note.textContent='SELECT A PLAYER TO VIEW HIS COMPLETE PROFILE';seasonPanel.appendChild(note);
  const grid=document.createElement('div');grid.className='roster-grid';
  homeTeam.roster.forEach((name,i)=>{const player=home.concat(benchPlayers).find(p=>p.name===name);if(!player)return;const card=document.createElement('button');card.type='button';card.className='roster-player-card';card.addEventListener('click',()=>renderRosterProfile(player,i));const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait(player,i);portrait.alt=name+' face and shoulders portrait';const info=document.createElement('div');info.className='roster-card-info';const strong=document.createElement('strong');strong.textContent=name;const small=document.createElement('small');small.textContent=(player.position||'RES')+' · '+playerProfileOverall(player.stats)+' OVR';info.append(strong,small);card.append(portrait,info);grid.appendChild(card);});
  seasonPanel.appendChild(grid);
  seasonPanel.appendChild(seasonButton('MANAGE SUBSTITUTIONS',()=>{seasonPanel.classList.remove('open');renderBenchPanel();benchPanel.classList.add('open');}));
 }else if(seasonState.view==='schedule'){
  renderScheduleCalendar();
 }else if(seasonState.view==='standings'){
   const h=document.createElement('h3');h.textContent='LEAGUE STANDINGS';seasonPanel.appendChild(h);const conf=seasonState.dashboardConference||homeTeam.conference||'Eastern';const switcher=document.createElement('div');switcher.className='season-tabs';['Eastern','Western'].forEach(c=>switcher.appendChild(seasonButton(c.toUpperCase()+' CONFERENCE',()=>{seasonState.dashboardConference=c;renderSeasonPanel();})));seasonPanel.appendChild(switcher);
   const teams=sortedConference(conf);const table=document.createElement('table');table.innerHTML='<thead><tr><th>#</th><th>TEAM</th><th>W</th><th>L</th><th>WIN%</th><th>GB</th><th>PF</th><th>PA</th><th>DIFF</th></tr></thead>';const body=document.createElement('tbody');const leader=teams[0]?.short;teams.forEach((t,i)=>{const s=seasonState.standings[t.short]||{w:0,l:0,pf:0,pa:0};const gp=s.w+s.l,pct=gp?(s.w/gp*100).toFixed(1):'0.0',diff=s.pf-s.pa,gb=leader===t.short?'—':Math.max(0,((teams[0]?(seasonState.standings[teams[0].short].w-s.w)+(s.l-seasonState.standings[teams[0].short].l):0)/2)).toFixed(1);const tr=document.createElement('tr');if(i<4)tr.className='playoff-qualifier';if(t.short===homeTeam.short)tr.classList.add('my-team');tr.innerHTML='<td>'+(i+1)+'</td><td></td><td>'+s.w+'</td><td>'+s.l+'</td><td>'+pct+'%</td><td>'+gb+'</td><td>'+s.pf+'</td><td>'+s.pa+'</td><td>'+(diff>0?'+':'')+diff+'</td>';tr.children[1].textContent=t.city+' '+t.name;tr.addEventListener('click',()=>{seasonState.selectedStandingsTeam=t.short;renderSeasonPanel();});body.appendChild(tr);});table.appendChild(body);seasonPanel.appendChild(table);
   const selected=seasonTeamByCode[seasonState.selectedStandingsTeam]&&seasonTeamByCode[seasonState.selectedStandingsTeam].conference===conf?seasonTeamByCode[seasonState.selectedStandingsTeam]:homeTeam;const ss=seasonState.standings[selected.short]||{w:0,l:0,pf:0,pa:0};seasonPanel.appendChild(managerCard('SELECTED TEAM · '+selected.city+' '+selected.name,'#'+(teams.findIndex(t=>t.short===selected.short)+1)+' · '+ss.w+'–'+ss.l+' · '+(ss.pf-ss.pa>0?'+':'')+(ss.pf-ss.pa)+' point differential · '+(teams.findIndex(t=>t.short===selected.short)<4?'PLAYOFF QUALIFIER':'OUTSIDE TOP FOUR')));
}else if(seasonState.view==='stats'){
   const h=document.createElement('h3');h.textContent='TRADITIONAL PLAYER STATISTICS';seasonPanel.appendChild(h);const players=Object.values(seasonState.playerStats).filter(p=>p.gp).sort((a,b)=>b.pts-a.pts);const table=document.createElement('div');table.innerHTML='<table><thead><tr><th>PLAYER</th><th>TEAM</th><th>GP</th><th>MIN</th><th>PTS</th><th>OREB</th><th>DREB</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TOV</th><th>PF</th><th>FG%</th><th>3P%</th><th>FT%</th></tr></thead><tbody>'+players.map(p=>{const pct=(a,b)=>b?((a/b)*100).toFixed(1)+'%':'—';return '<tr><td>'+p.name+'</td><td>'+p.team+'</td><td>'+p.gp+'</td><td>'+p.min+'</td><td>'+p.pts+'</td><td>'+p.oreb+'</td><td>'+p.dreb+'</td><td>'+p.reb+'</td><td>'+p.ast+'</td><td>'+p.stl+'</td><td>'+p.blk+'</td><td>'+p.tov+'</td><td>'+p.pf+'</td><td>'+pct(p.fgm,p.fga)+'</td><td>'+pct(p.tpm,p.tpa)+'</td><td>'+pct(p.ftm,p.fta)+'</td></tr>';}).join('')+'</tbody></table>';seasonPanel.appendChild(table);const leaders=document.createElement('h3');leaders.textContent='LEAGUE LEADERS';seasonPanel.appendChild(leaders);[['POINTS','pts'],['REBOUNDS','reb'],['ASSISTS','ast'],['STEALS','stl'],['BLOCKS','blk']].forEach(([label,key])=>{const top=players.slice().sort((a,b)=>b[key]-a[key])[0];if(top)seasonPanel.appendChild(managerCard(label,top.name+' · '+top[key]+' total'));});
}else if(seasonState.view==='freeagents'){
   const h=document.createElement('h3');h.textContent='AVAILABLE PLAYERS';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='View unsigned player profiles and sign at the listed salary. Potential is not displayed here.';seasonPanel.appendChild(note);const available=freeAgents.map((p,i)=>({p,i})).filter(x=>!x.p.signed);const selectedIndex=Number.isInteger(seasonState.selectedFreeAgent)?seasonState.selectedFreeAgent:-1;
   const list=document.createElement('div');available.forEach(({p,i})=>{const card=managerCard(p.name,p.position+' · AGE '+(p.age||22+i%5)+' · OVR '+p.overall+' · Salary expectation $'+p.salary.toLocaleString()+'/year');card.appendChild(seasonButton('VIEW PLAYER PROFILE',()=>{seasonState.selectedFreeAgent=i;renderSeasonPanel();}));list.appendChild(card);});seasonPanel.appendChild(list);
   if(selectedIndex>=0&&freeAgents[selectedIndex]&&!freeAgents[selectedIndex].signed){const p=freeAgents[selectedIndex];const profile=managerCard('PLAYER PROFILE · '+p.name,'AGE '+(p.age||22+selectedIndex%5)+' · '+p.position+' · OVERALL '+p.overall+' · SALARY EXPECTATION $'+p.salary.toLocaleString()+'/YEAR');const years=managerSelect([{value:'1',label:'1 year'},{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],'2');profile.append('CONTRACT LENGTH',years);profile.appendChild(seasonButton('SIGN PLAYER',()=>{signFreeAgent(selectedIndex,p.salary,Number(years.value));renderSeasonPanel();},homeTeam.roster.length>=10||teamPayroll()+p.salary>(managerData.salaryCap||30000000)));seasonPanel.appendChild(profile);}
   if(!available.length)seasonPanel.appendChild(managerCard('NO AVAILABLE PLAYERS','There are currently no unsigned players.'));
}else if(seasonState.view==='scouting'){
   const h=document.createElement('h3');h.textContent='LEAGUE SCOUTING & RECRUITMENT';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='Browse reserve players across the league. Scouting costs $50,000 per player and reveals overall, attributes and potential. Recruits sign for a fixed annual salary.';seasonPanel.appendChild(note);const teamSelect=managerSelect(TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name})));const teamBar=managerCard('SELECT A FRANCHISE','Choose a team to inspect its available reserve players.');teamBar.appendChild(teamSelect);seasonPanel.appendChild(teamBar);const list=document.createElement('div');const drawPlayers=()=>{list.replaceChildren();const team=seasonTeamByCode[teamSelect.value];if(!team)return;team.roster.slice(5).forEach((name,i)=>{const profile=prospectProfile(team.short,name,i+5),scouted=managerData.scoutedPlayers[profile.key]?.scouted;const card=managerCard(name+' · '+team.city,scouted?'OVR '+profile.overall+' · SHO '+profile.shooting+' · FIN '+profile.finishing+' · STR '+profile.strength+' · POT '+profile.potential+' · $'+profile.salary.toLocaleString()+'/year':'UNSCOUTED · Scouting reveals ratings and potential.');if(!scouted){card.appendChild(seasonButton('SCOUT PLAYER · $50K',()=>{scoutProspect(team.short,name,i+5);renderSeasonPanel();},managerData.cash<50000));}else{const years=managerSelect([{value:'1',label:'1 year'},{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],'2');card.append('CONTRACT LENGTH',years);card.appendChild(seasonButton('MAKE RECRUITMENT OFFER',()=>{recruitProspect(team.short,name,i+5,years.value);renderSeasonPanel();},homeTeam.roster.length>=10||team.roster.length<=5||teamPayroll()+profile.salary>(managerData.salaryCap||30000000)));}list.appendChild(card);});if(!team.roster.slice(5).length)list.appendChild(managerCard('NO AVAILABLE RESERVES','This franchise has no reserve players currently available.'));};teamSelect.addEventListener('change',drawPlayers);seasonPanel.appendChild(list);drawPlayers();
  }else if(seasonState.view==='contracts'){
  const h=document.createElement('h3');h.textContent='PLAYER CONTRACTS · $'+(managerData.salaryCap||30000000).toLocaleString()+' SALARY CAP';seasonPanel.appendChild(h);
  homeTeam.roster.forEach((name,i)=>{const p=activePlayerByName(name);const c=defaultContract(name,p?.stats?.salary);const row=managerCard('#'+(i+1)+' '+name,'$'+c.salary.toLocaleString()+' / season · '+c.years+' years remaining'+(i<5?' · STARTER':' · RESERVE'));if(i>=5){row.appendChild(seasonButton('EXTEND CONTRACT',()=>{renewPlayerContract(name);renderSeasonPanel();},c.years>=4));row.appendChild(seasonButton('RELEASE RESERVE',()=>{releaseReserve(name);renderSeasonPanel();}));}else{const note=document.createElement('small');note.textContent='Starter contract · starters cannot be released here.';row.appendChild(note);}seasonPanel.appendChild(row);});
  const total=document.createElement('p');total.textContent='TOTAL TEAM PAYROLL: $'+teamPayroll().toLocaleString()+' per season';seasonPanel.appendChild(total);
 }else if(seasonState.view==='trades'){
   const h=document.createElement('h3');h.textContent='TRADE CENTER';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard('NEW TRADE','Choose one player from your roster and one player from another team. Include a draft pick if needed to balance player value.'));
   const ownOptions=homeTeam.roster.map(name=>({value:name,label:name}));const teamOptions=TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name}));const own=managerSelect(ownOptions);const team=managerSelect(teamOptions);const opponent=TEAMS.find(t=>t.short===team.value)||TEAMS.find(t=>t!==homeTeam);const theirs=managerSelect(opponent.roster.map(name=>({value:name,label:name})));const form=document.createElement('div');form.className='season-card';theirs.add(new Option('Draft pick only',''));const pick=document.createElement('input');pick.type='checkbox';const pickLabel=document.createElement('label');pickLabel.append(pick,' Receive draft pick');form.append('YOUR PLAYER',own,'OTHER TEAM',team,'THEIR PLAYER',theirs,pickLabel);
   const preview=document.createElement('p');const updatePreview=()=>{const a=activePlayerByName(own.value),currentOpponent=seasonTeamByCode[team.value],otherIndex=currentOpponent?currentOpponent.roster.indexOf(theirs.value):-1,b=otherIndex>=0?{name:theirs.value,stats:prospectProfile(team.value,theirs.value,otherIndex)}:null;const av=a?playerOverall(a):0,bv=b?b.stats.overall:0;preview.textContent='TRADE PREVIEW · '+(a?a.name:'—')+' ('+av+' OVR · $'+(a?playerSalary(a.name):0).toLocaleString()+') ↔ '+(b?b.name:'—')+' ('+bv+' OVR · $'+(managerData.contracts[theirs.value]?.salary||700000).toLocaleString()+')';};
   team.addEventListener('change',()=>{opponent.roster.length;const selected=seasonTeamByCode[team.value];theirs.replaceChildren();selected.roster.forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent=name;theirs.appendChild(o);});theirs.add(new Option('Draft pick only',''));updatePreview();});own.addEventListener('change',updatePreview);theirs.addEventListener('change',updatePreview);form.appendChild(preview);form.appendChild(seasonButton('PROPOSE TRADE',()=>{tradeWithPick(team.value,own.value,theirs.value,pick.checked||!theirs.value);renderSeasonPanel();},!ownOptions.length||!opponent.roster.length));updatePreview();seasonPanel.appendChild(form);
   const history=document.createElement('h3');history.textContent='TRADE HISTORY';seasonPanel.appendChild(history);(managerData.tradeHistory||[]).slice(0,15).forEach(t=>seasonPanel.appendChild(managerCard('SEASON '+t.season+' · DAY '+t.day,t.outgoing+' ↔ '+t.incoming+' · '+t.team)));if(!(managerData.tradeHistory||[]).length)seasonPanel.appendChild(managerCard('NO COMPLETED TRADES','Completed trades will appear here.'));
}else if(seasonState.view==='development'){
   const h=document.createElement('h3');h.textContent='PLAYER DEVELOPMENT';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard('TEAM CHEMISTRY & PLAY EXECUTION','CHEMISTRY '+(managerData.teamChemistry??50)+' / 100 · PLAY EXECUTION '+(managerData.playExecution??50)+' / 100'));seasonPanel.appendChild(managerCard('TRAINING','Assign one training focus to each player. Attributes improve gradually during individual practice. There is no training currency.'));
   const focusOptions=[{value:'shooting',label:'Shooting'},{value:'finishing',label:'Finishing'},{value:'passing',label:'Playmaking'},{value:'defense',label:'Defense'},{value:'rebounding',label:'Rebounding'},{value:'speed',label:'Athleticism'}];
   home.concat(benchPlayers).forEach(p=>{const current=seasonState.trainingAssignments?.[p.name]||'';const card=managerCard(p.name,'OVR '+playerOverall(p)+' · POTENTIAL '+p.stats.potential+' · '+(p.stats.injuryDaysRemaining>0?'INJURED':'AVAILABLE')+' · ACTIVE FOCUS: '+(current||'NONE'));const focus=managerSelect(focusOptions,current||'shooting');card.appendChild(focus);card.appendChild(seasonButton('ASSIGN TRAINING',()=>{trainFranchisePlayer(p.name,focus.value);renderSeasonPanel();},p.stats.injuryDaysRemaining>0));if(current)card.appendChild(seasonButton('REMOVE TRAINING',()=>{delete seasonState.trainingAssignments[p.name];renderSeasonPanel();}));seasonPanel.appendChild(card);});
}else if(seasonState.view==='staff'){
   const h=document.createElement('h3');h.textContent='TEAM STAFF';seasonPanel.appendChild(h);const roles=[['headCoach','BASKETBALL COACH',['Player Development','Tactical Knowledge','Experience']],['trainer','ATHLETIC TRAINER',['Fitness','Injury Prevention','Recovery']]];
   roles.forEach(([key,label,attrs])=>{const person=coaching[key];if(!Number.isFinite(person.contractYears))person.contractYears=2;if(!Number.isFinite(person.level))person.level=1;if(!Number.isFinite(person.age))person.age=key==='headCoach'?45:39;const rating=Math.max(1,Math.min(100,person.level*18+12));const card=managerCard(label,person.name+' · AGE '+person.age+' · '+(person.vacant?'VACANT':'ACTIVE')+' · OVERALL '+rating+' · $'+person.salary.toLocaleString()+'/year · '+person.contractYears+' years remaining · EXPIRES S'+(seasonState.seasonNumber+person.contractYears));attrs.forEach((a,i)=>{const line=document.createElement('p');line.textContent=a.toUpperCase()+' · '+Math.max(1,Math.min(100,rating+(i-1)*5))+'/100';card.appendChild(line);});card.appendChild(seasonButton('UPGRADE · seasonState.lastResult=label+' contract extended.';renderSeasonPanel();},person.vacant));card.appendChild(seasonButton('HIRE REPLACEMENT',()=>{person.name=key==='headCoach'?'New Basketball Coach':'New Athletic Trainer';person.vacant=false;person.level=1;person.salary=key==='headCoach'?1250000:425000;person.contractYears=2;seasonState.lastResult=label+' replacement hired.';renderSeasonPanel();}));card.appendChild(seasonButton('DISMISS',()=>{person.name='Vacant';person.vacant=true;person.salary=0;person.contractYears=0;seasonState.lastResult=label+' position is now vacant.';renderSeasonPanel();},person.vacant));seasonPanel.appendChild(card);});
}else if(seasonState.view==='finances'){
   const h=document.createElement('h3');h.textContent='TEAM FINANCES';seasonPanel.appendChild(h);const playerPayroll=homeTeam.roster.reduce((sum,n)=>sum+playerSalary(n),0),staffPayroll=coaching.headCoach.salary+coaching.trainer.salary,total=playerPayroll+staffPayroll,available=(managerData.salaryCap||30000000)-total;
   const stats=document.createElement('div');stats.className='manager-hero';[['AVAILABLE BUDGET','$'+managerData.cash.toLocaleString()],['ANNUAL TEAM PAYROLL','$'+total.toLocaleString()],['PLAYER PAYROLL','$'+playerPayroll.toLocaleString()],['STAFF PAYROLL','$'+staffPayroll.toLocaleString()],['REMAINING SALARY CAP','$'+available.toLocaleString()]].forEach(([label,value])=>{const card=document.createElement('div');card.className='manager-stat';card.textContent=label;const b=document.createElement('b');b.textContent=value;card.appendChild(b);stats.appendChild(card);});seasonPanel.appendChild(stats);
   seasonPanel.appendChild(managerCard('COACHING CREDITS',String(managerData.coachingCredentials||0)+' · 5 credits increase the spending budget and salary cap by $1,000,000.'));
   seasonPanel.appendChild(seasonButton('UPGRADE BUDGET · 5 CREDITS',()=>{if((managerData.coachingCredentials||0)<5)return;managerData.coachingCredentials-=5;managerData.cash+=1000000;managerData.salaryCap=(managerData.salaryCap||30000000)+1000000;managerData.transactions.unshift({day:coaching.day,label:'Budget upgrade',amount:1000000});saveCareer();renderSeasonPanel();},(managerData.coachingCredentials||0)<5));
   const payroll=document.createElement('h3');payroll.textContent='PLAYER PAYROLL';seasonPanel.appendChild(payroll);homeTeam.roster.forEach(n=>seasonPanel.appendChild(managerCard(n,'$'+playerSalary(n).toLocaleString()+' per year')));const staff=document.createElement('h3');staff.textContent='STAFF PAYROLL';seasonPanel.appendChild(staff);seasonPanel.appendChild(managerCard('BASKETBALL COACH','$'+coaching.headCoach.salary.toLocaleString()+' per year'));seasonPanel.appendChild(managerCard('ATHLETIC TRAINER','$'+coaching.trainer.salary.toLocaleString()+' per year'));const history=document.createElement('h3');history.textContent='FINANCIAL HISTORY';seasonPanel.appendChild(history);managerData.transactions.slice(0,12).forEach(t=>seasonPanel.appendChild(managerCard('DAY '+t.day+' · '+t.label,(t.amount<0?'-':'+')+'$'+Math.abs(t.amount).toLocaleString())));if(!managerData.transactions.length)seasonPanel.appendChild(managerCard('NO FINANCIAL HISTORY','Transactions will appear here as your season progresses.'));
}else if(seasonState.view==='playoffs'){
   const h=document.createElement('h3');h.textContent='PLAYOFF BRACKET · TOP FOUR PER CONFERENCE';seasonPanel.appendChild(h);
   seasonPanel.appendChild(managerCard('POSTSEASON FORMAT','First Round: one game. Conference Finals: best of three. Championship Finals: best of three. Maximum: 7 games per championship team.'));
   if(seasonState.phase==='regular')seasonPanel.appendChild(managerCard('QUALIFICATION','The top four teams in each conference qualify automatically. First Round matchups are #1 vs #4 and #2 vs #3.'));
   else {
    ['Eastern','Western'].forEach(conf=>{const seeds=seasonState.playoffSeeds?.[conf]||[];const block=document.createElement('section');block.className='season-card';const title=document.createElement('h4');title.textContent=conf.toUpperCase()+' CONFERENCE';block.appendChild(title);if(seeds.length){const row=document.createElement('p');row.textContent='FIRST ROUND · #1 '+seasonTeamByCode[seeds[0]].name+' vs #4 '+seasonTeamByCode[seeds[3]].name+' · #2 '+seasonTeamByCode[seeds[1]].name+' vs #3 '+seasonTeamByCode[seeds[2]].name;block.appendChild(row);}const keys=conf==='Eastern'?['East First Round 1','East First Round 2']:['West First Round 1','West First Round 2'];keys.forEach(key=>{const s=seasonState.series[key];if(s){const row=document.createElement('p');row.textContent=s.a+' '+s.aw+'–'+s.bw+' '+s.b+' · WINNER '+s.winner;block.appendChild(row);}});const final=conf==='Eastern'?seasonState.eastFinal:seasonState.westFinal;if(final?.a&&final?.b){const row=document.createElement('p');row.textContent='CONFERENCE FINALS · '+(final.winner?final.a+' '+final.aw+'–'+final.bw+' '+final.b+' · CHAMPION '+final.winner:final.a+' vs '+final.b+' · BEST OF 3');block.appendChild(row);}seasonPanel.appendChild(block);});
    const f=seasonState.series['Championship Finals'];if(f)seasonPanel.appendChild(managerCard('CHAMPIONSHIP FINALS',f.a+' '+f.aw+'–'+f.bw+' '+f.b+' · '+(f.done?'CHAMPION '+f.winner:'BEST OF 3')));
   }
   if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))seasonPanel.appendChild(seasonButton(seasonState.phase==='playoffs'?'PLAY FIRST ROUND':seasonState.phase==='conferenceFinals'?'PLAY CONFERENCE FINALS':'PLAY CHAMPIONSHIP FINALS',()=>{simulatePlayoffStage();renderSeasonPanel();}));
   if(seasonState.champion)seasonPanel.appendChild(managerCard('LEAGUE CHAMPION',seasonTeamByCode[seasonState.champion].city+' '+seasonTeamByCode[seasonState.champion].name));
}else if(seasonState.view==='settings'){
  const h=document.createElement('h3');h.textContent='GAME SETTINGS';seasonPanel.appendChild(h);
  const matchCard=managerCard('MATCH SETTINGS','Choose how long each of the four quarters lasts. Changes apply to your next game.');const quarterLabel=document.createElement('label');quarterLabel.textContent='QUARTER LENGTH';quarterLabel.style.display='block';quarterLabel.style.fontWeight='900';quarterLabel.style.marginTop='8px';const quarterSelect=managerSelect([2,3,4,5].map(v=>({value:String(v),label:v+' minutes'})),String(gameSettings.quarterLength));quarterSelect.setAttribute('aria-label','Quarter length');quarterSelect.addEventListener('change',()=>{gameSettings.quarterLength=Number(quarterSelect.value);saveGameSettings();});matchCard.append(quarterLabel,quarterSelect);seasonPanel.appendChild(matchCard);
  const audioCard=managerCard('AUDIO SETTINGS','Adjust the background music and basketball sound effects independently. Set either slider to 0 to mute it.');
  const addVolumeControl=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const line=document.createElement('div');line.style.display='flex';line.style.justifyContent='space-between';line.style.alignItems='center';line.style.gap='8px';const name=document.createElement('label');name.textContent=label;name.style.fontWeight='900';const value=document.createElement('strong');value.textContent=gameSettings[key]+'%';line.append(name,value);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(gameSettings[key]);slider.style.width='100%';slider.setAttribute('aria-label',label+' volume');slider.addEventListener('input',()=>{gameSettings[key]=Number(slider.value);value.textContent=slider.value+'%';saveGameSettings();applyAudioSettings();if(key==='musicVolume'&&running&&gameSettings.musicVolume>0)startMusic();});wrap.append(line,slider);audioCard.appendChild(wrap);};
  addVolumeControl('MUSIC VOLUME','musicVolume');addVolumeControl('SOUND EFFECTS VOLUME','sfxVolume');seasonPanel.appendChild(audioCard);
  const controlCard=managerCard('TOUCH CONTROLS','Choose which side of the screen the joystick and action buttons use. Changes apply immediately in gameplay.');
  const addSideSelect=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const name=document.createElement('label');name.textContent=label;name.style.display='block';name.style.fontWeight='900';name.style.marginBottom='6px';const select=document.createElement('select');select.style.width='100%';select.style.padding='10px';select.style.borderRadius='6px';[['left','Bottom left'],['right','Bottom right']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o);});select.value=gameSettings[key];select.addEventListener('change',()=>{gameSettings[key]=select.value;saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);updateControlPreview();});wrap.append(name,select);controlCard.appendChild(wrap);};
  addSideSelect('JOYSTICK POSITION','joystickSide');addSideSelect('ACTION BUTTONS POSITION','actionSide');
  const preview=document.createElement('div');preview.className='control-layout-preview';preview.innerHTML='<span>JOYSTICK</span><span>SHOOT · PASS · SWITCH</span>';const updateControlPreview=()=>{const same=gameSettings.joystickSide===gameSettings.actionSide;preview.style.flexDirection=same?'column':'row';preview.style.alignItems=same?(gameSettings.joystickSide==='left'?'flex-start':'flex-end'):'center';preview.style.justifyContent=same?'center':'space-between';preview.firstElementChild.style.order=gameSettings.joystickSide==='left'?0:2;preview.lastElementChild.style.order=gameSettings.actionSide==='left'?0:2;};updateControlPreview();controlCard.appendChild(preview);seasonPanel.appendChild(controlCard);
  seasonPanel.appendChild(managerCard('CAREER SAVE','Your season is saved automatically in this browser on this device.'));seasonPanel.appendChild(seasonButton('SAVE CAREER NOW',()=>{saveCareer();seasonState.lastResult='CAREER SAVED';renderSeasonPanel();}));seasonPanel.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));
  }else if(seasonState.view==='hall'){
  renderHallOfFame();
  }else if(seasonState.view==='draft'){
   const h=document.createElement('h3');h.textContent='ROOKIE DRAFT · DRAFT BOARD';seasonPanel.appendChild(h);
   if(!seasonState.draft.length)seasonPanel.appendChild(managerCard('DRAFT NOT OPEN','The Draft Board becomes available after the Championship Finals.'));
   else {
    if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=3;
    seasonPanel.appendChild(managerCard('SCOUTING OPPORTUNITIES',seasonState.scoutingRemaining+' of '+seasonState.scoutingLimit+' scouting opportunities remaining. Scouting reveals potential, not guaranteed future performance.'));
    const slot=currentDraftSlot();if(seasonState.phase==='draft'&&slot){seasonPanel.appendChild(managerCard('ON THE CLOCK · PICK '+(seasonState.draftPick+1),'ROUND '+(slot.round||1)+' · '+slot.team+' · '+(slot.team===homeTeam.short?'YOUR TURN':'CPU TURN')));seasonPanel.appendChild(managerCard('YOUR UPCOMING PICKS',seasonState.draft.map((p,i)=>({p,i})).filter(x=>x.i>=seasonState.draftPick&&x.p.team===homeTeam.short).map(x=>'#'+(x.i+1)).join(', ')||'None'));seasonPanel.appendChild(seasonButton('NEXT PICK',()=>{advanceDraft();renderSeasonPanel();},slot.team===homeTeam.short));seasonPanel.appendChild(seasonButton('SKIP TO YOUR PICK',()=>{advanceDraft(true);renderSeasonPanel();},slot.team===homeTeam.short));}
    seasonState.draft.forEach((p,i)=>{const card=document.createElement('div');card.className='season-card draft-prospect-card';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait({name:p.name,stats:p},i);portrait.alt=p.name+' portrait';const title=document.createElement('strong');title.textContent=(p.selected?'PICK '+p.selectionNumber+' · ':'')+p.name+' · '+p.position+' · AGE '+p.age;const status=document.createElement('p');status.textContent='CURRENT OVERALL '+p.overall+' · '+(p.selected?'DRAFTED BY '+p.draftedBy:'AVAILABLE');const attrs=document.createElement('p');attrs.textContent='SHO '+p.shooting+' · FIN '+p.finishing+' · PAS '+p.passing+' · REB '+p.rebounding+' · DEF '+p.defense+' · STR '+p.strength;const potential=document.createElement('p');potential.className='draft-potential';potential.textContent='POTENTIAL: '+(p.scouted?p.potential:'UNKNOWN — SCOUT TO REVEAL');card.append(portrait,title,status,attrs,potential);if(!p.scouted&&!p.selected)card.appendChild(seasonButton('SCOUT PLAYER · '+seasonState.scoutingRemaining+' LEFT',()=>{scoutDraftProspect(i);renderSeasonPanel();},seasonState.scoutingRemaining<=0||seasonState.phase!=='draft'));if(!p.selected)card.appendChild(seasonButton('DRAFT PLAYER',()=>{draftPlayer(i);renderSeasonPanel();},seasonState.phase!=='draft'||currentDraftSlot()?.team!==homeTeam.short));seasonPanel.appendChild(card);});
    if(seasonState.phase==='complete')seasonPanel.appendChild(seasonButton('START NEXT SEASON ▶',()=>startNextSeason()));
   }
  }
  const footer=document.createElement('div');footer.className='manager-actions';footer.appendChild(seasonButton('SAVE CAREER',()=>{saveCareer();seasonState.lastResult='CAREER SAVED ON THIS DEVICE';renderSeasonPanel();}));footer.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));footer.appendChild(seasonButton('BACK TO DASHBOARD',()=>openDashboardView('dashboard')));seasonPanel.appendChild(footer);
  updateNextActionButton();
  saveCareer();
}
initSeasonStats();buildSeasonSchedule();
seasonToggle.addEventListener('click',()=>{renderSeasonPanel();seasonPanel.classList.add('open');});

function resetSeasonForNewCareer(){Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;Object.assign(coaching,{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000},day:1,gamesCompleted:0});initSeasonStats();buildSeasonSchedule();}
function startNextSeason(){if(seasonState.phase!=='complete')return;const nextNumber=seasonState.seasonNumber+1,hallOfFame=seasonState.hallOfFame||[],retiredPlayers=seasonState.retiredPlayers||[],championHistory=seasonState.championHistory||[];Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,champion:null,hallOfFame,retiredPlayers,championHistory,dashboardConference:homeTeam.conference||'Eastern',view:'overview',lastResult:'WELCOME TO SEASON '+nextNumber,seasonNumber:nextNumber,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;coaching.day=1;activeSeasonFixture=null;initSeasonStats();buildSeasonSchedule();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);saveCareer();renderSeasonPanel();}
function beginNewCareer(teamCode){const savedManagerName=managerCareer.name||'Manager';Object.assign(managerCareer,{name:savedManagerName,careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]});TEAMS.forEach(t=>t.roster=(DEFAULT_ROSTERS.get(t.short)||[]).slice());homeTeam=TEAMS.find(t=>t.short===teamCode)||TEAMS[0];awayTeam=TEAMS.find(t=>t!==homeTeam);freeAgents.forEach(p=>p.signed=false);Object.assign(managerData,{cash:8000000,sponsorIncome:1100000,ticketIncome:350000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[]});TEAMS.forEach(t=>t.roster.forEach((name,i)=>{managerData.contracts[name]={salary:550000+i*95000,years:2,bonus:0};}));rebuildTeams();resetSeasonForNewCareer();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);seasonState.dashboardConference=homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');saveCareer();document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.add('hidden');document.getElementById('start-btn').hidden=false;document.getElementById('start-btn').textContent='TIP OFF';ui.overlay.classList.remove('hidden');seasonPanel.classList.remove('open');}
function exportCareerFile(){if(!careerStarted){return;}saveCareer();const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return;const blob=new Blob([raw],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='retro-hoops-'+homeTeam.short.toLowerCase()+'-career.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

const teamSelect=document.getElementById('career-team-select');TEAMS.forEach(t=>{const option=document.createElement('option');option.value=t.short;option.textContent=t.city+' '+t.name;teamSelect.appendChild(option);});
document.getElementById('new-career-btn').addEventListener('click',()=>{document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');});
document.getElementById('create-career-btn').addEventListener('click',()=>{beginNewCareer(teamSelect.value);ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');});
document.getElementById('load-career-btn').addEventListener('click',()=>{if(loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}else alert('No valid career save found on this device.');});
document.getElementById('load-career-btn').disabled=!localStorage.getItem(CAREER_SAVE_KEY);
if(localStorage.getItem(CAREER_SAVE_KEY)&&loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}

+(person.level*600000).toLocaleString(),()=>{upgradeStaff(key);renderSeasonPanel();},person.vacant||person.level>=5||managerData.cash<person.level*600000));card.appendChild(seasonButton('EXTEND CONTRACT',()=>{person.contractYears++;seasonState.lastResult=label+' contract extended.';renderSeasonPanel();},person.vacant));card.appendChild(seasonButton('HIRE REPLACEMENT',()=>{person.name=key==='headCoach'?'New Basketball Coach':'New Athletic Trainer';person.vacant=false;person.level=1;person.salary=key==='headCoach'?1250000:425000;person.contractYears=2;seasonState.lastResult=label+' replacement hired.';renderSeasonPanel();}));card.appendChild(seasonButton('DISMISS',()=>{person.name='Vacant';person.vacant=true;person.salary=0;person.contractYears=0;seasonState.lastResult=label+' position is now vacant.';renderSeasonPanel();},person.vacant));seasonPanel.appendChild(card);});
}else if(seasonState.view==='finances'){
   const h=document.createElement('h3');h.textContent='TEAM FINANCES';seasonPanel.appendChild(h);const playerPayroll=homeTeam.roster.reduce((sum,n)=>sum+playerSalary(n),0),staffPayroll=coaching.headCoach.salary+coaching.trainer.salary,total=playerPayroll+staffPayroll,available=(managerData.salaryCap||30000000)-total;
   const stats=document.createElement('div');stats.className='manager-hero';[['AVAILABLE BUDGET','$'+managerData.cash.toLocaleString()],['ANNUAL TEAM PAYROLL','$'+total.toLocaleString()],['PLAYER PAYROLL','$'+playerPayroll.toLocaleString()],['STAFF PAYROLL','$'+staffPayroll.toLocaleString()],['REMAINING SALARY CAP','$'+available.toLocaleString()]].forEach(([label,value])=>{const card=document.createElement('div');card.className='manager-stat';card.textContent=label;const b=document.createElement('b');b.textContent=value;card.appendChild(b);stats.appendChild(card);});seasonPanel.appendChild(stats);
   const payroll=document.createElement('h3');payroll.textContent='PLAYER PAYROLL';seasonPanel.appendChild(payroll);homeTeam.roster.forEach(n=>seasonPanel.appendChild(managerCard(n,'$'+playerSalary(n).toLocaleString()+' per year')));const staff=document.createElement('h3');staff.textContent='STAFF PAYROLL';seasonPanel.appendChild(staff);seasonPanel.appendChild(managerCard('BASKETBALL COACH','$'+coaching.headCoach.salary.toLocaleString()+' per year'));seasonPanel.appendChild(managerCard('ATHLETIC TRAINER','$'+coaching.trainer.salary.toLocaleString()+' per year'));const history=document.createElement('h3');history.textContent='FINANCIAL HISTORY';seasonPanel.appendChild(history);managerData.transactions.slice(0,12).forEach(t=>seasonPanel.appendChild(managerCard('DAY '+t.day+' · '+t.label,(t.amount<0?'-':'+')+'$'+Math.abs(t.amount).toLocaleString())));if(!managerData.transactions.length)seasonPanel.appendChild(managerCard('NO FINANCIAL HISTORY','Transactions will appear here as your season progresses.'));
}else if(seasonState.view==='playoffs'){
   const h=document.createElement('h3');h.textContent='PLAYOFF BRACKET · TOP FOUR PER CONFERENCE';seasonPanel.appendChild(h);
   seasonPanel.appendChild(managerCard('POSTSEASON FORMAT','First Round: one game. Conference Finals: best of three. Championship Finals: best of three. Maximum: 7 games per championship team.'));
   if(seasonState.phase==='regular')seasonPanel.appendChild(managerCard('QUALIFICATION','The top four teams in each conference qualify automatically. First Round matchups are #1 vs #4 and #2 vs #3.'));
   else {
    ['Eastern','Western'].forEach(conf=>{const seeds=seasonState.playoffSeeds?.[conf]||[];const block=document.createElement('section');block.className='season-card';const title=document.createElement('h4');title.textContent=conf.toUpperCase()+' CONFERENCE';block.appendChild(title);if(seeds.length){const row=document.createElement('p');row.textContent='FIRST ROUND · #1 '+seasonTeamByCode[seeds[0]].name+' vs #4 '+seasonTeamByCode[seeds[3]].name+' · #2 '+seasonTeamByCode[seeds[1]].name+' vs #3 '+seasonTeamByCode[seeds[2]].name;block.appendChild(row);}const keys=conf==='Eastern'?['East First Round 1','East First Round 2']:['West First Round 1','West First Round 2'];keys.forEach(key=>{const s=seasonState.series[key];if(s){const row=document.createElement('p');row.textContent=s.a+' '+s.aw+'–'+s.bw+' '+s.b+' · WINNER '+s.winner;block.appendChild(row);}});const final=conf==='Eastern'?seasonState.eastFinal:seasonState.westFinal;if(final?.a&&final?.b){const row=document.createElement('p');row.textContent='CONFERENCE FINALS · '+(final.winner?final.a+' '+final.aw+'–'+final.bw+' '+final.b+' · CHAMPION '+final.winner:final.a+' vs '+final.b+' · BEST OF 3');block.appendChild(row);}seasonPanel.appendChild(block);});
    const f=seasonState.series['Championship Finals'];if(f)seasonPanel.appendChild(managerCard('CHAMPIONSHIP FINALS',f.a+' '+f.aw+'–'+f.bw+' '+f.b+' · '+(f.done?'CHAMPION '+f.winner:'BEST OF 3')));
   }
   if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))seasonPanel.appendChild(seasonButton(seasonState.phase==='playoffs'?'PLAY FIRST ROUND':seasonState.phase==='conferenceFinals'?'PLAY CONFERENCE FINALS':'PLAY CHAMPIONSHIP FINALS',()=>{simulatePlayoffStage();renderSeasonPanel();}));
   if(seasonState.champion)seasonPanel.appendChild(managerCard('LEAGUE CHAMPION',seasonTeamByCode[seasonState.champion].city+' '+seasonTeamByCode[seasonState.champion].name));
}else if(seasonState.view==='settings'){
  const h=document.createElement('h3');h.textContent='GAME SETTINGS';seasonPanel.appendChild(h);
  const matchCard=managerCard('MATCH SETTINGS','Choose how long each of the four quarters lasts. Changes apply to your next game.');const quarterLabel=document.createElement('label');quarterLabel.textContent='QUARTER LENGTH';quarterLabel.style.display='block';quarterLabel.style.fontWeight='900';quarterLabel.style.marginTop='8px';const quarterSelect=managerSelect([2,3,4,5].map(v=>({value:String(v),label:v+' minutes'})),String(gameSettings.quarterLength));quarterSelect.setAttribute('aria-label','Quarter length');quarterSelect.addEventListener('change',()=>{gameSettings.quarterLength=Number(quarterSelect.value);saveGameSettings();});matchCard.append(quarterLabel,quarterSelect);seasonPanel.appendChild(matchCard);
  const audioCard=managerCard('AUDIO SETTINGS','Adjust the background music and basketball sound effects independently. Set either slider to 0 to mute it.');
  const addVolumeControl=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const line=document.createElement('div');line.style.display='flex';line.style.justifyContent='space-between';line.style.alignItems='center';line.style.gap='8px';const name=document.createElement('label');name.textContent=label;name.style.fontWeight='900';const value=document.createElement('strong');value.textContent=gameSettings[key]+'%';line.append(name,value);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(gameSettings[key]);slider.style.width='100%';slider.setAttribute('aria-label',label+' volume');slider.addEventListener('input',()=>{gameSettings[key]=Number(slider.value);value.textContent=slider.value+'%';saveGameSettings();applyAudioSettings();if(key==='musicVolume'&&running&&gameSettings.musicVolume>0)startMusic();});wrap.append(line,slider);audioCard.appendChild(wrap);};
  addVolumeControl('MUSIC VOLUME','musicVolume');addVolumeControl('SOUND EFFECTS VOLUME','sfxVolume');seasonPanel.appendChild(audioCard);
  const controlCard=managerCard('TOUCH CONTROLS','Choose which side of the screen the joystick and action buttons use. Changes apply immediately in gameplay.');
  const addSideSelect=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const name=document.createElement('label');name.textContent=label;name.style.display='block';name.style.fontWeight='900';name.style.marginBottom='6px';const select=document.createElement('select');select.style.width='100%';select.style.padding='10px';select.style.borderRadius='6px';[['left','Bottom left'],['right','Bottom right']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o);});select.value=gameSettings[key];select.addEventListener('change',()=>{gameSettings[key]=select.value;saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);updateControlPreview();});wrap.append(name,select);controlCard.appendChild(wrap);};
  addSideSelect('JOYSTICK POSITION','joystickSide');addSideSelect('ACTION BUTTONS POSITION','actionSide');
  const preview=document.createElement('div');preview.className='control-layout-preview';preview.innerHTML='<span>JOYSTICK</span><span>SHOOT · PASS · SWITCH</span>';const updateControlPreview=()=>{const same=gameSettings.joystickSide===gameSettings.actionSide;preview.style.flexDirection=same?'column':'row';preview.style.alignItems=same?(gameSettings.joystickSide==='left'?'flex-start':'flex-end'):'center';preview.style.justifyContent=same?'center':'space-between';preview.firstElementChild.style.order=gameSettings.joystickSide==='left'?0:2;preview.lastElementChild.style.order=gameSettings.actionSide==='left'?0:2;};updateControlPreview();controlCard.appendChild(preview);seasonPanel.appendChild(controlCard);
  seasonPanel.appendChild(managerCard('CAREER SAVE','Your season is saved automatically in this browser on this device.'));seasonPanel.appendChild(seasonButton('SAVE CAREER NOW',()=>{saveCareer();seasonState.lastResult='CAREER SAVED';renderSeasonPanel();}));seasonPanel.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));
  }else if(seasonState.view==='hall'){
  renderHallOfFame();
  }else if(seasonState.view==='draft'){
   const h=document.createElement('h3');h.textContent='ROOKIE DRAFT · DRAFT BOARD';seasonPanel.appendChild(h);
   if(!seasonState.draft.length)seasonPanel.appendChild(managerCard('DRAFT NOT OPEN','The Draft Board becomes available after the Championship Finals.'));
   else {
    if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=3;
    seasonPanel.appendChild(managerCard('SCOUTING OPPORTUNITIES',seasonState.scoutingRemaining+' of 3 scouting opportunities remaining. Scouting reveals potential, not guaranteed future performance.'));
    seasonState.draft.forEach((p,i)=>{const card=document.createElement('div');card.className='season-card draft-prospect-card';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait({name:p.name,stats:p},i);portrait.alt=p.name+' portrait';const title=document.createElement('strong');title.textContent='#'+(i+1)+' · '+p.name+' · '+p.position+' · AGE '+p.age;const status=document.createElement('p');status.textContent='CURRENT OVERALL '+p.overall+' · '+(p.selected?'DRAFTED BY '+p.draftedBy:'AVAILABLE');const attrs=document.createElement('p');attrs.textContent='SHO '+p.shooting+' · FIN '+p.finishing+' · PAS '+p.passing+' · REB '+p.rebounding+' · DEF '+p.defense+' · STR '+p.strength;const potential=document.createElement('p');potential.className='draft-potential';potential.textContent='POTENTIAL: '+(p.scouted?p.potential:'UNKNOWN — SCOUT TO REVEAL');card.append(portrait,title,status,attrs,potential);if(!p.scouted&&!p.selected)card.appendChild(seasonButton('SCOUT PLAYER · '+seasonState.scoutingRemaining+' LEFT',()=>{scoutDraftProspect(i);renderSeasonPanel();},seasonState.scoutingRemaining<=0||seasonState.phase!=='draft'));if(!p.selected)card.appendChild(seasonButton('DRAFT FOR '+p.team,()=>{draftPlayer(i);renderSeasonPanel();},seasonState.phase!=='draft'));seasonPanel.appendChild(card);});
    if(seasonState.phase==='complete')seasonPanel.appendChild(seasonButton('START NEXT SEASON ▶',()=>startNextSeason()));
   }
  }
  const footer=document.createElement('div');footer.className='manager-actions';footer.appendChild(seasonButton('SAVE CAREER',()=>{saveCareer();seasonState.lastResult='CAREER SAVED ON THIS DEVICE';renderSeasonPanel();}));footer.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));footer.appendChild(seasonButton('BACK TO DASHBOARD',()=>openDashboardView('dashboard')));seasonPanel.appendChild(footer);
  updateNextActionButton();
  saveCareer();
}
initSeasonStats();buildSeasonSchedule();
seasonToggle.addEventListener('click',()=>{renderSeasonPanel();seasonPanel.classList.add('open');});

function resetSeasonForNewCareer(){Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;Object.assign(coaching,{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000},day:1,gamesCompleted:0});initSeasonStats();buildSeasonSchedule();}
function startNextSeason(){if(seasonState.phase!=='complete')return;const nextNumber=seasonState.seasonNumber+1,hallOfFame=seasonState.hallOfFame||[],retiredPlayers=seasonState.retiredPlayers||[],championHistory=seasonState.championHistory||[];Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,champion:null,hallOfFame,retiredPlayers,championHistory,dashboardConference:homeTeam.conference||'Eastern',view:'overview',lastResult:'WELCOME TO SEASON '+nextNumber,seasonNumber:nextNumber,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;coaching.day=1;activeSeasonFixture=null;initSeasonStats();buildSeasonSchedule();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);saveCareer();renderSeasonPanel();}
function beginNewCareer(teamCode){const savedManagerName=managerCareer.name||'Manager';Object.assign(managerCareer,{name:savedManagerName,careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]});TEAMS.forEach(t=>t.roster=(DEFAULT_ROSTERS.get(t.short)||[]).slice());homeTeam=TEAMS.find(t=>t.short===teamCode)||TEAMS[0];awayTeam=TEAMS.find(t=>t!==homeTeam);freeAgents.forEach(p=>p.signed=false);Object.assign(managerData,{cash:8000000,sponsorIncome:1100000,ticketIncome:350000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[]});TEAMS.forEach(t=>t.roster.forEach((name,i)=>{managerData.contracts[name]={salary:550000+i*95000,years:2,bonus:0};}));rebuildTeams();resetSeasonForNewCareer();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);seasonState.dashboardConference=homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');saveCareer();document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.add('hidden');document.getElementById('start-btn').hidden=false;document.getElementById('start-btn').textContent='TIP OFF';ui.overlay.classList.remove('hidden');seasonPanel.classList.remove('open');}
function exportCareerFile(){if(!careerStarted){return;}saveCareer();const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return;const blob=new Blob([raw],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='retro-hoops-'+homeTeam.short.toLowerCase()+'-career.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

const teamSelect=document.getElementById('career-team-select');TEAMS.forEach(t=>{const option=document.createElement('option');option.value=t.short;option.textContent=t.city+' '+t.name;teamSelect.appendChild(option);});
document.getElementById('new-career-btn').addEventListener('click',()=>{document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');});
document.getElementById('create-career-btn').addEventListener('click',()=>{beginNewCareer(teamSelect.value);ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');});
document.getElementById('load-career-btn').addEventListener('click',()=>{if(loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}else alert('No valid career save found on this device.');});
document.getElementById('load-career-btn').disabled=!localStorage.getItem(CAREER_SAVE_KEY);
if(localStorage.getItem(CAREER_SAVE_KEY)&&loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}

+c.salary.toLocaleString()+' per season.';saveCareer();}
function releaseReserve(name){const index=homeTeam.roster.indexOf(name);if(index<5||homeTeam.roster.length<=5){seasonState.lastResult='Only reserve players can be released. Keep at least five players.';return;}homeTeam.roster.splice(index,1);benchPlayers=benchPlayers.filter(p=>p.name!==name);delete managerData.contracts[name];seasonState.lastResult=name+' released. No contract buyout is charged.';saveCareer();}
function executeTrade(teamCode,ownName,otherName){const other=seasonTeamByCode[teamCode];if(!other||other===homeTeam||!ownName||!otherName){seasonState.lastResult='Choose both players for the trade.';return;}const ownIndex=homeTeam.roster.indexOf(ownName),otherIndex=other.roster.indexOf(otherName);if(ownIndex<0||otherIndex<0){seasonState.lastResult='Choose players who are currently on their teams.';return;}const ownSalary=playerSalary(ownName),otherSalary=managerData.contracts[otherName]?.salary||700000;if(teamPayroll()-ownSalary+otherSalary>(managerData.salaryCap||30000000)){seasonState.lastResult='Trade declined: this would exceed your $'+(managerData.salaryCap||30000000).toLocaleString()+' salary cap.';return;}const statsByName=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));homeTeam.roster[ownIndex]=otherName;other.roster[otherIndex]=ownName;const oldContract=managerData.contracts[ownName]||{salary:ownSalary,years:2};managerData.contracts[ownName]={...(managerData.contracts[otherName]||{salary:otherSalary,years:2})};managerData.contracts[otherName]=oldContract;rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(statsByName.has(p.name))p.stats={...p.stats,...statsByName.get(p.name)};});seasonState.lastResult='TRADE COMPLETE · '+ownName+' exchanged for '+otherName+'.';managerData.tradeHistory=managerData.tradeHistory||[];managerData.tradeHistory.unshift({day:coaching.day,season:seasonState.seasonNumber,team:teamCode,outgoing:ownName,incoming:otherName,outgoingSalary:ownSalary,incomingSalary:otherSalary});managerData.tradeHistory=managerData.tradeHistory.slice(0,50);managerData.transactions.unshift({day:coaching.day,label:'Player trade completed',amount:0});saveCareer();}
function trainFranchisePlayer(name,focus){const p=activePlayerByName(name);if(!p)return;if(p.stats.injuryDaysRemaining>0){seasonState.lastResult=name+' cannot train while injured.';return;}if(!['shooting','finishing','passing','defense','rebounding','speed'].includes(focus)){seasonState.lastResult='Choose a valid training focus.';return;}seasonState.trainingAssignments=seasonState.trainingAssignments||{};seasonState.trainingAssignments[name]=focus;seasonState.lastResult=name+' assigned to '+focus+' training. Progress is applied during individual practice.';saveCareer();}

function upgradeStaff(role){const staff=coaching[role];if(!staff||staff.level>=5){seasonState.lastResult='This staff member is already at the maximum level.';return;}const cost=staff.level*600000;if(managerData.cash<cost){seasonState.lastResult='Not enough cash for this staff upgrade.';return;}managerData.cash-=cost;staff.level++;staff.salary=Math.round(staff.salary*1.12);managerData.transactions.unshift({day:coaching.day,label:staff.name+' upgraded to level '+staff.level,amount:-cost});seasonState.lastResult=staff.name+' upgraded to level '+staff.level+'.';saveCareer();}
function managerSelect(options,value){const el=document.createElement('select');options.forEach(o=>{const op=document.createElement('option');op.value=o.value;op.textContent=o.label;el.appendChild(op);});if(value!==undefined)el.value=value;return el;}
function managerCard(title,detail){const card=document.createElement('div');card.className='season-card';const strong=document.createElement('strong');strong.textContent=title;const p=document.createElement('p');p.textContent=detail;card.append(strong,p);return card;}
function prospectProfile(teamCode,name,index){const key=teamCode+'|'+name;if(managerData.scoutedPlayers[key])return managerData.scoutedPlayers[key];let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;const base=65+(hash%17);return {key,teamCode,name,overall:base,shooting:Math.min(96,base+((hash>>>3)%9)-4),finishing:Math.min(96,base+((hash>>>7)%9)-4),strength:Math.min(96,base+((hash>>>11)%9)-4),potential:Math.min(99,base+8+((hash>>>15)%13)),salary:Math.round((450000+base*11500)/50000)*50000,scouted:false,index};}
function negotiatePlayerContract(name,multiplier,years){const p=activePlayerByName(name),c=defaultContract(name,p?.stats?.salary),offer=Math.round(c.salary*multiplier);if(c.years>=4){seasonState.lastResult='This player already has the maximum four-year contract.';return;}if(teamPayroll()-c.salary+offer>(managerData.salaryCap||30000000)){seasonState.lastResult='Offer declined: it would exceed your current salary cap.';return;}c.salary=offer;c.years=Math.min(4,Math.max(c.years,Number(years)||2));managerData.contracts[name]=c;seasonState.lastResult='Contract agreed: '+name+' · '+c.years+' years · $'+offer.toLocaleString()+' per season.';saveCareer();}
function scoutProspect(teamCode,name,index){const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name;if(!team||team===homeTeam||team.roster.indexOf(name)<5)return;if(managerData.scoutedPlayers[key]?.scouted)return;if(managerData.cash<50000){seasonState.lastResult='Scouting a player costs $50,000.';return;}managerData.cash-=50000;const profile=prospectProfile(teamCode,name,index);profile.scouted=true;managerData.scoutedPlayers[key]=profile;managerData.scoutingReports.unshift({day:coaching.day,player:name,team:teamCode,cost:50000});managerData.scoutingReports=managerData.scoutingReports.slice(0,20);seasonState.lastResult='SCOUTING REPORT COMPLETE · '+name+' · OVR '+profile.overall+' · POT '+profile.potential;saveCareer();}
function recruitProspect(teamCode,name,index,years=2){const team=seasonTeamByCode[teamCode],key=teamCode+'|'+name,profile=managerData.scoutedPlayers[key];if(!team||!profile?.scouted){seasonState.lastResult='Scout this player before making a recruitment offer.';return;}const rosterIndex=team.roster.indexOf(name);if(rosterIndex<5){seasonState.lastResult='Only reserve players are currently available on the transfer market.';return;}if(homeTeam.roster.length>=10){seasonState.lastResult='Roster limit reached: 10 players. Release a reserve first.';return;}if(team.roster.length<=5){seasonState.lastResult='The other team must keep at least five players.';return;}if(teamPayroll()+profile.salary>(managerData.salaryCap||30000000)){seasonState.lastResult='Recruitment offer exceeds your current salary cap.';return;}const existingStats=new Map(home.concat(benchPlayers).map(p=>[p.name,{...p.stats}]));team.roster.splice(rosterIndex,1);homeTeam.roster.push(name);managerData.contracts[name]={salary:profile.salary,years:Math.min(4,Math.max(1,Number(years)||2)),bonus:0};delete managerData.scoutedPlayers[key];rebuildTeams();home.concat(benchPlayers).forEach(p=>{if(existingStats.has(p.name))p.stats={...p.stats,...existingStats.get(p.name)};});const recruited=benchPlayers.find(p=>p.name===name);if(recruited){recruited.stats.shooting=profile.shooting;recruited.stats.finishing=profile.finishing;recruited.stats.strength=profile.strength;recruited.stats.potential=profile.potential;recruited.stats.salary=profile.salary;}seasonState.playerStats[homeTeam.short+'-'+(homeTeam.roster.length-1)]={team:homeTeam.short,name,gp:0,pts:0,reb:0,ast:0,stl:0};managerData.transactions.unshift({day:coaching.day,label:'Recruited '+name+' from '+team.city,amount:0});seasonState.lastResult='RECRUITMENT COMPLETE · '+name+' joins on a '+managerData.contracts[name].years+'-year deal.';saveCareer();}

function openDashboardView(view){seasonState.view=view;renderSeasonPanel();seasonPanel.classList.add('open');}
function nextFranchiseGame(){return seasonState.fixtures.flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));}
function nextGameDay(game){if(!game)return Infinity;const fixture=seasonState.fixtures.find(r=>r.round===game.round);return fixture?(fixture.day||game.day||Infinity):Infinity;}
function updateNextActionButton(){const game=nextFranchiseGame(),gameToday=!!game&&coaching.day>=nextGameDay(game);if(game)playNextButton.textContent=gameToday?'TIP OFF':'NEXT DAY';else if(seasonState.phase==='regular')playNextButton.textContent='SEASON COMPLETE';else if(seasonState.phase==='complete')playNextButton.textContent='SEASON COMPLETE';else playNextButton.textContent='📅 NEXT DAY';playNextButton.disabled=running||(!game&&seasonState.phase==='regular')||seasonState.phase==='complete';}
function franchiseMetrics(){const players=home.concat(benchPlayers),rating=Math.round(players.reduce((sum,p)=>sum+playerOverall(p),0)/Math.max(1,players.length)),morale=Math.round(players.reduce((sum,p)=>sum+(p.stats.morale||75),0)/Math.max(1,players.length)),record=seasonState.standings[homeTeam.short]||{w:0,l:0},games=record.w+record.l,winRate=games?record.w/games:.5,fans=clamp(Math.round(48+winRate*34+morale*.18+(rating-70)*.35),0,100);return {rating,morale,fans};}
function renderDashboard(){
 document.body.classList.add('dashboard-active');
 const game=nextFranchiseGame(),metrics=franchiseMetrics(),conf=seasonState.dashboardConference||(homeTeam.conference||'Eastern');
 const players=home.concat(benchPlayers),avg=k=>Math.round(players.reduce((v,p)=>v+(p.stats[k]||70),0)/Math.max(1,players.length));
 const offense=Math.round((avg('shooting')+avg('finishing'))/2),defense=avg('strength');
 const record=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const header=document.createElement('header');header.className='rb-header';
 const rating=document.createElement('div');rating.className='rb-chip';rating.innerHTML='<strong>'+metrics.rating+'</strong><span>🏀</span>';
 const brand=document.createElement('div');brand.className='rb-brand';brand.innerHTML='<span class="rb-stars left">★<b>★</b>★</span><strong>RETRO HOOPS</strong><span class="rb-stars right">★<b>★</b>★</span>';
 const season=document.createElement('div');season.className='rb-chip rb-season-chip';season.textContent='S'+String(seasonState.seasonNumber).padStart(2,'0');
 header.append(rating,brand,season);
 const timeline=document.createElement('section');timeline.className='rb-timeline';
 const line=document.createElement('div');line.className='rb-timeline-line';timeline.appendChild(line);
 const timelineDays=document.createElement('div');timelineDays.className='rb-timeline-days';
 for(let index=0;index<6;index++){const seasonDay=Math.max(1,coaching.day-1)+index,offset=seasonDay-coaching.day;const day=document.createElement('div');day.className='rb-day '+(offset===0?'current':offset<0?'past':'future');const label=document.createElement('span');label.textContent='DAY '+seasonDay;const scheduledRound=seasonState.fixtures.find(r=>r.day===seasonDay);const scheduledGame=scheduledRound?.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);const event=document.createElement('small');if(scheduledGame){const homeGame=scheduledGame.home===homeTeam.short,opponent=seasonTeamByCode[homeGame?scheduledGame.away:scheduledGame.home];event.textContent=(homeGame?'vs ':'@ ')+opponent.city.toUpperCase();}else event.textContent=offset===0?'TRAINING':'REST / TRAINING';day.append(label,event);timelineDays.appendChild(day);}timelineDays.title='Open full season schedule';timelineDays.style.cursor='pointer';timelineDays.addEventListener('click',()=>openDashboardView('schedule'));timeline.appendChild(timelineDays);
 const main=document.createElement('div');main.className='rb-main-grid';
 const standings=document.createElement('section');standings.className='rb-panel rb-standings';
 const standingsTitle=document.createElement('h2');standingsTitle.innerHTML='<span>CONF '+(conf==='Eastern'?'A':'B')+' '+conf.toUpperCase()+'</span><span class="rb-table-label">W&nbsp;&nbsp; L&nbsp;&nbsp; T</span>';
 const switcher=document.createElement('button');switcher.className='rb-conference-switch';switcher.textContent=conf==='Eastern'?'WEST →':'← EAST';switcher.title='Switch conference';switcher.addEventListener('click',()=>{seasonState.dashboardConference=conf==='Eastern'?'Western':'Eastern';renderSeasonPanel();});standingsTitle.appendChild(switcher);standings.appendChild(standingsTitle);
 const table=document.createElement('table');table.className='rb-table';table.innerHTML='<thead><tr><th></th><th>TEAM</th><th>W</th><th>L</th><th>T</th></tr></thead>';
 const tbody=document.createElement('tbody');sortedConference(conf).forEach((t,i)=>{const st=seasonState.standings[t.short]||{w:0,l:0};const tr=document.createElement('tr');if(t.short===homeTeam.short)tr.className='my-team';const rank=document.createElement('td');rank.textContent=String(i+1).padStart(2,'0');const name=document.createElement('td');name.textContent=(t.city+' '+t.name).toUpperCase();const w=document.createElement('td');w.textContent=st.w;const l=document.createElement('td');l.textContent=st.l;const tie=document.createElement('td');tie.textContent='0';tr.append(rank,name,w,l,tie);tbody.appendChild(tr);});table.appendChild(tbody);table.title='Open full league standings';table.style.cursor='pointer';table.addEventListener('click',()=>openDashboardView('standings'));standings.appendChild(table);
 const right=document.createElement('section');right.className='rb-right-column';
 const fans=document.createElement('div');fans.className='rb-panel rb-fans';const fansTitle=document.createElement('h2');fansTitle.textContent='FANS '+metrics.fans+'%';const fanMeter=document.createElement('div');fanMeter.className='rb-fan-meter';const hand=document.createElement('span');hand.textContent='👍';const bar=document.createElement('div');bar.className='rb-fan-bar';const fill=document.createElement('i');fill.style.width=metrics.fans+'%';bar.appendChild(fill);fans.append(fansTitle,hand,bar);
 const attributes=document.createElement('div');attributes.className='rb-attributes';
 [['MORALE',metrics.morale,'☻','morale'],['OFFENSE',offense,'★','offense'],['DEFENSE',defense,'★','defense']].forEach(([label,value,symbol,kind])=>{const card=document.createElement('div');card.className='rb-panel rb-attribute '+kind;const h=document.createElement('h2');h.textContent=label;const v=document.createElement('strong');v.textContent=value+'%';const stars=document.createElement('div');stars.className='rb-stars-row';stars.textContent=kind==='morale'?'☻':('★'.repeat(Math.max(1,Math.min(5,Math.round(value/20)))));card.append(h,v,stars);attributes.appendChild(card);});
 attributes.title='Open traditional player and team statistics';attributes.style.cursor='pointer';attributes.addEventListener('click',()=>openDashboardView('stats'));right.append(fans,attributes);main.append(standings,right);
 const tagline=document.createElement('div');tagline.className='rb-tagline';tagline.textContent='FOLLOW YOUR FRANCHISE  ·  '+homeTeam.city.toUpperCase()+' '+homeTeam.name.toUpperCase()+'  ·  '+record.w+'-'+record.l;
 const news=document.createElement('section');news.className='rb-news-strip';const newsLabel=document.createElement('strong');newsLabel.textContent='📰 LEAGUE NEWS';news.appendChild(newsLabel);const recentChamp=(seasonState.championHistory||[])[0];const latestHeadline=seasonState.lastResult|| (recentChamp?'S'+recentChamp.season+' CHAMPIONS: '+recentChamp.city+' '+recentChamp.name:'THE LEAGUE IS READY FOR TIP-OFF');const newsText=document.createElement('span');newsText.textContent=latestHeadline;news.appendChild(newsText);
 const injuryCount=(seasonState.injuryEvents||[]).filter(e=>e.type==='injury'&&e.day<=coaching.day&&!seasonState.injuryEvents.some(r=>r.type==='recovery'&&r.player===e.player&&r.day<=coaching.day)).length;
 const rosterButton=document.getElementById('dashboard-roster-btn');if(rosterButton)rosterButton.textContent='👥 ROSTER'+(injuryCount?' ⚠ '+injuryCount:'');if(injuryCount){const badge=document.createElement('span');badge.className='rb-news-alert';badge.textContent='⚠ '+injuryCount+' INJURY UPDATE'+(injuryCount===1?'':'S');news.appendChild(badge);}
 seasonPanel.append(header,timeline,main,tagline,news);
 updateNextActionButton();
}

function openOffDayChoice(){
 if(running||document.getElementById('off-day-choice'))return;
 const game=nextFranchiseGame();if(!game||coaching.day>=nextGameDay(game))return;
 const panel=document.createElement('section');panel.id='off-day-choice';panel.style.cssText='position:fixed;inset:10%;z-index:9999;background:#142323;color:#fff4d9;padding:20px;overflow:auto;border:2px solid #e8c77b;border-radius:10px';
 const title=document.createElement('h3');title.textContent='DAY '+coaching.day+' · CHOOSE ACTIVITY';panel.append(title);
 const intensity=document.createElement('select');['Light','Normal','Intensive'].forEach(v=>intensity.add(new Option(v,v)));intensity.value='Normal';panel.append(intensity);
 function choice(label,description,mode){const p=document.createElement('p');p.textContent=description;const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const next=nextFranchiseGame();if(running||!next||coaching.day>=nextGameDay(next)){panel.remove();return;}if(mode==='rest'){takeRestDay();seasonState.lastResult='REST DAY · TEAM RECOVERED';}else{const n=intensity.value==='Light'?1:intensity.value==='Intensive'?3:2;coaching.day++;if(mode==='team'){managerData.teamChemistry=Math.min(100,(managerData.teamChemistry??50)+n);managerData.playExecution=Math.min(100,(managerData.playExecution??50)+n);}home.concat(benchPlayers).forEach(p=>{if(p.stats.injuryDaysRemaining>0){p.stats.injuryDaysRemaining=Math.max(0,p.stats.injuryDaysRemaining-1);if(!p.stats.injuryDaysRemaining)p.stats.injury=null;return;}p.stats.condition=Math.max(20,p.stats.condition-n*(mode==='team'?2:3));p.stats.stamina=Math.max(0,p.stats.stamina-n*4);if(mode==='individual'&&p.stats.xpLevel<p.stats.potential){['shooting','strength',seasonState.trainingAssignments?.[p.name]].filter((v,i,a)=>v&&a.indexOf(v)===i).forEach(k=>{if(Number.isFinite(p.stats[k]))p.stats[k]=Math.min(99,p.stats[k]+n*.25);});p.stats.xp=(p.stats.xp||0)+n*6;}if(Math.random()<n*.005*(1+(100-p.stats.condition)/30))injurePlayer(p);});seasonState.lastResult=label+' COMPLETE · '+intensity.value.toUpperCase();}panel.remove();renderSeasonPanel();saveCareer();};panel.append(b,p);}
 choice('TEAM PRACTICE','Improve chemistry and play execution. Costs condition and stamina.','team');choice('INDIVIDUAL PRACTICE','Improve shooting, strength and assigned focus. Higher fatigue and injury risk.','individual');choice('REST DAY','Recover condition and stamina, and heal injuries.','rest');const close=document.createElement('button');close.textContent='CANCEL';close.onclick=()=>panel.remove();panel.append(close);document.body.append(panel);
}
function advanceDashboardDay(){if(running)return;const game=nextFranchiseGame();if(game&&coaching.day>=nextGameDay(game)){playNextFranchiseFixture();return;}if(game&&coaching.day<nextGameDay(game)){openOffDayChoice();return;}if(seasonState.phase!=='regular'){simulatePlayoffStage();coaching.day++;seasonState.lastResult='DAY ADVANCED';renderSeasonPanel();saveCareer();}}
function rosterPortrait(player,index){
 const a=player.stats||{},hash=Array.from(player.name).reduce((n,ch)=>((n*31)+ch.charCodeAt(0))>>>0,7);
 const skin=['#8d573b','#c8875b','#e0ad82','#6c402f','#b87551'][(hash>>>3)%5],hair=['#211b1a','#3b251b','#171717','#6b432b','#8a5a32'][(hash>>>7)%5],jersey=homeTeam.primary||'#2864f6';
 const hairStyle=hash%3,faceX=48+(hash%5-2),eyeY=47+(hash%4);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" shape-rendering="crispEdges"><rect width="96" height="96" fill="#17304c"/><path d="M10 96 Q13 68 34 65 L62 65 Q84 69 88 96Z" fill="${jersey}"/><path d="M33 67 L48 82 L63 67 L59 61 L37 61Z" fill="${skin}"/><path d="M${faceX-20} 25 Q${faceX-18} 8 ${faceX} 10 Q${faceX+21} 9 ${faceX+20} 29 L${faceX+17} 54 Q${faceX+12} 67 ${faceX} 68 Q${faceX-14} 66 ${faceX-18} 53Z" fill="${skin}"/><path d="M${faceX-20} 30 Q${faceX-25} 5 ${faceX} 7 Q${faceX+25} 5 ${faceX+21} 32 L${faceX+14} 23 Q${hairStyle===0?faceX:faceX-4} 15 ${faceX-7} 20 L${faceX-17} 34Z" fill="${hair}"/>${hairStyle===1?`<path d="M${faceX-20} 22 L${faceX-25} 39 L${faceX-18} 43 L${faceX-14} 27 M${faceX+17} 24 L${faceX+24} 40 L${faceX+17} 43Z" fill="${hair}"/>`:''}<rect x="${faceX-10}" y="${eyeY}" width="5" height="4" fill="#171717"/><rect x="${faceX+6}" y="${eyeY}" width="5" height="4" fill="#171717"/><path d="M${faceX-5} 57 Q${faceX} 61 ${faceX+6} 57" stroke="#542d28" stroke-width="2" fill="none"/><path d="M10 96 L18 78 L31 70 L42 83 L48 96 M86 96 L78 78 L65 70 L54 83 L48 96" fill="${jersey}"/><path d="M36 73 L48 86 L60 73" fill="none" stroke="#fff" stroke-width="3"/><rect x="0" y="91" width="96" height="5" fill="#0b1e32"/></svg>`;
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
function playerProfileOverall(a){return Math.round((a.shooting+a.finishing+a.passing+a.rebounding+a.defense+a.strength)/6);}
function renderRosterProfile(player,index){
 seasonPanel.replaceChildren();
 const a=player.stats,contract=defaultContract(player.name,a.salary),profile=document.createElement('section');profile.className='roster-profile';
 const back=seasonButton('← BACK TO ROSTER',()=>renderSeasonPanel());profile.appendChild(back);
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=rosterPortrait(player,index);portrait.alt=player.name+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>PLAYER PROFILE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=player.name;identity.querySelector('strong').textContent=(player.position||'RESERVE')+' · '+playerProfileOverall(a)+' OVR';hero.append(portrait,identity);profile.appendChild(hero);
 const summary=document.createElement('div');summary.className='roster-profile-summary';[['AGE',a.age+' YEARS'],['SALARY','$'+contract.salary.toLocaleString()+'/YR'],['CONTRACT',contract.years+' YEARS LEFT'],['POTENTIAL',a.potential+'/5']].forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small>'+label+'</small><b></b>';item.querySelector('b').textContent=value;summary.appendChild(item);});profile.appendChild(summary);
 const season=seasonState.playerStats[homeTeam.short+'-'+index]||{};const avg=k=>season.gp?((season[k]||0)/season.gp).toFixed(1):'—';const pct=(m,a)=>season[a]?((season[m]||0)*100/season[a]).toFixed(1)+'%':'—';
 const groups=[['SEASON STATISTICS',[['PPG',avg('pts')],['RPG',avg('reb')],['APG',avg('ast')],['SPG',avg('stl')],['BPG',avg('blk')],['MPG',avg('min')],['FG%',pct('fgm','fga')],['3PT%',pct('tpm','tpa')],['FT%',pct('ftm','fta')]]],['BASKETBALL SKILLS',[['SHOOTING',a.shooting],['FINISHING',a.finishing],['PASSING',a.passing],['REBOUNDING',a.rebounding],['DEFENSE',a.defense]]],['PHYSICAL ATTRIBUTES',[['HEIGHT',Math.floor(a.height/12)+"' "+(a.height%12)+'"'],['STRENGTH',a.strength],['SPEED',a.speed],['VERTICAL',a.vertical],['STAMINA',Math.round(a.stamina)+'%'],['CONDITION',Math.round(a.condition)+'%']]]];
 groups.forEach(([title,items])=>{const group=document.createElement('div');group.className='roster-stat-group';const h=document.createElement('h3');h.textContent=title;group.appendChild(h);const grid=document.createElement('div');grid.className='roster-stat-grid';items.forEach(([label,value])=>{const cell=document.createElement('div');cell.className='roster-stat';const name=document.createElement('span');name.textContent=label;const val=document.createElement('b');val.textContent=value;cell.append(name,val);if(typeof value==='number'){const meter=document.createElement('i');meter.style.width=Math.max(0,Math.min(100,value))+'%';cell.appendChild(meter);}grid.appendChild(cell);});group.appendChild(grid);profile.appendChild(group);});
 const extra=document.createElement('p');extra.className='roster-profile-extra';extra.textContent='MORALE '+Math.round(a.morale)+'% · XP LEVEL '+a.xpLevel+' · '+(a.injuryDaysRemaining>0?'INJURED: '+a.injury+' ('+a.injuryDaysRemaining+' DAYS)':'AVAILABLE');profile.appendChild(extra);const contractInfo=document.createElement('section');contractInfo.className='season-card';const expiration=seasonState.seasonNumber+Math.max(0,contract.years);contractInfo.appendChild(document.createTextNode('CONTRACT DETAILS · $'+contract.salary.toLocaleString()+'/YEAR · '+contract.years+' YEARS REMAINING · $'+(contract.salary*contract.years).toLocaleString()+' REMAINING VALUE · EXPIRES AFTER SEASON '+expiration));contractInfo.appendChild(seasonButton('EXTEND CONTRACT',()=>{renewPlayerContract(player.name);renderRosterProfile(player,index);},contract.years>=4));contractInfo.appendChild(seasonButton('OPEN TRADE MENU',()=>{seasonState.view='trades';seasonState.lastResult='Select a trade partner for '+player.name+'.';renderSeasonPanel();}));if(index>=5)contractInfo.appendChild(seasonButton('CUT PLAYER',()=>{if(confirm('Cut '+player.name+' from the roster? This action cannot be undone.')){releaseReserve(player.name);renderSeasonPanel();}},homeTeam.roster.length<=5));else contractInfo.appendChild(document.createTextNode('Starting players cannot currently be cut from this roster.'));profile.appendChild(contractInfo);seasonPanel.appendChild(profile);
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
 const legend=document.createElement('div');legend.className='schedule-legend';legend.innerHTML='<span><b class="schedule-win">W</b> WIN</span><span><b class="schedule-loss">L</b> LOSS</span><span><b class="schedule-upcoming">VS</b> UPCOMING</span><span><b class="schedule-injury">!</b> INJURY</span><span><b class="schedule-return">↗</b> RETURN</span>';wrap.appendChild(legend);
 const grid=document.createElement('div');grid.className='schedule-calendar-grid';
 ['SUN','MON','TUE','WED','THU','FRI','SAT'].forEach(label=>{const d=document.createElement('div');d.className='schedule-weekday';d.textContent=label;grid.appendChild(d);});
 const gamesByDay=new Map();(seasonState.fixtures||[]).forEach(round=>{const game=round.games.find(g=>g.home===homeTeam.short||g.away===homeTeam.short);if(game)gamesByDay.set(round.day,{game,round});});
 const events=(seasonState.injuryEvents||[]).filter(e=>e.season===undefined||e.season===seasonState.seasonNumber);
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
 const active=events.filter(e=>e.type==='injury'&&e.day<=selected&&!events.some(r=>r.type==='recovery'&&r.player===e.player&&r.day<=selected));if(active.length){const activeTitle=document.createElement('h5');activeTitle.textContent='PLAYERS OUT';detail.appendChild(activeTitle);active.forEach(e=>{const recovery=events.find(r=>r.type==='recovery'&&r.player===e.player&&r.day>selected);const player=(home.concat(benchPlayers)).find(p=>p.name===e.player);const remaining=player&&player.stats.injuryDaysRemaining>0?player.stats.injuryDaysRemaining:null;const expected=recovery?recovery.day:(selected===coaching.day&&remaining!==null?scheduleReturnDay(coaching.day,remaining):null);const line=document.createElement('p');line.className='schedule-injury-line';line.textContent=e.player+' · '+e.injury+' · '+(expected?'Expected back Day '+expected:'Recovery date pending');detail.appendChild(line);});}
 if(!dayEvents.length&&!active.length){const noEvents=document.createElement('p');noEvents.className='schedule-detail-muted';noEvents.textContent='No injury or recovery updates for this day.';detail.appendChild(noEvents);}
 wrap.appendChild(detail);
 const note=document.createElement('p');note.className='schedule-calendar-note';note.textContent='Select any day to view its matchup, result, injuries and player return updates.';wrap.appendChild(note);
 seasonPanel.appendChild(wrap);
}
function renderHallOfFameProfile(entry){
 seasonPanel.replaceChildren();const profile=document.createElement('section');profile.className='roster-profile';
 profile.appendChild(seasonButton('← BACK TO HALL OF FAME',renderHallOfFame));
 const hero=document.createElement('div');hero.className='roster-profile-hero';const portrait=document.createElement('img');portrait.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},0);portrait.alt=(entry.playerName||entry.name)+' portrait';const identity=document.createElement('div');identity.className='roster-profile-identity';identity.innerHTML='<span>HALL OF FAME INDUCTEE</span><h2></h2><strong></strong>';identity.querySelector('h2').textContent=entry.playerName||entry.name;identity.querySelector('strong').textContent=(entry.position||'PLAYER')+' · '+(entry.careerLength||'Career record');hero.append(portrait,identity);profile.appendChild(hero);
 const stats=entry.careerStats||entry.statsSummary||{},averages=entry.careerAverages||{};const averageRows=[['POINTS PER GAME',averages.pts],['REBOUNDS PER GAME',averages.reb],['ASSISTS PER GAME',averages.ast],['STEALS PER GAME',averages.stl],['BLOCKS PER GAME',averages.blk]];
 const addSection=(title,rows)=>{const heading=document.createElement('h3');heading.className='manager-profile-section';heading.textContent=title;profile.appendChild(heading);const grid=document.createElement('div');grid.className='roster-profile-summary';rows.forEach(([label,value])=>{const item=document.createElement('div');item.innerHTML='<small></small><b></b>';item.querySelector('small').textContent=label;item.querySelector('b').textContent=value===undefined||value===null?'—':String(value);grid.appendChild(item);});profile.appendChild(grid);};
 addSection('CAREER AVERAGES',averageRows);const highs=entry.highestAverages||{};addSection('HIGHEST SEASON AVERAGES',[['POINTS PER GAME',highs.pts],['REBOUNDS PER GAME',highs.reb],['ASSISTS PER GAME',highs.ast]]);
 const accomplishments=Array.isArray(entry.accomplishments)?entry.accomplishments:[];const honors=document.createElement('h3');honors.className='manager-profile-section';honors.textContent='ACCOMPLISHMENTS';profile.appendChild(honors);if(accomplishments.length){accomplishments.forEach(item=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent='🏆 '+item;profile.appendChild(row);});}else profile.appendChild(managerCard('NO ACCOMPLISHMENTS RECORDED','No career accomplishments were saved for this player.'));
 if(entry.teamHistory?.length){const teams=document.createElement('h3');teams.className='manager-profile-section';teams.textContent='TEAM HISTORY';profile.appendChild(teams);entry.teamHistory.forEach(team=>profile.appendChild(managerCard(team.team||team,team.seasons||'')));}
 seasonPanel.appendChild(profile);
}
function renderHallOfFame(){
 seasonPanel.replaceChildren();const h=document.createElement('h3');h.textContent='RETRO HOOPS · HALL OF FAME';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='YOUR PERSONAL COLLECTION OF RETIRED PLAYERS · SELECT A PLAYER TO VIEW HIS CAREER';seasonPanel.appendChild(note);
 const retired=(seasonState.retiredPlayers||[]).filter(p=>!(seasonState.hallOfFame||[]).some(e=>(e.playerId||e.playerName||e.name)===(p.playerId||p.name)));
 if(retired.length){const addTitle=document.createElement('h3');addTitle.className='manager-profile-section';addTitle.textContent='RETIRED PLAYERS · ELIGIBLE FOR INDUCTION';seasonPanel.appendChild(addTitle);const addGrid=document.createElement('div');addGrid.className='roster-grid';retired.forEach((p,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';const img=document.createElement('img');img.className='roster-portrait';img.src=p.portrait||rosterPortrait({name:p.name,stats:p.stats||{}},i);img.alt=p.name+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=p.name;const sub=document.createElement('small');sub.textContent=(p.position||'PLAYER')+' · RETIRED';const action=document.createElement('span');action.textContent='ADD TO HALL OF FAME';info.append(name,sub,action);card.append(img,info);card.addEventListener('click',()=>{const entry={...p,playerName:p.name,inductedSeason:seasonState.seasonNumber};seasonState.hallOfFame.push(entry);saveCareer();renderHallOfFame();});addGrid.appendChild(card);});seasonPanel.appendChild(addGrid);}
 const entries=seasonState.hallOfFame||[];const grid=document.createElement('div');grid.className='roster-grid';entries.forEach((entry,i)=>{const card=document.createElement('button');card.type='button';card.className='roster-player-card';card.addEventListener('click',()=>renderHallOfFameProfile(entry));const img=document.createElement('img');img.className='roster-portrait';img.src=entry.portrait||rosterPortrait({name:entry.playerName||entry.name,stats:entry.stats||{}},i);img.alt=(entry.playerName||entry.name)+' portrait';const info=document.createElement('div');info.className='roster-card-info';const name=document.createElement('strong');name.textContent=entry.playerName||entry.name;const small=document.createElement('small');small.textContent=(entry.position||'PLAYER')+' · HALL OF FAME';info.append(name,small);card.append(img,info);grid.appendChild(card);});if(entries.length)seasonPanel.appendChild(grid);else seasonPanel.appendChild(managerCard('NO INDUCTEES YET','When a player retires, you can add him to your personal Hall of Fame here.'));
}
function renderSeasonPanel(){
 seasonPanel.replaceChildren();
 seasonActionBar.classList.add('visible');
 if(seasonState.view==='dashboard'){renderDashboard();saveCareer();return;}
 document.body.classList.remove('dashboard-active');
 const teamTitle=homeTeam.city+' '+homeTeam.name;
 const head=document.createElement('h2');head.textContent=teamTitle.toUpperCase()+' · FRONT OFFICE';seasonPanel.appendChild(head);
 const sub=document.createElement('div');sub.className='season-muted';sub.textContent='SEASON '+seasonState.seasonNumber+' · 20 TEAMS';seasonPanel.appendChild(sub);
 const tabs=document.createElement('div');tabs.className='season-tabs';[['overview','MANAGER PROFILE'],['roster','ROSTER'],['schedule','SCHEDULE'],['standings','STANDINGS'],['stats','STATS'],['freeagents','FREE AGENTS'],['trades','TRADES'],['development','PLAYER DEVELOPMENT'],['staff','STAFF'],['playbook','PLAYBOOK'],['finances','FINANCES'],['playoffs','PLAYOFFS'],['draft','DRAFT'] ].forEach(([v,label])=>{const b=seasonButton(label,()=>{seasonState.view=v;renderSeasonPanel();});if(seasonState.view===v)b.classList.add('active');tabs.appendChild(b);});seasonPanel.appendChild(tabs);
 const standing=seasonState.standings[homeTeam.short]||{w:0,l:0};
 const nextGame=seasonState.fixtures.flatMap(r=>r.games.map(g=>({...g,round:r.round}))).find(g=>!g.played&&(g.home===homeTeam.short||g.away===homeTeam.short));
 updateNextActionButton();
 const phase=document.createElement('div');phase.className='season-card';phase.textContent='SEASON PHASE: '+seasonState.phase.toUpperCase()+' · '+Math.min(seasonState.round,19)+' OF 19 ROUNDS'+(seasonState.champion?' · CHAMPION: '+seasonTeamByCode[seasonState.champion].name:'');seasonPanel.appendChild(phase);
 if(seasonState.lastResult){const result=document.createElement('p');result.textContent=seasonState.lastResult;seasonPanel.appendChild(result);}
 if(seasonState.view==='front-office-home'){
  const h=document.createElement('h3');h.textContent='FRONT OFFICE';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='MANAGE YOUR TEAM, ROSTER AND SEASON.';seasonPanel.appendChild(note);const menu=document.createElement('div');menu.className='front-office-home-grid';[['👥 ROSTER','roster'],['📅 SCHEDULE','schedule'],['🏆 STANDINGS','standings'],['📊 STATS','stats'],['🤝 FREE AGENTS','freeagents'],['🔄 TRADES','trades'],['📈 PLAYER DEVELOPMENT','development'],['🧑‍🏫 STAFF','staff'],['🏀 PLAYBOOK','playbook'],['💰 FINANCES','finances'],['🏀 PLAYOFFS','playoffs'],['🎓 DRAFT','draft']].forEach(([label,view])=>{const button=seasonButton(label,()=>openDashboardView(view));menu.appendChild(button);});seasonPanel.appendChild(menu);
  }else if(seasonState.view==='playbook'){
const h=document.createElement('h3');h.textContent='PLAYBOOK';seasonPanel.append(h);const note=document.createElement('p');note.textContent=customPlayLibrary().length+' / '+customPlayLimit()+' saved plays · Coach level determines capacity';seasonPanel.append(note);customPlayLibrary().forEach(p=>{const row=document.createElement('p');row.textContent=p.name;seasonPanel.append(row);});seasonPanel.append(seasonButton('OPEN PLAYBOOK / PRACTICE COURT',()=>openPlayDesigner()));
}else if(seasonState.view==='overview'){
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
  const title=document.createElement('h3');title.textContent='CAREER HISTORY';seasonPanel.appendChild(title);
  const history=(managerCareer.history||[]).slice();if(!managerCareer.archivedSeasons.includes(seasonState.seasonNumber)){const st=seasonState.standings[homeTeam.short]||{w:0,l:0};history.unshift({season:seasonState.seasonNumber,team:homeTeam.short,city:homeTeam.city,name:homeTeam.name,wins:st.w,losses:st.l,playoffResult:'CURRENT SEASON'});}
  let priorTeam=null;history.forEach(entry=>{const card=document.createElement('section');card.className='manager-profile-row';const h=document.createElement('strong');h.textContent='🏀 SEASON '+entry.season+' · '+entry.city+' '+entry.name;card.appendChild(h);const detail=document.createElement('div');detail.textContent='REGULAR SEASON '+entry.wins+'–'+entry.losses+' · '+entry.playoffResult;card.appendChild(detail);if(entry.champion){const champ=document.createElement('div');champ.textContent='🏆 YOUR TEAM WON THE CHAMPIONSHIP';card.appendChild(champ);}else if(entry.championCity){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+entry.championCity+' '+entry.championName;card.appendChild(champ);}else if(entry.season<seasonState.seasonNumber){const oldChamp=(seasonState.championHistory||[]).find(c=>c.season===entry.season);if(oldChamp){const champ=document.createElement('div');champ.textContent='CHAMPIONSHIP WINNER: '+oldChamp.city+' '+oldChamp.name;card.appendChild(champ);}}if(priorTeam&&priorTeam!==entry.team){const move=document.createElement('small');move.textContent='TEAM CHANGE: '+(seasonTeamByCode[entry.team]?.city||entry.city)+' · JOINED IN SEASON '+entry.season;card.appendChild(move);}priorTeam=entry.team;seasonPanel.appendChild(card);});
  const events=document.createElement('h3');events.className='manager-profile-section';events.textContent='CAREER MILESTONES';seasonPanel.appendChild(events);[['🏆 CHAMPIONSHIPS',managerCareer.championships],['🥇 CONFERENCE TITLES',managerCareer.conferenceTitles],['📈 CAREER WINS',managerCareer.regularWins],['🔥 LONGEST WINNING STREAK',managerCareer.longestWinStreak]].forEach(([label,value])=>{const row=document.createElement('div');row.className='manager-profile-row';row.textContent=label+' · '+value;seasonPanel.appendChild(row);});
}else if(seasonState.view==='roster'){
  const h=document.createElement('h3');h.textContent='TEAM ROSTER · '+homeTeam.roster.length+' PLAYERS';seasonPanel.appendChild(h);
  const note=document.createElement('p');note.className='season-muted';note.textContent='SELECT A PLAYER TO VIEW HIS COMPLETE PROFILE';seasonPanel.appendChild(note);
  const grid=document.createElement('div');grid.className='roster-grid';
  homeTeam.roster.forEach((name,i)=>{const player=home.concat(benchPlayers).find(p=>p.name===name);if(!player)return;const card=document.createElement('button');card.type='button';card.className='roster-player-card';card.addEventListener('click',()=>renderRosterProfile(player,i));const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait(player,i);portrait.alt=name+' face and shoulders portrait';const info=document.createElement('div');info.className='roster-card-info';const strong=document.createElement('strong');strong.textContent=name;const small=document.createElement('small');small.textContent=(player.position||'RES')+' · '+playerProfileOverall(player.stats)+' OVR';info.append(strong,small);card.append(portrait,info);grid.appendChild(card);});
  seasonPanel.appendChild(grid);
  seasonPanel.appendChild(seasonButton('MANAGE SUBSTITUTIONS',()=>{seasonPanel.classList.remove('open');renderBenchPanel();benchPanel.classList.add('open');}));
 }else if(seasonState.view==='schedule'){
  renderScheduleCalendar();
 }else if(seasonState.view==='standings'){
   const h=document.createElement('h3');h.textContent='LEAGUE STANDINGS';seasonPanel.appendChild(h);const conf=seasonState.dashboardConference||homeTeam.conference||'Eastern';const switcher=document.createElement('div');switcher.className='season-tabs';['Eastern','Western'].forEach(c=>switcher.appendChild(seasonButton(c.toUpperCase()+' CONFERENCE',()=>{seasonState.dashboardConference=c;renderSeasonPanel();})));seasonPanel.appendChild(switcher);
   const teams=sortedConference(conf);const table=document.createElement('table');table.innerHTML='<thead><tr><th>#</th><th>TEAM</th><th>W</th><th>L</th><th>WIN%</th><th>GB</th><th>PF</th><th>PA</th><th>DIFF</th></tr></thead>';const body=document.createElement('tbody');const leader=teams[0]?.short;teams.forEach((t,i)=>{const s=seasonState.standings[t.short]||{w:0,l:0,pf:0,pa:0};const gp=s.w+s.l,pct=gp?(s.w/gp*100).toFixed(1):'0.0',diff=s.pf-s.pa,gb=leader===t.short?'—':Math.max(0,((teams[0]?(seasonState.standings[teams[0].short].w-s.w)+(s.l-seasonState.standings[teams[0].short].l):0)/2)).toFixed(1);const tr=document.createElement('tr');if(i<4)tr.className='playoff-qualifier';if(t.short===homeTeam.short)tr.classList.add('my-team');tr.innerHTML='<td>'+(i+1)+'</td><td></td><td>'+s.w+'</td><td>'+s.l+'</td><td>'+pct+'%</td><td>'+gb+'</td><td>'+s.pf+'</td><td>'+s.pa+'</td><td>'+(diff>0?'+':'')+diff+'</td>';tr.children[1].textContent=t.city+' '+t.name;tr.addEventListener('click',()=>{seasonState.selectedStandingsTeam=t.short;renderSeasonPanel();});body.appendChild(tr);});table.appendChild(body);seasonPanel.appendChild(table);
   const selected=seasonTeamByCode[seasonState.selectedStandingsTeam]&&seasonTeamByCode[seasonState.selectedStandingsTeam].conference===conf?seasonTeamByCode[seasonState.selectedStandingsTeam]:homeTeam;const ss=seasonState.standings[selected.short]||{w:0,l:0,pf:0,pa:0};seasonPanel.appendChild(managerCard('SELECTED TEAM · '+selected.city+' '+selected.name,'#'+(teams.findIndex(t=>t.short===selected.short)+1)+' · '+ss.w+'–'+ss.l+' · '+(ss.pf-ss.pa>0?'+':'')+(ss.pf-ss.pa)+' point differential · '+(teams.findIndex(t=>t.short===selected.short)<4?'PLAYOFF QUALIFIER':'OUTSIDE TOP FOUR')));
}else if(seasonState.view==='stats'){
   const h=document.createElement('h3');h.textContent='TRADITIONAL PLAYER STATISTICS';seasonPanel.appendChild(h);const players=Object.values(seasonState.playerStats).filter(p=>p.gp).sort((a,b)=>b.pts-a.pts);const table=document.createElement('div');table.innerHTML='<table><thead><tr><th>PLAYER</th><th>TEAM</th><th>GP</th><th>MIN</th><th>PTS</th><th>OREB</th><th>DREB</th><th>REB</th><th>AST</th><th>STL</th><th>BLK</th><th>TOV</th><th>PF</th><th>FG%</th><th>3P%</th><th>FT%</th></tr></thead><tbody>'+players.map(p=>{const pct=(a,b)=>b?((a/b)*100).toFixed(1)+'%':'—';return '<tr><td>'+p.name+'</td><td>'+p.team+'</td><td>'+p.gp+'</td><td>'+p.min+'</td><td>'+p.pts+'</td><td>'+p.oreb+'</td><td>'+p.dreb+'</td><td>'+p.reb+'</td><td>'+p.ast+'</td><td>'+p.stl+'</td><td>'+p.blk+'</td><td>'+p.tov+'</td><td>'+p.pf+'</td><td>'+pct(p.fgm,p.fga)+'</td><td>'+pct(p.tpm,p.tpa)+'</td><td>'+pct(p.ftm,p.fta)+'</td></tr>';}).join('')+'</tbody></table>';seasonPanel.appendChild(table);const leaders=document.createElement('h3');leaders.textContent='LEAGUE LEADERS';seasonPanel.appendChild(leaders);[['POINTS','pts'],['REBOUNDS','reb'],['ASSISTS','ast'],['STEALS','stl'],['BLOCKS','blk']].forEach(([label,key])=>{const top=players.slice().sort((a,b)=>b[key]-a[key])[0];if(top)seasonPanel.appendChild(managerCard(label,top.name+' · '+top[key]+' total'));});
}else if(seasonState.view==='freeagents'){
   const h=document.createElement('h3');h.textContent='AVAILABLE PLAYERS';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='View unsigned player profiles and submit contract offers. Potential is not displayed here.';seasonPanel.appendChild(note);const available=freeAgents.map((p,i)=>({p,i})).filter(x=>!x.p.signed);const selectedIndex=Number.isInteger(seasonState.selectedFreeAgent)?seasonState.selectedFreeAgent:-1;
   const list=document.createElement('div');available.forEach(({p,i})=>{const card=managerCard(p.name,p.position+' · AGE '+(p.age||22+i%5)+' · OVR '+p.overall+' · Salary expectation $'+p.salary.toLocaleString()+'/year');card.appendChild(seasonButton('VIEW PLAYER PROFILE',()=>{seasonState.selectedFreeAgent=i;renderSeasonPanel();}));list.appendChild(card);});seasonPanel.appendChild(list);
   if(selectedIndex>=0&&freeAgents[selectedIndex]&&!freeAgents[selectedIndex].signed){const p=freeAgents[selectedIndex];const profile=managerCard('PLAYER PROFILE · '+p.name,'AGE '+(p.age||22+selectedIndex%5)+' · '+p.position+' · OVERALL '+p.overall+' · SALARY EXPECTATION $'+p.salary.toLocaleString()+'/YEAR');const offer=document.createElement('input');offer.type='number';offer.min='1';offer.step='50000';offer.value=String(p.salary);offer.setAttribute('aria-label','Annual salary offer');const years=managerSelect([{value:'1',label:'1 year'},{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],'2');profile.append('ANNUAL SALARY OFFER',offer,'CONTRACT LENGTH',years);profile.appendChild(seasonButton('SUBMIT CONTRACT OFFER',()=>{signFreeAgent(selectedIndex,Number(offer.value),Number(years.value));renderSeasonPanel();},homeTeam.roster.length>=10||!offer.value));seasonPanel.appendChild(profile);}
   if(!available.length)seasonPanel.appendChild(managerCard('NO AVAILABLE PLAYERS','There are currently no unsigned players.'));
}else if(seasonState.view==='scouting'){
   const h=document.createElement('h3');h.textContent='LEAGUE SCOUTING & RECRUITMENT';seasonPanel.appendChild(h);const note=document.createElement('p');note.className='season-muted';note.textContent='Browse reserve players across the league. Scouting costs $50,000 per player and reveals overall, attributes and potential. Recruits sign for a fixed annual salary.';seasonPanel.appendChild(note);const teamSelect=managerSelect(TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name})));const teamBar=managerCard('SELECT A FRANCHISE','Choose a team to inspect its available reserve players.');teamBar.appendChild(teamSelect);seasonPanel.appendChild(teamBar);const list=document.createElement('div');const drawPlayers=()=>{list.replaceChildren();const team=seasonTeamByCode[teamSelect.value];if(!team)return;team.roster.slice(5).forEach((name,i)=>{const profile=prospectProfile(team.short,name,i+5),scouted=managerData.scoutedPlayers[profile.key]?.scouted;const card=managerCard(name+' · '+team.city,scouted?'OVR '+profile.overall+' · SHO '+profile.shooting+' · FIN '+profile.finishing+' · STR '+profile.strength+' · POT '+profile.potential+' · $'+profile.salary.toLocaleString()+'/year':'UNSCOUTED · Scouting reveals ratings and potential.');if(!scouted){card.appendChild(seasonButton('SCOUT PLAYER · $50K',()=>{scoutProspect(team.short,name,i+5);renderSeasonPanel();},managerData.cash<50000));}else{const years=managerSelect([{value:'1',label:'1 year'},{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],'2');card.append('CONTRACT LENGTH',years);card.appendChild(seasonButton('MAKE RECRUITMENT OFFER',()=>{recruitProspect(team.short,name,i+5,years.value);renderSeasonPanel();},homeTeam.roster.length>=10||team.roster.length<=5||teamPayroll()+profile.salary>(managerData.salaryCap||30000000)));}list.appendChild(card);});if(!team.roster.slice(5).length)list.appendChild(managerCard('NO AVAILABLE RESERVES','This franchise has no reserve players currently available.'));};teamSelect.addEventListener('change',drawPlayers);seasonPanel.appendChild(list);drawPlayers();
  }else if(seasonState.view==='contracts'){
  const h=document.createElement('h3');h.textContent='PLAYER CONTRACTS · $'+(managerData.salaryCap||30000000).toLocaleString()+' SALARY CAP';seasonPanel.appendChild(h);
  homeTeam.roster.forEach((name,i)=>{const p=activePlayerByName(name);const c=defaultContract(name,p?.stats?.salary);const row=managerCard('#'+(i+1)+' '+name,'$'+c.salary.toLocaleString()+' / season · '+c.years+' years remaining'+(i<5?' · STARTER':' · RESERVE'));if(i>=5){row.appendChild(seasonButton('EXTEND CONTRACT',()=>{renewPlayerContract(name);renderSeasonPanel();},c.years>=4));const offer=managerSelect([{value:'0.9',label:'90% salary'},{value:'1',label:'Current salary'},{value:'1.1',label:'110% salary'}],'1');const term=managerSelect([{value:'2',label:'2 years'},{value:'3',label:'3 years'},{value:'4',label:'4 years'}],String(Math.min(4,Math.max(2,c.years))));row.append('NEGOTIATE',offer,term);row.appendChild(seasonButton('SUBMIT CONTRACT OFFER',()=>{negotiatePlayerContract(name,Number(offer.value),Number(term.value));renderSeasonPanel();},c.years>=4));row.appendChild(seasonButton('RELEASE RESERVE',()=>{releaseReserve(name);renderSeasonPanel();}));}else{const note=document.createElement('small');note.textContent='Starter contract · starters cannot be released here.';row.appendChild(note);}seasonPanel.appendChild(row);});
  const total=document.createElement('p');total.textContent='TOTAL TEAM PAYROLL: $'+teamPayroll().toLocaleString()+' per season';seasonPanel.appendChild(total);
 }else if(seasonState.view==='trades'){
   const h=document.createElement('h3');h.textContent='TRADE CENTER';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard('NEW TRADE','Choose one player from your roster and one player from another team. The basic trade-balance algorithm will be added later.'));
   const ownOptions=homeTeam.roster.map(name=>({value:name,label:name}));const teamOptions=TEAMS.filter(t=>t!==homeTeam).map(t=>({value:t.short,label:t.city+' '+t.name}));const own=managerSelect(ownOptions);const team=managerSelect(teamOptions);const opponent=TEAMS.find(t=>t.short===team.value)||TEAMS.find(t=>t!==homeTeam);const theirs=managerSelect(opponent.roster.map(name=>({value:name,label:name})));const form=document.createElement('div');form.className='season-card';form.append('YOUR PLAYER',own,'OTHER TEAM',team,'THEIR PLAYER',theirs);
   const preview=document.createElement('p');const updatePreview=()=>{const a=activePlayerByName(own.value),currentOpponent=seasonTeamByCode[team.value],otherIndex=currentOpponent?currentOpponent.roster.indexOf(theirs.value):-1,b=otherIndex>=0?{name:theirs.value,stats:prospectProfile(team.value,theirs.value,otherIndex)}:null;const av=a?playerOverall(a):0,bv=b?b.stats.overall:0;preview.textContent='TRADE PREVIEW · '+(a?a.name:'—')+' ('+av+' OVR · $'+(a?playerSalary(a.name):0).toLocaleString()+') ↔ '+(b?b.name:'—')+' ('+bv+' OVR · $'+(managerData.contracts[theirs.value]?.salary||700000).toLocaleString()+')';};
   team.addEventListener('change',()=>{opponent.roster.length;const selected=seasonTeamByCode[team.value];theirs.replaceChildren();selected.roster.forEach(name=>{const o=document.createElement('option');o.value=name;o.textContent=name;theirs.appendChild(o);});updatePreview();});own.addEventListener('change',updatePreview);theirs.addEventListener('change',updatePreview);form.appendChild(preview);form.appendChild(seasonButton('PROPOSE & COMPLETE 1-FOR-1 TRADE',()=>{executeTrade(team.value,own.value,theirs.value);renderSeasonPanel();},!ownOptions.length||!opponent.roster.length));updatePreview();seasonPanel.appendChild(form);
   const history=document.createElement('h3');history.textContent='TRADE HISTORY';seasonPanel.appendChild(history);(managerData.tradeHistory||[]).slice(0,15).forEach(t=>seasonPanel.appendChild(managerCard('SEASON '+t.season+' · DAY '+t.day,t.outgoing+' ↔ '+t.incoming+' · '+t.team)));if(!(managerData.tradeHistory||[]).length)seasonPanel.appendChild(managerCard('NO COMPLETED TRADES','Completed trades will appear here.'));
}else if(seasonState.view==='development'){
   const h=document.createElement('h3');h.textContent='PLAYER DEVELOPMENT';seasonPanel.appendChild(h);seasonPanel.appendChild(managerCard('TEAM CHEMISTRY & PLAY EXECUTION','CHEMISTRY '+(managerData.teamChemistry??50)+' / 100 · PLAY EXECUTION '+(managerData.playExecution??50)+' / 100'));seasonPanel.appendChild(managerCard('TRAINING','Assign one training focus to each player. Attributes improve gradually during individual practice. There is no training currency.'));
   const focusOptions=[{value:'shooting',label:'Shooting'},{value:'finishing',label:'Finishing'},{value:'passing',label:'Playmaking'},{value:'defense',label:'Defense'},{value:'rebounding',label:'Rebounding'},{value:'speed',label:'Athleticism'}];
   home.concat(benchPlayers).forEach(p=>{const current=seasonState.trainingAssignments?.[p.name]||'';const card=managerCard(p.name,'OVR '+playerOverall(p)+' · POTENTIAL '+p.stats.potential+' · '+(p.stats.injuryDaysRemaining>0?'INJURED':'AVAILABLE')+' · ACTIVE FOCUS: '+(current||'NONE'));const focus=managerSelect(focusOptions,current||'shooting');card.appendChild(focus);card.appendChild(seasonButton('ASSIGN TRAINING',()=>{trainFranchisePlayer(p.name,focus.value);renderSeasonPanel();},p.stats.injuryDaysRemaining>0));if(current)card.appendChild(seasonButton('REMOVE TRAINING',()=>{delete seasonState.trainingAssignments[p.name];renderSeasonPanel();}));seasonPanel.appendChild(card);});
}else if(seasonState.view==='staff'){
   const h=document.createElement('h3');h.textContent='TEAM STAFF';seasonPanel.appendChild(h);const roles=[['headCoach','BASKETBALL COACH',['Player Development','Tactical Knowledge','Experience']],['trainer','ATHLETIC TRAINER',['Fitness','Injury Prevention','Recovery']]];
   roles.forEach(([key,label,attrs])=>{const person=coaching[key];if(!Number.isFinite(person.contractYears))person.contractYears=2;if(!Number.isFinite(person.level))person.level=1;if(!Number.isFinite(person.age))person.age=key==='headCoach'?45:39;const rating=Math.max(1,Math.min(100,person.level*18+12));const card=managerCard(label,person.name+' · AGE '+person.age+' · '+(person.vacant?'VACANT':'ACTIVE')+' · OVERALL '+rating+' · $'+person.salary.toLocaleString()+'/year · '+person.contractYears+' years remaining · EXPIRES S'+(seasonState.seasonNumber+person.contractYears));attrs.forEach((a,i)=>{const line=document.createElement('p');line.textContent=a.toUpperCase()+' · '+Math.max(1,Math.min(100,rating+(i-1)*5))+'/100';card.appendChild(line);});card.appendChild(seasonButton('UPGRADE · seasonState.lastResult=label+' contract extended.';renderSeasonPanel();},person.vacant));card.appendChild(seasonButton('HIRE REPLACEMENT',()=>{person.name=key==='headCoach'?'New Basketball Coach':'New Athletic Trainer';person.vacant=false;person.level=1;person.salary=key==='headCoach'?1250000:425000;person.contractYears=2;seasonState.lastResult=label+' replacement hired.';renderSeasonPanel();}));card.appendChild(seasonButton('DISMISS',()=>{person.name='Vacant';person.vacant=true;person.salary=0;person.contractYears=0;seasonState.lastResult=label+' position is now vacant.';renderSeasonPanel();},person.vacant));seasonPanel.appendChild(card);});
}else if(seasonState.view==='finances'){
   const h=document.createElement('h3');h.textContent='TEAM FINANCES';seasonPanel.appendChild(h);const playerPayroll=homeTeam.roster.reduce((sum,n)=>sum+playerSalary(n),0),staffPayroll=coaching.headCoach.salary+coaching.trainer.salary,total=playerPayroll+staffPayroll,available=(managerData.salaryCap||30000000)-total;
   const stats=document.createElement('div');stats.className='manager-hero';[['AVAILABLE BUDGET','$'+managerData.cash.toLocaleString()],['ANNUAL TEAM PAYROLL','$'+total.toLocaleString()],['PLAYER PAYROLL','$'+playerPayroll.toLocaleString()],['STAFF PAYROLL','$'+staffPayroll.toLocaleString()],['REMAINING SALARY CAP','$'+available.toLocaleString()]].forEach(([label,value])=>{const card=document.createElement('div');card.className='manager-stat';card.textContent=label;const b=document.createElement('b');b.textContent=value;card.appendChild(b);stats.appendChild(card);});seasonPanel.appendChild(stats);
   seasonPanel.appendChild(managerCard('COACHING CREDITS',String(managerData.coachingCredentials||0)+' · 5 credits increase the spending budget and salary cap by $1,000,000.'));
   seasonPanel.appendChild(seasonButton('UPGRADE BUDGET · 5 CREDITS',()=>{if((managerData.coachingCredentials||0)<5)return;managerData.coachingCredentials-=5;managerData.cash+=1000000;managerData.salaryCap=(managerData.salaryCap||30000000)+1000000;managerData.transactions.unshift({day:coaching.day,label:'Budget upgrade',amount:1000000});saveCareer();renderSeasonPanel();},(managerData.coachingCredentials||0)<5));
   const payroll=document.createElement('h3');payroll.textContent='PLAYER PAYROLL';seasonPanel.appendChild(payroll);homeTeam.roster.forEach(n=>seasonPanel.appendChild(managerCard(n,'$'+playerSalary(n).toLocaleString()+' per year')));const staff=document.createElement('h3');staff.textContent='STAFF PAYROLL';seasonPanel.appendChild(staff);seasonPanel.appendChild(managerCard('BASKETBALL COACH','$'+coaching.headCoach.salary.toLocaleString()+' per year'));seasonPanel.appendChild(managerCard('ATHLETIC TRAINER','$'+coaching.trainer.salary.toLocaleString()+' per year'));const history=document.createElement('h3');history.textContent='FINANCIAL HISTORY';seasonPanel.appendChild(history);managerData.transactions.slice(0,12).forEach(t=>seasonPanel.appendChild(managerCard('DAY '+t.day+' · '+t.label,(t.amount<0?'-':'+')+'$'+Math.abs(t.amount).toLocaleString())));if(!managerData.transactions.length)seasonPanel.appendChild(managerCard('NO FINANCIAL HISTORY','Transactions will appear here as your season progresses.'));
}else if(seasonState.view==='playoffs'){
   const h=document.createElement('h3');h.textContent='PLAYOFF BRACKET · TOP FOUR PER CONFERENCE';seasonPanel.appendChild(h);
   seasonPanel.appendChild(managerCard('POSTSEASON FORMAT','First Round: one game. Conference Finals: best of three. Championship Finals: best of three. Maximum: 7 games per championship team.'));
   if(seasonState.phase==='regular')seasonPanel.appendChild(managerCard('QUALIFICATION','The top four teams in each conference qualify automatically. First Round matchups are #1 vs #4 and #2 vs #3.'));
   else {
    ['Eastern','Western'].forEach(conf=>{const seeds=seasonState.playoffSeeds?.[conf]||[];const block=document.createElement('section');block.className='season-card';const title=document.createElement('h4');title.textContent=conf.toUpperCase()+' CONFERENCE';block.appendChild(title);if(seeds.length){const row=document.createElement('p');row.textContent='FIRST ROUND · #1 '+seasonTeamByCode[seeds[0]].name+' vs #4 '+seasonTeamByCode[seeds[3]].name+' · #2 '+seasonTeamByCode[seeds[1]].name+' vs #3 '+seasonTeamByCode[seeds[2]].name;block.appendChild(row);}const keys=conf==='Eastern'?['East First Round 1','East First Round 2']:['West First Round 1','West First Round 2'];keys.forEach(key=>{const s=seasonState.series[key];if(s){const row=document.createElement('p');row.textContent=s.a+' '+s.aw+'–'+s.bw+' '+s.b+' · WINNER '+s.winner;block.appendChild(row);}});const final=conf==='Eastern'?seasonState.eastFinal:seasonState.westFinal;if(final?.a&&final?.b){const row=document.createElement('p');row.textContent='CONFERENCE FINALS · '+(final.winner?final.a+' '+final.aw+'–'+final.bw+' '+final.b+' · CHAMPION '+final.winner:final.a+' vs '+final.b+' · BEST OF 3');block.appendChild(row);}seasonPanel.appendChild(block);});
    const f=seasonState.series['Championship Finals'];if(f)seasonPanel.appendChild(managerCard('CHAMPIONSHIP FINALS',f.a+' '+f.aw+'–'+f.bw+' '+f.b+' · '+(f.done?'CHAMPION '+f.winner:'BEST OF 3')));
   }
   if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))seasonPanel.appendChild(seasonButton(seasonState.phase==='playoffs'?'PLAY FIRST ROUND':seasonState.phase==='conferenceFinals'?'PLAY CONFERENCE FINALS':'PLAY CHAMPIONSHIP FINALS',()=>{simulatePlayoffStage();renderSeasonPanel();}));
   if(seasonState.champion)seasonPanel.appendChild(managerCard('LEAGUE CHAMPION',seasonTeamByCode[seasonState.champion].city+' '+seasonTeamByCode[seasonState.champion].name));
}else if(seasonState.view==='settings'){
  const h=document.createElement('h3');h.textContent='GAME SETTINGS';seasonPanel.appendChild(h);
  const matchCard=managerCard('MATCH SETTINGS','Choose how long each of the four quarters lasts. Changes apply to your next game.');const quarterLabel=document.createElement('label');quarterLabel.textContent='QUARTER LENGTH';quarterLabel.style.display='block';quarterLabel.style.fontWeight='900';quarterLabel.style.marginTop='8px';const quarterSelect=managerSelect([2,3,4,5].map(v=>({value:String(v),label:v+' minutes'})),String(gameSettings.quarterLength));quarterSelect.setAttribute('aria-label','Quarter length');quarterSelect.addEventListener('change',()=>{gameSettings.quarterLength=Number(quarterSelect.value);saveGameSettings();});matchCard.append(quarterLabel,quarterSelect);seasonPanel.appendChild(matchCard);
  const audioCard=managerCard('AUDIO SETTINGS','Adjust the background music and basketball sound effects independently. Set either slider to 0 to mute it.');
  const addVolumeControl=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const line=document.createElement('div');line.style.display='flex';line.style.justifyContent='space-between';line.style.alignItems='center';line.style.gap='8px';const name=document.createElement('label');name.textContent=label;name.style.fontWeight='900';const value=document.createElement('strong');value.textContent=gameSettings[key]+'%';line.append(name,value);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(gameSettings[key]);slider.style.width='100%';slider.setAttribute('aria-label',label+' volume');slider.addEventListener('input',()=>{gameSettings[key]=Number(slider.value);value.textContent=slider.value+'%';saveGameSettings();applyAudioSettings();if(key==='musicVolume'&&running&&gameSettings.musicVolume>0)startMusic();});wrap.append(line,slider);audioCard.appendChild(wrap);};
  addVolumeControl('MUSIC VOLUME','musicVolume');addVolumeControl('SOUND EFFECTS VOLUME','sfxVolume');seasonPanel.appendChild(audioCard);
  const controlCard=managerCard('TOUCH CONTROLS','Choose which side of the screen the joystick and action buttons use. Changes apply immediately in gameplay.');
  const addSideSelect=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const name=document.createElement('label');name.textContent=label;name.style.display='block';name.style.fontWeight='900';name.style.marginBottom='6px';const select=document.createElement('select');select.style.width='100%';select.style.padding='10px';select.style.borderRadius='6px';[['left','Bottom left'],['right','Bottom right']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o);});select.value=gameSettings[key];select.addEventListener('change',()=>{gameSettings[key]=select.value;saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);updateControlPreview();});wrap.append(name,select);controlCard.appendChild(wrap);};
  addSideSelect('JOYSTICK POSITION','joystickSide');addSideSelect('ACTION BUTTONS POSITION','actionSide');
  const preview=document.createElement('div');preview.className='control-layout-preview';preview.innerHTML='<span>JOYSTICK</span><span>SHOOT · PASS · SWITCH</span>';const updateControlPreview=()=>{const same=gameSettings.joystickSide===gameSettings.actionSide;preview.style.flexDirection=same?'column':'row';preview.style.alignItems=same?(gameSettings.joystickSide==='left'?'flex-start':'flex-end'):'center';preview.style.justifyContent=same?'center':'space-between';preview.firstElementChild.style.order=gameSettings.joystickSide==='left'?0:2;preview.lastElementChild.style.order=gameSettings.actionSide==='left'?0:2;};updateControlPreview();controlCard.appendChild(preview);seasonPanel.appendChild(controlCard);
  seasonPanel.appendChild(managerCard('CAREER SAVE','Your season is saved automatically in this browser on this device.'));seasonPanel.appendChild(seasonButton('SAVE CAREER NOW',()=>{saveCareer();seasonState.lastResult='CAREER SAVED';renderSeasonPanel();}));seasonPanel.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));
  }else if(seasonState.view==='hall'){
  renderHallOfFame();
  }else if(seasonState.view==='draft'){
   const h=document.createElement('h3');h.textContent='ROOKIE DRAFT · DRAFT BOARD';seasonPanel.appendChild(h);
   if(!seasonState.draft.length)seasonPanel.appendChild(managerCard('DRAFT NOT OPEN','The Draft Board becomes available after the Championship Finals.'));
   else {
    if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=3;
    seasonPanel.appendChild(managerCard('SCOUTING OPPORTUNITIES',seasonState.scoutingRemaining+' of 3 scouting opportunities remaining. Scouting reveals potential, not guaranteed future performance.'));
    seasonState.draft.forEach((p,i)=>{const card=document.createElement('div');card.className='season-card draft-prospect-card';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait({name:p.name,stats:p},i);portrait.alt=p.name+' portrait';const title=document.createElement('strong');title.textContent='#'+(i+1)+' · '+p.name+' · '+p.position+' · AGE '+p.age;const status=document.createElement('p');status.textContent='CURRENT OVERALL '+p.overall+' · '+(p.selected?'DRAFTED BY '+p.draftedBy:'AVAILABLE');const attrs=document.createElement('p');attrs.textContent='SHO '+p.shooting+' · FIN '+p.finishing+' · PAS '+p.passing+' · REB '+p.rebounding+' · DEF '+p.defense+' · STR '+p.strength;const potential=document.createElement('p');potential.className='draft-potential';potential.textContent='POTENTIAL: '+(p.scouted?p.potential:'UNKNOWN — SCOUT TO REVEAL');card.append(portrait,title,status,attrs,potential);if(!p.scouted&&!p.selected)card.appendChild(seasonButton('SCOUT PLAYER · '+seasonState.scoutingRemaining+' LEFT',()=>{scoutDraftProspect(i);renderSeasonPanel();},seasonState.scoutingRemaining<=0||seasonState.phase!=='draft'));if(!p.selected)card.appendChild(seasonButton('DRAFT FOR '+p.team,()=>{draftPlayer(i);renderSeasonPanel();},seasonState.phase!=='draft'));seasonPanel.appendChild(card);});
    if(seasonState.phase==='complete')seasonPanel.appendChild(seasonButton('START NEXT SEASON ▶',()=>startNextSeason()));
   }
  }
  const footer=document.createElement('div');footer.className='manager-actions';footer.appendChild(seasonButton('SAVE CAREER',()=>{saveCareer();seasonState.lastResult='CAREER SAVED ON THIS DEVICE';renderSeasonPanel();}));footer.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));footer.appendChild(seasonButton('BACK TO DASHBOARD',()=>openDashboardView('dashboard')));seasonPanel.appendChild(footer);
  updateNextActionButton();
  saveCareer();
}
initSeasonStats();buildSeasonSchedule();
seasonToggle.addEventListener('click',()=>{renderSeasonPanel();seasonPanel.classList.add('open');});

function resetSeasonForNewCareer(){Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;Object.assign(coaching,{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000},day:1,gamesCompleted:0});initSeasonStats();buildSeasonSchedule();}
function startNextSeason(){if(seasonState.phase!=='complete')return;const nextNumber=seasonState.seasonNumber+1,hallOfFame=seasonState.hallOfFame||[],retiredPlayers=seasonState.retiredPlayers||[],championHistory=seasonState.championHistory||[];Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,champion:null,hallOfFame,retiredPlayers,championHistory,dashboardConference:homeTeam.conference||'Eastern',view:'overview',lastResult:'WELCOME TO SEASON '+nextNumber,seasonNumber:nextNumber,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;coaching.day=1;activeSeasonFixture=null;initSeasonStats();buildSeasonSchedule();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);saveCareer();renderSeasonPanel();}
function beginNewCareer(teamCode){const savedManagerName=managerCareer.name||'Manager';Object.assign(managerCareer,{name:savedManagerName,careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]});TEAMS.forEach(t=>t.roster=(DEFAULT_ROSTERS.get(t.short)||[]).slice());homeTeam=TEAMS.find(t=>t.short===teamCode)||TEAMS[0];awayTeam=TEAMS.find(t=>t!==homeTeam);freeAgents.forEach(p=>p.signed=false);Object.assign(managerData,{cash:8000000,sponsorIncome:1100000,ticketIncome:350000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[]});TEAMS.forEach(t=>t.roster.forEach((name,i)=>{managerData.contracts[name]={salary:550000+i*95000,years:2,bonus:0};}));rebuildTeams();resetSeasonForNewCareer();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);seasonState.dashboardConference=homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');saveCareer();document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.add('hidden');document.getElementById('start-btn').hidden=false;document.getElementById('start-btn').textContent='TIP OFF';ui.overlay.classList.remove('hidden');seasonPanel.classList.remove('open');}
function exportCareerFile(){if(!careerStarted){return;}saveCareer();const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return;const blob=new Blob([raw],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='retro-hoops-'+homeTeam.short.toLowerCase()+'-career.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

const teamSelect=document.getElementById('career-team-select');TEAMS.forEach(t=>{const option=document.createElement('option');option.value=t.short;option.textContent=t.city+' '+t.name;teamSelect.appendChild(option);});
document.getElementById('new-career-btn').addEventListener('click',()=>{document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');});
document.getElementById('create-career-btn').addEventListener('click',()=>{beginNewCareer(teamSelect.value);ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');});
document.getElementById('load-career-btn').addEventListener('click',()=>{if(loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}else alert('No valid career save found on this device.');});
document.getElementById('load-career-btn').disabled=!localStorage.getItem(CAREER_SAVE_KEY);
if(localStorage.getItem(CAREER_SAVE_KEY)&&loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}

+(person.level*600000).toLocaleString(),()=>{upgradeStaff(key);renderSeasonPanel();},person.vacant||person.level>=5||managerData.cash<person.level*600000));card.appendChild(seasonButton('EXTEND CONTRACT',()=>{person.contractYears++;seasonState.lastResult=label+' contract extended.';renderSeasonPanel();},person.vacant));card.appendChild(seasonButton('HIRE REPLACEMENT',()=>{person.name=key==='headCoach'?'New Basketball Coach':'New Athletic Trainer';person.vacant=false;person.level=1;person.salary=key==='headCoach'?1250000:425000;person.contractYears=2;seasonState.lastResult=label+' replacement hired.';renderSeasonPanel();}));card.appendChild(seasonButton('DISMISS',()=>{person.name='Vacant';person.vacant=true;person.salary=0;person.contractYears=0;seasonState.lastResult=label+' position is now vacant.';renderSeasonPanel();},person.vacant));seasonPanel.appendChild(card);});
}else if(seasonState.view==='finances'){
   const h=document.createElement('h3');h.textContent='TEAM FINANCES';seasonPanel.appendChild(h);const playerPayroll=homeTeam.roster.reduce((sum,n)=>sum+playerSalary(n),0),staffPayroll=coaching.headCoach.salary+coaching.trainer.salary,total=playerPayroll+staffPayroll,available=(managerData.salaryCap||30000000)-total;
   const stats=document.createElement('div');stats.className='manager-hero';[['AVAILABLE BUDGET','$'+managerData.cash.toLocaleString()],['ANNUAL TEAM PAYROLL','$'+total.toLocaleString()],['PLAYER PAYROLL','$'+playerPayroll.toLocaleString()],['STAFF PAYROLL','$'+staffPayroll.toLocaleString()],['REMAINING SALARY CAP','$'+available.toLocaleString()]].forEach(([label,value])=>{const card=document.createElement('div');card.className='manager-stat';card.textContent=label;const b=document.createElement('b');b.textContent=value;card.appendChild(b);stats.appendChild(card);});seasonPanel.appendChild(stats);
   const payroll=document.createElement('h3');payroll.textContent='PLAYER PAYROLL';seasonPanel.appendChild(payroll);homeTeam.roster.forEach(n=>seasonPanel.appendChild(managerCard(n,'$'+playerSalary(n).toLocaleString()+' per year')));const staff=document.createElement('h3');staff.textContent='STAFF PAYROLL';seasonPanel.appendChild(staff);seasonPanel.appendChild(managerCard('BASKETBALL COACH','$'+coaching.headCoach.salary.toLocaleString()+' per year'));seasonPanel.appendChild(managerCard('ATHLETIC TRAINER','$'+coaching.trainer.salary.toLocaleString()+' per year'));const history=document.createElement('h3');history.textContent='FINANCIAL HISTORY';seasonPanel.appendChild(history);managerData.transactions.slice(0,12).forEach(t=>seasonPanel.appendChild(managerCard('DAY '+t.day+' · '+t.label,(t.amount<0?'-':'+')+'$'+Math.abs(t.amount).toLocaleString())));if(!managerData.transactions.length)seasonPanel.appendChild(managerCard('NO FINANCIAL HISTORY','Transactions will appear here as your season progresses.'));
}else if(seasonState.view==='playoffs'){
   const h=document.createElement('h3');h.textContent='PLAYOFF BRACKET · TOP FOUR PER CONFERENCE';seasonPanel.appendChild(h);
   seasonPanel.appendChild(managerCard('POSTSEASON FORMAT','First Round: one game. Conference Finals: best of three. Championship Finals: best of three. Maximum: 7 games per championship team.'));
   if(seasonState.phase==='regular')seasonPanel.appendChild(managerCard('QUALIFICATION','The top four teams in each conference qualify automatically. First Round matchups are #1 vs #4 and #2 vs #3.'));
   else {
    ['Eastern','Western'].forEach(conf=>{const seeds=seasonState.playoffSeeds?.[conf]||[];const block=document.createElement('section');block.className='season-card';const title=document.createElement('h4');title.textContent=conf.toUpperCase()+' CONFERENCE';block.appendChild(title);if(seeds.length){const row=document.createElement('p');row.textContent='FIRST ROUND · #1 '+seasonTeamByCode[seeds[0]].name+' vs #4 '+seasonTeamByCode[seeds[3]].name+' · #2 '+seasonTeamByCode[seeds[1]].name+' vs #3 '+seasonTeamByCode[seeds[2]].name;block.appendChild(row);}const keys=conf==='Eastern'?['East First Round 1','East First Round 2']:['West First Round 1','West First Round 2'];keys.forEach(key=>{const s=seasonState.series[key];if(s){const row=document.createElement('p');row.textContent=s.a+' '+s.aw+'–'+s.bw+' '+s.b+' · WINNER '+s.winner;block.appendChild(row);}});const final=conf==='Eastern'?seasonState.eastFinal:seasonState.westFinal;if(final?.a&&final?.b){const row=document.createElement('p');row.textContent='CONFERENCE FINALS · '+(final.winner?final.a+' '+final.aw+'–'+final.bw+' '+final.b+' · CHAMPION '+final.winner:final.a+' vs '+final.b+' · BEST OF 3');block.appendChild(row);}seasonPanel.appendChild(block);});
    const f=seasonState.series['Championship Finals'];if(f)seasonPanel.appendChild(managerCard('CHAMPIONSHIP FINALS',f.a+' '+f.aw+'–'+f.bw+' '+f.b+' · '+(f.done?'CHAMPION '+f.winner:'BEST OF 3')));
   }
   if(['playoffs','conferenceFinals','finals'].includes(seasonState.phase))seasonPanel.appendChild(seasonButton(seasonState.phase==='playoffs'?'PLAY FIRST ROUND':seasonState.phase==='conferenceFinals'?'PLAY CONFERENCE FINALS':'PLAY CHAMPIONSHIP FINALS',()=>{simulatePlayoffStage();renderSeasonPanel();}));
   if(seasonState.champion)seasonPanel.appendChild(managerCard('LEAGUE CHAMPION',seasonTeamByCode[seasonState.champion].city+' '+seasonTeamByCode[seasonState.champion].name));
}else if(seasonState.view==='settings'){
  const h=document.createElement('h3');h.textContent='GAME SETTINGS';seasonPanel.appendChild(h);
  const matchCard=managerCard('MATCH SETTINGS','Choose how long each of the four quarters lasts. Changes apply to your next game.');const quarterLabel=document.createElement('label');quarterLabel.textContent='QUARTER LENGTH';quarterLabel.style.display='block';quarterLabel.style.fontWeight='900';quarterLabel.style.marginTop='8px';const quarterSelect=managerSelect([2,3,4,5].map(v=>({value:String(v),label:v+' minutes'})),String(gameSettings.quarterLength));quarterSelect.setAttribute('aria-label','Quarter length');quarterSelect.addEventListener('change',()=>{gameSettings.quarterLength=Number(quarterSelect.value);saveGameSettings();});matchCard.append(quarterLabel,quarterSelect);seasonPanel.appendChild(matchCard);
  const audioCard=managerCard('AUDIO SETTINGS','Adjust the background music and basketball sound effects independently. Set either slider to 0 to mute it.');
  const addVolumeControl=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const line=document.createElement('div');line.style.display='flex';line.style.justifyContent='space-between';line.style.alignItems='center';line.style.gap='8px';const name=document.createElement('label');name.textContent=label;name.style.fontWeight='900';const value=document.createElement('strong');value.textContent=gameSettings[key]+'%';line.append(name,value);const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='5';slider.value=String(gameSettings[key]);slider.style.width='100%';slider.setAttribute('aria-label',label+' volume');slider.addEventListener('input',()=>{gameSettings[key]=Number(slider.value);value.textContent=slider.value+'%';saveGameSettings();applyAudioSettings();if(key==='musicVolume'&&running&&gameSettings.musicVolume>0)startMusic();});wrap.append(line,slider);audioCard.appendChild(wrap);};
  addVolumeControl('MUSIC VOLUME','musicVolume');addVolumeControl('SOUND EFFECTS VOLUME','sfxVolume');seasonPanel.appendChild(audioCard);
  const controlCard=managerCard('TOUCH CONTROLS','Choose which side of the screen the joystick and action buttons use. Changes apply immediately in gameplay.');
  const addSideSelect=(label,key)=>{const wrap=document.createElement('div');wrap.style.margin='12px 0';const name=document.createElement('label');name.textContent=label;name.style.display='block';name.style.fontWeight='900';name.style.marginBottom='6px';const select=document.createElement('select');select.style.width='100%';select.style.padding='10px';select.style.borderRadius='6px';[['left','Bottom left'],['right','Bottom right']].forEach(([value,text])=>{const o=document.createElement('option');o.value=value;o.textContent=text;select.appendChild(o);});select.value=gameSettings[key];select.addEventListener('change',()=>{gameSettings[key]=select.value;saveGameSettings();applyControlLayout();controls.setLayout(gameSettings.joystickSide,gameSettings.actionSide);updateControlPreview();});wrap.append(name,select);controlCard.appendChild(wrap);};
  addSideSelect('JOYSTICK POSITION','joystickSide');addSideSelect('ACTION BUTTONS POSITION','actionSide');
  const preview=document.createElement('div');preview.className='control-layout-preview';preview.innerHTML='<span>JOYSTICK</span><span>SHOOT · PASS · SWITCH</span>';const updateControlPreview=()=>{const same=gameSettings.joystickSide===gameSettings.actionSide;preview.style.flexDirection=same?'column':'row';preview.style.alignItems=same?(gameSettings.joystickSide==='left'?'flex-start':'flex-end'):'center';preview.style.justifyContent=same?'center':'space-between';preview.firstElementChild.style.order=gameSettings.joystickSide==='left'?0:2;preview.lastElementChild.style.order=gameSettings.actionSide==='left'?0:2;};updateControlPreview();controlCard.appendChild(preview);seasonPanel.appendChild(controlCard);
  seasonPanel.appendChild(managerCard('CAREER SAVE','Your season is saved automatically in this browser on this device.'));seasonPanel.appendChild(seasonButton('SAVE CAREER NOW',()=>{saveCareer();seasonState.lastResult='CAREER SAVED';renderSeasonPanel();}));seasonPanel.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));
  }else if(seasonState.view==='hall'){
  renderHallOfFame();
  }else if(seasonState.view==='draft'){
   const h=document.createElement('h3');h.textContent='ROOKIE DRAFT · DRAFT BOARD';seasonPanel.appendChild(h);
   if(!seasonState.draft.length)seasonPanel.appendChild(managerCard('DRAFT NOT OPEN','The Draft Board becomes available after the Championship Finals.'));
   else {
    if(!Number.isFinite(seasonState.scoutingRemaining))seasonState.scoutingRemaining=3;
    seasonPanel.appendChild(managerCard('SCOUTING OPPORTUNITIES',seasonState.scoutingRemaining+' of 3 scouting opportunities remaining. Scouting reveals potential, not guaranteed future performance.'));
    seasonState.draft.forEach((p,i)=>{const card=document.createElement('div');card.className='season-card draft-prospect-card';const portrait=document.createElement('img');portrait.className='roster-portrait';portrait.src=rosterPortrait({name:p.name,stats:p},i);portrait.alt=p.name+' portrait';const title=document.createElement('strong');title.textContent='#'+(i+1)+' · '+p.name+' · '+p.position+' · AGE '+p.age;const status=document.createElement('p');status.textContent='CURRENT OVERALL '+p.overall+' · '+(p.selected?'DRAFTED BY '+p.draftedBy:'AVAILABLE');const attrs=document.createElement('p');attrs.textContent='SHO '+p.shooting+' · FIN '+p.finishing+' · PAS '+p.passing+' · REB '+p.rebounding+' · DEF '+p.defense+' · STR '+p.strength;const potential=document.createElement('p');potential.className='draft-potential';potential.textContent='POTENTIAL: '+(p.scouted?p.potential:'UNKNOWN — SCOUT TO REVEAL');card.append(portrait,title,status,attrs,potential);if(!p.scouted&&!p.selected)card.appendChild(seasonButton('SCOUT PLAYER · '+seasonState.scoutingRemaining+' LEFT',()=>{scoutDraftProspect(i);renderSeasonPanel();},seasonState.scoutingRemaining<=0||seasonState.phase!=='draft'));if(!p.selected)card.appendChild(seasonButton('DRAFT FOR '+p.team,()=>{draftPlayer(i);renderSeasonPanel();},seasonState.phase!=='draft'));seasonPanel.appendChild(card);});
    if(seasonState.phase==='complete')seasonPanel.appendChild(seasonButton('START NEXT SEASON ▶',()=>startNextSeason()));
   }
  }
  const footer=document.createElement('div');footer.className='manager-actions';footer.appendChild(seasonButton('SAVE CAREER',()=>{saveCareer();seasonState.lastResult='CAREER SAVED ON THIS DEVICE';renderSeasonPanel();}));footer.appendChild(seasonButton('EXPORT SAVE FILE',exportCareerFile));footer.appendChild(seasonButton('BACK TO DASHBOARD',()=>openDashboardView('dashboard')));seasonPanel.appendChild(footer);
  updateNextActionButton();
  saveCareer();
}
initSeasonStats();buildSeasonSchedule();
seasonToggle.addEventListener('click',()=>{renderSeasonPanel();seasonPanel.classList.add('open');});

function resetSeasonForNewCareer(){Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,scoutingRemaining:3,trainingAssignments:{},champion:null,hallOfFame:[],retiredPlayers:[],championHistory:[],dashboardConference:'Eastern',view:'dashboard',lastResult:'',seasonNumber:1,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;Object.assign(coaching,{headCoach:{name:'Head Coach',level:1,xp:0,salary:1250000,practiceIntensity:2},trainer:{name:'Athletic Trainer',level:1,xp:0,salary:425000},day:1,gamesCompleted:0});initSeasonStats();buildSeasonSchedule();}
function startNextSeason(){if(seasonState.phase!=='complete')return;const nextNumber=seasonState.seasonNumber+1,hallOfFame=seasonState.hallOfFame||[],retiredPlayers=seasonState.retiredPlayers||[],championHistory=seasonState.championHistory||[];Object.assign(seasonState,{round:0,phase:'regular',fixtures:[],standings:{},playerStats:{},playerGameHistory:[],playoffSeeds:null,series:{},draft:[],draftPick:0,champion:null,hallOfFame,retiredPlayers,championHistory,dashboardConference:homeTeam.conference||'Eastern',view:'overview',lastResult:'WELCOME TO SEASON '+nextNumber,seasonNumber:nextNumber,injuryEvents:[],scheduleSelectedDay:1});delete seasonState.eastFinal;delete seasonState.westFinal;coaching.day=1;activeSeasonFixture=null;initSeasonStats();buildSeasonSchedule();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);saveCareer();renderSeasonPanel();}
function beginNewCareer(teamCode){const savedManagerName=managerCareer.name||'Manager';Object.assign(managerCareer,{name:savedManagerName,careerStartSeason:1,regularWins:0,regularLosses:0,currentWinStreak:0,longestWinStreak:0,playoffSeriesWins:0,playoffSeriesLosses:0,playoffAppearances:0,championships:0,conferenceTitles:0,seasonsManaged:0,teamsManaged:[],awards:[],history:[],countedGames:[],countedPlayoffSeries:[],archivedSeasons:[],playerSeasonHistory:[],playerGameHistory:[],playerAwards:[]});TEAMS.forEach(t=>t.roster=(DEFAULT_ROSTERS.get(t.short)||[]).slice());homeTeam=TEAMS.find(t=>t.short===teamCode)||TEAMS[0];awayTeam=TEAMS.find(t=>t!==homeTeam);freeAgents.forEach(p=>p.signed=false);Object.assign(managerData,{cash:8000000,sponsorIncome:1100000,ticketIncome:350000,trainingSpend:0,transactions:[],contracts:{},coachingCredentials:0,salaryCap:30000000,scoutedPlayers:{},scoutingReports:[]});TEAMS.forEach(t=>t.roster.forEach((name,i)=>{managerData.contracts[name]={salary:550000+i*95000,years:2,bonus:0};}));rebuildTeams();resetSeasonForNewCareer();if(!managerCareer.teamsManaged.includes(homeTeam.short))managerCareer.teamsManaged.push(homeTeam.short);seasonState.dashboardConference=homeTeam.conference;activeSeasonFixture=null;careerStarted=true;document.body.classList.remove('manager-start');saveCareer();document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.add('hidden');document.getElementById('start-btn').hidden=false;document.getElementById('start-btn').textContent='TIP OFF';ui.overlay.classList.remove('hidden');seasonPanel.classList.remove('open');}
function exportCareerFile(){if(!careerStarted){return;}saveCareer();const raw=localStorage.getItem(CAREER_SAVE_KEY);if(!raw)return;const blob=new Blob([raw],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='retro-hoops-'+homeTeam.short.toLowerCase()+'-career.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

const teamSelect=document.getElementById('career-team-select');TEAMS.forEach(t=>{const option=document.createElement('option');option.value=t.short;option.textContent=t.city+' '+t.name;teamSelect.appendChild(option);});
document.getElementById('new-career-btn').addEventListener('click',()=>{document.getElementById('career-home').classList.add('hidden');document.getElementById('team-picker').classList.remove('hidden');});
document.getElementById('create-career-btn').addEventListener('click',()=>{beginNewCareer(teamSelect.value);ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');});
document.getElementById('load-career-btn').addEventListener('click',()=>{if(loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}else alert('No valid career save found on this device.');});
document.getElementById('load-career-btn').disabled=!localStorage.getItem(CAREER_SAVE_KEY);
if(localStorage.getItem(CAREER_SAVE_KEY)&&loadCareer()){ui.overlay.classList.add('hidden');seasonState.view='dashboard';renderSeasonPanel();seasonPanel.classList.add('open');}

