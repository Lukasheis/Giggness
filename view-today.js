// view-today.js – Startseite „Heute“
import * as store from './store.js';
import {
  greeting, fmtDate, fmtNum, fmtDec, fmtClock, dayKey, WEEKDAYS, WEEKDAYS_SHORT, MONTHS, quoteOfDay, backupDue, pendingChanges, APP_VERSION,
  energy, latestWeight, sumNutrients, weekStreak, startOfWeek, addDays, goalCurrent, goalProgress, goalTitle, reviewWeekFor, isoWeek,
  exerciseById, keyToTs, fmtW, wU, goalUnit, burnedOn,
} from './core.js';
import { icon } from './icons.js';
import { esc, A, moreBtn, progressBar } from './ui.js';
import { ring } from './charts.js';
import { VIEWS, nav } from './nav.js';
import { profileSheet, goalSheet } from './sheets.js';
import { weightSheet } from './body.js';
import { startWorkout, openWorkout } from './workout.js';
import { nextPlanDay } from './view-train.js';

VIEWS.today = {
  render() {
    const d = store.get();
    const now = Date.now();
    const today = new Date(now);
    const key = dayKey(now);
    const w = latestWeight(d.weights);
    const en = w ? energy(d.profile, w.kg, now) : null;
    const burned = burnedOn(d, key);
    const baseTarget = d.profile.kcalOverride || (en && en.target) || null;
    const target = baseTarget && d.settings.addTrainingKcal ? baseTarget + burned : baseTarget;
    const eaten = sumNutrients(d.foodLog.filter(e => e.date === key));
    const ws = weekStreak(d.workouts, d.settings.weeklyGoal || 3, now);
    const monday = new Date(startOfWeek(now));
    const trained = new Set(d.workouts.map(x => dayKey(x.start)));
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(monday, i);
      const k = dayKey(day.getTime());
      return { day, done: trained.has(k), isToday: k === key, future: day.getTime() > now };
    });
    const plan = d.plans.find(p => p.id === d.activePlan);
    const next = plan ? nextPlanDay(plan, d.workouts) : null;
    const trainedToday = trained.has(key);
    const goals = d.goals.filter(g => !g.doneAt).slice(0, 3);
    const reviewWeek = reviewWeekFor(now);
    const a = d.activeWorkout;
    const profileMissing = !d.profile.birth || !d.profile.height || !w;
    const name = d.profile.name ? `, ${esc(d.profile.name)}` : '';

    return `
    <header class="page-head">
      <div><p class="eyebrow">${WEEKDAYS[today.getDay()]}, ${today.getDate()}. ${MONTHS[today.getMonth()]}</p>
      <h1>${greeting(now)}${name}</h1></div>
      ${moreBtn()}
    </header>

    ${changesCard(d.settings)}

    ${backupDue(d.settings, store.hasContent(), now) ? `
      <button class="banner warn" data-act="goBackup">${icon('shield')}<span><strong>Zeit für ein Backup</strong><small>${d.settings.lastBackup ? 'Letztes Backup am ' + fmtDate(d.settings.lastBackup) : 'Du hast noch kein Backup erstellt'}</small></span>${icon('chevronRight')}</button>` : ''}

    ${a ? `<button class="banner live" data-act="openWorkout">
        <span class="pulse"></span><span><strong>Training läuft</strong><small>${esc(a.name)}</small></span>
        <span class="live-clock" data-live-clock>${a.start ? fmtClock((now - a.start) / 1000) : 'bereit'}</span></button>` : ''}

    <section class="motto">
      <div class="motto-blobs"><i></i><i></i></div>
      <span class="motto-lbl">${icon('sparkle')}Dein Satz für heute</span>
      <p>${esc(quoteOfDay(key))}</p>
    </section>

    ${reviewWeek != null && d.workouts.length ? `
      <button class="card review-teaser" data-act="openReview" data-week="${reviewWeek}">
        <span class="rt-ic">${icon('calendar')}</span>
        <span><small>KW ${isoWeek(reviewWeek)}</small><strong>Dein Wochenrückblick</strong></span>${icon('chevronRight')}
      </button>` : ''}

    ${profileMissing ? `
      <section class="card soft-empty setup-card">
        <div class="setup-ic">${icon('bolt')}</div>
        <h3>Kalorienbedarf berechnen</h3>
        <p>Trag Größe, Geburtsdatum, Gewicht und Aktivität ein. Dann berechnet Giggness deinen Grundumsatz und dein Tagesziel.</p>
        <button class="btn primary" data-act="openProfile">${icon('edit')}Profil einrichten</button>
      </section>` : ''}

    <section class="card kcal-card" data-act="goFood">
      ${ring(target ? eaten.kcal / target : 0, { size: 112, stroke: 11, label: fmtNum(eaten.kcal), sub: target ? `von ${fmtNum(target)}` : 'kcal', over: target && eaten.kcal > target * 1.05 })}
      <div class="kcal-info">
        <h3>Ernährung heute</h3>
        <p>${target ? (eaten.kcal <= target ? `Noch <b>${fmtNum(target - eaten.kcal)}</b> kcal übrig` : `<b>${fmtNum(eaten.kcal - target)}</b> kcal über dem Ziel`) : 'Kalorien heute'}</p>
        ${macroMini(eaten, en)}
        ${burned ? `<p class="burn-line">${icon('flame')}<span>≈ ${fmtNum(burned)} kcal Training${d.settings.addTrainingKcal && baseTarget ? ' · im Ziel' : ''}</span></p>` : ''}
      </div>
    </section>

    <section class="card train-card">
      <div class="card-head"><h3>Training</h3><small>${ws.thisWeek} von ${ws.goal} diese Woche</small></div>
      <div class="week">${week.map(x => `<span class="wd ${x.done ? 'read' : ''} ${x.isToday ? 'today' : ''} ${x.future ? 'future' : ''}"><i>${x.done ? icon('check') : ''}</i>${WEEKDAYS_SHORT[x.day.getDay()]}</span>`).join('')}</div>
      <div class="streak ${ws.current ? 'on' : ''}">${icon('flame')}<strong>${ws.current}</strong><span>${ws.current === 1 ? 'Woche' : 'Wochen'} in Folge mit ${ws.goal}+ Trainings</span></div>
      ${a ? '' : next ? `
        <div class="next-day">
          <div><small>${trainedToday ? 'Nächstes Mal' : 'Heute dran'} · ${esc(plan.name)}</small><strong>${esc(next.name)}</strong>
          <span class="muted">${next.exercises.slice(0, 3).map(e => esc((exerciseById(e.exId, d.customExercises) || {}).name || '')).join(' · ')}${next.exercises.length > 3 ? ' …' : ''}</span></div>
        </div>
        <button class="btn primary" data-act="startPlanDay" data-plan="${plan.id}" data-day="${next.id}">${icon('play')}Training starten</button>` : `
        <p class="hint">Noch kein Trainingsplan. Lass dir einen erstellen oder starte ein freies Training.</p>
        <div class="action-row"><button class="btn primary" data-act="newPlan">${icon('wand')}Plan erstellen</button><button class="btn tonal" data-act="freeWorkout">${icon('play')}Frei</button></div>`}
    </section>

    <section class="card weight-card">
      <div class="wc-main">
        <span class="kpi-ic">${icon('scale')}</span>
        <div><small>Gewicht</small><strong>${w ? `${fmtW(w.kg, 1, false)} <em>${wU()}</em>` : '–'}</strong>
        ${w ? `<span class="muted">${fmtDate(keyToTs(w.date), { year: false })}${weightDelta(d.weights)}</span>` : '<span class="muted">Noch nichts eingetragen</span>'}</div>
      </div>
      <button class="btn tonal sm" data-act="addWeight">${icon('plus')}Eintragen</button>
    </section>

    ${goals.length ? `
      <section>
        <div class="sec-head"><h2>Deine Ziele</h2><button class="link small" data-act="goGoals">Alle${icon('chevronRight')}</button></div>
        <div class="card goal-list">${goals.map(g => goalRow(g, d, now)).join('')}</div>
      </section>` : `
      <section class="card soft-empty">
        <p>Setz dir ein Ziel, z. B. ein Zielgewicht oder 100 kg beim Bankdrücken. Der Fortschrittsbalken zeigt dir, wie weit du bist.</p>
        <button class="btn tonal" data-act="newGoal">${icon('target')}Ziel festlegen</button>
      </section>`}
    `;
  },
  mount(root) {
    const clock = root.querySelector('[data-live-clock]');
    if (clock) {
      const tick = () => {
        const a = store.get().activeWorkout;
        if (!a || !document.body.contains(clock)) return clearInterval(iv);
        clock.textContent = a.start ? fmtClock((Date.now() - a.start) / 1000) : 'bereit';
      };
      const iv = setInterval(tick, 1000);
    }
  },
};

