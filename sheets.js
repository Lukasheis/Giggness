// sheets.js – Plus-Menü, Profil & Kalorienbedarf, Ziele, Aktivität nachtragen, Tagesdetails
import * as store from './store.js';
import {
  dayKey, keyToTs, fmtNum, fmtDec, fmtDate, parseNum, uid, ACTIVITY, GOALS, energy, latestWeight, bmi, GOAL_KINDS, MEASURES, goalCurrent,
  goalProgress, goalTitle, exerciseById, EXERCISES, workoutStats, sumNutrients, tsForKey, MEALS, relDay, fmtDuration,
  fmtW, wU, toW, fromW, lenU, toLen, fromLen, distU, fromDist, goalUnit, burnedOn,
} from './core.js';
import { icon } from './icons.js';
import { esc, openSheet, closeSheet, sheetHead, segmented, toggle, toast, confirmDialog, numField, confetti } from './ui.js';
import { nav } from './nav.js';
import { addFoodSheet } from './view-food.js';
import { startWorkout } from './workout.js';
import { nextPlanDay, exercisePicker, setText } from './view-train.js';
import { weightSheet, measureSheet, addBodyPhoto } from './body.js';

/* ---------- Plus-Menü ---------- */

export function plusMenu() {
  const d = store.get();
  const plan = d.plans.find(p => p.id === d.activePlan);
  const next = plan ? nextPlanDay(plan, d.workouts) : null;
  const items = [
    ['food', 'food', 'Essen eintragen', 'Lebensmittel oder Kalorien'],
    ['train', 'dumbbell', d.activeWorkout ? 'Zum Training' : 'Training starten', d.activeWorkout ? 'läuft gerade' : next ? next.name : 'Freies Training'],
    ['weight', 'scale', 'Gewicht', 'Heute gewogen?'],
    ['measure', 'ruler', 'Körpermaße', 'Umfang und Körperfett'],
    ['photo', 'camera', 'Körperbild', 'Mit PIN geschützt'],
    ['activity', 'route', 'Aktivität', 'Laufen, Rad, Schwimmen …'],
  ];
  openSheet(`
    <h2 class="sheet-title">Neu</h2>
    <div class="plus-grid">${items.map(([k, ic, t, s]) => `
      <button class="plus-item" data-s="${k}"><span class="plus-ic">${icon(ic)}</span><strong>${esc(t)}</strong><small>${esc(s)}</small></button>`).join('')}
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-s]');
        if (!b) return;
        closeSheet(entry);
        const k = b.dataset.s;
        setTimeout(() => {
          if (k === 'food') addFoodSheet({ date: dayKey(Date.now()) });
          if (k === 'train') startWorkout(next && !d.activeWorkout ? { planId: plan.id, dayId: next.id } : {});
          if (k === 'weight') weightSheet();
          if (k === 'measure') measureSheet();
          if (k === 'photo') addBodyPhoto();
          if (k === 'activity') activitySheet();
        }, 200);
      });
    },
  });
}

/* ---------- Profil & Kalorienbedarf ---------- */

export function profileSheet() {
  const d = store.get();
  const p = { ...d.profile };
  const w = latestWeight(d.weights);
  let kg = w ? w.kg : null;
  let override = !!p.kcalOverride;
  const rl = v => fmtW(v, 2);
  const rates = () => p.goal === 'lose' ? [[0.25, rl(0.25)], [0.5, rl(0.5)], [0.75, rl(0.75)]] : [[0.25, rl(0.25)], [0.5, rl(0.5)]];
  const result = () => {
    const en = kg ? energy(p, kg) : null;
    if (!en) return '<p class="hint">Für die Berechnung braucht es Geburtsdatum, Größe und Gewicht.</p>';
    const b = bmi(kg, p.height);
    return `<div class="energy-box">
      <div class="eb-row"><span>Grundumsatz</span><b>${fmtNum(en.bmr)} kcal</b></div>
      <div class="eb-row"><span>Tagesbedarf mit Aktivität</span><b>${fmtNum(en.tdee)} kcal</b></div>
      <div class="eb-row strong"><span>Dein Tagesziel</span><b>${fmtNum(p.kcalOverride && override ? p.kcalOverride : en.target)} kcal</b></div>
      <div class="eb-macros"><span><b>${fmtNum(en.protein)} g</b>Eiweiß</span><span><b>${fmtNum(en.carbs)} g</b>Kohlenhydrate</span><span><b>${fmtNum(en.fat)} g</b>Fett</span></div>
      ${en.limited ? '<p class="hint">Das Ziel wurde auf den Grundumsatz angehoben. Weniger zu essen ist auf Dauer nicht gesund.</p>' : ''}
      <p class="hint">${en.age} Jahre · BMI ${fmtDec(b, 1)} · Formel nach Mifflin-St Jeor. Werte sind Schätzungen. Beobachte dein Gewicht 2–3 Wochen und passe dann an.</p>
    </div>`;
  };
  openSheet(`
    ${sheetHead('Profil & Kalorien', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl" for="pf-name">Vorname <small>(für die Begrüßung, optional)</small></label>
      <input id="pf-name" class="input" value="${esc(p.name || '')}" autocomplete="given-name">
      <label class="lbl">Berechnung für</label>
      ${segmented('sex', [['m', 'Mann'], ['f', 'Frau']], p.sex)}
      <div class="row2">
        <div><label class="lbl" for="pf-birth">Geburtsdatum</label><input id="pf-birth" class="input" type="date" value="${esc(p.birth || '')}" max="${dayKey(Date.now())}"></div>
        <div><label class="lbl" for="pf-height">Größe</label>${numField('pf-height', p.height != null ? Math.round(toLen(p.height) * (lenU() === 'in' ? 10 : 1)) / (lenU() === 'in' ? 10 : 1) : null, { unit: lenU(), decimal: lenU() === 'in' })}</div>
      </div>
      <label class="lbl" for="pf-kg">Aktuelles Gewicht</label>${numField('pf-kg', kg != null ? Math.round(toW(kg) * 10) / 10 : null, { unit: wU() })}
      <label class="lbl">Wie aktiv bist du?</label>
      <div class="picks">${ACTIVITY.map(a => `<button class="pick ${Number(p.activity) === a.id ? 'on' : ''}" data-act-lvl="${a.id}"><span class="pick-txt"><strong>${a.name}</strong><small>${a.desc}</small></span><span class="pick-check">${icon('check')}</span></button>`).join('')}</div>
      <label class="lbl">Dein Ziel</label>
      ${segmented('goal', Object.entries(GOALS).map(([k, v]) => [k, v.replace('Muskeln aufbauen', 'Aufbauen').replace('Gewicht halten', 'Halten')]), p.goal)}
      <div id="rate-box" ${p.goal === 'keep' ? 'hidden' : ''}><label class="lbl">Tempo pro Woche</label><div id="rate-seg">${segmented('rate', rates(), p.rate)}</div></div>
      <div class="g-row"><span class="g-lbl">${icon('edit')}Kalorienziel selbst festlegen</span>${toggle('override', override)}</div>
      <div id="ov-box" ${override ? '' : 'hidden'}>${numField('pf-ov', p.kcalOverride, { unit: 'kcal', decimal: false })}</div>
      <label class="lbl">Trainings pro Woche (Wochenziel)</label>
      <div class="stepper big" id="wk-goal"><button data-d="-1">−</button><b>${d.settings.weeklyGoal}</b><button data-d="1">+</button></div>
      <div id="pf-result">${result()}</div>
    </div>`, {
    tall: true,
    onMount(root, entry) {
      let weekly = d.settings.weeklyGoal;
      const refresh = () => { root.querySelector('#pf-result').innerHTML = result(); };
      const read = () => {
        p.name = root.querySelector('#pf-name').value.trim();
        p.birth = root.querySelector('#pf-birth').value;
        const h = parseNum(root.querySelector('#pf-height').value); p.height = isNaN(h) ? null : Math.round(fromLen(h) * 10) / 10;
        const k = parseNum(root.querySelector('#pf-kg').value); kg = isNaN(k) || k <= 0 ? null : Math.round(fromW(k) * 100) / 100;
        const ov = parseNum(root.querySelector('#pf-ov').value); p.kcalOverride = override && !isNaN(ov) && ov > 0 ? Math.round(ov) : null;
      };
      root.querySelectorAll('input').forEach(i => i.addEventListener('input', () => { read(); refresh(); }));
      root.querySelectorAll('input[type="date"]').forEach(i => i.addEventListener('change', () => { read(); refresh(); }));
      root.addEventListener('segchange', e => {
        const { name, value } = e.detail;
        if (name === 'sex') p.sex = value;
        if (name === 'goal') {
          p.goal = value;
          root.querySelector('#rate-box').hidden = value === 'keep';
          if (value === 'gain' && p.rate > 0.5) p.rate = 0.25;
          root.querySelector('#rate-seg').innerHTML = segmented('rate', rates(), p.rate);
        }
        if (name === 'rate') p.rate = Number(value);
        refresh();
      });
      root.addEventListener('togglechange', e => { if (e.detail.name === 'override') { override = e.detail.on; root.querySelector('#ov-box').hidden = !override; read(); refresh(); } });
      root.querySelectorAll('#wk-goal button').forEach(b => b.addEventListener('click', () => {
        weekly = Math.max(1, Math.min(7, weekly + Number(b.dataset.d)));
        root.querySelector('#wk-goal b').textContent = weekly;
      }));
      root.addEventListener('click', e => {
        const a = e.target.closest('[data-act-lvl]');
        if (a) { p.activity = Number(a.dataset.actLvl); root.querySelectorAll('[data-act-lvl]').forEach(x => x.classList.toggle('on', x === a)); refresh(); return; }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        read();
        const today = dayKey(Date.now());
        store.update(dd => {
          Object.assign(dd.profile, p);
          dd.settings.weeklyGoal = weekly;
          const lw = latestWeight(dd.weights);
          if (kg && (!lw || Math.abs(lw.kg - kg) > 0.01)) {
            const t = dd.weights.find(x => x.date === today);
            if (t) t.kg = kg; else dd.weights.push({ id: uid(), date: today, kg, at: Date.now() });
          }
        });
        closeSheet(entry);
        toast('Profil gespeichert');
      });
    },
  });
}

/* ---------- Ziele ---------- */

export function goalSheet(id = null) {
  const d = store.get();
  const ex = id ? d.goals.find(g => g.id === id) : null;
  const g = ex ? { ...ex } : { kind: 'weight', target: null, start: null, deadline: '', key: 'waist', exId: null };
  const unitOf = () => g.kind === 'weekly' ? 'Trainings' : goalUnit(g).unit;
  const curText = () => {
    const c = goalCurrent(g, store.get());
    return c == null ? 'Noch kein aktueller Wert' : `Aktuell: ${fmtDec(goalUnit(g).to(c), 1)} ${unitOf()}`;
  };
  openSheet(`
    ${sheetHead(ex ? 'Ziel bearbeiten' : 'Neues Ziel', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl">Was möchtest du erreichen?</label>
      <div class="chips">${Object.entries(GOAL_KINDS).map(([k, v]) => `<button class="chip ${k === g.kind ? 'on' : ''}" data-kind="${k}">${esc(v.name)}</button>`).join('')}</div>
      <div id="g-measure" ${g.kind === 'measure' ? '' : 'hidden'}><label class="lbl">Welches Maß?</label>
        <div class="chips">${MEASURES.filter(m => m.id !== 'bodyfat').map(m => `<button class="chip ${m.id === g.key ? 'on' : ''}" data-key="${m.id}">${m.name}</button>`).join('')}</div></div>
      <div id="g-lift" ${g.kind === 'lift' ? '' : 'hidden'}><label class="lbl">Übung</label>
        <button class="btn tonal" data-s="pickex" id="g-ex">${icon('dumbbell')}<span>${esc(g.exId ? (exerciseById(g.exId, d.customExercises) || {}).name : 'Übung wählen')}</span></button></div>
      <label class="lbl" for="g-target">Zielwert</label>
      <div id="g-target-box">${numField('g-target', g.target != null ? Math.round(goalUnit(g).to(g.target) * 10) / 10 : null, { unit: unitOf() })}</div>
      <p class="hint" id="g-cur">${esc(curText())}</p>
      <div id="g-dl-box" ${g.kind === 'weekly' ? 'hidden' : ''}><label class="lbl" for="g-dl">Bis wann? <small>(optional)</small></label>
        <input id="g-dl" class="input" type="date" value="${esc(g.deadline || '')}" min="${dayKey(Date.now())}"></div>
      ${ex ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Ziel löschen</button>` : ''}
    </div>`, {
    onMount(root, entry) {
      const refresh = () => {
        root.querySelector('#g-measure').hidden = g.kind !== 'measure';
        root.querySelector('#g-lift').hidden = g.kind !== 'lift';
        root.querySelector('#g-dl-box').hidden = g.kind === 'weekly';
        root.querySelector('#g-target-box .num-field span').textContent = unitOf();
        root.querySelector('#g-cur').textContent = curText();
      };
      root.addEventListener('click', async e => {
        const k = e.target.closest('[data-kind]');
        if (k) { g.kind = k.dataset.kind; root.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('on', x === k)); refresh(); return; }
        const m = e.target.closest('[data-key]');
        if (m) { g.key = m.dataset.key; root.querySelectorAll('[data-key]').forEach(x => x.classList.toggle('on', x === m)); refresh(); return; }
        const s = e.target.closest('[data-s]');
        if (s && s.dataset.s === 'pickex') {
          exercisePicker({ title: 'Übung für das Ziel', onPick: x => { g.exId = x.id; root.querySelector('#g-ex span').textContent = x.name; refresh(); } });
          return;
        }
        if (s && s.dataset.s === 'del') {
          if (!(await confirmDialog({ title: 'Ziel löschen?', ok: 'Löschen', danger: true }))) return;
          store.remove('goals', ex.id); closeSheet(entry); return;
        }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const t = parseNum(root.querySelector('#g-target').value);
        if (isNaN(t) || t <= 0) { toast('Bitte einen Zielwert eingeben', { icon: 'info' }); return; }
        if (g.kind === 'lift' && !g.exId) { toast('Bitte eine Übung wählen', { icon: 'info' }); return; }
        g.target = Math.round(goalUnit(g).from(t) * 100) / 100;
        g.deadline = root.querySelector('#g-dl').value || null;
        const kindChanged = ex && (ex.kind !== g.kind || ex.key !== g.key || ex.exId !== g.exId);
        if (!ex || kindChanged || g.start == null) {
          const c = goalCurrent(g, store.get());
          g.start = g.kind === 'weekly' ? 0 : c;
        }
        if (ex) store.patch('goals', ex.id, { ...g, doneAt: null }); else store.add('goals', { ...g, createdAt: Date.now(), doneAt: null });
        closeSheet(entry);
        toast('Ziel gespeichert');
      });
    },
  });
}

/** Erreichte Ziele einmalig feiern */
function checkGoals(d) {
  const done = d.goals.filter(g => g.kind !== 'weekly' && !g.doneAt && g.start != null && goalProgress(g, goalCurrent(g, d)).done);
  if (!done.length) return;
  setTimeout(() => {
    store.update(dd => { for (const g of dd.goals) if (done.some(x => x.id === g.id)) g.doneAt = Date.now(); });
    confetti();
    toast(`Ziel erreicht: ${goalTitle(done[0], d.customExercises)}`, { icon: 'trophy' });
  }, 400);
}
store.onChange(checkGoals);

/* ---------- Aktivität nachtragen ---------- */

const CARDIO = EXERCISES.filter(e => e.kind === 'cardio');

export function activitySheet() {
  let exId = 'run';
  openSheet(`
    ${sheetHead('Aktivität nachtragen', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <div class="chips">${CARDIO.map(e => `<button class="chip ${e.id === exId ? 'on' : ''}" data-ex="${e.id}">${esc(e.name)}</button>`).join('')}</div>
      <label class="lbl" for="ac-date">Datum</label>
      <input id="ac-date" class="input" type="date" value="${dayKey(Date.now())}" max="${dayKey(Date.now())}">
      <div class="row2">
        <div><label class="lbl" for="ac-min">Dauer</label>${numField('ac-min', '', { unit: 'min', decimal: false, placeholder: '30' })}</div>
        <div><label class="lbl" for="ac-km">Strecke <small>(optional)</small></label>${numField('ac-km', '', { unit: distU(), placeholder: '5,0' })}</div>
      </div>
      <label class="lbl" for="ac-note">Notiz <small>(optional)</small></label>
      <input id="ac-note" class="input" placeholder="z. B. Donauinsel-Runde">
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        const c = e.target.closest('[data-ex]');
        if (c) { exId = c.dataset.ex; root.querySelectorAll('[data-ex]').forEach(x => x.classList.toggle('on', x === c)); return; }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const min = parseNum(root.querySelector('#ac-min').value);
        const km = parseNum(root.querySelector('#ac-km').value);
        if (isNaN(min) || min <= 0) { toast('Bitte die Dauer eingeben', { icon: 'info' }); return; }
        const key = root.querySelector('#ac-date').value || dayKey(Date.now());
        const end = tsForKey(key);
        const ex = exerciseById(exId);
        store.add('workouts', {
          start: end - min * 60000, end, name: ex.name, planId: null, dayId: null, note: root.querySelector('#ac-note').value.trim(),
          entries: [{ exId, sets: [{ min, km: isNaN(km) ? null : Math.round(fromDist(km) * 1000) / 1000, done: true }] }], prCount: 0,
        });
        closeSheet(entry);
        toast(`${ex.name} gespeichert`);
      });
    },
  });
}

/* ---------- Tagesdetails (aus Statistik und Kalender) ---------- */

export function daySheet(key) {
  const d = store.get();
  const t0 = keyToTs(key), t1 = t0 + 86400000;
  const ws = d.workouts.filter(w => w.start >= t0 && w.start < t1).sort((a, b) => a.start - b.start);
  const food = d.foodLog.filter(e => e.date === key);
  const n = sumNutrients(food);
  const wt = d.weights.filter(x => x.date === key).pop();
  openSheet(`
    ${sheetHead(relDay(key), { cancel: 'Schließen' })}
    <div class="form">
      <label class="lbl">Training</label>
      ${ws.length ? ws.map(w => { const s = workoutStats(w); return `<button class="g-row link-row" data-w="${w.id}"><span class="g-lbl">${icon('dumbbell')}${esc(w.name)}</span><span class="g-val">${fmtDuration(s.sec)}${icon('chevronRight')}</span></button>`; }).join('') : '<p class="hint">Kein Training an diesem Tag.</p>'}
      <label class="lbl">Ernährung</label>
      ${food.length ? `<div class="eb-macros day"><span><b>${fmtNum(n.kcal)}</b>kcal</span><span><b>${fmtNum(n.p)} g</b>Eiweiß</span><span><b>${fmtNum(n.c)} g</b>Kohlenh.</span><span><b>${fmtNum(n.f)} g</b>Fett</span></div>
        <button class="link small" data-s="food">${icon('food')}Einträge ansehen</button>` : '<p class="hint">Nichts eingetragen.</p>'}
      ${wt ? `<label class="lbl">Gewicht</label><p>${fmtW(wt.kg, 1)}</p>` : ''}
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', async e => {
        const w = e.target.closest('[data-w]');
        if (w) { closeSheet(entry); nav.push('workoutDetail', { id: w.dataset.w }); return; }
        if (e.target.closest('[data-s="food"]')) {
          closeSheet(entry);
          const { setFoodDay } = await import('./view-food.js');
          setFoodDay(key);
          nav.tab('food');
        }
      });
    },
  });
}
