// GLAZEWAKE rival skip: reads the house, picks draw / takeout / guard /
// freeze by score, end and personality, then throws with skill-scaled error.
// It also sweeps its own stones, carving yellow glaze lanes of its own.

import { SHEET, clamp, dist } from './config.js';
import { distToButton, inHouse, inFreeGuardZone } from './physics.js';

// Weight (launch speed) needed to stop near a target x on this ice.
export function weightFor(targetX, ice) {
  const travel = Math.max(60, targetX - SHEET.hackX);
  return Math.sqrt(2 * 58 * ice * travel) * 1.02;
}

export function chooseAiShot(G) {
  const rival = G.rival, stones = G.stones.filter(s => s.inPlay);
  const mine = stones.filter(s => s.team === 'ai');
  const theirs = stones.filter(s => s.team === 'you');
  const inHouseStones = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const shot = inHouseStones[0] || null;
  const late = G.end >= 6, lastStone = G.thrown.ai === 7;
  const behind = G.score.ai < G.score.you;
  let kind = 'draw', target = { x: SHEET.houseX - 12, y: SHEET.centerY + (Math.random() * 36 - 18) };

  if (shot && shot.team === 'you') {
    // Rival holds shot stone: remove it, freeze to it, or draw behind cover.
    const guard = theirs.find(s => inFreeGuardZone(s) && Math.abs(s.y - shot.y) < 46);
    if (rival.style === 'freeze' && !lastStone) {
      kind = 'freeze'; target = { x: shot.x - 34, y: shot.y };
    } else if (guard && G.throwNumber >= 5) {
      kind = 'takeout'; target = { x: guard.x, y: guard.y };
    } else {
      kind = 'takeout'; target = { x: shot.x, y: shot.y };
    }
  } else if (shot && shot.team === 'ai') {
    // We hold shot: protect it with a guard, or add a counter.
    if (rival.style === 'guard' || (late && !behind)) {
      kind = 'guard'; target = { x: SHEET.houseX - SHEET.rings[0] - 62, y: shot.y };
    } else {
      kind = 'draw'; target = { x: SHEET.houseX + 26, y: SHEET.centerY + (shot.y > SHEET.centerY ? -44 : 44) };
    }
  } else if (theirs.some(inFreeGuardZone) && rival.style === 'takeout' && G.throwNumber >= 5) {
    const g = theirs.filter(inFreeGuardZone)[0];
    kind = 'takeout'; target = { x: g.x, y: g.y };
  } else if (!shot && rival.style === 'guard' && G.hammer === 'ai' && G.throwNumber < 4) {
    kind = 'guard'; target = { x: SHEET.houseX - SHEET.rings[0] - 70, y: SHEET.centerY + (Math.random() * 30 - 15) };
  }
  if (lastStone && behind && shot && shot.team === 'you') {
    kind = 'takeout'; target = { x: shot.x, y: shot.y };
  }
  return { kind, target };
}

// Turn a chosen target into a launch vector with the rival's error.
// Takeouts get extra weight so the target stone actually leaves.
export function aiLaunch(G, choice) {
  const err = G.rival.skill * (G.gearFx ? 1 + G.gearFx.calm : 1);
  const tx = choice.target.x + (Math.random() * 2 - 1) * 20 * err;
  const ty = choice.target.y + (Math.random() * 2 - 1) * 26 * err;
  const dx = tx - SHEET.hackX, dy = ty - SHEET.centerY;
  const angle = Math.atan2(dy, dx);
  let speed = weightFor(tx, G.rink.ice);
  if (choice.kind === 'takeout') speed *= 1.28 + Math.random() * 0.08;
  if (choice.kind === 'guard') speed *= 0.99;
  speed *= 1 + (Math.random() * 2 - 1) * 0.035 * err;
  const spin = ty > SHEET.centerY ? -1 : 1;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, spin,
           sweepChance: clamp(0.85 - G.rival.skill * 0.35, 0.25, 0.8) };
}
