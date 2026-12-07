// view-progress.js – Fortschritt: Statistik mit Detailebenen, Körper, Erfolge; Wochenrückblick, Ziele
import * as store from './store.js';
import {
  plural,
  fmtNum, fmtDec, fmtDate, fmtDuration, keyToTs, dayKey, METRICS, statSeries, shiftAnchor, heatmap, muscleSets, dayStreak, weekStreak,
  latestWeight, energy, MEASURES, latestMeasure, lifetimeStats, badges, allRecords, weekReview, startOfWeek, addDays, isoWeek, MONTHS,
  GOALS, muscleName, fmtW, wU, toW, toLen, lenU, fmtDist,
} from './core.js';
import { icon } from './icons.js';
import { esc, A, moreBtn, segmented, emptyState } from './ui.js';
import { bars, lineChart, heatmapSvg, muscleMap, ring } from './charts.js';
import { VIEWS, nav, render } from './nav.js';
import { daySheet, goalSheet, profileSheet } from './sheets.js';
import { isUnlocked, hasPin } from './body.js';
import { goalRow } from './view-today.js';
import { workoutRow } from './view-train.js';

const st = { seg: 'stats', metric: 'workouts', level: 'week', anchor: Date.now(), wRange: 90 };

VIEWS.progress = {
  render() {
    const d = store.get();
    return `
    <header class="page-head">
      <div><p class="eyebrow">Fortschritt</p><h1>${{ stats: 'Statistik', body: 'Körper', success: 'Erfolge' }[st.seg]}</h1></div>
      ${moreBtn()}
    </header>
    ${segmented('pseg', [['stats', 'Statistik'], ['body', 'Körper'], ['success', 'Erfolge']], st.seg)}
    ${st.seg === 'stats' ? statsHtml(d) : st.seg === 'body' ? bodyHtml(d) : successHtml(d)}`;
  },
  mount(root) {
    root.addEventListener('segchange', e => {
      const { name, value } = e.detail;
      if (name === 'pseg') { st.seg = value; render({ anim: 'fade' }); }
      if (name === 'level') { st.level = value; render({ anim: 'fade' }); }
      if (name === 'wrange') { st.wRange = Number(value); render(); }
    });
    root.addEventListener('chartsel', e => {
      const box = e.target.closest('[data-series]');
      if (!box) return;
      const s = statSeries(store.get(), st.metric, st.level, st.anchor);
      const b = s.buckets[e.detail.i];
      const hint = root.querySelector('#drill');
      if (!b || !hint) return;
      hint.innerHTML = b.next === 'month'
        ? `<button class="btn tonal sm" data-act="drillMonth" data-ts="${b.start}">${icon('calendar')}${esc(b.long)} öffnen</button>`
        : `<button class="btn tonal sm" data-act="drillDay" data-key="${b.key}">${icon('calendar')}${esc(b.long)}: Details</button>`;
    });
    root.addEventListener('daysel', e => {
      const hint = root.querySelector('#hm-drill');
      if (hint) hint.innerHTML = `<button class="btn tonal sm" data-act="drillDay" data-key="${e.detail.key}">${icon('calendar')}Tag ansehen</button>`;
    });
  },
};

/* ---------- Statistik ---------- */

