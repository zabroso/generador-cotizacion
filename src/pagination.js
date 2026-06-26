import { $ } from './dom.js';

// ══════════════════════════════════════════════
// PAGINACIÓN CON PAGED.JS
// ══════════════════════════════════════════════
//
// MODELO: el documento (#quote, oculto en #source) es la FUENTE. render() lo
// rellena por id. Paged.js lo clona y lo parte en hojas A4 reales dentro de
// #paged-render, respetando @page y las reglas break-* de DOC_CSS. Es el motor
// de layout del navegador el que pagina → nunca corta texto a la mitad.
//
// DOC_CSS se pasa EXPLÍCITAMENTE a Paged. Esto evita que Paged ejecute su
// removeStyles() (que se llevaría el CSS del editor) y mantiene el estilo del
// documento aislado del estilo del panel.

const DOC_CSS = `
:root{
  --ink:#16162a;--ink-soft:#4a4a6a;--ink-muted:#9090b0;
  --accent:#2563eb;--accent-light:#eff6ff;--accent-mid:#dbeafe;
  --green:#16a34a;--green-light:#f0fdf4;
  --orange:#d97706;--orange-light:#fffbeb;
  --surface:#f4f4f9;--border:#e0e0ee;--white:#fff;--radius:8px;
}

/* ── geometría de la hoja A4 + número de página ── */
@page{
  size:A4;
  margin:15mm 16mm 16mm;
  @bottom-right{
    content:counter(page) " / " counter(pages);
    font-family:'Inter',sans-serif;font-size:9px;color:#9090b0;
  }
}

/* ── documento ── */
.quote{font-family:'Lora',serif;font-size:13px;line-height:1.9;color:#18181e}
.doc-page{}
.break-page{break-before:page}

/* ── reglas de corte: bloques atómicos que no deben partirse ── */
.q-section-title{break-after:avoid}
.q-summary-label{break-after:avoid}
.q-parties,.q-party{break-inside:avoid}
.q-table thead{display:table-header-group}
.q-table tr{break-inside:avoid}
.q-totals,.q-validity{break-inside:avoid}
.page-detail{break-inside:avoid}
.condition-box{break-inside:avoid}
.q-signatures{break-inside:avoid}
.legal-chip,.section-chip{break-inside:avoid}

/* portada */
.q-cover{padding:0}
.q-cover-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:40px}
.q-brand{font-family:'Inter',sans-serif;font-size:9px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--ink-muted)}
.q-meta{font-family:'Inter',sans-serif;font-size:11px;color:var(--ink-muted);text-align:right;line-height:1.7}
.q-title-block{margin-bottom:36px}
.q-eyebrow{font-family:'Inter',sans-serif;font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);margin-bottom:10px}
.q-title{font-family:'Lora',serif;font-size:28px;font-weight:600;line-height:1.25;color:var(--ink);margin-bottom:6px}
.q-subtitle{font-family:'Inter',sans-serif;font-size:13px;color:var(--ink-soft)}
.q-parties{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:36px}
.q-party{padding:16px 20px;border:1px solid var(--border);border-radius:var(--radius)}
.q-party-role{font-family:'Inter',sans-serif;font-size:9px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin-bottom:8px}
.q-party-name{font-family:'Inter',sans-serif;font-size:13px;font-weight:600;color:var(--ink);margin-bottom:4px}
.q-party-detail{font-family:'Inter',sans-serif;font-size:11px;color:var(--ink-muted);line-height:1.7}

/* tabla resumen */
.q-summary-label{font-family:'Inter',sans-serif;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-muted);margin-bottom:12px}
.q-table{width:100%;border-collapse:collapse;font-family:'Inter',sans-serif;font-size:12px}
.q-table th{text-align:left;padding:8px 12px;background:var(--ink);color:var(--white);font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.q-table th:last-child{text-align:right}
.q-table td{padding:9px 12px;border-bottom:1px solid var(--border);vertical-align:top}
.q-table td:last-child{text-align:right;font-weight:500;white-space:nowrap}
.q-table tr:last-child td{border-bottom:none}
.q-table .cat-row td{background:var(--surface);font-weight:600;font-size:11px;color:var(--ink-soft);padding:6px 12px}
.q-totals{margin-top:12px;border:1px solid var(--border);border-radius:var(--radius);overflow:hidden}
.q-total-row{display:flex;justify-content:space-between;align-items:center;padding:9px 16px;font-family:'Inter',sans-serif;font-size:12px;border-bottom:1px solid var(--border)}
.q-total-row:last-child{border-bottom:none}
.q-total-row.grand{background:var(--ink);color:var(--white);font-size:15px;font-weight:700;padding:14px 16px}
.q-total-row.cuota{background:var(--accent-light);color:var(--accent);font-weight:600}
.q-validity{margin-top:16px;padding:10px 14px;background:var(--orange-light);border-left:3px solid var(--orange);border-radius:0 6px 6px 0;font-family:'Inter',sans-serif;font-size:11px;color:var(--orange)}

/* detalle */
.q-detail{padding:0}
.q-section{margin-bottom:36px}
.q-section-title{font-family:'Inter',sans-serif;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid var(--border)}
.q-section p{margin-bottom:10px;text-align:justify}
.q-section ul{margin:8px 0 10px 18px}
.q-section li{margin-bottom:5px}

/* páginas en detalle */
.page-detail{margin-bottom:16px;border:1px solid var(--border);border-radius:var(--radius);overflow:hidden}
.page-detail-header{padding:10px 16px;background:var(--ink);color:var(--white);font-family:'Inter',sans-serif;font-size:12px;font-weight:600}
.page-detail-body{padding:12px 16px}
.section-chip{display:inline-block;padding:3px 10px;border-radius:12px;background:var(--accent-light);color:var(--accent);font-family:'Inter',sans-serif;font-size:11px;font-weight:500;margin:3px 3px 3px 0}

/* legal docs */
.legal-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 12px;border-radius:20px;background:var(--green-light);color:var(--green);font-family:'Inter',sans-serif;font-size:11px;font-weight:600;margin:3px}

/* condiciones */
.condition-box{padding:12px 16px;border-left:3px solid var(--accent);background:var(--accent-light);border-radius:0 6px 6px 0;margin-bottom:10px;font-family:'Inter',sans-serif;font-size:12px}
.condition-box strong{display:block;margin-bottom:3px;color:var(--accent)}

/* firma */
.q-signatures{margin-top:48px;display:grid;grid-template-columns:1fr 1fr;gap:48px}
.sig-block{text-align:center}
.sig-space{height:44px}
.sig-line{border-top:1px solid var(--ink);padding-top:10px;margin-bottom:4px}
.sig-name{font-family:'Inter',sans-serif;font-size:12px;font-weight:600}
.sig-role{font-family:'Inter',sans-serif;font-size:10px;color:var(--ink-muted);margin-top:2px}

.q-footer-doc{margin-top:40px;padding-top:14px;border-top:1px solid var(--border);font-family:'Inter',sans-serif;font-size:9px;color:var(--ink-muted);text-align:center;letter-spacing:.04em}

/* placeholders y badges */
.ph{color:#e05252;font-style:italic;font-family:'Inter',sans-serif}
.iva-on{display:inline-block;font-size:9px;font-weight:700;background:#dcfce7;color:#15803d;padding:1px 7px;border-radius:8px;margin-left:6px;vertical-align:middle}
.iva-off{display:inline-block;font-size:9px;font-weight:700;background:var(--surface);color:var(--ink-muted);padding:1px 7px;border-radius:8px;margin-left:6px;vertical-align:middle}
`;

