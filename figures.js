// figures.js – Gezeichnete Übungsfiguren: Start- und Endposition mit hervorgehobenen Muskeln, dazu eine kurze Bewegung
// Eigene, stilisierte Strichfiguren (SVG). Winkel: 0 = nach oben, 90 = nach vorne/rechts, 180 = nach unten, 270 = nach hinten/links.
import { musclesOf, muscleName } from './core.js';

const L = { torso: 30, ua: 16, fa: 15, hand: 5, th: 22, sh: 21, ft: 7, neck: 9.5 };
const FLOOR = 112;
const rad = a => a * Math.PI / 180;
const dir = a => [Math.sin(rad(a)), -Math.cos(rad(a))];
const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
const f1 = n => Math.round(n * 10) / 10;

/* ---------- Haltungen ----------
 * v: 'side' (seitlich) oder 'front' (von vorne)
 * an: [Gelenk, x, y] – dieses Gelenk sitzt an dieser Stelle (hip, sh, el, ha, kn, an, to, …2 für die hintere Seite)
 * s / e: Start / Ende. t Rumpf, a [Oberarm, Unterarm, Hand], b hinterer Arm, l [Oberschenkel, Unterschenkel, Fuß], r hinteres Bein
 * hold: wo das Gewicht sitzt ('hands', 'back', 'hip', 'none'); pul: Umlenkrolle für Kabel; props: Bank, Stange, …
 */
