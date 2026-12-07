// workout.js – laufendes Training im Vollbild: Sätze abhaken, Satzarten, Vorschläge, Rekorde
import * as store from './store.js';
import {
  uid, fmtClock, fmtDec, fmtNum, fmtDuration, fmtSec, parseNum, exerciseById, suggestNext, lastEntry, newRecords, workoutStats,
  equipmentFor, alternatives, pace, muscleName, SET_TYPES, toW, fromW, wU, toDist, fromDist, distU, workoutKcal, latestWeight, baseOf,
} from './core.js';
import { icon } from './icons.js';
import { esc, openSheet, closeSheet, sheetHead, toast, confirmDialog, confetti } from './ui.js';
import { nav } from './nav.js';
import { GYM_EQUIPMENT } from './data.js';
import { exercisePicker, setText, entryText } from './view-train.js';
import { figureBlock, mountFigures } from './figures.js';

let screen = null;
let timer = null;

const W = () => store.get().activeWorkout;
const saveQuiet = () => store.save({ silent: true });
const isSt = e => e && e.unit === 'stufe';

/** Sätze für eine Übung vorbelegen (Vorschlag der App) */
function makeEntry(exId, target, workouts, before) {
  const d = store.get();
  const ex = exerciseById(exId, d.customExercises);
  const t = target || {};
  const stufe = !!ex && ex.kind === 'weight' && d.exUnits[exId] === 'stufe';
  const sug = ex ? suggestNext(ex, t, workouts, before, { stufe }) : {};
  const n = ex && ex.kind === 'cardio' ? 1 : (t.sets || 3);
  const sets = Array.from({ length: n }, () => {
    if (!ex) return { done: false };
    if (ex.kind === 'weight') return { kg: sug.kg ?? (stufe ? null : t.kg) ?? null, reps: sug.reps ?? t.repsMin ?? null, done: false };
    if (ex.kind === 'reps') return { reps: sug.reps ?? t.repsMin ?? null, kg: null, done: false };
    if (ex.kind === 'time') return { sec: sug.sec ?? t.sec ?? 30, done: false };
    return { min: sug.min ?? t.min ?? 20, km: sug.km ?? null, stufe: ex.stufe ? sug.stufe ?? null : undefined, done: false };
  });
  const entry = { exId, target: t, sets, sug: sug.text || '', sugType: sug.type || '' };
  if (stufe) entry.unit = 'stufe';
  return entry;
}

/** Training starten: aus einem Plantag (Uhr läuft sofort) oder frei (Uhr startet erst auf Knopfdruck) */
export function startWorkout({ planId = null, dayId = null } = {}) {
  const d = store.get();
  if (d.activeWorkout) { openWorkout(); return; }
  const plan = planId ? d.plans.find(p => p.id === planId) : null;
  const day = plan ? plan.planDays.find(x => x.id === dayId) : null;
  const now = Date.now();
  const w = {
    id: uid(), start: day ? now : null, created: now, name: day ? day.name : 'Freies Training', planId: plan ? plan.id : null, dayId: day ? day.id : null,
    location: plan ? plan.location : null, equipment: plan ? plan.equipment : null,
    entries: day ? day.exercises.map(e => makeEntry(e.exId, e, d.workouts, now)) : [],
    note: '',
  };
  store.update(dd => { dd.activeWorkout = w; });
  openWorkout();
  if (!day) setTimeout(() => addExercise(), 400);
}

/** Gespeichertes Training nachträglich bearbeiten */
export function editWorkout(id) {
  const d = store.get();
  if (d.activeWorkout) { toast('Beende zuerst das laufende Training', { icon: 'info' }); return; }
  const w = d.workouts.find(x => x.id === id);
  if (!w) return;
  const copy = JSON.parse(JSON.stringify(w));
  copy.editingId = w.id;
  store.update(dd => { dd.activeWorkout = copy; });
  openWorkout();
}

export function openWorkout() {
  if (!W()) return;
  if (!screen) {
    screen = document.createElement('div');
    screen.className = 'workout-screen';
    document.body.appendChild(screen);
    screen.addEventListener('click', onClick);
    screen.addEventListener('input', onInput);
    screen.addEventListener('focusin', e => { if (e.target.matches('input')) setTimeout(() => e.target.select(), 30); });
    requestAnimationFrame(() => screen.classList.add('open'));
  }
  draw();
  clearInterval(timer);
  timer = setInterval(tick, 1000);
}

