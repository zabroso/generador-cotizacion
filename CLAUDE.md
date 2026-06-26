# CLAUDE.md

Guía para trabajar en este repositorio. Léela antes de tocar código.

## Qué es

Generador de cotizaciones/propuestas comerciales para servicios de desarrollo
web (Pablo Marambio). App **estática en JavaScript vanilla con ES Modules
nativos, sin build, sin dependencias npm**. El usuario llena un panel (datos,
estructura del sitio, módulos, precio) y ve en vivo el documento paginado en
hojas A4, que exporta a PDF.

## Estructura

```
index.html          → solo markup: panel del editor + #source (template del documento)
src/
  styles.css        → CSS del editor + "chrome" del preview + @media print
  main.js           → punto de entrada: listeners globales + init
  state.js          → estado mutable compartido (un objeto `state`)
  constants.js      → legalDocs, SECTION_TYPES
  dom.js            → helpers $ , val, ph, fmt, isModOn
  pricing.js        → calcPrices() (lógica pura)
  render.js         → vuelca estado+inputs en #source; agenda repaginación
  pagination.js     → Paged.js: DOC_CSS + schedulePaginate/paginate
  pagesBuilder.js   → builder de páginas/secciones + su delegación de eventos
  ui.js             → tabs, toggles (módulos/legales/IVA), reset, botones
  export.js         → exportPDF() vía window.print()
  quoteModel.js     → serializeQuote()/applyQuote(): estado ⇆ objeto JSON
  storage.js        → File System Access API + IndexedDB (guardar/listar/cargar/borrar)
  quotesUI.js       → pestaña "Guardar": conectar carpeta, guardar, lista, fallback
cotizaciones/       → carpeta destino de los .json guardados (la elige el usuario)
```

## Stack y uso

- **Uso solo local.** NO hay deploy: el proyecto se corre en la máquina del
  usuario. (Antes había un workflow a GitHub Pages; se eliminó. El guardado de
  cotizaciones depende de File System Access API, que de todos modos requiere
  ejecución local en Chromium.)
- **Sin bundler, sin framework, sin paso de build.** Se editan los archivos y
  listo. La modularidad sale de **ES Modules nativos** (`<script type="module">`
  con `import`/`export`), que el navegador entiende directo.
- **Paged.js** (CDN, pin `pagedjs@0.4.3`) es la ÚNICA dependencia externa, más
  Google Fonts (Inter + Lora). Carga por `<script>` clásico en el `<head>`.

### Cómo correrlo (IMPORTANTE)

Los ES Modules NO funcionan con `file://` (CORS bloquea los `import`). Hay que
servir por HTTP:

```bash
python3 -m http.server 8000   # luego abrir http://localhost:8000/
```

## Cómo está armado

### Flujo de datos

```
inputs/toggles → render() → rellena #source (#quote) por id
                          → schedulePaginate() (debounce 400ms)
                          → paginate() → Paged.js clona #quote, le quita los id,
                                         lo parte en hojas A4 → #paged-render
```

- **`render()`** (`render.js`): lee inputs por id + `state`, calcula precios
  (`calcPrices()`) y escribe el HTML del documento dentro de `#source`. Al final
  SIEMPRE llama `schedulePaginate()`, así cualquier cambio (toggles, builder)
  repagina.
- **`paginate()`/`runPaginate()`** (`pagination.js`): clona `#quote`, **quita
  todos los `id`** del clon (evita ids duplicados — `render()` siempre apunta a
  la fuente), limpia el `<style>` que Paged inyectó antes, y llama
  `new window.Paged.Previewer().preview(clone, DOC_STYLESHEETS, target)`. Las
  corridas se serializan con `pageQueue`.
- **`DOC_CSS`** (`pagination.js`): `@page` (A4, márgenes, número de página),
  tipografía del documento (`.quote`, `.q-*`) y reglas de corte
  (`break-before`, `break-inside:avoid`). Se pasa a Paged como
  `[{ "quote.css": DOC_CSS }]`.
- **`state`** (`state.js`): un único objeto compartido por referencia. Se mutan
  sus props (`state.ivaActive = ...`), nunca se reasigna `state`.

### Eventos (NO hay onclick inline)