const ST = { t: 0, a: [180, 180], l: [180, 180] };
const POSES = {
  /* Beine */
  squat: { an: ['an', 52, 109], hold: 'back', s: { t: 3, a: [205, 25], l: [180, 180] }, e: { t: 42, a: [215, 60], l: [92, 205] } },
  frontsquat: { an: ['an', 52, 109], hold: 'chest', s: { t: 0, a: [160, 20], l: [180, 180] }, e: { t: 22, a: [175, 40], l: [92, 212] } },
  goblet: { an: ['an', 52, 109], hold: 'chest', s: { t: 0, a: [160, 20], l: [180, 180] }, e: { t: 22, a: [175, 40], l: [92, 212] } },
  kbgoblet: 'goblet',
  bwsquat: { an: ['an', 52, 109], hold: 'none', s: { t: 0, a: [180, 180], l: [180, 180] }, e: { t: 40, a: [90, 90], l: [92, 205] } },
  jumpsquat: { an: ['an', 52, 109], hold: 'none', s: { t: 40, a: [200, 180], l: [92, 205] }, e: { t: 0, a: [20, 20], l: [180, 175, 150], an: ['an', 52, 100] } },
  legpress: { an: ['hip', 44, 92], hold: 'none', props: [['incl', 46, 96, 22, 62], ['bench', 30, 60, 96], ['plate', 'to', 40]], s: { t: 305, a: [170, 120], l: [25, 120, 40] }, e: { t: 305, a: [170, 120], l: [55, 60, 40] } },
  hacksquat: { an: ['an', 62, 109], hold: 'none', s: { t: 345, a: [200, 25], l: [180, 180] }, e: { t: 340, a: [215, 40], l: [110, 210] } },
  deadlift: { an: ['an', 50, 109], s: { t: 68, a: [180, 180], l: [118, 198] }, e: ST },
  rdl: { an: ['an', 50, 109], s: ST, e: { t: 78, a: [180, 180], l: [160, 188] } },
  kbswing: { an: ['an', 50, 109], s: { t: 62, a: [205, 205], l: [140, 195] }, e: { t: 0, a: [92, 92], l: [180, 180] } },
  hyperext: { an: ['hip', 58, 66], hold: 'none', props: [['line', 50, 70, 64, 72, 5], ['line', 22, 84, 22, 112, 3]], s: { t: 155, a: [140, 60], l: [258, 262, 180] }, e: { t: 88, a: [205, 40], l: [258, 262, 180] } },
  lunge: { an: ['an', 68, 109], s: { t: 0, a: [180, 180], l: [180, 180], r: [180, 180] }, e: { t: 0, a: [180, 180], l: [95, 182], r: [210, 285, 200] } },
  bss: { an: ['an', 72, 109], props: [['bench', 6, 30, 92]], s: { t: 0, a: [180, 180], l: [170, 182], r: [205, 300, 260] }, e: { t: 8, a: [180, 180], l: [100, 190], r: [200, 300, 260] } },
  stepup: { an: ['an', 72, 96], props: [['box', 58, 99, 36, 13]], s: { t: 12, a: [180, 180], l: [118, 195], r: [195, 200] }, e: { t: 0, a: [180, 180], l: [180, 180], r: [190, 220, 150] } },
  legext: { an: ['hip', 46, 80], hold: 'none', props: [['bench', 30, 66, 86], ['incl', 32, 84, 30, 50], ['pad', 'an']], s: { t: 355, a: [175, 120], l: [90, 180] }, e: { t: 355, a: [175, 120], l: [90, 92] } },
  wallsit: { an: ['an', 70, 109], hold: 'none', props: [['wall', 42]], s: { t: 0, a: [180, 180], l: [90, 180] }, e: { t: 0, a: [180, 180], l: [90, 180] } },
  legcurl: { an: ['hip', 60, 78], hold: 'none', props: [['bench', 22, 100, 84], ['pad', 'an']], s: { t: 92, a: [175, 100], l: [272, 272, 180] }, e: { t: 92, a: [175, 100], l: [272, 15, 300] } },
  calf: { an: ['to', 64, 111], s: { t: 0, a: [180, 180], l: [180, 180, 92] }, e: { t: 0, a: [180, 180], l: [180, 180, 155] } },
  /* Gesäß */
  hipthrust: { an: ['an', 84, 109], hold: 'hip', props: [['bench', 8, 34, 92]], s: { t: 302, a: [110, 140], l: [52, 162] }, e: { t: 272, a: [85, 100], l: [84, 178] } },
  glutebridge: { an: ['an', 84, 109], hold: 'none', s: { t: 280, a: [95, 95], l: [52, 162] }, e: { t: 252, a: [115, 95], l: [82, 168] } },
  glutekick: { an: ['an2', 56, 109], hold: 'none', pul: [10, 106], s: { t: 22, a: [175, 140], l: [180, 180], r: [180, 180] }, e: { t: 25, a: [175, 140], l: [235, 215], r: [180, 180] } },
  abductor: { v: 'front', an: ['an2', 46, 109], hold: 'none', s: { t: 0, a: [170, 180], l: [180, 180], r: [180, 180] }, e: { t: 0, a: [170, 180], l: [140, 140], r: [180, 180] } },
  adductor: { v: 'front', an: ['an2', 46, 109], hold: 'none', s: { t: 0, a: [170, 180], l: [150, 150], r: [180, 180] }, e: { t: 0, a: [170, 180], l: [188, 188], r: [180, 180] } },
  /* Brust */
  bench: { an: ['hip', 70, 82], props: [['bench', 22, 82, 88]], s: { t: 272, a: [2, 2], l: [100, 182] }, e: { t: 272, a: [150, 20], l: [100, 182] } },
  incline: { an: ['hip', 66, 86], props: [['bench', 50, 80, 92], ['incl', 64, 90, 38, 60]], s: { t: 305, a: [8, 8], l: [95, 180] }, e: { t: 305, a: [165, 30], l: [95, 180] } },
  chestpress: { an: ['hip', 44, 80], hold: 'handle', props: [['bench', 32, 58, 86], ['incl', 38, 84, 36, 46]], s: { t: 358, a: [210, 85], l: [90, 180] }, e: { t: 358, a: [88, 90], l: [90, 180] } },
  floorpress: { an: ['hip', 70, 104], s: { t: 272, a: [2, 2], l: [40, 150] }, e: { t: 272, a: [180, 10], l: [40, 150] } },
  pushup: { an: ['to', 18, 111], hold: 'none', s: { t: 76, a: [180, 180], l: [256, 256, 165] }, e: { t: 86, a: [232, 165], l: [266, 266, 165] } },
  kneepushup: { an: ['kn', 40, 108], hold: 'none', s: { t: 66, a: [180, 180], l: [246, 290, 270] }, e: { t: 82, a: [228, 165], l: [262, 290, 270] } },
  inclinepushup: { an: ['to', 14, 111], hold: 'none', props: [['box', 78, 84, 30, 28]], s: { t: 58, a: [178, 178], l: [238, 238, 160] }, e: { t: 68, a: [225, 160], l: [248, 248, 160] } },
  declinepushup: { an: ['to', 14, 86], hold: 'none', props: [['box', 4, 89, 24, 23]], s: { t: 100, a: [180, 180], l: [280, 280, 190] }, e: { t: 110, a: [240, 160], l: [290, 290, 190] } },
  weightedpushup: 'pushup', widepushup: 'pushup', diamond: 'pushup', onearmpushup: 'pushup',
  dips: { an: ['ha', 64, 62], hold: 'none', props: [['bar', 54, 80, 63]], s: { t: 4, a: [178, 178], l: [175, 215] }, e: { t: 20, a: [248, 172], l: [182, 225] } },
  pecdeck: { an: ['hip', 44, 80], hold: 'handle', props: [['bench', 32, 58, 86], ['incl', 38, 84, 36, 46]], s: { t: 358, a: [178, 95], l: [90, 180] }, e: { t: 358, a: [88, 92], l: [90, 180] } },
  straightarm: { an: ['an', 50, 109], pul: [104, 6], hold: 'handle', s: { t: 28, a: [40, 40], l: [172, 188] }, e: { t: 28, a: [178, 178], l: [172, 188] } },
  fly: { an: ['hip', 70, 82], hold: 'hands', props: [['bench', 22, 82, 88]], s: { t: 272, a: [2, 10], l: [100, 182] }, e: { t: 272, a: [130, 110], l: [100, 182] } },
  /* Schultern */
  ohp: { an: ['an', 56, 109], s: { t: 0, a: [165, 15], l: [180, 180] }, e: { t: 0, a: [2, 2], l: [180, 180] } },
  lateral: { v: 'front', an: ['hip', 60, 66], s: { t: 0, a: [172, 178], l: [178, 180] }, e: { t: 0, a: [95, 100], l: [178, 180] } },
  frontraise: { an: ['an', 56, 109], s: ST, e: { t: 0, a: [90, 90], l: [180, 180] } },
  rearfly: { an: ['an', 52, 109], s: { t: 72, a: [182, 175], l: [158, 190] }, e: { t: 72, a: [255, 240], l: [158, 190] } },
  facepull: { an: ['an', 46, 109], pul: [112, 30], hold: 'handle', s: { t: 355, a: [72, 72], l: [180, 180] }, e: { t: 355, a: [268, 60], l: [180, 180] } },
  ytw: { v: 'front', an: ['hip', 60, 66], hold: 'none', s: { t: 0, a: [172, 178], l: [178, 180] }, e: { t: 0, a: [38, 32], l: [178, 180] } },
  upright: { v: 'front', an: ['hip', 60, 66], s: { t: 0, a: [190, 175], l: [178, 180] }, e: { t: 0, a: [105, 230], l: [178, 180] } },
  shrug: { v: 'front', an: ['hip', 60, 66], s: { t: 0, a: [176, 178], l: [178, 180] }, e: { t: 0, a: [176, 178], l: [178, 180], sy: -6 } },
  /* Rücken */
  row: { an: ['an', 50, 109], s: { t: 70, a: [180, 180], l: [158, 192] }, e: { t: 70, a: [262, 175], l: [158, 192] } },
  seatedrow: { an: ['hip', 34, 98], pul: [112, 96], hold: 'handle', props: [['bench', 20, 50, 104], ['plate', 'to', 0]], s: { t: 22, a: [88, 88], l: [86, 96, 10] }, e: { t: 355, a: [200, 92], l: [86, 96, 10] } },
  invrow: { an: ['ha', 40, 72], hold: 'none', props: [['bar', 22, 58, 72]], s: { t: 276, a: [8, 8], l: [96, 96, 20] }, e: { t: 300, a: [185, 20], l: [120, 120, 20] } },
  pullup: { v: 'front', an: ['ha', 80, 16], hold: 'none', props: [['bar', 22, 98, 14]], s: { t: 0, a: [12, 10], l: [178, 182] }, e: { t: 0, a: [125, 15], l: [175, 195] } },
  latpull: { an: ['hip', 50, 82], pul: [60, 2], hold: 'handle', props: [['bench', 38, 62, 88], ['pad', 'kn']], s: { t: 352, a: [8, 8], l: [90, 178] }, e: { t: 345, a: [168, 15], l: [90, 178] } },
  pullover: { an: ['hip', 72, 82], props: [['bench', 22, 82, 88]], s: { t: 272, a: [262, 266], l: [100, 182] }, e: { t: 272, a: [358, 0], l: [100, 182] } },
  /* Arme */
  curl: { an: ['an', 56, 109], s: ST, e: { t: 0, a: [178, 25], l: [180, 180] } },
  hammer: 'curl',
  preacher: { an: ['hip', 40, 82], props: [['bench', 28, 54, 88], ['line', 50, 62, 66, 76, 4]], s: { t: 12, a: [140, 150], l: [90, 180] }, e: { t: 12, a: [140, 25], l: [90, 180] } },
  conccurl: { an: ['hip', 40, 84], props: [['bench', 22, 50, 90]], s: { t: 38, a: [172, 178], l: [90, 180] }, e: { t: 38, a: [172, 25], l: [90, 180] } },
  pushdown: { an: ['an', 50, 109], pul: [68, 2], hold: 'handle', s: { t: 8, a: [182, 70], l: [180, 180] }, e: { t: 8, a: [182, 178], l: [180, 180] } },
  skull: { an: ['hip', 72, 82], props: [['bench', 22, 82, 88]], s: { t: 272, a: [345, 345], l: [100, 182] }, e: { t: 272, a: [340, 235], l: [100, 182] } },
  overhead: { an: ['an', 56, 109], s: { t: 0, a: [355, 200], l: [180, 180] }, e: { t: 0, a: [356, 2], l: [180, 180] } },
  benchdip: { an: ['ha', 34, 80], hold: 'none', props: [['bench', 8, 38, 82]], s: { t: 355, a: [190, 190], l: [120, 150] }, e: { t: 0, a: [256, 149], l: [95, 140] } },
  tricepkick: { an: ['an', 50, 109], s: { t: 72, a: [252, 180], l: [158, 192] }, e: { t: 72, a: [252, 252], l: [158, 192] } },
  wristcurl: { an: ['hip', 40, 84], props: [['bench', 22, 50, 90]], s: { t: 25, a: [158, 92, 150], l: [90, 180] }, e: { t: 25, a: [158, 92, 40], l: [90, 180] } },
  farmer: { an: ['hip', 58, 66], s: { t: 2, a: [180, 180], l: [160, 185], r: [200, 200] }, e: { t: 2, a: [180, 180], l: [200, 200], r: [160, 185] } },
  /* Bauch */
  plank: { an: ['to', 18, 111], hold: 'none', s: { t: 84, a: [180, 90], l: [264, 264, 168] }, e: { t: 84, a: [180, 90], l: [264, 264, 168] } },
  sideplank: { v: 'front', an: ['an', 14, 108], hold: 'none', s: { t: 62, a: [180, 92], b: [10, 10], l: [242, 242], r: [242, 242] }, e: { t: 72, a: [180, 92], b: [10, 10], l: [252, 252], r: [252, 252] } },
  crunch: { an: ['hip', 62, 104], hold: 'none', s: { t: 270, a: [330, 60], l: [45, 150] }, e: { t: 300, a: [355, 85], l: [45, 150] } },
  legraise: { an: ['hip', 54, 104], hold: 'none', s: { t: 270, a: [100, 100], l: [92, 92, 0] }, e: { t: 270, a: [100, 100], l: [8, 8, 90] } },
  deadbug: { an: ['hip', 58, 104], hold: 'none', s: { t: 270, a: [2, 2], l: [5, 95, 0], b: [2, 2], r: [5, 95, 0] }, e: { t: 270, a: [278, 275], l: [88, 88, 0], b: [2, 2], r: [5, 95, 0] } },
  mountain: { an: ['ha', 88, 110], hold: 'none', s: { t: 72, a: [180, 180], l: [75, 185, 150], r: [252, 252, 165] }, e: { t: 72, a: [180, 180], l: [252, 252, 165], r: [75, 185, 150] } },
  abwheel: { an: ['kn', 42, 108], hold: 'wheel', s: { t: 40, a: [165, 165], l: [180, 270, 270] }, e: { t: 84, a: [88, 88], l: [248, 270, 270] } },
  russian: { an: ['hip', 54, 104], hold: 'none', s: { t: 330, a: [110, 80], l: [55, 105, 90] }, e: { t: 330, a: [150, 140], l: [55, 105, 90] } },
  pallof: { an: ['an', 56, 109], pul: [2, 52], hold: 'handle', s: { t: 0, a: [170, 55], l: [180, 180] }, e: { t: 0, a: [90, 90], l: [180, 180] } },
  woodchop: { v: 'front', an: ['hip', 60, 66], hold: 'handle', s: { t: 0, a: [40, 40], b: [55, 50], l: [168, 180], r: [192, 180] }, e: { t: 0, a: [215, 220], b: [200, 210], l: [168, 180], r: [192, 180] } },
  /* Ausdauer */
  run: { an: ['hip', 58, 60], hold: 'none', s: { t: 12, a: [215, 120], b: [140, 55], l: [140, 195], r: [215, 265, 200] }, e: { t: 12, a: [140, 55], b: [215, 120], l: [215, 265, 200], r: [140, 195] } },
  walk: { an: ['hip', 58, 66], hold: 'none', s: { t: 2, a: [200, 175], b: [160, 140], l: [160, 185], r: [200, 200] }, e: { t: 2, a: [160, 140], b: [200, 175], l: [200, 200], r: [160, 185] } },
  bike: { an: ['hip', 48, 64], hold: 'none', props: [['bike']], s: { t: 50, a: [120, 105], l: [75, 175], r: [135, 205] }, e: { t: 50, a: [120, 105], l: [135, 205], r: [75, 175] } },
  crosstrainer: { an: ['hip', 56, 58], hold: 'none', s: { t: 5, a: [150, 40], b: [190, 60], l: [160, 190], r: [195, 200] }, e: { t: 5, a: [190, 60], b: [150, 40], l: [195, 200], r: [160, 190] } },
  rower: { an: ['an', 100, 104], hold: 'handle', props: [['line', 6, 108, 116, 108, 3], ['line', 104, 96, 106, 108, 3]], s: { t: 30, a: [95, 95], l: [35, 150, 60] }, e: { t: 340, a: [195, 88], l: [92, 92, 30] } },
  stairs: { an: ['hip', 58, 62], hold: 'none', props: [['box', 64, 100, 30, 12]], s: { t: 10, a: [175, 160], l: [125, 192], r: [185, 185] }, e: { t: 10, a: [175, 160], l: [180, 182], r: [140, 200] } },
  swim: { an: ['hip', 60, 64], hold: 'none', floor: false, props: [['water', 60]], s: { t: 92, a: [92, 92], b: [200, 200], l: [268, 262], r: [272, 278] }, e: { t: 92, a: [200, 200], b: [92, 92], l: [272, 278], r: [268, 262] } },
  jumprope: { an: ['an', 58, 109], hold: 'none', s: { t: 0, a: [165, 115], l: [180, 180, 120] }, e: { t: 0, a: [165, 115], l: [176, 188, 135], an: ['an', 58, 101] } },
  burpees: { an: ['an', 56, 109], hold: 'none', s: { t: 0, a: [12, 8], l: [180, 180] }, e: { t: 76, a: [180, 180], l: [256, 256, 165], an: ['to', 18, 111] } },
};
// Ersatz nach Bewegungsmuster, wenn es für eine Grundübung keine eigene Zeichnung gibt
const BY_PATTERN = { squat: 'squat', hinge: 'rdl', lunge: 'lunge', legExt: 'legext', legCurl: 'legcurl', calf: 'calf', glute: 'hipthrust', hpush: 'pushup', chestIso: 'fly', vpush: 'ohp', lateral: 'lateral', rear: 'rearfly', shrug: 'shrug', hpull: 'row', vpull: 'latpull', biceps: 'curl', triceps: 'pushdown', forearm: 'wristcurl', core: 'crunch', coreRot: 'russian', cardio: 'walk' };

