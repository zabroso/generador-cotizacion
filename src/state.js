// ══════════════════════════════════════════════
// Estado mutable de la app.
//
// Un ÚNICO objeto compartido por referencia entre módulos. Se mutan sus
// propiedades en sitio (state.ivaActive = ...), nunca se reasigna `state`.
// Así las ES Modules ven siempre el mismo valor sin necesidad de getters.
// ══════════════════════════════════════════════
export const state = {
  pages: [],          // [{ id, name, sections: [{ id, type, label }] }]
  pageCounter: 0,
  sectionCounter: 0,
  ivaActive: false,
};
