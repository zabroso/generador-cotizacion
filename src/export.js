import { val } from './dom.js';
import { paginate } from './pagination.js';

// ══════════════════════════════════════════════
// EXPORT PDF → vía impresión nativa del navegador.
//
// Paged.js ya dejó el preview partido en hojas A4 reales (.pagedjs_page).
// window.print() las imprime hoja a hoja con fidelidad perfecta (nunca corta
// texto). Forzamos una paginación fresca antes de imprimir y usamos
// document.title para sugerir el nombre del archivo en "Guardar como PDF".
// ══════════════════════════════════════════════
export async function exportPDF() {
  const empresa = val('c-empresa') || 'cotizacion';
  const num = val('pr-num') || new Date().toLocaleDateString('es-CL').replace(/\//g, '-');
  const filename = `Cotizacion_${empresa.replace(/\s+/g, '_')}_${num}`;

  await paginate(); // asegura que el PDF refleje el estado actual

  const prevTitle = document.title;
  document.title = filename;
  const restore = () => { document.title = prevTitle; };
  window.addEventListener('afterprint', restore, { once: true });
  setTimeout(restore, 60000); // fallback por si el navegador no dispara afterprint
  window.print();
}