function poseFor(ex) {
  if (!ex) return null;
  let p = POSES[ex.id] || (ex.base && POSES[ex.base]) || (ex.pattern && POSES[BY_PATTERN[ex.pattern]]) || null;
  while (typeof p === 'string') p = POSES[p];
  return p;
}

/* ---------- Gelenke berechnen ---------- */
function joints(pose, v, anchor) {
  const J = {};
  const t = pose.t || 0;
  const a = pose.a || [180, 180], l = pose.l || [180, 180];
  if (v === 'front') {
    const b = pose.b || a.map(x => 360 - x), r = pose.r || l.map(x => 360 - x);
    J.hip = [0, 0];
    const sc = add(J.hip, t, L.torso);
    const sy = pose.sy || 0;
    J.sc = sc;
    // Schultern und Hüften drehen mit dem Rumpf mit
    const off = (p, x, y) => { const r = dir(t + 90), d = dir(t + 180); return [p[0] + r[0] * x + d[0] * y, p[1] + r[1] * x + d[1] * y]; };
    J.sh = off(sc, 9, 2 + sy); J.sh2 = off(sc, -9, 2 + sy);
    J.head = add(sc, t, L.neck + 1 + sy * .3);
    J.hp = off(J.hip, 4.5, 2); J.hp2 = off(J.hip, -4.5, 2);
    J.el = add(J.sh, a[0], L.ua); J.ha = add(J.el, a[1], L.fa);
    J.el2 = add(J.sh2, b[0], L.ua); J.ha2 = add(J.el2, b[1], L.fa);
    J.kn = add(J.hp, l[0], L.th); J.an = add(J.kn, l[1], L.sh); J.to = add(J.an, l[2] ?? l[1], 3);
    J.kn2 = add(J.hp2, r[0], L.th); J.an2 = add(J.kn2, r[1], L.sh); J.to2 = add(J.an2, r[2] ?? r[1], 3);
  } else {
    const b = pose.b || a, r = pose.r || l;
    J.hip = [0, 0];
    J.sh = add(J.hip, t, L.torso);
    J.head = add(J.sh, t + (pose.hn || 0), L.neck);
    J.el = add(J.sh, a[0], L.ua); J.ha = add(J.el, a[1], L.fa); J.hd = add(J.ha, a[2] ?? a[1], L.hand);
    J.el2 = add(J.sh, b[0], L.ua); J.ha2 = add(J.el2, b[1], L.fa);
    J.kn = add(J.hip, l[0], L.th); J.an = add(J.kn, l[1], L.sh); J.to = add(J.an, l[2] ?? 95, L.ft);
    J.kn2 = add(J.hip, r[0], L.th); J.an2 = add(J.kn2, r[1], L.sh); J.to2 = add(J.an2, r[2] ?? 95, L.ft);
  }
  const [name, x, y] = anchor;
  const p = J[name] || J.hip;
  const dx = x - p[0], dy = y - p[1];
  for (const k in J) J[k] = [J[k][0] + dx, J[k][1] + dy];
  J._t = t; J._a = a; J._l = l;
  return J;
}

