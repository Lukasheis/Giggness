// view-train.js – Training: Plan, Plan-Generator, Übungen, Verlauf, Rekorde
import * as store from './store.js';
import {
  plural,
  fmtDate, fmtNum, fmtDec, fmtDuration, fmtSec, parseNum, uid, generatePlan, PLAN_GOALS, LEVELS, EXERCISES, MUSCLES, exerciseById, allExercises,
  alternatives, equipmentFor, isAvailable, planParams, workoutStats, newRecords, allRecords, exerciseHistory, exerciseBests, muscleName,
  muscleSets, startOfWeek, addDays, pace, normalizeName, dayKey,
  BASES, CATEGORIES, baseOf, musclesOf, SET_TYPES, isStufe, fmtW, wU, toW, fromW, fmtDist, distU, toDist, workoutKcal, weightOn,
} from './core.js';
import { figureBlock, mountFigures, hasFigure } from './figures.js';
import { EQUIPMENT } from './data.js';
import { icon } from './icons.js';
import { esc, A, moreBtn, openSheet, closeSheet, sheetHead, segmented, toast, confirmDialog, numField, emptyState } from './ui.js';
import { lineChart, muscleMap } from './charts.js';
import { VIEWS, nav, render } from './nav.js';
import { startWorkout, editWorkout } from './workout.js';
import { activitySheet } from './sheets.js';

/** Nächster Tag im Plan: der nach dem zuletzt trainierten Plantag */
export function nextPlanDay(plan, workouts) {
  if (!plan || !plan.planDays.length) return null;
  const last = workouts.filter(w => w.planId === plan.id).sort((a, b) => b.start - a.start)[0];
  if (!last) return plan.planDays[0];
  const i = plan.planDays.findIndex(d => d.id === last.dayId);
  return plan.planDays[(i + 1) % plan.planDays.length];
}

export function entryText(e, ex) {
  if (!ex) return '';
  if (ex.kind === 'cardio') return `${fmtNum(e.min || 20)} min`;
  if (ex.kind === 'time') return `${e.sets} × ${fmtSec(e.sec || 30)}`;
  const reps = e.repsMin === e.repsMax || !e.repsMax ? `${e.repsMin || ''}` : `${e.repsMin}–${e.repsMax}`;
  return `${e.sets} × ${reps}${e.kg ? ` · ${fmtW(e.kg)}` : ''}`;
}

const kindLabel = { weight: 'Gewicht × Wdh.', reps: 'Wiederholungen', time: 'Zeit', cardio: 'Ausdauer' };

/* ---------- Tab „Training“ ---------- */

VIEWS.train = {
  render() {
    const d = store.get();
    const plan = d.plans.find(p => p.id === d.activePlan);
    const next = plan ? nextPlanDay(plan, d.workouts) : null;
    const recent = d.workouts.slice().sort((a, b) => b.start - a.start).slice(0, 8);
    const wkStart = startOfWeek(Date.now());
    const ms = muscleSets(d.workouts, wkStart, addDays(new Date(wkStart), 7).getTime(), d.customExercises);

    return `
    <header class="page-head">
      <div><p class="eyebrow">${d.workouts.length ? `${fmtNum(d.workouts.length)} ${d.workouts.length === 1 ? 'Training' : 'Trainings'} gesamt` : 'Training'}</p><h1>Training</h1></div>
      ${moreBtn()}
    </header>

    ${d.activeWorkout ? `<button class="banner live" data-act="openWorkout"><span class="pulse"></span><span><strong>Training läuft</strong><small>${esc(d.activeWorkout.name)}</small></span>${icon('chevronRight')}</button>` : ''}

    ${plan ? `
      <section>
        <div class="sec-head"><h2>${esc(plan.name)}</h2><button class="link small" data-act="openPlan" data-id="${plan.id}">Bearbeiten${icon('chevronRight')}</button></div>
        <p class="hint plan-desc">${icon(plan.location === 'home' ? 'house' : 'building')}${esc(plan.desc || '')} · ${plan.planDays.length} Tage</p>
        <div class="plan-days">${plan.planDays.map(day => `
          <article class="card plan-day ${next && next.id === day.id ? 'next' : ''}">
            <div class="pd-head" data-act="openPlan" data-id="${plan.id}">
              <div><strong>${esc(day.name)}</strong><small>${day.exercises.length} Übungen${next && next.id === day.id ? ' · als Nächstes dran' : ''}</small></div>
            </div>
            <p class="pd-list">${day.exercises.map(e => esc((exerciseById(e.exId, d.customExercises) || {}).name || '?')).join(' · ')}</p>
            <button class="btn ${next && next.id === day.id ? 'primary' : 'tonal'} sm" data-act="startPlanDay" data-plan="${plan.id}" data-day="${day.id}" ${d.activeWorkout ? 'disabled' : ''}>${icon('play')}Starten</button>
          </article>`).join('')}</div>
        ${d.plans.length > 1 ? `<button class="link small" data-act="choosePlan">${icon('swap')}Anderen Plan wählen (${d.plans.length})</button>` : ''}
      </section>` : emptyState('wand', 'Dein Trainingsplan', 'Sag, was du erreichen willst, wie oft du trainierst und welche Geräte du hast. Giggness baut daraus einen Plan, den du frei anpassen kannst.', `<button class="btn primary big" data-act="newPlan">${icon('wand')}Plan erstellen</button>`)}

    <div class="action-row three">
      <button class="btn tonal" data-act="freeWorkout" ${d.activeWorkout ? 'disabled' : ''}>${icon('play')}Frei</button>
      <button class="btn tonal" data-act="logActivity">${icon('route')}Aktivität</button>
      <button class="btn tonal" data-act="newPlan">${icon('wand')}Neuer Plan</button>
    </div>

    <section class="card">
      <div class="card-head"><h3>Diese Woche trainiert</h3><button class="link small" data-act="goStatsMuscles">Mehr${icon('chevronRight')}</button></div>
      ${muscleMap(ms, 7)}
    </section>

    <section>
      <div class="sec-head"><h2>Verlauf</h2>${d.workouts.length ? `<button class="link small" data-act="openRecords">${icon('trophy')}Rekorde</button>` : ''}</div>
      ${recent.length ? `<div class="card list-card">${recent.map(w => workoutRow(w, d)).join('')}</div>
        ${d.workouts.length > recent.length ? `<button class="link small center" data-act="openHistory">Alle ${fmtNum(d.workouts.length)} Trainings${icon('chevronRight')}</button>` : ''}`
        : '<p class="hint pad">Deine Trainings erscheinen hier, sobald du das erste gespeichert hast.</p>'}
    </section>`;
  },
};

