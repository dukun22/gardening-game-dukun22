// Kebun Warisan — input.js
// Mouse and keyboard input for the garden: clicks on beds, seeds, orders
// and buttons, plus keys 1/2/3 for plant/water/harvest, R to restart,
// M to mute. One clear job: input, nothing else.

export function createInput(canvas) {
  const clicks = [];
  const keys = [];
  let mouse = { x: -1, y: -1 };
  let mouseDown = false;

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;
    return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = canvasPos(e);
    mouse = p;
    mouseDown = true;
    clicks.push({ x: p.x, y: p.y, button: e.button || 0 });
  });
  canvas.addEventListener('pointermove', (e) => {
    mouse = canvasPos(e);
  });
  canvas.addEventListener('pointerup', () => {
    mouseDown = false;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -1, y: -1 };
    mouseDown = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    keys.push(k);
    if (['1', '2', '3', 'r', 'm', ' '].includes(k)) e.preventDefault();
  });

  return {
    // Every click since the last drain, in canvas pixels.
    drainClicks() {
      const out = clicks.splice(0, clicks.length);
      return out;
    },
    // Every key pressed since the last drain, lowercased.
    drainKeys() {
      const out = keys.splice(0, keys.length);
      return out;
    },
    mouse() {
      return mouse;
    },
    isMouseDown() {
      return mouseDown;
    },
    // True when the point lies inside the rect {x,y,w,h}.
    staticHit(p, r) {
      return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    },
  };
}

// Small helper used by the game loop: was a rect clicked this frame?
export function clickedRect(clicks, rect) {
  return clicks.some(
    (c) => c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h,
  );
}

// --- Keyboard shortcuts shown on the hint bar -------------------------------
// [1] Tanam   [2] Siram   [3] Panen   [R] Mulai lagi   [M] Suara on/off
export const HINT_TEXT = 'Klik bedeng lalu [1] Tanam  [2] Siram  [3] Panen  •  Klik hama untuk mengusir  •  R = mulai lagi  •  M = suara';