// Winkel auf kürzestem Weg mischen
function mixAng(x, y, k) { let d = ((y - x) % 360 + 540) % 360 - 180; return x + d * k; }
function mixArr(x, y, k) { if (!x && !y) return undefined; x = x || y; y = y || x; return x.map((v, i) => (v == null || y[i] == null) ? (v ?? y[i]) : mixAng(v, y[i], k)); }
function mixPose(s, e, k) {
  return { t: mixAng(s.t || 0, e.t || 0, k), a: mixArr(s.a, e.a, k), b: mixArr(s.b, e.b, k), l: mixArr(s.l, e.l, k), r: mixArr(s.r, e.r, k), sy: (s.sy || 0) + ((e.sy || 0) - (s.sy || 0)) * k, hn: 0 };
}
function jointsAt(spec, k) {
  const v = spec.v || 'side';
  const aS = spec.s.an || spec.an, aE = spec.e.an || spec.an;
  if (k <= 0) return joints(spec.s, v, aS);
  if (k >= 1) return joints(spec.e, v, aE);
  const p = mixPose(spec.s, spec.e, k);
  const J1 = joints(p, v, aS), J2 = joints(p, v, aE);
  const J = {};
  for (const n in J1) J[n] = Array.isArray(J1[n]) && J1[n].length === 2 && typeof J1[n][0] === 'number' && n[0] !== '_' ? [J1[n][0] + (J2[n][0] - J1[n][0]) * k, J1[n][1] + (J2[n][1] - J1[n][1]) * k] : J1[n];
  return J;
}