function statsHtml(d) {
  const s = statSeries(d, st.metric, st.level, st.anchor);
  const def = METRICS[st.metric];
  const isFuture = s.end > Date.now() && s.start <= Date.now();
  const totalTxt = s.agg === 'avg'
    ? (s.days ? `Ø ${fmtNum(s.total, s.decimals)} ${def.unit}` : 'keine Daten')
    : `${fmtNum(s.total, s.decimals)} ${def.unit}`;
  const sub = s.agg === 'avg' ? `an ${s.days} ${s.days === 1 ? 'Tag' : 'Tagen'} eingetragen` : st.metric === 'workouts' ? `${st.level === 'week' ? 'diese' : 'in dieser'} ${{ week: 'Woche', month: 'Monat', year: 'Jahr' }[st.level]}`.replace('in dieser Monat', 'in diesem Monat').replace('in dieser Jahr', 'in diesem Jahr') : 'gesamt';
  const highlight = isFuture ? s.buckets.findIndex(b => b.start <= Date.now() && b.end > Date.now()) : -1;
  const items = s.buckets.map(b => ({ label: b.label, value: Math.round(b.value * 10 ** s.decimals) / 10 ** s.decimals, tip: `${b.long}: ${b.n || b.value ? `${fmtNum(b.value, s.decimals)} ${def.unit}` : 'keine Daten'}` }));
  const days = Math.round((s.end - s.start) / 86400000);
  const ms = muscleSets(d.workouts, s.start, s.end, d.customExercises);
  const hm = heatmap(d.workouts, 26);
  const ds = dayStreak(d.workouts), ws = weekStreak(d.workouts, d.settings.weeklyGoal || 3);
  const wk = st.metric === 'weight' && s.agg === 'avg';
  return `
  <div class="chips hscroll-chips" data-noswipe>${Object.entries(METRICS).map(([k, m]) => `<button class="chip ${k === st.metric ? 'on' : ''}" data-act="setMetric" data-m="${k}">${m.name}</button>`).join('')}</div>
  ${segmented('level', [['week', 'Woche'], ['month', 'Monat'], ['year', 'Jahr']], st.level)}
  <section class="card stat-card" data-series>
    <div class="stat-nav">
      <button class="round sm" data-act="statShift" data-d="-1" aria-label="zurück">${icon('chevronLeft')}</button>
      <div><strong>${esc(s.title)}</strong><small>${esc(def.name)}</small></div>
      <button class="round sm" data-act="statShift" data-d="1" aria-label="weiter" ${s.end > Date.now() ? 'disabled' : ''}>${icon('chevronRight')}</button>
    </div>
    <div class="stat-total"><strong>${totalTxt}</strong><small>${esc(sub)}</small></div>
    ${bars(items, { height: 160, highlight, decimals: s.decimals })}
    <div id="drill" class="drill"><span class="hint">${st.level === 'year' ? 'Tippe auf einen Monat, um ihn zu öffnen.' : 'Tippe auf einen Tag für Details.'}</span></div>
    ${st.level === 'month' ? `<button class="link small" data-act="levelUp">${icon('chevronLeft')}Ganzes Jahr ansehen</button>` : ''}
  </section>
  ${wk ? '' : `
  <section class="card">
    <div class="card-head"><h3>Muskelgruppen</h3><small>${esc(s.title)}</small></div>
    ${muscleMap(ms, days)}
    ${topMuscles(ms)}
  </section>`}
  <section class="card">
    <div class="card-head"><h3>Gewohnheit</h3><small>letzte 26 Wochen</small></div>
    <div class="kpis three mini">
      <div class="kpi"><strong>${ws.current}</strong><small>Wochen in Folge</small></div>
      <div class="kpi"><strong>${ds.current}</strong><small>Tage in Folge</small></div>
      <div class="kpi"><strong>${ws.longest}</strong><small>Rekord Wochen</small></div>
    </div>
    ${heatmapSvg(hm)}
    <div id="hm-drill" class="drill"></div>
    ${weekdayHabit(d)}
  </section>
  <button class="card review-teaser" data-act="openReview" data-week="${startOfWeek(Date.now())}">
    <span class="rt-ic">${icon('calendar')}</span><span><small>Diese und frühere Wochen</small><strong>Wochenrückblick</strong></span>${icon('chevronRight')}
  </button>`;
}

function topMuscles(ms) {
  const list = Object.entries(ms).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  if (!list.length) return '<p class="hint">In diesem Zeitraum wurde kein Krafttraining eingetragen.</p>';
  const max = list[0][1];
  return `<div class="musc-list">${list.slice(0, 6).map(([id, v]) => `<div class="ml-row"><span>${esc(muscleName(id))}</span><div class="pbar"><i style="width:${(v / max) * 100}%"></i></div><b>${fmtDec(v, 1)}</b></div>`).join('')}</div>
    <p class="hint">Sätze pro Muskelgruppe. Mitbeteiligte Muskeln zählen halb. Empfehlung für Muskelaufbau: etwa 10–20 Sätze pro Woche.</p>`;
}

