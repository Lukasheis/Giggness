// core.js – reine Rechenlogik ohne DOM (mit jsc testbar)
import { EXERCISES, MUSCLES, MUSCLE_ALIASES, BASES, CATEGORIES, EQUIPMENT, FOODS, MOTIVATION, GYM_EQUIPMENT } from './data.js';

export { EXERCISES, MUSCLES, BASES, CATEGORIES, EQUIPMENT, FOODS, MOTIVATION };
export const APP_VERSION = '1.1.0';
export const DATA_VERSION = 2;
const DAY = 86400000;

/* ---------- Zahlen & Datum (Deutsch/Österreich) ---------- */

export function fmtNum(n, decimals = 0) {
  if (n == null || !isFinite(n)) return '–';
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(decimals);
  let [int, dec] = fixed.split('.');
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (neg && Number(fixed) === 0) return int + (dec ? ',' + dec : '');
  return (neg ? '−' : '') + int + (dec ? ',' + dec : '');
}

/** Zahl mit höchstens `max` Nachkommastellen, ohne unnötige Nullen: 82,5 / 80 */
export function fmtDec(n, max = 1) {
  if (n == null || !isFinite(n)) return '–';
  const r = Math.round(n * 10 ** max) / 10 ** max;
  const decimals = Number.isInteger(r) ? 0 : String(r).split('.')[1].length;
  return fmtNum(r, Math.min(max, decimals));
}

export function parseNum(str) {
  if (typeof str === 'number') return str;
  if (str == null) return NaN;
  const s = String(str).trim().replace(/\s/g, '');
  if (!s) return NaN;
  // "82,5" = 82,5 · "12.000" = zwölftausend · "1.234,5" = 1234,5 · "82.5" wird als 82,5 gelesen
  let cleaned;
  if (s.includes(',')) cleaned = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) cleaned = s.replace(/\./g, '');
  else cleaned = s;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

export function pad2(n) { return String(n).padStart(2, '0'); }

export function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function dayKeyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function keyToTs(key) { return dayKeyToDate(key).getTime(); }

export function addDays(date, n) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

export function shiftKey(key, n) { return dayKey(addDays(dayKeyToDate(key), n).getTime()); }

export function startOfDay(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** Montag 0:00 der Woche, in der ts liegt */
export function startOfWeek(ts) {
  const d = new Date(startOfDay(ts));
  return addDays(d, -((d.getDay() + 6) % 7)).getTime();
}

export function startOfMonth(ts) { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
export function startOfYear(ts) { return new Date(new Date(ts).getFullYear(), 0, 1).getTime(); }

/** Kalenderwoche nach ISO 8601 */
export function isoWeek(ts) {
  const d = new Date(startOfDay(ts));
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - week1) / DAY - 3 + ((week1.getDay() + 6) % 7)) / 7);
}

export const MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const MONTHS_SHORT = ['Jän.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.'];
export const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const WEEKDAYS_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function fmtDate(ts, opts = {}) {
  if (ts == null) return '–';
  const d = new Date(ts);
  const m = opts.long ? MONTHS[d.getMonth()] : MONTHS_SHORT[d.getMonth()];
  const s = `${opts.weekday ? WEEKDAYS_SHORT[d.getDay()] + ', ' : ''}${d.getDate()}. ${m}`;
  return opts.year === false ? s : `${s} ${d.getFullYear()}`;
}

export function fmtTime(ts) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Tagesbezeichnung relativ zu heute */
export function relDay(key, now = Date.now()) {
  const today = dayKey(now);
  if (key === today) return 'Heute';
  if (key === shiftKey(today, -1)) return 'Gestern';
  if (key === shiftKey(today, 1)) return 'Morgen';
  return fmtDate(keyToTs(key), { weekday: true, year: new Date(keyToTs(key)).getFullYear() !== new Date(now).getFullYear() });
}

/** Dauer in Sekunden → "1 h 05 min" bzw. "25 min" */
export function fmtDuration(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h} h ${pad2(m)} min`;
  if (m > 0) return `${m} min`;
  return sec > 0 ? `${sec} s` : '0 min';
}

/** Stoppuhr-Anzeige: "05:09" bzw. "1:05:09" */
export function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${pad2(m)}:${pad2(s)}`;
}

/** Sekunden als "45 s" oder "1:30 min" */
export function fmtSec(sec) {
  sec = Math.round(sec || 0);
  if (sec < 60) return `${sec} s`;
  return `${Math.floor(sec / 60)}:${pad2(sec % 60)} min`;
}

/* ---------- Einheiten ----------
 * Gespeichert wird immer metrisch (kg, cm, km). Angezeigt und eingegeben wird in der gewählten Einheit.
 */
const LB = 0.45359237, IN = 2.54, MI = 1.609344;
const UNITS = { weight: 'kg', length: 'cm', dist: 'km' };
export function setUnits(u = {}) { Object.assign(UNITS, { weight: 'kg', length: 'cm', dist: 'km' }, u); }
export function units() { return { ...UNITS }; }
export function wU() { return UNITS.weight; }
export function toW(kg) { return kg == null || kg === '' ? null : UNITS.weight === 'lb' ? Number(kg) / LB : Number(kg); }
export function fromW(v) { return v == null || isNaN(v) ? null : UNITS.weight === 'lb' ? v * LB : v; }
export function fmtW(kg, dec = 2, unit = true) { return kg == null ? '–' : `${fmtDec(toW(kg), UNITS.weight === 'lb' ? 1 : dec)}${unit ? ' ' + UNITS.weight : ''}`; }
export function lenU() { return UNITS.length === 'in' ? 'in' : 'cm'; }
export function toLen(cm) { return cm == null || cm === '' ? null : UNITS.length === 'in' ? Number(cm) / IN : Number(cm); }
export function fromLen(v) { return v == null || isNaN(v) ? null : UNITS.length === 'in' ? v * IN : v; }
export function fmtLen(cm, dec = 1, unit = true) { return cm == null ? '–' : `${fmtDec(toLen(cm), dec)}${unit ? ' ' + lenU() : ''}`; }
export function distU() { return UNITS.dist === 'mi' ? 'mi' : 'km'; }
export function toDist(km) { return km == null || km === '' ? null : UNITS.dist === 'mi' ? Number(km) / MI : Number(km); }
export function fromDist(v) { return v == null || isNaN(v) ? null : UNITS.dist === 'mi' ? v * MI : v; }
export function fmtDist(km, dec = 2, unit = true) { return km == null ? '–' : `${fmtDec(toDist(km), dec)}${unit ? ' ' + distU() : ''}`; }

export function fmtKg(kg) { return fmtW(kg); }

