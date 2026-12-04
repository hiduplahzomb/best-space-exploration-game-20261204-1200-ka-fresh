// Keyboard + mouse: WASD/arrows thrust, mouse click steers toward the point, E mines,
// R docks, Space brakes, P pauses, Enter/Space confirms. Mouse steering wins while held.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let mouse = null; // {x, y} in world coords, set by the caller each frame via setMouseWorld
  let mouseHeld = false;
  let actions = 0;

  function key(e) {
    return e.key.toLowerCase();
  }

  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === ' ' || k === 'enter') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(key(e)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousedown', (e) => {
    mouseHeld = true;
    actions |= ACTION_CONFIRM;
    setMouseFromEvent(e);
  });
  window.addEventListener('mouseup', () => { mouseHeld = false; });
  canvas.addEventListener('mousemove', (e) => {
    if (mouseHeld) setMouseFromEvent(e);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function setMouseFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    mouse = {
      x: ((e.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((e.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  return {
    direction() {
      return {
        up: keys.has('w') || keys.has('arrowup'),
        down: keys.has('s') || keys.has('arrowdown'),
        left: keys.has('a') || keys.has('arrowleft'),
        right: keys.has('d') || keys.has('arrowright'),
        // Mouse point in logical screen space (1280x720); the caller converts it
        // to world space with the camera before the world steps.
        mouse: mouseHeld && mouse ? { x: mouse.x, y: mouse.y } : null,
        mine: keys.has('e'),
        dock: keys.has('r'),
        brake: keys.has(' '),
      };
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
  };
}
