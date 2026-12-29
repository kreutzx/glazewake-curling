// GLAZEWAKE main: match state machine (8 ends, hammer, free-guard rule,
// called shots), sweeping that carves glaze lanes, AI turns, replay, drills,
// campaign flow, and deterministic ?shot= staging for screenshots.

import { W, H, SHEET, RINKS, RIVALS, CALLED_SHOTS, DRILLS, clamp } from './config.js';
import { makeStone, stepStones, carveGlaze, frostLanes, predictPath, scoreEnd,
         inHouse, inFreeGuardZone, distToButton, speedOf } from './physics.js';
import { chooseAiShot, aiLaunch, weightFor } from './ai.js';
import { loadSeason, saveSeason, gearEffects, buyGear, nextDilemma, applyDilemma, settleMatch, rivalForRink } from './campaign.js';
import { drawGame } from './render.js';
import { bindInput } from './input.js';
import { sfx, setMuted, startRumble, stopRumble } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

const G = {
  screen: 'title', season: loadSeason(), rinkIndex: 0, selectedRink: 0,
  rivalIndex: 0, rink: RINKS[0], rival: RIVALS[0], gearFx: null,
  end: 1, totalEnds: 8, hammer: 'you', score: { you: 0, ai: 0 }, endScores: [],
  thrown: { you: 0, ai: 0 }, throwNumber: 0, turn: 'you', phase: 'aim',
  stones: [], lanes: [], particles: [], trail: [], preview: null,
  aim: { x: SHEET.houseX, y: SHEET.centerY }, curlSpin: 1, powerTrim: 0,
  called: 'draw', message: 'Welcome to GLAZEWAKE.', toast: null,
  brush: { active: false, x: 0, y: 0, angle: 0, team: 'you' },
  replay: null, lastReplay: null, zoomHouse: false, paused: false, muted: false,
  mouse: { x: 0, y: 0 }, buttons: [], time: 0, drill: null, dilemma: null,
  bannerTitle: '', bannerSub: '', matchWon: false, calledGp: 0, purse: 0,
  lanesCarved: 0, streak: 0, bestStreak: 0, helpReturn: 'menu', staged: false,
};
G.gearFx = gearEffects(G.season);
G.selectedRink = G.season.unlockedRink;
const keysDown = new Set();
let mouseDown = false, aiTimer = 0, bannerTimer = 0, shotCtx = null, recordFrames = [], sweepSfxAt = 0;

function say(msg) { G.message = msg; statusEl.textContent = msg; }
function toast(text) { G.toast = { text, until: G.time + 2.6 }; }

function newMatch(rinkIndex, rivalIndex) {
  G.rinkIndex = rinkIndex; G.rink = RINKS[rinkIndex];
  G.rivalIndex = rivalIndex; G.rival = RIVALS[rivalIndex];
  G.gearFx = gearEffects(G.season);
  G.end = 1; G.totalEnds = 8; G.hammer = 'you';
  G.score = { you: 0, ai: 0 }; G.endScores = [];
  G.lanes = []; G.lanesCarved = 0; G.calledGp = 0; G.streak = 0; G.bestStreak = 0;
  G.drill = null; G.dilemma = null; G.zoomHouse = false; G.replay = null; G.lastReplay = null;
  G.screen = 'match';
  startEnd();
  say(`End 1 at ${G.rink.name} vs ${G.rival.name}. You have the hammer — rival throws first. Call a shot (1-4), aim, click to throw.`);
}

function startEnd() {
  G.stones = []; G.thrown = { you: 0, ai: 0 }; G.throwNumber = 0;
  G.trail = []; G.particles = []; G.brush.active = false;
  G.turn = G.hammer === 'you' ? 'ai' : 'you';
  G.phase = G.turn === 'ai' ? 'aiThink' : 'aim';
  aiTimer = 1.1;
  if (G.end > 1) {
    const before = G.lanes.length;
    G.lanes = frostLanes(G.lanes, G.gearFx.frostKeep);
    say(`End ${G.end}. Glaze lanes frost over: ${before} → ${G.lanes.length} still bite. ${G.hammer === 'you' ? 'You hold' : G.rival.name + ' holds'} the hammer.`);
  }
}

