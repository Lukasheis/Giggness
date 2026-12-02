// workout.js – laufendes Training im Vollbild: Sätze abhaken, Vorschläge, Rekorde
import * as store from './store.js';
import {
  uid, fmtClock, fmtDec, fmtNum, fmtDuration, fmtSec, parseNum, exerciseById, suggestNext, lastEntry, newRecords, workoutStats,
  equipmentFor, alternatives, pace, muscleName,
} from './core.js';
import { icon } from './icons.js';
import { esc, openSheet, closeSheet, sheetHead, toast, confirmDialog, confetti } from './ui.js';
import { nav } from './nav.js';
import { GYM_EQUIPMENT } from './data.js';
import { exercisePicker, setText, entryText } from './view-train.js';

let screen = null;
let timer = null;

const W = () => store.get().activeWorkout;
const saveQuiet = () => store.save({ silent: true });

/** Sätze für eine Übung vorbelegen (Vorschlag der App) */
function makeEntry(exId, target, workouts, before) {
  const ex = exerciseById(exId, store.get().customExercises);
  const t = target || {};
  const sug = ex ? suggestNext(ex, t, workouts, before) : {};
  const n = ex && ex.kind === 'cardio' ? 1 : (t.sets || 3);
  const sets = Array.from({ length: n }, () => {
    if (!ex) return { done: false };
    if (ex.kind === 'weight') return { kg: sug.kg ?? t.kg ?? null, reps: sug.reps ?? t.repsMin ?? null, done: false };
    if (ex.kind === 'reps') return { reps: sug.reps ?? t.repsMin ?? null, kg: null, done: false };
    if (ex.kind === 'time') return { sec: sug.sec ?? t.sec ?? 30, done: false };
    return { min: sug.min ?? t.min ?? 20, km: sug.km ?? null, done: false };
  });
  return { exId, target: t, sets, sug: sug.text || '', sugType: sug.type || '' };
}

