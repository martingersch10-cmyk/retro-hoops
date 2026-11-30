import { createControls } from './controls.js';
import { TEAMS, getLineup } from './teams.js';

const canvas = document.getElementById('court');
const ctx = canvas.getContext('2d');
const ui = {
  home: document.getElementById('home-score'), away: document.getElementById('away-score'),
  clock: document.getElementById('clock'), period: document.getElementById('period'),
  homeName: document.getElementById('home-name'), awayName: document.getElementById('away-name'),
  overlay: document.getElementById('overlay'), pause: document.getElementById('pause-overlay'),
  hint: document.getElementById('hint'), status: document.getElementById('status')
};
const W = 960, H = 540;
let scale = 1, running = false, paused = false, last = 0, elapsed = 0, remaining = 120;
let homeScore = 0, awayScore = 0, messageTimer = 0;
const homeTeam = TEAMS[0], awayTeam = TEAMS[1];
const lineup = getLineup(homeTeam);
ui.homeName.textContent = `${homeTeam.city.toUpperCase()} ${homeTeam.name.toUpperCase()}`;
ui.awayName.textContent = `${awayTeam.city.toUpperCase()} ${awayTeam.name.toUpperCase()}`;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
}
window.addEventListener('resize', resize);
new ResizeObserver(resize).observe(canvas);
resize();

const home = [], away = [];
const homeSpots = [[180,270],[270,150],[270,390],[365,205],[365,335]];
const awaySpots = [[780,270],[690,150],[690,390],[595,205],[595,335]];
function makeTeam(spots, color, dark, side) {
  return spots.map(([x,y],i)=>({x,y,homeX:x,homeY:y,r:17,speed:side==='home'?1:0.85,color,dark,number:[3,7,11,21,24][i],name:side==='home'?lineup.starters[i]:awayTeam.roster[i],side,dx:0,dy:0}));
}
home.push(...makeTeam(homeSpots,homeTeam.primary,homeTeam.secondary,'home'));
away.push(...makeTeam(awaySpots,awayTeam.primary,awayTeam.secondary,'away'));
let ball = {x:home[0].x,y:home[0].y-18,vx:0,vy:0,z:0,vz:0,owner:home[0],flight:0,target:null,shot:false};
let controlled = home[0], move = {x:0,y:0};
let possession = 'home';