/* ---------- Muskeln auf der Figur ---------- */
// [Segment, von, bis, Seite (f vorne, b hinten, 0 Mitte), Abstand, Breite]
const OV_SIDE = {
  chest: [['torso', .6, .9, 'f', 2.6, 5]],
  abs: [['torso', .12, .56, 'f', 2.8, 4]],
  obliques: [['torso', .14, .52, 0, 0, 5.5]],
  lats: [['torso', .42, .82, 'b', 1.8, 6]],
  upperBack: [['torso', .72, .97, 'b', 3, 4.5]],
  traps: [['torso', .9, 1.1, 'b', 2.2, 4]],
  lowerBack: [['torso', .04, .4, 'b', 3, 4]],
  glutes: [['torso', -.14, .1, 'b', 3, 6.5]],
  hipFlexors: [['torso', -.08, .12, 'f', 3.2, 4]],
  frontDelts: [['dot', 'sh', 'f', 2.2, 3.6]],
  sideDelts: [['dot', 'sh', 0, 0, 3.8]],
  rearDelts: [['dot', 'sh', 'b', 2.2, 3.6]],
  biceps: [['ua', .15, .85, 'f', 1.3, 3.4]],
  triceps: [['ua', .15, .85, 'b', 1.3, 3.4]],
  forearms: [['fa', .08, .7, 0, 0, 3.6]],
  quads: [['th', .1, .86, 'f', 1.8, 5]],
  hamstrings: [['th', .12, .86, 'b', 1.8, 5]],
  adductors: [['th', .08, .55, 0, 0, 4.4]],
  abductors: [['th', -.05, .32, 'f', .8, 6]],
  calves: [['sh', .08, .55, 'b', 1.4, 4.2]],
};
const OV_FRONT = {
  chest: [['torso', .62, .88, 'x', 3.6, 6], ['torso', .62, .88, 'x', -3.6, 6]],
  abs: [['torso', .1, .58, 'x', 0, 5]],
  obliques: [['torso', .14, .55, 'x', 6.6, 3], ['torso', .14, .55, 'x', -6.6, 3]],
  lats: [['torso', .45, .86, 'x', 6.4, 4], ['torso', .45, .86, 'x', -6.4, 4]],
  upperBack: [['torso', .7, .94, 'x', 3.6, 5], ['torso', .7, .94, 'x', -3.6, 5]],
  traps: [['torso', .98, 1.04, 'x', 4.5, 3.6], ['torso', .98, 1.04, 'x', -4.5, 3.6]],
  lowerBack: [['torso', .04, .34, 'x', 2.6, 3.4], ['torso', .04, .34, 'x', -2.6, 3.4]],
  glutes: [['torso', -.1, .1, 'x', 4.6, 6], ['torso', -.1, .1, 'x', -4.6, 6]],
  hipFlexors: [['torso', -.06, .08, 'x', 3.2, 3.2], ['torso', -.06, .08, 'x', -3.2, 3.2]],
  frontDelts: [['dot', 'sh', 0, 0, 3.6], ['dot', 'sh2', 0, 0, 3.6]],
  sideDelts: [['dot', 'sh', 'x', 1, 3.8], ['dot', 'sh2', 'x', -1, 3.8]],
  rearDelts: [['dot', 'sh', 0, 0, 3.4], ['dot', 'sh2', 0, 0, 3.4]],
  biceps: [['ua', .15, .85, 0, 0, 3.4], ['ua2', .15, .85, 0, 0, 3.4]],
  triceps: [['ua', .15, .85, 0, 0, 3.4], ['ua2', .15, .85, 0, 0, 3.4]],
  forearms: [['fa', .08, .7, 0, 0, 3.4], ['fa2', .08, .7, 0, 0, 3.4]],
  quads: [['th', .1, .86, 0, 0, 5], ['th2', .1, .86, 0, 0, 5]],
  hamstrings: [['th', .14, .86, 0, 0, 4.4], ['th2', .14, .86, 0, 0, 4.4]],
  adductors: [['th', .06, .6, 'in', 1.6, 3.4], ['th2', .06, .6, 'in', 1.6, 3.4]],
  abductors: [['th', -.06, .3, 'out', 1.8, 4], ['th2', -.06, .3, 'out', 1.8, 4]],
  calves: [['sh', .08, .55, 0, 0, 4], ['sh2', .08, .55, 0, 0, 4]],
};