function macroMini(n, en) {
  const row = (lbl, v, t, cls) => `<div class="mm-row ${cls}"><span>${lbl}</span>${progressBar(t ? v / t : 0)}<b>${fmtNum(v)}${t ? `<small>/${fmtNum(t)}</small>` : ''} g</b></div>`;
  return `<div class="macro-mini">${row('Eiweiß', n.p, en && en.protein, 'p')}${row('Kohlenh.', n.c, en && en.carbs, 'c')}${row('Fett', n.f, en && en.fat, 'f')}</div>`;
}

function weightDelta(weights) {
  const sorted = weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  if (sorted.length < 2) return '';
  const last = sorted[sorted.length - 1];
  const cut = keyToTs(last.date) - 7 * 86400000;
  const ref = sorted.filter(x => keyToTs(x.date) <= cut).pop() || sorted[0];
  if (ref === last) return '';
  const diff = last.kg - ref.kg;
  return ` · ${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${fmtW(Math.abs(diff), 1)} seit ${fmtDate(keyToTs(ref.date), { year: false })}`;
}

export function goalRow(g, d, now = Date.now()) {
  const cur = goalCurrent(g, d, now);
  const gp = goalProgress(g, cur, now);
  const u = goalUnit(g);
  const unit = u.unit ? ' ' + u.unit : '';
  const sub = cur == null ? 'Noch kein Wert' : g.kind === 'weekly' ? `${cur} von ${g.target} diese Woche` : gp.done ? 'Geschafft!' : `Aktuell ${fmtDec(u.to(cur), 1)}${unit} · noch ${fmtDec(u.to(gp.remaining), 1)}${unit}`;
  return `<button class="goal-row ${gp.done ? 'done' : ''}" data-act="editGoal" data-id="${g.id}">
    <div class="gr-top"><strong>${esc(goalTitle(g, d.customExercises))}</strong><span>${Math.round(gp.progress * 100)} %</span></div>
    ${progressBar(gp.progress)}
    <small>${esc(sub)}${gp.daysLeft != null && !gp.done && g.kind !== 'weekly' ? ` · ${gp.daysLeft >= 0 ? `noch ${gp.daysLeft} Tage` : 'Termin vorbei'}` : ''}</small>
  </button>`;
}

