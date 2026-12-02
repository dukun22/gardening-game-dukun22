// Kebun Warisan — main.js
// The game's loop and wiring: canvas setup, the frame step, clicks and
// keys routed to the state, sound on first gesture, and the ?shot= scenes
// the maker photographs. One clear job: running the game, nothing else.

import { CANVAS_H, CANVAS_W, CROPS } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  createState,
  deliverOrder,
  endGame,
  harvestBed,
  plantBed,
  shooPest,
  stageScene,
  startGame,
  stepState,
  waterBed,
} from './state.js';
import { bedIndexAt, drawGame, orderIndexAt, seedIndexAt } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const state = createState();
const input = createInput(canvas);
const audio = createAudio();

let lastT = performance.now();

function actOnBed(bedIndex, action) {
  if (action === 'plant') {
    if (plantBed(state, bedIndex)) audio.plant();
  } else if (action === 'water') {
    if (waterBed(state, bedIndex)) audio.water();
  } else if (action === 'harvest') {
    const before = state.combo;
    if (harvestBed(state, bedIndex)) audio.harvest(Math.max(before, 1));
  }
}

function handleClicks(clicks) {
  for (const c of clicks) {
    audio.unlock();
    if (state.screen === 'title') {
      startGame(state);
      audio.seasonChange();
      continue;
    }
    if (state.screen === 'over') {
      continue;
    }
    // Pests first: a click on a pest shoos it before anything else.
    const bed = bedIndexAt(state, c.x, c.y);
    if (bed >= 0) {
      if (state.beds[bed].pest) {
        if (shooPest(state, bed)) audio.shooPest();
        continue;
      }
      state.selectedBed = bed;
      continue;
    }
    const seed = seedIndexAt(c.x, c.y);
    if (seed >= 0) {
      state.selectedSeed = CROPS[seed].id;
      continue;
    }
    const order = orderIndexAt(state, c.x, c.y);
    if (order >= 0) {
      if (deliverOrder(state, order)) audio.orderDone();
    }
  }
}

function handleKeys(keys) {
  for (const k of keys) {
    audio.unlock();
    if (k === 'm') {
      audio.toggleMute();
      continue;
    }
    if (k === 'r') {
      startGame(state);
      continue;
    }
    if (state.screen === 'title' && (k === ' ' || k === 'enter')) {
      startGame(state);
      continue;
    }
    if (state.screen !== 'play') continue;
    if (k === '1') actOnBed(state.selectedBed, 'plant');
    else if (k === '2') actOnBed(state.selectedBed, 'water');
    else if (k === '3') actOnBed(state.selectedBed, 'harvest');
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  handleClicks(input.drainClicks());
  handleKeys(input.drainKeys());
  stepState(state, dt, audio);
  audio.birdsong(dt);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// Open into a staged scene for screenshots (?shot=garden|harvest|gameover),
// otherwise show the title screen over a living garden.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'garden' || shot === 'harvest' || shot === 'gameover') {
  stageScene(state, shot);
  // Let bees settle and the toast clear before the photograph.
  state.message = '';
  state.messageTimer = 0;
} else {
  stageScene(state, 'garden');
  state.screen = 'title';
  state.time = 0;
}

requestAnimationFrame(frame);
