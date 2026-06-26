// ══════════════════════════════════════════════
// ALMACENAMIENTO — File System Access API + IndexedDB.
//
// Escribe/lee cotizaciones como archivos .json reales dentro de una carpeta
// del repo que el usuario elige UNA vez. El handle de la carpeta se guarda en
// IndexedDB para recordarla entre sesiones (el navegador exige reconfirmar el
// permiso con un gesto del usuario al reabrir).
//
// Si el navegador no soporta la API (Firefox/Safari), `fsSupported` es false y
// la UI cae a Descargar/Importar (downloadJSON / importJSON).
// ══════════════════════════════════════════════

export const fsSupported = 'showDirectoryPicker' in window;

let dirHandle = null; // FileSystemDirectoryHandle activo en esta sesión

// ── IndexedDB mínima para persistir el handle de la carpeta ──
const DB_NAME = 'cotizaciones-db';
const STORE = 'handles';
const DIR_KEY = 'dir';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// ── Carpeta ──

export function hasDirectory() { return !!dirHandle; }
export function directoryName() { return dirHandle?.name || null; }

/** Abre el selector de carpeta (requiere gesto del usuario). */
export async function connectDirectory() {
  dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
  await idbSet(DIR_KEY, dirHandle);
  return dirHandle.name;
}

/**
 * Intenta restaurar la carpeta de una sesión previa (sin gesto).
 * Devuelve { status, name?, handle? } donde status es:
 *   'unsupported' | 'none' | 'ready' | 'needs-permission'
 */
export async function restoreDirectory() {
  if (!fsSupported) return { status: 'unsupported' };
  let handle;
  try { handle = await idbGet(DIR_KEY); } catch { return { status: 'none' }; }
  if (!handle) return { status: 'none' };

  const perm = await handle.queryPermission({ mode: 'readwrite' });
  if (perm === 'granted') {
    dirHandle = handle;
    return { status: 'ready', name: handle.name };
  }
  return { status: 'needs-permission', name: handle.name, handle };
}

/** Re-solicita permiso sobre un handle restaurado (requiere gesto). */
export async function grantRestored(handle) {
  const perm = await handle.requestPermission({ mode: 'readwrite' });
  if (perm === 'granted') {
    dirHandle = handle;
    return handle.name;
  }
  return null;
}

// ── Operaciones sobre archivos .json ──

export async function saveQuoteFile(filename, dataObj) {
  if (!dirHandle) throw new Error('Sin carpeta conectada');
  const fh = await dirHandle.getFileHandle(filename, { create: true });
  const writable = await fh.createWritable();
  await writable.write(JSON.stringify(dataObj, null, 2));
  await writable.close();
}

export async function listQuoteFiles() {
  if (!dirHandle) return [];
  const out = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'file' && name.toLowerCase().endsWith('.json')) out.push(name);
  }
  return out.sort();
}

export async function readQuoteFile(filename) {
  if (!dirHandle) throw new Error('Sin carpeta conectada');
  const fh = await dirHandle.getFileHandle(filename);
  const file = await fh.getFile();
  return JSON.parse(await file.text());
}

export async function deleteQuoteFile(filename) {
  if (!dirHandle) throw new Error('Sin carpeta conectada');
  await dirHandle.removeEntry(filename);
}

// ── Fallback universal: descargar / importar ──

export function downloadJSON(filename, dataObj) {
  const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function importJSON() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) { reject(); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try { resolve(JSON.parse(reader.result)); }
        catch (e) { reject(e); }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    };
    input.click();
  });
}
