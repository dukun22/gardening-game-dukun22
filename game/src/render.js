// Kebun Warisan — render.js
// Everything the eye sees: morning sky, fence and well, twelve beds with
// crops at sprout / growing / ripe stages, bees, pests, the HUD (score,
// hearts, season calendar, seed shelf, Pasar Pagi orders) and the title
// and game-over screens. One clear job: drawing, nothing else.

import { CALENDAR, CROPS, GRID_COLS, GRID_ROWS, LAYOUT, cropById, seasonOfDay } from './config.js';
import { dayInSeason, season } from './state.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bedRect(index) {
  const g = LAYOUT.garden;
  const cols = GRID_COLS;
  const rows = GRID_ROWS;
  const bw = (g.w - (cols - 1) * LAYOUT.bedGap) / cols;
  const bh = (g.h - (rows - 1) * LAYOUT.bedGap) / rows;
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    x: g.x + col * (bw + LAYOUT.bedGap),
    y: g.y + row * (bh + LAYOUT.bedGap),
    w: bw,
    h: bh,
  };
}

// --- Sky, sun, clouds, fence, house, well -----------------------------------
function drawBackground(ctx, state) {
  const s = season(state);
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, s.sky[0]);
  grad.addColorStop(0.55, s.sky[1]);
  grad.addColorStop(0.55, '#cfe3b0');
  grad.addColorStop(1, '#a8c686');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);

  // Sun with soft glow.
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.5)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(1120, 52, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const t = state.time;
  for (let i = 0; i < 3; i++) {
    const cx = ((120 + i * 420 + t * 6) % 1400) - 100;
    const cy = 30 + i * 18;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 4, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rain streaks in the Hujan season.
  if (s.rain) {
    ctx.strokeStyle = 'rgba(200,220,240,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + state.time * 220) % 1280;
      const ry = (i * 173 + state.time * 420) % 720;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 14);
      ctx.stroke();
    }
  }

  // Wooden fence along the back of the garden.
  ctx.fillStyle = '#a9805a';
  ctx.fillRect(228, 96, 780, 8);
  for (let x = 228; x < 1008; x += 42) {
    ctx.fillRect(x, 82, 10, 22);
  }

  // Little joglo house silhouette at the left edge.
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(28, 640, 120, 40);
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.moveTo(18, 642);
  ctx.lineTo(88, 606);
  ctx.lineTo(158, 642);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5e6c8';
  ctx.fillRect(74, 652, 28, 28);
}

