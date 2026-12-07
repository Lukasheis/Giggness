// body.js – Gewicht, Körpermaße, Körperbilder mit PIN-Sperre und Vorher/Nachher-Vergleich
import * as store from './store.js';
import { dayKey, keyToTs, fmtDate, fmtDec, parseNum, uid, hashPin, isValidPin, MEASURES, latestWeight, latestMeasure, relDay, fmtW, wU, toW, fromW, lenU, toLen, fromLen } from './core.js';
import { icon } from './icons.js';
import { esc, A, openSheet, closeSheet, sheetHead, segmented, toast, confirmDialog, numField, pickFile, hydratePhotos } from './ui.js';
import { VIEWS, nav, render } from './nav.js';

/* ---------- Gewicht ---------- */

const r1 = v => v == null ? v : Math.round(v * 10) / 10;

export function weightSheet(id = null) {
  const d = store.get();
  const ex = id ? store.find('weights', id) : null;
  const last = latestWeight(d.weights);
  openSheet(`
    ${sheetHead(ex ? 'Gewicht bearbeiten' : 'Gewicht eintragen', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <div class="big-num">${numField('w-kg', ex ? r1(toW(ex.kg)) : (last ? r1(toW(last.kg)) : ''), { unit: wU(), placeholder: wU() === 'lb' ? '165,0' : '75,0' })}</div>
      <div class="chips center-chips">${[-0.5, -0.1, 0.1, 0.5].map(v => `<button class="chip" data-step="${v}">${v > 0 ? '+' : '−'}${fmtDec(Math.abs(v), 1)}</button>`).join('')}</div>
      <label class="lbl" for="w-date">Datum</label>
      <input id="w-date" class="input" type="date" value="${ex ? ex.date : dayKey(Date.now())}" max="${dayKey(Date.now())}">
      <p class="hint">Tipp: Wieg dich morgens nach dem Aufstehen, dann sind die Werte gut vergleichbar.</p>
      ${ex ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Eintrag löschen</button>` : ''}
    </div>`, {
    onMount(root, entry) {
      const inp = root.querySelector('#w-kg');
      root.addEventListener('click', async e => {
        const st = e.target.closest('[data-step]');
        if (st) { const v = parseNum(inp.value) || 0; inp.value = fmtDec(Math.max(0, v + Number(st.dataset.step)), 1); return; }
        if (e.target.closest('[data-s="del"]')) { store.remove('weights', ex.id); closeSheet(entry); toast('Gelöscht', { icon: 'trash' }); return; }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const kg = Math.round(fromW(parseNum(inp.value)) * 100) / 100;
        if (isNaN(kg) || kg < 20 || kg > 400) { toast('Bitte ein gültiges Gewicht eingeben', { icon: 'info' }); return; }
        const date = root.querySelector('#w-date').value || dayKey(Date.now());
        store.update(dd => {
          if (ex) Object.assign(dd.weights.find(x => x.id === ex.id), { kg, date });
          else {
            const same = dd.weights.find(x => x.date === date);
            if (same) { same.kg = kg; same.at = Date.now(); } else dd.weights.push({ id: uid(), date, kg, at: Date.now() });
          }
        });
        closeSheet(entry);
        toast(`${fmtW(kg, 1)} gespeichert`);
      });
    },
  });
}

/* ---------- Körpermaße ---------- */

export function measureSheet(id = null) {
  const d = store.get();
  const ex = id ? store.find('measures', id) : null;
  openSheet(`
    ${sheetHead(ex ? 'Maße bearbeiten' : 'Körpermaße', { action: 'x', actionLabel: 'Sichern' })}
    <div class="form">
      <label class="lbl" for="m-date">Datum</label>
      <input id="m-date" class="input" type="date" value="${ex ? ex.date : dayKey(Date.now())}" max="${dayKey(Date.now())}">
      <p class="hint">Trag nur ein, was du gemessen hast. Grau steht dein letzter Wert.</p>
      <div class="row2">${MEASURES.map(m => {
        const last = latestMeasure(d.measures, m.id);
        return `<div><label class="lbl" for="m-${m.id}">${m.name}</label>${numField('m-' + m.id, ex && ex[m.id] != null ? (m.unit ? ex[m.id] : r1(toLen(ex[m.id]))) : '', { unit: m.unit || lenU(), placeholder: last ? fmtDec(m.unit ? last.value : toLen(last.value), 1) : '' })}</div>`;
      }).join('')}</div>
      <div class="note">${icon('info')}<span>Messen: Taille auf Höhe des Nabels, Hüfte an der breitesten Stelle, Arm und Oberschenkel an der dicksten Stelle, immer locker und entspannt.</span></div>
      ${ex ? `<button class="btn ghost danger" data-s="del">${icon('trash')}Eintrag löschen</button>` : ''}
    </div>`, {
    tall: true,
    onMount(root, entry) {
      root.addEventListener('click', e => {
        if (e.target.closest('[data-s="del"]')) { store.remove('measures', ex.id); closeSheet(entry); return; }
        if (!e.target.closest('[data-act="x"]')) return;
        e.stopPropagation();
        const vals = {};
        for (const m of MEASURES) { const v = parseNum(root.querySelector('#m-' + m.id).value); if (!isNaN(v) && v > 0) vals[m.id] = m.unit ? v : Math.round(fromLen(v) * 10) / 10; }
        if (!Object.keys(vals).length) { toast('Bitte mindestens einen Wert eingeben', { icon: 'info' }); return; }
        const date = root.querySelector('#m-date').value || dayKey(Date.now());
        if (ex) store.update(dd => { const x = dd.measures.find(y => y.id === ex.id); for (const m of MEASURES) delete x[m.id]; Object.assign(x, vals, { date }); });
        else store.add('measures', { date, ...vals, at: Date.now() });
        closeSheet(entry);
        toast('Maße gespeichert');
      });
    },
  });
}

/* ---------- PIN-Sperre für Körperbilder ---------- */

let unlockedAt = 0;
const UNLOCK_MS = 10 * 60000;

export function isUnlocked() {
  const s = store.get().settings;
  if (!s.pinHash) return false;
  return Date.now() - unlockedAt < UNLOCK_MS;
}

export function hasPin() { return !!store.get().settings.pinHash; }

export function relock() {
  if (!unlockedAt) return;
  unlockedAt = 0;
  const cur = nav.current;
  if (cur && (cur.name === 'photos' || cur.name === 'compare')) nav.resetTo('progress');
}

/** Führt fn aus, sobald entsperrt ist (legt beim ersten Mal eine PIN an) */
export function requireUnlock(fn) {
  if (!hasPin()) { pinScreen('setup', fn); return; }
  if (isUnlocked()) { unlockedAt = Date.now(); fn(); return; }
  pinScreen('unlock', fn);
}

let failCount = 0, blockedUntil = 0;

export function pinScreen(mode, onOk) {
  // mode: unlock | setup | change
  let step = mode === 'change' ? 'old' : mode === 'setup' ? 'new' : 'unlock';
  let first = '';
  let pin = '';
  const el = document.createElement('div');
  el.className = 'pin-screen';
  const title = () => ({ unlock: 'Körperbilder entsperren', old: 'Aktuelle PIN', new: 'Neue PIN festlegen', confirm: 'PIN wiederholen' }[step]);
  const sub = () => ({ unlock: 'Gib deine 4-stellige PIN ein.', old: 'Zur Sicherheit zuerst die aktuelle PIN.', new: 'Deine Körperbilder sind nur mit dieser PIN sichtbar.', confirm: 'Bitte noch einmal eingeben.' }[step]);
  const draw = () => {
    el.innerHTML = `<div class="pin-bg"><i></i><i></i></div>
      <button class="link pin-cancel" data-p="cancel">Abbrechen</button>
      <div class="pin-top"><div class="pin-lock">${icon('lock')}</div><h2>${title()}</h2><p>${sub()}</p>
        <div class="pin-dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>
        <p class="pin-err" hidden></p></div>
      <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}
        ${step === 'unlock' ? '<button class="pin-small" data-p="forgot">Vergessen?</button>' : '<span></span>'}<button data-n="0">0</button><button class="pin-small" data-p="del" aria-label="Löschen">${icon('chevronLeft')}</button></div>`;
  };
  const dots = () => el.querySelectorAll('.pin-dots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
  const err = msg => {
    const e = el.querySelector('.pin-err');
    e.textContent = msg; e.hidden = false;
    const box = el.querySelector('.pin-dots');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    pin = ''; dots();
  };
  const close = ok => { el.classList.remove('open'); setTimeout(() => el.remove(), 300); if (ok && onOk) onOk(); };
  const s = () => store.get().settings;
  const complete = () => {
    if (step === 'unlock' || step === 'old') {
      if (Date.now() < blockedUntil) { err(`Zu viele Versuche. Bitte ${Math.ceil((blockedUntil - Date.now()) / 1000)} s warten.`); return; }
      if (hashPin(pin, s().pinSalt) !== s().pinHash) {
        failCount++;
        if (failCount >= 5) { blockedUntil = Date.now() + 30000; failCount = 0; }
        err('Falsche PIN'); return;
      }
      failCount = 0;
      if (step === 'unlock') { unlockedAt = Date.now(); close(true); return; }
      step = 'new'; pin = ''; draw(); return;
    }
    if (step === 'new') { first = pin; pin = ''; step = 'confirm'; draw(); return; }
    if (step === 'confirm') {
      if (pin !== first) { step = 'new'; first = ''; draw(); err('Die PINs stimmen nicht überein. Bitte neu festlegen.'); return; }
      const salt = uid();
      store.update(d => { d.settings.pinSalt = salt; d.settings.pinHash = hashPin(pin, salt); }, { silent: true });
      unlockedAt = Date.now();
      toast('PIN gespeichert', { icon: 'lock' });
      close(true);
    }
  };
  draw();
  el.addEventListener('click', async e => {
    const n = e.target.closest('[data-n]');
    if (n) {
      if (pin.length >= 4) return;
      pin += n.dataset.n; dots();
      if (pin.length === 4 && isValidPin(pin)) setTimeout(complete, 120);
      return;
    }
    const p = e.target.closest('[data-p]');
    if (!p) return;
    if (p.dataset.p === 'del') { pin = pin.slice(0, -1); dots(); }
    if (p.dataset.p === 'cancel') close(false);
    if (p.dataset.p === 'forgot') {
      const ok = await confirmDialog({ title: 'PIN vergessen?', text: 'Die PIN lässt sich nur zurücksetzen, indem alle Körperbilder gelöscht werden. Gewicht, Maße und alles andere bleiben erhalten.', ok: 'Bilder löschen', danger: true });
      if (!ok) return;
      const d = store.get();
      for (const ph of d.bodyPhotos) await store.deletePhoto(ph.photoId);
      store.update(dd => { dd.bodyPhotos = []; dd.settings.pinHash = null; dd.settings.pinSalt = null; });
      close(false);
      toast('Körperbilder gelöscht, PIN zurückgesetzt', { icon: 'trash' });
    }
  });
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('open'));
}

export function removePin() {
  pinScreen('unlock', () => {
    store.update(d => { d.settings.pinHash = null; d.settings.pinSalt = null; });
    toast('PIN entfernt');
  });
}

/* ---------- Körperbilder ---------- */

export const POSES = [['front', 'Vorne'], ['side', 'Seite'], ['back', 'Hinten']];

export function addBodyPhoto() {
  requireUnlock(() => {
    let pose = 'front';
    openSheet(`
      ${sheetHead('Körperbild', { cancel: 'Abbrechen' })}
      <div class="form">
        <label class="lbl">Ansicht</label>
        ${segmented('pose', POSES, pose)}
        <label class="lbl" for="bp-date">Datum</label>
        <input id="bp-date" class="input" type="date" value="${dayKey(Date.now())}" max="${dayKey(Date.now())}">
        <div class="note">${icon('info')}<span>Für gute Vergleiche: gleiches Licht, gleicher Abstand, gleiche Haltung. Am besten morgens vor einer hellen Wand.</span></div>
        <button class="btn primary big" data-s="pick">${icon('camera')}Foto aufnehmen oder wählen</button>
      </div>`, {
      onMount(root, entry) {
        root.addEventListener('segchange', e => { if (e.detail.name === 'pose') pose = e.detail.value; });
        root.addEventListener('click', async e => {
          if (!e.target.closest('[data-s="pick"]')) return;
          const file = await pickFile('image/*');
          if (!file) return;
          try {
            const photoId = await store.savePhotoFile(file);
            const date = root.querySelector('#bp-date').value || dayKey(Date.now());
            store.add('bodyPhotos', { date, pose, photoId, at: Date.now() });
            closeSheet(entry);
            toast('Körperbild gespeichert', { icon: 'lock' });
            if (nav.current.name !== 'photos') nav.push('photos');
          } catch (err) { toast(err.message || 'Foto konnte nicht gespeichert werden', { icon: 'info' }); }
        });
      },
    });
  });
}

let photoPose = 'front';

VIEWS.photos = {
  render() {
    if (!isUnlocked()) return `<header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header>
      <section class="card hero-empty"><div class="hero-art">${icon('lock')}</div><h2>Gesperrt</h2><button class="btn primary" data-act="openPhotos">Entsperren</button></section>`;
    unlockedAt = Date.now();
    const d = store.get();
    const list = d.bodyPhotos.filter(p => p.pose === photoPose).sort((a, b) => b.date.localeCompare(a.date));
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Körper</button>
      <button class="round sm" data-act="lockPhotos" aria-label="Sperren">${icon('lock')}</button></header>
    <header class="page-head"><div><p class="eyebrow">Privat · mit PIN</p><h1>Körperbilder</h1></div>
      <button class="round accent" data-act="addBodyPhoto" aria-label="Foto hinzufügen">${icon('plus')}</button></header>
    ${segmented('pose', POSES, photoPose)}
    ${list.length >= 2 ? `<button class="btn primary" data-act="openCompare">${icon('compare')}Vorher / Nachher vergleichen</button>` : ''}
    ${list.length ? `<div class="photo-grid">${list.map(p => `<button class="pg-item" data-act="viewBodyPhoto" data-id="${p.id}"><img data-photo="${esc(p.photoId)}" alt=""><span>${fmtDate(keyToTs(p.date), { year: false })}</span></button>`).join('')}</div>`
      : `<p class="hint pad">Noch keine Bilder in der Ansicht „${POSES.find(x => x[0] === photoPose)[1]}“.</p>`}
    <p class="hint center">Die Bilder liegen nur auf diesem Gerät. Die PIN schützt vor neugierigen Blicken in der App, sie verschlüsselt die Bilder aber nicht. Im Backup sind die Bilder enthalten.</p>`;
  },
  mount(root) {
    root.addEventListener('segchange', e => { if (e.detail.name === 'pose') { photoPose = e.detail.value; render({ anim: 'fade' }); } });
  },
};