export function greeting(ts) {
  const h = new Date(ts).getHours();
  if (h < 5) return 'Gute Nacht';
  if (h < 11) return 'Guten Morgen';
  if (h < 18) return 'Hallo';
  return 'Guten Abend';
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ---------- Motivation ---------- */

/** Ein Spruch pro Tag, über die Tage gut gemischt */
export function quoteOfDay(key, list = MOTIVATION) {
  if (!list.length) return '';
  const n = Math.floor(keyToTs(key) / DAY + 0.5);
  // Primzahl-Schritt sorgt dafür, dass alle Sprüche drankommen, bevor sich einer wiederholt
  const step = 37 % list.length || 1;
  return list[(((n * step) % list.length) + list.length) % list.length];
}

/* ---------- PIN ---------- */

export function hashPin(pin, salt) {
  let h = `${salt}:${pin}`;
  for (let i = 0; i < 500; i++) h = hashStr(h + i).toString(36) + h.length;
  return h;
}

export function isValidPin(pin) { return /^\d{4}$/.test(String(pin)); }

/* ---------- Energie: Grundumsatz, Tagesbedarf, Makros ---------- */

export const ACTIVITY = [
  { id: 1.2, name: 'Kaum Bewegung', desc: 'Sitzende Tätigkeit, wenig Sport' },
  { id: 1.375, name: 'Leicht aktiv', desc: '1–3 Trainings pro Woche' },
  { id: 1.55, name: 'Mäßig aktiv', desc: '3–5 Trainings pro Woche' },
  { id: 1.725, name: 'Sehr aktiv', desc: '6–7 Trainings oder körperliche Arbeit' },
  { id: 1.9, name: 'Extrem aktiv', desc: 'Harte körperliche Arbeit und Training' },
];

export const GOALS = { lose: 'Abnehmen', keep: 'Gewicht halten', gain: 'Muskeln aufbauen' };

export function ageFrom(birth, now = Date.now()) {
  if (!birth) return null;
  const b = dayKeyToDate(birth), n = new Date(now);
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

/** Grundumsatz nach Mifflin-St Jeor (kcal pro Tag) */
export function bmr({ sex, kg, cm, age }) {
  if (!kg || !cm || age == null) return null;
  return Math.round(10 * kg + 6.25 * cm - 5 * age + (sex === 'f' ? -161 : 5));
}

/** Komplette Energie-Berechnung aus Profil und aktuellem Gewicht */
export function energy(profile, kg, now = Date.now()) {
  const age = ageFrom(profile.birth, now);
  const base = bmr({ sex: profile.sex, kg, cm: profile.height, age });
  if (!base) return null;
  const tdee = Math.round(base * (Number(profile.activity) || 1.375));
  const rate = Number(profile.rate) || 0;
  let delta = 0;
  if (profile.goal === 'lose') delta = -Math.round((rate || 0.5) * 7700 / 7);
  if (profile.goal === 'gain') delta = Math.round((rate || 0.25) * 7700 / 7);
  const floor = Math.max(base, profile.sex === 'f' ? 1200 : 1500);
  let target = tdee + delta;
  const limited = profile.goal === 'lose' && target < floor;
  if (limited) target = floor;
  target = Math.round(target / 10) * 10;
  const macros = macroTargets(target, kg, profile.goal);
  return { age, bmr: base, tdee, delta: target - tdee, target, limited, ...macros };
}

/** Eiweiß nach Körpergewicht, Fett ~27 % der Energie, Rest Kohlenhydrate (Gramm) */
export function macroTargets(kcal, kg, goal) {
  const perKg = goal === 'lose' ? 2.0 : goal === 'gain' ? 1.8 : 1.6;
  const protein = Math.round(kg * perKg);
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { protein, fat, carbs };
}

export function bmi(kg, cm) {
  if (!kg || !cm) return null;
  return kg / ((cm / 100) ** 2);
}

/* ---------- Ernährung ---------- */

export const MEALS = [
  { id: 'breakfast', name: 'Frühstück' },
  { id: 'lunch', name: 'Mittagessen' },
  { id: 'dinner', name: 'Abendessen' },
  { id: 'snack', name: 'Snacks' },
];

/** Passende Mahlzeit nach Uhrzeit */
export function mealForTime(ts) {
  const h = new Date(ts).getHours();
  if (h < 10) return 'breakfast';
  if (h < 14) return 'lunch';
  if (h >= 17 && h < 22) return 'dinner';
  return 'snack';
}

/** Nährwerte für eine Menge (in g/ml) eines Lebensmittels */
export function nutrientsFor(food, amount) {
  const f = (Number(amount) || 0) / 100;
  const r = v => Math.round((Number(v) || 0) * f * 10) / 10;
  return { kcal: Math.round((Number(food.kcal) || 0) * f), p: r(food.p), c: r(food.c), f: r(food.f) };
}

export function sumNutrients(entries) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const e of entries) { t.kcal += Number(e.kcal) || 0; t.p += Number(e.p) || 0; t.c += Number(e.c) || 0; t.f += Number(e.f) || 0; }
  t.p = Math.round(t.p * 10) / 10; t.c = Math.round(t.c * 10) / 10; t.f = Math.round(t.f * 10) / 10;
  return t;
}

/** Energie aus Makros (zur Plausibilitätsprüfung eigener Lebensmittel) */
export function kcalFromMacros(p, c, f) { return Math.round((p || 0) * 4 + (c || 0) * 4 + (f || 0) * 9); }

export function normalizeName(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').trim();
}

/** Lebensmittel-Suche: Favoriten, dann zuletzt verwendet, dann alphabetisch */
export function searchFoods(foods, query, { favs = [], recent = [] } = {}) {
  const q = normalizeName(query);
  const words = q.split(/\s+/).filter(Boolean);
  const favSet = new Set(favs);
  const recentIdx = new Map(recent.map((id, i) => [id, i]));
  return foods
    .filter(f => !f.hidden && words.every(w => normalizeName(f.name).includes(w)))
    .map(f => {
      const n = normalizeName(f.name);
      let score = 0;
      if (favSet.has(f.id)) score += 1000;
      if (recentIdx.has(f.id)) score += 500 - recentIdx.get(f.id);
      if (q && n.startsWith(q)) score += 200;
      return { f, score };
    })
    .sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name, 'de'))
    .map(x => x.f);
}

/** Zuletzt verwendete Lebensmittel (IDs, neueste zuerst, ohne Doppelte) */
export function recentFoodIds(entries, n = 12) {
  const out = [];
  const sorted = entries.filter(e => e.foodId).sort((a, b) => (b.at || 0) - (a.at || 0));
  for (const e of sorted) { if (!out.includes(e.foodId)) out.push(e.foodId); if (out.length >= n) break; }
  return out;
}

/** Tage hintereinander mit mindestens einem Ernährungseintrag */
export function logStreak(entries, now = Date.now()) {
  const days = new Set(entries.map(e => e.date));
  return countStreak(days, now);
}