function closeScreen() {
  clearInterval(timer);
  if (!screen) return;
  const s = screen;
  screen = null;
  s.classList.remove('open');
  setTimeout(() => s.remove(), 350);
}

function tick() {
  const w = W();
  if (!w || !screen) return clearInterval(timer);
  const el = screen.querySelector('[data-clock]');
  if (el && !w.editingId && w.start) el.textContent = fmtClock((Date.now() - w.start) / 1000);
}

/** Startzeit für Begegnungen, die einen Zeitpunkt brauchen (Vorschläge, „Vorher“) */
const refTime = w => w.start || w.created || Date.now();

function draw() {
  const w = W();
  if (!w || !screen) return;
  const d = store.get();
  const done = w.entries.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  const total = w.entries.reduce((n, e) => n + e.sets.length, 0);
  const y = screen.querySelector('.ws-body') ? screen.querySelector('.ws-body').scrollTop : 0;
  const waiting = !w.editingId && !w.start;
  screen.innerHTML = `
    <div class="ws-bg"><i></i><i></i></div>
    <header class="ws-head">
      <button class="link" data-w="minimize">${icon('chevronDown')}Ausblenden</button>
      <div class="ws-title"><strong>${esc(w.name)}</strong>${waiting
        ? `<button class="ws-start" data-w="start">${icon('play')}Uhr starten</button>`
        : `<span data-clock>${w.editingId ? 'Bearbeiten' : fmtClock((Date.now() - w.start) / 1000)}</span>`}</div>
      <button class="btn primary sm" data-w="finish">${w.editingId ? 'Sichern' : 'Fertig'}</button>
    </header>
    <div class="ws-progress"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
    <div class="ws-body">
      ${waiting ? `<div class="ws-wait">${icon('clock')}<span>Die Uhr läuft noch nicht. Stell dein Training in Ruhe zusammen. Sie startet, wenn du oben auf <strong>Uhr starten</strong> tippst oder den ersten Satz abhakst.</span></div>` : ''}
      ${w.entries.map((e, i) => entryCard(e, i, d, w)).join('')}
      <button class="btn tonal big" data-w="add">${icon('plus')}Übung hinzufügen</button>
      <label class="lbl" for="ws-note">Notiz zum Training</label>
      <textarea id="ws-note" class="input" rows="2" placeholder="Wie lief es?" data-note>${esc(w.note || '')}</textarea>
      <button class="btn ghost danger" data-w="discard">${icon('trash')}${w.editingId ? 'Änderungen verwerfen' : 'Training verwerfen'}</button>
    </div>`;
  const body = screen.querySelector('.ws-body');
  if (body) body.scrollTop = y;
}

/** Wert für ein Eingabefeld in der angezeigten Einheit */
function shown(key, v, e) {
  if (v == null || v === '') return '';
  let x = Number(v);
  if (key === 'kg' && !isSt(e)) x = toW(x);
  if (key === 'km') x = toDist(x);
  return fmtDec(x, key === 'km' ? 2 : 2).replace('–', '');
}

/** Eingabe in gespeicherte Einheit (kg, km) umrechnen */
function stored(key, v, e) {
  if (v == null || isNaN(v)) return null;
  if (key === 'kg' && !isSt(e)) return fromW(v);
  if (key === 'km') return fromDist(v);
  return v;
}

