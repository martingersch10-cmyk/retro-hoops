// Mobile controls: configurable joystick and grouped action buttons.
export function createControls(canvas, handlers) {
  let activeStick = null;
  let origin = { x: 0, y: 0 };
  let vector = { x: 0, y: 0 };
  const stick = document.getElementById('stick');
  const joystick = document.getElementById('joystick');
  const wrap = canvas.parentElement;

  function updateStick(x, y) {
    const dx = x - origin.x, dy = y - origin.y;
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, 42 / length);
    vector = { x: dx / length * Math.min(1, length / 28), y: dy / length * Math.min(1, length / 28) };
    stick.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
    handlers.onMove(vector.x, vector.y);
  }
  function resetStick() {
    activeStick = null;
    vector = { x: 0, y: 0 };
    stick.style.transition = 'transform 130ms ease-out';
    stick.style.transform = 'translate(0,0)';
    joystick.style.opacity = '.85';
    handlers.onMove(0, 0);
  }
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const stickRect = joystick.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    // Touches begin near the configured fixed joystick base on either side.
    const fixedOrigin = {
      x: stickRect.left + stickRect.width / 2 - rect.left,
      y: stickRect.top + stickRect.height / 2 - rect.top
    };
    const onRight = joystick.dataset.side === 'right';
    if ((!onRight && x >= rect.width * .54) || (onRight && x <= rect.width * .46) || Math.hypot(x - fixedOrigin.x, y - fixedOrigin.y) > 76) return;
    activeStick = e.pointerId;
    origin = fixedOrigin;
    stick.style.transition = 'none';
    joystick.style.opacity = '.85';
    updateStick(x, y);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== activeStick) return;
    const rect = canvas.getBoundingClientRect();
    updateStick(e.clientX - rect.left, e.clientY - rect.top);
  });
  canvas.addEventListener('pointerup', e => { if (e.pointerId === activeStick) resetStick(); });
  canvas.addEventListener('pointercancel', e => { if (e.pointerId === activeStick) resetStick(); });

  const actions = document.createElement('div');
  actions.className = 'game-actions';
  actions.style.display = 'none';
  actions.setAttribute('aria-label', 'Game actions');
  const pass = document.createElement('button');
  pass.type = 'button'; pass.className = 'game-action pass-action';
  pass.innerHTML = '<span class="action-icon">↗</span><span>PASS</span>';
  pass.setAttribute('aria-label', 'Pass the ball');
  let passGesture=null;
  pass.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(pass.classList.contains('steal-action')){handlers.onPass();return;}passGesture={id:e.pointerId,x:e.clientX,y:e.clientY,jumpPass:shotStart!==null&&performance.now()-shotStart>=150};pass.setPointerCapture(e.pointerId);});
  pass.addEventListener('pointerup',e=>{if(!passGesture||passGesture.id!==e.pointerId)return;const dx=e.clientX-passGesture.x,dy=e.clientY-passGesture.y,jumpPass=passGesture.jumpPass||(shotStart!==null&&performance.now()-shotStart>=150);passGesture=null;if(pass.classList.contains('steal-action'))return;if(shotStart!==null)clearShot();handlers.onPass(Math.abs(dy)>Math.max(18,Math.abs(dx))?(dy<0?'lob':'bounce'):'chest',jumpPass);});
  pass.addEventListener('pointercancel',()=>passGesture=null);pass.addEventListener('lostpointercapture',()=>passGesture=null);
  const shoot = document.createElement('button');
  shoot.type = 'button'; shoot.className = 'game-action shoot-action';
  shoot.innerHTML = '<span class="action-icon">●</span><span>SHOOT</span>';
  shoot.setAttribute('aria-label', 'Shoot the ball');
  const meter=document.createElement('div');meter.style.cssText='display:none;position:absolute;bottom:100%;right:0;width:150px;height:12px;background:#475569;border:2px solid white;pointer-events:none';const zone=document.createElement('div'),needle=document.createElement('div');zone.style.cssText='position:absolute;height:100%;background:#22c55e';needle.style.cssText='position:absolute;height:100%;width:3px;background:white';meter.append(zone,needle);actions.append(meter);let shotStart=null,shotRAF,shotPointer=null,shotDuration=1000;const position=()=>Math.min(1,(performance.now()-shotStart)/shotDuration);function clearShot(){cancelAnimationFrame(shotRAF);shotStart=null;shotPointer=null;meter.style.display='none';}function tick(){if(shotStart===null)return;if(handlers.canStartShot&&!handlers.canStartShot()){clearShot();return;}const w=handlers.onShotWindow?.()||.2;zone.style.left=(50-w*50)+'%';zone.style.width=w*100+'%';needle.style.left=position()*100+'%';shotRAF=requestAnimationFrame(tick);}shoot.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(shoot.classList.contains('block-action')||(handlers.canStartShot&&!handlers.canStartShot())){clearShot();handlers.onShoot(.72);return;}clearShot();shotStart=performance.now();shotDuration=Math.max(600,Math.min(1500,handlers.onShotDuration?.()||1000));shotPointer=e.pointerId;shoot.setPointerCapture(e.pointerId);meter.style.display='block';tick();});shoot.addEventListener('pointerup',e=>{if(shotStart===null||e.pointerId!==shotPointer)return;const duration=performance.now()-shotStart,p=position();clearShot();if(passGesture&&duration>=150){passGesture.jumpPass=true;return;}if(!handlers.canStartShot||handlers.canStartShot()){if(duration<150)handlers.onPumpFake?.();else handlers.onShoot(p);}});shoot.addEventListener('pointercancel',clearShot);
  const dribblePad=document.createElement('button');dribblePad.type='button';dribblePad.className='game-action';dribblePad.style.cssText='background:#34536b;width:58px;height:58px;touch-action:none';dribblePad.textContent='DRIBBLE';dribblePad.setAttribute('aria-label','Swipe sideways for crossover, up for spin, down for stepback');let gesture=null;dribblePad.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();gesture={id:e.pointerId,x:e.clientX,y:e.clientY};dribblePad.setPointerCapture(e.pointerId);});dribblePad.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.hypot(dx,dy)<18)return;handlers.onDribbleMove?.(Math.abs(dx)>Math.abs(dy)?'crossover':dy<0?'spin':'stepback');});dribblePad.addEventListener('pointercancel',()=>gesture=null);
  const switchButton = document.createElement('button');
  switchButton.type = 'button'; switchButton.className = 'game-action switch-action';
  switchButton.innerHTML = '<span class="action-icon">⇄</span><span>SWITCH</span>';
  switchButton.setAttribute('aria-label', 'Switch to the defender nearest the ball');
  switchButton.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (handlers.onSwitch) handlers.onSwitch(); });
  dribblePad.dataset.control='dribble';shoot.dataset.control='shoot';pass.dataset.control='pass';switchButton.dataset.control='switch';actions.append(dribblePad,shoot, pass, switchButton);
  function setInboundMode(active) {dribblePad.style.display=active||shoot.classList.contains('block-action')?'none':'flex';
    if(active)clearShot();
    shoot.style.display = active ? 'none' : 'flex';
    switchButton.style.display = active ? 'none' : (pass.classList.contains('steal-action') ? 'flex' : 'none');
  }
  function setActionMode(defense) {dribblePad.style.display=defense?'none':'flex';if(defense){clearShot();passGesture=null;}
    switchButton.style.display = defense ? 'flex' : 'none';
    pass.innerHTML = defense ? '<span class="action-icon">✋</span><span>STEAL</span>' : '<span class="action-icon">↗</span><span>PASS</span>';
    pass.setAttribute('aria-label', defense ? 'Attempt to steal the ball' : 'Pass the ball');
    shoot.innerHTML = defense ? '<span class="action-icon">▰</span><span>BLOCK</span>' : '<span class="action-icon">●</span><span>SHOOT</span>';
    shoot.setAttribute('aria-label', defense ? 'Attempt to block the opponent shot' : 'Shoot the ball');
    pass.classList.toggle('steal-action', defense);
    shoot.classList.toggle('block-action', defense);
  }

  wrap.appendChild(actions);
  function setLayout(joystickSide='left', actionSide='right') {
    joystick.dataset.side = joystickSide === 'right' ? 'right' : 'left';
    joystick.style.left = joystick.dataset.side === 'right' ? 'auto' : '18px';
    joystick.style.right = joystick.dataset.side === 'right' ? '18px' : 'auto';
    joystick.style.bottom = joystick.dataset.side === actionSide ? '112px' : '17px';
    actions.style.left = actionSide === 'left' ? '16px' : 'auto';
    actions.style.right = actionSide === 'right' ? '16px' : 'auto';
  }
  function setButtonPositions(positions={}){
    for(const btn of [dribblePad,shoot,pass,switchButton]){
      const p=positions?.[btn.dataset.control];
      if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
        btn.style.setProperty('position','fixed');btn.style.setProperty('left',Math.max(5,Math.min(95,p.x))+'vw');btn.style.setProperty('top',Math.max(10,Math.min(90,p.y))+'dvh');btn.style.setProperty('translate','-50% -50%');btn.style.setProperty('margin','0');btn.style.setProperty('z-index','8');
      }else for(const k of ['position','left','top','translate','margin','z-index'])btn.style.removeProperty(k);
    }
    const p=positions?.shoot;
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){meter.style.position='fixed';meter.style.left=Math.max(2,Math.min(75,p.x-10))+'vw';meter.style.top=Math.max(0,p.y-14)+'dvh';meter.style.right='auto';meter.style.bottom='auto';}
    else{meter.style.position='absolute';meter.style.left='auto';meter.style.top='auto';meter.style.right='0';meter.style.bottom='100%';}
  }
  try { const saved=JSON.parse(localStorage.getItem('retro-hoops-settings-v1')||'{}'); setLayout(saved.joystickSide,saved.actionSide);setButtonPositions(saved.buttonPositions); } catch(e) { setLayout(); }

  const style = document.createElement('style');
  style.textContent = `
    .game-actions{position:absolute;right:16px;bottom:16px;z-index:6;display:flex;gap:12px;align-items:flex-end;pointer-events:auto}
    .game-action{width:76px;height:76px;border-radius:50%;border:3px solid #fff1ce;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:#fff8e8;font:900 12px 'Barlow Condensed',Arial,sans-serif;letter-spacing:1px;text-shadow:0 2px 2px #0008;box-shadow:0 5px 0 #0005, inset 0 2px 5px #ffffff55;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
    .pass-action{background:linear-gradient(145deg,#367c8a,#174451)}
    .shoot-action{width:88px;height:88px;background:linear-gradient(145deg,#ffb34c,#d75c24);font-size:14px}
    .steal-action{background:linear-gradient(145deg,#438b62,#20543b)}
    .block-action{background:linear-gradient(145deg,#7b72b8,#433b78)}
    .switch-action{width:68px;height:68px;background:linear-gradient(145deg,#b27c43,#76502a);font-size:11px}
    .game-action:active{transform:translateY(3px);box-shadow:0 2px 0 #0005,inset 0 2px 5px #ffffff55}
    .action-icon{font:900 23px Arial,sans-serif;line-height:24px}
    @media(max-width:600px){.game-actions{right:8px;bottom:10px;gap:5px}.game-action{width:56px;height:56px;font-size:9px}.shoot-action{width:68px;height:68px;font-size:11px}.switch-action{width:54px;height:54px;font-size:9px}}
    @media(orientation:portrait){.game-actions{right:6px;bottom:8px;gap:4px}.game-action{width:52px;height:52px}.shoot-action{width:64px;height:64px}.switch-action{width:50px;height:50px}}
    @media(orientation:landscape) and (max-height:600px){.joystick{left:calc(max(10px,env(safe-area-inset-left)) + 38px)!important;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 38px)!important}.joystick[data-side=right]{left:auto!important;right:calc(max(10px,env(safe-area-inset-right)) + 38px)!important}.game-actions{bottom:9px!important;gap:6px!important}.game-action{width:clamp(52px,13dvh,68px)!important;height:clamp(52px,13dvh,68px)!important;font-size:9px!important}.shoot-action{width:clamp(58px,15dvh,76px)!important;height:clamp(58px,15dvh,76px)!important}.switch-action{width:clamp(48px,12dvh,62px)!important;height:clamp(48px,12dvh,62px)!important}.joystick{bottom:9px!important;width:clamp(64px,16dvh,84px)!important;height:clamp(64px,16dvh,84px)!important}}
  `;
  document.head.appendChild(style);
  return { getVector: () => vector, reset: resetStick, setLayout, setButtonPositions, setActionsVisible: visible => { if(!visible){clearShot();passGesture=null;}actions.style.display = visible ? 'flex' : 'none'; }, setActionMode, setInboundMode };
}
