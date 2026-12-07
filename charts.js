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

/* ---------- Muskelkarte (vorne und hinten, 20 Muskelgruppen) ---------- */
// Formen für die rechte Körperhälfte (x relativ zur Mitte), die linke wird gespiegelt
const BODY_HALF = 'M0 28 L6 28 L7 34 Q16 35 24 38 Q32 40 34 50 L35 64 Q37 72 38 80 L41 96 Q42 104 41 110 Q42 116 39 121 Q36 123 35 118 L34 110 Q32 98 30 86 L28 77 Q27 70 25 62 L23 72 Q22 86 21 94 Q24 102 23 110 Q23 130 20 150 Q19 160 19 166 Q21 178 18 192 L16 200 Q19 205 16 208 L5 208 L5 200 Q4 186 5 168 L4 160 Q3 140 3 121 Q2 115 0 113 Z';

const MM_FRONT = {
  traps: ['M6 30 Q12 34 20 37 Q12 38 7 36 Z'],
  frontDelts: ['M23 39 Q30 40 32 47 Q30 54 27 57 Q24 50 22 42 Z'],
  sideDelts: ['M31 42 Q35 47 34 57 Q32 52 31 48 Z'],
  chest: ['M2 40 Q12 37 22 41 Q25 47 23 54 Q14 60 2 56 Z'],
  biceps: ['M26 60 Q31 60 33 66 Q34 74 31 78 Q27 76 26 68 Z'],
  forearms: ['M30 82 Q36 84 39 94 Q40 104 39 108 Q35 106 33 96 Q30 88 30 82 Z'],
  abs: ['M2 59 L10 60 L10 70 L2 70 Z', 'M2 72 L10 72 L10 82 L2 82 Z', 'M2 84 L10 84 L10 96 Q7 102 2 104 Z'],
  obliques: ['M12.5 62 Q19 64 21.5 72 Q22 85 20 94 Q15 92 12.5 84 Z'],
  hipFlexors: ['M10 100 Q16 101 20 106 Q15 112 9 113 Z'],
  abductors: ['M21 104 Q24 110 23 122 Q21 116 19.5 110 Z'],
  adductors: ['M3 117 Q7 118 8.5 130 Q8.5 140 6 147 Q4 136 3 124 Z'],
  quads: ['M8 116 Q15 111 21 118 Q21 140 18 158 Q12 163 8.5 157 Q10 136 8 116 Z'],
  calves: ['M16.5 169 Q21 176 19 189 Q17 190 15.5 184 Z', 'M6 170 Q9 174 8.5 186 Q6 186 5.2 178 Z'],
};
const MM_BACK = {
  traps: ['M0 30 L6 29 Q14 33 22 38 Q14 44 9 56 L0 72 Z'],
  rearDelts: ['M24 39 Q31 41 33 49 Q30 54 26 55 Q24 47 22 43 Z'],
  sideDelts: ['M31.5 43 Q35 48 34 57 Q32 53 31 48 Z'],
  upperBack: ['M10 44 Q18 42 22.5 46 Q24 54 20 60 Q14 60 10 57 Z'],
  lats: ['M9 60 Q18 61 23.5 58 Q23.5 72 21.5 85 Q14 92 8 97 Q9 80 9 60 Z'],
  lowerBack: ['M1 74 Q5 74 7 80 L7 102 Q4 104 1 104 Z'],
  triceps: ['M26 58 Q32 58 34 66 Q35 74 32 78 Q27 74 26 66 Z'],
  forearms: ['M30 82 Q36 84 39 94 Q40 104 39 108 Q35 106 33 96 Q30 88 30 82 Z'],
  abductors: ['M17 101 Q22 102 23 109 Q19 108 15 106 Z'],
  glutes: ['M2 106 Q13 103 21.5 111 Q23.5 121 18 126 Q8 129 2 123 Z'],
  hamstrings: ['M4.5 129 Q12 127 20 129 Q20 146 17 160 Q12 163 8 160 Q5 146 4.5 129 Z'],
  calves: ['M6 166 Q12 162 19 168 Q21 180 17 190 Q11 193 7 188 Q5 178 6 166 Z'],
};

function silhouette(cx) {
  return `<g class="mm-base">
    <ellipse cx="${cx}" cy="15" rx="9.5" ry="11.5"/>
    <path transform="translate(${cx} 0)" d="${BODY_HALF}"/><path transform="translate(${cx} 0) scale(-1 1)" d="${BODY_HALF}"/>
    <rect x="${cx - 1}" y="28" width="2" height="86" class="mm-seam"/>
  </g>`;
}

/** sets: { muscleId: Sätze } · days: Länge des Zeitraums */
export function muscleMap(sets, days = 7) {
  const part = (shapes, cx) => Object.entries(shapes).map(([m, ds]) => {
    const v = sets[m] || 0;
    const tip = `${muscleName(m)}: ${fmtDec(v, 1)} Sätze`;
    const p = ds.map(d => `<path d="${d}"/>`).join('');
    return `<g class="mm l${muscleLevel(v, days)}" data-tip="${esc(tip)}" data-m="${m}"><g transform="translate(${cx} 0)">${p}</g><g transform="translate(${cx} 0) scale(-1 1)">${p}</g></g>`;
  }).join('');
  return `<div class="muscle-map"><svg viewBox="0 0 240 222" width="100%">
    ${silhouette(60)}${part(MM_FRONT, 60)}
    ${silhouette(180)}${part(MM_BACK, 180)}
    <text x="60" y="220" class="mm-lbl" text-anchor="middle">vorne</text><text x="180" y="220" class="mm-lbl" text-anchor="middle">hinten</text>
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