function entryCard(e, i, d, w) {
  const ex = exerciseById(e.exId, d.customExercises);
  if (!ex) return '';
  const last = lastEntry(e.exId, d.workouts.filter(x => x.id !== w.editingId), refTime(w));
  const st = isSt(e);
  const cardioSt = ex.kind === 'cardio' && ex.stufe;
  const head = ex.kind === 'weight' ? [st ? 'Stufe' : wU(), 'Wdh.'] : ex.kind === 'reps' ? ['+' + wU(), 'Wdh.'] : ex.kind === 'time' ? ['Sek.', ''] : cardioSt ? ['Min.', 'Stufe', distU()] : ['Min.', distU()];
  const allDone = e.sets.length && e.sets.every(s => s.done);
  let n = 0;
  return `<section class="ws-ex ${allDone ? 'complete' : ''}" data-i="${i}">
    <div class="ws-ex-head">
      <button class="ws-ex-name" data-w="info" data-i="${i}"><strong>${esc(ex.name)}</strong><small>${esc(entryText(e.target || {}, ex) || ex.m.map(muscleName).join(', '))}${e.target && e.target.rest ? ` · Pause ${fmtSec(e.target.rest)}` : ''}${st ? ' · in Stufen' : ''}</small></button>
      <button class="round sm" data-w="exmenu" data-i="${i}" aria-label="Optionen">${icon('more')}</button>
    </div>
    ${e.sug && !w.editingId ? `<p class="ws-sug ${e.sugType}">${icon(e.sugType === 'up' ? 'trendUp' : e.sugType === 'down' ? 'trendDown' : 'bolt')}<span>${esc(e.sug)}</span></p>` : ''}
    <div class="ws-table ${ex.kind} ${cardioSt ? 'three' : ''}">
      <div class="ws-tr th"><span>Satz</span><span>Vorher</span>${head.map(h => `<span>${h}</span>`).join('')}<span></span></div>
      ${e.sets.map((s, j) => {
        const prev = last && last.all && last.all[j] ? setText(last.all[j], ex, last.stufe, { short: true }) : '–';
        const f = (k, v, mode = 'decimal') => `<input class="ws-in" inputmode="${mode}" data-i="${i}" data-j="${j}" data-k="${k}" value="${shown(k, v, e)}" aria-label="${k}">`;
        let cols;
        if (ex.kind === 'weight' || ex.kind === 'reps') cols = f('kg', s.kg) + f('reps', s.reps, 'numeric');
        else if (ex.kind === 'time') cols = f('sec', s.sec, 'numeric') + '<span></span>';
        else cols = f('min', s.min, 'numeric') + (cardioSt ? f('stufe', s.stufe) : '') + f('km', s.km);
        const type = s.t && s.t !== 'n' ? s.t : '';
        if (!type) n++;
        return `<div class="ws-tr ${s.done ? 'done' : ''}">
          <button class="ws-set ${type ? 'tp-' + type : ''}" data-w="setmenu" data-i="${i}" data-j="${j}" aria-label="Satzart ändern">${type ? SET_TYPES[type].short : n}</button>
          <span class="ws-prev">${esc(prev)}</span>${cols}
          <button class="ws-check" data-w="check" data-i="${i}" data-j="${j}" aria-label="Satz erledigt">${icon('check')}</button>
        </div>`;
      }).join('')}
    </div>
    ${ex.kind === 'cardio' && e.sets[0] && e.sets[0].min && e.sets[0].km ? `<p class="hint">${pace(e.sets[0].min, e.sets[0].km)}</p>` : ''}
    <button class="link small" data-w="addset" data-i="${i}">${icon('plus')}Satz hinzufügen</button>
  </section>`;
}

function onInput(ev) {
  const w = W();
  if (!w) return;
  const t = ev.target;
  if (t.matches('[data-note]')) { w.note = t.value; saveQuiet(); return; }
  if (!t.matches('.ws-in')) return;
  const e = w.entries[Number(t.dataset.i)];
  const s = e.sets[Number(t.dataset.j)];
  s[t.dataset.k] = stored(t.dataset.k, parseNum(t.value), e);
  saveQuiet();
}

function startClock() {
  const w = W();
  if (!w || w.start) return;
  w.start = Date.now();
  saveQuiet();
  draw();
  toast('Uhr läuft', { icon: 'clock' });
}