const seg = (p, q, w, cls) => `<line class="${cls}" x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke-width="${w}"/>`;
const dot = (p, r, cls) => `<circle class="${cls}" cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}"/>`;

function angOf(p, q) { return Math.atan2(q[0] - p[0], -(q[1] - p[1])) * 180 / Math.PI; }

function overlay(o, segs, J, v, cls) {
  const [name] = o;
  if (name === 'dot') {
    const [, j, side, off, r] = o;
    let p = J[j];
    if (side === 'f' || side === 'b') { const n = dir(J._t + (side === 'f' ? 90 : -90)); p = [p[0] + n[0] * off, p[1] + n[1] * off]; }
    else if (side === 'x') p = [p[0] + off, p[1]];
    return dot(p, r, cls);
  }
  const s = segs[name];
  if (!s) return '';
  const [, from, to, side, off, w] = o;
  const [p, q] = s;
  const P = k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  let a = P(from), b = P(to);
  let n = [0, 0];
  const ang = angOf(p, q);
  if (side === 'f' || side === 'b') {
    // Rumpf: vorne = 90° im Uhrzeigersinn; Gliedmaßen: vorne = 90° gegen den Uhrzeigersinn
    const isTorso = name === 'torso';
    const fa = isTorso ? ang + 90 : ang - 90;
    n = dir(side === 'f' ? fa : fa + 180).map(x => x * off);
  } else if (side === 'x') n = [off, 0];
  else if (side === 'in' || side === 'out') {
    const right = name.slice(-1) !== '2';
    const sgn = (side === 'in') === right ? -1 : 1;
    n = [sgn * off, 0];
  }
  a = [a[0] + n[0], a[1] + n[1]]; b = [b[0] + n[0], b[1] + n[1]];
  return seg(a, b, w, cls);
}

/* ---------- Zeichnen ---------- */
function eqProp(ex) {
  const eq = (ex && ex.eq) || [];
  if (eq.includes('barbell')) return 'bb';
  if (eq.includes('dumbbell')) return 'db';
  if (eq.includes('kettlebell')) return 'kb';
  if (eq.includes('cable')) return 'cable';
  if (eq.includes('band')) return 'band';
  if (eq.includes('machine')) return 'machine';
  return ex && ex.kind === 'weight' ? 'db' : 'none';
}

function drawProps(spec, J, front) {
  let out = '';
  for (const p of spec.props || []) {
    const [k] = p;
    if (k === 'bench') {
      const [, x1, x2, y] = p;
      out += `<rect class="fp" x="${x1}" y="${y}" width="${x2 - x1}" height="5" rx="2.5"/>`;
      out += seg([x1 + 5, y + 4], [x1 + 5, FLOOR], 2.4, 'fpl') + seg([x2 - 5, y + 4], [x2 - 5, FLOOR], 2.4, 'fpl');
    } else if (k === 'incl') {
      const [, x1, y1, x2, y2] = p; out += seg([x1, y1], [x2, y2], 5, 'fpl');
    } else if (k === 'box') {
      const [, x, y, w, h] = p; out += `<rect class="fp" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`;
    } else if (k === 'bar') {
      const [, x1, x2, y] = p; out += seg([x1, y], [x2, y], 2.6, 'fpl');
    } else if (k === 'wall') {
      out += `<rect class="fp" x="${p[1] - 4}" y="22" width="4" height="${FLOOR - 22}" rx="1"/>`;
    } else if (k === 'line') {
      const [, x1, y1, x2, y2, w] = p; out += seg([x1, y1], [x2, y2], w || 3, 'fpl');
    } else if (k === 'water') {
      const y = p[1]; out += `<path class="fwater" d="M2 ${y} q7 -3 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0"/>`;
    } else if (k === 'bike') {
      out += `<circle class="fpo" cx="30" cy="96" r="14"/><circle class="fpo" cx="92" cy="96" r="14"/>`;
      out += seg([30, 96], [50, 70], 2.2, 'fpl') + seg([50, 70], [80, 70], 2.2, 'fpl') + seg([80, 70], [92, 96], 2.2, 'fpl') + seg([50, 70], [62, 96], 2.2, 'fpl') + seg([62, 96], [80, 70], 2.2, 'fpl');
      out += seg([44, 66], [54, 66], 3.2, 'fpl') + seg([80, 70], [84, 50], 2.2, 'fpl') + seg([84, 50], [90, 48], 3, 'fpl');
    }
  }
  return out;
}
function drawPropsFront(spec, J) {
  let out = '';
  for (const p of spec.props || []) {
    if (p[0] === 'pad' && J[p[1]]) out += dot(J[p[1]], 4, 'fp');
    if (p[0] === 'plate' && J[p[1]]) {
      const j = J[p[1]], a = p[2];
      out += seg(add(j, a, -9), add(j, a, 9), 3.2, 'fpl');
    }
  }
  return out;
}

