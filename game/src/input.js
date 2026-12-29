// GLAZEWAKE input: mouse aim / throw / sweep and the full keyboard map.
// Handlers are supplied by main.js; coordinates are converted into the
// game's fixed 1280x720 logical space however the canvas is scaled.

import { W, H } from './config.js';

export function bindInput(canvas, handlers) {
  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    const ox = (r.width - W * scale) / 2, oy = (r.height - H * scale) / 2;
    return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
  };
  canvas.addEventListener('mousemove', (e) => handlers.move(toGame(e)));
  canvas.addEventListener('mousedown', (e) => { e.preventDefault(); handlers.down(toGame(e)); });
  window.addEventListener('mouseup', () => handlers.up());
  canvas.addEventListener('touchstart', (e) => { const t = e.touches[0]; handlers.move(toGame(t)); handlers.down(toGame(t)); }, { passive: true });
  canvas.addEventListener('touchmove', (e) => handlers.move(toGame(e.touches[0])), { passive: true });
  canvas.addEventListener('touchend', () => handlers.up());
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) handlers.key(e.code, true);
    handlers.keysDown.add(e.code);
  });
  window.addEventListener('keyup', (e) => { handlers.keysDown.delete(e.code); handlers.key(e.code, false); });
}