export function workoutRow(w, d) {
  const s = workoutStats(w);
  const prs = w.prCount || 0;
  return `<button class="w-row" data-act="openWorkoutDetail" data-id="${w.id}">
    <span class="w-date"><b>${new Date(w.start).getDate()}</b><small>${fmtDate(w.start, { year: false }).split(' ')[1]}</small></span>
    <span class="w-txt"><strong>${esc(w.name || 'Training')}</strong><small>${fmtDuration(s.sec)}${s.volume ? ` · ${fmtNum(toW(s.volume))} ${wU()}` : ''}${s.km ? ` · ${fmtDist(s.km)}` : ''}${s.sets && !s.km ? ` · ${s.sets} Sätze` : ''}</small></span>
    ${prs ? `<span class="pr-badge">${icon('trophy')}${prs}</span>` : ''}${icon('chevronRight')}
  </button>`;
}

/* ---------- Plan ansehen & bearbeiten ---------- */

VIEWS.plan = {
  render({ id }) {
    const d = store.get();
    const plan = d.plans.find(p => p.id === id);
    if (!plan) return `<header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Training</button></header><p class="hint">Plan nicht gefunden.</p>`;
    const active = d.activePlan === plan.id;
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Training</button>
      <button class="round sm" data-act="planMenu" data-id="${plan.id}" aria-label="Plan-Optionen">${icon('more')}</button></header>
    <header class="page-head"><div><p class="eyebrow">${active ? 'Aktiver Plan' : 'Plan'} · ${esc(PLAN_GOALS[plan.goal] || 'Eigener Plan')}</p><h1 class="${plan.name.length > 18 ? 'long' : ''}">${esc(plan.name)}</h1></div></header>
    <p class="hint plan-desc">${icon(plan.location === 'home' ? 'house' : 'building')}${esc(plan.desc || '')}${plan.location === 'home' && plan.equipment && plan.equipment.length ? ' · ' + plan.equipment.map(e => (EQUIPMENT.find(x => x.id === e) || {}).name).join(', ') : ''}</p>
    ${!active ? `<button class="btn tonal" data-act="activatePlan" data-id="${plan.id}">${icon('check')}Als aktiven Plan verwenden</button>` : ''}
    ${plan.planDays.map((day, di) => `
      <section class="card plan-edit-day">
        <div class="ped-head">
          <button class="ped-name" data-act="renameDay" data-plan="${plan.id}" data-day="${day.id}"><strong>${esc(day.name)}</strong>${icon('edit')}</button>
          <button class="round sm" data-act="dayMenu" data-plan="${plan.id}" data-day="${day.id}" aria-label="Tag-Optionen">${icon('more')}</button>
        </div>
        ${day.exercises.map((e, i) => {
          const ex = exerciseById(e.exId, d.customExercises);
          return `<button class="ex-row" data-act="editPlanEntry" data-plan="${plan.id}" data-day="${day.id}" data-i="${i}">
            <span class="ex-num">${i + 1}</span>
            <span class="ex-txt"><strong>${esc(ex ? ex.name : 'Unbekannte Übung')}</strong><small>${esc(entryText(e, ex))}${e.rest ? ` · ${fmtSec(e.rest)} Pause` : ''}</small></span>
            ${icon('chevronRight')}</button>`;
        }).join('')}
        <div class="ped-foot">
          <button class="link small" data-act="addPlanExercise" data-plan="${plan.id}" data-day="${day.id}">${icon('plus')}Übung hinzufügen</button>
          <button class="btn primary sm" data-act="startPlanDay" data-plan="${plan.id}" data-day="${day.id}" ${d.activeWorkout ? 'disabled' : ''}>${icon('play')}Starten</button>
        </div>
      </section>`).join('')}
    <button class="btn tonal" data-act="addPlanDay" data-id="${plan.id}">${icon('plus')}Trainingstag hinzufügen</button>
    <p class="hint center">Tippe auf eine Übung, um Sätze, Wiederholungen oder Pause zu ändern, sie zu tauschen oder zu entfernen.</p>`;
  },
};

function getPlan(id) { return store.get().plans.find(p => p.id === id); }
function updatePlan(id, fn) { store.update(d => { const p = d.plans.find(x => x.id === id); if (p) fn(p); }); }

/** Planeintrag bearbeiten: Parameter, Tauschen, Entfernen, Reihenfolge */
function planEntrySheet(planId, dayId, i) {
  const d = store.get();
  const plan = getPlan(planId);
  const day = plan.planDays.find(x => x.id === dayId);
  const e = { ...day.exercises[i] };
  const ex = exerciseById(e.exId, d.customExercises);
  const restOpts = [[30, '30 s'], [45, '45 s'], [60, '1 min'], [90, '1:30'], [120, '2 min'], [180, '3 min']];
  openSheet(`
    ${sheetHead(ex ? ex.name : 'Übung', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <p class="hint">${esc(ex ? ex.m.map(muscleName).join(', ') : '')} · ${kindLabel[ex ? ex.kind : 'weight']}</p>
      ${ex && ex.kind !== 'cardio' ? `
        <label class="lbl">Sätze</label>
        <div class="stepper big" data-k="sets"><button data-d="-1">−</button><b>${e.sets}</b><button data-d="1">+</button></div>` : ''}
      ${ex && (ex.kind === 'weight' || ex.kind === 'reps') ? `
        <label class="lbl">Wiederholungen (von – bis)</label>
        <div class="row2">${numField('pe-rmin', e.repsMin, { decimal: false, unit: 'von' })}${numField('pe-rmax', e.repsMax, { decimal: false, unit: 'bis' })}</div>` : ''}
      ${ex && ex.kind === 'weight' ? `<label class="lbl">Zielgewicht <small>(optional, sonst schlägt die App vor)</small></label>${numField('pe-kg', e.kg != null ? Math.round(toW(e.kg) * 10) / 10 : e.kg, { unit: wU() })}` : ''}
      ${ex && ex.kind === 'time' ? `<label class="lbl">Dauer pro Satz</label>${numField('pe-sec', e.sec, { decimal: false, unit: 's' })}` : ''}
      ${ex && ex.kind === 'cardio' ? `<label class="lbl">Dauer</label>${numField('pe-min', e.min, { decimal: false, unit: 'min' })}` : ''}
      ${ex && ex.kind !== 'cardio' ? `<label class="lbl">Pause zwischen den Sätzen</label>${segmented('rest', restOpts.map(([v, l]) => [v, l]), restOpts.some(r => r[0] === e.rest) ? e.rest : 90)}` : ''}
      <label class="lbl">Notiz <small>(optional)</small></label>
      <input id="pe-note" class="input" value="${esc(e.note || '')}" placeholder="z. B. Sitzposition 4">
      <div class="action-row three">
        <button class="btn tonal sm" data-s="up" ${i === 0 ? 'disabled' : ''}>${icon('chevronLeft')}Früher</button>
        <button class="btn tonal sm" data-s="down" ${i === day.exercises.length - 1 ? 'disabled' : ''}>Später${icon('chevronRight')}</button>
        <button class="btn tonal sm" data-s="swap">${icon('swap')}Tauschen</button>
      </div>
      <button class="btn ghost" data-s="info">${icon('stats')}Verlauf dieser Übung</button>
      <button class="btn ghost danger" data-s="del">${icon('trash')}Aus dem Plan entfernen</button>
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('segchange', ev => { if (ev.detail.name === 'rest') e.rest = Number(ev.detail.value); });
      root.querySelectorAll('.stepper[data-k] button').forEach(b => b.addEventListener('click', () => {
        e.sets = Math.max(1, Math.min(10, e.sets + Number(b.dataset.d)));
        b.parentElement.querySelector('b').textContent = e.sets;
      }));
      const read = () => {
        const n = id => { const el = root.querySelector(id); if (!el) return undefined; const v = parseNum(el.value); return isNaN(v) ? null : v; };
        const rmin = n('#pe-rmin'), rmax = n('#pe-rmax'), kg = n('#pe-kg'), sec = n('#pe-sec'), min = n('#pe-min');
        if (rmin !== undefined) { e.repsMin = rmin || 1; e.repsMax = Math.max(e.repsMin, rmax || e.repsMin); }
        if (kg !== undefined) e.kg = kg == null ? null : Math.round(fromW(kg) * 100) / 100;
        if (sec !== undefined) e.sec = sec || 30;
        if (min !== undefined) e.min = min || 20;
        e.note = root.querySelector('#pe-note').value.trim();
      };
      root.addEventListener('click', async ev => {
        if (ev.target.closest('[data-act="x"]')) {
          ev.stopPropagation(); read();
          updatePlan(planId, p => { p.planDays.find(x => x.id === dayId).exercises[i] = e; });
          closeSheet(entry); toast('Gespeichert');
          return;
        }
        const s = ev.target.closest('[data-s]');
        if (!s) return;
        const k = s.dataset.s;
        if (k === 'up' || k === 'down') {
          read();
          updatePlan(planId, p => {
            const list = p.planDays.find(x => x.id === dayId).exercises;
            list[i] = e;
            const j = k === 'up' ? i - 1 : i + 1;
            [list[i], list[j]] = [list[j], list[i]];
          });
          closeSheet(entry);
        } else if (k === 'del') {
          updatePlan(planId, p => { p.planDays.find(x => x.id === dayId).exercises.splice(i, 1); });
          closeSheet(entry); toast('Entfernt', { icon: 'trash' });
        } else if (k === 'swap') {
          closeSheet(entry);
          const eq = equipmentFor(plan.location, plan.equipment);
          setTimeout(() => exercisePicker({
            title: 'Übung tauschen', equipment: eq,
            suggestions: alternatives(e.exId, { equipment: eq, custom: d.customExercises, exclude: day.exercises.map(x => x.exId) }).slice(0, 8),
            onPick: nx => {
              updatePlan(planId, p => {
                const old = p.planDays.find(x => x.id === dayId).exercises[i];
                const fresh = planParams(p.goal || 'muscle', p.level || 2, nx);
                // Sätze, Pause und Wiederholungen behalten, wenn die Art gleich bleibt
                p.planDays.find(x => x.id === dayId).exercises[i] = nx.kind === ex.kind ? { ...old, exId: nx.id, kg: null } : fresh;
              });
              toast(`Getauscht: ${nx.name}`);
            },
          }), 250);
        } else if (k === 'info') {
          closeSheet(entry);
          nav.push('exercise', { id: e.exId });
        }
      });
    },
  });
}

