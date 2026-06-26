// ══════════════════════════════════════════════
// Helpers de DOM y formato. Sin estado, sin dependencias.
// ══════════════════════════════════════════════

/** Atajo para document.getElementById. */
export const $ = id => document.getElementById(id);

/** Valor recortado de un input por id (string vacío si no existe). */
export const val = id => $(id)?.value?.trim() || '';

/** Placeholder visual para datos faltantes en el documento. */
export const ph = t => `<span class="ph">[${t}]</span>`;

/** Formatea un número como moneda chilena (separador de miles). */
export const fmt = n => Number(n || 0).toLocaleString('es-CL');

/** ¿Está activo (abierto) un módulo? Se mide por la clase .open de su cuerpo. */
export const isModOn = bodyId => {
  const b = $(bodyId);
  return !!(b && b.classList.contains('open'));
};
