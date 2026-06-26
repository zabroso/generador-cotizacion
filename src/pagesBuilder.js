import { $ } from './dom.js';
import { state } from './state.js';
import { SECTION_TYPES } from './constants.js';
import { render } from './render.js';

// ══════════════════════════════════════════════
// BUILDER DE PÁGINAS — gestiona el árbol de páginas/secciones del sitio.
//
// El HTML del builder se regenera completo en cada cambio (rebuildPagesUI).
// Por eso NO usamos onclick inline ni listeners por nodo: un único listener
// delegado en #pages-builder (initPagesBuilder) atiende todo vía data-action.
// ══════════════════════════════════════════════

export function addPage(name = '') {
  const id = ++state.pageCounter;
  state.pages.push({ id, name: name || `Página ${id}`, sections: [] });
  rebuildPagesUI();
  render();
}

function removePage(id) {
  state.pages = state.pages.filter(p => p.id !== id);
  rebuildPagesUI();
  render();
}

function addSection(pageId) {
  const p = state.pages.find(p => p.id === pageId);
  if (!p) return;
  p.sections.push({ id: ++state.sectionCounter, type: SECTION_TYPES[0], label: '' });
  rebuildPagesUI();
  render();
}

function removeSection(pageId, secId) {
  const p = state.pages.find(p => p.id === pageId);
  if (!p) return;
  p.sections = p.sections.filter(s => s.id !== secId);
  rebuildPagesUI();
  render();
}

function updatePageName(id, name) {
  const p = state.pages.find(p => p.id === id);
  if (p) { p.name = name; render(); }
}

function updateSecType(pid, sid, type) {
  const p = state.pages.find(p => p.id === pid);
  const s = p?.sections.find(s => s.id === sid);
  if (s) { s.type = type; render(); }
}

function updateSecLabel(pid, sid, label) {
  const p = state.pages.find(p => p.id === pid);
  const s = p?.sections.find(s => s.id === sid);
  if (s) { s.label = label; render(); }
}

export function rebuildPagesUI() {
  const container = $('pages-builder');
  container.innerHTML = '';
  state.pages.forEach(page => {
    const card = document.createElement('div');
    card.className = 'page-card';
    card.innerHTML = `
      <div class="page-card-header">
        <input type="text" value="${page.name}" placeholder="Nombre de la página"
          data-action="rename" data-page="${page.id}"
          style="background:transparent;border:none;font-weight:600;font-size:12px;color:white;padding:0;outline:none;flex:1"/>
        <button class="btn-icon" data-action="del-page" data-page="${page.id}" title="Eliminar página" style="color:#fca5a5">✕</button>
      </div>
      <div class="page-card-body">
        ${page.sections.map(sec => `
          <div class="section-row">
            <select data-action="sec-type" data-page="${page.id}" data-sec="${sec.id}">
              ${SECTION_TYPES.map(t => `<option${t === sec.type ? ' selected' : ''}>${t}</option>`).join('')}
            </select>
            <input type="text" placeholder="Nombre personalizado (opcional)" value="${sec.label}"
              data-action="sec-label" data-page="${page.id}" data-sec="${sec.id}"/>
            <button class="btn-icon" data-action="del-sec" data-page="${page.id}" data-sec="${sec.id}" title="Eliminar sección">✕</button>
          </div>
        `).join('')}
        <button class="btn btn-ghost btn-sm" data-action="add-sec" data-page="${page.id}" style="margin-top:4px">+ Sección</button>
      </div>`;
    container.appendChild(card);
  });
}

/** Registra UNA sola vez la delegación de eventos del builder dinámico. */
export function initPagesBuilder() {
  const container = $('pages-builder');
  if (!container) return;

  container.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const pageId = Number(el.dataset.page);
    const secId = Number(el.dataset.sec);
    switch (el.dataset.action) {
      case 'del-page': removePage(pageId); break;
      case 'add-sec':  addSection(pageId); break;
      case 'del-sec':  removeSection(pageId, secId); break;
    }
  });

  container.addEventListener('input', e => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const pageId = Number(el.dataset.page);
    const secId = Number(el.dataset.sec);
    if (el.dataset.action === 'rename') updatePageName(pageId, el.value);
    else if (el.dataset.action === 'sec-label') updateSecLabel(pageId, secId, el.value);
  });

  container.addEventListener('change', e => {
    const el = e.target.closest('[data-action]');
    if (el?.dataset.action === 'sec-type') {
      updateSecType(Number(el.dataset.page), Number(el.dataset.sec), el.value);
    }
  });
}
