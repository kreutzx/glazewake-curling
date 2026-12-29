// GLAZEWAKE config: sheet geometry and every content table in the game.
// 12 campaign rinks, 16 rival skips, 18 gear upgrades, 24 dilemmas, drills.

export const W = 1280, H = 720;

// Sheet seen from above, hack on the left, house on the right.
export const SHEET = {
  x: 36, y: 96, w: 904, h: 552,          // ice rectangle
  hackX: 118, centerY: 372,              // delivery point
  hogX: 512,                             // far hog line
  houseX: 792, houseY: 372,              // button / tee
  rings: [148, 100, 54, 20],             // 12ft, 8ft, 4ft, button radii (px)
  backX: 940,                            // back line: past it, stone is out
  stoneR: 16,
};

export const TEAMS = {
  you: { name: 'YOU', color: '#e33b3b', dark: '#8f1d1d', handle: '#ff7a5c' },
  ai:  { name: 'RIVAL', color: '#f2c531', dark: '#9a7a10', handle: '#ffe27a' },
};

export const CALLED_SHOTS = [
  { id: 'draw',    label: 'DRAW',    key: '1', gp: 30, blurb: 'Stop in the house' },
  { id: 'takeout', label: 'TAKEOUT', key: '2', gp: 45, blurb: 'Remove a rival stone' },
  { id: 'guard',   label: 'GUARD',   key: '3', gp: 30, blurb: 'Stop in the free-guard zone' },
  { id: 'freeze',  label: 'FREEZE',  key: '4', gp: 60, blurb: 'Stop touching shot stone' },
];

// iceSpeed multiplies friction: <1 is keen/fast ice, >1 is heavy/slow ice.
export const RINKS = [
  { name: 'Frozen Fen',       theme: 'Reed beds and black ice',        ice: 1.08, iceCol: '#cfe6f2', deep: '#9fc6dd', accent: '#3f7d5a', sky: '#0d2233' },
  { name: 'Harbor Sheet',     theme: 'Salt air, gulls, keen ice',      ice: 0.96, iceCol: '#d8eef7', deep: '#a8d2e6', accent: '#2e6f9e', sky: '#0b2438' },
  { name: 'Pine Hollow',      theme: 'A clearing ringed with pines',   ice: 1.04, iceCol: '#d3ead9', deep: '#a4cdb2', accent: '#2c5f43', sky: '#0c2418' },
  { name: 'Millpond',         theme: 'Heavy ice by the old mill',      ice: 1.14, iceCol: '#e3e6da', deep: '#bcc4ac', accent: '#7a6a3f', sky: '#23240f' },
  { name: 'Lantern Canal',    theme: 'Paper lanterns on night ice',    ice: 0.99, iceCol: '#d9e4f5', deep: '#aebfe0', accent: '#c75b39', sky: '#141233' },
  { name: 'Glacier Tongue',   theme: 'Blue ice, faster every end',     ice: 0.90, iceCol: '#c9ecf7', deep: '#8fd0e8', accent: '#1f7fa8', sky: '#082a3d' },
  { name: 'Ember Rink',       theme: 'Volcanic glass under the sheet', ice: 1.02, iceCol: '#ead9d2', deep: '#cdb0a4', accent: '#b03a2a', sky: '#2b100c' },
  { name: 'Moonlit Quarry',   theme: 'Slate walls, silver light',      ice: 0.94, iceCol: '#dde3ee', deep: '#b3bdd2', accent: '#5a6a9e', sky: '#11182e' },
  { name: 'Tidal Flats',      theme: 'The tide argues with the curl',  ice: 1.10, iceCol: '#d2ece4', deep: '#9fcabd', accent: '#2a7d6e', sky: '#0a2622' },
  { name: 'Cinder Dome',      theme: 'Indoor roar, polished ice',      ice: 0.92, iceCol: '#e8e2d4', deep: '#c9bda2', accent: '#a86a1f', sky: '#261a08' },
  { name: 'Aurora Vault',     theme: 'Green fire over glass ice',      ice: 0.88, iceCol: '#d2f0e8', deep: '#93d8c4', accent: '#2fae7d', sky: '#06231c' },
  { name: 'The Glazewake',    theme: 'Where every lane you carved waits', ice: 0.95, iceCol: '#e6f2fb', deep: '#b7d6ee', accent: '#7a4fd0', sky: '#170b33' },
];

