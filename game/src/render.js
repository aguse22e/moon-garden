// Moon Garden's renderer: a moonlit night garden on one canvas. Every frame paints the sky,
// the moon and its phases, twinkling stars, drifting fireflies, the beds with their crops at
// each growth stage, the gardener with the watering can in hand, and the HUD: the moon-phase
// calendar, coins, night progress, seed and harvest inventory, and the water in the can.

import { BED, CROPS, FIELD, FONT, GARDENER, NIGHTS, NIGHT_SECONDS, PALETTE, PHASES, WELL, bedCenter } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const STARS = [];
for (let i = 0; i < 110; i += 1) {
  const h = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const frac = h - Math.floor(h);
  const h2 = Math.sin(i * 269.5 + 183.3) * 28001.8384;
  const frac2 = h2 - Math.floor(h2);
  STARS.push({ x: 20 + frac * 1240, y: 8 + frac2 * 560, r: 0.7 + frac2 * 1.6, p: frac * Math.PI * 2 });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function moonIcon(ctx, x, y, r, illum) {
  ctx.save();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (illum < 0.98) {
    ctx.fillStyle = '#10132e';
    ctx.beginPath();
    ctx.arc(x - r * (1.15 - illum), y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    // The dark side is the sky, so the lit crescent keeps its glow.
    ctx.fillStyle = 'rgba(245, 239, 201, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrop(ctx, kind, stage, cx, cy, time) {
  const crop = CROPS[kind];
  const glow = stage === 3;
  ctx.save();
  if (glow) {
    ctx.shadowColor = crop.glow;
    ctx.shadowBlur = 18 + Math.sin(time * 3 + kind * 2) * 5;
  }
  if (stage === 0) {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(cx - 6, cy + 4, 3, 0, Math.PI * 2);
    ctx.arc(cx + 5, cy + 2, 3, 0, Math.PI * 2);
    ctx.arc(cx, cy + 7, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = '#5fbf6a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.quadraticCurveTo(cx - 3, cy, cx - 9, cy - 6);
    ctx.moveTo(cx, cy + 10);
    ctx.quadraticCurveTo(cx + 3, cy, cx + 9, cy - 6);
    ctx.stroke();
    ctx.fillStyle = '#7ddc8a';
    ctx.beginPath();
    ctx.ellipse(cx - 9, cy - 7, 6, 3.5, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, cy - 7, 6, 3.5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    ctx.strokeStyle = '#4da85a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx - 2, cy - 2, cx, cy - 16);
    ctx.stroke();
    ctx.fillStyle = '#5fbf6a';
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy + 2, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy + 2, 8, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 0) {
    // Glowberry: a cluster of golden berries.
    ctx.strokeStyle = '#4da85a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.quadraticCurveTo(cx, cy - 4, cx, cy - 14);
    ctx.stroke();
    ctx.fillStyle = crop.color;
    for (const [ox, oy, r] of [[-10, -14, 7], [10, -16, 7], [0, -26, 8], [-4, -6, 6], [8, -6, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 16, 2.5, 0, Math.PI * 2);
    ctx.arc(cx - 2, cy - 28, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 1) {
    // Moonflower: five lavender petals around a bright heart.
    ctx.strokeStyle = '#4da85a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 12);
    ctx.lineTo(cx, cy - 6);
    ctx.stroke();
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 11, cy - 12 + Math.sin(a) * 11, 8, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 2) {
    // Star Mint: a star of mint leaves.
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 10, cy - 6 + Math.sin(a) * 10, 9, 4.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#eafff3';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Lunar Pumpkin: a round orange pumpkin with ridges.
    ctx.strokeStyle = '#c96a2e';
    ctx.lineWidth = 2;
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 18);
    ctx.quadraticCurveTo(cx - 10, cy - 4, cx - 8, cy + 10);
    ctx.moveTo(cx + 8, cy - 18);
    ctx.quadraticCurveTo(cx + 10, cy - 4, cx + 8, cy + 10);
    ctx.stroke();
    ctx.strokeStyle = '#4da85a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.quadraticCurveTo(cx + 2, cy - 26, cx + 8, cy - 28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGardener(ctx, state, time) {
  const g = state.gardener;
  const bob = Math.sin(time * 2.2) * 1.5;
  const x = g.x;
  const y = g.y + bob * 0.4;
  ctx.save();
  // Warm lantern glow around the gardener.
  const glow = ctx.createRadialGradient(x, y, 6, x, y, 90);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.20)');
  glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 90, 0, Math.PI * 2);
  ctx.fill();
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 24, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = PALETTE.gardener;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 22);
  ctx.quadraticCurveTo(x - 15, y + 2, x, y - 2);
  ctx.quadraticCurveTo(x + 15, y + 2, x + 13, y + 22);
  ctx.closePath();
  ctx.fill();
  // Head.
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(x, y - 12, 11, 0, Math.PI * 2);
  ctx.fill();
  // Wide-brimmed hat.
  ctx.fillStyle = PALETTE.hat;
  ctx.beginPath();
  ctx.ellipse(x, y - 18, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 9, y - 18);
  ctx.quadraticCurveTo(x - 4, y - 34, x + 2, y - 33);
  ctx.quadraticCurveTo(x + 8, y - 30, x + 9, y - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(x - 9, y - 21, 18, 3);
  // The watering can, held out to the facing side.
  const dir = g.face >= 0 ? 1 : -1;
  const canX = x + dir * 22;
  const canY = y + 6;
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(dir * 0.12);
  ctx.fillStyle = PALETTE.can;
  roundRect(ctx, -11, -8, 20, 14, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.can;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(dir * 9, -2);
  ctx.lineTo(dir * 20, 4);
  ctx.stroke();
  ctx.fillStyle = '#7e93a8';
  ctx.beginPath();
  ctx.arc(dir * 21, 5, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7e93a8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-13, -1, 6, Math.PI * 0.6, Math.PI * 1.6);
  ctx.stroke();
  // A droplet falling from the spout.
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.arc(dir * 23, 12 + Math.sin(time * 4) * 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawSky(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const s of STARS) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 0.9 + s.p));
      ctx.fillStyle = `rgba(255, 255, 240, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // The big moon, in the clear sky at the garden's top-left, glowing by its phase.
    const phase = PHASES[state.night - 1];
    const mx = 52;
    const my = 122;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 88);
    halo.addColorStop(0, 'rgba(255, 248, 208, 0.32)');
    halo.addColorStop(1, 'rgba(255, 248, 208, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.shadowColor = PALETTE.moonGlow;
    ctx.shadowBlur = 22;
    moonIcon(ctx, mx, my, 38, phase.illum);
    ctx.restore();
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, 84, FIELD.width, FIELD.height - 84);
    // Soft grass tufts.
    ctx.fillStyle = PALETTE.grass;
    for (let i = 0; i < 40; i += 1) {
      const h = Math.sin(i * 57.3 + 12.9) * 43758.5453;
      const f = h - Math.floor(h);
      const x = 30 + f * 1220;
      const y = 100 + ((i * 37) % 520);
      ctx.beginPath();
      ctx.ellipse(x, y, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The well, bottom left of the garden.
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(WELL.x, WELL.y + 26, 40, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.well;
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, WELL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f7482';
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, WELL.radius - 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(WELL.x, WELL.y, WELL.radius - 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(WELL.x - 8, WELL.y - 8, 8, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('WELL', WELL.x, WELL.y + 52);
    ctx.restore();
  }

  function drawBeds(state) {
    for (const bed of state.beds) {
      const c = bedCenter(bed.col, bed.row);
      const crop = bed.crop;
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      roundRect(ctx, c.x - BED.w / 2 + 4, c.y - BED.h / 2 + 6, BED.w, BED.h, 16);
      ctx.fill();
      ctx.fillStyle = crop && crop.watered ? PALETTE.soilWet : PALETTE.soil;
      roundRect(ctx, c.x - BED.w / 2, c.y - BED.h / 2, BED.w, BED.h, 16);
      ctx.fill();
      ctx.strokeStyle = PALETTE.bedEdge;
      ctx.lineWidth = 4;
      ctx.stroke();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const fy = c.y - 34 + i * 34;
        ctx.beginPath();
        ctx.moveTo(c.x - BED.w / 2 + 18, fy);
        ctx.lineTo(c.x + BED.w / 2 - 18, fy);
        ctx.stroke();
      }
      if (crop) {
        const stage = crop.progress >= 1 ? 3 : Math.min(3, Math.floor(crop.progress * 4));
        drawCrop(ctx, crop.kind, stage, c.x, c.y + 8, state.time);
        if (crop.watered) {
          ctx.fillStyle = PALETTE.water;
          for (const [ox, oy] of [[-80, -40], [80, -44], [-70, 44], [76, 40]]) {
            ctx.beginPath();
            ctx.arc(c.x + ox, c.y + oy, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (crop.dry >= 1 && crop.progress < 1) {
          ctx.fillStyle = '#ffb84d';
          ctx.font = 'bold 22px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('!', c.x + BED.w / 2 - 16, c.y - BED.h / 2 + 26);
        }
        if (crop.progress >= 1) {
          ctx.fillStyle = '#fff3b0';
          ctx.font = 'bold 15px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('RIPE!', c.x, c.y - BED.h / 2 + 22);
        }
      }
      ctx.restore();
    }
  }

  function drawSlugs(state) {
    for (const s of state.slugs) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.beginPath();
      ctx.ellipse(s.x, s.y + 10, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.slug;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5fb0';
      ctx.beginPath();
      ctx.arc(s.x - 6, s.y - 10, 2.5, 0, Math.PI * 2);
      ctx.arc(s.x + 6, s.y - 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(s.x - 6, s.y - 11, 1.2, 0, Math.PI * 2);
      ctx.arc(s.x + 6, s.y - 11, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFireflies(state) {
    for (const f of state.fireflies) {
      const tw = 0.5 + 0.5 * Math.sin(f.phase * 2);
      ctx.save();
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, 12);
      g.addColorStop(0, `rgba(255, 240, 140, ${0.85 * tw})`);
      g.addColorStop(1, 'rgba(255, 240, 140, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawTopHud(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 0, 0, FIELD.width, 64, 0);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 64);
    ctx.lineTo(FIELD.width, 64);
    ctx.stroke();
    // Night + moon-phase calendar.
    const phase = PHASES[state.night - 1];
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`NIGHT ${state.night} / ${NIGHTS}`, 16, 27);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText(phase.name, 16, 49);
    for (let i = 0; i < NIGHTS; i += 1) {
      const x = 168 + i * 36;
      const y = 32;
      if (i === state.night - 1) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.stroke();
      }
      moonIcon(ctx, x, y, 11, PHASES[i].illum);
      if (i < state.night - 1) {
        ctx.fillStyle = '#7dffc9';
        ctx.font = 'bold 13px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('✓', x, y + 22);
      }
    }
    // Coins, big and centred.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(560, 32, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('$', 560, 38);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 28px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(String(state.coins), 584, 41);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    ctx.fillText('coins', 584, 58);
    // Night progress: the moon's path to dawn.
    const left = Math.max(0, NIGHT_SECONDS - state.nightTime);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`Dawn in ${Math.ceil(left)}s`, 1264, 26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRect(ctx, 1000, 36, 264, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#c9b8ff';
    roundRect(ctx, 1000, 36, 264 * (state.nightTime / NIGHT_SECONDS), 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1000 + 264 * (state.nightTime / NIGHT_SECONDS), 41, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBottomHud(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 648, FIELD.width, 72);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 648);
    ctx.lineTo(FIELD.width, 648);
    ctx.stroke();
    // Seed inventory: four chips.
    let x = 16;
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const selected = state.selected === i;
      ctx.fillStyle = selected ? 'rgba(255, 217, 77, 0.22)' : 'rgba(255, 255, 255, 0.06)';
      roundRect(ctx, x, 658, 196, 52, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.stroke();
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(x + 20, 684, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.key} ${crop.name}`, x + 34, 679);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '13px ' + FONT;
      const have = state.seeds[i];
      ctx.fillText(have > 0 ? `x${have} seeds` : `B buy $${crop.cost}`, x + 34, 698);
      x += 206;
    }
    // Harvest tally + water.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 17px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText(`Harvested: ${state.harvested.total}`, 1264, 676);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '13px ' + FONT;
    const parts = CROPS.filter((c) => (state.harvested.byCrop[c.id] ?? 0) > 0)
      .map((c) => `${state.harvested.byCrop[c.id]} ${c.name}`);
    ctx.fillText(parts.length > 0 ? parts.join(' · ') : 'nothing yet — sow a seed!', 1264, 697);
    // Water in the can: droplet pips.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('CAN', 852, 676);
    for (let i = 0; i < 6; i += 1) {
      ctx.fillStyle = i < state.water ? PALETTE.water : 'rgba(255, 255, 255, 0.15)';
      ctx.beginPath();
      ctx.arc(892 + i * 18, 671, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText('refill at the well', 852, 697);
    ctx.restore();
  }

  function drawHints() {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 12, 34, 0.6)';
    roundRect(ctx, 380, 624, 520, 20, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Arrows / WASD move · click a bed to walk there · Space work · 1–4 seeds · B buy · P pause · M mute', 640, 638);
    ctx.restore();
  }

  function drawMessage(state) {
    if (state.messageTime <= 0 || !state.message) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageTime);
    ctx.fillStyle = 'rgba(10, 12, 34, 0.8)';
    const w = ctx.measureText(state.message).width + 36;
    roundRect(ctx, FIELD.width / 2 - w / 2, 76, w, 32, 16);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.message, FIELD.width / 2, 98);
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 28, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.moon;
    ctx.shadowColor = '#c9b8ff';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 84px ' + FONT;
    ctx.fillText('MOON GARDEN', FIELD.width / 2, 250);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText('A night garden of glowing crops', FIELD.width / 2, 296);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + FONT;
    ctx.fillText('Seven nights, from New Moon to Harvest Moon — sow, water, harvest before dawn.', FIELD.width / 2, 330);
    ctx.fillText('Catch fireflies for coins. Shoo the shadow slugs before they eat your crops.', FIELD.width / 2, 358);
    // Crop legend.
    let x = FIELD.width / 2 - 330;
    for (const crop of CROPS) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(x, 408, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 16px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name}  $${crop.value}`, x + 16, 413);
      x += 175;
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Press Space or click to begin', FIELD.width / 2, 486);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '18px ' + FONT;
      ctx.fillText(`Best harvest: ${best} coins`, FIELD.width / 2, 520);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '15px ' + FONT;
    ctx.fillText('Arrows / WASD or click to move · Space works a bed · 1–4 pick a seed · B buys a seed', FIELD.width / 2, 560);
    ctx.restore();
  }

  function drawOver(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 28, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.moon;
    ctx.shadowColor = '#c9b8ff';
    ctx.shadowBlur = 24;
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText('The moon sets…', FIELD.width / 2, 220);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 40px ' + FONT;
    ctx.fillText(`${state.coins} coins`, FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '22px ' + FONT;
    ctx.fillText(`Harvested ${state.harvested.total} glowing crops over 7 nights`, FIELD.width / 2, 344);
    const parts = CROPS.filter((c) => (state.harvested.byCrop[c.id] ?? 0) > 0)
      .map((c) => `${state.harvested.byCrop[c.id]}× ${c.name}`);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + FONT;
    ctx.fillText(parts.length > 0 ? parts.join('   ·   ') : 'The garden slept through the week.', FIELD.width / 2, 380);
    if (state.coins >= best && best > 0) {
      ctx.fillStyle = '#7dffc9';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText('New best harvest!', FIELD.width / 2, 424);
    } else if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '18px ' + FONT;
      ctx.fillText(`Best harvest: ${best} coins`, FIELD.width / 2, 424);
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText('Press Space to play again', FIELD.width / 2, 486);
    ctx.restore();
  }

  function draw(state, screen, best) {
    drawSky(state);
    drawGround(state);
    drawBeds(state);
    drawSlugs(state);
    drawFireflies(state);
    drawGardener(ctx, state, state.time);
    drawTopHud(state);
    drawBottomHud(state);
    if (screen === SCREEN_PLAY) drawHints();
    drawMessage(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 28, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 56px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('Paused', FIELD.width / 2, 360);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '20px ' + FONT;
      ctx.fillText('Press P to keep gardening', FIELD.width / 2, 400);
      ctx.restore();
    } else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
