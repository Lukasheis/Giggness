// charts.js – Ringe, Balken, Linien, Kalender und Muskelkarte als SVG
import { fmtNum, fmtDec, fmtDate, MONTHS_SHORT, WEEKDAYS_SHORT, muscleName, muscleLevel } from './core.js';
import { esc } from './ui.js';

let gid = 0;

/** Fortschrittsring mit Farbverlauf */
export function ring(progress, { size = 120, stroke = 12, label = '', sub = '', cls = '', over = false } = {}) {
  const id = 'rg' + (++gid);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress || 0));
  return `<div class="ring ${cls} ${over ? 'over' : ''}" style="width:${size}px;height:${size}px" role="img" aria-label="${Math.round(p * 100)} Prozent">
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--c1)"/><stop offset=".55" stop-color="var(--c2)"/><stop offset="1" stop-color="var(--c3)"/></linearGradient></defs>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${stroke}"/>
      <circle class="ring-val" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${over ? 'var(--warn)' : `url(#${id})`}" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" style="--c:${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
    </svg>
    ${label !== '' ? `<div class="ring-label"><strong>${label}</strong>${sub ? `<span>${sub}</span>` : ''}</div>` : ''}
  </div>`;
}

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Balkendiagramm. items: [{label, value, tip}] – Tippen löst „chartsel“ mit Index aus */
export function bars(items, { height = 150, highlight = -1, decimals = 0, avgLine = null } = {}) {
  const max = Math.max(0, ...items.map(i => i.value), avgLine || 0);
  const nice = niceMax(max);
  const w = 100 / items.length;
  const cols = items.map((it, i) => {
    const h = (it.value / nice) * 100;
    return `<button class="bar-col ${i === highlight ? 'last' : ''}" style="width:${w}%" data-i="${i}" data-tip="${esc(it.tip || `${it.label}: ${fmtNum(it.value, decimals)}`)}">
      <span class="bar" style="height:${it.value > 0 ? Math.max(2, h) : 0}%"></span>
      <span class="bar-x">${esc(it.label)}</span></button>`;
  }).join('');
  const fmtAxis = v => v >= 10000 ? fmtNum(v / 1000) + 'k' : fmtNum(v, v < 10 && v % 1 ? 1 : 0);
  return `<div class="bars" style="height:${height}px">
    <div class="bars-grid"><span data-v="${fmtAxis(nice)}"></span><span data-v="${fmtAxis(nice / 2)}"></span><span data-v="0"></span></div>
    ${avgLine ? `<div class="bars-avg" style="bottom:calc(20px + ${(avgLine / nice) * 100}% * (1 - 20 / ${height}))"></div>` : ''}
    <div class="bars-cols">${cols}</div>
    <div class="chart-tip" hidden></div>
  </div>`;
}

/** Liniendiagramm. points: [{x: Zeitpunkt, y, tip}] · trend: zweite Linie (gleitender Mittelwert) */
export function lineChart(points, { height = 170, trend = null, unit = '', decimals = 1, goal = null } = {}) {
  if (!points.length) return '';
  const W = 340, H = height, L = 34, R = 8, T = 10, B = 22;
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y).concat(trend ? trend.map(p => p.y) : []).concat(goal != null ? [goal] : []);
  let minX = Math.min(...xs), maxX = Math.max(...xs);
  if (minX === maxX) { minX -= 86400000 * 3; maxX += 86400000 * 3; }
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = Math.max(0.5, (maxY - minY) * 0.15);
  minY = Math.floor(minY - pad); maxY = Math.ceil(maxY + pad);
  const sx = x => L + ((x - minX) / (maxX - minX)) * (W - L - R);
  const sy = y => T + (1 - (y - minY) / (maxY - minY)) * (H - T - B);
  const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
  const id = 'lg' + (++gid);
  const area = `${path(points)} L${sx(points[points.length - 1].x).toFixed(1)} ${H - B} L${sx(points[0].x).toFixed(1)} ${H - B} Z`;
  const grid = [0, 0.5, 1].map(f => { const v = minY + (maxY - minY) * (1 - f); const y = T + f * (H - T - B); return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" class="lc-grid"/><text x="${L - 6}" y="${y + 3.5}" class="lc-ax" text-anchor="end">${fmtDec(v, 1)}</text>`; }).join('');
  const xl = [minX, (minX + maxX) / 2, maxX].map((x, i) => `<text x="${sx(x)}" y="${H - 6}" class="lc-ax" text-anchor="${['start', 'middle', 'end'][i]}">${fmtDate(x, { year: false })}</text>`).join('');
  const dots = points.map(p => `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${points.length > 40 ? 2.2 : 3.5}" class="lc-dot" data-tip="${esc(p.tip || `${fmtDate(p.x)}: ${fmtDec(p.y, decimals)} ${unit}`)}"/>`).join('');
  return `<div class="line-chart"><svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="none">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c1)" stop-opacity=".35"/><stop offset="1" stop-color="var(--c1)" stop-opacity="0"/></linearGradient></defs>
    ${grid}${xl}
    ${goal != null ? `<line x1="${L}" x2="${W - R}" y1="${sy(goal)}" y2="${sy(goal)}" class="lc-goal"/><text x="${W - R}" y="${sy(goal) - 4}" class="lc-ax goal" text-anchor="end">Ziel ${fmtDec(goal, 1)}</text>` : ''}
    <path d="${area}" fill="url(#${id})" class="lc-area"/>
    <path d="${path(points)}" class="lc-line ${trend ? 'thin' : ''}"/>
    ${trend && trend.length > 1 ? `<path d="${path(trend)}" class="lc-trend"/>` : ''}
    ${dots}
  </svg><div class="chart-tip" hidden></div></div>`;
}

