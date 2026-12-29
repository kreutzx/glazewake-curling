// GLAZEWAKE render: every pixel. Top-down sheet with the house, stones from
// both teams, brush trail, glaze lanes, house-zoom inset, and the end /
// hammer / score board — plus title, campaign, gear, drills and help.

import { W, H, SHEET, TEAMS, CALLED_SHOTS, RINKS, RIVALS, GEAR, DRILLS, clamp, mulberry } from './config.js';
import { inHouse } from './physics.js';

const INK = '#eaf4ff', DIM = '#9db8d2', PANEL = 'rgba(10,24,42,0.92)', CYAN = '#39d5e8', GOLD = '#f2c531';
const speckleRng = mulberry(20261228);
const SPECKLES = Array.from({ length: 520 }, () => ({ x: speckleRng(), y: speckleRng(), r: 0.6 + speckleRng() * 1.8, a: 0.05 + speckleRng() * 0.16 }));

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function txt(ctx, s, x, y, size = 15, color = INK, align = 'left', weight = 700) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, Segoe UI, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function btn(ctx, G, x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.active ? '#1d6f8e' : hover ? '#1a3a5c' : '#12283f';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.active ? CYAN : 'rgba(120,180,230,0.45)'; ctx.lineWidth = opts.active ? 2.4 : 1.2; ctx.stroke();
  txt(ctx, label, x + w / 2, y + h / 2, opts.size || 15, opts.color || INK, 'center', 800);
  G.buttons.push({ x, y, w, h, action });
  return hover;
}

export function drawGame(ctx, G) {
  G.buttons = [];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, G.rink.sky); sky.addColorStop(1, '#060d18');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (G.screen === 'title') return drawTitle(ctx, G);
  if (G.screen === 'campaign') return drawCampaign(ctx, G);
  if (G.screen === 'gear') return drawGear(ctx, G);
  if (G.screen === 'drills') return drawDrills(ctx, G);
  if (G.screen === 'help') return drawHelp(ctx, G);
  drawMatch(ctx, G);
}

