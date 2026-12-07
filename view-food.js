// view-food.js – Ernährung: Tagesübersicht, Mahlzeiten, Lebensmittel-Liste, Mahlzeitenfotos
import * as store from './store.js';
import {
  dayKey, shiftKey, relDay, fmtNum, fmtDec, parseNum, MEALS, mealForTime, nutrientsFor, sumNutrients, searchFoods, recentFoodIds,
  allFoods, foodById, FOODS, energy, latestWeight, kcalFromMacros, uid, logStreak, burnedOn,
} from './core.js';
import { icon } from './icons.js';
import { esc, A, moreBtn, openSheet, closeSheet, sheetHead, segmented, toggle, toast, confirmDialog, pickFile, progressBar, numField, hydratePhotos } from './ui.js';
import { ring } from './charts.js';
import { VIEWS, nav, render } from './nav.js';

let foodDay = dayKey(Date.now());
let lastVisit = Date.now();

VIEWS.food = {
  render() {
    const d = store.get();
    const now = Date.now();
    // Nach längerer Pause wieder auf heute springen
    if (now - lastVisit > 3 * 3600000) foodDay = dayKey(now);
    lastVisit = now;
    const entries = d.foodLog.filter(e => e.date === foodDay);
    const total = sumNutrients(entries);
    const w = latestWeight(d.weights);
    const en = w ? energy(d.profile, w.kg, now) : null;
    const burned = burnedOn(d, foodDay);
    const baseTarget = d.profile.kcalOverride || (en && en.target) || null;
    const target = baseTarget && d.settings.addTrainingKcal ? baseTarget + burned : baseTarget;
    const isToday = foodDay === dayKey(now);
    const streak = logStreak(d.foodLog, now);

    return `
    <header class="page-head">
      <div><p class="eyebrow">Ernährung</p><h1>${esc(relDay(foodDay, now))}</h1></div>
      ${moreBtn()}
    </header>

    <div class="day-nav">
      <button class="round sm" data-act="foodDay" data-d="-1" aria-label="Tag zurück">${icon('chevronLeft')}</button>
      <button class="day-nav-mid" data-act="foodPickDay"><span>${esc(relDay(foodDay, now))}</span>${icon('calendar')}<input type="date" value="${foodDay}" max="${dayKey(now)}" data-noswipe aria-label="Datum wählen"></button>
      <button class="round sm" data-act="foodDay" data-d="1" aria-label="Tag vor" ${isToday ? 'disabled' : ''}>${icon('chevronRight')}</button>
    </div>

    <section class="card kcal-card big">
      ${ring(target ? total.kcal / target : 0, { size: 128, stroke: 12, label: fmtNum(total.kcal), sub: target ? `von ${fmtNum(target)} kcal` : 'kcal', over: target && total.kcal > target * 1.05 })}
      <div class="kcal-info">
        ${target ? `<p class="kcal-left">${total.kcal <= target ? `<b>${fmtNum(target - total.kcal)}</b> kcal übrig` : `<b>${fmtNum(total.kcal - target)}</b> kcal über dem Ziel`}</p>` : `<button class="link small" data-act="openProfile">${icon('bolt')}Kalorienziel festlegen</button>`}
        <div class="macro-mini">
          ${macroRow('Eiweiß', total.p, en && en.protein, 'p')}
          ${macroRow('Kohlenhydrate', total.c, en && en.carbs, 'c')}
          ${macroRow('Fett', total.f, en && en.fat, 'f')}
        </div>
        ${burned ? `<p class="burn-line">${icon('flame')}Training: ≈ ${fmtNum(burned)} kcal verbrannt${d.settings.addTrainingKcal && baseTarget ? `, Ziel um ${fmtNum(burned)} kcal erhöht` : ''}</p>` : ''}
      </div>
    </section>

    ${MEALS.map(m => mealCard(m, entries.filter(e => e.meal === m.id), d)).join('')}

    <div class="food-foot">
      <span class="streak ${streak.current ? 'on' : ''}">${icon('flame')}<strong>${streak.current}</strong><span>${streak.current === 1 ? 'Tag' : 'Tage'} in Folge eingetragen</span></span>
      <button class="btn tonal" data-act="openFoods">${icon('list')}Meine Lebensmittel</button>
    </div>
    `;
  },
  mount(root) {
    const inp = root.querySelector('.day-nav-mid input');
    if (inp) inp.addEventListener('change', () => { if (inp.value) { foodDay = inp.value; render({ anim: 'fade' }); } });
  },
};

