// Kebun Warisan — state.js
// The garden's whole state and its rules: beds, planting, watering,
// harvesting, seasons and days, Pasar Pagi orders, bees, pests, score,
// combo, hearts and game over. Rendering lives in render.js; this file
// only decides what happens.

import {
  BED_COUNT,
  BEE_BOOST,
  BEE_COUNT,
  COMBO_MAX,
  COMBO_WINDOW_SEC,
  CROPS,
  DAY_SECONDS,
  GRID_COLS,
  GRID_ROWS,
  ORDER_DEADLINE_DAYS,
  ORDER_SLOTS,
  PEST_TYPES,
  SCORE_BEE_BONUS,
  SCORE_HARVEST_BASE,
  SCORE_SHOO_PEST,
  SEASONS,
  SEASON_DAYS,
  START_HEARTS,
  TOTAL_DAYS,
  WATER_MAX,
  WATER_REFILL_PER_SEC,
  cropById,
  seasonOfDay,
} from './config.js';

function emptyBed() {
  return { crop: null, growth: 0, watered: 0, moisture: 0.5, pest: null, flash: 0 };
}

export function createState() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  return {
    screen: 'title', // title | play | over
    dayIndex: 0, // 0..TOTAL_DAYS-1
    dayTime: 0, // seconds into the current day
    score: 0,
    coins: 0,
    hearts: START_HEARTS,
    combo: 0,
    comboTimer: 0,
    water: WATER_MAX,
    seeds: Object.fromEntries(CROPS.map((c) => [c.id, 3])),
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    harvestedTotal: 0,
    ordersDone: 0,
    pestsShooed: 0,
    selectedSeed: 'padi',
    selectedBed: 0,
    beds,
    orders: [],
    bees: [],
    time: 0,
    rainTimer: 0,
    pestTimer: 4,
    message: '',
    messageTimer: 0,
    finalStats: null,
  };
}

export function season(state) {
  return seasonOfDay(state.dayIndex);
}

export function dayInSeason(state) {
  return (state.dayIndex % SEASON_DAYS) + 1;
}

export function isGameOver(state) {
  return state.screen === 'over';
}

function randomOrderCrop(rng) {
  const affordable = CROPS.filter((c) => c.value <= 12);
  return affordable[Math.floor(rng() * affordable.length)];
}

export function newOrder(state, rng) {
  const crop = randomOrderCrop(rng);
  const qty = 2 + Math.floor(rng() * 3);
  return {
    crop: crop.id,
    qty,
    reward: crop.value * qty * 2,
    daysLeft: ORDER_DEADLINE_DAYS,
    id: Math.floor(rng() * 1e9),
  };
}

export function fillOrders(state, rng) {
  while (state.orders.length < ORDER_SLOTS) state.orders.push(newOrder(state, rng));
}

export function startGame(state) {
  const fresh = createState();
  Object.assign(state, fresh);
  state.screen = 'play';
  fillOrders(state, Math.random);
  spawnBees(state);
}

export function spawnBees(state) {
  state.bees = [];
  for (let i = 0; i < BEE_COUNT; i++) {
    state.bees.push({
      x: 300 + Math.random() * 600,
      y: 150 + Math.random() * 300,
      tx: 300 + Math.random() * 600,
      ty: 150 + Math.random() * 300,
      t: Math.random() * 10,
      boostBed: -1,
    });
  }
}

// --- Bed actions ------------------------------------------------------------
// Plant the selected seed in a bed. Costs one seed.
export function plantBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop) return false;
  const seed = state.selectedSeed;
  if ((state.seeds[seed] || 0) <= 0) {
    setMessage(state, `Benih ${cropById(seed).name} habis!`);
    return false;
  }
  state.seeds[seed]--;
  bed.crop = seed;
  bed.growth = 0;
  bed.watered = 0;
  bed.moisture = 0.6;
  bed.flash = 0.5;
  return true;
}