- Inputs/selects del panel: un listener global `input`/`change` en `document`
  llama `render()` (`main.js`).
- Toggles de módulos/legales: cada `.mod-header` lleva `data-toggle="<bodyId>"`;
  `ui.js` les pone el click handler.
- IVA: `#iva-header`, handler propio que togglea `state.ivaActive`.
- Builder de páginas (HTML dinámico): **delegación de eventos** en
  `#pages-builder` con `data-action`/`data-page`/`data-sec` (`pagesBuilder.js`).

### Exportar PDF

`exportPDF()` (`export.js`) hace `await paginate()` y `window.print()`. Paged.js
ya dejó las hojas A4 dimensionadas; el navegador genera el PDF con fidelidad
perfecta (nunca corta texto). Se setea `document.title` para sugerir el nombre.

### Guardar/cargar cotizaciones (persistencia)

`serializeQuote()` (`quoteModel.js`) captura TODO el estado a un objeto plano:
campos por id, inputs legales por `data-key` (no tienen id), módulos abiertos,
IVA, páginas/secciones. `applyQuote()` lo restaura y re-renderiza.

`storage.js` persiste vía **File System Access API**: el usuario conecta una
carpeta del repo (`cotizaciones/`) y la app escribe/lee `.json` reales ahí. El
handle de la carpeta se guarda en **IndexedDB** para recordarla entre sesiones
(el navegador exige reconfirmar permiso con un gesto al reabrir → botón
"Reconectar"). Solo Chromium (Chrome/Edge/Brave). Hay feature-detection
(`fsSupported`) y fallback a Descargar/Importar JSON para el resto.

Gotchas de esta capa:
- `showDirectoryPicker`/`requestPermission` exigen **gesto del usuario** (clic);
  por eso "Conectar" y "Reconectar" son botones, no algo automático.
- Los pickers NO se pueden testear en headless; validar a mano en el navegador.
  El round-trip `serializeQuote`→`applyQuote` SÍ se testea con un harness.

## Reglas y gotchas (NO romper esto)

- **No agregar onclick/oninput/onchange inline.** Con ES Modules las funciones no
  son globales: usar `addEventListener` (directo o delegado).
- **SIEMPRE pasar `DOC_STYLESHEETS` a `preview()`.** Sin stylesheets, Paged
  ejecuta `removeStyles()` y se lleva el CSS del editor. Por eso el `<link>` del
  CSS lleva `data-pagedjs-ignore` y el estilo del documento va aparte en
  `DOC_CSS`.
- **Limpiar `style[data-pagedjs-inserted-styles]` antes de cada repaginación** o
  se acumula un `<style>` por keystroke.
- **El estilo del documento va en `DOC_CSS`, NO en `styles.css`.** `styles.css`
  solo estiliza el editor y el "chrome" del preview.
- **Separar hojas con clases**, no midiendo píxeles: `break-before:page`
  (`.break-page`) y `break-inside:avoid` en bloques atómicos.
- **Paginar después de `document.fonts.ready`** en el init.
- **No agregar paso de build.** Si hace falta una librería: CDN + estático.

## Historia

1. **Paginación**: la versión original usaba `html2pdf.js` + cálculo manual de
   saltos (spacers + `MutationObserver`). Fallaba porque html2pdf captura el DOM
   con html2canvas (ignora `@media print`), los `margin-bottom` entre hojas se
   acumulaban y el corte derivaba al medio del texto. Se reemplazó por
   **Paged.js** + impresión nativa.
2. **Refactor**: se rompió el monolito `index.html` (~600 líneas de JS inline)
   en módulos ES bajo `src/`, separando responsabilidades. Se eliminaron los
   `onclick` inline. De paso se corrigió un bug latente: el nombre de página en
   el builder era texto blanco sobre fondo claro (invisible) → header oscuro.

## Cómo verificar un cambio

No hay tests. Servir por HTTP y mirar el render en Chrome headless:

```bash
python3 -m http.server 8000
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless=new --disable-gpu --hide-scrollbars \
  --virtual-time-budget=20000 --run-all-compositor-stages-before-draw \
  --window-size=1500,4200 --screenshot=out.png \
  "http://localhost:8000/index.html"
```

Confirmar: hojas con proporción A4, sin texto cortado, número de página
abajo a la derecha.