function launchVelocity() {
  const dx = G.aim.x - SHEET.hackX, dy = G.aim.y - SHEET.centerY;
  const angle = Math.atan2(dy, dx);
  const speed = weightFor(G.aim.x, G.rink.ice) * (1 + G.powerTrim);
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
}

function throwStone(team, vx, vy, spin, calledKind) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centerY);
  stone.vx = vx; stone.vy = vy; stone.spin = spin; stone.moving = true; stone.thrown = true;
  G.stones.push(stone);
  G.thrown[team]++; G.throwNumber = G.thrown.you + G.thrown.ai - 1;
  shotCtx = {
    team, stone, called: calledKind, throwIndex: G.throwNumber,
    guardsBefore: G.stones.filter(s => s !== stone && s.inPlay && s.team !== team && inFreeGuardZone(s))
                          .map(s => ({ stone: s, x: s.x, y: s.y })),
    rivalInHouseBefore: G.stones.filter(s => s.inPlay && s.team !== team && inHouse(s)).map(s => s.id),
    rivalInPlayBefore: G.stones.filter(s => s.inPlay && s.team !== team).map(s => s.id),
    aiSweep: team === 'ai' && Math.random() < (shotCtx?.aiSweepChance ?? 0.5),
  };
  recordFrames = [];
  G.phase = 'running';
  G.brush.lastX = null;
  sfx.throwStone(); startRumble();
  if (team === 'you') say('Stone away! Hold SPACE / mouse to sweep — carve glaze, float over lanes.');
}

function playerThrow() {
  if (G.phase !== 'aim' || G.turn !== 'you' || G.paused || G.dilemma) return;
  const v = launchVelocity();
  throwStone('you', v.vx, v.vy, G.curlSpin, G.called);
}

function aiThrow() {
  const choice = chooseAiShot(G);
  const launch = aiLaunch(G, choice);
  shotCtx = { aiSweepChance: launch.sweepChance };
  say(`${G.rival.name} calls ${choice.kind.toUpperCase()}…`);
  throwStone('ai', launch.vx, launch.vy, launch.spin, choice.kind);
}

function resolveShot() {
  stopRumble(); G.brush.active = false;
  const { team, stone } = shotCtx;
  // Hog rule: a thrown stone stopping short of the hog line comes off.
  if (stone.inPlay && stone.x <= SHEET.hogX) {
    stone.inPlay = false;
    say(team === 'you' ? 'Hogged! Short of the hog line — stone removed.' : `${G.rival.name} hogs it. Stone removed.`);
    sfx.bad();
  }
  // Free-guard rule: protected guards removed in the first five throws return.
  if (shotCtx.throwIndex < 5) {
    for (const g of shotCtx.guardsBefore) {
      if (!g.stone.inPlay) {
        g.stone.inPlay = true; g.stone.x = g.x; g.stone.y = g.y; g.stone.vx = g.stone.vy = 0;
        stone.inPlay = false;
        say('FREE-GUARD RULE! That guard was protected — restored, and the shooter comes off.');
        toast('⚖ FREE-GUARD RULE');
        sfx.bad();
      }
    }
  }
  if (G.drill) return resolveDrillShot();
  if (team === 'you') judgeCalledShot();
  G.lastReplay = recordFrames.length > 4 ? recordFrames : G.lastReplay;
  advanceTurn();
}