function weekdayHabit(d) {
  if (d.workouts.length < 3) return '';
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const w of d.workouts) counts[(new Date(w.start).getDay() + 6) % 7]++;
  const max = Math.max(...counts);
  const names = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  return `<div class="wd-habit">${counts.map((c, i) => `<div class="wdh"><i style="height:${max ? (c / max) * 100 : 0}%"></i><span>${names[i]}</span></div>`).join('')}</div>
    <p class="hint">An diesen Wochentagen trainierst du am häufigsten.</p>`;
}

/* ---------- Körper ---------- */

function bodyHtml(d) {
  const w = latestWeight(d.weights);
  const en = w ? energy(d.profile, w.kg) : null;
  const ws = d.weights.slice().sort((a, b) => a.date.localeCompare(b.date));
  const cut = st.wRange ? Date.now() - st.wRange * 86400000 : 0;
  const pts = ws.filter(x => keyToTs(x.date) >= cut).map(x => ({ x: keyToTs(x.date), y: toW(x.kg) }));
  // Gleitender 7-Tage-Mittelwert
  const trend = pts.map(p => { const win = pts.filter(q => q.x <= p.x && q.x > p.x - 7 * 86400000); return { x: p.x, y: win.reduce((s, q) => s + q.y, 0) / win.length }; });
  const goal = d.goals.find(g => g.kind === 'weight' && !g.doneAt);
  const first = ws[0];
  const lastMeasures = MEASURES.map(m => ({ m, last: latestMeasure(d.measures, m.id), first: firstMeasure(d.measures, m.id) })).filter(x => x.last);
  return `
  <section class="card">
    <div class="card-head"><h3>Gewicht</h3><button class="btn tonal sm" data-act="addWeight">${icon('plus')}Eintragen</button></div>
    ${w ? `<div class="big-stat"><strong>${fmtW(w.kg, 1, false)}<em> ${wU()}</em></strong>
      ${first && first !== ws[ws.length - 1] ? `<span class="${w.kg - first.kg <= 0 ? 'down' : 'up'}">${w.kg - first.kg > 0 ? '+' : '−'}${fmtW(Math.abs(w.kg - first.kg), 1)} seit ${fmtDate(keyToTs(first.date), { year: false })}</span>` : ''}</div>
      ${segmented('wrange', [[30, '30 T'], [90, '90 T'], [365, '1 Jahr'], [0, 'Alles']], st.wRange)}
      ${pts.length ? lineChart(pts, { trend: pts.length > 3 ? trend : null, unit: wU(), goal: goal ? toW(goal.target) : null }) : '<p class="hint">Keine Einträge in diesem Zeitraum.</p>'}
      ${pts.length > 3 ? '<p class="hint">Dünne Linie: Tageswerte · dicke Linie: 7-Tage-Durchschnitt (glättet Schwankungen durch Wasser und Essen).</p>' : ''}
      <details class="hist"><summary>Alle Einträge (${ws.length})</summary>${ws.slice().reverse().map(x => `<button class="g-row link-row" data-act="editWeight" data-id="${x.id}"><span class="g-lbl">${fmtDate(keyToTs(x.date), { weekday: true })}</span><span class="g-val">${fmtW(x.kg, 1)}${icon('edit')}</span></button>`).join('')}</details>`
      : '<p class="hint">Trag dein Gewicht ein, dann siehst du hier deinen Verlauf.</p>'}
  </section>

  <section class="card energy-card">
    <div class="card-head"><h3>Energiebedarf</h3><button class="link small" data-act="openProfile">${icon('edit')}Profil</button></div>
    ${en ? `<div class="kpis three mini">
        <div class="kpi"><strong>${fmtNum(en.bmr)}</strong><small>Grundumsatz</small></div>
        <div class="kpi"><strong>${fmtNum(en.tdee)}</strong><small>Tagesbedarf</small></div>
        <div class="kpi accent"><strong>${fmtNum(d.profile.kcalOverride || en.target)}</strong><small>Ziel (${esc(GOALS[d.profile.goal] || '')})</small></div>
      </div>
      <p class="hint">Eiweiß ${fmtNum(en.protein)} g · Kohlenhydrate ${fmtNum(en.carbs)} g · Fett ${fmtNum(en.fat)} g pro Tag · Angaben in kcal</p>`
      : '<p class="hint">Trag im Profil Geburtsdatum, Größe und Aktivität ein, um Grundumsatz und Tagesbedarf zu sehen.</p>'}
  </section>

  <section class="card">
    <div class="card-head"><h3>Körpermaße</h3><button class="btn tonal sm" data-act="addMeasure">${icon('plus')}Messen</button></div>
    ${lastMeasures.length ? `<div class="measure-grid">${lastMeasures.map(({ m, last, first: f }) => {
      const diff = f && f.date !== last.date ? last.value - f.value : null;
      return `<div class="mg"><small>${m.name}</small><strong>${fmtDec(m.unit ? last.value : toLen(last.value), 1)}<em> ${m.unit || lenU()}</em></strong>${diff != null ? `<span class="${diff <= 0 ? 'down' : 'up'}">${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${fmtDec(Math.abs(m.unit ? diff : toLen(diff)), 1)}</span>` : ''}</div>`;
    }).join('')}</div>
    <details class="hist"><summary>Alle Messungen (${d.measures.length})</summary>${d.measures.slice().sort((a, b) => b.date.localeCompare(a.date)).map(x => `<button class="g-row link-row" data-act="editMeasure" data-id="${x.id}"><span class="g-lbl">${fmtDate(keyToTs(x.date), { weekday: true })}</span><span class="g-val">${MEASURES.filter(m => x[m.id] != null).length} Werte${icon('edit')}</span></button>`).join('')}</details>`
    : '<p class="hint">Miss Taille, Brust, Arme oder Körperfett. Die Veränderung siehst du hier.</p>'}
  </section>

  <button class="card photo-tile" data-act="openPhotos">
    <span class="pt-ic">${icon(isUnlocked() ? 'unlock' : 'lock')}</span>
    <span><strong>Körperbilder</strong><small>${d.bodyPhotos.length ? `${d.bodyPhotos.length} Bilder · Vorher/Nachher-Vergleich` : hasPin() ? 'Noch keine Bilder' : 'Mit PIN geschützt · Vorher/Nachher'}</small></span>${icon('chevronRight')}
  </button>`;
}

function firstMeasure(measures, key) {
  const list = measures.filter(m => m[key] != null).sort((a, b) => a.date.localeCompare(b.date));
  return list.length ? { value: Number(list[0][key]), date: list[0].date } : null;
}

/* ---------- Erfolge ---------- */

function successHtml(d) {
  const stats = lifetimeStats(d);
  const bd = badges(stats);
  const earned = bd.filter(b => b.earned).length;
  const recs = allRecords(d.workouts, d.customExercises).slice(0, 5);
  const open = d.goals.filter(g => !g.doneAt);
  return `
  <section class="card success-hero">
    ${ring(earned / bd.length, { size: 96, stroke: 10, label: `${earned}`, sub: `von ${bd.length}` })}
    <div><h3>Abzeichen</h3><p>${plural(stats.workouts, 'Training', 'Trainings')} · ${plural(stats.prCount, 'Rekord', 'Rekorde')} · ${fmtNum(toW(stats.volume))} ${wU()} bewegt</p></div>
  </section>

  <section>
    <div class="sec-head"><h2>Ziele</h2><button class="link small" data-act="newGoal">${icon('plus')}Neu</button></div>
    ${open.length ? `<div class="card goal-list">${open.map(g => goalRow(g, d)).join('')}</div>` : '<p class="hint pad">Kein offenes Ziel. Leg eines an, z. B. „75 kg bis Juni“.</p>'}
    ${d.goals.some(g => g.doneAt) ? `<button class="link small" data-act="goGoals">${icon('check')}Erreichte Ziele (${d.goals.filter(g => g.doneAt).length})</button>` : ''}
  </section>

  <section>
    <div class="sec-head"><h2>Rekorde</h2>${recs.length ? `<button class="link small" data-act="openRecords">Alle${icon('chevronRight')}</button>` : ''}</div>
    ${recs.length ? `<div class="card list-card">${recs.map(r => `<button class="rec-row" data-act="openExercise" data-id="${r.exId}"><span class="rec-ic">${icon('trophy')}</span><span class="rec-txt"><strong>${esc(r.name)}</strong><small>${esc(r.sub || '')}</small></span><span class="rec-val">${esc(r.main)}</span></button>`).join('')}</div>` : '<p class="hint pad">Rekorde erkennt Giggness automatisch, sobald du eine Übung öfter machst.</p>'}
  </section>

  <section>
    <div class="sec-head"><h2>Abzeichen</h2><span class="count">${earned}/${bd.length}</span></div>
    <div class="badge-grid">${bd.map(b => `<div class="bdg ${b.earned ? 'on' : ''}" title="${esc(b.desc)}">
      <span class="bdg-ic">${icon(b.icon)}</span><strong>${esc(b.title)}</strong><small>${esc(b.desc)}</small>
      ${b.earned ? '' : `<div class="pbar"><i style="width:${b.progress * 100}%"></i></div>`}</div>`).join('')}</div>
  </section>`;
}

/* ---------- Wochenrückblick ---------- */

VIEWS.review = {
  render({ week }) {
    const d = store.get();
    const from = startOfWeek(week || Date.now());
    const r = weekReview(d, from, d.customExercises);
    const last = addDays(new Date(from), 6);
    const delta = (a, b, unit = '', dec = 0) => {
      if (b == null || a == null) return '';
      const x = a - b;
      if (!x) return '<span class="dl eq">wie Vorwoche</span>';
      return `<span class="dl ${x > 0 ? 'up' : 'down'}">${x > 0 ? '+' : '−'}${fmtNum(Math.abs(x), dec)}${unit} zur Vorwoche</span>`;
    };
    const isCurrent = from === startOfWeek(Date.now());
    const fact = (ic, html) => `<div class="card fact"><span>${icon(ic)}</span><p>${html}</p></div>`;
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header>
    <section class="review-hero">
      <div class="rh-blobs"><i></i><i></i><i></i></div>
      <p>Wochenrückblick · KW ${isoWeek(from)}</p>
      <h1>${r.cur.workouts}</h1>
      <div class="rh-big"><span>${r.cur.workouts === 1 ? 'Training' : 'Trainings'} vom ${new Date(from).getDate()}. ${MONTHS[new Date(from).getMonth()]} bis ${last.getDate()}. ${MONTHS[last.getMonth()]}</span></div>
      <div class="rh-nav">
        <button class="round sm glass" data-act="reviewShift" data-week="${addDays(new Date(from), -7).getTime()}" aria-label="Vorwoche">${icon('chevronLeft')}</button>
        <button class="round sm glass" data-act="reviewShift" data-week="${addDays(new Date(from), 7).getTime()}" aria-label="Nächste Woche" ${isCurrent ? 'disabled' : ''}>${icon('chevronRight')}</button>
      </div>
    </section>
    <div class="kpis">
      <div class="kpi"><span class="kpi-ic">${icon('clock')}</span><strong>${fmtDuration(r.cur.minutes * 60)}</strong><small>Trainingszeit</small>${delta(r.cur.minutes, r.prev.minutes, ' min')}</div>
      <div class="kpi"><span class="kpi-ic">${icon('weight')}</span><strong>${fmtNum(toW(r.cur.volume))} <em>${wU()}</em></strong><small>Bewegte Last</small>${delta(toW(r.cur.volume), toW(r.prev.volume), ' ' + wU())}</div>
      <div class="kpi"><span class="kpi-ic">${icon('food')}</span><strong>${r.cur.kcalAvg != null ? fmtNum(r.cur.kcalAvg) : '–'} <em>kcal</em></strong><small>Ø pro Tag (${plural(r.cur.foodDays, 'Tag', 'Tage')})</small>${delta(r.cur.kcalAvg, r.prev.kcalAvg, ' kcal')}</div>
      <div class="kpi"><span class="kpi-ic">${icon('scale')}</span><strong>${r.weight != null ? fmtW(r.weight, 1, false) : '–'} <em>${wU()}</em></strong><small>Gewicht</small>${r.weightDelta != null ? `<span class="dl ${r.weightDelta > 0 ? 'up' : r.weightDelta < 0 ? 'down' : 'eq'}">${r.weightDelta > 0 ? '+' : r.weightDelta < 0 ? '−' : '±'}${fmtW(Math.abs(r.weightDelta), 1)}</span>` : ''}</div>
    </div>
    <div class="facts">
      ${r.records.length ? fact('trophy', `<strong>${r.records.length} ${r.records.length === 1 ? 'neuer Rekord' : 'neue Rekorde'}</strong>: ${esc(r.records.slice(0, 3).map(x => `${x.name} (${x.value})`).join(', '))}`) : ''}
      ${r.topMuscles.length ? fact('muscle', `Am meisten trainiert: <strong>${esc(r.topMuscles.map(m => m.name).join(', '))}</strong>`) : ''}
      ${r.cur.km ? fact('route', `<strong>${fmtDist(r.cur.km, 1)}</strong> Ausdauer zurückgelegt`) : ''}
      ${r.cur.proteinAvg != null ? fact('food', `Im Schnitt <strong>${fmtNum(r.cur.proteinAvg)} g Eiweiß</strong> pro Tag gegessen`) : ''}
      ${fact('target', r.cur.workouts >= (d.settings.weeklyGoal || 3) ? `Wochenziel von ${d.settings.weeklyGoal || 3} Trainings <strong>erreicht</strong>. Stark!` : `Wochenziel: ${r.cur.workouts} von ${d.settings.weeklyGoal || 3} Trainings${isCurrent ? '. Die Woche läuft noch.' : '.'}`)}
    </div>
    ${r.cur.list.length ? `<section><div class="sec-head"><h2>Trainings</h2></div><div class="card list-card">${r.cur.list.sort((a, b) => a.start - b.start).map(w => workoutRow(w, d)).join('')}</div></section>` : ''}`;
  },
};

/* ---------- Alle Ziele ---------- */

VIEWS.goals = {
  render() {
    const d = store.get();
    const open = d.goals.filter(g => !g.doneAt), done = d.goals.filter(g => g.doneAt);
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button>
      <button class="round sm accent" data-act="newGoal" aria-label="Neues Ziel">${icon('plus')}</button></header>
    <header class="page-head"><div><p class="eyebrow">${open.length} offen · ${done.length} erreicht</p><h1>Ziele</h1></div></header>
    ${open.length ? `<div class="card goal-list">${open.map(g => goalRow(g, d)).join('')}</div>` : emptyState('target', 'Kein offenes Ziel', 'Ein klares Ziel mit Datum motiviert. Der Balken zeigt dir, wie weit du schon bist.', `<button class="btn primary" data-act="newGoal">${icon('plus')}Ziel festlegen</button>`)}
    ${done.length ? `<h2 class="group-title">Erreicht</h2><div class="card goal-list">${done.map(g => goalRow(g, d)).join('')}</div>` : ''}`;
  },
};

Object.assign(A, {
  setMetric: el => { st.metric = el.dataset.m; render({ anim: 'fade' }); },
  statShift: el => { st.anchor = shiftAnchor(st.anchor, st.level, Number(el.dataset.d)); if (st.anchor > Date.now()) st.anchor = Date.now(); render(); },
  drillMonth: el => { st.level = 'month'; st.anchor = Number(el.dataset.ts); render({ anim: 'fade' }); },
  drillDay: el => daySheet(el.dataset.key),
  levelUp: () => { st.level = st.level === 'month' ? 'year' : 'month'; render({ anim: 'fade' }); },
  openReview: el => nav.push('review', { week: Number(el.dataset.week) }),
  reviewShift: el => { const cur = nav.current; cur.params.week = Number(el.dataset.week); render({ anim: 'fade' }); },
  newGoal: () => goalSheet(),
  openProfile: () => profileSheet(),
});

export { dayKey };
