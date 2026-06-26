// ══════════════════════════════════════════════
// Datos estáticos de configuración del documento.
// ══════════════════════════════════════════════

/** Documentos legales disponibles (clave → etiqueta + ícono). */
export const legalDocs = {
  tyc:     { label: 'Términos y Condiciones', icon: '📄' },
  pp:      { label: 'Política de Privacidad', icon: '🔒' },
  cookies: { label: 'Política de Cookies',    icon: '🍪' },
  aviso:   { label: 'Aviso Legal',            icon: '⚖️' },
};

/** Tipos de sección disponibles para el builder de páginas. */
export const SECTION_TYPES = [
  'Hero / Inicio', 'Sobre Nosotros', 'Servicios', 'Solución', 'Tecnologías',
  'Equipo', 'Planes / Precios', 'Casos de éxito', 'Blog / Noticias',
  'Contacto', 'CTA (llamada a acción)', 'FAQ', 'Galería', 'Personalizada',
];
