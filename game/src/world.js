// Moon Garden's world: the night garden's state and rules. The gardener walks the beds,
// sows, waters and harvests glowing night crops; fireflies pay coins when caught, shadow
// slugs eat crops unless shooed away, and each dawn the crops grow a step. Seven nights,
// from New Moon to Harvest Moon, then the moon sets.

import {
  BED, BED_DX, BED_DY, BED_X0, BED_Y0, CAN_CAPACITY, CROPS, FIELD, FIREFLY,
  GARDENER, NIGHTS, NIGHT_SECONDS, PHASES, SLUG, WELL, bedCenter,
} from './config.js';

export const EVENT_SOW = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_SLUG = 8;
export const EVENT_FIREFLY = 16;
export const EVENT_DAWN = 32;
export const EVENT_OVER = 64;
export const EVENT_WITHER = 128;
export const EVENT_BUY = 256;
export const EVENT_REFILL = 512;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    night: 1,
    nightTime: 0,
    coins: 30,
    seeds: CROPS.map((c) => c.start),
    selected: 0,
    water: CAN_CAPACITY,
    beds: [],
    gardener: { x: FIELD.width / 2, y: 430, face: 1 },
    slugs: [],
    fireflies: [],
    harvested: { total: 0, byCrop: {} },
    over: false,
    time: 0,
    workOnArrive: false,
    target: null,
    message: '',
    messageTime: 0,
  };

  function spawnFirefly() {
    return {
      x: 120 + random() * (FIELD.width - 240),
      y: 110 + random() * 460,
      phase: random() * Math.PI * 2,
      vx: (random() - 0.5) * FIREFLY.speed,
      vy: (random() - 0.5) * FIREFLY.speed,
    };
  }

  function spawnSlug() {
    const edge = Math.floor(random() * 4);
    let x;
    let y;
    if (edge === 0) { x = 60 + random() * (FIELD.width - 120); y = 80; }
    else if (edge === 1) { x = 60 + random() * (FIELD.width - 120); y = 640; }
    else if (edge === 2) { x = 60; y = 120 + random() * 480; }
    else { x = FIELD.width - 60; y = 120 + random() * 480; }
    return { x, y };
  }

  function reset() {
    state.night = 1;
    state.nightTime = 0;
    state.coins = 30;
    state.seeds = CROPS.map((c) => c.start);
    state.selected = 0;
    state.water = CAN_CAPACITY;
    state.beds = [];
    for (let row = 0; row < BED.rows; row += 1) {
      for (let col = 0; col < BED.cols; col += 1) {
        state.beds.push({ col, row, crop: null });
      }
    }
    state.gardener = { x: FIELD.width / 2, y: 430, face: 1 };
    state.slugs = [];
    state.fireflies = [];
    for (let i = 0; i < FIREFLY.count; i += 1) state.fireflies.push(spawnFirefly());
    state.harvested = { total: 0, byCrop: {} };
    state.over = false;
    state.time = 0;
    state.workOnArrive = false;
    state.target = null;
    state.message = '';
    state.messageTime = 0;
  }

  /** Stage a crop in a bed (used by the screenshot scenes): same crop objects as real sowing. */
  function stageCrop(col, row, kind, progress, watered) {
    const bed = state.beds[row * BED.cols + col];
    if (!bed) return;
    bed.crop = { kind, progress, watered: !!watered, dry: 0 };
  }

  function nearestBed(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const bed of state.beds) {
      const c = bedCenter(bed.col, bed.row);
      const d = dist(x, y, c.x, c.y);
      if (d < bestD) {
        bestD = d;
        best = bed;
      }
    }
    return { bed: best, d: bestD };
  }

  function setMessage(text) {
    state.message = text;
    state.messageTime = 2.2;
  }

  function workBed() {
    const g = state.gardener;
    // The well refills the watering can.
    if (dist(g.x, g.y, WELL.x, WELL.y) < WELL.radius + 42) {
      if (state.water >= CAN_CAPACITY) return 0;
      state.water = CAN_CAPACITY;
      setMessage('Can refilled!');
      return EVENT_REFILL;
    }
    const { bed, d } = nearestBed(g.x, g.y);
    if (!bed || d > GARDENER.interact) return 0;
    const crop = bed.crop;
    if (!crop) {
      if (state.seeds[state.selected] <= 0) {
        setMessage('No seeds — press B to buy');
        return 0;
      }
      state.seeds[state.selected] -= 1;
      bed.crop = { kind: state.selected, progress: 0, watered: false, dry: 0 };
      return EVENT_SOW;
    }
    if (crop.progress >= 1) {
      const kind = CROPS[crop.kind];
      state.coins += kind.value;
      state.harvested.total += 1;
      state.harvested.byCrop[kind.id] = (state.harvested.byCrop[kind.id] ?? 0) + 1;
      bed.crop = null;
      return EVENT_HARVEST;
    }
    if (!crop.watered) {
      if (state.water <= 0) {
        setMessage('Can is empty — visit the well');
        return 0;
      }
      state.water -= 1;
      crop.watered = true;
      return EVENT_WATER;
    }
    return 0;
  }

  function dawn() {
    for (const bed of state.beds) {
      const crop = bed.crop;
      if (!crop) continue;
      if (crop.watered) {
        crop.progress = Math.min(1, crop.progress + 0.25 / CROPS[crop.kind].nights);
        crop.watered = false;
        crop.dry = 0;
      } else {
        crop.dry += 1;
        if (crop.dry >= 2) {
          bed.crop = null;
          // A withered crop is reported by the caller through the dawn event's neighbour bit.
        }
      }
    }
    state.slugs = [];
    if (state.night >= NIGHTS) {
      state.over = true;
      return EVENT_OVER;
    }
    state.night += 1;
    state.nightTime = 0;
    const slugCount = Math.min(SLUG.maxAlive, state.night - 1);
    for (let i = 0; i < slugCount; i += 1) state.slugs.push(spawnSlug());
    return EVENT_DAWN;
  }

  /**
   * Advance the world by `dt` seconds. `cmd` is {mx, my, target, work, workOnArrive, buy,
   * select}. `attract` runs the title-screen drift (no timer, no slugs). Returns an event mask.
   */
  function step(dt, cmd, attract) {
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    let events = 0;

    // Fireflies always drift.
    for (const f of state.fireflies) {
      f.phase += dt * 1.4;
      f.x += f.vx * dt + Math.sin(f.phase) * 14 * dt;
      f.y += f.vy * dt + Math.cos(f.phase * 0.8) * 12 * dt;
      if (f.x < 90 || f.x > FIELD.width - 90) f.vx *= -1;
      if (f.y < 100 || f.y > 620) f.vy *= -1;
      f.x = Math.max(80, Math.min(FIELD.width - 80, f.x));
      f.y = Math.max(95, Math.min(625, f.y));
    }
    if (attract || state.over) return events;

    const g = state.gardener;
    if (cmd.select >= 0 && cmd.select < CROPS.length) state.selected = cmd.select;
    if (cmd.buy) {
      const kind = CROPS[state.selected];
      if (state.coins >= kind.cost) {
        state.coins -= kind.cost;
        state.seeds[state.selected] += 1;
        events |= EVENT_BUY;
      } else {
        setMessage('Not enough coins');
      }
    }
    if (cmd.workOnArrive) state.workOnArrive = true;

    // Movement: keys steer, a click target walks the gardener there.
    let mx = cmd.mx;
    let my = cmd.my;
    let walkingToTarget = false;
    if (cmd.target) {
      state.target = cmd.target;
      const dx = cmd.target.x - g.x;
      const dy = cmd.target.y - g.y;
      const d = Math.hypot(dx, dy);
      if (d < 12) {
        state.target = null;
        mx = 0;
        my = 0;
      } else {
        mx = dx / d;
        my = dy / d;
        walkingToTarget = true;
      }
    } else {
      state.target = null;
    }
    if (mx !== 0 || my !== 0) {
      // Arrow-key movement cancels a pending click-to-work; walking to a click
      // target must not cancel it, or the bed would never be worked on arrival.
      if (!walkingToTarget) state.workOnArrive = false;
      const len = Math.hypot(mx, my) || 1;
      g.x += (mx / len) * GARDENER.speed * dt;
      g.y += (my / len) * GARDENER.speed * dt;
      if (mx !== 0) g.face = mx > 0 ? 1 : -1;
      g.x = Math.max(46, Math.min(FIELD.width - 46, g.x));
      g.y = Math.max(92, Math.min(636, g.y));
    }

    // Work: now (Space) or on arrival (click).
    if (cmd.work) events |= workBed();
    if (state.workOnArrive) {
      const { bed, d } = nearestBed(g.x, g.y);
      const nearWell = dist(g.x, g.y, WELL.x, WELL.y) < WELL.radius + 42;
      if ((bed && d <= GARDENER.interact) || nearWell) {
        events |= workBed();
        state.workOnArrive = false;
      } else if (!state.target) {
        state.workOnArrive = false;
      }
    }

    // Growth: watered crops ripen over their nights.
    for (const bed of state.beds) {
      const crop = bed.crop;
      if (crop && crop.watered && crop.progress < 1) {
        crop.progress = Math.min(1, crop.progress + (dt * 1.8) / (CROPS[crop.kind].nights * NIGHT_SECONDS));
      }
    }

    // Slugs crawl toward the nearest crop and eat it; the gardener shoos them by touch.
    for (let i = state.slugs.length - 1; i >= 0; i -= 1) {
      const s = state.slugs[i];
      let targetBed = null;
      let bestD = Infinity;
      for (const bed of state.beds) {
        if (!bed.crop) continue;
        const c = bedCenter(bed.col, bed.row);
        const d = dist(s.x, s.y, c.x, c.y);
        if (d < bestD) {
          bestD = d;
          targetBed = { bed, c };
        }
      }
      if (targetBed) {
        const dx = targetBed.c.x - s.x;
        const dy = targetBed.c.y - s.y;
        const d = Math.hypot(dx, dy) || 1;
        s.x += (dx / d) * SLUG.speed * dt;
        s.y += (dy / d) * SLUG.speed * dt;
        if (bestD < 46) {
          targetBed.bed.crop = null;
          state.slugs.splice(i, 1);
          events |= EVENT_WITHER;
          continue;
        }
      }
      if (dist(s.x, s.y, g.x, g.y) < 30) {
        state.slugs.splice(i, 1);
        state.coins += SLUG.value;
        events |= EVENT_SLUG;
      }
    }

    // Fireflies pay coins when the gardener walks through one.
    for (let i = 0; i < state.fireflies.length; i += 1) {
      const f = state.fireflies[i];
      if (dist(f.x, f.y, g.x, g.y) < 28) {
        state.coins += FIREFLY.value;
        state.fireflies[i] = spawnFirefly();
        events |= EVENT_FIREFLY;
      }
    }

    // The night ends at dawn.
    state.nightTime += dt;
    if (state.nightTime >= NIGHT_SECONDS) {
      events |= dawn();
    }
    return events;
  }

  reset();
  return { state, reset, step, stageCrop, nearestBed };
}