// --- Crops -------------------------------------------------------------------
// Draw one crop at growth 0..1: sprout, then a growing plant, then ripe
// with its fruit or flower showing in the crop's colour.
export function drawCrop(ctx, crop, cx, baseY, size, growth) {
  const h = size * (0.35 + 0.65 * growth);
  const top = baseY - h;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  if (crop.shape === 'corn' || crop.shape === 'grain') {
    ctx.lineTo(cx, top);
  } else {
    ctx.quadraticCurveTo(cx - size * 0.15, baseY - h * 0.6, cx, top);
  }
  ctx.stroke();

  // Leaves.
  ctx.fillStyle = crop.leaf;
  const leafY = baseY - h * 0.55;
  ctx.beginPath();
  ctx.ellipse(cx - size * 0.22, leafY, size * 0.2, size * 0.08, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + size * 0.22, leafY - 4, size * 0.2, size * 0.08, 0.5, 0, Math.PI * 2);
  ctx.fill();

  if (growth < 0.35) return; // sprout only
  if (growth < 1) {
    // Growing: a few young leaves, no fruit yet.
    ctx.beginPath();
    ctx.ellipse(cx, top + size * 0.12, size * 0.14, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Ripe: fruit / flower / grain head in the crop's colour.
  ctx.fillStyle = crop.color;
  if (crop.shape === 'round' || crop.shape === 'pepper') {
    for (const [dx, dy] of [[-0.16, 0.1], [0.14, 0.02], [0, 0.18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * size, top + dy * size, size * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'corn') {
    ctx.beginPath();
    ctx.ellipse(cx, top + size * 0.1, size * 0.1, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.08, top + size * 0.02);
    ctx.lineTo(cx + size * 0.08, top + size * 0.18);
    ctx.stroke();
  } else if (crop.shape === 'grain') {
    for (let i = 0; i < 5; i++) {
      const a = -0.5 + i * 0.25;
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(a) * size * 0.12, top - i * 2, size * 0.05, size * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'flower') {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * size * 0.12, top + Math.sin(a) * size * 0.12, size * 0.09, size * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.arc(cx, top, size * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, size * 0.22, size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Leafy greens: a full rosette when ripe.
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 4; i++) {
      const a = -0.6 + i * 0.4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.sin(a) * size * 0.14, baseY - size * (0.25 + i * 0.06), size * 0.16, size * 0.08, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// --- Beds --------------------------------------------------------------------
function drawBed(ctx, state, index) {
  const bed = state.beds[index];
  const r = bedRect(index);
  const selected = state.selectedBed === index && state.screen === 'play';
  // Soil: darker when moist, pale when dry.
  const moist = bed.moisture;
  const soil = `rgb(${Math.round(122 + moist * 20)},${Math.round(84 + moist * 14)},${Math.round(52 + moist * 8)})`;
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (bed.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, bed.flash)})`;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
  }
  if (bed.crop) {
    const crop = cropById(bed.crop);
    drawCrop(ctx, crop, r.x + r.w / 2, r.y + r.h - 26, 64, bed.growth);
    // Growth bar under the plant.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, r.x + 14, r.y + r.h - 16, r.w - 28, 7, 3);
    ctx.fill();
    ctx.fillStyle = bed.growth >= 1 ? '#ffd94d' : '#7ed957';
    roundRect(ctx, r.x + 14, r.y + r.h - 16, (r.w - 28) * bed.growth, 7, 3);
    ctx.fill();
    // Ripe marker, top-right so it never collides with the crop name.
    if (bed.growth >= 1) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('SIAP PANEN', r.x + r.w - 10, r.y + 18);
    }
    // Crop name tag.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 10, r.y + 18);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('bedeng kosong', r.x + r.w / 2, r.y + r.h / 2);
  }
  // Pest sitting on the bed.
  if (bed.pest) {
    const px = r.x + r.w - 34;
    const py = r.y + 30;
    ctx.fillStyle = bed.pest.color;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px - i * 9, py + Math.sin(i * 1.2) * 3, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bed.pest.name.toUpperCase() + '!', r.x + r.w / 2, r.y + r.h - 24);
  }
  // Selection ring + watering can in hand.
  if (selected) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
    ctx.stroke();
    drawWateringCan(ctx, r.x + r.w - 30, r.y + r.h - 34, 26);
  }
}

export function drawWateringCan(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, -size * 0.4, -size * 0.3, size * 0.8, size * 0.6, 4);
  ctx.fill();
  ctx.strokeStyle = '#3f6b3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(size * 0.4, -size * 0.1);
  ctx.lineTo(size * 0.75, size * 0.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-size * 0.45, -size * 0.05, size * 0.22, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7fb2d9';
  ctx.beginPath();
  ctx.arc(size * 0.78, size * 0.28, size * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// --- Bees ----------------------------------------------------------------------
function drawBees(ctx, state) {
  for (const bee of state.bees) {
    const wob = Math.sin(bee.t * 8) * 3;
    ctx.save();
    ctx.translate(bee.x, bee.y + wob);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-2, -5, 6, 3, -0.6, 0, Math.PI * 2);
    ctx.ellipse(3, -5, 6, 3, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(-2, 4);
    ctx.moveTo(2, -4);
    ctx.lineTo(2, 4);
    ctx.stroke();
    ctx.restore();
  }
}

// --- HUD: top bar ------------------------------------------------------------
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(60,42,20,0.85)';
  roundRect(ctx, 8, 6, 1264, LAYOUT.topBarH - 8, 12);
  ctx.fill();

  // Hearts top-left.
  for (let i = 0; i < 3; i++) {
    const hx = 30 + i * 30;
    const hy = 30;
    ctx.fillStyle = i < state.hearts ? '#ff5a5a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx - 6, hy - 4, 7, 0, Math.PI * 2);
    ctx.arc(hx + 6, hy - 4, 7, 0, Math.PI * 2);
    ctx.moveTo(hx - 12, hy - 1);
    ctx.lineTo(hx, hy + 12);
    ctx.lineTo(hx + 12, hy - 1);
    ctx.fill();
  }
  // Watering can + water meter.
  drawWateringCan(ctx, 128, 30, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(ctx, 146, 22, 90, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fb2d9';
  roundRect(ctx, 146, 22, 90 * (state.water / 10), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`AIR ${Math.floor(state.water)}/10`, 146, 50);

  // Score top-centre.
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SKOR ${String(state.score).padStart(6, '0')}`, 640, 38);
  if (state.combo > 1) {
    ctx.fillStyle = '#ff9d5c';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`KOMBO x${state.combo}`, 640, 56);
  }

  // Season + day + coins top-right.
  const s = season(state);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`MUSIM ${s.name.toUpperCase()} • HARI ${dayInSeason(state)}/3`, 1264, 28);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`KOIN ${state.coins}`, 1264, 50);
}

// --- Season calendar strip ----------------------------------------------------
function drawCalendar(ctx, state) {
  const c = CALENDAR;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  roundRect(ctx, c.x, c.y, c.w, c.h, 8);
  ctx.fill();
  const seasons = ['Hujan', 'Kemarau', 'Pancaroba', 'Panen Raya'];
  const segW = c.w / 4;
  const current = Math.floor(state.dayIndex / 3);
  seasons.forEach((name, i) => {
    const x = c.x + i * segW;
    if (i === current) {
      ctx.fillStyle = '#ffd94d';
      roundRect(ctx, x + 2, c.y + 2, segW - 4, c.h - 4, 6);
      ctx.fill();
    }
    ctx.fillStyle = i === current ? '#3a2a12' : '#6b5a44';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, x + segW / 2, c.y + 19);
    // Day dots.
    for (let d = 0; d < 3; d++) {
      const done = i < current || (i === current && d < dayInSeason(state) - 1);
      ctx.fillStyle = done ? '#4d8f3a' : 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.arc(x + segW / 2 - 18 + d * 18, c.y + c.h - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Day progress bar under the strip.
  const dayFrac = state.dayTime / 45;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, c.x, c.y + c.h + 2, c.w, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#ff9d5c';
  roundRect(ctx, c.x, c.y + c.h + 2, c.w * dayFrac, 4, 2);
  ctx.fill();
}

// --- Seed shelf (left) --------------------------------------------------------
function drawSeedShelf(ctx, state) {
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  roundRect(ctx, 8, 100, LAYOUT.leftW - 8, 578, 12);
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BENIH', 20, 124);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b5a44';
  ctx.fillText('klik untuk memilih', 20, 142);

  const cols = 2;
  const cw = (LAYOUT.leftW - 8 - 24) / cols;
  CROPS.forEach((crop, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 16 + col * (cw + 8);
    const y = 152 + row * 72;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
    roundRect(ctx, x, y, cw, 64, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a020';
      ctx.lineWidth = 2.5;
      roundRect(ctx, x, y, cw, 64, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, x + 24, y + 46, 34, 1);
    ctx.fillStyle = '#3a2a12';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, x + 44, y + 22);
    ctx.fillStyle = '#6b5a44';
    ctx.font = '11px sans-serif';
    ctx.fillText(`x${state.seeds[crop.id] || 0} • ${crop.value} koin`, x + 44, y + 40);
    // Gold star badge in the corner when this crop loves the season.
    if (crop.season === season(state).id) {
      ctx.fillStyle = '#e8a020';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('★', x + cw - 6, y + 18);
    }
  });

  // Watering can + well note, kept inside the panel.
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Ember terisi sendiri', 20, 604);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b5a44';
  ctx.fillText('di sumur — hujan', 20, 622);
  ctx.fillText('menyiram gratis.', 20, 638);
  ctx.fillText('Lebah mempercepat', 20, 656);
  ctx.fillText('tanaman di dekatnya.', 20, 672);
}

// --- Pasar Pagi orders + harvest inventory (right) ------------------------------
function drawOrders(ctx, state) {
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  roundRect(ctx, 1018, 100, 254, 330, 12);
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PASAR PAGI', 1030, 124);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#6b5a44';
  ctx.fillText('klik pesanan untuk kirim', 1030, 142);

  state.orders.forEach((order, i) => {
    const y = 152 + i * 88;
    const crop = cropById(order.crop);
    const have = state.harvest[order.crop] || 0;
    const ready = have >= order.qty;
    ctx.fillStyle = ready ? '#e2f3d4' : '#f3ead2';
    roundRect(ctx, 1028, y, 234, 78, 8);
    ctx.fill();
    if (ready) {
      ctx.strokeStyle = '#4d8f3a';
      ctx.lineWidth = 2;
      roundRect(ctx, 1028, y, 234, 78, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 1056, y + 52, 36, 1);
    ctx.fillStyle = '#3a2a12';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`${crop.name}  ${have}/${order.qty}`, 1080, y + 26);
    ctx.fillStyle = '#b03a2e';
    ctx.font = '12px sans-serif';
    ctx.fillText(`+${order.reward} koin  •  hari ini`, 1080, y + 46);
    ctx.fillStyle = ready ? '#2f7a2e' : '#8a6d3b';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(ready ? '✓ SIAP KIRIM' : 'belum cukup', 1080, y + 64);
  });

  // Harvest inventory.
  ctx.fillStyle = 'rgba(255,251,240,0.95)';
  roundRect(ctx, 1018, 440, 254, 238, 12);
  ctx.fill();
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('HASIL PANEN', 1030, 464);
  let y = 486;
  let shown = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id] || 0;
    if (n <= 0) continue;
    drawCrop(ctx, crop, 1050, y + 8, 24, 1);
    ctx.fillStyle = '#3a2a12';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}  x${n}`, 1070, y + 12);
    y += 26;
    shown++;
    if (shown >= 6) break;
  }
  if (shown === 0) {
    ctx.fillStyle = '#6b5a44';
    ctx.font = '12px sans-serif';
    ctx.fillText('Belum ada panen.', 1030, 490);
    ctx.fillText('Tanam, siram, panen!', 1030, 508);
  }
  ctx.fillStyle = '#3a2a12';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`Total panen: ${state.harvestedTotal}`, 1030, 664);
}

// --- Bottom hint bar + toast ----------------------------------------------------
function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(60,42,20,0.85)';
  ctx.fillRect(0, 690, 1280, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Klik bedeng lalu [1] Tanam   [2] Siram   [3] Panen   •   Klik hama untuk mengusir   •   R = mulai lagi   •   M = suara', 640, 709);
  if (state.message && state.messageTimer > 0) {
    ctx.fillStyle = 'rgba(60,42,20,0.9)';
    const w = ctx.measureText(state.message).width + 32;
    roundRect(ctx, 640 - w / 2, 640, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(state.message, 640, 660);
  }
}

// --- Title + game over overlays --------------------------------------------------
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(40,28,12,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEBUN WARISAN', 640, 300);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Kebun warisan Jawa — 4 musim, 12 tanaman, lebah & hama, Pasar Pagi', 640, 344);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Tanam benih, siram dengan ember, panen saat masak, kirim pesanan ke Pasar Pagi.', 640, 384);
  ctx.fillText('Jangan biarkan ulat dan wereng memakan tanamanmu!', 640, 410);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.fillStyle = `rgba(255,217,77,${pulse})`;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('▶  KLIK UNTUK MULAI', 640, 470);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '14px sans-serif';
  ctx.fillText('[1] Tanam   [2] Siram   [3] Panen   •   R = mulai lagi   •   M = suara', 640, 510);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(40,28,12,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PANEN SELESAI!', 640, 220);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(`SKOR AKHIR  ${String(state.finalStats.score).padStart(6, '0')}`, 640, 292);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  const s = state.finalStats;
  ctx.fillText(`${s.coins} koin   •   ${s.harvested} tanaman dipanen`, 640, 348);
  ctx.fillText(`${s.orders} pesanan Pasar Pagi terkirim   •   ${s.pests} hama diusir`, 640, 384);
  ctx.fillText(`12 hari • 4 musim — Hujan, Kemarau, Pancaroba, Panen Raya`, 640, 420);
  const pulse = 0.6 + 0.4 * Math.sin(state.time * 3);
  ctx.fillStyle = `rgba(255,217,77,${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Tekan R untuk berkebun lagi', 640, 480);
}

// --- Main draw ---------------------------------------------------------------------
export function drawGame(ctx, state) {
  drawBackground(ctx, state);
  for (let i = 0; i < state.beds.length; i++) drawBed(ctx, state, i);
  drawBees(ctx, state);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawSeedShelf(ctx, state);
  drawOrders(ctx, state);
  drawBottomBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
}

// --- Hit areas the loop asks about ---------------------------------------------------
export function bedIndexAt(state, x, y) {
  for (let i = 0; i < state.beds.length; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function seedIndexAt(x, y) {
  const cols = 2;
  const cw = (218 - 8 - 24) / cols;
  for (let i = 0; i < CROPS.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const rx = 16 + col * (cw + 8);
    const ry = 152 + row * 72;
    if (x >= rx && x <= rx + cw && y >= ry && y <= ry + 64) return i;
  }
  return -1;
}

export function orderIndexAt(state, x, y) {
  for (let i = 0; i < state.orders.length; i++) {
    const oy = 152 + i * 88;
    if (x >= 1028 && x <= 1262 && y >= oy && y <= oy + 78) return i;
  }
  return -1;
}