function drawWeights(spec, J, ex, v) {
  const hold = spec.hold || 'hands';
  if (hold === 'none') return '';
  let kind = eqProp(ex);
  if (kind === 'none') return '';
  const pul = spec.pul;
  if (hold === 'wheel') return dot(J.ha, 5.5, 'fpo') + dot(J.ha, 1.6, 'fpd');
  if (kind === 'cable' || kind === 'band' || (kind === 'machine' && pul)) {
    if (!pul) return dot(J.ha, 2.2, 'fpd');
    return seg(pul, J.ha, 1.2, kind === 'band' ? 'fband' : 'fcable') + dot(pul, 3, 'fpo') + seg(add(J.ha, 90, -2.5), add(J.ha, 90, 2.5), 2.4, 'fpd');
  }
  if (kind === 'machine' || hold === 'handle') return dot(J.ha, 2.4, 'fpd');
  if (hold === 'back') { const p = add(J.sh, J._t - 90, 7); return kind === 'bb' ? dot(p, 6.5, 'fbb') + dot(p, 1.4, 'fpd') : dot(J.ha, 3.4, 'fdb'); }
  if (hold === 'hip') return kind === 'bb' ? dot(add(J.hip, J._t + 90, 3), 8, 'fbb') + dot(add(J.hip, J._t + 90, 3), 1.6, 'fpd') : dot(add(J.hip, J._t + 90, 5), 3.6, 'fdb');
  if (hold === 'chest') {
    if (kind === 'kb' || kind === 'db') return dot(add(J.ha, 90, 2), 4.2, 'fdb');
  }
  if (v === 'front') {
    if (kind === 'bb') {
      const y = (J.ha[1] + J.ha2[1]) / 2;
      const x1 = Math.min(J.ha[0], J.ha2[0]) - 9, x2 = Math.max(J.ha[0], J.ha2[0]) + 9;
      return seg([x1, y], [x2, y], 1.8, 'fpd') + `<rect class="fbb" x="${f1(x1 - 2)}" y="${f1(y - 7)}" width="4" height="14" rx="1.5"/><rect class="fbb" x="${f1(x2 - 2)}" y="${f1(y - 7)}" width="4" height="14" rx="1.5"/>`;
    }
    return [J.ha, J.ha2].map(h => kind === 'kb' ? dot([h[0], h[1] + 4], 4.2, 'fdb') : `<rect class="fdb" x="${f1(h[0] - 4)}" y="${f1(h[1] - 2.2)}" width="8" height="4.4" rx="2"/>`).join('');
  }
  if (kind === 'bb') return dot(J.ha, 8, 'fbb') + dot(J.ha, 1.6, 'fpd');
  if (kind === 'kb') return dot([J.ha[0], J.ha[1] + 4.2], 4.4, 'fdb');
  return dot(J.ha, 3.6, 'fdb');
}

