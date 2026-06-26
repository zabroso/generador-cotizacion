import { $, val, ph, fmt, isModOn } from './dom.js';
import { state } from './state.js';
import { calcPrices } from './pricing.js';
import { schedulePaginate } from './pagination.js';

// ══════════════════════════════════════════════
// RENDER — vuelca el estado + inputs en el template oculto (#source / #quote).
// No toca el preview directamente: al final agenda la repaginación de Paged.js.
// ══════════════════════════════════════════════
export function render() {
  const pNombre = val('p-nombre');
  const pRut    = val('p-rut');
  const pTitulo = val('p-titulo');
  const pCiudad = val('p-ciudad');
  const pCorreo = val('p-correo');
  const pBanco  = val('p-banco');
  const pTipo   = val('p-tipo');
  const pCuenta = val('p-cuenta');

  const cEmpresa = val('c-empresa');
  const cRut     = val('c-rut');
  const cRep     = val('c-rep');
  const cDir     = val('c-dir');

  const prNombre  = val('pr-nombre');
  const prObj     = val('pr-objetivo');
  const prNum     = val('pr-num');
  const prTech    = val('pr-tech');
  const fDia      = val('f-dia');
  const fMes      = val('f-mes');
  const fValidez  = val('f-validez') || '30';
  const eBaseDesc = val('e-base-desc');
  const eInicio   = val('e-inicio');

  const fechaTxt = (fDia && fMes) ? `${fDia} de ${fMes} de 2026` : ph('fecha');

  // ── header mini ──
  $('doc-prestador-mini').innerHTML = `${pNombre || ph('Nombre')} · ${pTitulo || ''}<br>${pCiudad || ''} · ${pCorreo || ''}`;
  $('doc-meta').innerHTML = `Cotización N° ${prNum || ph('000')}<br>Fecha: ${fechaTxt}<br>Válida por: ${fValidez} días`;

  // ── título ──
  $('doc-title').textContent = prNombre || '— Ingresa el nombre del proyecto —';
  $('doc-objetivo').textContent = prObj || '';

  // ── partes ──
  $('party-p-name').innerHTML = pNombre || ph('Nombre');
  $('party-p-detail').innerHTML = `${pTitulo || ''}<br>&nbsp;<br>RUT: ${pRut || ph('RUT')}<br>&nbsp;<br>${pCorreo || ''}`;
  $('party-c-name').innerHTML = cEmpresa || ph('Empresa');
  $('party-c-detail').innerHTML = `Rep: ${cRep || ph('Representante')}<br>&nbsp;<br>RUT: ${cRut || ph('RUT empresa')}<br>&nbsp;<br>${cDir || ''}`;

  // ── tabla resumen ──
  const P = calcPrices();
  let rows = '';

  // precio base
  if (P.base > 0) {
    rows += `<tr><td>${eBaseDesc || 'Desarrollo web'}</td><td>—</td><td>$${fmt(P.base)}</td></tr>`;
  }

  // módulos activos con precio
  const modsConPrecio = P.mods.filter(m => m.active && m.price > 0);
  if (modsConPrecio.length) {
    rows += `<tr class="cat-row"><td colspan="3">Entregables adicionales</td></tr>`;
    modsConPrecio.forEach(m => {
      rows += `<tr><td>${m.label}</td><td>${m.isMensual ? `${val('mod-soporte-meses')} meses` : '—'}</td><td>$${fmt(m.price)}</td></tr>`;
    });
  }

  // módulos activos sin precio (incluidos)
  const modsSinPrecio = P.mods.filter(m => m.active && m.price === 0);
  if (modsSinPrecio.length) {
    rows += `<tr class="cat-row"><td colspan="3">Incluido sin costo adicional</td></tr>`;
    modsSinPrecio.forEach(m => {
      rows += `<tr><td>${m.label}</td><td>—</td><td style="color:var(--green);font-weight:600">Incluido</td></tr>`;
    });
  }

  // legales
  const legalesActivos = P.legales.filter(l => l.active);
  if (legalesActivos.length) {
    rows += `<tr class="cat-row"><td colspan="3">Documentos legales</td></tr>`;
    legalesActivos.forEach(l => {
      rows += `<tr><td>${l.icon} ${l.label}</td><td>—</td><td style="${l.price === 0 ? 'color:var(--green);font-weight:600' : ''}">
        ${l.price > 0 ? `$${fmt(l.price)}` : 'Incluido'}</td></tr>`;
    });
  }

  if (!rows) rows = `<tr><td colspan="3" style="color:var(--ink-muted);font-family:'Inter',sans-serif;font-size:11px;text-align:center;padding:16px">Agrega ítems desde los tabs de estructura, módulos y precio</td></tr>`;

  $('summary-tbody').innerHTML = rows;

  // ── totales ──
  let totalesHtml = '';
  totalesHtml += `<div class="q-total-row"><span>Subtotal</span><span>$${fmt(P.subtotal)}</span></div>`;
  if (state.ivaActive) {
    totalesHtml += `<div class="q-total-row"><span>IVA (19%)</span><span>$${fmt(P.iva)}</span></div>`;
    totalesHtml += `<div class="q-total-row grand"><span>TOTAL <span style="font-size:10px;font-weight:400;opacity:.7">(con IVA)</span></span><span>$${fmt(P.total)}</span></div>`;
  } else {
    totalesHtml += `<div class="q-total-row grand"><span>TOTAL NETO <span style="font-size:10px;font-weight:400;opacity:.7">(boleta honorarios)</span></span><span>$${fmt(P.total)}</span></div>`;
  }
  if (P.cuotas > 1) {
    totalesHtml += `<div class="q-total-row cuota">Plan de pago: <strong>${P.cuotas} cuotas de $${fmt(P.cuotaVal)} c/u</strong></div>`;
  }
  $('totals-block').innerHTML = totalesHtml;

  // ── validez ──
  $('validity-block').innerHTML = `⏳ Esta propuesta tiene validez de <strong>${fValidez} días corridos</strong> desde su emisión. Pasado este plazo, los valores pueden estar sujetos a revisión.`;

  // ── objetivo detalle ──
  $('sec-objetivo').innerHTML = prObj || ph('Agrega el objetivo del proyecto en la pestaña General');

  // ── estructura ──
  let pagesHtml = '';
  if (state.pages.length === 0) {
    pagesHtml = `<p style="font-family:'Inter',sans-serif;font-size:12px;color:var(--ink-muted)">${ph('Agrega páginas en la pestaña Estructura')}</p>`;
  } else {
    state.pages.forEach(page => {
      pagesHtml += `<div class="page-detail">
        <div class="page-detail-header">📄 ${page.name}</div>
        <div class="page-detail-body">
          ${page.sections.length === 0
            ? `<span style="font-family:'Inter',sans-serif;font-size:11px;color:var(--ink-muted)">Sin secciones definidas</span>`
            : page.sections.map(s => `<span class="section-chip">${s.label || s.type}</span>`).join('')
          }
        </div>
      </div>`;
    });
  }
  $('sec-pages').innerHTML = pagesHtml;

  // ── legales ──
  const legalesActivos2 = P.legales.filter(l => l.active);
  if (legalesActivos2.length) {
    $('sec-legal-wrap').style.display = '';
    $('sec-legal-chips').innerHTML = legalesActivos2.map(l =>
      `<span class="legal-chip">${l.icon} ${l.label}</span>`).join('');
  } else {
    $('sec-legal-wrap').style.display = 'none';
  }

  // ── tecnología ──
  $('sec-tech').innerHTML = prTech
    ? `El proyecto será desarrollado utilizando <strong>${prTech}</strong>, tecnología de alto rendimiento que garantiza tiempos de carga óptimos, excelente posicionamiento SEO y máxima compatibilidad con distintos dispositivos.`
    : ph('Define el stack tecnológico en la pestaña Precio');

  // ── entregables ──
  const entregables = [`<li>Sitio web instalado y funcionando al 100% en el servidor del CLIENTE.</li>`];
  if (isModOn('mod-manual-body')) {
    entregables.push(`<li><strong>Manual de usuario:</strong> ${val('mod-manual-desc')}</li>`);
  }
  if (isModOn('mod-cap-body')) {
    const h = val('mod-cap-horas') || '3', m = val('mod-cap-modal') || 'Videollamada';
    entregables.push(`<li><strong>Capacitación:</strong> Sesión de ${h} horas en modalidad ${m.toLowerCase()} para el equipo del CLIENTE.</li>`);
  }
  if (isModOn('mod-codigo-body')) {
    const formato = val('mod-codigo-fmt') || 'Repositorio Git privado';
    entregables.push(`<li><strong>Código fuente:</strong> Entregado vía ${formato} una vez liquidado el pago total. Todos los recursos visuales son libres de derechos.</li>`);
  }
  if (isModOn('mod-seo-body')) {
    entregables.push(`<li><strong>SEO básico:</strong> ${val('mod-seo-desc')}</li>`);
  }
  if (legalesActivos2.length) {
    entregables.push(`<li><strong>Documentos legales:</strong> ${legalesActivos2.map(l => l.label).join(', ')} — integrados como páginas del sitio.</li>`);
  }
  if (isModOn('mod-soporte-body')) {
    const h = val('mod-soporte-horas') || '4', ms = val('mod-soporte-meses') || '3';
    entregables.push(`<li><strong>Soporte mensual:</strong> ${h} horas hábiles mensuales para cambios menores durante ${ms} meses post-entrega.</li>`);
  }
  $('sec-entregables').innerHTML = entregables.join('');

  // ── condiciones ──
  let condiciones = '';
  if (isModOn('mod-cambios-body')) {
    const rev = val('mod-cambios-rev') || '2', canal = val('mod-cambios-canal') || 'Correo electrónico';
    condiciones += `<div class="condition-box"><strong>Protocolo de cambios</strong>El presupuesto incluye <strong>${rev} rondas de revisión</strong>. Las solicitudes de cambio deben realizarse por <strong>${canal}</strong>. Cambios fuera del alcance original se cotizarán por separado.</div>`;
  }
  if (isModOn('mod-stc-body')) {
    const d = val('mod-stc-dias') || '2';
    condiciones += `<div class="condition-box"><strong>Stop-the-clock</strong>Si el CLIENTE demora más de <strong>${d} días hábiles</strong> en entregar insumos o feedback, el cronograma se congela automáticamente, extendiéndose la fecha de entrega en la misma proporción.</div>`;
  }
  if (isModOn('mod-aprob-body')) {
    const d = val('mod-aprob-dias') || '3';
    condiciones += `<div class="condition-box"><strong>Aprobación de entregables</strong>El CLIENTE tiene <strong>${d} días hábiles</strong> para revisar y aprobar cada entregable. Sin respuesta en ese plazo, se entenderá aprobado tácitamente.</div>`;
  }
  condiciones += `<div class="condition-box"><strong>Condición de inicio</strong>El proyecto comienza formalmente una vez ${eInicio === 'si' ? 'recibido el pago de la primera cuota' : 'firmada esta propuesta'}.</div>`;
  $('sec-condiciones').innerHTML = condiciones || `<p style="font-family:'Inter',sans-serif;font-size:12px;color:var(--ink-muted)">Activa condiciones desde la pestaña Módulos.</p>`;

  // ── pago ──
  $('sec-pago').innerHTML = `Transferencia a nombre de <strong>${pNombre || ph('Nombre')}</strong> — Banco <strong>${pBanco || ph('banco')}</strong>, ${pTipo || ph('tipo cuenta')} N° <strong>${pCuenta || ph('cuenta')}</strong>.${state.ivaActive ? ' Se emitirá <strong>factura electrónica</strong>.' : ' Se emitirá <strong>boleta de honorarios electrónica</strong>.'}`;

  // ── firmas ──
  $('sig-p').textContent = pNombre || '—';
  $('sig-p-rut').textContent = `RUT: ${pRut || '—'}`;
  $('sig-c').textContent = cRep || '—';
  $('sig-c-empresa').textContent = cEmpresa || '—';

  // ── footer ──
  const today = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  $('q-footer').textContent = `Documento generado el ${today} · ${pNombre} · ${pCorreo}`;

  // Cada render agenda una repaginación (debounced). Así toggles de módulos,
  // builder de páginas e IVA actualizan el preview sin tener que llamarlo aparte.
  schedulePaginate();
}