// ---------- the sheet ----------
function drawSheet(ctx, G, zoom) {
  const { x, y, w, h } = SHEET;
  ctx.save();
  rr(ctx, x, y, w, h, 18); ctx.clip();
  if (zoom) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(1.85, 1.85); ctx.translate(-SHEET.houseX + 60, -SHEET.houseY); }
  const ice = ctx.createLinearGradient(x, y, x + w, y + h);
  ice.addColorStop(0, G.rink.iceCol); ice.addColorStop(0.55, '#eef7fc'); ice.addColorStop(1, G.rink.deep);
  ctx.fillStyle = ice; ctx.fillRect(x - 400, y - 300, w + 800, h + 600);
  for (const s of SPECKLES) {
    ctx.fillStyle = `rgba(90,140,180,${s.a})`;
    ctx.beginPath(); ctx.arc(x + s.x * w, y + s.y * h, s.r, 0, 6.29); ctx.fill();
  }
  // Free-guard zone tint.
  ctx.fillStyle = 'rgba(57,213,232,0.13)';
  ctx.fillRect(SHEET.hogX, y, SHEET.houseX - SHEET.rings[0] - SHEET.hogX, h);
  // Lines: centre, hog, tee, back.
  ctx.strokeStyle = 'rgba(40,90,140,0.55)'; ctx.lineWidth = 2;
  line(ctx, x, SHEET.centerY, x + w, SHEET.centerY);
  ctx.strokeStyle = 'rgba(200,60,60,0.75)'; ctx.lineWidth = 4;
  line(ctx, SHEET.hogX, y, SHEET.hogX, y + h);
  line(ctx, SHEET.backX, y, SHEET.backX, y + h);
  ctx.strokeStyle = 'rgba(40,90,140,0.5)'; ctx.lineWidth = 2;
  line(ctx, SHEET.houseX, y, SHEET.houseX, y + h);
  line(ctx, 196, y, 196, y + h); // near hog line
  txt(ctx, 'HOG LINE', SHEET.hogX - 6, y + 18, 12, 'rgba(160,40,40,0.9)', 'right', 800);
  txt(ctx, 'FREE-GUARD ZONE', (SHEET.hogX + SHEET.houseX - SHEET.rings[0]) / 2, y + h - 16, 12, 'rgba(20,110,140,0.95)', 'center', 800);
  txt(ctx, 'BACK LINE', SHEET.backX + 4, y + 18, 11, 'rgba(160,40,40,0.9)', 'left', 800);
  // Hack.
  ctx.fillStyle = '#33506e'; rr(ctx, SHEET.hackX - 26, SHEET.centerY - 22, 12, 44, 4); ctx.fill();
  txt(ctx, 'HACK', SHEET.hackX - 20, SHEET.centerY + 40, 11, 'rgba(40,80,120,0.9)', 'center', 800);
  drawHouse(ctx, G, SHEET.houseX, SHEET.houseY, 1);
  drawGlazeLanes(ctx, G);
  drawBrushTrail(ctx, G);
  if (G.preview && G.phase === 'aim' && G.turn === 'you') drawPreview(ctx, G);
  for (const s of G.stones) if (s.inPlay) drawStone(ctx, s, 1);
  if (G.replay) drawReplayGhost(ctx, G);
  if (G.brush.active) drawBrush(ctx, G);
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,200,240,0.65)'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 18); ctx.stroke();
  if (zoom) txt(ctx, 'HOUSE ZOOM — Z to return', x + 16, y + 22, 15, '#0d3a52', 'left', 900);
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function drawHouse(ctx, G, cx, cy, scale) {
  const cols = [G.rink.accent, '#f4f9fc', '#d63b3b', '#f4f9fc'];
  SHEET.rings.forEach((r, i) => {
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.arc(cx, cy, r * scale, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(30,70,110,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  ctx.fillStyle = '#d63b3b'; ctx.beginPath(); ctx.arc(cx, cy, 5 * scale, 0, 6.29); ctx.fill();
  if (scale === 1) txt(ctx, 'THE HOUSE', cx, cy - SHEET.rings[0] - 14, 13, 'rgba(20,70,110,0.95)', 'center', 900);
}

// The signature: permanent glassy lanes carved by sweeping. Cyan = yours,
// gold = the rival's. Brightness is lane strength; they frost between ends.
function drawGlazeLanes(ctx, G) {
  ctx.lineCap = 'round';
  for (const seg of G.lanes) {
    const a = clamp(seg.strength, 0, 1);
    ctx.strokeStyle = seg.team === 'you' ? `rgba(30,190,225,${0.34 * a})` : `rgba(240,180,30,${0.34 * a})`;
    ctx.lineWidth = 26; line(ctx, seg.x1, seg.y1, seg.x2, seg.y2);
    ctx.strokeStyle = seg.team === 'you' ? `rgba(190,250,255,${0.85 * a})` : `rgba(255,240,190,${0.85 * a})`;
    ctx.lineWidth = 7; line(ctx, seg.x1, seg.y1, seg.x2, seg.y2);
    ctx.strokeStyle = seg.team === 'you' ? `rgba(10,120,170,${0.5 * a})` : `rgba(170,120,10,${0.5 * a})`;
    ctx.lineWidth = 1.6; line(ctx, seg.x1, seg.y1 - 9, seg.x2, seg.y2 - 9);
    line(ctx, seg.x1, seg.y1 + 9, seg.x2, seg.y2 + 9);
  }
}

function drawBrushTrail(ctx, G) {
  for (const p of G.trail) {
    ctx.fillStyle = `rgba(255,255,255,${0.5 * p.life})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3 + 7 * (1 - p.life), 0, 6.29); ctx.fill();
  }
  for (const p of G.particles) {
    ctx.fillStyle = p.color; ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
  }
}

function drawPreview(ctx, G) {
  ctx.fillStyle = 'rgba(13,80,120,0.85)';
  G.preview.forEach((p, i) => {
    if (i % 2) return;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, 6.29); ctx.fill();
  });
  const end = G.preview[G.preview.length - 1];
  if (end) {
    ctx.strokeStyle = '#0d5078'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(end.x, end.y, SHEET.stoneR, 0, 6.29); ctx.stroke();
    txt(ctx, 'stops here*', end.x, end.y - 30, 12, '#0d5078', 'center', 800);
  }
  // Aim reticle.
  ctx.strokeStyle = '#c22e2e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(G.aim.x, G.aim.y, 13, 0, 6.29); ctx.stroke();
  line(ctx, G.aim.x - 19, G.aim.y, G.aim.x - 7, G.aim.y); line(ctx, G.aim.x + 7, G.aim.y, G.aim.x + 19, G.aim.y);
  line(ctx, G.aim.x, G.aim.y - 19, G.aim.x, G.aim.y - 7); line(ctx, G.aim.x, G.aim.y + 7, G.aim.x, G.aim.y + 19);
}

export function drawStone(ctx, s, scale = 1) {
  const r = SHEET.stoneR * scale, team = TEAMS[s.team];
  ctx.fillStyle = 'rgba(20,50,80,0.30)';
  ctx.beginPath(); ctx.ellipse(s.x + 4 * scale, s.y + 6 * scale, r, r * 0.72, 0, 0, 6.29); ctx.fill();
  const g = ctx.createRadialGradient(s.x - r * 0.4, s.y - r * 0.4, r * 0.2, s.x, s.y, r);
  g.addColorStop(0, '#f2f5f7'); g.addColorStop(0.65, '#aeb9c2'); g.addColorStop(1, '#6d7b88');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#46545f'; ctx.lineWidth = 1.6 * scale; ctx.stroke();
  ctx.strokeStyle = team.color; ctx.lineWidth = 5.5 * scale;
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.68, 0, 6.29); ctx.stroke();
  // Handle, rotated by the stone's spin angle.
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  ctx.strokeStyle = team.dark; ctx.lineWidth = 5 * scale; ctx.lineCap = 'round';
  line(ctx, -r * 0.45, 0, r * 0.45, 0);
  ctx.strokeStyle = team.handle; ctx.lineWidth = 3 * scale;
  line(ctx, -r * 0.45, -1.5 * scale, r * 0.45, -1.5 * scale);
  ctx.restore();
  if (s.onGlaze > 0.08) {
    ctx.strokeStyle = `rgba(40,200,240,${clamp(s.onGlaze, 0, 0.95)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 5, 0, 6.29); ctx.stroke();
    txt(ctx, 'ON GLAZE!', s.x, s.y + r + 15, 12, '#0a6d96', 'center', 900);
  }
}

function drawBrush(ctx, G) {
  const b = G.brush;
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  line(ctx, 0, 0, 58, -64);
  ctx.fillStyle = b.team === 'you' ? '#e33b3b' : '#f2c531';
  rr(ctx, -30, -9, 60, 18, 6); ctx.fill();
  ctx.fillStyle = '#f7e8c8';
  for (let i = -26; i <= 26; i += 6) ctx.fillRect(i, 8, 3.4, 9 + Math.sin(G.time * 40 + i) * 3);
  ctx.restore();
  txt(ctx, 'SWEEPING + GLAZE', b.x, b.y - 52, 14, '#0a5d80', 'center', 900);
}

function drawReplayGhost(ctx, G) {
  const frame = G.replay.frames[Math.floor(G.replay.i)];
  if (!frame) return;
  ctx.globalAlpha = 0.55;
  for (const s of frame) drawStone(ctx, s, 1);
  ctx.globalAlpha = 1;
  txt(ctx, 'REPLAY — last shot', SHEET.x + 16, SHEET.y + SHEET.h - 20, 15, '#0d3a52', 'left', 900);
}

// ---------- match screen ----------
function drawMatch(ctx, G) {
  drawTopBar(ctx, G);
  drawSheet(ctx, G, G.zoomHouse);
  drawSidePanel(ctx, G);
  // Bottom strip: message + controls.
  ctx.fillStyle = PANEL; rr(ctx, 36, 658, 1208, 50, 12); ctx.fill();
  txt(ctx, G.message, 56, 674, 15.5, INK, 'left', 800);
  txt(ctx, 'Mouse aim · Click throw · Hold SPACE sweep+glaze · A/D curl · 1-4 call shot · R replay · Z zoom', 1224, 697, 12, DIM, 'right', 600);
  if (G.toast && G.time < G.toast.until) {
    ctx.fillStyle = 'rgba(8,60,40,0.94)'; rr(ctx, 300, 116, 430, 46, 12); ctx.fill();
    ctx.strokeStyle = '#3fe0a0'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, G.toast.text, 515, 139, 18, '#c9ffe4', 'center', 900);
  }
  if (G.phase === 'endBanner') overlay(ctx, G, G.bannerTitle, G.bannerSub, 'CONTINUE', 'continueEnd');
  if (G.screen === 'matchEnd') drawMatchEnd(ctx, G);
  if (G.dilemma) drawDilemma(ctx, G);
  if (G.paused) overlay(ctx, G, 'PAUSED', 'The ice waits. Glaze lanes hold their shine.', 'RESUME', 'pause');
}

function drawTopBar(ctx, G) {
  ctx.fillStyle = PANEL; rr(ctx, 36, 14, 1208, 68, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(120,190,240,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  txt(ctx, 'GLAZEWAKE', 56, 38, 27, CYAN, 'left', 900);
  txt(ctx, `${G.rink.name} · vs ${G.rival.name}`, 56, 64, 13, DIM, 'left', 600);
  const hammerTxt = G.hammer === 'you' ? 'HAMMER: YOU' : `HAMMER: ${G.rival.name.split(' ')[0].toUpperCase()}`;
  const mid = G.drill ? `DRILL · ${G.drill.def.name}` :
    `END ${G.end} / ${G.totalEnds || 8}   ·   ${hammerTxt}   ·   YOU ${G.score.you} — ${G.score.ai} ${G.rival.name.split(' ')[0].toUpperCase()}`;
  txt(ctx, mid, 640, 48, 25, INK, 'center', 900);
  txt(ctx, `${G.season.gp} GP`, 1010, 48, 19, GOLD, 'center', 900);
  btn(ctx, G, 1066, 26, 52, 44, G.paused ? '▶' : '❚❚', 'pause', { size: 15 });
  btn(ctx, G, 1126, 26, 52, 44, '?', 'helpFromMatch', { size: 19 });
  btn(ctx, G, 1186, 26, 44, 44, G.muted ? '✕♪' : '♪', 'mute', { size: 16 });
}

function drawSidePanel(ctx, G) {
  const px = 956, pw = 288;
  ctx.fillStyle = PANEL; rr(ctx, px, 96, pw, 552, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,190,240,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Scoreboard grid: ends 1-8 + total, hammer marked.
  txt(ctx, 'SCORE', px + 16, 118, 12, DIM, 'left', 900);
  const gx = px + 78, cw = 20;
  for (let e = 0; e < 8; e++) txt(ctx, String(e + 1), gx + e * cw + cw / 2, 118, 12, e + 1 === G.end ? CYAN : DIM, 'center', 800);
  txt(ctx, 'Σ', gx + 8 * cw + 12, 118, 13, GOLD, 'center', 900);
  [['you', TEAMS.you.color], ['ai', TEAMS.ai.color]].forEach(([team, col], row) => {
    const y = 142 + row * 27;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px + 22, y, 8, 0, 6.29); ctx.fill();
    txt(ctx, team === 'you' ? 'YOU' : 'RIV', px + 36, y, 12, INK, 'left', 900);
    if (G.hammer === team) txt(ctx, '🔨', px + 71, y, 10, GOLD, 'center');
    for (let e = 0; e < 8; e++) {
      const v = G.endScores[e] ? G.endScores[e][team] : (e + 1 === G.end ? '·' : '');
      txt(ctx, String(v), gx + e * cw + cw / 2, y, 14, INK, 'center', 800);
    }
    txt(ctx, String(G.score[team]), gx + 8 * cw + 12, y, 17, GOLD, 'center', 900);
  });
  // Stones remaining pips.
  txt(ctx, 'STONES LEFT', px + 16, 204, 12, DIM, 'left', 900);
  [['you', 226], ['ai', 248]].forEach(([team, y]) => {
    txt(ctx, team === 'you' ? 'YOU' : 'RIV', px + 16, y, 12, INK, 'left', 800);
    for (let i = 0; i < 8; i++) {
      const left = i < 8 - G.thrown[team];
      ctx.fillStyle = left ? TEAMS[team].color : 'rgba(120,140,160,0.25)';
      ctx.beginPath(); ctx.arc(px + 62 + i * 26, y, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(px + 59 + i * 26, y - 3, 3, 0, 6.29); ctx.fill();
    }
  });
  // House-zoom inset.
  txt(ctx, 'HOUSE ZOOM', px + 16, 276, 12, DIM, 'left', 900);
  const zx = px + 16, zy = 288, zw = pw - 32, zh = 132;
  ctx.save(); rr(ctx, zx, zy, zw, zh, 10); ctx.clip();
  ctx.fillStyle = G.rink.iceCol; ctx.fillRect(zx, zy, zw, zh);
  const sc = zh / (SHEET.rings[0] * 2 + 70);
  ctx.translate(zx + zw / 2, zy + zh / 2); ctx.scale(sc, sc); ctx.translate(-SHEET.houseX, -SHEET.houseY);
  drawHouse(ctx, G, SHEET.houseX, SHEET.houseY, 1);
  drawGlazeLanes(ctx, G);
  for (const s of G.stones) if (s.inPlay && Math.abs(s.x - SHEET.houseX) < 260) drawStone(ctx, s, 1);
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,190,240,0.5)'; rr(ctx, zx, zy, zw, zh, 10); ctx.stroke();
  // Glaze counter — the mechanic, always legible.
  const gy = 434;
  ctx.fillStyle = 'rgba(20,90,120,0.55)'; rr(ctx, px + 14, gy, pw - 28, 62, 10); ctx.fill();
  txt(ctx, `GLAZE LANES: ${G.lanes.length}`, px + pw / 2, gy + 18, 19, CYAN, 'center', 900);
  txt(ctx, 'cyan = your glaze · gold = rival glaze', px + pw / 2, gy + 38, 12, INK, 'center', 700);
  txt(ctx, 'crossing deflects + slows · sweep to float over', px + pw / 2, gy + 53, 11.5, DIM, 'center', 600);
  // Called shots.
  txt(ctx, 'CALL YOUR SHOT', px + 16, 514, 12, DIM, 'left', 900);
  CALLED_SHOTS.forEach((c, i) => {
    const bx = px + 14 + (i % 2) * 134, by = 526 + Math.floor(i / 2) * 42;
    btn(ctx, G, bx, by, 126, 36, `${c.key} ${c.label}`, 'call:' + c.id,
        { active: G.called === c.id, size: 13.5 });
  });
  btn(ctx, G, px + 14, 614, 82, 26, G.curlSpin > 0 ? 'CURL ↷' : 'CURL ↶', 'curl', { size: 12.5 });
  btn(ctx, G, px + 103, 614, 82, 26, 'REPLAY', 'replay', { size: 12.5 });
  btn(ctx, G, px + 192, 614, 82, 26, 'MENU', 'menu', { size: 12.5 });
}

function overlay(ctx, G, title, sub, label, action) {
  ctx.fillStyle = 'rgba(4,12,24,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PANEL; rr(ctx, 390, 250, 500, 210, 18); ctx.fill();
  ctx.strokeStyle = CYAN; ctx.lineWidth = 2; ctx.stroke();
  txt(ctx, title, 640, 310, 34, INK, 'center', 900);
  txt(ctx, sub, 640, 352, 16, DIM, 'center', 600);
  btn(ctx, G, 530, 386, 220, 48, label, action, { size: 18, active: true });
}

function drawMatchEnd(ctx, G) {
  ctx.fillStyle = 'rgba(4,12,24,0.78)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PANEL; rr(ctx, 340, 170, 600, 380, 20); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  txt(ctx, G.matchWon ? '🏆 YOU WIN THE MATCH' : 'THE RIVAL TAKES IT', 640, 228, 34, G.matchWon ? GOLD : INK, 'center', 900);
  txt(ctx, `YOU ${G.score.you} — ${G.score.ai} ${G.rival.name.toUpperCase()}`, 640, 278, 26, INK, 'center', 900);
  txt(ctx, `${G.rink.name} · called-shot GP banked: ${G.calledGp} · match purse: ${G.purse} GP`, 640, 318, 16, DIM, 'center', 600);
  txt(ctx, `Glaze lanes carved this match: ${G.lanesCarved} · best streak: ${G.bestStreak}`, 640, 348, 16, CYAN, 'center', 700);
  btn(ctx, G, 420, 392, 200, 52, 'CAMPAIGN', 'campaign', { active: true });
  btn(ctx, G, 640, 392, 200, 52, 'REMATCH', 'rematch');
  btn(ctx, G, 530, 460, 220, 48, 'MAIN MENU', 'menu');
}

function drawDilemma(ctx, G) {
  const d = G.dilemma;
  ctx.fillStyle = 'rgba(4,12,24,0.82)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PANEL; rr(ctx, 320, 200, 640, 320, 20); ctx.fill();
  ctx.strokeStyle = CYAN; ctx.lineWidth = 2.2; ctx.stroke();
  txt(ctx, 'BETWEEN MATCHES', 640, 242, 15, CYAN, 'center', 900);
  wrapText(ctx, d.q, 640, 292, 560, 24, INK);
  btn(ctx, G, 360, 372, 270, 64, d.a[0], 'dilemma:a', { size: 16 });
  btn(ctx, G, 650, 372, 270, 64, d.b[0], 'dilemma:b', { size: 16 });
  txt(ctx, fxText(d.a[1]), 495, 456, 14, DIM, 'center', 700);
  txt(ctx, fxText(d.b[1]), 785, 456, 14, DIM, 'center', 700);
}
function fxText(fx) {
  const parts = [];
  if (fx.gp) parts.push(`${fx.gp > 0 ? '+' : ''}${fx.gp} GP`);
  if (fx.form) parts.push(`form ${fx.form > 0 ? '+' : ''}${fx.form}`);
  if (fx.morale) parts.push(`morale ${fx.morale > 0 ? '+' : ''}${fx.morale}`);
  return parts.join(' · ') || 'no change';
}
function wrapText(ctx, s, cx, y, maxW, size, color) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const words = s.split(' '); let lineS = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(lineS + w).width > maxW) { txt(ctx, lineS, cx, yy, size, color, 'center', 700); yy += size + 8; lineS = ''; }
    lineS += w + ' ';
  }
  txt(ctx, lineS.trim(), cx, yy, size, color, 'center', 700);
}

// ---------- title ----------
function drawTitle(ctx, G) {
  // A staged sheet behind the menu so the title already shows the game.
  drawSheet(ctx, G, false);
  ctx.fillStyle = 'rgba(5,14,28,0.62)'; ctx.fillRect(0, 0, W, H);
  txt(ctx, 'GLAZEWAKE', 70, 108, 84, CYAN, 'left', 900);
  txt(ctx, 'CURLING ON LIVING ICE', 74, 162, 26, INK, 'left', 800);
  txt(ctx, 'Sweep to help this stone. The glaze lane you carve haunts the next one.', 74, 198, 18, DIM, 'left', 600);
  const bx = 74; let by = 240;
  const items = [
    ['▶  PLAY MATCH', 'quickMatch'], ['CAMPAIGN — 12 RINKS', 'campaign'],
    ['DRILLS', 'drills'], ['GEAR SHOP — 18 UPGRADES', 'gear'], ['HOW TO PLAY', 'help'],
  ];
  for (const [label, action] of items) { btn(ctx, G, bx, by, 360, 54, label, action, { size: 19 }); by += 68; }
  // Season card.
  ctx.fillStyle = PANEL; rr(ctx, 880, 240, 330, 330, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,190,240,0.5)'; ctx.stroke();
  txt(ctx, 'YOUR SEASON', 1045, 272, 16, CYAN, 'center', 900);
  const s = G.season;
  const rows = [[`${s.gp} GP`, 'Glaze Points'], [`${s.wins}W – ${s.losses}L`, 'match record'],
    [`Rink ${s.unlockedRink + 1} / 12`, RINKS[s.unlockedRink].name],
    [`${s.gear.length} / 18`, 'gear owned'], [`Form ${s.form >= 0 ? '+' : ''}${s.form} · Morale ${s.morale >= 0 ? '+' : ''}${s.morale}`, 'from dilemmas']];
  rows.forEach(([v, k], i) => {
    txt(ctx, v, 1045, 312 + i * 46, 21, INK, 'center', 900);
    txt(ctx, k, 1045, 332 + i * 46, 12.5, DIM, 'center', 600);
  });
  txt(ctx, 'Mouse aim · Click throw · Hold SPACE to sweep + carve glaze', 640, 688, 15, DIM, 'center', 600);
}

// ---------- campaign ----------
function drawCampaign(ctx, G) {
  txt(ctx, 'CAMPAIGN — 12 RINKS', 48, 48, 34, CYAN, 'left', 900);
  txt(ctx, `${G.season.gp} GP · Form ${G.season.form} · Morale ${G.season.morale} · ${G.season.wins}W–${G.season.losses}L`, 1232, 48, 16, GOLD, 'right', 800);
  RINKS.forEach((rink, i) => {
    const cx = 48 + (i % 4) * 218, cy = 86 + Math.floor(i / 4) * 128;
    const locked = i > G.season.unlockedRink, sel = G.selectedRink === i;
    ctx.fillStyle = locked ? 'rgba(16,28,44,0.85)' : PANEL;
    rr(ctx, cx, cy, 204, 114, 13); ctx.fill();
    ctx.strokeStyle = sel ? CYAN : 'rgba(120,180,230,0.4)'; ctx.lineWidth = sel ? 3 : 1.3; ctx.stroke();
    ctx.fillStyle = rink.iceCol; rr(ctx, cx + 12, cy + 12, 180, 34, 8); ctx.fill();
    ctx.fillStyle = rink.accent; ctx.beginPath(); ctx.arc(cx + 158, cy + 29, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 158, cy + 29, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d63b3b'; ctx.beginPath(); ctx.arc(cx + 158, cy + 29, 4.5, 0, 6.29); ctx.fill();
    txt(ctx, `${i + 1}. ${rink.name}`, cx + 12, cy + 62, 15.5, locked ? DIM : INK, 'left', 900);
    txt(ctx, locked ? '🔒 Win the rink before to unlock' : rink.theme, cx + 12, cy + 83, 11.5, DIM, 'left', 600);
    txt(ctx, `ice ${rink.ice < 0.95 ? 'KEEN' : rink.ice > 1.05 ? 'HEAVY' : 'TRUE'} · vs ${RIVALS.find(r => r.rink === i)?.name || '—'}`, cx + 12, cy + 100, 11.5, CYAN, 'left', 700);
    if (!locked) G.buttons.push({ x: cx, y: cy, w: 204, h: 114, action: 'rink:' + i });
  });
  // Rival ladder, right column.
  const lx = 936;
  ctx.fillStyle = PANEL; rr(ctx, lx, 86, 296, 384, 14); ctx.fill();
  txt(ctx, 'RIVAL LADDER — 16 SKIPS', lx + 148, 108, 14, CYAN, 'center', 900);
  RIVALS.forEach((r, i) => {
    const y = 132 + i * 21;
    const beaten = i <= G.season.beatenRival;
    txt(ctx, `${beaten ? '✓' : '·'} ${r.name}`, lx + 16, y, 13, beaten ? '#3fe0a0' : INK, 'left', 700);
    txt(ctx, r.title, lx + 280, y, 11, DIM, 'right', 600);
  });
  btn(ctx, G, 48, 492, 420, 58, `▶  PLAY ${RINKS[G.selectedRink].name.toUpperCase()}`, 'playRink', { size: 19, active: true });
  btn(ctx, G, 488, 492, 200, 58, 'GEAR SHOP', 'gear');
  btn(ctx, G, 708, 492, 200, 58, 'BACK', 'menu');
  txt(ctx, 'Win a rink to unlock the next. Between matches, a dilemma moves your GP, form and morale.', 48, 586, 15, DIM, 'left', 600);
  txt(ctx, 'Every rink has its own palette and ice speed — keen ice runs long, heavy ice dies early. Read it before you throw.', 48, 614, 15, DIM, 'left', 600);
  if (G.dilemma) drawDilemma(ctx, G);
}

// ---------- gear / drills / help ----------
function drawGear(ctx, G) {
  txt(ctx, 'GEAR SHOP — 18 UPGRADES', 48, 48, 34, CYAN, 'left', 900);
  txt(ctx, `${G.season.gp} GP`, 1232, 48, 22, GOLD, 'right', 900);
  GEAR.forEach((item, i) => {
    const cx = 48 + (i % 3) * 300, cy = 86 + Math.floor(i / 3) * 88;
    const owned = G.season.gear.includes(item.id), afford = G.season.gp >= item.cost;
    ctx.fillStyle = PANEL; rr(ctx, cx, cy, 286, 76, 12); ctx.fill();
    ctx.strokeStyle = owned ? '#3fe0a0' : 'rgba(120,180,230,0.4)'; ctx.lineWidth = owned ? 2.4 : 1.2; ctx.stroke();
    txt(ctx, item.name, cx + 14, cy + 20, 16, INK, 'left', 900);
    txt(ctx, item.blurb, cx + 14, cy + 44, 12.5, DIM, 'left', 600);
    txt(ctx, owned ? 'OWNED ✓' : `${item.cost} GP`, cx + 272, cy + 20, 15, owned ? '#3fe0a0' : afford ? GOLD : '#e06a6a', 'right', 900);
    if (!owned) G.buttons.push({ x: cx, y: cy, w: 286, h: 76, action: 'buy:' + item.id });
  });
  btn(ctx, G, 48, 628, 220, 52, 'BACK', 'campaign');
  txt(ctx, 'Gear is permanent. Brushes sweep harder, wax makes your glaze lanes bite, sights lengthen the aim preview.', 290, 654, 15, DIM, 'left', 600);
}

function drawDrills(ctx, G) {
  txt(ctx, 'DRILLS', 48, 60, 40, CYAN, 'left', 900);
  txt(ctx, 'Five stones each. No rival, no hammer — just you, the ice, and the lanes you carve.', 48, 100, 17, DIM, 'left', 600);
  DRILLS.forEach((d, i) => {
    const cx = 48 + (i % 2) * 600, cy = 140 + Math.floor(i / 2) * 190;
    ctx.fillStyle = PANEL; rr(ctx, cx, cy, 584, 168, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(120,180,230,0.45)'; ctx.stroke();
    txt(ctx, d.name, cx + 28, cy + 44, 26, INK, 'left', 900);
    txt(ctx, d.blurb, cx + 28, cy + 84, 16, DIM, 'left', 600);
    const best = G.season.drillBest[d.id];
    txt(ctx, best != null ? `Best: ${best}` : 'Not attempted yet', cx + 28, cy + 118, 15, GOLD, 'left', 800);
    btn(ctx, G, cx + 400, cy + 96, 156, 48, 'START ▶', 'drill:' + d.id, { active: true });
  });
  btn(ctx, G, 48, 548, 220, 54, 'BACK', 'menu');
}

function drawHelp(ctx, G) {
  txt(ctx, 'HOW TO PLAY', 48, 52, 38, CYAN, 'left', 900);
  const cols = [
    ['THE MATCH', [
      '8 ends, 8 stones per team per end, thrown in turn.',
      'Closest stone to the button scores; count every stone',
      'that beats the rival\'s best. The hammer (last stone)',
      'passes to the team that did not score.',
      '',
      'FREE-GUARD RULE: guards in the tinted zone cannot be',
      'removed in the first five throws. Knock one out early',
      'and it is restored — your shooter comes off instead.',
    ]],
    ['GLAZE LANES — THE TWIST', [
      'Hold SPACE (or the mouse) while a stone runs to sweep:',
      'it travels farther, curls less, and floats over glaze.',
      'But every sweep CARVES A PERMANENT GLAZE LANE into',
      'the sheet — cyan for you, gold for the rival.',
      '',
      'A later stone crossing a lane deflects along it and',
      'loses pace, unless swept. Lanes are counted on the',
      'board and frost weaker between ends. Help this stone;',
      'haunt the next one.',
    ]],
    ['CONTROLS + CALLED SHOTS', [
      'Mouse: aim (dotted line previews curl) · Click: throw',
      'A / D: curl direction · W / S: fine weight · Arrows: aim',
      '1-4: call Draw / Takeout / Guard / Freeze before throwing',
      'Make the called shot to bank GP and build a streak.',
      'R: replay last shot · Z: house zoom · P: pause · M: mute',
      '',
      'Campaign: 12 rinks, 16 rival skips, 18 gear upgrades,',
      '24 dilemmas between matches, and drills for practice.',
    ]],
  ];
  cols.forEach(([title, lines], i) => {
    const cx = 48 + i * 408;
    ctx.fillStyle = PANEL; rr(ctx, cx, 96, 392, 470, 16); ctx.fill();
    txt(ctx, title, cx + 22, 130, 17, CYAN, 'left', 900);
    lines.forEach((l, j) => txt(ctx, l, cx + 22, 168 + j * 27, 14.5, INK, 'left', 600));
  });
  btn(ctx, G, 48, 596, 240, 54, 'BACK', G.helpReturn || 'menu', { active: true });
}