function countStreak(days, now) {
  let key = dayKey(now);
  if (!days.has(key)) key = shiftKey(key, -1);
  let n = 0;
  while (days.has(key)) { n++; key = shiftKey(key, -1); }
  let longest = 0, run = 0, prev = null;
  for (const k of [...days].sort()) {
    run = prev && shiftKey(prev, 1) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  return { current: n, longest, today: days.has(dayKey(now)) };
}

/* ---------- Übungen ---------- */

const EX_MAP = new Map(EXERCISES.map(e => [e.id, e]));

/** Übung aus der Bibliothek oder den eigenen Übungen */
export function exerciseById(id, custom = []) {
  return EX_MAP.get(id) || custom.find(e => e.id === id) || null;
}

export function allExercises(custom = []) { return EXERCISES.concat(custom); }

export function muscleName(id) { const m = MUSCLES.find(x => x.id === id); return m ? m.name : id === 'shoulders' ? 'Schultern' : id; }
export function baseOf(ex) { return ex && ex.base ? BASES.find(b => b.id === ex.base) || null : null; }

export function equipmentFor(location, homeEquipment = []) {
  return location === 'gym' ? GYM_EQUIPMENT.slice() : homeEquipment.filter(e => e !== 'machine' && e !== 'cable');
}

export function isAvailable(ex, equipment) { return (ex.eq || []).every(e => equipment.includes(e)); }

/** Gewichtsschritt für die Steigerung */
export function weightStep(ex) {
  if (!ex) return 2.5;
  const eq = ex.eq || [];
  if (eq.includes('kettlebell')) return 4;
  if (eq.includes('dumbbell')) return 2;
  if (eq.includes('barbell')) return 2.5;
  return ['squat', 'hinge', 'lunge', 'glute'].includes(ex.pattern) ? 5 : 2.5;
}

/* ---------- Trainingsplan-Generator ---------- */

export const PLAN_GOALS = {
  muscle: 'Muskelaufbau',
  strength: 'Kraft',
  fatloss: 'Abnehmen & Straffen',
  fitness: 'Fitness & Ausdauer',
};
export const LEVELS = { 1: 'Anfänger', 2: 'Fortgeschritten', 3: 'Profi' };

const SPLITS = {
  fullA: { name: 'Ganzkörper A', slots: ['squat', 'hpush', 'hpull', 'hinge', 'vpush', 'core', 'biceps'] },
  fullB: { name: 'Ganzkörper B', slots: ['hinge', 'vpull', 'vpush', 'lunge', 'hpush', 'coreRot', 'triceps'] },
  fullC: { name: 'Ganzkörper C', slots: ['squat', 'hpull', 'hpush', 'glute', 'lateral', 'core', 'calf'] },
  upperA: { name: 'Oberkörper A', slots: ['hpush', 'hpull', 'vpush', 'vpull', 'lateral', 'biceps', 'triceps'] },
  lowerA: { name: 'Unterkörper A', slots: ['squat', 'hinge', 'lunge', 'legCurl', 'calf', 'core'] },
  upperB: { name: 'Oberkörper B', slots: ['vpull', 'hpush', 'hpull', 'vpush', 'rear', 'triceps', 'biceps'] },
  lowerB: { name: 'Unterkörper B', slots: ['hinge', 'squat', 'glute', 'legExt', 'calf', 'coreRot'] },
  push: { name: 'Push (Drücken)', slots: ['hpush', 'vpush', 'hpush', 'chestIso', 'lateral', 'triceps', 'triceps'] },
  pull: { name: 'Pull (Ziehen)', slots: ['vpull', 'hpull', 'hpull', 'rear', 'biceps', 'biceps', 'core'] },
  legs: { name: 'Beine', slots: ['squat', 'hinge', 'lunge', 'legCurl', 'legExt', 'calf', 'coreRot'] },
};

export function splitFor(days) {
  if (days <= 1) return ['fullA'];
  if (days === 2) return ['fullA', 'fullB'];
  if (days === 3) return ['fullA', 'fullB', 'fullC'];
  if (days === 4) return ['upperA', 'lowerA', 'upperB', 'lowerB'];
  if (days === 5) return ['push', 'pull', 'legs', 'upperB', 'lowerB'];
  return ['push', 'pull', 'legs', 'push', 'pull', 'legs'];
}

/** Ersatz-Muster, wenn für ein Muster keine Übung verfügbar ist */
const FALLBACK = {
  vpull: ['hpull', 'rear'], hpull: ['rear', 'vpull'], legCurl: ['hinge', 'glute'], legExt: ['squat', 'lunge'],
  chestIso: ['hpush'], lateral: ['vpush'], rear: ['hpull'], glute: ['hinge'], calf: [], coreRot: ['core'],
  vpush: ['hpush'], biceps: ['hpull'], triceps: ['hpush'], squat: ['lunge'], lunge: ['squat'], hinge: ['glute'],
};

const ISO = new Set(['legExt', 'legCurl', 'calf', 'chestIso', 'lateral', 'rear', 'biceps', 'triceps', 'glute', 'core', 'coreRot']);

/** Sätze, Wiederholungen und Pause für Ziel, Erfahrung und Übung */
export function planParams(goal, level, ex) {
  const iso = !ex.c || ISO.has(ex.pattern);
  const P = {
    muscle: iso ? [10, 15, 75] : (level >= 2 ? [6, 10, 120] : [8, 12, 120]),
    strength: iso ? [8, 12, 90] : [3, 6, 180],
    fatloss: iso ? [12, 15, 45] : [10, 15, 60],
    fitness: iso ? [12, 15, 60] : [8, 12, 90],
  }[goal] || [8, 12, 90];
  let sets = level >= 3 ? 4 : level === 2 ? 3 : (iso ? 2 : 3);
  if (goal === 'strength' && !iso && level >= 2) sets = level >= 3 ? 5 : 4;
  if (iso && level >= 3) sets = 3;
  const entry = { exId: ex.id, sets, repsMin: P[0], repsMax: P[1], rest: P[2], kg: null };
  if (ex.kind === 'reps' && ['muscle', 'fatloss', 'fitness'].includes(goal)) { entry.repsMin = Math.max(entry.repsMin, 8); entry.repsMax = Math.max(entry.repsMax, 15); }
  if (ex.kind === 'time') { entry.sec = level >= 3 ? 60 : level === 2 ? 45 : 30; entry.repsMin = entry.repsMax = null; entry.rest = 45; }
  if (ex.kind === 'cardio') { entry.sets = 1; entry.min = goal === 'fatloss' ? 20 : 15; entry.repsMin = entry.repsMax = null; entry.rest = 0; }
  return entry;
}

function pickExercise(pattern, ctx, depth = 0) {
  const cands = EXERCISES.filter(e => e.pattern === pattern && e.lvl <= ctx.level && isAvailable(e, ctx.equipment) && !ctx.dayUsed.has(e.id));
  if (cands.length) {
    // Am wenigsten oft verwendet zuerst; bei Gleichstand: Studio bevorzugt Geräte für Anfänger, sonst Reihenfolge der Bibliothek
    const score = e => {
      let s = (ctx.used.get(e.id) || 0) * 100 + EXERCISES.indexOf(e) * 0.01;
      if (ctx.level === 1 && e.eq.includes('barbell')) s += 5;
      if (ctx.level === 1 && e.eq.includes('machine')) s -= 1;
      if (ctx.level >= 2 && e.kind === 'reps' && ctx.equipment.length > 2) s += 3; // mit Hanteln lieber Zusatzgewicht
      if (ctx.goal === 'strength' && e.kind !== 'weight') s += 4;
      return s;
    };
    return cands.sort((a, b) => score(a) - score(b))[0];
  }
  if (depth > 1) return null;
  for (const alt of FALLBACK[pattern] || []) {
    const e = pickExercise(alt, ctx, depth + 1);
    if (e) return e;
  }
  return null;
}

/**
 * Plan nach festen Regeln erstellen.
 * opts: { goal, days, level, location: 'gym'|'home', equipment: [] (nur zuhause), name }
 */
export function generatePlan(opts) {
  const goal = PLAN_GOALS[opts.goal] ? opts.goal : 'muscle';
  const days = Math.max(1, Math.min(6, Number(opts.days) || 3));
  const level = Math.max(1, Math.min(3, Number(opts.level) || 1));
  const location = opts.location === 'home' ? 'home' : 'gym';
  const equipment = equipmentFor(location, opts.equipment || []);
  const maxSlots = level === 1 ? 5 : level === 2 ? 6 : 7;
  const used = new Map();
  const planDays = splitFor(days).map((key, i) => {
    const tpl = SPLITS[key];
    const ctx = { goal, level, equipment, used, dayUsed: new Set() };
    const exercises = [];
    for (const slot of tpl.slots) {
      if (exercises.length >= maxSlots) break;
      const ex = pickExercise(slot, ctx);
      if (!ex) continue;
      ctx.dayUsed.add(ex.id);
      used.set(ex.id, (used.get(ex.id) || 0) + 1);
      exercises.push(planParams(goal, level, ex));
    }
    if (goal === 'fatloss' || goal === 'fitness') {
      const cardio = pickExercise('cardio', ctx);
      if (cardio) { ctx.dayUsed.add(cardio.id); used.set(cardio.id, (used.get(cardio.id) || 0) + 1); exercises.push(planParams(goal, level, cardio)); }
    }
    // Gleiche Vorlage mehrmals pro Woche (z. B. Push 1 und Push 2) unterscheidbar machen
    const same = splitFor(days).filter(k => k === key).length > 1;
    const nth = splitFor(days).slice(0, i + 1).filter(k => k === key).length;
    return { id: 'd' + (i + 1), name: same ? `${tpl.name} ${nth}` : tpl.name, exercises };
  });
  const locName = location === 'gym' ? 'Studio' : 'Zuhause';
  return {
    name: opts.name || `${PLAN_GOALS[goal]} · ${days}× pro Woche`,
    goal, days, level, location, equipment: location === 'home' ? (opts.equipment || []).slice() : [],
    desc: `${locName} · ${LEVELS[level]}`,
    planDays,
  };
}

/** Alternativen zu einer Übung: gleiches Muster zuerst, dann gleiche Hauptmuskeln */
export function alternatives(exId, { equipment = GYM_EQUIPMENT, custom = [], exclude = [] } = {}) {
  const ex = exerciseById(exId, custom);
  if (!ex) return [];
  const pool = allExercises(custom).filter(e => e.id !== exId && !exclude.includes(e.id) && isAvailable(e, equipment));
  const same = pool.filter(e => e.pattern === ex.pattern);
  const muscle = pool.filter(e => e.pattern !== ex.pattern && e.m.some(m => ex.m.includes(m)) && e.kind !== 'cardio' && ex.kind !== 'cardio');
  return same.concat(muscle);
}

/* ---------- Training: Sätze, Volumen, Rekorde ---------- */

/** Geschätztes Maximalgewicht für eine Wiederholung (Epley) */
export function e1rm(kg, reps) {
  kg = Number(kg) || 0; reps = Number(reps) || 0;
  if (kg <= 0 || reps <= 0) return 0;
  if (reps === 1) return kg;
  return Math.round(kg * (1 + Math.min(reps, 15) / 30) * 10) / 10;
}

/* Satzarten: ohne t = Arbeitssatz, 'w' Aufwärmen, 'd' Dropsatz, 'f' bis zum Versagen */
export const SET_TYPES = {
  n: { name: 'Arbeitssatz', short: '' },
  w: { name: 'Aufwärmen', short: 'A' },
  d: { name: 'Dropsatz', short: 'D' },
  f: { name: 'Bis zum Versagen', short: 'V' },
};

export function doneSets(entry) { return (entry.sets || []).filter(s => s.done); }
/** Erledigte Sätze ohne Aufwärmsätze (zählen für Volumen, Rekorde, Muskeln, Vorschläge) */
export function workSets(entry) { return doneSets(entry).filter(s => s.t !== 'w'); }

/** Eintrag in Stufen statt kg (Maschine mit Steckgewicht) */
export function isStufe(entry) { return !!entry && entry.unit === 'stufe'; }

export function setVolume(s) { return (Number(s.kg) || 0) * (Number(s.reps) || 0); }

export function workoutStats(w) {
  let volume = 0, sets = 0, reps = 0, km = 0, cardioSec = 0;
  for (const e of w.entries || []) {
    for (const s of doneSets(e)) {
      sets++;
      km += Number(s.km) || 0;
      if (s.min) cardioSec += Number(s.min) * 60;
      if (s.t === 'w') continue;
      reps += Number(s.reps) || 0;
      if (!isStufe(e)) volume += setVolume(s);
    }
  }
  const sec = w.end && w.start ? Math.max(0, (w.end - w.start) / 1000) : (Number(w.durationSec) || cardioSec);
  return { volume: Math.round(volume), sets, reps, km: Math.round(km * 100) / 100, sec, exercises: (w.entries || []).filter(e => doneSets(e).length).length };
}

/* ---------- Energieverbrauch (Schätzung über MET-Werte) ----------
 * kcal = (MET − 1) × Körpergewicht × Stunden. Abgezogen wird der Ruheumsatz (MET 1),
 * weil der schon im Grundumsatz steckt: übrig bleibt, was das Training zusätzlich verbraucht.
 */
const CARDIO_MET = { run: 9, treadmill: 9, walk: 3.8, bike: 7, ergometer: 6, spinning: 8, crosstrainer: 5.5, rower: 7, stairs: 8.5, swim: 6, jumprope: 11 };

export function cardioMet(exId, set) {
  const min = Number(set.min) || 0, km = Number(set.km) || 0;
  const kmh = min && km ? km / (min / 60) : 0;
  const stufe = Number(set.stufe) || 0;
  if ((exId === 'run' || exId === 'treadmill') && kmh) return Math.max(6, Math.min(16, kmh * 1.02));
  if (exId === 'walk' && kmh) return kmh < 4 ? 3 : kmh < 5.5 ? 3.8 : kmh < 6.5 ? 5 : 6.3;
  if (exId === 'bike' && kmh) return kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : kmh < 26 ? 10 : 12;
  let met = CARDIO_MET[exId] || 6;
  // Widerstandsstufe am Gerät: Stufe 5 ≈ Durchschnitt, jede Stufe mehr oder weniger ca. 6 %
  if (stufe) met *= Math.max(0.6, Math.min(1.6, 1 + (stufe - 5) * 0.06));
  return met;
}

/**
 * Geschätzte zusätzlich verbrannte kcal eines Trainings.
 * Krafttraining: MET 5 über die Trainingsdauer (ohne Ausdauer-Minuten), ohne Dauer ca. 2,5 min pro Satz.
 */
export function workoutKcal(w, bodyKg = 75, custom = []) {
  const kg = Number(bodyKg) > 0 ? Number(bodyKg) : 75;
  let cardioH = 0, cardioKcal = 0, strengthSets = 0;
  for (const e of w.entries || []) {
    const ex = exerciseById(e.exId, custom);
    for (const s of doneSets(e)) {
      if (ex && ex.kind === 'cardio') {
        const h = (Number(s.min) || 0) / 60;
        cardioH += h;
        cardioKcal += (cardioMet(e.exId, s) - 1) * kg * h;
      } else strengthSets++;
    }
  }
  let strengthH = 0;
  if (strengthSets) {
    const total = w.end > w.start ? (w.end - w.start) / 3600000 : 0;
    strengthH = total > cardioH + 0.05 ? total - cardioH : strengthSets * 2.5 / 60;
    strengthH = Math.min(strengthH, 3);
  }
  return Math.round(cardioKcal + (5 - 1) * kg * strengthH);
}

/** Bestwerte einer Übung aus einer Liste von Trainings (ohne Aufwärmsätze) */
export function exerciseBests(exId, workouts) {
  const b = { maxKg: 0, maxKgReps: 0, e1rm: 0, maxReps: 0, maxSec: 0, maxKm: 0, maxMin: 0, maxVolume: 0, maxStufe: 0, maxStufeReps: 0, maxCardioStufe: 0, sessions: 0, lastDate: null };
  for (const w of workouts) {
    for (const e of w.entries || []) {
      if (e.exId !== exId) continue;
      const ds = workSets(e);
      if (!ds.length) continue;
      b.sessions++;
      b.lastDate = Math.max(b.lastDate || 0, w.start || 0);
      let vol = 0;
      for (const s of ds) {
        const kg = Number(s.kg) || 0, reps = Number(s.reps) || 0;
        if (isStufe(e)) {
          if (kg > b.maxStufe || (kg === b.maxStufe && reps > b.maxStufeReps)) { b.maxStufe = kg; b.maxStufeReps = reps; }
        } else {
          if (kg > b.maxKg || (kg === b.maxKg && kg > 0 && reps > b.maxKgReps)) { b.maxKg = kg; b.maxKgReps = reps; }
          b.e1rm = Math.max(b.e1rm, e1rm(kg, reps));
          vol += kg * reps;
        }
        b.maxReps = Math.max(b.maxReps, reps);
        b.maxSec = Math.max(b.maxSec, Number(s.sec) || 0);
        b.maxKm = Math.max(b.maxKm, Number(s.km) || 0);
        b.maxMin = Math.max(b.maxMin, Number(s.min) || 0);
        b.maxCardioStufe = Math.max(b.maxCardioStufe, Number(s.stufe) || 0);
      }
      b.maxVolume = Math.max(b.maxVolume, vol);
    }
  }
  return b;
}

/** Neue Rekorde in einem Training im Vergleich zu allen früheren */
export function newRecords(workout, previous, custom = []) {
  const out = [];
  const before = previous.filter(w => w.id !== workout.id && (w.start || 0) < (workout.start || Infinity));
  for (const e of workout.entries || []) {
    if (!workSets(e).length) continue;
    const ex = exerciseById(e.exId, custom);
    if (!ex) continue;
    const old = exerciseBests(e.exId, before);
    const now = exerciseBests(e.exId, [{ entries: [e], start: workout.start }]);
    if (!old.sessions) continue; // beim ersten Mal kein Rekord, sondern Startwert
    const add = (type, label, value) => out.push({ exId: e.exId, name: ex.name, type, label, value });
    if (ex.kind === 'weight' && isStufe(e)) {
      if (now.maxStufe > old.maxStufe) add('stufe', 'Höchste Stufe', `Stufe ${fmtDec(now.maxStufe, 1)} × ${now.maxStufeReps}`);
    } else if (ex.kind === 'weight') {
      if (now.maxKg > old.maxKg) add('kg', 'Höchstes Gewicht', `${fmtW(now.maxKg)} × ${now.maxKgReps}`);
      else if (now.e1rm > old.e1rm + 0.05) add('e1rm', 'Bestes geschätztes Maximum', fmtW(now.e1rm, 1));
      if (now.maxVolume > old.maxVolume && now.maxVolume > 0) add('volume', 'Meiste bewegte Kilos', `${fmtNum(toW(now.maxVolume))} ${wU()}`);
    } else if (ex.kind === 'reps') {
      if (now.maxReps > old.maxReps) add('reps', 'Meiste Wiederholungen', `${now.maxReps} Wdh.`);
      if (now.maxKg > old.maxKg) add('kg', 'Höchstes Zusatzgewicht', fmtW(now.maxKg));
    } else if (ex.kind === 'time') {
      if (now.maxSec > old.maxSec) add('sec', 'Längste Zeit', fmtSec(now.maxSec));
    } else if (ex.kind === 'cardio') {
      if (now.maxKm > old.maxKm) add('km', 'Längste Strecke', fmtDist(now.maxKm));
      else if (now.maxMin > old.maxMin) add('min', 'Längste Dauer', `${fmtNum(now.maxMin)} min`);
    }
  }
  return out;
}

/** Alle Rekorde pro Übung (für die Rekord-Liste) */
export function allRecords(workouts, custom = []) {
  const ids = new Set();
  for (const w of workouts) for (const e of w.entries || []) if (workSets(e).length) ids.add(e.exId);
  return [...ids].map(id => {
    const ex = exerciseById(id, custom);
    const b = exerciseBests(id, workouts);
    let main = '', sub = '';
    if (!ex) return null;
    if (ex.kind === 'weight' && !b.maxKg && b.maxStufe) { main = `Stufe ${fmtDec(b.maxStufe, 1)}`; sub = `× ${b.maxStufeReps}`; }
    else if (ex.kind === 'weight') { main = fmtW(b.maxKg); sub = `× ${b.maxKgReps} · Max. geschätzt ${fmtW(b.e1rm, 1)}`; }
    else if (ex.kind === 'reps') { main = `${b.maxReps} Wdh.`; sub = b.maxKg ? `Zusatzgewicht bis ${fmtW(b.maxKg)}` : ''; }
    else if (ex.kind === 'time') { main = fmtSec(b.maxSec); }
    else { main = b.maxKm ? fmtDist(b.maxKm) : `${fmtNum(b.maxMin)} min`; sub = b.maxKm && b.maxMin ? `längste Dauer ${fmtNum(b.maxMin)} min` : ''; }
    return { exId: id, name: ex.name, kind: ex.kind, main, sub, bests: b };
  }).filter(Boolean).sort((a, b) => (b.bests.lastDate || 0) - (a.bests.lastDate || 0));
}

/** Verlauf einer Übung: pro Training bestes Gewicht/Max./Wdh. */
export function exerciseHistory(exId, workouts) {
  return workouts
    .filter(w => (w.entries || []).some(e => e.exId === exId && doneSets(e).length))
    .sort((a, b) => a.start - b.start)
    .map(w => {
      const e = w.entries.find(x => x.exId === exId);
      const b = exerciseBests(exId, [{ entries: [e], start: w.start }]);
      return { date: w.start, workoutId: w.id, sets: doneSets(e), stufe: isStufe(e), ...b };
    });
}

/** Das zuletzt gemachte Training dieser Übung (Arbeitssätze, für Vorschläge) */
export function lastEntry(exId, workouts, beforeTs = Infinity) {
  let best = null;
  for (const w of workouts) {
    if ((w.start || 0) >= beforeTs) continue;
    const e = (w.entries || []).find(x => x.exId === exId && workSets(x).length);
    if (e && (!best || w.start > best.date)) best = { date: w.start, sets: workSets(e), all: doneSets(e), stufe: isStufe(e) };
  }
  return best;
}

function roundTo(v, step) { return Math.round(v / step) * step; }

/**
 * Vorschlag für das nächste Mal (fortschreitende Steigerung).
 * target: Planeintrag { sets, repsMin, repsMax, sec, min }
 * stufe: true, wenn die Übung in Stufen statt Gewicht eingetragen wird
 */
export function suggestNext(ex, target, workouts, beforeTs = Infinity, { stufe = false } = {}) {
  const t = { sets: 3, repsMin: 8, repsMax: 12, ...(target || {}) };
  let last = lastEntry(ex.id, workouts, beforeTs);
  if (last && ex.kind === 'weight' && last.stufe !== stufe) last = null; // Einheit gewechselt: neu beginnen
  if (!last) {
    if (ex.kind === 'weight') return { kg: stufe ? null : t.kg || null, reps: t.repsMin, text: `Erstes Mal: Wähle ${stufe ? 'eine Stufe' : 'ein Gewicht'}, mit ${stufe ? 'der' : 'dem'} ${t.repsMin}–${t.repsMax} saubere Wiederholungen gehen.`, type: 'first' };
    if (ex.kind === 'time') return { sec: t.sec || 30, text: 'Erstes Mal: Halte die Position sauber.', type: 'first' };
    if (ex.kind === 'cardio') return { min: t.min || 20, text: 'Erstes Mal: Gleichmäßiges Tempo.', type: 'first' };
    return { reps: t.repsMin, text: `Erstes Mal: Ziel ${t.repsMin}–${t.repsMax} Wiederholungen.`, type: 'first' };
  }
  const sets = last.sets;
  if (ex.kind === 'weight') {
    const topKg = Math.max(...sets.map(s => Number(s.kg) || 0));
    const top = sets.filter(s => (Number(s.kg) || 0) === topKg);
    const allMax = top.length >= Math.min(t.sets, sets.length) && top.every(s => (Number(s.reps) || 0) >= t.repsMax);
    const minReps = Math.min(...top.map(s => Number(s.reps) || 0));
    // Rechnen in der angezeigten Einheit (kg, lb oder Stufe), damit glatte Werte herauskommen
    const lb = !stufe && wU() === 'lb';
    const disp = v => stufe ? v : toW(v);
    const back = v => stufe ? v : fromW(v);
    const label = v => stufe ? `Stufe ${fmtDec(v, 1)}` : fmtW(v);
    const stepKg = weightStep(ex);
    const step = stufe ? 1 : lb ? (stepKg >= 2.5 ? 5 : 2.5) : stepKg;
    const grid = stufe ? 1 : lb ? 2.5 : (stepKg === 4 ? 2 : 0.5);
    if (!topKg) return { kg: null, reps: t.repsMin, text: `Trag diesmal ${stufe ? 'eine Stufe' : 'ein Gewicht'} ein, dann kann ich steigern.`, type: 'keep' };
    const cur = disp(topKg);
    if (allMax) { const nx = back(roundTo(cur + step, grid)); return { kg: nx, reps: t.repsMin, text: `Alle Sätze mit ${t.repsMax} Wdh. geschafft: Steigere auf ${label(nx)}.`, type: 'up' }; }
    if (minReps < t.repsMin - 2) {
      const lighter = back(Math.max(step, roundTo(cur * 0.92, stufe ? 1 : lb ? 2.5 : (stepKg === 4 ? 2 : stepKg))));
      return { kg: lighter, reps: t.repsMin, text: `Letztes Mal war es zu schwer. Versuch ${label(lighter)} mit sauberer Technik.`, type: 'down' };
    }
    const reps = Math.min(t.repsMax, Math.max(t.repsMin, minReps + 1));
    return { kg: topKg, reps, text: `Gleich${stufe ? 'e Stufe' : 'es Gewicht'} (${label(topKg)}), Ziel: ${reps} Wdh. pro Satz.`, type: 'reps' };
  }
  if (ex.kind === 'reps') {
    const best = Math.max(...sets.map(s => Number(s.reps) || 0));
    const minReps = Math.min(...sets.map(s => Number(s.reps) || 0));
    if (t.repsMax && minReps >= t.repsMax) return { reps: best + 1, text: `Alle Sätze mit ${t.repsMax}+ geschafft. Mach eine schwerere Variante oder nimm Zusatzgewicht.`, type: 'up' };
    return { reps: Math.max(t.repsMin || 0, minReps + 1), text: `Ziel: ${Math.max(t.repsMin || 0, minReps + 1)} Wdh. pro Satz (letztes Mal mindestens ${minReps}).`, type: 'reps' };
  }
  if (ex.kind === 'time') {
    const best = Math.max(...sets.map(s => Number(s.sec) || 0));
    return { sec: best + 5, text: `Letztes Mal ${fmtSec(best)}. Versuch ${fmtSec(best + 5)}.`, type: 'up' };
  }
  const km = Math.max(...sets.map(s => Number(s.km) || 0));
  const min = Math.max(...sets.map(s => Number(s.min) || 0));
  const st = Math.max(...sets.map(s => Number(s.stufe) || 0));
  return { min, km, stufe: st || null, text: `Letztes Mal ${min ? fmtNum(min) + ' min' : ''}${km ? ' · ' + fmtDist(km) : ''}${st ? ' · Stufe ' + fmtDec(st, 1) : ''}.`, type: 'keep' };
}

/** Pace in min/km bzw. min/mi */
export function pace(min, km) {
  if (!min || !km) return null;
  const p = min / toDist(km);
  return `${Math.floor(p)}:${pad2(Math.round((p % 1) * 60) % 60)} min/${distU()}`;
}

/* ---------- Muskelgruppen-Karte ---------- */

/** Sätze pro Muskel (Hauptmuskel 1, mitbeteiligt 0,5) im Zeitraum, ohne Aufwärmsätze */
export function muscleSets(workouts, from, to, custom = []) {
  const map = Object.fromEntries(MUSCLES.map(m => [m.id, 0]));
  for (const w of workouts) {
    if (w.start < from || w.start >= to) continue;
    for (const e of w.entries || []) {
      const ex = exerciseById(e.exId, custom);
      if (!ex) continue;
      const n = ex.kind === 'cardio' ? Math.min(1, doneSets(e).length) : workSets(e).length;
      if (!n) continue;
      for (const m of musclesOf(ex.m)) map[m] = (map[m] || 0) + n;
      for (const m of musclesOf(ex.s || [])) map[m] = (map[m] || 0) + n * 0.5;
    }
  }
  return map;
}

/** Alte Muskel-IDs (z. B. 'shoulders' aus Version 1.0) in neue auflösen */
export function musclesOf(list) {
  const out = [];
  for (const m of list || []) for (const x of (MUSCLE_ALIASES[m] || [m])) if (!out.includes(x)) out.push(x);
  return out;
}

/** Stufe 0–4 für die Färbung (Wochenempfehlung ca. 10–20 Sätze) */
export function muscleLevel(sets, days = 7) {
  const perWeek = sets * 7 / days;
  if (perWeek <= 0) return 0;
  if (perWeek < 4) return 1;
  if (perWeek < 8) return 2;
  if (perWeek < 12) return 3;
  return 4;
}

/* ---------- Gewohnheiten, Serien, Heatmap ---------- */

export function trainingDays(workouts) {
  return new Set(workouts.map(w => dayKey(w.start)));
}

/** Aktive Tage in Folge */
export function dayStreak(workouts, now = Date.now()) { return countStreak(trainingDays(workouts), now); }

/** Wochen in Folge mit mindestens `goal` Trainings (laufende Woche zählt, sobald erreicht) */
export function weekStreak(workouts, goal = 3, now = Date.now()) {
  const counts = new Map();
  for (const w of workouts) { const k = startOfWeek(w.start); counts.set(k, (counts.get(k) || 0) + 1); }
  const thisWeek = startOfWeek(now);
  const thisCount = counts.get(thisWeek) || 0;
  let n = thisCount >= goal ? 1 : 0;
  let wk = addDays(new Date(thisWeek), -7).getTime();
  while ((counts.get(wk) || 0) >= goal) { n++; wk = addDays(new Date(wk), -7).getTime(); }
  let longest = 0, run = 0, prev = null;
  for (const k of [...counts.keys()].sort((a, b) => a - b)) {
    if ((counts.get(k) || 0) < goal) { run = 0; prev = k; continue; }
    run = prev != null && addDays(new Date(prev), 7).getTime() === k && run > 0 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  return { current: n, longest, thisWeek: thisCount, goal };
}

/** Kalender-Heatmap der letzten Wochen (Spalte = Woche, Zeile = Mo–So) */
export function heatmap(workouts, weeks = 26, now = Date.now()) {
  const byDay = new Map();
  for (const w of workouts) {
    const k = dayKey(w.start);
    const cur = byDay.get(k) || { sec: 0, names: [], count: 0 };
    cur.sec += workoutStats(w).sec; cur.count++;
    cur.names.push(w.name || 'Training');
    byDay.set(k, cur);
  }
  const start = addDays(new Date(startOfWeek(now)), -7 * (weeks - 1));
  const cells = [];
  for (let col = 0; col < weeks; col++) {
    for (let row = 0; row < 7; row++) {
      const d = addDays(start, col * 7 + row);
      const k = dayKey(d.getTime());
      const v = byDay.get(k);
      const min = v ? v.sec / 60 : 0;
      cells.push({ col, row, date: d.getTime(), key: k, min, names: v ? v.names : [], count: v ? v.count : 0, level: !v ? 0 : min < 20 ? 1 : min < 45 ? 2 : min < 75 ? 3 : 4, future: d.getTime() > now });
    }
  }
  return { cells, weeks };
}

/* ---------- Statistik mit Detailebenen ---------- */

export const METRICS = {
  workouts: { name: 'Trainings', unit: '', agg: 'sum' },
  minutes: { name: 'Trainingszeit', unit: 'min', agg: 'sum' },
  volume: { name: 'Bewegte Kilos', get unit() { return wU(); }, agg: 'sum' },
  distance: { name: 'Strecke', get unit() { return distU(); }, agg: 'sum', decimals: 1 },
  burned: { name: 'Verbrannt (Training)', unit: 'kcal', agg: 'sum' },
  kcal: { name: 'Kalorien', unit: 'kcal', agg: 'avg' },
  protein: { name: 'Eiweiß', unit: 'g', agg: 'avg' },
  weight: { name: 'Gewicht', get unit() { return wU(); }, agg: 'avg', decimals: 1 },
};

/** Tageswerte einer Kennzahl: Map dayKey → Wert */
export function dailyMetric(data, metric) {
  const map = new Map();
  const add = (k, v) => map.set(k, (map.get(k) || 0) + v);
  if (['workouts', 'minutes', 'volume', 'distance', 'burned'].includes(metric)) {
    for (const w of data.workouts) {
      const s = workoutStats(w);
      const k = dayKey(w.start);
      if (metric === 'workouts') add(k, 1);
      if (metric === 'minutes') add(k, Math.round(s.sec / 60));
      if (metric === 'volume') add(k, toW(s.volume));
      if (metric === 'distance') add(k, toDist(s.km));
      if (metric === 'burned') add(k, workoutKcal(w, weightOn(data.weights, k), data.customExercises));
    }
  } else if (metric === 'kcal' || metric === 'protein') {
    for (const e of data.foodLog) add(e.date, metric === 'kcal' ? (Number(e.kcal) || 0) : (Number(e.p) || 0));
  } else if (metric === 'weight') {
    const byDay = new Map();
    for (const w of data.weights) byDay.set(w.date, toW(w.kg)); // letzter Eintrag des Tages
    return byDay;
  }
  return map;
}

function aggregate(values, agg) {
  if (!values.length) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return agg === 'avg' ? sum / values.length : sum;
}

/**
 * Balken für eine Ebene: 'week' (7 Tage), 'month' (Tage des Monats), 'year' (12 Monate).
 * Jeder Balken kennt seinen Zeitraum für den Sprung in die nächste Ebene.
 */
export function statSeries(data, metric, level, anchor = Date.now()) {
  const def = METRICS[metric];
  const daily = dailyMetric(data, metric);
  const dayVal = key => daily.get(key);
  const buckets = [];
  let title = '', start, end;
  if (level === 'year') {
    const y = new Date(anchor).getFullYear();
    start = new Date(y, 0, 1).getTime(); end = new Date(y + 1, 0, 1).getTime();
    title = String(y);
    for (let m = 0; m < 12; m++) {
      const s = new Date(y, m, 1), e = new Date(y, m + 1, 1);
      const vals = [];
      for (let d = s; d < e; d = addDays(d, 1)) { const v = dayVal(dayKey(d.getTime())); if (v != null) vals.push(v); }
      buckets.push({ label: MONTHS_SHORT[m].replace('.', '').slice(0, 3), long: `${MONTHS[m]} ${y}`, value: aggregate(vals, def.agg), n: vals.length, start: s.getTime(), end: e.getTime(), next: 'month' });
    }
  } else if (level === 'month') {
    const d0 = new Date(startOfMonth(anchor));
    start = d0.getTime(); end = new Date(d0.getFullYear(), d0.getMonth() + 1, 1).getTime();
    title = `${MONTHS[d0.getMonth()]} ${d0.getFullYear()}`;
    for (let d = d0; d.getTime() < end; d = addDays(d, 1)) {
      const v = dayVal(dayKey(d.getTime()));
      const day = d.getDate();
      buckets.push({ label: day === 1 || day % 5 === 0 ? String(day) : '', long: fmtDate(d.getTime(), { weekday: true }), value: v || 0, n: v != null ? 1 : 0, start: d.getTime(), end: addDays(d, 1).getTime(), key: dayKey(d.getTime()), next: 'day' });
    }
  } else {
    const d0 = new Date(startOfWeek(anchor));
    start = d0.getTime(); end = addDays(d0, 7).getTime();
    const last = addDays(d0, 6);
    title = `KW ${isoWeek(start)} · ${d0.getDate()}.${d0.getMonth() !== last.getMonth() ? ' ' + MONTHS_SHORT[d0.getMonth()] : ''}–${last.getDate()}. ${MONTHS_SHORT[last.getMonth()]}`;
    for (let i = 0; i < 7; i++) {
      const d = addDays(d0, i);
      const v = dayVal(dayKey(d.getTime()));
      buckets.push({ label: WEEKDAYS_SHORT[d.getDay()], long: fmtDate(d.getTime(), { weekday: true }), value: v || 0, n: v != null ? 1 : 0, start: d.getTime(), end: addDays(d, 1).getTime(), key: dayKey(d.getTime()), next: 'day' });
    }
  }
  const all = [];
  for (const [k, v] of daily) { const t = keyToTs(k); if (t >= start && t < end) all.push(v); }
  const total = aggregate(all, def.agg);
  return { metric, level, title, buckets, total, days: all.length, unit: def.unit, agg: def.agg, start, end, decimals: def.decimals || 0 };
}

/** Anker eine Einheit vor/zurück verschieben */
export function shiftAnchor(anchor, level, n) {
  const d = new Date(anchor);
  if (level === 'year') return new Date(d.getFullYear() + n, 0, 1).getTime();
  if (level === 'month') return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime();
  return addDays(new Date(startOfWeek(anchor)), 7 * n).getTime();
}

/* ---------- Wochenrückblick ---------- */

export function weekReview(data, weekStart, custom = []) {
  const from = startOfWeek(weekStart), to = addDays(new Date(from), 7).getTime();
  const prevFrom = addDays(new Date(from), -7).getTime();
  const sumUp = (a, b) => {
    const ws = data.workouts.filter(w => w.start >= a && w.start < b);
    const st = ws.map(workoutStats);
    const food = data.foodLog.filter(e => { const t = keyToTs(e.date); return t >= a && t < b; });
    const days = new Set(food.map(e => e.date));
    const n = sumNutrients(food);
    return {
      workouts: ws.length,
      minutes: Math.round(st.reduce((s, x) => s + x.sec, 0) / 60),
      volume: st.reduce((s, x) => s + x.volume, 0),
      sets: st.reduce((s, x) => s + x.sets, 0),
      km: Math.round(st.reduce((s, x) => s + x.km, 0) * 10) / 10,
      foodDays: days.size,
      kcalAvg: days.size ? Math.round(n.kcal / days.size) : null,
      proteinAvg: days.size ? Math.round(n.p / days.size) : null,
      list: ws,
    };
  };
  const cur = sumUp(from, to), prev = sumUp(prevFrom, from);
  // Gewicht: letzter Wert der Woche vs. letzter Wert davor
  const sorted = data.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const lastIn = sorted.filter(w => { const t = keyToTs(w.date); return t >= from && t < to; }).pop();
  const lastBefore = sorted.filter(w => keyToTs(w.date) < from).pop();
  const records = [];
  for (const w of cur.list) records.push(...newRecords(w, data.workouts, custom));
  const muscles = muscleSets(data.workouts, from, to, custom);
  const top = Object.entries(muscles).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, v]) => ({ id, name: muscleName(id), sets: v }));
  return {
    from, to, cur, prev, records, topMuscles: top,
    weight: lastIn ? lastIn.kg : null,
    weightDelta: lastIn && lastBefore ? Math.round((lastIn.kg - lastBefore.kg) * 10) / 10 : null,
  };
}