// Water a bed: costs 1 water, adds growth when the soil is moist.
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return false;
  if (state.water < 1) {
    setMessage(state, 'Ember kosong! Tunggu hujan atau isi ulang.');
    return false;
  }
  state.water -= 1;
  bed.moisture = Math.min(1, bed.moisture + 0.5);
  bed.watered++;
  bed.flash = 0.5;
  const crop = cropById(bed.crop);
  const bonus = crop.season === season(state).id ? 2 : 1;
  bed.growth += (1 / crop.waterings) * season(state).growthBonus * bonus * 0.5;
  if (bed.growth > 1) bed.growth = 1;
  return true;
}

// Harvest a ripe bed: crop goes to the harvest inventory, score rises.
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop || bed.growth < 1) return false;
  const crop = cropById(bed.crop);
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
  state.harvestedTotal++;
  const mult = season(state).valueMult;
  const gained = Math.round(SCORE_HARVEST_BASE * (crop.value / 8) * mult);
  state.combo = Math.min(state.combo + 1, COMBO_MAX);
  state.comboTimer = COMBO_WINDOW_SEC;
  state.score += gained * state.combo;
  state.coins += crop.value * mult;
  bed.crop = null;
  bed.growth = 0;
  bed.watered = 0;
  bed.moisture = 0.4;
  bed.flash = 0.5;
  return true;
}

// Deliver an order from the harvest inventory.
export function deliverOrder(state, orderIndex) {
  const order = state.orders[orderIndex];
  if (!order) return false;
  if ((state.harvest[order.crop] || 0) < order.qty) {
    setMessage(state, `Butuh ${order.qty} ${cropById(order.crop).name} — panen dulu!`);
    return false;
  }
  state.harvest[order.crop] -= order.qty;
  state.coins += order.reward;
  state.score += order.reward * 10;
  state.ordersDone++;
  state.orders.splice(orderIndex, 1);
  fillOrders(state, Math.random);
  return true;
}

// Chase a pest off a bed by clicking it.
export function shooPest(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.pest) return false;
  bed.pest = null;
  state.pestsShooed++;
  state.score += SCORE_SHOO_PEST;
  bed.flash = 0.5;
  return true;
}

export function setMessage(state, text) {
  state.message = text;
  state.messageTimer = 2.5;
}

// --- Simulation step --------------------------------------------------------
// Advance the garden by dt seconds: day timer, drying soil, bee visits,
// pest spawns and munching, rain, water refill, combo decay, messages.
export function stepState(state, dt, audio) {
  if (state.screen !== 'play') return;
  state.time += dt;
  state.dayTime += dt;
  const s = season(state);

  // Rain waters every bed for free in the Hujan season.
  if (s.rain) {
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.rainTimer = 0.5;
      for (const bed of state.beds) {
        if (bed.crop) {
          bed.moisture = Math.min(1, bed.moisture + 0.15);
          bed.growth = Math.min(1, bed.growth + 0.02 * s.growthBonus);
        }
      }
      if (audio) audio.rainTick();
    }
  }

  // Soil dries; dry soil stalls growth.
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    bed.moisture = Math.max(0, bed.moisture - s.dryRate * dt * 10);
    if (bed.moisture < 0.25) bed.growth = Math.max(0, bed.growth - 0.005 * dt);
    if (bed.flash > 0) bed.flash -= dt;
  }

  // Water refills slowly at the well.
  state.water = Math.min(WATER_MAX, state.water + WATER_REFILL_PER_SEC * dt);

  // Bees wander; a bee resting on a bed boosts its growth.
  for (const bee of state.bees) {
    bee.t += dt;
    const dx = bee.tx - bee.x;
    const dy = bee.ty - bee.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = 60;
    bee.x += (dx / d) * speed * dt;
    bee.y += (dy / d) * speed * dt;
    if (d < 12) {
      bee.tx = 260 + Math.random() * 720;
      bee.ty = 130 + Math.random() * 380;
      const bedIndex = Math.floor(Math.random() * BED_COUNT);
      const bed = state.beds[bedIndex];
      if (bed && bed.crop && bed.growth < 1) {
        bed.growth = Math.min(1, bed.growth + 0.05 * BEE_BOOST);
        state.score += SCORE_BEE_BONUS;
        bee.boostBed = bedIndex;
      } else {
        bee.boostBed = -1;
      }
    }
  }

  // Pests arrive, sit on a bed and eat its growth until shooed.
  state.pestTimer -= dt * s.pestRate;
  if (state.pestTimer <= 0) {
    state.pestTimer = 6 + Math.random() * 6;
    const free = state.beds.map((b, i) => (b.crop && !b.pest ? i : -1)).filter((i) => i >= 0);
    if (free.length > 0) {
      const bedIndex = free[Math.floor(Math.random() * free.length)];
      const type = PEST_TYPES[Math.floor(Math.random() * PEST_TYPES.length)];
      state.beds[bedIndex].pest = { ...type, t: 0 };
      if (audio) audio.pestArrives();
    }
  }
  for (const bed of state.beds) {
    if (bed.pest && bed.crop) {
      bed.pest.t += dt;
      bed.growth = Math.max(0, bed.growth - bed.pest.eatRate * dt);
      if (bed.pest.t > 20) {
        // A pest left too long eats the whole crop.
        bed.crop = null;
        bed.growth = 0;
        bed.pest = null;
        loseHeart(state, 'Hama memakan tanamanmu!');
      }
    }
  }

  // Combo decays.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  // Toast message fades.
  if (state.messageTimer > 0) state.messageTimer -= dt;

  // End of day: orders expire, a new day begins.
  if (state.dayTime >= DAY_SECONDS) {
    endDay(state);
  }
}