function judgeCalledShot() {
  const { stone, called } = shotCtx;
  const rivalNow = G.stones.filter(s => s.team === 'ai');
  let made = false;
  if (called === 'draw') made = stone.inPlay && inHouse(stone);
  if (called === 'guard') made = stone.inPlay && inFreeGuardZone(stone);
  if (called === 'takeout') made = shotCtx.rivalInPlayBefore.some(id => {
    const s = rivalNow.find(r => r.id === id); return s && !s.inPlay;
  }) || shotCtx.rivalInHouseBefore.some(id => {
    const s = rivalNow.find(r => r.id === id); return s && (!s.inPlay || !inHouse(s));
  });
  if (called === 'freeze') {
    const shot = G.stones.filter(s => s.inPlay && s.team === 'ai' && inHouse(s))
                          .sort((a, b) => distToButton(a) - distToButton(b))[0];
    made = stone.inPlay && inHouse(stone) && shot &&
           Math.hypot(stone.x - shot.x, stone.y - shot.y) < SHEET.stoneR * 2 + 16;
  }
  const def = CALLED_SHOTS.find(c => c.id === called);
  if (made) {
    G.streak++; G.bestStreak = Math.max(G.bestStreak, G.streak);
    const gp = def.gp + (G.streak - 1) * 10;
    G.calledGp += gp;
    toast(`✓ CALLED ${def.label}! +${gp} GP${G.streak > 1 ? ` · streak ×${G.streak}` : ''}`);
    say(`Called ${def.label} — made it! +${gp} GP banked.`);
    sfx.called(); burst(stone.x, stone.y, '#3fe0a0');
  } else {
    G.streak = 0;
    say(`Called ${def.label} — not this time. The ice keeps the GP.`);
  }
}

function advanceTurn() {
  const total = G.thrown.you + G.thrown.ai;
  if (total >= 16) return finishEnd();
  G.turn = G.turn === 'you' ? 'ai' : 'you';
  if (G.turn === 'ai') { G.phase = 'aiThink'; aiTimer = 1.0; }
  else {
    G.phase = 'aim';
    const shot = G.stones.filter(s => s.inPlay && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b))[0];
    say(shot ? `Your throw ${G.thrown.you + 1}/8. Shot stone: ${shot.team === 'you' ? 'yours (red)' : 'rival (yellow)'}. Glaze lanes on sheet: ${G.lanes.length}.`
             : `Your throw ${G.thrown.you + 1}/8. House is empty — draw one in.`);
  }
}

function finishEnd() {
  const result = scoreEnd(G.stones);
  const row = { you: 0, ai: 0 };
  if (result.team) {
    row[result.team] = result.points;
    G.score[result.team] += result.points;
    G.hammer = result.team === 'you' ? 'ai' : 'you';
    G.bannerTitle = result.team === 'you' ? `END ${G.end}: YOU SCORE ${result.points}` : `END ${G.end}: ${G.rival.name.toUpperCase()} SCORES ${result.points}`;
    G.bannerSub = `YOU ${G.score.you} — ${G.score.ai} ${G.rival.name.toUpperCase()} · hammer to ${G.hammer === 'you' ? 'YOU' : G.rival.name}`;
    if (result.team === 'you') sfx.score();
  } else {
    G.bannerTitle = `END ${G.end}: BLANK END`;
    G.bannerSub = `No score. Hammer stays with ${G.hammer === 'you' ? 'YOU' : G.rival.name}. YOU ${G.score.you} — ${G.score.ai} RIVAL`;
  }
  G.endScores[G.end - 1] = row;
  G.phase = 'endBanner'; bannerTimer = 4.5;
  say(G.bannerTitle + '. ' + G.bannerSub);
}

function continueAfterEnd() {
  if (G.end >= G.totalEnds) {
    if (G.score.you === G.score.ai) { G.totalEnds++; G.end++; startEnd(); say('Tied! Extra end — winner takes the match.'); return; }
    return finishMatch();
  }
  G.end++; startEnd();
}

function finishMatch() {
  G.matchWon = G.score.you > G.score.ai;
  G.purse = settleMatch(G.season, G, G.matchWon);
  G.screen = 'matchEnd'; G.phase = 'over';
  say(G.matchWon ? `You win ${G.score.you}–${G.score.ai}! +${G.purse} GP.` : `${G.rival.name} wins ${G.score.ai}–${G.score.you}. +${G.purse} GP for the effort.`);
  if (G.matchWon) sfx.score();
}