/** Kalender-Heatmap der Trainings */
export function heatmapSvg(hm, { cell = 11, gap = 3 } = {}) {
  const weeks = hm.weeks;
  const left = 18, top = 14;
  const W = left + weeks * (cell + gap), H = top + 7 * (cell + gap);
  let months = '', lastMonth = -1;
  for (const c of hm.cells) {
    if (c.row !== 0) continue;
    const m = new Date(c.date).getMonth();
    if (m !== lastMonth) {
      if (lastMonth !== -1 || c.col === 0) months += `<text x="${left + c.col * (cell + gap)}" y="9" class="hm-m">${MONTHS_SHORT[m].replace('.', '')}</text>`;
      lastMonth = m;
    }
  }
  const days = [0, 2, 4].map(r => `<text x="0" y="${top + r * (cell + gap) + cell - 2}" class="hm-m">${WEEKDAYS_SHORT[(r + 1) % 7]}</text>`).join('');
  const rects = hm.cells.filter(c => !c.future).map(c => {
    const tip = `${fmtDate(c.date, { weekday: true })}: ${c.count ? c.names.join(', ') + ` · ${fmtNum(c.min)} min` : 'kein Training'}`;
    return `<rect x="${left + c.col * (cell + gap)}" y="${top + c.row * (cell + gap)}" width="${cell}" height="${cell}" rx="3" class="hm l${c.level}" data-tip="${esc(tip)}" data-key="${c.key}"/>`;
  }).join('');
  return `<div class="heatmap"><svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMinYMin meet">${months}${days}${rects}</svg>
    <div class="hm-legend"><span>weniger</span>${[0, 1, 2, 3, 4].map(l => `<i class="hm-key l${l}"></i>`).join('')}<span>mehr</span></div>
    <div class="chart-tip" hidden></div></div>`;
}

/* ---------- Muskelkarte (vorne und hinten) ---------- */

const E = (m, cx, cy, rx, ry, rot = 0) => ({ m, s: `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : ''}/>` });
const R = (m, x, y, w, h, r) => ({ m, s: `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>` });

function silhouette(cx) {
  return `<g class="mm-base">
    <circle cx="${cx}" cy="17" r="11"/>
    <rect x="${cx - 5}" y="26" width="10" height="9" rx="3"/>
    <path d="M${cx - 26} 38 Q${cx} 32 ${cx + 26} 38 L${cx + 22} 104 Q${cx} 110 ${cx - 22} 104 Z"/>
    <rect x="${cx - 38}" y="40" width="12" height="40" rx="6" transform="rotate(8 ${cx - 32} 40)"/>
    <rect x="${cx + 26}" y="40" width="12" height="40" rx="6" transform="rotate(-8 ${cx + 32} 40)"/>
    <rect x="${cx - 42}" y="78" width="10" height="34" rx="5" transform="rotate(6 ${cx - 37} 78)"/>
    <rect x="${cx + 32}" y="78" width="10" height="34" rx="5" transform="rotate(-6 ${cx + 37} 78)"/>
    <rect x="${cx - 21}" y="100" width="19" height="62" rx="9"/>
    <rect x="${cx + 2}" y="100" width="19" height="62" rx="9"/>
    <rect x="${cx - 18}" y="160" width="14" height="46" rx="7"/>
    <rect x="${cx + 4}" y="160" width="14" height="46" rx="7"/>
  </g>`;
}