async function onClick(ev) {
  const b = ev.target.closest('[data-w]');
  if (!b) return;
  const w = W();
  if (!w) return;
  const i = Number(b.dataset.i), j = Number(b.dataset.j);
  const k = b.dataset.w;
  if (k === 'start') { startClock(); return; }
  if (k === 'check') {
    const e = w.entries[i];
    const s = e.sets[j];
    s.done = !s.done;
    if (s.done && !w.firstAt) w.firstAt = Date.now();
    // Erster abgehakter Satz startet die Uhr, falls sie noch nicht läuft
    let clockStarted = false;
    if (s.done && !w.start && !w.editingId) { w.start = Date.now(); clockStarted = true; toast('Uhr läuft', { icon: 'clock' }); }
    // Werte des erledigten Satzes in die nächsten leeren Sätze übernehmen
    if (s.done) e.sets.forEach((nx, jj) => {
      if (jj <= j || nx.done) return;
      for (const key of ['kg', 'reps', 'sec', 'min', 'stufe']) if (nx[key] == null && s[key] != null) {
        nx[key] = s[key];
        const inp = screen.querySelector(`.ws-in[data-i="${i}"][data-j="${jj}"][data-k="${key}"]`);
        if (inp) inp.value = shown(key, s[key], e);
      }
    });
    if (document.activeElement && document.activeElement.matches('.ws-in')) document.activeElement.blur();
    saveQuiet();
    const row = b.closest('.ws-tr');
    row.classList.toggle('done', s.done);
    if (s.done && navigator.vibrate) navigator.vibrate(15);
    const card = b.closest('.ws-ex');
    card.classList.toggle('complete', e.sets.every(x => x.done));
    const done = w.entries.reduce((n, x) => n + x.sets.filter(y => y.done).length, 0);
    const total = w.entries.reduce((n, x) => n + x.sets.length, 0);
    screen.querySelector('.ws-progress i').style.width = `${(done / total) * 100}%`;
    if (clockStarted) draw();
    return;
  }
  if (k === 'addset') {
    const sets = w.entries[i].sets;
    const last = sets[sets.length - 1] || {};
    sets.push({ kg: last.kg ?? null, reps: last.reps ?? null, sec: last.sec ?? null, min: last.min ?? null, km: null, stufe: last.stufe ?? undefined, t: last.t === 'w' ? undefined : last.t, done: false });
    saveQuiet(); draw(); return;
  }
  if (k === 'setmenu') { setMenu(i, j); return; }
  if (k === 'add') { addExercise(); return; }
  if (k === 'info') { exInfo(i); return; }
  if (k === 'exmenu') { exMenu(i); return; }
  if (k === 'minimize') { closeScreen(); store.save(); return; }
  if (k === 'discard') {
    if (!(await confirmDialog({ title: w.editingId ? 'Änderungen verwerfen?' : 'Training verwerfen?', text: w.editingId ? 'Das gespeicherte Training bleibt unverändert.' : 'Alle Einträge dieses Trainings gehen verloren.', ok: 'Verwerfen', danger: true }))) return;
    store.update(d => { d.activeWorkout = null; });
    closeScreen();
    return;
  }
  if (k === 'finish') finish();
}

/** Satzart wählen oder Satz entfernen */
function setMenu(i, j) {
  const w = W();
  const s = w.entries[i].sets[j];
  const cur = s.t || 'n';
  const desc = { n: 'Normaler Satz, zählt voll.', w: 'Zählt nicht für Rekorde, Kilos und Muskeln.', d: 'Direkt nach einem Satz mit weniger Gewicht weiter.', f: 'So viele Wiederholungen, wie sauber gehen.' };
  openSheet(`
    ${sheetHead(`Satz ${j + 1}`, { cancel: 'Schließen' })}
    <p class="lbl">Satzart</p>
    <div class="set-types">${Object.entries(SET_TYPES).map(([id, t]) => `<button class="st-opt ${id === cur ? 'on' : ''}" data-t="${id}">
      <span class="ws-set ${id !== 'n' ? 'tp-' + id : ''}">${id === 'n' ? j + 1 : t.short}</span><span><strong>${t.name}</strong><small>${desc[id]}</small></span>${id === cur ? icon('check') : ''}</button>`).join('')}</div>
    ${w.entries[i].sets.length > 1 ? `<button class="btn ghost danger" data-t="del">${icon('trash')}Satz entfernen</button>` : ''}`, {
    onMount(root, entry) {
      root.addEventListener('click', ev => {
        const b = ev.target.closest('[data-t]');
        if (!b) return;
        const cw = W();
        if (b.dataset.t === 'del') cw.entries[i].sets.splice(j, 1);
        else { const t = b.dataset.t; if (t === 'n') delete cw.entries[i].sets[j].t; else cw.entries[i].sets[j].t = t; }
        closeSheet(entry);
        saveQuiet(); draw();
      });
    },
  });
}