// Formato objeto { url: cssText } → Paged trata la clave como url y el valor
// como CSS inline. Al pasar stylesheets explícitos, Paged NO toca el <style>
// del editor.
const DOC_STYLESHEETS = [{ 'quote.css': DOC_CSS }];

let pageQueue = Promise.resolve();   // serializa corridas para que no se pisen
let debounceTimer = null;

/** Agenda una repaginación con debounce (coalesce de cambios seguidos). */
export function schedulePaginate(delay = 400) {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(paginate, delay);
}

/** Pagina ahora. Devuelve una promesa que resuelve al terminar la última corrida. */
export function paginate() {
  clearTimeout(debounceTimer);
  pageQueue = pageQueue.then(runPaginate).catch(err => console.error('[paginate]', err));
  return pageQueue;
}

function runPaginate() {
  const target = $('paged-render');
  const source = $('quote');
  if (!target || !source) return Promise.resolve();

  if (!window.Paged || !window.Paged.Previewer) {
    target.innerHTML = '<div id="paged-fallback">No se pudo cargar Paged.js (¿sin conexión?). Revisa la red y recarga.</div>';
    return Promise.resolve();
  }

  // 1. Limpiar el <style> que Paged inyectó en la corrida anterior
  document.querySelectorAll('style[data-pagedjs-inserted-styles]').forEach(el => el.remove());

  // 2. Clonar la fuente y quitar TODOS los id (evita ids duplicados en el DOM:
  //    render() siempre apunta a la fuente; el clon es salida estática inerte)
  const clone = source.cloneNode(true);
  clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
  clone.removeAttribute('id');

  // 3. Preservar scroll del preview entre repaginaciones
  const scroller = $('preview-wrap');
  const prevScroll = scroller ? scroller.scrollTop : 0;

  target.innerHTML = '';
  const previewer = new window.Paged.Previewer();
  return previewer.preview(clone, DOC_STYLESHEETS, target).then(() => {
    if (scroller) scroller.scrollTop = prevScroll;
  });
}