/** Training starten: aus einem Plantag oder frei */
export function startWorkout({ planId = null, dayId = null } = {}) {
  const d = store.get();
  if (d.activeWorkout) { openWorkout(); return; }
  const plan = planId ? d.plans.find(p => p.id === planId) : null;
  const day = plan ? plan.planDays.find(x => x.id === dayId) : null;
  const now = Date.now();
  const w = {
    id: uid(), start: now, name: day ? day.name : 'Freies Training', planId: plan ? plan.id : null, dayId: day ? day.id : null,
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
  if (el && !w.editingId) el.textContent = fmtClock((Date.now() - w.start) / 1000);
}

function draw() {
  const w = W();
  if (!w || !screen) return;
  const d = store.get();
  const done = w.entries.reduce((n, e) => n + e.sets.filter(s => s.done).length, 0);
  const total = w.entries.reduce((n, e) => n + e.sets.length, 0);
  const y = screen.querySelector('.ws-body') ? screen.querySelector('.ws-body').scrollTop : 0;
  screen.innerHTML = `
    <div class="ws-bg"><i></i><i></i></div>
    <header class="ws-head">
      <button class="link" data-w="minimize">${icon('chevronDown')}Ausblenden</button>
      <div class="ws-title"><strong>${esc(w.name)}</strong><span data-clock>${w.editingId ? 'Bearbeiten' : fmtClock((Date.now() - w.start) / 1000)}</span></div>
      <button class="btn primary sm" data-w="finish">${w.editingId ? 'Sichern' : 'Fertig'}</button>
    </header>
    <div class="ws-progress"><i style="width:${total ? (done / total) * 100 : 0}%"></i></div>
    <div class="ws-body">
      ${w.entries.map((e, i) => entryCard(e, i, d, w)).join('')}
      <button class="btn tonal big" data-w="add">${icon('plus')}Übung hinzufügen</button>
      <label class="lbl" for="ws-note">Notiz zum Training</label>
      <textarea id="ws-note" class="input" rows="2" placeholder="Wie lief es?" data-note>${esc(w.note || '')}</textarea>
      <button class="btn ghost danger" data-w="discard">${icon('trash')}${w.editingId ? 'Änderungen verwerfen' : 'Training verwerfen'}</button>
    </div>`;
  const body = screen.querySelector('.ws-body');
  if (body) body.scrollTop = y;
}

function entryCard(e, i, d, w) {
  const ex = exerciseById(e.exId, d.customExercises);
  if (!ex) return '';
  const last = lastEntry(e.exId, d.workouts.filter(x => x.id !== w.editingId), w.start);
  const head = ex.kind === 'weight' ? ['kg', 'Wdh.'] : ex.kind === 'reps' ? ['+kg', 'Wdh.'] : ex.kind === 'time' ? ['Sek.', ''] : ['Min.', 'km'];
  const allDone = e.sets.length && e.sets.every(s => s.done);
  return `<section class="ws-ex ${allDone ? 'complete' : ''}" data-i="${i}">
    <div class="ws-ex-head">
      <button class="ws-ex-name" data-w="info" data-i="${i}"><strong>${esc(ex.name)}</strong><small>${esc(entryText(e.target || {}, ex) || ex.m.map(muscleName).join(', '))}${e.target && e.target.rest ? ` · Pause ${fmtSec(e.target.rest)}` : ''}</small></button>
      <button class="round sm" data-w="exmenu" data-i="${i}" aria-label="Optionen">${icon('more')}</button>
    </div>
    ${e.sug && !w.editingId ? `<p class="ws-sug ${e.sugType}">${icon(e.sugType === 'up' ? 'trendUp' : e.sugType === 'down' ? 'trendDown' : 'bolt')}<span>${esc(e.sug)}</span></p>` : ''}
    <div class="ws-table ${ex.kind}">
      <div class="ws-tr th"><span>Satz</span><span>Vorher</span><span>${head[0]}</span><span>${head[1]}</span><span></span></div>
      ${e.sets.map((s, j) => {
        const prev = last && last.sets[j] ? setText(last.sets[j], ex) : '–';
        const f = (k, v, mode = 'decimal') => `<input class="ws-in" inputmode="${mode}" data-i="${i}" data-j="${j}" data-k="${k}" value="${v == null ? '' : String(v).replace('.', ',')}" aria-label="${k}">`;
        let cols;
        if (ex.kind === 'weight') cols = f('kg', s.kg) + f('reps', s.reps, 'numeric');
        else if (ex.kind === 'reps') cols = f('kg', s.kg) + f('reps', s.reps, 'numeric');
        else if (ex.kind === 'time') cols = f('sec', s.sec, 'numeric') + '<span></span>';
        else cols = f('min', s.min, 'numeric') + f('km', s.km);
        return `<div class="ws-tr ${s.done ? 'done' : ''}">
          <button class="ws-set" data-w="setmenu" data-i="${i}" data-j="${j}">${j + 1}</button>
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
  const s = w.entries[Number(t.dataset.i)].sets[Number(t.dataset.j)];
  const v = parseNum(t.value);
  s[t.dataset.k] = isNaN(v) ? null : v;
  saveQuiet();
}

async function onClick(ev) {
  const b = ev.target.closest('[data-w]');
  if (!b) return;
  const w = W();
  if (!w) return;
  const i = Number(b.dataset.i), j = Number(b.dataset.j);
  const k = b.dataset.w;
  if (k === 'check') {
    const s = w.entries[i].sets[j];
    s.done = !s.done;
    // Werte des erledigten Satzes in die nächsten leeren Sätze übernehmen
    if (s.done) w.entries[i].sets.forEach((n, jj) => {
      if (jj <= j || n.done) return;
      for (const key of ['kg', 'reps', 'sec', 'min']) if (n[key] == null && s[key] != null) {
        n[key] = s[key];
        const inp = screen.querySelector(`.ws-in[data-i="${i}"][data-j="${jj}"][data-k="${key}"]`);
        if (inp) inp.value = key === 'kg' ? fmtDec(s[key]) : String(s[key]);
      }
    });
    if (document.activeElement && document.activeElement.matches('.ws-in')) document.activeElement.blur();
    saveQuiet();
    const row = b.closest('.ws-tr');
    row.classList.toggle('done', s.done);
    if (s.done && navigator.vibrate) navigator.vibrate(15);
    const card = b.closest('.ws-ex');
    card.classList.toggle('complete', w.entries[i].sets.every(x => x.done));
    const done = w.entries.reduce((n, e) => n + e.sets.filter(x => x.done).length, 0);
    const total = w.entries.reduce((n, e) => n + e.sets.length, 0);
    screen.querySelector('.ws-progress i').style.width = `${(done / total) * 100}%`;
    return;
  }
  if (k === 'addset') {
    const sets = w.entries[i].sets;
    const last = sets[sets.length - 1] || {};
    sets.push({ kg: last.kg ?? null, reps: last.reps ?? null, sec: last.sec ?? null, min: last.min ?? null, km: null, done: false });
    saveQuiet(); draw(); return;
  }
  if (k === 'setmenu') {
    if (w.entries[i].sets.length <= 1) return;
    if (await confirmDialog({ title: `Satz ${j + 1} entfernen?`, ok: 'Entfernen', danger: true })) { w.entries[i].sets.splice(j, 1); saveQuiet(); draw(); }
    return;
  }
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

function addExercise() {
  const w = W();
  const d = store.get();
  const eq = w.location ? equipmentFor(w.location, w.equipment || []) : null;
  exercisePicker({
    title: 'Übung hinzufügen', equipment: eq,
    onPick: ex => {
      const cur = W();
      if (!cur) return;
      cur.entries.push(makeEntry(ex.id, { sets: ex.kind === 'cardio' ? 1 : 3, repsMin: 8, repsMax: 12 }, d.workouts.filter(x => x.id !== cur.editingId), cur.start));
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
  const last = lastEntry(e.exId, d.workouts.filter(x => x.id !== w.editingId), w.start);
  openSheet(`
    ${sheetHead(ex.name, { cancel: 'Schließen' })}
    <div class="form">
      <p class="hint">Muskeln: ${esc(ex.m.map(muscleName).join(', '))}</p>
      ${e.sug ? `<div class="note">${icon('bolt')}<span>${esc(e.sug)}</span></div>` : ''}
      ${last ? `<p class="lbl">Letztes Mal (${new Date(last.date).toLocaleDateString('de-AT')})</p><p>${last.sets.map(s => esc(setText(s, ex))).join(' · ')}</p>` : '<p class="hint">Diese Übung machst du zum ersten Mal.</p>'}
      ${e.target && e.target.note ? `<p class="lbl">Notiz aus dem Plan</p><p>${esc(e.target.note)}</p>` : ''}
    </div>`);
}

function exMenu(i) {
  const w = W();
  const d = store.get();
  const e = w.entries[i];
  const ex = exerciseById(e.exId, d.customExercises);
  openSheet(`
    ${sheetHead(ex.name, { cancel: 'Schließen' })}
    <div class="menu-list">
      <button class="g-row link-row" data-m="swap"><span class="g-lbl">${icon('swap')}Übung tauschen</span></button>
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
        if (m === 'swap') {
          const eq = cur.location ? equipmentFor(cur.location, cur.equipment || []) : GYM_EQUIPMENT;
          setTimeout(() => exercisePicker({
            title: 'Übung tauschen', equipment: cur.location ? eq : null,
            suggestions: alternatives(e.exId, { equipment: eq, custom: d.customExercises, exclude: cur.entries.map(x => x.exId) }).slice(0, 8),
            onPick: nx => {
              const c = W();
              const target = nx.kind === ex.kind ? { ...e.target, kg: null } : { sets: 3, repsMin: 8, repsMax: 12 };
              c.entries[i] = makeEntry(nx.id, target, store.get().workouts, c.start);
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
  const entries = w.entries.map(e => ({ exId: e.exId, sets: e.sets.filter(s => s.done).map(s => ({ ...s })), target: e.target || null })).filter(e => e.sets.length);
  if (!entries.length) {
    if (await confirmDialog({ title: 'Noch kein Satz abgehakt', text: 'Hake erledigte Sätze mit dem Häkchen ab. Training ohne Einträge verwerfen?', ok: 'Verwerfen', cancel: 'Weiter trainieren', danger: true })) {
      store.update(dd => { dd.activeWorkout = null; });
      closeScreen();
    }
    return;
  }
  const saved = {
    id: w.editingId || w.id, start: w.start, end: w.editingId ? w.end : Date.now(), name: w.name, planId: w.planId, dayId: w.dayId,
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
  const s = workoutStats(w);
  if (prs.length) confetti();
  openSheet(`
    <div class="done-hero">
      <div class="done-ic">${icon(prs.length ? 'trophy' : 'check')}</div>
      <h2>${prs.length ? 'Neuer Rekord!' : 'Stark gemacht!'}</h2>
      <p>${esc(w.name)} ist gespeichert.</p>
    </div>
    <div class="kpis three">
      <div class="kpi"><strong>${fmtDuration(s.sec)}</strong><small>Dauer</small></div>
      <div class="kpi"><strong>${s.volume ? fmtNum(s.volume) + ' <em>kg</em>' : fmtNum(s.sets)}</strong><small>${s.volume ? 'Bewegte Kilos' : 'Sätze'}</small></div>
      <div class="kpi"><strong>${fmtNum(s.exercises)}</strong><small>Übungen</small></div>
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