let cmp = { a: null, b: null };

VIEWS.compare = {
  render() {
    if (!isUnlocked()) return VIEWS.photos.render();
    unlockedAt = Date.now();
    const d = store.get();
    const list = d.bodyPhotos.filter(p => p.pose === photoPose).sort((a, b) => a.date.localeCompare(b.date));
    if (list.length < 2) return `<header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header><p class="hint">Für den Vergleich braucht es mindestens zwei Bilder derselben Ansicht.</p>`;
    let a = list.find(p => p.id === cmp.a) || list[0];
    let b = list.find(p => p.id === cmp.b) || list[list.length - 1];
    const wAt = key => { const w = d.weights.filter(x => x.date <= key).sort((x, y) => x.date.localeCompare(y.date)).pop(); return w ? fmtW(w.kg, 1) : ''; };
    const days = Math.round((keyToTs(b.date) - keyToTs(a.date)) / 86400000);
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Bilder</button></header>
    <header class="page-head"><div><p class="eyebrow">${POSES.find(x => x[0] === photoPose)[1]} · ${days} Tage dazwischen</p><h1>Vergleich</h1></div></header>
    <div class="compare" data-noswipe>
      <img class="cmp-after" data-photo="${esc(b.photoId)}" alt="Nachher">
      <div class="cmp-before"><img data-photo="${esc(a.photoId)}" alt="Vorher"></div>
      <div class="cmp-handle"><span>${icon('compare')}</span></div>
      <span class="cmp-tag l">Vorher</span><span class="cmp-tag r">Nachher</span>
      <input type="range" min="0" max="100" value="50" class="cmp-range" aria-label="Vorher/Nachher verschieben">
    </div>
    <div class="cmp-pick">
      <div><p class="lbl">Vorher</p><div class="cmp-strip hscroll" data-noswipe>${list.map(p => `<button class="cs ${p.id === a.id ? 'on' : ''}" data-act="cmpPick" data-side="a" data-id="${p.id}"><img data-photo="${esc(p.photoId)}" alt=""><small>${fmtDate(keyToTs(p.date), { year: false })}</small></button>`).join('')}</div>
        <p class="hint">${fmtDate(keyToTs(a.date))}${wAt(a.date) ? ' · ' + wAt(a.date) : ''}</p></div>
      <div><p class="lbl">Nachher</p><div class="cmp-strip hscroll" data-noswipe>${list.map(p => `<button class="cs ${p.id === b.id ? 'on' : ''}" data-act="cmpPick" data-side="b" data-id="${p.id}"><img data-photo="${esc(p.photoId)}" alt=""><small>${fmtDate(keyToTs(p.date), { year: false })}</small></button>`).join('')}</div>
        <p class="hint">${fmtDate(keyToTs(b.date))}${wAt(b.date) ? ' · ' + wAt(b.date) : ''}</p></div>
    </div>`;
  },
  mount(root) {
    const box = root.querySelector('.compare');
    if (!box) return;
    const range = box.querySelector('.cmp-range');
    const set = v => { box.style.setProperty('--pos', v + '%'); };
    set(50);
    range.addEventListener('input', () => set(range.value));
    // Direktes Ziehen am Bild
    const move = x => { const r = box.getBoundingClientRect(); const v = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)); range.value = v; set(v); };
    box.addEventListener('touchmove', e => { move(e.touches[0].clientX); }, { passive: true });
    box.addEventListener('touchstart', e => { move(e.touches[0].clientX); }, { passive: true });
    box.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { move(e.clientX); const mm = ev => move(ev.clientX); const up = () => { removeEventListener('pointermove', mm); removeEventListener('pointerup', up); }; addEventListener('pointermove', mm); addEventListener('pointerup', up); } });
  },
};

function viewBodyPhoto(id) {
  const p = store.find('bodyPhotos', id);
  if (!p) return;
  openSheet(`
    ${sheetHead(relDay(p.date), { cancel: 'Schließen' })}
    <div class="form"><img class="photo-full" data-photo="${esc(p.photoId)}" alt="">
      <button class="btn ghost danger" data-s="del">${icon('trash')}Bild löschen</button></div>`, {
    onMount(root, entry) {
      hydratePhotos(root);
      root.addEventListener('click', async e => {
        if (!e.target.closest('[data-s="del"]')) return;
        if (!(await confirmDialog({ title: 'Bild löschen?', text: 'Das Bild wird endgültig von diesem Gerät gelöscht.', ok: 'Löschen', danger: true }))) return;
        await store.deletePhoto(p.photoId);
        store.remove('bodyPhotos', p.id);
        closeSheet(entry);
      });
    },
  });
}

Object.assign(A, {
  openPhotos: () => requireUnlock(() => { if (nav.current.name === 'photos') render(); else nav.push('photos'); }),
  addBodyPhoto: () => addBodyPhoto(),
  lockPhotos: () => { unlockedAt = 0; nav.back(); toast('Gesperrt', { icon: 'lock' }); },
  openCompare: () => { cmp = { a: null, b: null }; nav.push('compare'); },
  cmpPick: el => { cmp[el.dataset.side] = el.dataset.id; render(); },
  viewBodyPhoto: el => viewBodyPhoto(el.dataset.id),
  addWeight: () => weightSheet(),
  editWeight: el => weightSheet(el.dataset.id),
  addMeasure: () => measureSheet(),
  editMeasure: el => measureSheet(el.dataset.id),
});