/* ---------- Übungsauswahl: Kategorie → Grundübung → Variante ---------- */

const eqName = x => (EQUIPMENT.find(q => q.id === x) || { name: x === 'machine' ? 'Gerät' : x === 'cable' ? 'Kabelzug' : x }).name;
const eqText = e => e.eq.length ? e.eq.map(eqName).join(', ') : 'ohne Geräte';
const lvlText = l => l >= 3 ? 'Profi' : l === 2 ? 'Fortgeschritten' : '';

export function exercisePicker({ title = 'Übung wählen', equipment = null, suggestions = [], onPick }) {
  const d = store.get();
  let cat = 'all', query = '', onlyAvail = !!equipment, base = null;
  const avail = e => !onlyAvail || !equipment || e.custom || isAvailable(e, equipment);
  const row = (e, label, sub) => `<button class="pick-ex" data-ex="${e.id}"><span class="pe-txt"><strong>${esc(label || e.name)}</strong><small>${esc(sub || eqText(e))}${lvlText(e.lvl) ? ' · ' + lvlText(e.lvl) : ''}</small></span></button>`;
  const list = () => {
    const q = normalizeName(query);
    const all = allExercises(store.get().customExercises).filter(avail);
    // Suche: flach über alle Varianten
    if (q) {
      const hits = all.filter(e => normalizeName(e.name).includes(q) || (e.base && normalizeName(baseOf(e).name).includes(q)));
      return hits.length ? hits.sort((a, b) => a.name.localeCompare(b.name, 'de')).map(e => row(e)).join('') : '<p class="hint pad">Keine passende Übung. Leg unten eine eigene an.</p>';
    }
    // Varianten einer Grundübung
    if (base) {
      const b = BASES.find(x => x.id === base);
      const vars = all.filter(e => e.base === base);
      return `<button class="pick-back" data-back>${icon('chevronLeft')}${esc(cat === 'all' ? 'Alle Übungen' : CATEGORIES.find(c => c.id === cat).name)}</button>
        <div class="pick-base-head"><strong>${esc(b.name)}</strong><small>${esc(musclesOf(b.m).map(muscleName).join(', '))}</small></div>
        <p class="lbl">Variante wählen</p>
        ${vars.map(e => row(e, e.variant, musclesOf(e.m).map(muscleName).join(', '))).join('')}`;
    }
    const sug = cat === 'all' ? suggestions.filter(avail) : [];
    let out = sug.length ? `<p class="lbl">Passende Alternativen</p>${sug.map(e => row(e)).join('')}<p class="lbl">Alle Übungen</p>` : '';
    if (cat === 'custom') {
      const cust = all.filter(e => e.custom);
      return cust.length ? cust.map(e => row(e)).join('') : '<p class="hint pad">Noch keine eigenen Übungen.</p>';
    }
    const bases = BASES.filter(b => cat === 'all' || b.cat === cat)
      .map(b => ({ b, vars: all.filter(e => e.base === b.id) })).filter(x => x.vars.length)
      .sort((x, y) => x.b.name.localeCompare(y.b.name, 'de'));
    out += bases.map(({ b, vars }) => vars.length === 1
      ? row(vars[0], b.name)
      : `<button class="pick-ex pick-base" data-base="${b.id}"><span class="pe-txt"><strong>${esc(b.name)}</strong><small>${esc(musclesOf(b.m).map(muscleName).join(', '))} · ${vars.length} Varianten</small></span>${icon('chevronRight')}</button>`).join('');
    if (cat === 'all') out += all.filter(e => e.custom).map(e => row(e)).join('');
    return out || '<p class="hint pad">Keine passende Übung. Leg unten eine eigene an.</p>';
  };
  const hasCustom = (d.customExercises || []).length > 0;
  const cats = [['all', 'Alle'], ...CATEGORIES.map(c => [c.id, c.name]), ...(hasCustom ? [['custom', 'Eigene']] : [])];
  openSheet(`
    ${sheetHead(title, { cancel: 'Abbrechen' })}
    <div class="form">
      <div class="search">${icon('search')}<input class="input" id="ex-q" placeholder="Übung suchen" autocomplete="off"></div>
      <div class="chips hscroll-chips" data-noswipe>${cats.map(([id, n]) => `<button class="chip ${id === cat ? 'on' : ''}" data-c="${id}">${esc(n)}</button>`).join('')}</div>
      ${equipment ? `<label class="check-row"><input type="checkbox" id="ex-avail" checked> Nur Übungen mit meinen Geräten</label>` : ''}
      <div id="ex-list" class="ex-list">${list()}</div>
      <button class="btn tonal" data-s="custom">${icon('plus')}Eigene Übung anlegen</button>
    </div>`, {
    tall: true,
    onMount(root, entry) {
      const box = root.querySelector('#ex-list');
      const redraw = () => { box.innerHTML = list(); };
      root.querySelector('#ex-q').addEventListener('input', ev => { query = ev.target.value; redraw(); });
      const av = root.querySelector('#ex-avail');
      if (av) av.addEventListener('change', () => { onlyAvail = av.checked; redraw(); });
      root.addEventListener('click', ev => {
        const c = ev.target.closest('[data-c]');
        if (c) { cat = c.dataset.c; base = null; root.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === c)); redraw(); return; }
        const b = ev.target.closest('[data-base]');
        if (b) { base = b.dataset.base; redraw(); box.closest('.sheet-body, .sheet')?.scrollTo?.({ top: 0 }); return; }
        if (ev.target.closest('[data-back]')) { base = null; redraw(); return; }
        const p = ev.target.closest('[data-ex]');
        if (p) { closeSheet(entry); onPick(exerciseById(p.dataset.ex, store.get().customExercises)); return; }
        if (ev.target.closest('[data-s="custom"]')) {
          closeSheet(entry);
          setTimeout(() => customExerciseSheet(query, ex => onPick(ex)), 250);
        }
      });
    },
  });
}