// skill: aim error scale (lower = sharper). style biases shot choice.
export const RIVALS = [
  { name: 'Pippa Fen',      title: 'Fen Beginner',     skill: 1.55, style: 'draw',    rink: 0 },
  { name: 'Old Tomas',      title: 'Harbor Hand',      skill: 1.42, style: 'guard',   rink: 1 },
  { name: 'Wren Halloway',  title: 'Pine Regular',     skill: 1.34, style: 'draw',    rink: 2 },
  { name: 'Bram Kettle',    title: 'Millpond Bully',   skill: 1.28, style: 'takeout', rink: 3 },
  { name: 'Suki Amari',     title: 'Lantern Artist',   skill: 1.20, style: 'freeze',  rink: 4 },
  { name: 'Ivar Coldstream',title: 'Glacier Guide',    skill: 1.14, style: 'draw',    rink: 5 },
  { name: 'Rosa Ember',     title: 'Cinder Thrower',   skill: 1.08, style: 'takeout', rink: 6 },
  { name: 'Noor Haddad',    title: 'Quarry Reader',    skill: 1.02, style: 'guard',   rink: 7 },
  { name: 'Finn Tidewell',  title: 'Tidal Gambler',    skill: 0.97, style: 'freeze',  rink: 8 },
  { name: 'Greta Voss',     title: 'Dome Captain',     skill: 0.92, style: 'takeout', rink: 9 },
  { name: 'Aila Aurora',    title: 'Vault Seer',       skill: 0.87, style: 'draw',    rink: 10 },
  { name: 'Casimir Vane',   title: 'Lane Cartographer',skill: 0.82, style: 'guard',   rink: 11 },
  { name: 'Mireille Frost', title: 'Freeze Surgeon',   skill: 0.77, style: 'freeze',  rink: 11 },
  { name: 'Dario Slate',    title: 'Takeout Machine',  skill: 0.72, style: 'takeout', rink: 10 },
  { name: 'Yuna Glass',     title: 'Glaze Weaver',     skill: 0.67, style: 'draw',    rink: 11 },
  { name: 'The Waker',      title: 'Keeper of Lanes',  skill: 0.60, style: 'freeze',  rink: 11 },
];

// effect keys are read by campaign.gearEffects(): sweep, glaze, guide, curl, calm.
export const GEAR = [
  { id: 'brush1', name: 'Horsehair Brush',    cost: 120, effect: 'sweep', amt: 0.15, blurb: '+15% sweep power' },
  { id: 'brush2', name: 'Carbon Brush',       cost: 320, effect: 'sweep', amt: 0.20, blurb: '+20% sweep power' },
  { id: 'brush3', name: 'Aurora Brush',       cost: 700, effect: 'sweep', amt: 0.30, blurb: '+30% sweep power' },
  { id: 'glaze1', name: 'Glaze Wax',          cost: 150, effect: 'glaze', amt: 0.25, blurb: 'Glaze lanes deflect 25% harder' },
  { id: 'glaze2', name: 'Glassmaker Wax',     cost: 400, effect: 'glaze', amt: 0.35, blurb: 'Glaze lanes deflect 35% harder' },
  { id: 'glaze3', name: 'Waker\'s Resin',     cost: 850, effect: 'glaze', amt: 0.50, blurb: 'Glaze lanes deflect 50% harder' },
  { id: 'guide1', name: 'Chalk Line',         cost: 100, effect: 'guide', amt: 0.25, blurb: 'Aim preview 25% longer' },
  { id: 'guide2', name: 'Laser Broom',        cost: 300, effect: 'guide', amt: 0.35, blurb: 'Aim preview 35% longer' },
  { id: 'guide3', name: 'Oracle Sight',       cost: 650, effect: 'guide', amt: 0.50, blurb: 'Aim preview 50% longer' },
  { id: 'curl1',  name: 'Stone Polish',       cost: 140, effect: 'curl',  amt: 0.15, blurb: '+15% curl control' },
  { id: 'curl2',  name: 'Mirror Polish',      cost: 380, effect: 'curl',  amt: 0.20, blurb: '+20% curl control' },
  { id: 'curl3',  name: 'Moonstone Set',      cost: 800, effect: 'curl',  amt: 0.30, blurb: '+30% curl control' },
  { id: 'shoe1',  name: 'Slider Shoes',       cost: 110, effect: 'calm',  amt: 0.10, blurb: 'Rivals throw 10% wilder' },
  { id: 'shoe2',  name: 'Teflon Sliders',     cost: 340, effect: 'calm',  amt: 0.15, blurb: 'Rivals throw 15% wilder' },
  { id: 'shoe3',  name: 'Ghost Sliders',      cost: 720, effect: 'calm',  amt: 0.20, blurb: 'Rivals throw 20% wilder' },
  { id: 'coat1',  name: 'Team Parkas',        cost: 180, effect: 'sweep', amt: 0.10, blurb: '+10% sweep, warm sweepers' },
  { id: 'thermos',name: 'Endless Thermos',    cost: 260, effect: 'glaze', amt: 0.15, blurb: 'Glaze lasts: lanes frost 15% slower' },
  { id: 'banner', name: 'Home Banner',        cost: 500, effect: 'calm',  amt: 0.10, blurb: 'Crowd roar: rivals 10% wilder' },
];

