// Boot and the one loop: input is read once per frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the garden's random pattern. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for
// a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_DAWN, EVENT_FIREFLY, EVENT_HARVEST, EVENT_OVER, EVENT_REFILL, EVENT_SLUG, EVENT_SOW, EVENT_WATER, EVENT_WITHER } from './world.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_WORK, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

/** A command with no input: the world idles. */
const IDLE_CMD = { mx: 0, my: 0, target: null, work: false, workOnArrive: false, buy: false, select: -1 };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function soundFor(events) {
  if (events & EVENT_HARVEST) sound.play('harvest');
  else if (events & EVENT_FIREFLY) sound.play('firefly');
  else if (events & EVENT_SLUG) sound.play('slug');
  else if (events & EVENT_SOW) sound.play('sow');
  else if (events & EVENT_WATER) sound.play('water');
  else if (events & EVENT_BUY) sound.play('buy');
  else if (events & EVENT_REFILL) sound.play('refill');
  else if (events & EVENT_DAWN) sound.play('dawn');
  else if (events & EVENT_OVER) sound.play('over');
  else if (events & EVENT_WITHER) sound.play('slug');
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let pendingWorkOnArrive = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    pendingWorkOnArrive = false;
    screen = SCREEN_PLAY;
    sound.unlock();
    announce('Playing. Seven nights, from New Moon to Harvest Moon.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    soundFor(EVENT_OVER);
    announce(`The moon sets. ${world.state.coins} coins, ${world.state.harvested.total} crops harvested. Best ${best}.`);
  }

  // Read this frame's input once; screen changes (start, pause) happen here and return null.
  function handleActions() {
    const { actions, select } = input.takeActions();
    const cmd = input.command();
    if (actions & ACTION_MUTE) {
      sound.setMuted(!sound.isMuted());
      announce(sound.isMuted() ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return null;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return null;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return null;
    }
    if (screen !== SCREEN_PLAY) return null;
    // A click sets a walk target and works the bed on arrival; Space works it now.
    if (actions & ACTION_WORK) {
      pendingWorkOnArrive = !!cmd.target;
    }
    return { actions, select, cmd };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const taken = handleActions();
    let worldCmd = null;
    if (screen === SCREEN_PLAY && taken) {
      const { actions, select, cmd } = taken;
      worldCmd = {
        mx: cmd.mx,
        my: cmd.my,
        target: cmd.target,
        work: !!(actions & ACTION_WORK) && !cmd.target,
        workOnArrive: pendingWorkOnArrive,
        buy: !!(actions & ACTION_BUY),
        select,
      };
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        if (screen === SCREEN_TITLE) {
          world.step(STEP, IDLE_CMD, true);
        } else {
          const cmd = worldCmd || IDLE_CMD;
          const hadTarget = !!cmd.target;
          const events = world.step(STEP, cmd, false);
          // One-shot flags are consumed by the first step of the frame.
          if (worldCmd) {
            worldCmd.work = false;
            worldCmd.buy = false;
            worldCmd.select = -1;
          }
          if (hadTarget && world.state.target === null) input.clearTarget();
          if (world.state.target === null) pendingWorkOnArrive = false;
          if (!world.state.workOnArrive) pendingWorkOnArrive = false;
          soundFor(events);
          if (events & EVENT_OVER) endGame();
          else if (events & EVENT_HARVEST) announce(`Harvested! ${world.state.coins} coins.`);
          else if (events & EVENT_DAWN) announce(`Dawn — night ${world.state.night} of 7.`);
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the night run on unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Moon Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