function customExerciseSheet(name = '', onSaved) {
  let kind = 'weight';
  const sel = new Set();
  openSheet(`
    ${sheetHead('Eigene Übung', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl" for="ce-name">Name</label>
      <input id="ce-name" class="input" value="${esc(name)}" placeholder="z. B. Landmine Press">
      <label class="lbl">Was wird eingetragen?</label>
      ${segmented('kind', [['weight', 'Gewicht'], ['reps', 'Wdh.'], ['time', 'Zeit'], ['cardio', 'Ausdauer']], kind)}
      <label class="lbl">Muskelgruppen</label>
      <div class="chips">${MUSCLES.map(m => `<button class="chip" data-mu="${m.id}">${esc(m.name)}</button>`).join('')}</div>
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('segchange', ev => { if (ev.detail.name === 'kind') kind = ev.detail.value; });
      root.addEventListener('click', ev => {
        const mu = ev.target.closest('[data-mu]');
        if (mu) { sel.has(mu.dataset.mu) ? sel.delete(mu.dataset.mu) : sel.add(mu.dataset.mu); mu.classList.toggle('on'); return; }
        if (!ev.target.closest('[data-act="x"]')) return;
        ev.stopPropagation();
        const nm = root.querySelector('#ce-name').value.trim();
        if (!nm) { toast('Bitte einen Namen eingeben', { icon: 'info' }); return; }
        if (!sel.size) { toast('Bitte mindestens eine Muskelgruppe wählen', { icon: 'info' }); return; }
        const ex = { id: 'cx-' + uid(), name: nm, pattern: kind === 'cardio' ? 'cardio' : 'custom', m: [...sel], s: [], eq: [], kind, lvl: 1, c: true, custom: true };
        store.update(d => d.customExercises.push(ex));
        closeSheet(entry);
        toast(`${nm} angelegt`);
        if (onSaved) setTimeout(() => onSaved(ex), 250);
      });
    },
  });
}

/* ---------- Plan-Generator ---------- */

export function generatorSheet() {
  const o = { goal: 'muscle', days: 3, level: 1, location: 'gym', equipment: ['dumbbell'] };
  const eqChips = () => EQUIPMENT.map(e => `<button class="chip ${o.equipment.includes(e.id) ? 'on' : ''}" data-eq="${e.id}">${esc(e.name)}</button>`).join('');
  openSheet(`
    ${sheetHead('Plan erstellen', { action: 'x', actionLabel: 'Erstellen' })}
    <div class="form">
      <label class="lbl">Dein Ziel</label>
      <div class="goal-pick">${Object.entries(PLAN_GOALS).map(([k, v]) => `<button class="gp ${k === o.goal ? 'on' : ''}" data-goal="${k}">${icon({ muscle: 'muscle', strength: 'weight', fatloss: 'flame', fitness: 'heart' }[k])}<span>${v}</span></button>`).join('')}</div>
      <label class="lbl">Trainingstage pro Woche</label>
      <div class="chips days-chips">${[2, 3, 4, 5, 6].map(n => `<button class="chip ${n === o.days ? 'on' : ''}" data-days="${n}">${n}</button>`).join('')}</div>
      <p class="hint" id="split-hint"></p>
      <label class="lbl">Erfahrung</label>
      ${segmented('level', Object.entries(LEVELS), o.level)}
      <label class="lbl">Wo trainierst du?</label>
      ${segmented('location', [['gym', 'Fitnessstudio'], ['home', 'Zuhause']], o.location)}
      <div id="eq-box" hidden><label class="lbl">Welche Geräte hast du zuhause?</label><div class="chips" id="eq-chips">${eqChips()}</div>
        <p class="hint">Ohne Auswahl gibt es nur Übungen mit dem eigenen Körpergewicht.</p></div>
      <label class="lbl" for="g-name">Name <small>(optional)</small></label>
      <input id="g-name" class="input" placeholder="z. B. Winterplan">
      <div class="note">${icon('info')}<span>Der Plan entsteht nach festen Trainingsregeln, ganz ohne Internet. Danach kannst du jede Übung tauschen, entfernen oder anpassen.</span></div>
    </div>`, {
    onMount(root, entry) {
      const hint = () => {
        const t = { 2: '2 Ganzkörper-Tage (A/B)', 3: '3 Ganzkörper-Tage (A/B/C)', 4: 'Oberkörper/Unterkörper, je 2-mal', 5: 'Push, Pull, Beine + Oberkörper/Unterkörper', 6: 'Push, Pull, Beine, je 2-mal' };
        root.querySelector('#split-hint').textContent = `Aufteilung: ${t[o.days]}`;
      };
      hint();
      root.addEventListener('segchange', ev => {
        if (ev.detail.name === 'level') o.level = Number(ev.detail.value);
        if (ev.detail.name === 'location') { o.location = ev.detail.value; root.querySelector('#eq-box').hidden = o.location !== 'home'; }
      });
      root.addEventListener('click', ev => {
        const g = ev.target.closest('[data-goal]');
        if (g) { o.goal = g.dataset.goal; root.querySelectorAll('[data-goal]').forEach(x => x.classList.toggle('on', x === g)); return; }
        const dd = ev.target.closest('[data-days]');
        if (dd) { o.days = Number(dd.dataset.days); root.querySelectorAll('[data-days]').forEach(x => x.classList.toggle('on', x === dd)); hint(); return; }
        const eq = ev.target.closest('[data-eq]');
        if (eq) { const id = eq.dataset.eq; o.equipment = o.equipment.includes(id) ? o.equipment.filter(x => x !== id) : [...o.equipment, id]; eq.classList.toggle('on'); return; }
        if (!ev.target.closest('[data-act="x"]')) return;
        ev.stopPropagation();
        const plan = { id: uid(), createdAt: Date.now(), ...generatePlan({ ...o, name: root.querySelector('#g-name').value.trim() }) };
        store.update(d => { d.plans.push(plan); d.activePlan = plan.id; });
        closeSheet(entry);
        toast('Plan erstellt');
        nav.push('plan', { id: plan.id });
      });
    },
  });
}

function choosePlanSheet() {
  const d = store.get();
  openSheet(`
    ${sheetHead('Plan wählen', { cancel: 'Schließen' })}
    <div class="picks">${d.plans.map(p => `<button class="pick ${p.id === d.activePlan ? 'on' : ''}" data-id="${p.id}">
      <span class="pick-txt"><strong>${esc(p.name)}</strong><small>${esc(p.desc || '')} · ${p.planDays.length} Tage</small></span>
      <span class="pick-check">${icon('check')}</span></button>`).join('')}</div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-id]');
        if (!b) return;
        store.update(dd => { dd.activePlan = b.dataset.id; });
        closeSheet(entry);
      });
    },
  });
}