// Between-match choices. fx: gp / form (aim preview) / morale (sweep) deltas.
export const DILEMMAS = [
  { q: 'A sponsor offers GP for their logo on your brush.', a: ['Take the deal', { gp: 180, morale: -1 }], b: ['Keep the brush clean', { morale: 2 }] },
  { q: 'The sheet crew can resurface overnight — your old lanes vanish.', a: ['Resurface it', { form: 2 }], b: ['Keep our lanes', { gp: 60, morale: 1 }] },
  { q: 'Your lead sweeper has a sore shoulder.', a: ['Rest her a match', { morale: 2 }], b: ['Play through it', { gp: 80, morale: -2 }] },
  { q: 'A junior asks to train with the team.', a: ['Coach the kid', { form: 1, morale: 1 }], b: ['No time', { gp: 50 }] },
  { q: 'Storm coming: practise in the wind or study film?', a: ['Brave the wind', { form: 2, morale: -1 }], b: ['Study film', { form: 1 }] },
  { q: 'The rival skip invites you to dinner.', a: ['Go, be gracious', { morale: 2 }], b: ['Decline, stay hungry', { form: 1, morale: -1 }] },
  { q: 'New stones arrived, untested.', a: ['Break them in', { form: 2 }], b: ['Trust the old set', { morale: 1 }] },
  { q: 'Ticket prices could double for the final.', a: ['Double them', { gp: 220, morale: -2 }], b: ['Keep it fair', { morale: 2 }] },
  { q: 'A reporter wants your glaze-lane secret.', a: ['Tell all', { gp: 120, form: -1 }], b: ['Smile, say nothing', { form: 1 }] },
  { q: 'The ice plant is running warm tonight.', a: ['Throw heavy all week', { form: 1 }], b: ['Complain loudly', { morale: -1, gp: 70 }] },
  { q: 'Your skip hand is blistering.', a: ['Tape and rest', { morale: 1, form: 1 }], b: ['Grip harder', { gp: 60, form: -1 }] },
  { q: 'A charity bonspiel needs a team.', a: ['Play for charity', { morale: 3 }], b: ['Save your legs', { form: 1 }] },
  { q: 'Someone carved a rude lane across your sheet.', a: ['Laugh it off', { morale: 2 }], b: ['Hunt the culprit', { gp: 90, morale: -1 }] },
  { q: 'The thermos is empty. Again.', a: ['Buy a bigger one', { gp: -60, morale: 2 }], b: ['Cold is character', { morale: -1, form: 1 }] },
  { q: 'Film shows your takeout drifting left.', a: ['Drill takeouts', { form: 2 }], b: ['Trust the drift', { gp: 40 }] },
  { q: 'An old rival offers a scouting report.', a: ['Buy it', { gp: -90, form: 2 }], b: ['Read the ice yourself', { morale: 1 }] },
  { q: 'Crowd wants a trick-shot exhibition.', a: ['Put on a show', { gp: 160, form: -1 }], b: ['Save it for the match', { form: 1 }] },
  { q: 'Your brush heads are fraying.', a: ['Replace them', { gp: -80, form: 2 }], b: ['Fray is grip', { morale: 1 }] },
  { q: 'A fog rolls over the rink at dawn.', a: ['Throw by feel', { form: 2, morale: -1 }], b: ['Wait it out', { morale: 1 }] },
  { q: 'The team mascot (a kettle) is missing.', a: ['Search party', { morale: 2 }], b: ['New kettle, new luck', { gp: -40, form: 1 }] },
  { q: 'Betting slip found in the locker room.', a: ['Bin it, report it', { morale: 2 }], b: ['Ignore it', { gp: 30, morale: -2 }] },
  { q: 'Ice time is free at 5 a.m. only.', a: ['Dawn patrol', { form: 2, morale: -1 }], b: ['Sleep is training', { morale: 2 }] },
  { q: 'A lane you carved last season still shows.', a: ['Study its ghost', { form: 1, morale: 1 }], b: ['Flood it smooth', { gp: 50 }] },
  { q: 'Finals week: media everywhere.', a: ['Embrace it', { gp: 140, morale: -1 }], b: ['Hide at the rink', { form: 2 }] },
];

export const DRILLS = [
  { id: 'draw',    name: 'Draw to the Button', blurb: '5 stones, finish in the house. Closer is better.', stones: 5 },
  { id: 'takeout', name: 'Takeout Alley',      blurb: 'Remove 3 yellow stones from the house.', stones: 5 },
  { id: 'freeze',  name: 'Freeze Frame',       blurb: 'Freeze onto shot stone, twice.', stones: 5 },
  { id: 'guard',   name: 'Guard Wall',         blurb: 'Plant 3 guards in the free-guard zone.', stones: 5 },
];

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
export function mulberry(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
