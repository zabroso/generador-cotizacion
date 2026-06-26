import { $ } from './dom.js';
import { state } from './state.js';
import { render } from './render.js';
import { addPage, rebuildPagesUI } from './pagesBuilder.js';
import { exportPDF } from './export.js';

// ══════════════════════════════════════════════
// UI del panel: tabs, toggles de módulos/legales/IVA, botones de acción.
// Reemplaza los antiguos onclick inline por listeners reales.
// ══════════════════════════════════════════════

function setupTabs() {
  const tabs = document.querySelectorAll('.tab');
  tabs.forEach(t => {
    t.addEventListener('click', () => {
      tabs.forEach(x => x.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      $('tab-' + t.dataset.tab)?.classList.add('active');
    });
  });
}

function setupToggles() {
  // Módulos y documentos legales: cada header lleva data-toggle="<id del body>".
  document.querySelectorAll('.mod-header[data-toggle]').forEach(header => {
    header.addEventListener('click', () => {
      header.classList.toggle('on');
      $(header.dataset.toggle)?.classList.toggle('open');
      render();
    });
  });

  // IVA: toggle especial, mantiene su flag en el estado.
  const iva = $('iva-header');
  iva?.addEventListener('click', () => {
    state.ivaActive = !state.ivaActive;
    iva.classList.toggle('on', state.ivaActive);
    $('iva-toggle')?.classList.toggle('on', state.ivaActive);
    render();
  });
}

function setupActions() {
  $('btn-add-page')?.addEventListener('click', () => addPage());
  $('btn-reset')?.addEventListener('click', resetCliente);
  $('btn-export')?.addEventListener('click', exportPDF);
}

/** Limpia los datos del cliente/proyecto y apaga todos los módulos. */
export function resetCliente() {
  ['c-empresa', 'c-rut', 'c-rep', 'c-dir', 'pr-nombre', 'pr-objetivo', 'pr-num',
   'e-base', 'e-cuotas', 'f-dia', 'f-mes'].forEach(id => {
    const el = $(id);
    if (el) el.tagName === 'SELECT' ? el.selectedIndex = 0 : el.value = '';
  });
  // apagar módulos
  document.querySelectorAll('.mod-header.on').forEach(h => h.classList.remove('on'));
  document.querySelectorAll('.mod-body.open').forEach(b => b.classList.remove('open'));
  state.ivaActive = false;
  state.pages = [];
  state.pageCounter = 0;
  state.sectionCounter = 0;
  rebuildPagesUI();
  render();
}

/** Cablea toda la UI del panel. Llamar una vez al iniciar. */
export function setupUI() {
  setupTabs();
  setupToggles();
  setupActions();
}
