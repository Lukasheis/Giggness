// view-more.js – Einstellungen: Profil, Erscheinungsbild, Training, Körperbilder-PIN, Backup
import * as store from './store.js';
import { plural, fmtNum, fmtDate, PALETTES, themeColors, APP_VERSION, energy, latestWeight, GOALS } from './core.js';
import { icon } from './icons.js';
import { A, segmented, toggle, toast, confirmDialog, shareOrDownload, pickFile } from './ui.js';
import { VIEWS, nav, render } from './nav.js';
import { applyTheme, isDark } from './theme.js';
import { profileSheet } from './sheets.js';
import { hasPin, pinScreen, removePin } from './body.js';

let storage = null;

VIEWS.more = {
  render() {
    const d = store.get();
    const s = d.settings;
    const dark = isDark(s);
    const w = latestWeight(d.weights);
    const en = w ? energy(d.profile, w.kg) : null;
    return `
    <header class="page-head sub"><button class="back" data-act="back">${icon('chevronLeft')}Zurück</button></header>
    <header class="page-head"><div><p class="eyebrow">Einstellungen</p><h1>Mehr</h1></div></header>

    <h2 class="group-title">Profil</h2>
    <section class="card group">
      <button class="g-row link-row" data-act="openProfile"><span class="g-lbl">${icon('body')}Profil & Kalorienbedarf</span>
        <span class="g-val">${en ? `${fmtNum(d.profile.kcalOverride || en.target)} kcal` : 'einrichten'}${icon('chevronRight')}</span></button>
      <div class="g-row"><span class="g-lbl">${icon('target')}Ziel</span><span class="g-val">${GOALS[d.profile.goal] || ''}</span></div>
      <div class="g-row"><span class="g-lbl">${icon('calendar')}Trainings pro Woche</span>
        <span class="stepper"><button data-act="stepWeekly" data-d="-1" aria-label="weniger">−</button><b>${s.weeklyGoal}</b><button data-act="stepWeekly" data-d="1" aria-label="mehr">+</button></span></div>
    </section>

    <h2 class="group-title">Erscheinungsbild</h2>
    <section class="card group">
      <div class="g-row col"><span class="g-lbl">${icon('moon')}Darstellung</span>
        ${segmented('theme', [['light', 'Hell'], ['dark', 'Dunkel'], ['system', 'Wie iPhone']], s.theme)}</div>
      <div class="g-row col"><span class="g-lbl">${icon('palette')}Farbpalette</span>
        <div class="palettes">${PALETTES.map(p => {
          const t = themeColors(p.id, { dark, pastel: s.pastel });
          return `<button class="pal ${p.id === s.palette ? 'on' : ''}" data-act="setPalette" data-id="${p.id}">
            <span class="pal-sw" style="background:linear-gradient(135deg,${t.c1},${t.c2} 55%,${t.c3})"></span><small>${p.name}</small></button>`;
        }).join('')}</div></div>
      <div class="g-row"><span class="g-lbl">${icon('sparkle')}Pastellfarben</span>${toggle('pastel', s.pastel)}</div>
      <div class="g-row col"><span class="g-lbl">${icon('pen')}Icon-Stil</span>
        ${segmented('iconStroke', [['thin', 'Fein'], ['normal', 'Normal'], ['bold', 'Kräftig']], s.iconStroke)}</div>
    </section>

    <h2 class="group-title">Einheiten & Training</h2>
    <section class="card group">
      <div class="g-row col"><span class="g-lbl">${icon('weight')}Gewicht</span>
        ${segmented('u-weight', [['kg', 'Kilogramm (kg)'], ['lb', 'Pfund (lb)']], (s.units || {}).weight || 'kg')}</div>
      <div class="g-row col"><span class="g-lbl">${icon('body')}Körpermaße und Größe</span>
        ${segmented('u-length', [['cm', 'Zentimeter'], ['in', 'Zoll (in)']], (s.units || {}).length || 'cm')}</div>
      <div class="g-row col"><span class="g-lbl">${icon('route')}Strecke</span>
        ${segmented('u-dist', [['km', 'Kilometer'], ['mi', 'Meilen']], (s.units || {}).dist || 'km')}</div>
      <div class="g-row"><span class="g-lbl">${icon('flame')}Trainings-kcal zum Tagesziel dazurechnen</span>${toggle('addTrainingKcal', !!s.addTrainingKcal)}</div>
      <p class="g-note">Alles wird intern in kg, cm und km gespeichert. Du kannst jederzeit umschalten, ohne dass Daten verloren gehen. Ist der Schalter aus, siehst du die verbrannten Kalorien nur als Info. Ist er an, darfst du an Trainingstagen entsprechend mehr essen. Die Werte sind Schätzungen.</p>
    </section>

    <h2 class="group-title">Körperbilder</h2>
    <section class="card group">
      <p class="g-note">Deine Körperbilder sind mit einer 4-stelligen PIN geschützt. Sie sperren sich wieder, sobald du die App verlässt.</p>
      ${hasPin() ? `
        <button class="g-row link-row" data-act="changePin"><span class="g-lbl">${icon('lock')}PIN ändern</span>${icon('chevronRight')}</button>
        <button class="g-row link-row" data-act="removePin"><span class="g-lbl">${icon('unlock')}PIN entfernen</span>${icon('chevronRight')}</button>`
        : `<button class="g-row link-row" data-act="setPin"><span class="g-lbl">${icon('lock')}PIN festlegen</span>${icon('chevronRight')}</button>`}
    </section>

    <h2 class="group-title" id="backup">Daten & Backup</h2>
    <section class="card group">
      <p class="g-note">Alle Daten liegen nur auf diesem Gerät, ohne Server und ohne Cloud. <strong>Wichtig:</strong> Wenn du das App-Icon löschst, sind die Daten weg. Erstelle regelmäßig ein Backup (z. B. in iCloud Drive sichern). Das Backup enthält auch deine Fotos und Körperbilder.</p>
      <button class="g-row link-row" data-act="exportBackup"><span class="g-lbl">${icon('upload')}Backup erstellen</span>
        <span class="g-val">${s.lastBackup ? fmtDate(s.lastBackup) : '<span class="badge warn">noch nie</span>'}</span></button>
      <button class="g-row link-row" data-act="importBackup"><span class="g-lbl">${icon('download')}Backup wiederherstellen</span>${icon('chevronRight')}</button>
      <div class="g-row"><span class="g-lbl">${icon('shield')}Speicher</span><span class="g-val" id="storage-info">${storageText()}</span></div>
      <button class="g-row link-row danger" data-act="wipe"><span class="g-lbl">${icon('trash')}Alle Daten löschen</span></button>
    </section>

    <h2 class="group-title">Über die App</h2>
    <section class="card group">
      <p class="g-note">Kalorienbedarf nach der Mifflin-St-Jeor-Formel, Maximalkraft geschätzt nach Epley. Alle Werte sind Richtwerte und ersetzen keine ärztliche Beratung. Nährwerte der mitgelieferten Lebensmittel sind Durchschnittswerte.</p>
    </section>

    <p class="foot">Giggness ${APP_VERSION} · ${plural(d.workouts.length, 'Training', 'Trainings')} · ${plural(d.foodLog.length, 'Essenseintrag', 'Essenseinträge')} · ${plural(d.weights.length, 'Gewichtseintrag', 'Gewichtseinträge')}</p>
    `;
  },
  mount(root) {
    root.addEventListener('segchange', e => {
      const { name, value } = e.detail;
      if (name === 'theme' || name === 'iconStroke') { store.setSetting(name, value); applyTheme(store.get().settings); }
      if (name.startsWith('u-')) { const k = name.slice(2); store.update(d => { d.settings.units = { ...(d.settings.units || {}), [k]: value }; }); toast('Einheit geändert'); }
    });
    root.addEventListener('togglechange', e => {
      const { name, on } = e.detail;
      store.setSetting(name, on);
      if (name === 'pastel') applyTheme(store.get().settings);
    });
    if (!storage) store.storageInfo().then(i => { storage = i; const el = document.getElementById('storage-info'); if (el) el.textContent = storageText(); });
  },
};