function render(spec, J, ex, main, sec) {
  const v = spec.v || 'side';
  const front = v === 'front';
  const S = {
    torso: [J.hip, front ? J.sc : J.sh],
    ua: [J.sh, J.el], fa: [J.el, J.ha], ua2: [J.sh2 || J.sh, J.el2], fa2: [J.el2, J.ha2],
    th: [J.hp || J.hip, J.kn], sh: [J.kn, J.an], th2: [J.hp2 || J.hip, J.kn2], sh2: [J.kn2, J.an2],
  };
  const OV = front ? OV_FRONT : OV_SIDE;
  const ovFor = (segName, far) => {
    let out = '';
    for (const [list, cls] of [[sec, 'fm2'], [main, 'fm']]) {
      for (const m of list) for (const o of OV[m] || []) {
        if (o[0] === segName || (o[0] === 'dot' && segName === 'torso')) out += overlay(o, S, J, v, cls + (far ? ' far' : ''));
      }
    }
    return out;
  };
  let out = '';
  if (spec.floor !== false) out += seg([4, FLOOR], [116, FLOOR], 1.2, 'ffloor');
  out += drawProps(spec, J, front);
  const W = { torso: front ? 16 : 11, ua: 6.2, fa: 5.2, th: front ? 7.6 : 8.4, sh: 6.2, ft: 3.6 };
  if (front) {
    out += seg(J.hp2, J.kn2, W.th, 'fb') + seg(J.kn2, J.an2, W.sh, 'fb') + seg(J.an2, J.to2, W.ft, 'fb') + ovFor('th2') + ovFor('sh2');
    out += seg(J.hp, J.kn, W.th, 'fb') + seg(J.kn, J.an, W.sh, 'fb') + seg(J.an, J.to, W.ft, 'fb') + ovFor('th') + ovFor('sh');
    out += seg(J.hip, J.sc, W.torso, 'fb') + seg(J.hp2, J.hp, 9, 'fb') + seg(J.sh2, J.sh, 7, 'fb');
    out += seg(J.sc, J.head, 4.6, 'fb') + dot(J.head, 6.4, 'fb fhead');
    out += ovFor('torso');
    out += seg(J.sh2, J.el2, W.ua, 'fb') + seg(J.el2, J.ha2, W.fa, 'fb') + ovFor('ua2') + ovFor('fa2');
    out += seg(J.sh, J.el, W.ua, 'fb') + seg(J.el, J.ha, W.fa, 'fb') + ovFor('ua') + ovFor('fa');
  } else {
    // hintere Seite (blasser)
    out += seg(J.hip, J.kn2, W.th, 'fb far') + seg(J.kn2, J.an2, W.sh, 'fb far') + seg(J.an2, J.to2, W.ft, 'fb far') + ovFor('th2', true) + ovFor('sh2', true);
    out += seg(J.sh, J.el2, W.ua, 'fb far') + seg(J.el2, J.ha2, W.fa, 'fb far') + ovFor('ua2', true) + ovFor('fa2', true);
    out += seg(J.hip, J.sh, W.torso, 'fb') + seg(J.sh, J.head, 4.6, 'fb') + dot(J.head, 6.4, 'fb fhead');
    out += ovFor('torso');
    out += seg(J.hip, J.kn, W.th, 'fb') + seg(J.kn, J.an, W.sh, 'fb') + seg(J.an, J.to, W.ft, 'fb') + ovFor('th') + ovFor('sh');
    out += seg(J.sh, J.el, W.ua, 'fb') + seg(J.el, J.ha, W.fa, 'fb') + (J.hd && spec.s.a && spec.s.a[2] != null ? seg(J.ha, J.hd, 3.4, 'fb') : '') + ovFor('ua') + ovFor('fa');
  }
  out += drawPropsFront(spec, J);
  out += drawWeights(spec, J, ex, v);
  return out;
}

// Seitliche Muskeln (Arme, Beine) werden auf beiden Seiten gezeigt; für 'ua2' usw. gelten dieselben Einträge
for (const OV of [OV_SIDE]) for (const m in OV) {
  const extra = [];
  for (const o of OV[m]) if (['ua', 'fa', 'th', 'sh'].includes(o[0])) extra.push([o[0] + '2', ...o.slice(1)]);
  OV[m] = OV[m].concat(extra);
}

/* ---------- Öffentliche Funktionen ---------- */
const REG = new Map();
let uid = 0;

function musclesFor(ex) {
  const main = musclesOf(ex.m || []);
  const sec = musclesOf(ex.s || []).filter(m => !main.includes(m));
  return { main, sec };
}

export function hasFigure(ex) { return !!poseFor(ex); }

export function figureSvg(ex, which = 's') {
  const spec = poseFor(ex);
  if (!spec) return '';
  const { main, sec } = musclesFor(ex);
  const J = jointsAt(spec, which === 'e' ? 1 : 0);
  return `<svg class="figsvg" viewBox="0 0 120 120" aria-hidden="true">${render(spec, J, ex, main, sec)}</svg>`;
}

/** Abbildung für das Info-Blatt: Start und Ende nebeneinander, darunter die Bewegung */
export function figureBlock(ex) {
  const spec = poseFor(ex);
  if (!spec) return '';
  const { main, sec } = musclesFor(ex);
  const still = JSON.stringify(spec.s) === JSON.stringify(spec.e);
  const id = 'fg' + (++uid);
  REG.set(id, { spec, ex, main, sec });
  const legend = `<div class="fig-legend">
      ${main.length ? `<span><i class="lg-m"></i>${main.map(muscleName).join(', ')}</span>` : ''}
      ${sec.length ? `<span><i class="lg-s"></i>${sec.map(muscleName).join(', ')}</span>` : ''}
    </div>`;
  if (still) {
    return `<div class="fig-wrap"><figure class="fig one">${figureSvg(ex, 's')}<figcaption>Position halten</figcaption></figure>${legend}</div>`;
  }
  return `<div class="fig-wrap">
    <div class="fig-pair">
      <figure class="fig">${figureSvg(ex, 's')}<figcaption>Start</figcaption></figure>
      <figure class="fig">${figureSvg(ex, 'e')}<figcaption>Ende</figcaption></figure>
    </div>
    <figure class="fig anim" data-fig="${id}"><svg class="figsvg" viewBox="0 0 120 120" aria-hidden="true">${render(spec, jointsAt(spec, 0), ex, main, sec)}</svg><figcaption>Bewegung</figcaption></figure>
    ${legend}
  </div>`;
}

/** Startet die Bewegungen in einem Bereich (z. B. im Info-Blatt) */
export function mountFigures(root) {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('[data-fig]').forEach(el => {
    const item = REG.get(el.dataset.fig);
    if (!item) return;
    const svg = el.querySelector('svg');
    if (reduce) { el.hidden = true; return; }
    const T = 2800;
    const t0 = performance.now();
    const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    const step = now => {
      if (!el.isConnected) { REG.delete(el.dataset.fig); return; }
      const ph = ((now - t0) % T) / T;
      let k;
      if (ph < .12) k = 0; else if (ph < .47) k = ease((ph - .12) / .35); else if (ph < .6) k = 1; else if (ph < .95) k = 1 - ease((ph - .6) / .35); else k = 0;
      svg.innerHTML = render(item.spec, jointsAt(item.spec, k), item.ex, item.main, item.sec);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// Für die Vorschau / Tests
export const _poses = POSES;
export const _dbg = { jointsAt, poseFor };