// ---------- drills ----------
function startDrill(id) {
  const def = DRILLS.find(d => d.id === id);
  G.rink = RINKS[G.season.unlockedRink]; G.rinkIndex = G.season.unlockedRink;
  G.rival = RIVALS[0]; G.gearFx = gearEffects(G.season);
  G.drill = { def, thrown: 0, hits: 0 };
  G.end = 1; G.hammer = 'you'; G.score = { you: 0, ai: 0 }; G.endScores = [];
  G.thrown = { you: 0, ai: 0 }; G.lanes = []; G.turn = 'you'; G.phase = 'aim'; G.screen = 'match';
  G.stones = [];
  const place = (team, x, y) => { const s = makeStone(team, x, y); s.thrown = true; G.stones.push(s); };
  if (id === 'takeout') { place('ai', 782, 356); place('ai', 824, 398); place('ai', 748, 410); }
  if (id === 'freeze') place('ai', 786, 364);
  say(`Drill: ${def.name}. ${def.blurb} Stone 1/${def.stones} — aim and click.`);
}
function resolveDrillShot() {
  const d = G.drill, stone = shotCtx.stone;
  if (stone.inPlay && stone.x <= SHEET.hogX) stone.inPlay = false;
  let hit = false;
  if (d.def.id === 'draw') hit = stone.inPlay && inHouse(stone);
  if (d.def.id === 'guard') hit = stone.inPlay && inFreeGuardZone(stone);
  if (d.def.id === 'takeout') hit = shotCtx.rivalInPlayBefore.some(id => { const s = G.stones.find(r => r.id === id); return s && !s.inPlay; });
  if (d.def.id === 'freeze') {
    const t = G.stones.find(s => s.team === 'ai' && s.inPlay);
    hit = stone.inPlay && t && Math.hypot(stone.x - t.x, stone.y - t.y) < SHEET.stoneR * 2 + 16;
    if (hit && d.hits === 0) { const s2 = makeStone('ai', 820, 402); s2.thrown = true; G.stones.push(s2); }
  }
  d.thrown++; if (hit) { d.hits++; toast(`✓ Drill hit ${d.hits}`); sfx.called(); }
  if (d.thrown >= d.def.stones) {
    const prev = G.season.drillBest[d.def.id] || 0;
    G.season.drillBest[d.def.id] = Math.max(prev, d.hits);
    G.season.gp += d.hits * 25; saveSeason(G.season);
    say(`Drill done: ${d.hits}/${d.def.stones} hits, +${d.hits * 25} GP. Best: ${G.season.drillBest[d.def.id]}.`);
    toast(`DRILL ${d.hits}/${d.def.stones} · +${d.hits * 25} GP`);
    G.drill = null; G.screen = 'drills'; G.phase = 'aim';
  } else {
    G.phase = 'aim'; G.turn = 'you';
    say(`Drill stone ${d.thrown + 1}/${d.def.stones}. Hits so far: ${d.hits}.`);
  }
}

// ---------- update ----------
function burst(x, y, color) {
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * 6.28, v = 40 + Math.random() * 130;
    G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 3, life: 0.8, color });
  }
}