const controls = createControls(canvas,{
  onMove:(x,y)=>{move={x,y};},
  onPass:()=>passBall(),
  onShoot:(power)=>shoot(power)
});
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function setMessage(t){ui.hint.textContent=t;messageTimer=1.5;}
function passBall(){
  if(!running||paused||ball.owner?.side!=='home'||ball.flight>0)return;
  const options=home.filter(p=>p!==ball.owner);
  const target=options.reduce((best,p)=>!best||distance(p,controlled)<distance(best,controlled)?p:best,null);
  launchBall(target.x,target.y,target,false);
  setMessage('NICE PASS!');
}
function shoot(power=0.7){
  if(!running||paused||ball.owner?.side!=='home'||ball.flight>0)return;
  const shooter=ball.owner;
  const hoop={x:850,y:270};
  const d=distance(shooter,hoop);
  const accuracy=clamp(.82-(d/1100)+power*.1,.38,.88);
  const made=Math.random()<accuracy;
  const target={x:hoop.x+(made?0:(Math.random()-.5)*100),y:hoop.y+(made?0:(Math.random()-.5)*75)};
  launchBall(target.x,target.y,null,true);
  ball.shot=made; ball.shotValue=d>285?3:2;
  setMessage('SHOT UP!');
}
function launchBall(x,y,target,shot){
  const start={x:ball.x,y:ball.y};
  ball.owner=null;ball.flight=.58;ball.start=start;ball.end={x,y};ball.target=target;ball.shot=shot;ball.z=0;
}
function updateBall(dt){
  if(ball.owner){ball.x=ball.owner.x+ (ball.owner.side==='home'?12:-12);ball.y=ball.owner.y-17;return;}
  if(ball.flight>0){
    ball.flight-=dt;
    const t=clamp(1-ball.flight/.58,0,1);
    ball.x=ball.start.x+(ball.end.x-ball.start.x)*t;
    ball.y=ball.start.y+(ball.end.y-ball.start.y)*t;
    ball.z=Math.sin(t*Math.PI)*95;
    if(ball.flight<=0){
      ball.z=0;
      if(ball.shot){
        if(ball.shot){homeScore+=ball.shotValue;ui.home.textContent=homeScore;setMessage(`${ball.shotValue} POINTS!`);}
        possession='away';ball.owner=away[0];controlled=home[0];
      }else if(ball.target){ball.owner=ball.target;controlled=ball.target;}
      else ball.owner=away[0];
      ball.shot=false;
    }
  }
}
function updatePlayer(p,dt,tx,ty){
  const dx=tx-p.x,dy=ty-p.y,len=Math.hypot(dx,dy)||1;
  const speed=130*p.speed;
  p.x=clamp(p.x+dx/len*Math.min(len,speed*dt),45,915);
  p.y=clamp(p.y+dy/len*Math.min(len,speed*dt),55,485);
}
function update(dt){
  if(!running||paused)return;
  elapsed+=dt;remaining=Math.max(0,120-elapsed);
  ui.clock.textContent=`${Math.floor(remaining/60)}:${String(Math.floor(remaining%60)).padStart(2,'0')}`;
  if(remaining===0){running=false;setMessage(homeScore>=awayScore?'FINAL · BEES WIN':'FINAL · STARS WIN');ui.overlay.classList.remove('hidden');document.querySelector('#start-btn').textContent='PLAY AGAIN';}
  if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)ui.hint.textContent='MOVE · PASS · SHOOT';}
  if(ball.owner?.side==='home'){
    const speed=155;
    controlled.x=clamp(controlled.x+move.x*speed*dt,55,820);
    controlled.y=clamp(controlled.y+move.y*speed*dt,65,475);
    home.forEach(p=>{if(p!==controlled){const offset=home.indexOf(p);updatePlayer(p,dt,p.homeX+(controlled.x-180)*.18,p.homeY+(controlled.y-270)*.18);}});
    away.forEach((p,i)=>{const mark=home[(i+1)%home.length];updatePlayer(p,dt,mark.x+(i%2?20:-20),mark.y);});
  }else{
    away.forEach((p,i)=>updatePlayer(p,dt,i===0?120:awaySpots[i][0],i===0?270:awaySpots[i][1]));
    home.forEach((p,i)=>updatePlayer(p,dt,i===0?ball.owner?.x||800:homeSpots[i][0],i===0?ball.owner?.y||270:homeSpots[i][1]));
  }
  updateBall(dt);
}
function drawCourt(){
  ctx.fillStyle='#c98449';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#d7975b';ctx.fillRect(22,22,W-44,H-44);
  ctx.strokeStyle='#f5d7a5';ctx.lineWidth=4;
  ctx.strokeRect(24,24,W-48,H-48);
  ctx.beginPath();ctx.moveTo(W/2,24);ctx.lineTo(W/2,H-24);ctx.stroke();
  ctx.beginPath();ctx.arc(W/2,H/2,82,0,Math.PI*2);ctx.stroke();
  // Paint and three-point arcs.
  ctx.strokeRect(24,150,170,240);ctx.strokeRect(W-194,150,170,240);
  ctx.beginPath();ctx.arc(194,270,150,-Math.PI/2,Math.PI/2);ctx.stroke();
  ctx.beginPath();ctx.arc(W-194,270,150,Math.PI/2,Math.PI*1.5);ctx.stroke();
  ctx.beginPath();ctx.arc(24,270,58,-Math.PI/2,Math.PI/2);ctx.stroke();
  ctx.beginPath();ctx.arc(W-24,270,58,Math.PI/2,Math.PI*1.5);ctx.stroke();
  ctx.fillStyle='#f6e4bd';ctx.fillRect(15,247,10,46);ctx.fillRect(W-25,247,10,46);
  ctx.strokeStyle='#f9e7c9';ctx.lineWidth=5;ctx.beginPath();ctx.arc(33,270,18,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.beginPath();ctx.arc(W-33,270,18,Math.PI/2,Math.PI*1.5);ctx.stroke();
  ctx.fillStyle='#fff4d9';ctx.font='900 17px Barlow Condensed';ctx.textAlign='center';ctx.fillText('RETRO HOOPS',W/2,48);
}
function drawPlayer(p){
  ctx.save();ctx.translate(p.x,p.y);
  ctx.fillStyle='#39291f55';ctx.beginPath();ctx.ellipse(0,16,18,7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=p.dark;ctx.fillRect(-13,-2,26,22);
  ctx.fillStyle=p.color;ctx.fillRect(-14,-6,28,22);
  ctx.fillStyle='#e7ad83';ctx.beginPath();ctx.arc(0,-17,11,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#382b29';ctx.fillRect(-9,-26,18,5);
  ctx.fillStyle=p.dark;ctx.font='bold 10px DM Mono';ctx.textAlign='center';ctx.fillText(p.number,0,9);
  if(p===controlled&&p.side==='home'){ctx.strokeStyle='#fff4a6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-3,22,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
}
function render(){
  ctx.save();ctx.clearRect(0,0,W,H);drawCourt();
  [...home,...away].sort((a,b)=>a.y-b.y).forEach(drawPlayer);
  ctx.save();ctx.translate(ball.x,ball.y-ball.z);
  ctx.fillStyle='#6b321d';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#f6bd73';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.moveTo(0,-8);ctx.lineTo(0,8);ctx.stroke();ctx.restore();
  ctx.restore();
}
function loop(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop);}
requestAnimationFrame(loop);

document.getElementById('start-btn').addEventListener('click',()=>{
  homeScore=0;awayScore=0;elapsed=0;remaining=120;ui.home.textContent='0';ui.away.textContent='0';ui.clock.textContent='2:00';
  home.forEach((p,i)=>{p.x=homeSpots[i][0];p.y=homeSpots[i][1];});
  away.forEach((p,i)=>{p.x=awaySpots[i][0];p.y=awaySpots[i][1];});
  controlled=home[0];ball.owner=controlled;ball.flight=0;ball.x=controlled.x;ball.y=controlled.y;running=true;paused=false;
  ui.overlay.classList.add('hidden');ui.pause.classList.add('hidden');setMessage('TIP OFF!');
});
document.getElementById('pause-btn').addEventListener('click',()=>{if(!running)return;paused=true;ui.pause.classList.remove('hidden');});
document.getElementById('resume-btn').addEventListener('click',()=>{paused=false;ui.pause.classList.add('hidden');});
ui.status.textContent='READY';
