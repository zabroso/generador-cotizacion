import { $ } from './dom.js';
import { state } from './state.js';
import { render } from './render.js';
import { rebuildPagesUI } from './pagesBuilder.js';

// ══════════════════════════════════════════════
// MODELO DE COTIZACIÓN — serializa/restaura TODO el estado a/desde un objeto
// plano (apto para JSON). Independiente de dónde se guarde (storage.js).
// ══════════════════════════════════════════════

const SCHEMA_VERSION = 1;

/** Captura el estado completo de la cotización actual en un objeto plano. */
export function serializeQuote() {
  // Inputs/selects/textarea del panel con id (excluye los de la propia UI cot-)
  const fields = {};
  document.querySelectorAll('#panel input[id], #panel select[id], #panel textarea[id]').forEach(el => {
    if (!el.id.startsWith('cot-')) fields[el.id] = el.value;
  });

  // Los inputs de documentos legales no tienen id: se identifican por data-key
  const legal = {};
  document.querySelectorAll('.legal-price, .legal-note').forEach(el => {
    const key = el.dataset.key;
    if (!key) return;
    legal[key] = legal[key] || {};
    legal[key][el.classList.contains('legal-price') ? 'price' : 'note'] = el.value;
  });

  return {
    version: SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    fields,
    legal,
    openModules: [...document.querySelectorAll('.mod-body.open')].map(b => b.id),
    iva: state.ivaActive,
    pages: state.pages,
    pageCounter: state.pageCounter,
    sectionCounter: state.sectionCounter,
  };
}

/** Restaura una cotización serializada y re-renderiza el documento. */
export function applyQuote(data) {
  if (!data || typeof data !== 'object') throw new Error('JSON inválido');

  // ── campos por id ──
  Object.entries(data.fields || {}).forEach(([id, v]) => {
    const el = $(id);
    if (el) el.value = v;
  });

  // ── documentos legales (por data-key) ──
  Object.entries(data.legal || {}).forEach(([key, kinds]) => {
    const priceEl = document.querySelector(`.legal-price[data-key="${key}"]`);
    const noteEl = document.querySelector(`.legal-note[data-key="${key}"]`);
    if (priceEl && kinds.price != null) priceEl.value = kinds.price;
    if (noteEl && kinds.note != null) noteEl.value = kinds.note;
  });

  // ── módulos: apagar todos y abrir los guardados ──
  document.querySelectorAll('.mod-header.on').forEach(h => h.classList.remove('on'));
  document.querySelectorAll('.mod-body.open').forEach(b => b.classList.remove('open'));
  (data.openModules || []).forEach(bodyId => {
    const body = $(bodyId);
    if (!body) return;
    body.classList.add('open');
    document.querySelector(`.mod-header[data-toggle="${bodyId}"]`)?.classList.add('on');
  });

  // ── IVA ──
  state.ivaActive = !!data.iva;
  $('iva-header')?.classList.toggle('on', state.ivaActive);
  $('iva-toggle')?.classList.toggle('on', state.ivaActive);

  // ── páginas/secciones ──
  state.pages = Array.isArray(data.pages) ? data.pages : [];
  state.pageCounter = data.pageCounter
    ?? state.pages.reduce((m, p) => Math.max(m, p.id || 0), 0);
  state.sectionCounter = data.sectionCounter
    ?? state.pages.reduce((m, p) => Math.max(m, ...(p.sections || []).map(s => s.id || 0), 0), 0);

  rebuildPagesUI();
  render();
}