Object.assign(A, {
  openWorkout: () => openWorkout(),
  openReview: el => nav.push('review', { week: Number(el.dataset.week) }),
  openProfile: () => profileSheet(),
  goFood: () => nav.tab('food', 'slide-l'),
  goGoals: () => nav.push('goals'),
  addWeight: () => weightSheet(),
  newGoal: () => goalSheet(),
  editGoal: el => goalSheet(el.dataset.id),
  startPlanDay: el => startWorkout({ planId: el.dataset.plan, dayId: el.dataset.day }),
  freeWorkout: () => startWorkout({}),
  goBackup: () => { nav.push('more'); setTimeout(() => document.getElementById('backup')?.scrollIntoView({ behavior: 'smooth' }), 100); },
});

/* ---------- Was ist neu ---------- */

function changesCard(settings) {
  const list = pendingChanges(settings.seenChangesVersion);
  if (!list.length) return '';
  const items = list.flatMap(e => e.items);
  return `<section class="news-card">
    <div class="news-blobs"><i></i><i></i></div>
    <div class="news-head">${icon('sparkle')}<strong>Neu in der App</strong><small>Version ${esc(APP_VERSION)}</small></div>
    <ul>${items.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <button class="btn news-ok" data-act="changesSeen">${icon('check')}Gelesen</button>
  </section>`;
}

A.changesSeen = () => {
  const el = document.querySelector('.news-card');
  const done = () => store.setSetting('seenChangesVersion', APP_VERSION);
  if (el) { el.classList.add('bye'); setTimeout(done, 280); } else done();
};