function textSheet(title, value, onSave) {
  openSheet(`${sheetHead(title, { action: 'x', actionLabel: 'Sichern' })}<div class="form"><input id="ts-v" class="input" value="${esc(value)}"></div>`, {
    onMount(root, entry) {
      const i = root.querySelector('#ts-v');
      setTimeout(() => i.focus(), 350);
      root.addEventListener('click', e => {
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const v = i.value.trim();
        if (!v) return;
        onSave(v); closeSheet(entry);
      });
    },
  });
}

function menuSheet(title, items) {
  openSheet(`${sheetHead(title, { cancel: 'Schließen' })}<div class="menu-list">${items.map((it, i) => `<button class="g-row link-row ${it.danger ? 'danger' : ''}" data-i="${i}"><span class="g-lbl">${icon(it.icon)}${esc(it.label)}</span></button>`).join('')}</div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        closeSheet(entry);
        setTimeout(() => items[Number(b.dataset.i)].run(), 220);
      });
    },
  });
}

/* ---------- Übung: Verlauf & Rekorde ---------- */

VIEWS.exercise = {
  render({ id }) {
    const d = store.get();
    const ex = exerciseById(id, d.customExercises);
    if (!ex) return `<header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header><p class="hint">Übung nicht gefunden.</p>`;
    const hist = exerciseHistory(id, d.workouts);
    const b = exerciseBests(id, d.workouts);
    const base = baseOf(ex);
    const stOnly = ex.kind === 'weight' && !b.maxKg && b.maxStufe > 0;
    const val = h => ex.kind === 'weight' ? (stOnly ? h.maxStufe : toW(h.e1rm)) : ex.kind === 'reps' ? h.maxReps : ex.kind === 'time' ? h.maxSec : (h.maxKm ? toDist(h.maxKm) : h.maxMin);
    const unit = ex.kind === 'weight' ? (stOnly ? 'Stufe' : wU()) : ex.kind === 'reps' ? 'Wdh.' : ex.kind === 'time' ? 's' : (b.maxKm ? distU() : 'min');
    const chartLabel = ex.kind === 'weight' ? (stOnly ? 'Höchste Stufe' : 'Geschätztes Maximum (1 Wdh.)') : ex.kind === 'reps' ? 'Meiste Wiederholungen' : ex.kind === 'time' ? 'Längste Zeit' : 'Strecke / Dauer';
    const kpi = (ic, v, l) => `<div class="kpi"><span class="kpi-ic">${icon(ic)}</span><strong>${v}</strong><small>${l}</small></div>`;
    const wv = kg => `${fmtW(kg, 2, false)} <em>${wU()}</em>`;
    const siblings = base && base.variants.length > 1 ? base.variants.filter(v => v.id !== ex.id) : [];
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header>
    <header class="page-head"><div><p class="eyebrow">${esc(musclesOf(ex.m).map(muscleName).join(' · '))}</p><h1 class="${ex.name.length > 18 ? 'long' : ''}">${esc(ex.name)}</h1></div></header>
    ${hasFigure(ex) || base ? `<section class="card ex-how" data-figs>
      ${figureBlock(ex)}
      ${base ? `<p class="lbl">So geht’s</p><ol class="steps">${base.desc.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    </section>` : ''}
    ${siblings.length ? `<section><div class="sec-head"><h2>Andere Varianten</h2></div><div class="chips wrap">${siblings.map(v => `<button class="chip" data-act="openExercise" data-id="${v.id}">${esc(v.label)}</button>`).join('')}</div></section>` : ''}
    ${b.sessions ? `
    <div class="kpis">
      ${ex.kind === 'weight' && b.maxKg ? kpi('trophy', wv(b.maxKg), `Höchstes Gewicht (× ${b.maxKgReps})`) + kpi('bolt', wv(b.e1rm), 'Geschätztes Maximum') + kpi('weight', `${fmtNum(toW(b.maxVolume))} <em>${wU()}</em>`, 'Meiste Last in einem Training') : ''}
      ${ex.kind === 'weight' && b.maxStufe ? kpi('trophy', `Stufe ${fmtDec(b.maxStufe, 1)}`, `Höchste Stufe (× ${b.maxStufeReps})`) : ''}
      ${ex.kind === 'reps' ? kpi('trophy', `${b.maxReps}`, 'Meiste Wdh. in einem Satz') + (b.maxKg ? kpi('weight', wv(b.maxKg), 'Zusatzgewicht') : '') : ''}
      ${ex.kind === 'time' ? kpi('trophy', fmtSec(b.maxSec), 'Längste Zeit') : ''}
      ${ex.kind === 'cardio' ? kpi('route', `${fmtDist(b.maxKm, 2, false)} <em>${distU()}</em>`, 'Längste Strecke') + kpi('clock', `${fmtNum(b.maxMin)} <em>min</em>`, 'Längste Dauer') + (b.maxCardioStufe ? kpi('bolt', `Stufe ${fmtDec(b.maxCardioStufe, 1)}`, 'Höchste Stufe') : '') : ''}
      ${kpi('calendar', fmtNum(b.sessions), b.sessions === 1 ? 'Training' : 'Trainings')}
    </div>
    ${hist.length > 1 ? `<section class="card"><div class="card-head"><h3>${chartLabel}</h3></div>${lineChart(hist.map(h => ({ x: h.date, y: val(h) })), { unit, decimals: 1 })}</section>` : ''}
    <section>
      <div class="sec-head"><h2>Alle Einheiten</h2></div>
      <div class="card list-card">${hist.slice().reverse().map(h => `<button class="hist-row" data-act="openWorkoutDetail" data-id="${h.workoutId}">
        <span class="hr-date">${fmtDate(h.date, { weekday: true })}</span>
        <span class="hr-sets">${h.sets.map(s => esc(setText(s, ex, h.stufe))).join(' · ')}</span></button>`).join('')}</div>
    </section>` : emptyState('stats', 'Noch keine Einheiten', 'Sobald du diese Übung in einem Training einträgst, siehst du hier Verlauf und Rekorde.')}
    <p class="hint center">${kindLabel[ex.kind]} · ${esc(eqText(ex))}</p>`;
  },
  mount(root) { mountFigures(root); },
};

/** Ein Satz als Text. stufe: Eintrag in Stufen; short: ohne Einheit und Satzart (für enge Spalten) */
export function setText(s, ex, stufe = false, { short = false } = {}) {
  const tp = !short && s.t && SET_TYPES[s.t] ? `${SET_TYPES[s.t].name}: ` : '';
  if (ex.kind === 'time') return tp + fmtSec(s.sec);
  if (ex.kind === 'cardio') return [s.min ? `${fmtNum(s.min)} min` : '', s.km ? fmtDist(s.km, 2, !short) : '', s.stufe ? `Stufe ${fmtDec(s.stufe, 1)}` : '', short ? '' : pace(s.min, s.km) || ''].filter(Boolean).join(' · ');
  if (ex.kind === 'reps') return `${tp}${s.reps || 0}${s.kg ? ` (+${fmtW(s.kg, 2, !short)})` : ''}`;
  if (stufe) return `${tp}${short ? 'St. ' : 'Stufe '}${fmtDec(s.kg || 0, 1)} × ${s.reps || 0}`;
  return `${tp}${fmtW(s.kg || 0, 2, !short)} × ${s.reps || 0}`;
}

/* ---------- Training im Verlauf ---------- */

VIEWS.workoutDetail = {
  render({ id }) {
    const d = store.get();
    const w = d.workouts.find(x => x.id === id);
    if (!w) return `<header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header><p class="hint">Training nicht gefunden.</p>`;
    const s = workoutStats(w);
    const prs = newRecords(w, d.workouts, d.customExercises);
    const kcal = workoutKcal(w, weightOn(d.weights, dayKey(w.start)), d.customExercises);
    const kpi = (ic, v, l) => `<div class="kpi"><span class="kpi-ic">${icon(ic)}</span><strong>${v}</strong><small>${l}</small></div>`;
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button>
      <button class="round sm" data-act="workoutMenu" data-id="${w.id}" aria-label="Optionen">${icon('more')}</button></header>
    <header class="page-head"><div><p class="eyebrow">${fmtDate(w.start, { weekday: true, long: true })}</p><h1 class="${(w.name || '').length > 18 ? 'long' : ''}">${esc(w.name || 'Training')}</h1></div></header>
    <div class="kpis">
      ${kpi('clock', fmtDuration(s.sec), 'Dauer')}
      ${s.volume ? kpi('weight', `${fmtNum(toW(s.volume))} <em>${wU()}</em>`, 'Bewegte Last') : kpi('layers', fmtNum(s.sets), 'Sätze')}
      ${s.km ? kpi('route', `${fmtDist(s.km, 2, false)} <em>${distU()}</em>`, 'Strecke') : kpi('dumbbell', fmtNum(s.exercises), 'Übungen')}
      ${kpi('flame', `≈ ${fmtNum(kcal)} <em>kcal</em>`, 'Verbrannt (geschätzt)')}
    </div>
    ${prs.length ? `<section class="card pr-card">${prs.map(r => `<div class="pr-line">${icon('trophy')}<span><strong>${esc(r.name)}</strong><small>${esc(r.label)}: ${esc(r.value)}</small></span></div>`).join('')}</section>` : ''}
    ${w.entries.filter(e => e.sets.some(x => x.done)).map(e => {
      const ex = exerciseById(e.exId, d.customExercises) || { name: 'Übung', kind: 'weight', m: [] };
      return `<section class="card wd-ex">
        <button class="wd-ex-head" data-act="openExercise" data-id="${e.exId}"><strong>${esc(ex.name)}</strong>${icon('chevronRight')}</button>
        <ol class="set-list">${e.sets.filter(x => x.done).map(x => `<li class="${x.t ? 'st-' + x.t : ''}">${esc(setText(x, ex, isStufe(e)))}</li>`).join('')}</ol>
      </section>`;
    }).join('')}
    ${w.note ? `<section class="card"><p>${esc(w.note)}</p></section>` : ''}`;
  },
};

