// Touch-first controls: left-side virtual joystick, right-side tap to pass and swipe up to shoot.
export function createControls(canvas, handlers) {
  let activeStick = null;
  let origin = { x: 0, y: 0 };
  let vector = { x: 0, y: 0 };
  let gesture = null;
  const stick = document.getElementById('stick');
  const joystick = document.getElementById('joystick');

  function updateStick(x, y) {
    const dx = x - origin.x, dy = y - origin.y;
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, 42 / length);
    vector = { x: dx / length * Math.min(1, length / 28), y: dy / length * Math.min(1, length / 28) };
    stick.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
    handlers.onMove(vector.x, vector.y);
  }
  function resetStick() {
    activeStick = null; vector = { x: 0, y: 0 };
    stick.style.transform = 'translate(0,0)';
    joystick.style.opacity = '.85';
    handlers.onMove(0, 0);
  }
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (x < rect.width * .46) {
      activeStick = e.pointerId;
      origin = { x, y };
      joystick.style.left = `${Math.max(8, Math.min(rect.width * .34, x - 48))}px`;
      joystick.style.top = `${Math.max(8, Math.min(rect.height - 108, y - 48))}px`;
      joystick.style.bottom = 'auto'; joystick.style.opacity = '1';
      updateStick(x, y);
    } else {
      gesture = { id: e.pointerId, x, y, time: performance.now() };
    }
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (e.pointerId === activeStick) updateStick(x, y);
    if (gesture && gesture.id === e.pointerId) gesture.lastY = y;
  });
  function finish(e) {
    if (e.pointerId === activeStick) resetStick();
    if (gesture && gesture.id === e.pointerId) {
      const rect = canvas.getBoundingClientRect();
      const endY = e.clientY - rect.top;
      const dy = endY - gesture.y;
      if (dy < -35) handlers.onShoot(Math.min(1, Math.max(.35, Math.abs(dy) / (rect.height * .45))));
      else handlers.onPass();
      gesture = null;
    }
  }
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  return { getVector: () => vector, reset: resetStick };
}
