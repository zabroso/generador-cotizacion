import { $, val, isModOn } from './dom.js';
import { state } from './state.js';
import { legalDocs } from './constants.js';

// ══════════════════════════════════════════════
// Cálculo de precios — lógica pura sobre los inputs y módulos activos.
// ══════════════════════════════════════════════
export function calcPrices() {
  const base = Number(val('e-base')) || 0;

  // Módulos con precio (soporte es mensual → no entra en el subtotal único)
  const mods = [
    { key: 'manual',  active: isModOn('mod-manual-body'),  price: Number($('mod-manual-price')?.value || 0),  label: 'Manual de usuario' },
    { key: 'cap',     active: isModOn('mod-cap-body'),     price: Number($('mod-cap-price')?.value || 0),     label: 'Capacitación' },
    { key: 'codigo',  active: isModOn('mod-codigo-body'),  price: Number($('mod-codigo-price')?.value || 0),  label: 'Entrega de código fuente' },
    { key: 'seo',     active: isModOn('mod-seo-body'),     price: Number($('mod-seo-price')?.value || 0),     label: 'SEO básico' },
    { key: 'soporte', active: isModOn('mod-soporte-body'), price: Number($('mod-soporte-price')?.value || 0), label: 'Soporte mensual', isMensual: true },
  ];

  // Documentos legales con precio (0 = incluido)
  const legales = Object.entries(legalDocs).map(([key, info]) => {
    const active = isModOn(`legal-${key}-body`);
    const priceEl = document.querySelector(`.legal-price[data-key="${key}"]`);
    const price = active ? Number(priceEl?.value || 0) : 0;
    return { key, label: info.label, icon: info.icon, active, price };
  });

  const subtotal = base
    + mods.filter(m => m.active && !m.isMensual).reduce((a, m) => a + m.price, 0)
    + legales.filter(l => l.active).reduce((a, l) => a + l.price, 0);

  const iva = state.ivaActive ? Math.round(subtotal * 0.19) : 0;
  const total = subtotal + iva;
  const cuotas = Number(val('e-cuotas')) || 1;
  const cuotaVal = Math.round(total / cuotas);

  return { base, mods, legales, subtotal, iva, total, cuotas, cuotaVal };
}