/* ---------- Alle Trainings / Rekorde ---------- */

VIEWS.history = {
  render() {
    const d = store.get();
    const list = d.workouts.slice().sort((a, b) => b.start - a.start);
    let lastMonth = '';
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Training</button></header>
    <header class="page-head"><div><p class="eyebrow">${plural(list.length, 'Training', 'Trainings')}</p><h1>Verlauf</h1></div></header>
    ${list.map(w => {
      const m = fmtDate(w.start, { long: true }).replace(/^\d+\. /, '');
      const head = m !== lastMonth ? `<h2 class="group-title">${m}</h2>` : '';
      lastMonth = m;
      return `${head}<div class="card list-card single">${workoutRow(w, d)}</div>`;
    }).join('')}`;
  },
};

VIEWS.records = {
  render() {
    const d = store.get();
    const recs = allRecords(d.workouts, d.customExercises);
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header>
    <header class="page-head"><div><p class="eyebrow">Persönliche Bestwerte</p><h1>Rekorde</h1></div></header>
    ${recs.length ? `<section class="card list-card">${recs.map(r => `<button class="rec-row" data-act="openExercise" data-id="${r.exId}">
      <span class="rec-ic">${icon('trophy')}</span>
      <span class="rec-txt"><strong>${esc(r.name)}</strong><small>${esc(r.sub || '')}</small></span>
      <span class="rec-val">${esc(r.main)}</span></button>`).join('')}</section>`
      : emptyState('trophy', 'Noch keine Rekorde', 'Trainiere eine Übung mindestens zweimal. Wenn du dich steigerst, erkennt Giggness deinen Rekord automatisch.')}`;
  },
};