function addExercise() {
  const w = W();
  const d = store.get();
  const eq = w.location ? equipmentFor(w.location, w.equipment || []) : null;
  exercisePicker({
    title: 'Übung hinzufügen', equipment: eq,
    onPick: ex => {
      const cur = W();
      if (!cur) return;
      cur.entries.push(makeEntry(ex.id, { sets: ex.kind === 'cardio' ? 1 : 3, repsMin: 8, repsMax: 12 }, d.workouts.filter(x => x.id !== cur.editingId), refTime(cur)));
      saveQuiet(); draw();
      setTimeout(() => { const body = screen && screen.querySelector('.ws-body'); if (body) body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' }); }, 50);
    },
  });
}

function exInfo(i) {
  const w = W();
  const e = w.entries[i];
  const d = store.get();
  const ex = exerciseById(e.exId, d.customExercises);
  const last = lastEntry(e.exId, d.workouts.filter(x => x.id !== w.editingId), refTime(w));
  const base = baseOf(ex);
  openSheet(`
    ${sheetHead(ex.name, { cancel: 'Schließen' })}
    <div class="form">
      ${figureBlock(ex)}
      ${base ? `<ol class="steps">${base.desc.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
      ${e.sug ? `<div class="note">${icon('bolt')}<span>${esc(e.sug)}</span></div>` : ''}
      ${last ? `<p class="lbl">Letztes Mal (${new Date(last.date).toLocaleDateString('de-AT')})</p><p>${last.all.map(s => esc(setText(s, ex, last.stufe))).join(' · ')}</p>` : '<p class="hint">Diese Übung machst du zum ersten Mal.</p>'}
      ${e.target && e.target.note ? `<p class="lbl">Notiz aus dem Plan</p><p>${esc(e.target.note)}</p>` : ''}
    </div>`, { onMount: root => mountFigures(root) });
}

function exMenu(i) {
  const w = W();
  const d = store.get();
  const e = w.entries[i];
  const ex = exerciseById(e.exId, d.customExercises);
  const st = isSt(e);
  openSheet(`
    ${sheetHead(ex.name, { cancel: 'Schließen' })}
    <div class="menu-list">
      <button class="g-row link-row" data-m="swap"><span class="g-lbl">${icon('swap')}Übung tauschen</span></button>
      ${ex.kind === 'weight' ? `<button class="g-row link-row" data-m="unit"><span class="g-lbl">${icon('weight')}${st ? `In ${wU()} eintragen` : 'In Stufen eintragen (Steckgewicht)'}</span></button>` : ''}
      <button class="g-row link-row" data-m="up" ${i === 0 ? 'disabled' : ''}><span class="g-lbl">${icon('chevronLeft')}Nach oben</span></button>
      <button class="g-row link-row" data-m="down" ${i === w.entries.length - 1 ? 'disabled' : ''}><span class="g-lbl">${icon('chevronRight')}Nach unten</span></button>
      <button class="g-row link-row danger" data-m="del"><span class="g-lbl">${icon('trash')}Aus diesem Training entfernen</span></button>
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', ev => {
        const b = ev.target.closest('[data-m]');
        if (!b) return;
        closeSheet(entry);
        const cur = W();
        const m = b.dataset.m;
        if (m === 'del') { cur.entries.splice(i, 1); saveQuiet(); draw(); }
        if (m === 'up' || m === 'down') { const j = m === 'up' ? i - 1 : i + 1; [cur.entries[i], cur.entries[j]] = [cur.entries[j], cur.entries[i]]; saveQuiet(); draw(); }
        if (m === 'unit') {
          // Einheit für diese Übung merken (gilt auch für künftige Trainings)
          store.get().exUnits[e.exId] = st ? 'kg' : 'stufe';
          if (st) delete store.get().exUnits[e.exId];
          const keepT = cur.entries[i].target;
          const fresh = makeEntry(e.exId, keepT, store.get().workouts.filter(x => x.id !== cur.editingId), refTime(cur));
          cur.entries[i] = fresh;
          saveQuiet(); draw();
          toast(st ? `${ex.name}: wieder in ${wU()}` : `${ex.name}: ab jetzt in Stufen`);
        }
        if (m === 'swap') {
          const eq = cur.location ? equipmentFor(cur.location, cur.equipment || []) : GYM_EQUIPMENT;
          setTimeout(() => exercisePicker({
            title: 'Übung tauschen', equipment: cur.location ? eq : null,
            suggestions: alternatives(e.exId, { equipment: eq, custom: d.customExercises, exclude: cur.entries.map(x => x.exId) }).slice(0, 8),
            onPick: nx => {
              const c = W();
              const target = nx.kind === ex.kind ? { ...e.target, kg: null } : { sets: 3, repsMin: 8, repsMax: 12 };
              c.entries[i] = makeEntry(nx.id, target, store.get().workouts, refTime(c));
              saveQuiet(); draw();
            },
          }), 250);
        }
      });
    },
  });
}