/** Wochenrückblick zeigen: Sonntag (laufende Woche) und Montag/Dienstag (Vorwoche) */
export function reviewWeekFor(now = Date.now()) {
  const day = new Date(now).getDay();
  if (day === 0) return startOfWeek(now);
  if (day === 1 || day === 2) return addDays(new Date(startOfWeek(now)), -7).getTime();
  return null;
}

/* ---------- Ziele ---------- */

export const GOAL_KINDS = {
  weight: { name: 'Zielgewicht', unit: 'kg' },
  bodyfat: { name: 'Körperfett', unit: '%' },
  measure: { name: 'Körpermaß', unit: 'cm' },
  lift: { name: 'Übung (Gewicht)', unit: 'kg' },
  weekly: { name: 'Trainings pro Woche', unit: '' },
};

export const MEASURES = [
  { id: 'waist', name: 'Taille' },
  { id: 'chest', name: 'Brust' },
  { id: 'hips', name: 'Hüfte' },
  { id: 'arm', name: 'Oberarm' },
  { id: 'thigh', name: 'Oberschenkel' },
  { id: 'calf', name: 'Wade' },
  { id: 'neck', name: 'Hals' },
  { id: 'bodyfat', name: 'Körperfett', unit: '%' },
];

export function latestWeight(weights) {
  if (!weights.length) return null;
  return weights.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.at || 0) - (b.at || 0)).pop();
}