function storageText() {
  if (!storage) return '…';
  const mb = storage.usage != null ? `${fmtNum(storage.usage / 1048576, 1)} MB` : '';
  return `${storage.persisted ? 'dauerhaft' : 'nicht dauerhaft'}${mb ? ' · ' + mb : ''}`;
}

Object.assign(A, {
  openProfile: () => profileSheet(),
  setPalette: el => { store.setSetting('palette', el.dataset.id); applyTheme(store.get().settings); render(); },
  stepWeekly: el => store.setSetting('weeklyGoal', Math.min(7, Math.max(1, store.get().settings.weeklyGoal + Number(el.dataset.d)))),
  setPin: () => pinScreen('setup', () => render()),
  changePin: () => pinScreen('change', () => render()),
  removePin: async () => {
    if (!(await confirmDialog({ title: 'PIN entfernen?', text: 'Dann sind die Körperbilder ohne PIN nicht mehr geschützt. Beim nächsten Öffnen musst du wieder eine PIN festlegen.', ok: 'Entfernen', danger: true }))) return;
    removePin();
  },
  exportBackup: async () => {
    try {
      toast('Backup wird erstellt …', { icon: 'refresh' });
      const file = await store.createBackupFile();
      if (await shareOrDownload(file, 'Giggness-Backup')) { store.markBackupDone(); toast('Backup erstellt'); }
    } catch (e) { toast('Backup fehlgeschlagen: ' + e.message, { icon: 'info' }); }
  },
  importBackup: async () => {
    const file = await pickFile('application/json,.json');
    if (!file) return;
    if (!(await confirmDialog({ title: 'Backup wiederherstellen?', text: 'Alle aktuellen Daten in der App werden durch das Backup ersetzt.', ok: 'Wiederherstellen', danger: true }))) return;
    try {
      await store.restoreBackup(file);
      applyTheme(store.get().settings);
      nav.resetTo('today');
      toast('Backup wiederhergestellt');
    } catch (e) { toast(e.message, { icon: 'info' }); }
  },
  wipe: async () => {
    if (!(await confirmDialog({ title: 'Alle Daten löschen?', text: 'Trainings, Pläne, Ernährung, Gewicht, Maße und alle Fotos werden von diesem Gerät gelöscht. Das kann nicht rückgängig gemacht werden.', ok: 'Weiter', danger: true }))) return;
    if (!(await confirmDialog({ title: 'Wirklich alles löschen?', text: 'Hast du ein Backup?', ok: 'Endgültig löschen', danger: true }))) return;
    await store.wipeAll();
    applyTheme(store.get().settings);
    nav.resetTo('today');
    toast('Alle Daten gelöscht', { icon: 'trash' });
  },
});
