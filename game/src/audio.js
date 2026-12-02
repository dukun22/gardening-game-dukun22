// Kebun Warisan — audio.js
// Every sound is synthesised with Web Audio: soft pentatonic plucks like a
// small gamelan, birdsong chirps, water, harvest chimes. No audio files.
// One clear job: sound, nothing else.

// Pelog-ish pentatonic ladder (Hz) used for all melodic sounds.
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let birdTimer = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  function pluck(freq, when, dur, vol, type) {
    if (!ctx || muted) return;
    const t = when;
    const osc = ctx.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      pluck(SCALE[1], t, 0.25, 0.25);
      noiseBurst(0.08, 0.12, 900);
    },
    water() {
      if (!ensure()) return;
      noiseBurst(0.35, 0.3, 2400);
      const t = ctx.currentTime;
      pluck(SCALE[3], t + 0.05, 0.3, 0.12, 'sine');
    },
    harvest(combo) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const base = Math.min(combo, 5);
      [0, 2, 4].forEach((step, i) => {
        pluck(SCALE[(base + step) % SCALE.length], t + i * 0.07, 0.4, 0.28);
      });
    },
    shooPest() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      pluck(SCALE[6], t, 0.15, 0.22, 'square');
      pluck(SCALE[2], t + 0.08, 0.2, 0.18, 'square');
    },
    pestArrives() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      pluck(110, t, 0.3, 0.16, 'sawtooth');
    },
    orderDone() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [0, 2, 4, 7].forEach((step, i) => {
        pluck(SCALE[step % SCALE.length], t + i * 0.09, 0.5, 0.3);
      });
    },
    seasonChange() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [4, 2, 0].forEach((step, i) => {
        pluck(SCALE[step], t + i * 0.12, 0.6, 0.25, 'sine');
      });
    },
    gameOver() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      [7, 5, 4, 2, 0].forEach((step, i) => {
        pluck(SCALE[step], t + i * 0.16, 0.7, 0.28, 'sine');
      });
    },
    // Gentle random birdsong while the garden is open; call every frame.
    birdsong(dt) {
      if (!ctx || muted) return;
      birdTimer -= dt;
      if (birdTimer > 0) return;
      birdTimer = 2.5 + Math.random() * 4;
      const t = ctx.currentTime;
      const base = 1800 + Math.random() * 1200;
      const chirps = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < chirps; i++) {
        const f = base * (1 + (Math.random() - 0.5) * 0.25);
        pluck(f, t + i * 0.09, 0.09, 0.05, 'sine');
      }
    },
    // Soft rain patter while it rains in the Hujan season.
    rainTick() {
      if (!ctx || muted) return;
      noiseBurst(0.18, 0.06, 1400);
    },
  };
}

// Rain is driven by the main loop: while the season rains it calls
// audio.rainTick() every half second. No separate helper is needed.
