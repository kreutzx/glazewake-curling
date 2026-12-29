// GLAZEWAKE season: campaign progress, gear effects, dilemmas, persistence.
// 12 rinks, 16 rival skips, 18 gear upgrades, 24 between-match dilemmas.

import { RINKS, RIVALS, GEAR, DILEMMAS, clamp } from './config.js';

const SAVE_KEY = 'glazewake-save-v1';

export function freshSeason() {
  return { gp: 220, unlockedRink: 0, beatenRival: -1, gear: [], form: 0,
           morale: 0, wins: 0, losses: 0, dilemmaSeen: 0, drillBest: {} };
}

export function loadSeason() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...freshSeason(), ...JSON.parse(raw) };
  } catch (e) { /* private mode: play unsaved */ }
  return freshSeason();
}

export function saveSeason(season) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(season)); } catch (e) { /* unsaved */ }
}

// Sum owned gear into live modifiers, plus form/morale from dilemmas.
export function gearEffects(season) {
  const fx = { sweep: 1, glaze: 1, guide: 1, curl: 1, calm: 0, frostKeep: 0.62 };
  for (const id of season.gear) {
    const item = GEAR.find(g => g.id === id);
    if (!item) continue;
    if (item.effect === 'calm') fx.calm += item.amt;
    else fx[item.effect] += item.amt;
    if (id === 'thermos') fx.frostKeep = 0.72;
  }
  fx.guide += season.form * 0.04;
  fx.sweep += season.morale * 0.03;
  return fx;
}

export function buyGear(season, id) {
  const item = GEAR.find(g => g.id === id);
  if (!item || season.gear.includes(id) || season.gp < item.cost) return false;
  season.gp -= item.cost;
  season.gear.push(id);
  saveSeason(season);
  return true;
}

export function nextDilemma(season) {
  const d = DILEMMAS[season.dilemmaSeen % DILEMMAS.length];
  season.dilemmaSeen++;
  return d;
}

export function applyDilemma(season, fx) {
  if (fx.gp) season.gp = Math.max(0, season.gp + fx.gp);
  if (fx.form) season.form = clamp(season.form + fx.form, -3, 5);
  if (fx.morale) season.morale = clamp(season.morale + fx.morale, -3, 5);
  saveSeason(season);
}

// After a match: pay GP, unlock the next rink/rival on a win.
export function settleMatch(season, G, won) {
  const prize = won ? 240 + G.rivalIndex * 25 : 70;
  season.gp += prize + G.calledGp;
  if (won) {
    season.wins++;
    season.beatenRival = Math.max(season.beatenRival, G.rivalIndex);
    season.unlockedRink = clamp(Math.max(season.unlockedRink, G.rinkIndex + 1), 0, RINKS.length - 1);
  } else season.losses++;
  saveSeason(season);
  return prize + G.calledGp;
}

export function rivalForRink(rinkIndex) {
  const idx = RIVALS.findIndex(r => r.rink === rinkIndex);
  return idx >= 0 ? idx : Math.min(rinkIndex, RIVALS.length - 1);
}