export function loseHeart(state, why) {
  state.hearts -= 1;
  setMessage(state, why);
  if (state.hearts <= 0) {
    endGame(state);
  }
}

function endDay(state) {
  state.dayTime = 0;
  state.dayIndex++;
  // Orders that ran out of time expire: one heart lost per expired order.
  const expired = state.orders.filter((o) => {
    o.daysLeft -= 1;
    return o.daysLeft <= 0;
  });
  if (expired.length > 0) {
    state.orders = state.orders.filter((o) => o.daysLeft > 0);
    loseHeart(state, `Pesanan Pasar Pagi kedaluwarsa (${expired.length})!`);
    if (state.screen === 'over') return;
  }
  fillOrders(state, Math.random);
  // Seeds restock a little every morning.
  for (const crop of CROPS) {
    state.seeds[crop.id] = Math.min(9, (state.seeds[crop.id] || 0) + 1);
  }
  if (state.dayIndex >= TOTAL_DAYS) {
    endGame(state);
    return;
  }
  const prevSeason = SEASONS[Math.floor((state.dayIndex - 1) / SEASON_DAYS) % SEASONS.length];
  const nowSeason = season(state);
  if (nowSeason.id !== prevSeason.id) {
    setMessage(state, `Musim baru: ${nowSeason.name} — ${nowSeason.tagline}`);
  } else {
    setMessage(state, `Hari ${dayInSeason(state)} musim ${nowSeason.name}`);
  }
}

export function endGame(state) {
  state.screen = 'over';
  state.finalStats = {
    score: state.score,
    coins: state.coins,
    harvested: state.harvestedTotal,
    orders: state.ordersDone,
    pests: state.pestsShooed,
    days: Math.min(state.dayIndex + 1, TOTAL_DAYS),
  };
}