/** Körpergewicht an einem Tag (letzter Eintrag bis dahin, sonst der erste danach, sonst 75 kg) */
export function weightOn(weights, key) {
  const sorted = (weights || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  let w = null;
  for (const x of sorted) { if (x.date <= key) w = x; else break; }
  return (w || sorted[0] || { kg: 75 }).kg;
}

/** Zusätzlich verbrannte kcal durch Training an einem Tag */
export function burnedOn(data, key) {
  const kg = weightOn(data.weights, key);
  return data.workouts.filter(w => dayKey(w.start) === key).reduce((n, w) => n + workoutKcal(w, kg, data.customExercises), 0);
}

export function latestMeasure(measures, key) {
  const list = measures.filter(m => m[key] != null && m[key] !== '').sort((a, b) => a.date.localeCompare(b.date));
  return list.length ? { value: Number(list[list.length - 1][key]), date: list[list.length - 1].date } : null;
}

/** Aktueller Wert eines Ziels */
export function goalCurrent(goal, data, now = Date.now()) {
  if (goal.kind === 'weight') { const w = latestWeight(data.weights); return w ? w.kg : null; }
  if (goal.kind === 'bodyfat') { const m = latestMeasure(data.measures, 'bodyfat'); return m ? m.value : null; }
  if (goal.kind === 'measure') { const m = latestMeasure(data.measures, goal.key); return m ? m.value : null; }
  if (goal.kind === 'lift') { const b = exerciseBests(goal.exId, data.workouts); return b.maxKg || null; }
  if (goal.kind === 'weekly') { const s = startOfWeek(now); return data.workouts.filter(w => w.start >= s).length; }
  return null;
}

/** Fortschritt 0–1 von Startwert zu Zielwert (funktioniert für ab- und zunehmende Ziele) */
export function goalProgress(goal, current, now = Date.now()) {
  const target = Number(goal.target);
  let p = 0;
  if (goal.kind === 'weekly') p = target ? (current || 0) / target : 0;
  else if (current != null && goal.start != null && target !== Number(goal.start)) p = (current - goal.start) / (target - goal.start);
  else if (current != null && current === target) p = 1;
  p = Math.max(0, Math.min(1, p));
  let daysLeft = null;
  if (goal.deadline) daysLeft = Math.ceil((keyToTs(goal.deadline) - startOfDay(now)) / DAY);
  const remaining = current != null ? Math.round(Math.abs(target - current) * 10) / 10 : null;
  return { progress: p, done: p >= 1, daysLeft, remaining };
}

export function goalTitle(goal, custom = []) {
  const u = goalUnit(goal);
  const v = fmtDec(u.to(goal.target), goal.kind === 'lift' ? 2 : 1);
  if (goal.kind === 'measure') { const m = MEASURES.find(x => x.id === goal.key); return `${m ? m.name : 'Maß'}: ${v} ${u.unit}`; }
  if (goal.kind === 'lift') { const ex = exerciseById(goal.exId, custom); return `${ex ? ex.name : 'Übung'}: ${v} ${u.unit}`; }
  if (goal.kind === 'weekly') return `${goal.target} Trainings pro Woche`;
  if (goal.kind === 'bodyfat') return `Körperfett: ${v} %`;
  return `Zielgewicht: ${v} ${u.unit}`;
}

/** Anzeige-Einheit eines Ziels: to (gespeichert → Anzeige), from (Eingabe → gespeichert) */
export function goalUnit(goal) {
  const id = x => x;
  if (goal.kind === 'weight' || goal.kind === 'lift') return { unit: wU(), to: x => x == null ? x : toW(x), from: x => x == null ? x : fromW(x) };
  if (goal.kind === 'measure') return { unit: lenU(), to: x => x == null ? x : toLen(x), from: x => x == null ? x : fromLen(x) };
  if (goal.kind === 'bodyfat') return { unit: '%', to: id, from: id };
  return { unit: '', to: id, from: id };
}

/* ---------- Abzeichen ---------- */

export function lifetimeStats(data, now = Date.now()) {
  const st = data.workouts.map(workoutStats);
  let prCount = 0;
  const sorted = data.workouts.slice().sort((a, b) => a.start - b.start);
  for (let i = 0; i < sorted.length; i++) prCount += newRecords(sorted[i], sorted.slice(0, i), data.customExercises).length;
  const ws = data.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const lost = ws.length ? Math.max(0, ws[0].kg - Math.min(...ws.map(w => w.kg))) : 0;
  const gained = ws.length ? Math.max(0, Math.max(...ws.map(w => w.kg)) - ws[0].kg) : 0;
  return {
    workouts: data.workouts.length,
    volume: st.reduce((s, x) => s + x.volume, 0),
    minutes: Math.round(st.reduce((s, x) => s + x.sec, 0) / 60),
    km: st.reduce((s, x) => s + x.km, 0),
    prCount,
    weekStreak: weekStreak(data.workouts, data.settings.weeklyGoal || 3, now),
    dayStreak: dayStreak(data.workouts, now),
    logStreak: logStreak(data.foodLog, now),
    foodDays: new Set(data.foodLog.map(e => e.date)).size,
    bodyPhotos: data.bodyPhotos.length,
    weighIns: data.weights.length,
    lost, gained,
    goalsDone: data.goals.filter(g => g.doneAt).length,
    plans: data.plans.length,
  };
}

const BADGES = [
  { id: 'first', icon: 'dumbbell', title: 'Los geht’s', desc: 'Erstes Training gespeichert', val: s => s.workouts, goal: 1 },
  { id: 'w10', icon: 'dumbbell', title: 'Zehnerpack', desc: '10 Trainings', val: s => s.workouts, goal: 10 },
  { id: 'w25', icon: 'dumbbell', title: 'Dranbleiber', desc: '25 Trainings', val: s => s.workouts, goal: 25 },
  { id: 'w50', icon: 'medal', title: 'Halbes Hundert', desc: '50 Trainings', val: s => s.workouts, goal: 50 },
  { id: 'w100', icon: 'trophy', title: 'Hunderter-Club', desc: '100 Trainings', val: s => s.workouts, goal: 100 },
  { id: 'wk4', icon: 'flame', title: 'Ein Monat am Stück', desc: '4 Wochen in Folge dein Wochenziel erreicht', val: s => s.weekStreak.longest, goal: 4 },
  { id: 'wk12', icon: 'flame', title: 'Quartal der Disziplin', desc: '12 Wochen in Folge dein Wochenziel erreicht', val: s => s.weekStreak.longest, goal: 12 },
  { id: 'd7', icon: 'calendar', title: 'Sieben auf einen Streich', desc: '7 Tage in Folge aktiv', val: s => s.dayStreak.longest, goal: 7 },
  { id: 'pr1', icon: 'trophy', title: 'Neuer Rekord', desc: 'Erster persönlicher Rekord', val: s => s.prCount, goal: 1 },
  { id: 'pr25', icon: 'trophy', title: 'Rekordjäger', desc: '25 persönliche Rekorde', val: s => s.prCount, goal: 25 },
  { id: 'v10k', icon: 'weight', title: 'Zehn Tonnen', desc: '10.000 kg insgesamt bewegt', val: s => s.volume, goal: 10000 },
  { id: 'v100k', icon: 'weight', title: 'Schwergewicht', desc: '100.000 kg insgesamt bewegt', val: s => s.volume, goal: 100000 },
  { id: 'km50', icon: 'route', title: 'Unterwegs', desc: '50 km Ausdauer', val: s => s.km, goal: 50 },
  { id: 'f7', icon: 'food', title: 'Bewusst gegessen', desc: '7 Tage in Folge Essen eingetragen', val: s => s.logStreak.longest, goal: 7 },
  { id: 'f30', icon: 'food', title: 'Ernährungsprofi', desc: '30 Tage in Folge Essen eingetragen', val: s => s.logStreak.longest, goal: 30 },
  { id: 'scale10', icon: 'scale', title: 'Auf Kurs', desc: '10-mal gewogen', val: s => s.weighIns, goal: 10 },
  { id: 'photo', icon: 'camera', title: 'Erinnerungsfoto', desc: 'Erstes Körperbild', val: s => s.bodyPhotos, goal: 1 },
  { id: 'lost5', icon: 'trendDown', title: 'Minus fünf', desc: '5 kg abgenommen', val: s => s.lost, goal: 5 },
  { id: 'gain3', icon: 'trendUp', title: 'Masse mit Klasse', desc: '3 kg zugenommen', val: s => s.gained, goal: 3 },
  { id: 'goal1', icon: 'target', title: 'Ziel erreicht', desc: 'Ein eigenes Ziel geschafft', val: s => s.goalsDone, goal: 1 },
];

export function badges(stats) {
  return BADGES.map(b => {
    const v = b.val(stats) || 0;
    return { id: b.id, icon: b.icon, title: b.title, desc: b.desc, earned: v >= b.goal, progress: Math.min(1, v / b.goal), value: v, goal: b.goal };
  });
}

/* ---------- Farben & Paletten ---------- */

export const PALETTES = [
  { id: 'energy', name: 'Energie', colors: ['#FF4D6D', '#FF8E3C', '#7B3FF2'] },
  { id: 'ocean', name: 'Ozean', colors: ['#0096C7', '#00C2A8', '#FFC94D'] },
  { id: 'forest', name: 'Wald', colors: ['#2F9E6E', '#9BCB5A', '#F2B84B'] },
  { id: 'neon', name: 'Neon', colors: ['#00B894', '#00CEC9', '#6C5CE7'] },
  { id: 'candy', name: 'Bonbon', colors: ['#F2559B', '#A66CFF', '#3CCFCF'] },
  { id: 'aurora', name: 'Polarlicht', colors: ['#5B5BF0', '#20C3D0', '#3ED68C'] },
  { id: 'citrus', name: 'Zitrus', colors: ['#FF8A00', '#FFC300', '#4CB944'] },
  { id: 'berry', name: 'Beerenmix', colors: ['#7B2CBF', '#E0479E', '#FF8C61'] },
  { id: 'lagoon', name: 'Lagune', colors: ['#1C7ED6', '#7950F2', '#F783AC'] },
  { id: 'mono', name: 'Graphit', colors: ['#4A5568', '#718096', '#A0AEC0'] },
];

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

export function hslToRgb([h, s, l]) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = t => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

export function pastelize(hex, dark = false) {
  const [h, s] = rgbToHsl(hexToRgb(hex));
  const ns = Math.min(s, 0.75) * (dark ? 0.6 : 0.7);
  const nl = dark ? 0.72 : 0.78;
  return rgbToHex(hslToRgb([h, ns, nl]));
}

export function relLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a, b) {
  const la = relLuminance(a), lb = relLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Akzentfarbe so anpassen, dass sie als Textfarbe auf dem Hintergrund lesbar ist (≥ 4,5:1) */
export function readableOn(hex, bg) {
  let [h, s, l] = rgbToHsl(hexToRgb(hex));
  const bgDark = relLuminance(bg) < 0.2;
  let out = hex;
  for (let i = 0; i < 40 && contrastRatio(out, bg) < 4.5; i++) {
    l = bgDark ? Math.min(0.95, l + 0.02) : Math.max(0.05, l - 0.02);
    out = rgbToHex(hslToRgb([h, s, l]));
  }
  return out;
}

/** Farbe anpassen, bis Text in `text`-Farbe darauf mindestens `ratio` Kontrast hat */
export function ensureContrast(hex, text, ratio) {
  let [h, s, l] = rgbToHsl(hexToRgb(hex));
  const lightText = relLuminance(text) > 0.5;
  let out = hex;
  for (let i = 0; i < 60 && contrastRatio(out, text) < ratio; i++) {
    l = lightText ? Math.max(0.05, l - 0.01) : Math.min(0.97, l + 0.01);
    out = rgbToHex(hslToRgb([h, s, l]));
  }
  return out;
}

export const BG_LIGHT = '#F5F5FA';
export const BG_DARK = '#0B0B12';

/**
 * Farbschema einer Palette für hell/dunkel und pastell.
 * c1–c3: Dekor · f1–f3: Flächen mit Text (kontrastgeprüft gegen onAccent)
 */
export function themeColors(paletteId, { dark = false, pastel = false } = {}) {
  const p = PALETTES.find(x => x.id === paletteId) || PALETTES[0];
  const cols = pastel ? p.colors.map(c => pastelize(c, dark)) : p.colors.slice();
  const onAccent = pastel ? '#16131F' : '#FFFFFF';
  const [f1, f2, f3] = cols.map(c => ensureContrast(c, onAccent, pastel ? 4.5 : 3.2));
  return {
    c1: cols[0], c2: cols[1], c3: cols[2], f1, f2, f3, accent: f1, onAccent,
    accentText: readableOn(p.colors[0], dark ? '#191823' : '#FFFFFF'),
    bg: dark ? BG_DARK : BG_LIGHT,
  };
}

/* ---------- Daten: Standard, Prüfung, Migration ---------- */

export function defaultSettings() {
  return {
    theme: 'system', palette: 'energy', pastel: false, iconStroke: 'normal',
    weeklyGoal: 3, pinHash: null, pinSalt: null,
    lastBackup: null, seenChangesVersion: null, introDone: false,
    units: { weight: 'kg', length: 'cm', dist: 'km' }, addTrainingKcal: false,
  };
}

export function defaultProfile() {
  return { name: '', sex: 'm', birth: '', height: null, activity: 1.375, goal: 'keep', rate: 0.5, kcalOverride: null };
}

export function emptyData() {
  return {
    version: DATA_VERSION,
    settings: defaultSettings(),
    profile: defaultProfile(),
    weights: [], measures: [], bodyPhotos: [],
    customFoods: [], favFoods: [], hiddenFoods: [], foodLog: [], mealPhotos: [],
    customExercises: [], plans: [], activePlan: null,
    workouts: [], activeWorkout: null,
    goals: [], exUnits: {},
  };
}

const ARRAYS = ['weights', 'measures', 'bodyPhotos', 'customFoods', 'favFoods', 'hiddenFoods', 'foodLog', 'mealPhotos', 'customExercises', 'plans', 'workouts', 'goals'];

export function migrate(raw) {
  const base = emptyData();
  if (!raw || typeof raw !== 'object') return base;
  const data = { ...base, version: DATA_VERSION };
  for (const k of ARRAYS) data[k] = Array.isArray(raw[k]) ? raw[k] : [];
  data.settings = Object.assign(base.settings, raw.settings || {});
  data.profile = Object.assign(base.profile, raw.profile || {});
  data.settings.units = Object.assign(defaultSettings().units, (raw.settings && raw.settings.units) || {});
  data.exUnits = raw.exUnits && typeof raw.exUnits === 'object' ? raw.exUnits : {};
  for (const ex of data.customExercises) { ex.m = musclesOf(ex.m); ex.s = musclesOf(ex.s); }
  data.activePlan = data.plans.some(p => p.id === raw.activePlan) ? raw.activePlan : (data.plans[0] ? data.plans[0].id : null);
  data.activeWorkout = raw.activeWorkout && typeof raw.activeWorkout === 'object' ? raw.activeWorkout : null;
  for (const w of data.weights) w.kg = Number(w.kg) || 0;
  data.weights = data.weights.filter(w => w.kg > 0 && w.date);
  for (const w of data.workouts) { if (!Array.isArray(w.entries)) w.entries = []; w.start = Number(w.start) || Date.now(); }
  return data;
}

export function allFoods(data) {
  const hidden = new Set(data.hiddenFoods || []);
  return FOODS.filter(f => !hidden.has(f.id)).concat(data.customFoods || []);
}

export function foodById(data, id) {
  return (data.customFoods || []).find(f => f.id === id) || FOODS.find(f => f.id === id) || null;
}

/** Prüft eine Backup-Datei; wirft einen verständlichen Fehler */
export function validateBackup(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('Die Datei ist kein gültiges Backup.');
  if (obj.app !== 'giggness') throw new Error('Diese Datei ist kein Backup von Giggness.');
  if (!obj.data || !Array.isArray(obj.data.workouts)) throw new Error('Im Backup fehlen die Trainings.');
  return { data: migrate(obj.data), photos: obj.photos && typeof obj.photos === 'object' ? obj.photos : {}, exportedAt: obj.exportedAt || null };
}

export function backupDue(settings, hasData, now = Date.now()) {
  if (!hasData) return false;
  if (!settings.lastBackup) return true;
  return now - settings.lastBackup > 30 * DAY;
}

/** Datum aus einem Datumsfeld → Zeitpunkt. Heute = jetzt, sonst 18 Uhr */
export function tsForKey(key, now = Date.now()) {
  if (key === dayKey(now)) return now;
  return keyToTs(key) + 18 * 3600000;
}

/* ---------- Was ist neu ---------- */

export const CHANGELOG = [
  { version: '1.1.0', items: [
    'Über 170 Übungen, sortiert nach Grundübung und Variante (z. B. Seitheben → Kurzhantel, Kabelzug, Maschine).',
    'Tipp auf eine Übung zeigt Start- und Endposition, die Bewegung und die trainierten Muskeln.',
    'Freies Training: Die Uhr startet erst, wenn du auf „Uhr starten“ tippst oder den ersten Satz abhakst.',
    'Satzarten: Aufwärmen, Dropsatz und bis zum Versagen. Aufwärmsätze zählen nicht zu Rekorden.',
    'Geräte mit Steckgewicht in Stufen eintragen, Ausdauergeräte mit Widerstandsstufe.',
    'Einheiten umstellbar: kg oder lb, cm oder Zoll, km oder Meilen (unter Mehr).',
    'Geschätzte verbrannte Kalorien pro Training, auf Wunsch zum Tagesziel dazugerechnet.',
    'Genauere Muskelkarte mit 20 Muskelgruppen.',
  ] },
  { version: '1.0.0', items: ['Willkommen bei Giggness!'] },
];

export function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map(Number), pb = String(b || '0').split('.').map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
}

export function pendingChanges(seenVersion, current = APP_VERSION, log = CHANGELOG) {
  return log.filter(e => compareVersions(e.version, seenVersion || '1.0.0') > 0 && compareVersions(e.version, current) <= 0);
}

// Einzahl/Mehrzahl: plural(1, 'Training', 'Trainings') → '1 Training'
export function plural(n, one, many) { return `${fmtNum(n)} ${n === 1 ? one : many}`; }