function macroRow(lbl, v, t, cls) {
  return `<div class="mm-row ${cls}"><span>${lbl}</span>${progressBar(t ? v / t : 0)}<b>${fmtNum(v)}${t ? `<small>/${fmtNum(t)}</small>` : ''} g</b></div>`;
}

function mealCard(m, list, d) {
  const sum = sumNutrients(list);
  const photos = d.mealPhotos.filter(p => p.date === foodDay && p.meal === m.id);
  const yesterday = d.foodLog.filter(e => e.date === shiftKey(foodDay, -1) && e.meal === m.id);
  return `<section class="card meal-card">
    <div class="meal-head">
      <div><h3>${m.name}</h3><small>${list.length ? `${fmtNum(sum.kcal)} kcal · ${fmtNum(sum.p)} g Eiweiß` : 'Noch nichts eingetragen'}</small></div>
      <button class="round sm tonal-round" data-act="mealPhoto" data-meal="${m.id}" aria-label="Foto der Mahlzeit">${icon('camera')}</button>
      <button class="round sm accent" data-act="addFood" data-meal="${m.id}" aria-label="${m.name}: Lebensmittel hinzufügen">${icon('plus')}</button>
    </div>
    ${photos.length ? `<div class="meal-photos hscroll" data-noswipe>${photos.map(p => `<button class="meal-photo" data-act="viewMealPhoto" data-id="${p.id}"><img data-photo="${esc(p.photoId)}" alt="Foto ${m.name}"></button>`).join('')}</div>` : ''}
    ${list.length ? `<div class="entries">${list.map(e => `
      <button class="entry" data-act="editEntry" data-id="${e.id}">
        <span class="en-txt"><strong>${esc(e.name)}</strong><small>${e.amount ? `${fmtDec(e.amount, 1)} ${esc(e.unit || 'g')}` : 'Schnelleintrag'} · E ${fmtDec(e.p, 1)} · K ${fmtDec(e.c, 1)} · F ${fmtDec(e.f, 1)}</small></span>
        <span class="en-kcal">${fmtNum(e.kcal)}<small>kcal</small></span>
      </button>`).join('')}</div>` : (yesterday.length ? `<button class="link small copy-meal" data-act="copyMeal" data-meal="${m.id}">${icon('copy')}Wie am Vortag (${fmtNum(sumNutrients(yesterday).kcal)} kcal)</button>` : '')}
  </section>`;
}

/* ---------- Lebensmittel hinzufügen ---------- */

export function addFoodSheet({ date = foodDay, meal = null } = {}) {
  const d = store.get();
  meal = meal || (date === dayKey(Date.now()) ? mealForTime(Date.now()) : 'lunch');
  const recent = recentFoodIds(d.foodLog);
  let query = '';
  const listHtml = () => {
    const res = searchFoods(allFoods(d), query, { favs: d.favFoods, recent }).slice(0, 60);
    if (!res.length) return `<p class="hint pad">Nichts gefunden. Leg „${esc(query)}“ als eigenes Lebensmittel an.</p>`;
    return res.map(f => foodRow(f, d)).join('');
  };
  openSheet(`
    ${sheetHead('Lebensmittel', { cancel: 'Schließen' })}
    <div class="form">
      ${segmented('meal', MEALS.map(m => [m.id, m.name.replace('Mittagessen', 'Mittag').replace('Abendessen', 'Abend')]), meal)}
      <div class="search">${icon('search')}<input class="input" id="food-q" placeholder="Suchen, z. B. Topfen" autocomplete="off" enterkeyhint="search"></div>
      <div class="action-row two">
        <button class="btn tonal sm" data-s="custom">${icon('plus')}Eigenes anlegen</button>
        <button class="btn tonal sm" data-s="quick">${icon('bolt')}Nur Kalorien</button>
      </div>
      <div class="food-list" id="food-list">${listHtml()}</div>
    </div>`, {
    tall: true,
    onMount(root, entry) {
      const q = root.querySelector('#food-q');
      const list = root.querySelector('#food-list');
      q.addEventListener('input', () => { query = q.value; list.innerHTML = listHtml(); });
      root.addEventListener('segchange', e => { if (e.detail.name === 'meal') meal = e.detail.value; });
      root.addEventListener('click', e => {
        const fav = e.target.closest('[data-fav]');
        if (fav) { toggleFav(fav.dataset.fav); fav.classList.toggle('on'); fav.innerHTML = icon(fav.classList.contains('on') ? 'starFill' : 'star'); return; }
        const pick = e.target.closest('[data-food]');
        if (pick) { amountSheet(foodById(d, pick.dataset.food), { date, meal }); return; }
        const s = e.target.closest('[data-s]');
        if (s && s.dataset.s === 'custom') customFoodSheet(null, { name: query, onSaved: f => amountSheet(f, { date, meal }) });
        if (s && s.dataset.s === 'quick') quickSheet({ date, meal, onDone: () => closeSheet(entry) });
      });
    },
  });
}