function update(dt) {
  G.time += dt;
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const t of G.trail) t.life -= dt * 0.55;
  G.trail = G.trail.filter(t => t.life > 0);
  if (G.staged || G.paused) return;
  if (G.replay) {
    G.replay.i += dt * 30;
    if (G.replay.i >= G.replay.frames.length) G.replay = null;
  }
  if (G.phase === 'aiThink' && G.screen === 'match') {
    aiTimer -= dt; if (aiTimer <= 0) aiThrow();
  }
  if (G.phase === 'endBanner') { bannerTimer -= dt; if (bannerTimer <= 0) continueAfterEnd(); }
  if (G.phase === 'aim' && G.turn === 'you') {
    const v = launchVelocity();
    const steps = Math.round(64 * G.gearFx.guide);
    G.preview = predictPath(SHEET.hackX, SHEET.centerY, v.vx, v.vy, G.curlSpin, G.lanes,
      { ice: G.rink.ice, sweepPower: G.gearFx.sweep, glazePower: G.gearFx.glaze, curlPower: G.gearFx.curl }, steps);
  } else G.preview = null;

  if (G.phase !== 'running') { G.brush.active = false; return; }
  const moving = G.stones.filter(s => s.inPlay && s.moving);
  const hero = moving.sort((a, b) => speedOf(b) - speedOf(a))[0];
  const wantSweep = hero && ((hero.team === 'you' && (keysDown.has('Space') || mouseDown)) ||
                             (hero.team === 'ai' && shotCtx.aiSweep && hero.x > 240 && hero.x < SHEET.houseX));
  G.brush.active = !!wantSweep;
  if (wantSweep && hero) {
    const sp = speedOf(hero) || 1;
    const ux = hero.vx / sp, uy = hero.vy / sp;
    const side = hero.team === 'you' ? clamp((G.mouse.y - hero.y) * 0.45, -42, 42) : 0;
    G.brush.x = hero.x + ux * 48 - uy * side;
    G.brush.y = hero.y + uy * 48 + ux * side;
    G.brush.angle = Math.atan2(uy, ux);
    G.brush.team = hero.team;
    if (G.brush.lastX != null && Math.hypot(G.brush.x - G.brush.lastX, G.brush.y - G.brush.lastY) > 15) {
      const seg = carveGlaze(G.lanes, G.brush.lastX, G.brush.lastY, G.brush.x, G.brush.y,
                             hero.team, 0.9 * (hero.team === 'you' ? G.gearFx.glaze : 1));
      if (seg) { seg.bornStone = hero.id; if (hero.team === 'you') G.lanesCarved++; }
      G.brush.lastX = G.brush.x; G.brush.lastY = G.brush.y;
    } else if (G.brush.lastX == null) { G.brush.lastX = G.brush.x; G.brush.lastY = G.brush.y; }
    G.trail.push({ x: G.brush.x + (Math.random() * 30 - 15), y: G.brush.y + 12, life: 1 });
    if (G.time > sweepSfxAt) { sfx.sweep(); sweepSfxAt = G.time + 0.22; }
  } else G.brush.lastX = null;

  const events = stepStones(G.stones, G.lanes, dt, {
    ice: G.rink.ice, sweeping: !!wantSweep, sweepingTeam: hero?.team,
    sweepPower: G.gearFx.sweep, glazePower: G.gearFx.glaze, curlPower: G.gearFx.curl,
  });
  for (const e of events) if (e.type === 'hit' && e.power > 26) { sfx.clack(clamp(e.power / 220, 0.2, 1.4)); burst((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, '#ffffff'); }
  recordFrames.push(G.stones.filter(s => s.inPlay).map(s => ({ ...s })));
  if (!G.stones.some(s => s.inPlay && s.moving)) resolveShot();
}

// ---------- actions ----------
function doAction(action) {
  sfx.click();
  if (action === 'menu') { G.screen = 'title'; G.drill = null; G.dilemma = null; stopRumble(); }
  else if (action === 'quickMatch') newMatch(G.season.unlockedRink, rivalForRink(G.season.unlockedRink));
  else if (action === 'campaign') {
    G.screen = 'campaign'; G.selectedRink = G.season.unlockedRink;
    if (!G.dilemma && G.phase === 'over') { G.dilemma = nextDilemma(G.season); }
  }
  else if (action === 'playRink') newMatch(G.selectedRink, rivalForRink(G.selectedRink));
  else if (action.startsWith('rink:')) G.selectedRink = +action.slice(5);
  else if (action === 'gear') G.screen = 'gear';
  else if (action === 'drills') G.screen = 'drills';
  else if (action === 'help') { G.helpReturn = 'menu'; G.screen = 'help'; }
  else if (action === 'helpFromMatch') { G.helpReturn = 'match'; G.screen = 'help'; }
  else if (action === 'match') G.screen = 'match';
  else if (action === 'rematch') newMatch(G.rinkIndex, G.rivalIndex);
  else if (action.startsWith('buy:')) { if (buyGear(G.season, action.slice(4))) { G.gearFx = gearEffects(G.season); toast('Gear bought!'); } else { sfx.bad(); toast('Not enough GP'); } }
  else if (action.startsWith('drill:')) startDrill(action.slice(6));
  else if (action.startsWith('call:')) { G.called = action.slice(5); say(`Called: ${G.called.toUpperCase()} — ${CALLED_SHOTS.find(c => c.id === G.called).blurb}.`); }
  else if (action === 'curl') { G.curlSpin *= -1; say(G.curlSpin > 0 ? 'Curl: in-turn (bends down-sheet).' : 'Curl: out-turn (bends up-sheet).'); }
  else if (action === 'replay') startReplay();
  else if (action === 'pause') G.paused = !G.paused;
  else if (action === 'mute') { G.muted = !G.muted; setMuted(G.muted); }
  else if (action === 'continueEnd') continueAfterEnd();
  else if (action === 'dilemma:a' || action === 'dilemma:b') {
    const pick = action.endsWith(':a') ? G.dilemma.a : G.dilemma.b;
    applyDilemma(G.season, pick[1]); G.gearFx = gearEffects(G.season);
    toast(`“${pick[0]}” — done.`); G.dilemma = null;
    if (G.screen === 'matchEnd') { G.screen = 'campaign'; G.selectedRink = G.season.unlockedRink; }
  }
}
function startReplay() {
  if (G.lastReplay && G.phase !== 'running') { G.replay = { frames: G.lastReplay, i: 0 }; say('Replaying the last shot.'); }
  else say('No shot to replay yet — throw one first.');
}

