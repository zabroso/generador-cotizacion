import { render } from './render.js';
import { rebuildPagesUI, initPagesBuilder } from './pagesBuilder.js';
import { setupUI } from './ui.js';
import { setupQuotesUI } from './quotesUI.js';
import { paginate, schedulePaginate } from './pagination.js';

// ══════════════════════════════════════════════
// PUNTO DE ENTRADA — cablea listeners e inicializa la app.
// (Como módulo, se ejecuta diferido: el DOM ya está parseado.)
// ══════════════════════════════════════════════

// Cualquier input/change del panel re-renderiza (render agenda la repaginación).
document.addEventListener('input', render);
document.addEventListener('change', render);

setupUI();
setupQuotesUI();
initPagesBuilder();
rebuildPagesUI();
render();

// Paginar recién cuando las fuentes estén listas (medición correcta de texto).
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => paginate());
} else {
  schedulePaginate(200);
}