const FRONT = cx => [
  E('shoulders', cx - 26, 45, 8, 7.5, -20), E('shoulders', cx + 26, 45, 8, 7.5, 20),
  E('chest', cx - 9.5, 52, 9.5, 8), E('chest', cx + 9.5, 52, 9.5, 8),
  E('biceps', cx - 31, 64, 5.5, 11, 8), E('biceps', cx + 31, 64, 5.5, 11, -8),
  E('forearms', cx - 36, 92, 4.5, 12, 6), E('forearms', cx + 36, 92, 4.5, 12, -6),
  R('abs', cx - 7.5, 63, 15, 34, 5),
  E('obliques', cx - 15.5, 80, 4.5, 13), E('obliques', cx + 15.5, 80, 4.5, 13),
  E('quads', cx - 11.5, 128, 8.5, 22), E('quads', cx + 11.5, 128, 8.5, 22),
  E('calves', cx - 11, 180, 5, 15), E('calves', cx + 11, 180, 5, 15),
];
const BACK = cx => [
  E('traps', cx, 40, 15, 7),
  E('shoulders', cx - 26, 46, 8, 7.5, -20), E('shoulders', cx + 26, 46, 8, 7.5, 20),
  E('lats', cx - 12, 66, 9, 16, 10), E('lats', cx + 12, 66, 9, 16, -10),
  R('lowerBack', cx - 8, 84, 16, 16, 5),
  E('triceps', cx - 31, 64, 5.5, 11, 8), E('triceps', cx + 31, 64, 5.5, 11, -8),
  E('forearms', cx - 36, 92, 4.5, 12, 6), E('forearms', cx + 36, 92, 4.5, 12, -6),
  E('glutes', cx - 10, 111, 10, 9), E('glutes', cx + 10, 111, 10, 9),
  E('hamstrings', cx - 11.5, 140, 8, 19), E('hamstrings', cx + 11.5, 140, 8, 19),
  E('calves', cx - 11, 178, 6.5, 15), E('calves', cx + 11, 178, 6.5, 15),
];

/** sets: { muscleId: Sätze } · days: Länge des Zeitraums */
export function muscleMap(sets, days = 7) {
  const part = list => list.map(p => {
    const v = sets[p.m] || 0;
    const tip = `${muscleName(p.m)}: ${fmtDec(v, 1)} Sätze`;
    return `<g class="mm l${muscleLevel(v, days)}" data-tip="${esc(tip)}" data-m="${p.m}">${p.s}</g>`;
  }).join('');
  return `<div class="muscle-map"><svg viewBox="0 0 240 212" width="100%">
    ${silhouette(60)}${part(FRONT(60))}
    ${silhouette(180)}${part(BACK(180))}
    <text x="60" y="211" class="mm-lbl" text-anchor="middle">vorne</text><text x="180" y="211" class="mm-lbl" text-anchor="middle">hinten</text>
  </svg>
  <div class="hm-legend"><span>nicht trainiert</span>${[0, 1, 2, 3, 4].map(l => `<i class="mm-key l${l}"></i>`).join('')}<span>viel</span></div>
  <div class="chart-tip" hidden></div></div>`;
}

/** Tippen auf Balken/Zellen/Punkte zeigt den Wert */
export function bindTips(root) {
  root.querySelectorAll('.bars, .heatmap, .line-chart, .muscle-map').forEach(chart => {
    if (chart.dataset.bound) return;
    chart.dataset.bound = '1';
    const tip = chart.querySelector('.chart-tip');
    chart.addEventListener('click', e => {
      const t = e.target.closest('[data-tip]');
      chart.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      if (!t) { tip.hidden = true; return; }
      t.classList.add('sel');
      tip.textContent = t.dataset.tip;
      tip.hidden = false;
      const cr = chart.getBoundingClientRect(), tr = t.getBoundingClientRect();
      const half = Math.min(tip.offsetWidth / 2 + 4, cr.width / 2);
      const x = Math.min(Math.max(tr.left + tr.width / 2 - cr.left, half), cr.width - half);
      tip.style.left = x + 'px';
      tip.style.top = Math.max(0, tr.top - cr.top - 36) + 'px';
      if (t.dataset.i != null) chart.dispatchEvent(new CustomEvent('chartsel', { bubbles: true, detail: { i: Number(t.dataset.i) } }));
      if (t.dataset.key) chart.dispatchEvent(new CustomEvent('daysel', { bubbles: true, detail: { key: t.dataset.key } }));
    });
  });
}
