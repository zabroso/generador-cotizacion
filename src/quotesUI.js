import { $, val } from './dom.js';
import * as storage from './storage.js';
import { serializeQuote, applyQuote } from './quoteModel.js';

// ══════════════════════════════════════════════
// UI de la pestaña "Cotizaciones": conectar carpeta, guardar, listar,
// cargar, borrar — y el fallback descargar/importar.
// ══════════════════════════════════════════════

function setStatus(text) {
  const el = $('cot-folder-status');
  if (el) el.textContent = text;
}

let flashTimer;
function flash(msg, isError = false) {
  const el = $('cot-flash');
  if (!el) return;
  el.textContent = msg;
  el.style.color = isError ? 'var(--red)' : 'var(--green)';
  el.style.opacity = '1';
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { el.style.opacity = '0'; }, 2800);
}

/** Nombre de archivo por defecto a partir del N° o la empresa. */
function defaultFilename() {
  const num = val('pr-num');
  const empresa = val('c-empresa');
  if (num) return num;
  if (empresa) return `Cotizacion_${empresa.replace(/\s+/g, '_')}`;
  return 'cotizacion';
}

function ensureJson(name) {
  return name.toLowerCase().endsWith('.json') ? name : `${name}.json`;
}

async function refreshList() {
  const list = $('cot-list');
  if (!list) return;
  if (!storage.hasDirectory()) {
    list.innerHTML = '<p class="cot-empty">Conecta una carpeta para ver las cotizaciones guardadas.</p>';
    return;
  }
  const files = await storage.listQuoteFiles();
  if (!files.length) {
    list.innerHTML = '<p class="cot-empty">No hay cotizaciones guardadas todavía.</p>';
    return;
  }
  list.innerHTML = files.map(f => `
    <div class="cot-row">
      <span class="cot-name" title="${f}">${f.replace(/\.json$/i, '')}</span>
      <button class="btn-icon" data-load="${f}" title="Cargar">📂</button>
      <button class="btn-icon" data-del="${f}" title="Borrar" style="color:var(--red)">✕</button>
    </div>`).join('');
}

async function doSave() {
  if (!storage.hasDirectory()) { flash('Primero conecta una carpeta.', true); return; }
  const name = ensureJson(($('cot-filename').value.trim() || defaultFilename()));
  try {
    await storage.saveQuoteFile(name, serializeQuote());
    await refreshList();
    flash(`Guardada: ${name}`);
  } catch (e) {
    flash(`No se pudo guardar: ${e.message}`, true);
  }
}

async function doLoad(file) {
  try {
    applyQuote(await storage.readQuoteFile(file));
    $('cot-filename').value = file.replace(/\.json$/i, '');
    flash(`Cargada: ${file}`);
  } catch (e) {
    flash(`No se pudo cargar: ${e.message}`, true);
  }
}

async function doDelete(file) {
  if (!confirm(`¿Borrar ${file}? Esta acción no se puede deshacer.`)) return;
  try {
    await storage.deleteQuoteFile(file);
    await refreshList();
    flash(`Borrada: ${file}`);
  } catch (e) {
    flash(`No se pudo borrar: ${e.message}`, true);
  }
}

/** Cablea la pestaña Cotizaciones. Llamar una vez al iniciar. */
export async function setupQuotesUI() {
  // Conectar carpeta
  $('cot-connect')?.addEventListener('click', async () => {
    try {
      const name = await storage.connectDirectory();
      setStatus(`Carpeta: ${name}`);
      const grant = $('cot-grant');
      if (grant) grant.style.display = 'none';
      await refreshList();
      flash(`Conectada: ${name}`);
    } catch { /* el usuario canceló el selector */ }
  });

  // Acciones
  $('cot-save')?.addEventListener('click', doSave);
  $('cot-refresh')?.addEventListener('click', refreshList);

  // Fallback descargar / importar (funciona siempre)
  $('cot-download')?.addEventListener('click', () => {
    const name = ensureJson(($('cot-filename').value.trim() || defaultFilename()));
    storage.downloadJSON(name, serializeQuote());
    flash(`Descargada: ${name}`);
  });
  $('cot-import')?.addEventListener('click', async () => {
    try {
      applyQuote(await storage.importJSON());
      flash('Importada');
    } catch (e) {
      if (e) flash('JSON inválido', true);
    }
  });

  // Delegación: cargar / borrar de la lista
  $('cot-list')?.addEventListener('click', e => {
    const load = e.target.closest('[data-load]');
    const del = e.target.closest('[data-del]');
    if (load) doLoad(load.dataset.load);
    else if (del) doDelete(del.dataset.del);
  });

  // Pinta el estado inicial de la lista (hint si no hay carpeta)
  await refreshList();

  // Sin soporte → ocultar lo de carpeta, dejar solo descargar/importar
  if (!storage.fsSupported) {
    setStatus('Tu navegador no soporta acceso a carpetas. Usa Descargar / Importar.');
    ['cot-connect', 'cot-grant', 'cot-save', 'cot-refresh'].forEach(id => {
      const el = $(id);
      if (el) el.style.display = 'none';
    });
    return;
  }

  // Restaurar carpeta de una sesión previa
  const r = await storage.restoreDirectory();
  if (r.status === 'ready') {
    setStatus(`Carpeta: ${r.name}`);
    await refreshList();
  } else if (r.status === 'needs-permission') {
    setStatus(`Carpeta «${r.name}» — falta reconfirmar permiso`);
    const grant = $('cot-grant');
    if (grant) {
      grant.textContent = `🔓 Reconectar «${r.name}»`;
      grant.style.display = '';
      grant.onclick = async () => {
        const name = await storage.grantRestored(r.handle);
        if (name) {
          setStatus(`Carpeta: ${name}`);
          grant.style.display = 'none';
          await refreshList();
          flash(`Reconectada: ${name}`);
        }
      };
    }
  } else {
    setStatus('No conectada');
  }
}