async function finish() {
  const w = W();
  const d = store.get();
  const entries = w.entries.map(e => {
    const x = { exId: e.exId, sets: e.sets.filter(s => s.done).map(s => ({ ...s })), target: e.target || null };
    if (isSt(e)) x.unit = 'stufe';
    return x;
  }).filter(e => e.sets.length);
  if (!entries.length) {
    if (await confirmDialog({ title: 'Noch kein Satz abgehakt', text: 'Hake erledigte Sätze mit dem Häkchen ab. Training ohne Einträge verwerfen?', ok: 'Verwerfen', cancel: 'Weiter trainieren', danger: true })) {
      store.update(dd => { dd.activeWorkout = null; });
      closeScreen();
    }
    return;
  }
  // Uhr nie gestartet: ab dem ersten abgehakten Satz rechnen
  const start = w.start || w.firstAt || Date.now();
  const saved = {
    id: w.editingId || w.id, start, end: w.editingId ? w.end : Date.now(), name: w.name, planId: w.planId, dayId: w.dayId,
    location: w.location || null, entries, note: (w.note || '').trim(),
  };
  if (w.durationSec) saved.durationSec = w.durationSec;
  const prs = newRecords(saved, d.workouts.filter(x => x.id !== saved.id), d.customExercises);
  saved.prCount = prs.length;
  store.update(dd => {
    if (w.editingId) { const idx = dd.workouts.findIndex(x => x.id === w.editingId); if (idx >= 0) dd.workouts[idx] = saved; else dd.workouts.push(saved); }
    else dd.workouts.push(saved);
    dd.activeWorkout = null;
  });
  closeScreen();
  if (w.editingId) { toast('Training gespeichert'); return; }
  summary(saved, prs);
}

function summary(w, prs) {
  const d = store.get();
  const s = workoutStats(w);
  const lw = latestWeight(d.weights);
  const kcal = workoutKcal(w, lw ? lw.kg : 75, d.customExercises);
  if (prs.length) confetti();
  openSheet(`
    <div class="done-hero">
      <div class="done-ic">${icon(prs.length ? 'trophy' : 'check')}</div>
      <h2>${prs.length ? 'Neuer Rekord!' : 'Stark gemacht!'}</h2>
      <p>${esc(w.name)} ist gespeichert.</p>
    </div>
    <div class="kpis">
      <div class="kpi"><strong>${fmtDuration(s.sec)}</strong><small>Dauer</small></div>
      <div class="kpi"><strong>${s.volume ? fmtNum(toW(s.volume)) + ` <em>${wU()}</em>` : fmtNum(s.sets)}</strong><small>${s.volume ? 'Bewegte Kilos' : 'Sätze'}</small></div>
      <div class="kpi"><strong>${fmtNum(s.exercises)}</strong><small>Übungen</small></div>
      <div class="kpi"><strong>≈ ${fmtNum(kcal)} <em>kcal</em></strong><small>verbrannt${d.settings.addTrainingKcal ? ', zählt zum Tagesziel' : ''}</small></div>
    </div>
    ${prs.length ? `<section class="card pr-card">${prs.map(r => `<div class="pr-line">${icon('trophy')}<span><strong>${esc(r.name)}</strong><small>${esc(r.label)}: ${esc(r.value)}</small></span></div>`).join('')}</section>` : ''}
    <button class="btn primary big" data-sheet-close>${icon('check')}Fertig</button>
    <button class="btn ghost" data-s="detail">Details ansehen</button>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => { if (e.target.closest('[data-s="detail"]')) { closeSheet(entry); nav.push('workoutDetail', { id: w.id }); } });
    },
  });
}

export { fmtDec };
