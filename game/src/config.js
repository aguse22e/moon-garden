// Moon Garden — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of play in one night; after 7 nights the moon sets and the game ends. */
export const NIGHT_SECONDS = 45;
export const NIGHTS = 7;

/** The gardener's walk speed, in pixels per second. */
export const GARDENER = { speed: 270, radius: 20, interact: 95 };

/** The well refills the watering can; the can holds this many waterings. */
export const WELL = { x: 56, y: 330, radius: 34 };
export const CAN_CAPACITY = 6;

/** Beds: 4 columns x 3 rows of soil. */
export const BED = { cols: 4, rows: 3, w: 240, h: 130 };
export const BED_X0 = 100;
export const BED_Y0 = 110;
export const BED_DX = 280;
export const BED_DY = 160;

export function bedCenter(col, row) {
  return { x: BED_X0 + BED.w / 2 + col * BED_DX, y: BED_Y0 + BED.h / 2 + row * BED_DY };
}

/** Crops of the night garden: nights to ripen, seed cost, harvest value, starting seeds. */
export const CROPS = [
  { id: 'glowberry', name: 'Glowberry', color: '#ffd94d', glow: '#ffea8a', nights: 1, cost: 3, value: 12, start: 4, key: '1' },
  { id: 'moonflower', name: 'Moonflower', color: '#c9b8ff', glow: '#e6dcff', nights: 2, cost: 5, value: 25, start: 3, key: '2' },
  { id: 'starmint', name: 'Star Mint', color: '#7dffc9', glow: '#b8ffe0', nights: 2, cost: 4, value: 22, start: 3, key: '3' },
  { id: 'pumpkin', name: 'Lunar Pumpkin', color: '#ff9d5c', glow: '#ffc79b', nights: 3, cost: 8, value: 45, start: 2, key: '4' },
];

/** Moon phases across the 7 nights: illumination 0..1 and the name shown on the calendar. */
export const PHASES = [
  { illum: 0.08, name: 'New Moon' },
  { illum: 0.28, name: 'Crescent' },
  { illum: 0.5, name: 'Quarter' },
  { illum: 0.72, name: 'Gibbous' },
  { illum: 0.92, name: 'Gibbous' },
  { illum: 1.0, name: 'Full Moon' },
  { illum: 1.0, name: 'Harvest Moon' },
];

export const FIREFLY = { count: 6, value: 5, speed: 26 };
export const SLUG = { speed: 20, value: 2, startNight: 2, maxAlive: 3 };

export const PALETTE = {
  skyTop: '#0b0e2e',
  skyMid: '#1a2050',
  skyLow: '#2c2a5e',
  ground: '#1d2b1e',
  grass: '#24402a',
  soil: '#3a2a1e',
  soilWet: '#2e2118',
  bedEdge: '#57402c',
  moon: '#f5efc9',
  moonGlow: '#fff8d0',
  panel: 'rgba(10, 12, 34, 0.78)',
  panelEdge: '#4a4f8f',
  text: '#f2f0ff',
  muted: '#a9a8d6',
  gold: '#ffd94d',
  gardener: '#ff8fb3',
  hat: '#7a5cff',
  can: '#9fb4c7',
  slug: '#5a3d7a',
  well: '#8a8f9e',
  water: '#4fc3f7',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'moon-garden.best';
