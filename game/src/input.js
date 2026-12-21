// Keyboard + mouse-drag controls, mapped to roll/pitch/throttle axes.
export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = { roll: 0, pitch: 0, throttle: 0 };
  let drag = null;
  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) hooks.onKey(e.key);
    keys.add(e.key.toLowerCase());
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { drag.dx = e.clientX - drag.x; drag.dy = e.clientY - drag.y; } });
  canvas.addEventListener('pointerup', () => { drag = null; });
  function poll() {
    const left = keys.has('arrowleft') || keys.has('a'), right = keys.has('arrowright') || keys.has('d');
    const up = keys.has('arrowup') || keys.has('w'), down = keys.has('arrowdown') || keys.has('s');
    input.roll = (right ? 1 : 0) - (left ? 1 : 0);
    input.pitch = (up ? 1 : 0) - (down ? 1 : 0);
    input.throttle = (keys.has('r') || keys.has('shift') ? 1 : 0) - (keys.has('f') || keys.has('control') ? 1 : 0);
    if (drag && drag.dx !== undefined) {
      input.roll = Math.max(-1, Math.min(1, drag.dx / 130));
      input.pitch = Math.max(-1, Math.min(1, -drag.dy / 110));
    }
    return input;
  }
  return { poll };
}
