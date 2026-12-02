// Kebun Warisan — config.js
// Every number the garden runs on: seasons, crops, orders, pests, bees.
// One clear job: the game's tuning, nothing else.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// --- Seasons: Hujan, Kemarau, Pancaroba, Panen Raya -------------------------
// Each season lasts SEASON_DAYS days; one day is DAY_SECONDS of play.
export const SEASON_DAYS = 3;
export const DAY_SECONDS = 45;
export const SEASONS = [
  {
    id: 'hujan',
    name: 'Hujan',
    tagline: 'Hujan menyiram gratis',
    sky: ['#7fb2d9', '#cfe8f5'],
    rain: true,
    dryRate: 0.004,
    growthBonus: 1.25,
    pestRate: 0.5,
    valueMult: 1,
  },
  {
    id: 'kemarau',
    name: 'Kemarau',
    tagline: 'Tanah cepat kering',
    sky: ['#f2c879', '#fbeecb'],
    rain: false,
    dryRate: 0.02,
    growthBonus: 1.0,
    pestRate: 0.8,
    valueMult: 1,
  },
  {
    id: 'pancaroba',
    name: 'Pancaroba',
    tagline: 'Ulat dan wereng datang',
    sky: ['#c9b18a', '#efe3c2'],
    rain: false,
    dryRate: 0.01,
    growthBonus: 1.1,
    pestRate: 1.8,
    valueMult: 1,
  },
  {
    id: 'panen',
    name: 'Panen Raya',
    tagline: 'Harga panen dua kali lipat',
    sky: ['#e8a04c', '#fdeec9'],
    rain: false,
    dryRate: 0.008,
    growthBonus: 1.0,
    pestRate: 1.0,
    valueMult: 2,
  },
];

// --- Crops: 12 Indonesian heritage crops ----------------------------------
// waterings: how many waterings to ripen. value: coins per harvest.
// season: the season this crop loves (grows twice as fast there).
export const CROPS = [
  { id: 'padi',     name: 'Padi',     color: '#e8c832', leaf: '#4d8f3a', waterings: 3, value: 8,  season: 'hujan',    shape: 'grain' },
  { id: 'cabai',    name: 'Cabai',    color: '#d92b1f', leaf: '#2f7a2e', waterings: 3, value: 10, season: 'kemarau',  shape: 'pepper' },
  { id: 'tomat',    name: 'Tomat',    color: '#e84a2a', leaf: '#3a8f3f', waterings: 2, value: 7,  season: 'kemarau',  shape: 'round' },
  { id: 'kangkung', name: 'Kangkung', color: '#58b368', leaf: '#2e7d32', waterings: 1, value: 4,  season: 'hujan',    shape: 'leaf' },
  { id: 'bayam',    name: 'Bayam',    color: '#7dc383', leaf: '#2e7d32', waterings: 1, value: 4,  season: 'hujan',    shape: 'leaf' },
  { id: 'jagung',   name: 'Jagung',   color: '#f2c230', leaf: '#4d8f3a', waterings: 3, value: 9,  season: 'kemarau',  shape: 'corn' },
  { id: 'singkong', name: 'Singkong', color: '#c9a06a', leaf: '#4d8f3a', waterings: 2, value: 6,  season: 'pancaroba', shape: 'root' },
  { id: 'kunyit',   name: 'Kunyit',   color: '#e8a020', leaf: '#3a8f3f', waterings: 2, value: 8,  season: 'pancaroba', shape: 'root' },
  { id: 'jahe',     name: 'Jahe',     color: '#d9b380', leaf: '#3a8f3f', waterings: 2, value: 8,  season: 'pancaroba', shape: 'root' },
  { id: 'melati',   name: 'Melati',   color: '#f5f0e0', leaf: '#2f7a2e', waterings: 2, value: 12, season: 'panen',    shape: 'flower' },
  { id: 'anggrek',  name: 'Anggrek',  color: '#c86dd7', leaf: '#2f7a2e', waterings: 3, value: 15, season: 'panen',    shape: 'flower' },
  { id: 'durian',   name: 'Durian',   color: '#b7d94a', leaf: '#2f6b2a', waterings: 4, value: 25, season: 'panen',    shape: 'round' },
];

export const cropById = (id) => CROPS.find((c) => c.id === id);

// --- Garden grid ------------------------------------------------------------
export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const BED_COUNT = GRID_COLS * GRID_ROWS;

// --- Water, bees, pests ------------------------------------------------------
export const WATER_MAX = 10;
export const WATER_REFILL_PER_SEC = 0.25;
export const BEE_COUNT = 3;
export const BEE_BOOST = 1.6;
export const PEST_TYPES = [
  { id: 'ulat',  name: 'Ulat',  color: '#7ac74f', eatRate: 0.05 },
  { id: 'wereng', name: 'Wereng', color: '#8a6d3b', eatRate: 0.08 },
];

// --- Orders at Pasar Pagi ----------------------------------------------------
export const ORDER_SLOTS = 3;
export const ORDER_DEADLINE_DAYS = 1;

// --- Score -------------------------------------------------------------------
export const SCORE_HARVEST_BASE = 100;
export const SCORE_SHOO_PEST = 25;
export const SCORE_BEE_BONUS = 10;
export const COMBO_WINDOW_SEC = 6;
export const COMBO_MAX = 5;

// --- Lives and game length ----------------------------------------------------
export const START_HEARTS = 3;
export const TOTAL_DAYS = SEASONS.length * SEASON_DAYS;

// --- Layout (1280x720 canvas) -----------------------------------------------
// Top bar: hearts + water left, score centre, season + day right.
// Calendar strip under the top bar; garden centre; seed shelf left;
// Pasar Pagi orders right; hints along the bottom.
export const LAYOUT = {
  topBarH: 58,
  calendarH: 34,
  leftW: 218,
  rightW: 262,
  bottomH: 30,
  garden: { x: 228, y: 102, w: 780, h: 578 },
  bedGap: 12,
};

// --- Season calendar strip ---------------------------------------------------
export const CALENDAR = {
  x: 228,
  y: 62,
  w: 780,
  h: 28,
};

export function seasonOfDay(dayIndex) {
  const s = Math.floor(dayIndex / SEASON_DAYS) % SEASONS.length;
  return SEASONS[s];
}

export function dayInSeason(dayIndex) {
  return (dayIndex % SEASON_DAYS) + 1;
}

export function seasonName(dayIndex) {
  return seasonOfDay(dayIndex).name;
}
