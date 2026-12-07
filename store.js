// store.js – Daten in localStorage (JSON), Fotos in IndexedDB, Backup
import { migrate, emptyData, uid, validateBackup, APP_VERSION, dayKey, setUnits } from './core.js';

const KEY = 'giggness.v1';
let data = null;
const listeners = new Set();

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    data = raw ? migrate(JSON.parse(raw)) : emptyData();
  } catch (e) {
    console.error(e);
    data = emptyData();
  }
  setUnits(data.settings.units);
  return data;
}

export function get() { return data || load(); }

export function save({ silent = false } = {}) {
  setUnits(data.settings.units);
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    alert('Speichern fehlgeschlagen: Der Speicher ist voll. Bitte ein Backup erstellen und alte Fotos löschen.');
    throw e;
  }
  if (!silent) for (const fn of listeners) fn(data);
}

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

/** Ändern und speichern in einem Schritt */
export function update(fn, opts) { fn(data); save(opts); }

export function hasContent() {
  return data.workouts.length > 0 || data.foodLog.length > 0 || data.weights.length > 0 || data.plans.length > 0;
}

/* ---------- Listen-Helfer ---------- */

export function add(list, item) {
  const entry = { id: uid(), ...item };
  update(d => d[list].push(entry));
  return entry;
}

export function patch(list, id, fields) {
  update(d => { const x = d[list].find(i => i.id === id); if (x) Object.assign(x, fields); });
}

export function remove(list, id) {
  update(d => { d[list] = d[list].filter(i => i.id !== id); });
}

export function find(list, id) { return data[list].find(i => i.id === id) || null; }

export function setSetting(key, value) { update(d => { d.settings[key] = value; }); }
export function setProfile(fields) { update(d => Object.assign(d.profile, fields)); }

/* ---------- Fotos (IndexedDB) ---------- */

let dbPromise = null;
function idb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('giggness-fotos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function tx(mode, fn) {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const t = db.transaction('photos', mode);
    const req = fn(t.objectStore('photos'));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
  });
}

export async function putPhoto(blob, id = uid()) { await tx('readwrite', s => s.put(blob, id)); urlCache.delete(id); return id; }
export async function getPhoto(id) { return id ? tx('readonly', s => s.get(id)) : null; }
export async function deletePhoto(id) { if (!id) return; urlCache.delete(id); return tx('readwrite', s => s.delete(id)); }
async function allPhotoIds() { return tx('readonly', s => s.getAllKeys()); }

const urlCache = new Map();
export async function photoUrl(id) {
  if (!id) return null;
  if (urlCache.has(id)) return urlCache.get(id);
  const blob = await getPhoto(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(id, url);
  return url;
}

/** Foto verkleinern (längste Seite max) und als JPEG speichern */
export async function resizeImage(file, max = 900, quality = 0.82) {
  const img = await loadImage(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(img, 0, 0, w, h);
  return new Promise(res => canvas.toBlob(res, 'image/jpeg', quality));
}

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { resolve(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => reject(new Error('Bild konnte nicht geladen werden.'));
    img.src = url;
  });
}

/** Datei verkleinern und in IndexedDB ablegen → Foto-ID */
export async function savePhotoFile(file) {
  const blob = await resizeImage(file);
  return putPhoto(blob);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(url) { return (await fetch(url)).blob(); }

export function usedPhotoIds() {
  return new Set([...data.bodyPhotos.map(p => p.photoId), ...data.mealPhotos.map(p => p.photoId)].filter(Boolean));
}

/* ---------- Backup ---------- */

export async function createBackupFile() {
  const photos = {};
  for (const id of usedPhotoIds()) {
    const blob = await getPhoto(id);
    if (blob) photos[id] = await blobToDataUrl(blob);
  }
  const copy = JSON.parse(JSON.stringify(data));
  copy.activeWorkout = null;
  const payload = { app: 'giggness', appVersion: APP_VERSION, exportedAt: Date.now(), data: copy, photos };
  const name = `Giggness-Backup-${dayKey(Date.now())}.json`;
  return new File([JSON.stringify(payload)], name, { type: 'application/json' });
}

export function markBackupDone() { setSetting('lastBackup', Date.now()); }

export async function restoreBackup(file) {
  const text = await file.text();
  let obj;
  try { obj = JSON.parse(text); } catch { throw new Error('Die Datei konnte nicht gelesen werden (kein JSON).'); }
  const { data: newData, photos } = validateBackup(obj);
  const old = await allPhotoIds();
  for (const id of old) await deletePhoto(id);
  for (const [id, url] of Object.entries(photos)) await putPhoto(await dataUrlToBlob(url), id);
  // PIN des Geräts bleibt erhalten, wenn das Backup keine hat
  if (!newData.settings.pinHash && data.settings.pinHash) { newData.settings.pinHash = data.settings.pinHash; newData.settings.pinSalt = data.settings.pinSalt; }
  data = newData;
  save();
}

export async function wipeAll() {
  const ids = await allPhotoIds();
  for (const id of ids) await deletePhoto(id);
  data = emptyData();
  save();
}

/** Nicht mehr verwendete Fotos aufräumen */
export async function cleanupPhotos() {
  const used = usedPhotoIds();
  for (const id of await allPhotoIds()) if (!used.has(id)) await deletePhoto(id);
}

export async function persistStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      return already || (await navigator.storage.persist());
    }
  } catch (e) { /* ignorieren */ }
  return false;
}

export async function storageInfo() {
  const out = { persisted: false, usage: null, quota: null };
  try {
    if (navigator.storage) {
      if (navigator.storage.persisted) out.persisted = await navigator.storage.persisted();
      if (navigator.storage.estimate) Object.assign(out, await navigator.storage.estimate());
    }
  } catch (e) { /* ignorieren */ }
  return out;
}