/* ---------- Aktionen ---------- */

Object.assign(A, {
  newPlan: () => generatorSheet(),
  openPlan: el => nav.push('plan', { id: el.dataset.id }),
  choosePlan: () => choosePlanSheet(),
  activatePlan: el => { store.update(d => { d.activePlan = el.dataset.id; }); toast('Aktiver Plan'); },
  logActivity: () => activitySheet(),
  openRecords: () => nav.push('records'),
  openHistory: () => nav.push('history'),
  openExercise: el => nav.push('exercise', { id: el.dataset.id }),
  openWorkoutDetail: el => nav.push('workoutDetail', { id: el.dataset.id }),
  goStatsMuscles: () => { nav.tab('progress'); },
  editPlanEntry: el => planEntrySheet(el.dataset.plan, el.dataset.day, Number(el.dataset.i)),
  addPlanExercise: el => {
    const plan = getPlan(el.dataset.plan);
    const day = plan.planDays.find(x => x.id === el.dataset.day);
    exercisePicker({
      title: 'Übung hinzufügen', equipment: equipmentFor(plan.location, plan.equipment),
      onPick: ex => {
        updatePlan(plan.id, p => p.planDays.find(x => x.id === day.id).exercises.push(planParams(p.goal || 'muscle', p.level || 2, ex)));
        toast(`${ex.name} hinzugefügt`);
      },
    });
  },
  addPlanDay: el => updatePlan(el.dataset.id, p => p.planDays.push({ id: 'd' + uid(), name: `Tag ${p.planDays.length + 1}`, exercises: [] })),
  renameDay: el => {
    const day = getPlan(el.dataset.plan).planDays.find(x => x.id === el.dataset.day);
    textSheet('Tag umbenennen', day.name, v => updatePlan(el.dataset.plan, p => { p.planDays.find(x => x.id === day.id).name = v; }));
  },
  dayMenu: el => {
    const { plan: pid, day: did } = el.dataset;
    menuSheet('Trainingstag', [
      { icon: 'edit', label: 'Umbenennen', run: () => A.renameDay(el) },
      { icon: 'copy', label: 'Tag duplizieren', run: () => updatePlan(pid, p => { const src = p.planDays.find(x => x.id === did); p.planDays.push({ ...JSON.parse(JSON.stringify(src)), id: 'd' + uid(), name: src.name + ' (Kopie)' }); }) },
      { icon: 'trash', label: 'Tag löschen', danger: true, run: async () => { if (await confirmDialog({ title: 'Tag löschen?', ok: 'Löschen', danger: true })) updatePlan(pid, p => { p.planDays = p.planDays.filter(x => x.id !== did); }); } },
    ]);
  },
  planMenu: el => {
    const id = el.dataset.id;
    const plan = getPlan(id);
    menuSheet(plan.name, [
      { icon: 'edit', label: 'Plan umbenennen', run: () => textSheet('Plan umbenennen', plan.name, v => updatePlan(id, p => { p.name = v; })) },
      { icon: 'copy', label: 'Plan duplizieren', run: () => { const copy = { ...JSON.parse(JSON.stringify(plan)), id: uid(), name: plan.name + ' (Kopie)', createdAt: Date.now() }; store.update(d => d.plans.push(copy)); toast('Kopie erstellt'); } },
      { icon: 'trash', label: 'Plan löschen', danger: true, run: async () => {
        if (!(await confirmDialog({ title: 'Plan löschen?', text: 'Deine gespeicherten Trainings bleiben erhalten.', ok: 'Löschen', danger: true }))) return;
        store.update(d => { d.plans = d.plans.filter(p => p.id !== id); if (d.activePlan === id) d.activePlan = d.plans[0] ? d.plans[0].id : null; });
        nav.back();
      } },
    ]);
  },
  workoutMenu: el => {
    const id = el.dataset.id;
    menuSheet('Training', [
      { icon: 'edit', label: 'Training bearbeiten', run: () => editWorkout(id) },
      { icon: 'trash', label: 'Training löschen', danger: true, run: async () => {
        if (!(await confirmDialog({ title: 'Training löschen?', text: 'Das kann nicht rückgängig gemacht werden.', ok: 'Löschen', danger: true }))) return;
        store.remove('workouts', id);
        nav.back();
        toast('Gelöscht', { icon: 'trash' });
      } },
    ]);
  },
});

export { dayKey };