function foodRow(f, d) {
  const fav = d.favFoods.includes(f.id);
  return `<div class="food-row">
    <button class="fr-main" data-food="${f.id}"><strong>${esc(f.name)}${f.custom ? ' <span class="badge">eigen</span>' : ''}</strong>
      <small>${fmtNum(f.kcal)} kcal · E ${fmtDec(f.p, 1)} g je 100 ${f.unit}${f.portionName ? ` · ${esc(f.portionName)} ${fmtNum(f.portion)} ${f.unit}` : ''}</small></button>
    <button class="fav ${fav ? 'on' : ''}" data-fav="${f.id}" aria-label="Favorit">${icon(fav ? 'starFill' : 'star')}</button>
  </div>`;
}

function toggleFav(id) {
  store.update(d => { d.favFoods = d.favFoods.includes(id) ? d.favFoods.filter(x => x !== id) : [id, ...d.favFoods]; }, { silent: true });
}

/** Menge wählen und eintragen bzw. Eintrag bearbeiten */
export function amountSheet(food, { date = foodDay, meal = 'snack', entryId = null } = {}) {
  if (!food) return;
  const existing = entryId ? store.find('foodLog', entryId) : null;
  const hasPortion = !!(food.portionName && food.portion);
  let mode = existing ? (existing.portions ? 'portion' : 'amount') : (hasPortion ? 'portion' : 'amount');
  let value = existing ? (existing.portions || existing.amount) : (mode === 'portion' ? 1 : 100);
  const grams = () => mode === 'portion' ? value * food.portion : value;
  const preview = () => {
    const n = nutrientsFor(food, grams());
    return `<div class="np"><b>${fmtNum(n.kcal)}</b><small>kcal</small></div><div class="np"><b>${fmtDec(n.p, 1)}</b><small>Eiweiß</small></div><div class="np"><b>${fmtDec(n.c, 1)}</b><small>Kohlenh.</small></div><div class="np"><b>${fmtDec(n.f, 1)}</b><small>Fett</small></div>`;
  };
  const chips = () => (mode === 'portion' ? [0.5, 1, 1.5, 2, 3] : food.unit === 'ml' ? [100, 200, 250, 330, 500] : [25, 50, 100, 150, 200])
    .map(v => `<button class="chip ${v === value ? 'on' : ''}" data-v="${v}">${fmtDec(v, 1)}</button>`).join('');
  openSheet(`
    ${sheetHead(existing ? 'Eintrag bearbeiten' : 'Menge', { action: 'x', actionLabel: existing ? 'Sichern' : 'Hinzufügen' })}
    <div class="form">
      <h3 class="food-title">${esc(food.name)}</h3>
      <p class="hint">${fmtNum(food.kcal)} kcal · Eiweiß ${fmtDec(food.p, 1)} g · Kohlenhydrate ${fmtDec(food.c, 1)} g · Fett ${fmtDec(food.f, 1)} g je 100 ${food.unit}</p>
      ${hasPortion ? segmented('mode', [['portion', `${food.portionName} (${fmtNum(food.portion)} ${food.unit})`], ['amount', food.unit === 'ml' ? 'Milliliter' : 'Gramm']], mode) : ''}
      <div class="amount-row">${numField('f-amount', value, { unit: mode === 'portion' ? '×' : food.unit })}</div>
      <div class="chips" id="amount-chips">${chips()}</div>
      <div class="nutri-preview" id="np">${preview()}</div>
      ${existing ? '' : `<label class="lbl">Mahlzeit</label>${segmented('meal', MEALS.map(m => [m.id, m.name.replace('Mittagessen', 'Mittag').replace('Abendessen', 'Abend')]), meal)}`}
      ${existing ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Eintrag löschen</button>` : ''}
    </div>`, {
    onMount(root, entry) {
      const inp = root.querySelector('#f-amount');
      const unit = root.querySelector('.num-field span');
      const refresh = () => { root.querySelector('#np').innerHTML = preview(); root.querySelector('#amount-chips').innerHTML = chips(); };
      inp.addEventListener('input', () => { const v = parseNum(inp.value); value = isNaN(v) ? 0 : v; root.querySelector('#np').innerHTML = preview(); });
      root.addEventListener('segchange', e => {
        if (e.detail.name === 'meal') meal = e.detail.value;
        if (e.detail.name === 'mode') {
          const g = grams();
          mode = e.detail.value;
          value = mode === 'portion' ? Math.round((g / food.portion) * 10) / 10 || 1 : Math.round(g);
          inp.value = String(value).replace('.', ',');
          unit.textContent = mode === 'portion' ? '×' : food.unit;
          refresh();
        }
      });
      root.addEventListener('click', async e => {
        const c = e.target.closest('[data-v]');
        if (c) { value = Number(c.dataset.v); inp.value = String(value).replace('.', ','); refresh(); return; }
        if (e.target.closest('[data-act="x"]')) {
          e.stopPropagation();
          if (!(grams() > 0)) { toast('Bitte eine Menge eingeben', { icon: 'info' }); return; }
          const n = nutrientsFor(food, grams());
          const fields = { foodId: food.id, name: food.name, amount: Math.round(grams() * 10) / 10, unit: food.unit, portions: mode === 'portion' ? value : null, ...n };
          if (existing) store.patch('foodLog', existing.id, fields);
          else store.add('foodLog', { date, meal, at: Date.now(), ...fields });
          closeAllFoodSheets();
          toast(existing ? 'Gespeichert' : `${food.name} eingetragen`);
          return;
        }
        if (e.target.closest('[data-s="del"]')) {
          store.remove('foodLog', existing.id);
          closeSheet(entry);
          toast('Gelöscht', { icon: 'trash' });
        }
      });
    },
  });
}

function closeAllFoodSheets() {
  // Mengen- und Suchfenster schließen
  document.querySelectorAll('.sheet-wrap').forEach(() => closeSheet());
}

/** Nur Kalorien (und optional Makros) eintragen */
function quickSheet({ date, meal, entryId = null, onDone }) {
  const ex = entryId ? store.find('foodLog', entryId) : null;
  openSheet(`
    ${sheetHead(ex ? 'Schnelleintrag' : 'Nur Kalorien', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl" for="q-name">Bezeichnung</label>
      <input id="q-name" class="input" placeholder="z. B. Mittagsmenü Kantine" value="${esc(ex ? ex.name : '')}">
      <label class="lbl" for="q-kcal">Kalorien</label>${numField('q-kcal', ex ? ex.kcal : '', { unit: 'kcal', decimal: false })}
      <div class="row3">
        <div><label class="lbl" for="q-p">Eiweiß</label>${numField('q-p', ex ? ex.p : '', { unit: 'g' })}</div>
        <div><label class="lbl" for="q-c">Kohlenh.</label>${numField('q-c', ex ? ex.c : '', { unit: 'g' })}</div>
        <div><label class="lbl" for="q-f">Fett</label>${numField('q-f', ex ? ex.f : '', { unit: 'g' })}</div>
      </div>
      ${ex ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Eintrag löschen</button>` : ''}
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        if (e.target.closest('[data-s="del"]')) { store.remove('foodLog', ex.id); closeSheet(entry); return; }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const num = id => { const v = parseNum(root.querySelector(id).value); return isNaN(v) ? 0 : v; };
        let kcal = num('#q-kcal');
        const p = num('#q-p'), c = num('#q-c'), f = num('#q-f');
        if (!kcal && (p || c || f)) kcal = kcalFromMacros(p, c, f);
        if (!kcal) { toast('Bitte Kalorien eingeben', { icon: 'info' }); return; }
        const fields = { name: root.querySelector('#q-name').value.trim() || 'Schnelleintrag', kcal: Math.round(kcal), p, c, f, amount: null, foodId: null };
        if (ex) store.patch('foodLog', ex.id, fields);
        else store.add('foodLog', { date, meal, at: Date.now(), ...fields });
        closeSheet(entry);
        if (onDone) onDone();
        toast('Eingetragen');
      });
    },
  });
}

/** Eigenes Lebensmittel anlegen oder bearbeiten */
export function customFoodSheet(foodId = null, { name = '', onSaved = null, copyOf = null } = {}) {
  const d = store.get();
  const ex = foodId ? d.customFoods.find(f => f.id === foodId) : null;
  const f = ex || (copyOf ? { ...copyOf, name: copyOf.name } : { name, unit: 'g', kcal: '', p: '', c: '', f: '', portionName: '', portion: '' });
  let unit = f.unit || 'g';
  let fav = ex ? d.favFoods.includes(ex.id) : true;
  openSheet(`
    ${sheetHead(ex ? 'Lebensmittel bearbeiten' : 'Eigenes Lebensmittel', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl" for="cf-name">Name</label>
      <input id="cf-name" class="input" value="${esc(f.name)}" placeholder="z. B. Omas Topfenstrudel">
      <label class="lbl">Angaben je</label>
      ${segmented('unit', [['g', '100 g'], ['ml', '100 ml']], unit)}
      <p class="hint">Die Werte stehen auf der Verpackung unter „Nährwerte pro 100 g“.</p>
      <div class="row2">
        <div><label class="lbl" for="cf-kcal">Kalorien</label>${numField('cf-kcal', f.kcal, { unit: 'kcal' })}</div>
        <div><label class="lbl" for="cf-p">Eiweiß</label>${numField('cf-p', f.p, { unit: 'g' })}</div>
        <div><label class="lbl" for="cf-c">Kohlenhydrate</label>${numField('cf-c', f.c, { unit: 'g' })}</div>
        <div><label class="lbl" for="cf-f">Fett</label>${numField('cf-f', f.f, { unit: 'g' })}</div>
      </div>
      <div class="note" id="cf-check" hidden>${icon('info')}<span></span></div>
      <label class="lbl">Portion <small>(optional)</small></label>
      <div class="row2">
        <input id="cf-pname" class="input" value="${esc(f.portionName || '')}" placeholder="z. B. Stück">
        ${numField('cf-portion', f.portion, { unit, cls: 'pf' })}
      </div>
      <div class="g-row"><span class="g-lbl">${icon('star')}Favorit</span>${toggle('fav', fav)}</div>
      ${ex ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Lebensmittel löschen</button>` : ''}
    </div>`, {
    onMount(root, entry) {
      const num = id => { const v = parseNum(root.querySelector(id).value); return isNaN(v) ? null : v; };
      const check = () => {
        const k = num('#cf-kcal'), p = num('#cf-p') || 0, c = num('#cf-c') || 0, fa = num('#cf-f') || 0;
        const box = root.querySelector('#cf-check');
        const calc = kcalFromMacros(p, c, fa);
        if (k && (p || c || fa) && Math.abs(calc - k) > Math.max(40, k * 0.2)) {
          box.hidden = false;
          box.querySelector('span').textContent = `Aus den Makros ergeben sich etwa ${fmtNum(calc)} kcal. Bitte prüfe die Werte.`;
        } else box.hidden = true;
      };
      root.querySelectorAll('input').forEach(i => i.addEventListener('input', check));
      root.addEventListener('segchange', e => { if (e.detail.name === 'unit') { unit = e.detail.value; root.querySelector('.pf span').textContent = unit; } });
      root.addEventListener('togglechange', e => { if (e.detail.name === 'fav') fav = e.detail.on; });
      root.addEventListener('click', async e => {
        if (e.target.closest('[data-s="del"]')) {
          if (!(await confirmDialog({ title: 'Lebensmittel löschen?', text: 'Bisherige Einträge bleiben erhalten.', ok: 'Löschen', danger: true }))) return;
          store.update(dd => { dd.customFoods = dd.customFoods.filter(x => x.id !== ex.id); dd.favFoods = dd.favFoods.filter(x => x !== ex.id); });
          closeSheet(entry);
          return;
        }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const nm = root.querySelector('#cf-name').value.trim();
        let kcal = num('#cf-kcal');
        const p = num('#cf-p') || 0, c = num('#cf-c') || 0, fa = num('#cf-f') || 0;
        if (!nm) { toast('Bitte einen Namen eingeben', { icon: 'info' }); return; }
        if (kcal == null) kcal = kcalFromMacros(p, c, fa);
        const food = {
          id: ex ? ex.id : 'c-' + uid(), custom: true, name: nm, unit, kcal, p, c, f: fa,
          portionName: root.querySelector('#cf-pname').value.trim() || null, portion: num('#cf-portion') || null,
        };
        if (!food.portionName || !food.portion) { food.portionName = null; food.portion = null; }
        store.update(dd => {
          if (ex) Object.assign(dd.customFoods.find(x => x.id === ex.id), food); else dd.customFoods.push(food);
          dd.favFoods = dd.favFoods.filter(x => x !== food.id);
          if (fav) dd.favFoods.unshift(food.id);
        });
        closeSheet(entry);
        toast(ex ? 'Gespeichert' : `${nm} angelegt`);
        if (onSaved) setTimeout(() => onSaved(food), 250);
      });
    },
  });
}

/* ---------- Meine Lebensmittel (Liste) ---------- */

let foodsFilter = 'all';
let foodsQuery = '';

VIEWS.foods = {
  render() {
    const d = store.get();
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Ernährung</button>
      <button class="round sm accent" data-act="newCustomFood" aria-label="Eigenes Lebensmittel">${icon('plus')}</button></header>
    <header class="page-head"><div><p class="eyebrow">${fmtNum(allFoods(d).length)} Einträge</p><h1>Lebensmittel</h1></div></header>
    ${segmented('ff', [['all', 'Alle'], ['fav', 'Favoriten'], ['own', 'Eigene']], foodsFilter)}
    <div class="search">${icon('search')}<input class="input" id="foods-q" placeholder="Suchen" value="${esc(foodsQuery)}" autocomplete="off"></div>
    <section class="card food-list plain" id="foods-list">${foodsList(d)}</section>
    ${d.hiddenFoods.length ? `<button class="link small center" data-act="unhideFoods">${d.hiddenFoods.length} ausgeblendete wieder anzeigen</button>` : ''}
    <p class="hint center">Stern antippen = Favorit. Favoriten stehen beim Eintragen ganz oben.</p>`;
  },
  mount(root) {
    root.addEventListener('segchange', e => { if (e.detail.name === 'ff') { foodsFilter = e.detail.value; root.querySelector('#foods-list').innerHTML = foodsList(store.get()); } });
    const q = root.querySelector('#foods-q');
    q.addEventListener('input', () => { foodsQuery = q.value; root.querySelector('#foods-list').innerHTML = foodsList(store.get()); });
    root.querySelector('#foods-list').addEventListener('click', e => {
      const fav = e.target.closest('[data-fav]');
      if (fav) { toggleFav(fav.dataset.fav); fav.classList.toggle('on'); fav.innerHTML = icon(fav.classList.contains('on') ? 'starFill' : 'star'); return; }
      const pick = e.target.closest('[data-food]');
      if (pick) foodInfo(pick.dataset.food);
    });
  },
};

function foodsList(d) {
  let list = searchFoods(allFoods(d), foodsQuery, { favs: d.favFoods });
  if (foodsFilter === 'fav') list = list.filter(f => d.favFoods.includes(f.id));
  if (foodsFilter === 'own') list = list.filter(f => f.custom);
  if (!list.length) return `<p class="hint pad">${foodsFilter === 'own' ? 'Noch keine eigenen Lebensmittel. Tippe oben auf +.' : 'Keine Treffer.'}</p>`;
  return list.map(f => foodRow(f, d)).join('');
}

function foodInfo(id) {
  const d = store.get();
  const f = foodById(d, id);
  if (!f) return;
  if (f.custom) { customFoodSheet(f.id); return; }
  openSheet(`
    ${sheetHead(f.name, { cancel: 'Schließen' })}
    <div class="form">
      <div class="nutri-preview"><div class="np"><b>${fmtNum(f.kcal)}</b><small>kcal</small></div><div class="np"><b>${fmtDec(f.p, 1)}</b><small>Eiweiß</small></div><div class="np"><b>${fmtDec(f.c, 1)}</b><small>Kohlenh.</small></div><div class="np"><b>${fmtDec(f.f, 1)}</b><small>Fett</small></div></div>
      <p class="hint">Werte je 100 ${f.unit}${f.portionName ? ` · ${f.portionName}: ${fmtNum(f.portion)} ${f.unit}` : ''}. Mitgelieferte Durchschnittswerte, die echten Werte können je nach Produkt abweichen.</p>
      <button class="btn tonal" data-s="copy">${icon('copy')}Als eigenes kopieren und anpassen</button>
      <button class="btn ghost" data-s="hide">${icon('eye')}Aus der Liste ausblenden</button>
    </div>`, {
    onMount(root, entry) {
      root.addEventListener('click', e => {
        const s = e.target.closest('[data-s]');
        if (!s) return;
        closeSheet(entry);
        if (s.dataset.s === 'copy') setTimeout(() => customFoodSheet(null, { copyOf: { ...f, name: f.name + ' (eigen)' } }), 250);
        if (s.dataset.s === 'hide') { store.update(dd => { dd.hiddenFoods.push(f.id); dd.favFoods = dd.favFoods.filter(x => x !== f.id); }); toast('Ausgeblendet'); }
      });
    },
  });
}

/* ---------- Mahlzeitenfotos ---------- */

async function addMealPhoto(meal) {
  const file = await pickFile('image/*');
  if (!file) return;
  try {
    const photoId = await store.savePhotoFile(file);
    store.add('mealPhotos', { date: foodDay, meal, photoId, at: Date.now() });
    toast('Foto gespeichert');
  } catch (e) { toast(e.message || 'Foto konnte nicht gespeichert werden', { icon: 'info' }); }
}

function viewMealPhoto(id) {
  const p = store.find('mealPhotos', id);
  if (!p) return;
  const meal = MEALS.find(m => m.id === p.meal);
  openSheet(`
    ${sheetHead(`${meal ? meal.name : 'Mahlzeit'} · ${relDay(p.date)}`, { cancel: 'Schließen' })}
    <div class="form"><img class="photo-full" data-photo="${esc(p.photoId)}" alt="">
    <button class="btn ghost danger" data-s="del">${icon('trash')}Foto löschen</button></div>`, {
    onMount(root, entry) {
      hydratePhotos(root);
      root.addEventListener('click', async e => {
        if (!e.target.closest('[data-s="del"]')) return;
        if (!(await confirmDialog({ title: 'Foto löschen?', ok: 'Löschen', danger: true }))) return;
        await store.deletePhoto(p.photoId);
        store.remove('mealPhotos', p.id);
        closeSheet(entry);
      });
    },
  });
}

Object.assign(A, {
  foodDay: el => { foodDay = shiftKey(foodDay, Number(el.dataset.d)); if (foodDay > dayKey(Date.now())) foodDay = dayKey(Date.now()); render({ anim: 'fade' }); },
  foodPickDay: (el, e) => { const i = el.querySelector('input'); if (i && e.target !== i) { try { i.showPicker(); } catch { i.focus(); } } },
  addFood: el => addFoodSheet({ meal: el.dataset.meal }),
  editEntry: el => {
    const e = store.find('foodLog', el.dataset.id);
    if (!e) return;
    const f = e.foodId ? foodById(store.get(), e.foodId) : null;
    if (f) amountSheet(f, { entryId: e.id, date: e.date, meal: e.meal });
    else quickSheet({ date: e.date, meal: e.meal, entryId: e.id });
  },
  copyMeal: el => {
    const d = store.get();
    const src = d.foodLog.filter(e => e.date === shiftKey(foodDay, -1) && e.meal === el.dataset.meal);
    store.update(dd => { for (const e of src) dd.foodLog.push({ ...e, id: uid(), date: foodDay, at: Date.now() }); });
    toast(`${src.length} Einträge übernommen`);
  },
  mealPhoto: el => addMealPhoto(el.dataset.meal),
  viewMealPhoto: el => viewMealPhoto(el.dataset.id),
  openFoods: () => nav.push('foods'),
  newCustomFood: () => customFoodSheet(),
  unhideFoods: () => store.update(d => { d.hiddenFoods = []; }),
});

export function setFoodDay(key) { foodDay = key; lastVisit = Date.now(); }
export { FOODS };