// --- Staged scenes for screenshots (attract mode) ---------------------------
// Deterministic garden states the game can open into with ?shot=... so the
// maker can photograph the game at its best. Same code path as live play.
export function stageScene(state, name) {
  startGame(state);
  if (name === 'garden') {
    state.dayIndex = 1;
    state.dayTime = 18;
    state.score = 2450;
    state.coins = 86;
    state.combo = 2;
    state.comboTimer = 4;
    state.water = 6;
    const layout = [
      ['padi', 1.0], ['cabai', 0.55], ['tomat', 1.0], ['kangkung', 0.3],
      ['jagung', 0.8], ['melati', 1.0], ['bayam', 0.45], ['singkong', 0.65],
      ['kunyit', 1.0], ['jahe', 0.2], ['anggrek', 0.9], ['durian', 0.5],
    ];
    state.beds.forEach((bed, i) => {
      const [crop, growth] = layout[i];
      bed.crop = crop;
      bed.growth = growth;
      bed.moisture = 0.7;
      bed.watered = 2;
    });
    state.beds[5].pest = { ...PEST_TYPES[0], t: 2 };
    state.orders = [
      { crop: 'tomat', qty: 3, reward: 42, daysLeft: 1, id: 1 },
      { crop: 'padi', qty: 2, reward: 32, daysLeft: 1, id: 2 },
      { crop: 'melati', qty: 2, reward: 48, daysLeft: 1, id: 3 },
    ];
    state.harvest = { ...state.harvest, tomat: 2, padi: 1, kangkung: 4 };
    state.harvestedTotal = 7;
    state.selectedSeed = 'cabai';
    state.selectedBed = 1;
  } else if (name === 'harvest') {
    state.dayIndex = 10;
    state.dayTime = 32;
    state.score = 12840;
    state.coins = 342;
    state.combo = 4;
    state.comboTimer = 5;
    state.water = 8;
    const layout = [
      ['durian', 1.0], ['anggrek', 1.0], ['melati', 1.0], ['jagung', 1.0],
      ['cabai', 1.0], ['tomat', 0.9], ['padi', 1.0], ['kunyit', 1.0],
      ['jahe', 0.85], ['singkong', 1.0], ['bayam', 1.0], ['kangkung', 1.0],
    ];
    state.beds.forEach((bed, i) => {
      const [crop, growth] = layout[i];
      bed.crop = crop;
      bed.growth = growth;
      bed.moisture = 0.8;
      bed.watered = 3;
    });
    state.orders = [
      { crop: 'durian', qty: 2, reward: 100, daysLeft: 1, id: 1 },
      { crop: 'anggrek', qty: 3, reward: 90, daysLeft: 1, id: 2 },
      { crop: 'jagung', qty: 4, reward: 72, daysLeft: 1, id: 3 },
    ];
    state.harvest = { ...state.harvest, durian: 1, anggrek: 2, melati: 3, jagung: 2 };
    state.harvestedTotal = 8;
    state.selectedSeed = 'durian';
    state.selectedBed = 0;
  } else if (name === 'gameover') {
    // A lived-in garden behind the final screen, distinct orders.
    const layout = [
      ['padi', 1.0], ['cabai', 0.55], ['tomat', 1.0], ['kangkung', 0.3],
      ['jagung', 0.8], ['melati', 1.0], ['bayam', 0.45], ['singkong', 0.65],
      ['kunyit', 1.0], ['jahe', 0.2], ['anggrek', 0.9], ['durian', 0.5],
    ];
    state.beds.forEach((bed, i) => {
      const [crop, growth] = layout[i];
      bed.crop = crop;
      bed.growth = growth;
      bed.moisture = 0.7;
      bed.watered = 2;
    });
    state.orders = [
      { crop: 'melati', qty: 4, reward: 96, daysLeft: 1, id: 1 },
      { crop: 'bayam', qty: 2, reward: 16, daysLeft: 1, id: 2 },
      { crop: 'durian', qty: 2, reward: 100, daysLeft: 1, id: 3 },
    ];
    state.harvest = { ...state.harvest, melati: 2, bayam: 1 };
    state.harvestedTotal = 47;
    state.dayIndex = TOTAL_DAYS - 1;
    state.score = 18460;
    state.coins = 512;
    state.harvestedTotal = 47;
    state.ordersDone = 9;
    state.pestsShooed = 14;
    state.hearts = 0;
    endGame(state);
    state.finalStats = {
      score: 18460,
      coins: 512,
      harvested: 47,
      orders: 9,
      pests: 14,
      days: TOTAL_DAYS,
    };
  }
}
