// Keyboard and pointer input. Held keys give a movement vector; one-shot presses (work a
// bed, buy a seed, select a seed, start, pause, mute) are queued as flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice. Clicking
// sets a walk target; clicking a bed also works it when the gardener arrives.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_WORK = 8;
export const ACTION_BUY = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const BUY = new Set(['KeyB']);
const SEED_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let select = -1;
  let target = null; // {x, y} in canvas pixels, or null

  function keyDir(code, value) {
    if (UP.has(code)) up = value;
    else if (DOWN.has(code)) down = value;
    else if (LEFT.has(code)) left = value;
    else if (RIGHT.has(code)) right = value;
    else return false;
    return true;
  }

  window.addEventListener('keydown', (event) => {
    if (keyDir(event.code, true)) {
      target = null;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_WORK;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (BUY.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BUY;
    } else if (event.code in SEED_KEYS) {
      select = SEED_KEYS[event.code];
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    keyDir(event.code, false);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    target = { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
    actions |= ACTION_WORK;
  });

  return {
    /** Movement vector {mx, my} in -1..1, the walk target, and one-shot actions. */
    command() {
      const mx = (right ? 1 : 0) - (left ? 1 : 0);
      const my = (down ? 1 : 0) - (up ? 1 : 0);
      return { mx, my, target, actions, select };
    },
    /** The one-shot presses since the last call, as ACTION_* flags; also clears the seed key. */
    takeActions() {
      const taken = actions;
      actions = 0;
      const takenSelect = select;
      select = -1;
      return { actions: taken, select: takenSelect };
    },
    clearTarget() {
      target = null;
    },
  };
}
