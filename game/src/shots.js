// The screenshot scenes behind ?shot=start|play|end. Each one stages the real world and
// plays the real rules forward with an autopilot gardener (sow the best crop for the nights
// left, water thirsty beds, harvest ripe ones, shoo slugs, catch fireflies, refill at the
// well), so every frame is what a real game looks like and the same seed always gives the
// same frame.

import { BED, CROPS, GARDENER, NIGHTS, NIGHT_SECONDS, PHASES, STEP, WELL, bedCenter } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 65;
const END_LIMIT_SECONDS = NIGHTS * NIGHT_SECONDS + 30;
const SAMPLE = 1 / 30;

/** The best crop to sow with `nightsLeft` nights remaining. */
function pickCrop(nightsLeft) {
  if (nightsLeft >= 3) return 3; // Lunar Pumpkin, the richest, needs 3 nights.
  if (nightsLeft >= 2) return 1; // Moonflower.
  return 0; // Glowberry ripens in a single night.
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The autopilot's command for this step: move toward a goal and work it when close. */
function autopilot(state) {
  const g = state.gardener;
  const nightsLeft = NIGHTS - state.night + 1;
  const cmd = { mx: 0, my: 0, target: null, work: false, workOnArrive: false, buy: false, select: -1 };

  function goTo(x, y, work) {
    const d = dist(g.x, g.y, x, y);
    if (d < 62) {
      cmd.work = !!work;
      return true;
    }
    cmd.mx = (x - g.x) / d;
    cmd.my = (y - g.y) / d;
    return false;
  }

  // 1. A slug on a crop bed: chase it and shoo it away by touch.
  for (const s of state.slugs) {
    if (dist(g.x, g.y, s.x, s.y) < 420) {
      goTo(s.x, s.y, false);
      return cmd;
    }
  }
  // 2. A ripe bed: harvest it.
  for (const bed of state.beds) {
    if (bed.crop && bed.crop.progress >= 1) {
      const c = bedCenter(bed.col, bed.row);
      goTo(c.x, c.y, true);
      return cmd;
    }
  }
  // 3. A thirsty growing bed, if the can has water: water it.
  if (state.water > 0) {
    for (const bed of state.beds) {
      if (bed.crop && bed.crop.progress < 1 && !bed.crop.watered) {
        const c = bedCenter(bed.col, bed.row);
        goTo(c.x, c.y, true);
        return cmd;
      }
    }
  }
  // 4. The can is empty and something thirsty waits: refill at the well.
  const thirsty = state.beds.some((b) => b.crop && b.crop.progress < 1 && !b.crop.watered);
  if (state.water === 0 && thirsty) {
    goTo(WELL.x, WELL.y, true);
    return cmd;
  }
  // 5. An empty bed: sow the best crop for the nights left.
  for (const bed of state.beds) {
    if (!bed.crop) {
      const kind = pickCrop(nightsLeft);
      if (state.seeds[kind] <= 0) {
        if (state.coins >= CROPS[kind].cost) {
          cmd.select = kind;
          cmd.buy = true;
          return cmd;
        }
        // Fall back to whatever seed is in hand.
        const owned = state.seeds.findIndex((n) => n > 0);
        if (owned < 0) break;
        cmd.select = owned;
      } else {
        cmd.select = kind;
      }
      const c = bedCenter(bed.col, bed.row);
      goTo(c.x, c.y, true);
      return cmd;
    }
  }
  // 6. Nothing to tend: chase the nearest firefly.
  let bestF = null;
  let bestD = Infinity;
  for (const f of state.fireflies) {
    const d = dist(g.x, g.y, f.x, f.y);
    if (d < bestD) {
      bestD = d;
      bestF = f;
    }
  }
  if (bestF) goTo(bestF.x, bestF.y, false);
  return cmd;
}

/** Stage the title scene: a few beds already growing at different stages under the moon. */
function stageStart(world) {
  const s = world.state;
  world.stageCrop(0, 0, 0, 0.55, true); // Glowberry, sprouting.
  world.stageCrop(1, 0, 1, 0.85, true); // Moonflower, budding.
  world.stageCrop(2, 0, 2, 0.4, false); // Star Mint, sprouting.
  world.stageCrop(3, 0, 3, 0.15, true); // Lunar Pumpkin, just sown.
  world.stageCrop(0, 1, 1, 1, true); // Moonflower, ripe and glowing.
  world.stageCrop(2, 1, 0, 1, false); // Glowberry, ripe.
  world.stageCrop(1, 2, 2, 0.7, true); // Star Mint, budding.
  s.gardener.x = 640;
  s.gardener.y = 400;
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { mx: 0, my: 0, target: null, work: false, workOnArrive: false, buy: false, select: -1 }, true);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    stageStart(world);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.state.over) break;
    world.step(STEP, autopilot(world.state), false);
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.coins };
}
