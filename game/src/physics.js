// GLAZEWAKE physics: stone friction, curl, elastic collisions, and the
// signature mechanic — glaze lanes. Sweeping carves a permanent glassy lane
// into the sheet; a later stone crossing it deflects along the lane and
// loses pace, unless it is being swept (sweeping floats it over the glaze).

import { SHEET, clamp, dist } from './config.js';

export const BASE_FRICTION = 58;      // px/s^2 deceleration on neutral ice
export const LANE_RADIUS = 30;        // how wide a glaze lane's grip is

let nextStoneId = 1;
export function makeStone(team, x, y) {
  return { id: nextStoneId++, team, x, y, vx: 0, vy: 0, spin: 1, moving: false,
           inPlay: true, angle: Math.random() * 6.28, thrown: false };
}

export function speedOf(s) { return Math.hypot(s.vx, s.vy); }
export function inHouse(s) { return dist(s.x, s.y, SHEET.houseX, SHEET.houseY) <= SHEET.rings[0] + SHEET.stoneR * 0.4; }
export function inFreeGuardZone(s) {
  return s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.rings[0] &&
         Math.abs(s.y - SHEET.centerY) < SHEET.h / 2 - 10 && !inHouse(s);
}
export function distToButton(s) { return dist(s.x, s.y, SHEET.houseX, SHEET.houseY); }

// Distance from point to segment, plus the segment's unit direction.
export function segmentInfo(px, py, seg) {
  const dx = seg.x2 - seg.x1, dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - seg.x1) * dx + (py - seg.y1) * dy) / len2, 0, 1);
  const cx = seg.x1 + dx * t, cy = seg.y1 + dy * t;
  const len = Math.sqrt(len2);
  return { d: dist(px, py, cx, cy), ux: dx / len, uy: dy / len, cx, cy };
}

// The glaze under a stone: strongest lane segment within grip, or null.
export function glazeAt(stone, lanes) {
  let best = null;
  for (const seg of lanes) {
    if (seg.strength <= 0.03 || seg.bornStone === stone.id) continue;
    const info = segmentInfo(stone.x, stone.y, seg);
    if (info.d < LANE_RADIUS) {
      const grip = seg.strength * (1 - info.d / LANE_RADIUS);
      if (!best || grip > best.grip) best = { ...info, grip, team: seg.team };
    }
  }
  return best;
}

// Advance every stone one step. opts: {ice, sweepingTeam, sweepPower,
// glazePower, curlPower, onCollide}. Returns events for sound/messages.
export function stepStones(stones, lanes, dt, opts) {
  const events = [];
  for (const s of stones) {
    if (!s.inPlay || !s.moving) continue;
    const sp = speedOf(s);
    if (sp < 4) { s.vx = 0; s.vy = 0; s.moving = false; events.push({ type: 'stop', stone: s }); continue; }
    const ux = s.vx / sp, uy = s.vy / sp;
    const swept = opts.sweeping && s.team === opts.sweepingTeam;
    // Friction: rink ice, eased by sweeping.
    let friction = BASE_FRICTION * opts.ice;
    if (swept) friction *= 1 - 0.42 * opts.sweepPower;
    // Glaze lane: deflect along the lane, extra drag. Sweeping floats over.
    const glaze = glazeAt(s, lanes);
    if (glaze) {
      const floatOver = swept ? 0.72 : 0;
      const grip = glaze.grip * opts.glazePower * (1 - floatOver);
      // Pull velocity direction toward the lane direction (deflection).
      const along = ux * glaze.ux + uy * glaze.uy;
      const sign = along >= 0 ? 1 : -1;
      const deflect = 95 * grip;
      s.vx += (glaze.ux * sign - ux) * deflect * dt;
      s.vy += (glaze.uy * sign - uy) * deflect * dt;
      friction += 46 * grip;               // the lane edge eats pace
      s.onGlaze = grip;
    } else s.onGlaze = 0;
    // Curl: lateral acceleration, stronger as the stone slows. Sweeping
    // straightens it; stone polish (curlPower) sharpens control.
    const curlAmt = (3 + 13 * clamp(1 - sp / 330, 0, 1)) * s.spin * opts.curlPower;
    const straighten = swept ? 0.45 : 1;
    s.vx += -uy * curlAmt * straighten * dt;
    s.vy += ux * curlAmt * straighten * dt;
    // Apply friction along travel.
    const nsp = Math.max(0, sp - friction * dt);
    const sp2 = speedOf(s) || 1;
    s.vx = s.vx / sp2 * nsp; s.vy = s.vy / sp2 * nsp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    s.angle += s.spin * dt * (0.4 + sp / 220);
    // Side boards: a soft bounce keeps wild stones in the story.
    const top = SHEET.y + SHEET.stoneR, bot = SHEET.y + SHEET.h - SHEET.stoneR;
    if (s.y < top) { s.y = top; s.vy = Math.abs(s.vy) * 0.45; }
    if (s.y > bot) { s.y = bot; s.vy = -Math.abs(s.vy) * 0.45; }
    if (s.x > SHEET.backX + 26 || s.x < SHEET.x + 6) {
      s.inPlay = false; s.moving = false; events.push({ type: 'out', stone: s });
    }
  }
  // Elastic stone-on-stone collisions (equal mass, slight energy loss).
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.inPlay || !b.inPlay) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along < 0) {
        const rest = 0.94, imp = -(1 + rest) / 2 * along;
        a.vx -= imp * nx; a.vy -= imp * ny;
        b.vx += imp * nx; b.vy += imp * ny;
        a.moving = speedOf(a) > 4; b.moving = speedOf(b) > 4;
        events.push({ type: 'hit', a, b, power: Math.abs(along) });
      }
    }
  }
  return events;
}

// Carve one glaze segment from the brush. Lanes persist for the match and
// frost over (weaken) between ends; the counter is lanes.length segments.
export function carveGlaze(lanes, x1, y1, x2, y2, team, strength) {
  if (dist(x1, y1, x2, y2) < 8) return null;
  const seg = { x1, y1, x2, y2, team, strength: clamp(strength, 0.2, 1.4), born: Date.now() };
  lanes.push(seg);
  if (lanes.length > 260) lanes.splice(0, lanes.length - 260);
  return seg;
}

export function frostLanes(lanes, keep = 0.62) {
  for (const seg of lanes) seg.strength *= keep;
  return lanes.filter(s => s.strength > 0.05);
}

// Ghost preview: where would a throw go with no stones in the way?
export function predictPath(x, y, vx, vy, spin, lanes, opts, steps = 90) {
  const ghost = makeStone('you', x, y);
  ghost.vx = vx; ghost.vy = vy; ghost.spin = spin; ghost.moving = true;
  const pts = [{ x, y }];
  for (let i = 0; i < steps; i++) {
    stepStones([ghost], lanes, 1 / 30, { ...opts, sweeping: false });
    if (i % 3 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (!ghost.moving || !ghost.inPlay) break;
  }
  pts.push({ x: ghost.x, y: ghost.y });
  return pts;
}

// End scoring: closest stone's team scores one per stone beating the
// opponent's best. Returns {team|null, points, shotStone}.
export function scoreEnd(stones) {
  const live = stones.filter(s => s.inPlay && inHouse(s))
                     .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: null, points: 0, shotStone: null };
  const winner = live[0].team;
  let points = 0;
  for (const s of live) { if (s.team === winner) points++; else break; }
  return { team: winner, points, shotStone: live[0] };
}