bindInput(canvas, {
  keysDown,
  move(p) {
    G.mouse = p;
    if (G.phase === 'aim' && G.turn === 'you' && p.x > SHEET.x && p.x < SHEET.x + SHEET.w)
      G.aim = { x: clamp(p.x, 240, 952), y: clamp(p.y, SHEET.y + 24, SHEET.y + SHEET.h - 24) };
  },
  down(p) {
    G.mouse = p; mouseDown = true;
    const hit = [...G.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { doAction(hit.action); return; }
    if (G.screen === 'match' && G.phase === 'aim' && G.turn === 'you' && !G.dilemma) playerThrow();
  },
  up() { mouseDown = false; },
  key(code, isDown) {
    if (!isDown) return;
    if (code === 'Space' && G.screen === 'match' && G.phase === 'aim') playerThrow();
    else if (code === 'Enter' && G.screen === 'match') playerThrow();
    else if (code === 'KeyA') doAction('curl');
    else if (code === 'KeyD') doAction('curl');
    else if (code === 'KeyW') { G.powerTrim = clamp(G.powerTrim + 0.02, -0.14, 0.2); say(`Weight ${G.powerTrim >= 0 ? '+' : ''}${Math.round(G.powerTrim * 100)}%`); }
    else if (code === 'KeyS') { G.powerTrim = clamp(G.powerTrim - 0.02, -0.14, 0.2); say(`Weight ${G.powerTrim >= 0 ? '+' : ''}${Math.round(G.powerTrim * 100)}%`); }
    else if (code.startsWith('Digit')) { const c = CALLED_SHOTS[+code.slice(5) - 1]; if (c) doAction('call:' + c.id); }
    else if (code === 'KeyR') startReplay();
    else if (code === 'KeyZ') { G.zoomHouse = !G.zoomHouse; }
    else if (code === 'KeyP') G.paused = !G.paused;
    else if (code === 'KeyM') doAction('mute');
    else if (code === 'KeyH') { G.helpReturn = G.screen === 'match' ? 'match' : 'menu'; G.screen = 'help'; }
    else if (code === 'Escape') doAction('menu');
    else if (code.startsWith('Arrow')) {
      const d = 14;
      if (code === 'ArrowLeft') G.aim.x -= d; if (code === 'ArrowRight') G.aim.x += d;
      if (code === 'ArrowUp') G.aim.y -= d; if (code === 'ArrowDown') G.aim.y += d;
      G.aim.x = clamp(G.aim.x, 240, 952); G.aim.y = clamp(G.aim.y, SHEET.y + 24, SHEET.y + SHEET.h - 24);
    }
  },
});

// Space both throws (from aim) and sweeps (while running): the key handler
// above throws on keydown; holding it then sweeps via keysDown. 

// ---------- deterministic screenshot staging ----------
function stageMatch(zoom) {
  G.rinkIndex = 5; G.rink = RINKS[5]; G.rivalIndex = 5; G.rival = RIVALS[5];
  G.season = { ...G.season, gp: 640, unlockedRink: 5, beatenRival: 4, wins: 6, losses: 2 };
  G.gearFx = gearEffects(G.season);
  G.screen = 'match'; G.end = zoom ? 7 : 6; G.hammer = 'you';
  G.score = zoom ? { you: 6, ai: 5 } : { you: 5, ai: 4 };
  G.endScores = [{ you: 2, ai: 0 }, { you: 0, ai: 1 }, { you: 1, ai: 0 }, { you: 0, ai: 2 }, { you: 2, ai: 1 }];
  if (zoom) G.endScores.push({ you: 1, ai: 1 });
  G.thrown = { you: 6, ai: 6 }; G.turn = 'you'; G.phase = 'running'; G.called = 'freeze';
  G.zoomHouse = !!zoom; G.staged = true;
  const place = (team, x, y, extra = {}) => { const s = makeStone(team, x, y); Object.assign(s, extra); G.stones.push(s); return s; };
  G.stones = [];
  place('ai', 782, 354); place('you', 808, 390); place('you', 746, 328);
  place('ai', 840, 406); place('you', 700, 432); place('ai', 722, 298);
  place('you', 602, 338); place('ai', 564, 404);
  const runner = zoom ? place('you', 566, 298, { moving: true, vx: 210, vy: 26, onGlaze: 0.7 })
                      : place('you', 438, 316, { moving: true, vx: 210, vy: 26, onGlaze: 0.7 });
  const lane = (pts, team, strength) => {
    for (let i = 0; i < pts.length - 1; i++)
      G.lanes.push({ x1: pts[i][0], y1: pts[i][1], x2: pts[i + 1][0], y2: pts[i + 1][1], team, strength });
  };
  G.lanes = [];
  lane([[268, 438], [392, 414], [516, 396], [640, 382], [742, 368]], 'you', 0.95);
  lane([[300, 292], [428, 316], [556, 340], [676, 356], [768, 362]], 'ai', 0.85);
  lane([[624, 466], [726, 440], [826, 416], [902, 398]], 'you', 0.8);
  lane([[356, 512], [486, 478], [612, 448]], 'ai', 0.65);
  G.brush = { active: true, x: runner.x + 52, y: runner.y + 8, angle: 0.12, team: 'you', lastX: null };
  G.trail = Array.from({ length: 26 }, (_, i) => ({
    x: runner.x + 40 - i * 9, y: runner.y + 16 + Math.sin(i * 0.7) * 9, life: 1 - i / 30 }));
  G.particles = Array.from({ length: 18 }, (_, i) => ({
    x: runner.x + 30 - i * 7, y: runner.y + 26 + (i % 5) * 4, vx: 0, vy: 0, r: 2.4, life: 0.9, color: '#bff3ff' }));
  say(zoom ? 'HOUSE ZOOM · End 7 — your freeze is running over rival glaze. Sweep to float it home!'
           : 'END 6 · Freeze called! Hold SPACE to sweep — carve glaze, float over the gold lane.');
  G.toast = { text: '✓ CALLED DRAW +40 GP · streak ×2', until: 1e9 };
}
const shot = params.get('shot');
if (shot === 'match') stageMatch(false);
else if (shot === 'house') stageMatch(true);
else if (shot === 'campaign') {
  stageMatch(false); G.staged = true; G.screen = 'campaign'; G.selectedRink = 5; G.toast = null;
}
else if (shot === 'title') { stageMatch(false); G.screen = 'title'; G.toast = null; G.brush.active = false; G.trail = []; G.particles = []; }
window.__glazewake = G;

// ---------- canvas fit + loop ----------
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
}
addEventListener('resize', resize); resize();
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  update(dt);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  const ox = (canvas.width - W * scale) / 2, oy = (canvas.height - H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#060d18'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  drawGame(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
