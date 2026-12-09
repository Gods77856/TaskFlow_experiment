# EXP-04 — Interfaz HTML5 semántica, CSS3 responsive, CRUD interactivo, filtros, Deshacer y accesibilidad

**Dado** que el modelo de dominio y el adaptador de persistencia resiliente de `EXP-03` están verificados junto con `docs/requisitos.md`, `docs/casos-uso/CU-01.md`, `docs/ux.md` y `docs/arquitectura.md` (`EXP-02`)

**Cuando** se implementan `index.html`, `styles/app.css` y `src/app.js` conectados a `src/domain.js` y `src/storage.js`

**Entonces** el usuario puede crear, editar inline, completar/reactivar, eliminar con `Deshacer` (5 s), filtrar/buscar y recuperar incidentes de almacenamiento de forma segura anti-XSS, operable por teclado y responsive en `375×667` y `1280×800` sin dependencias externas

## Notas Técnicas
- **Propósito:** Construir la capa de presentación e interacción completa de TaskFlow satisfaciendo los 7 estados de `docs/ux.md`, seguridad anti-XSS (`RN-08`, `RNF-06`), CSP estricta, diseño responsive (`RNF-02`) y accesibilidad operativa (`RNF-03`).
- **Alcance incluido:**
  - `index.html`: HTML5 semántico (`<header>`, `<main>`, `<form>`, `<ul>`/`<li>`, `<button>`, `<label>`), CSP estricta sin `'unsafe-inline'`, ES Module `src/app.js` y `0` recursos externos (`RNF-01`).
  - `styles/app.css`: mobile-first (`<640px`, `640–1023px`, `>=1024px`), paleta moderna neutra, tarjetas elevadas, doble codificación visual y textual de prioridades (`Alta`, `Media`, `Baja`), `overflow-wrap: anywhere`, `@media (prefers-reduced-motion: reduce)`, objetivos táctiles `≥ 44×44 px` en móvil, acciones siempre visibles, `:focus-visible` nítido y `scrollWidth <= innerWidth`.
  - `src/app.js`: los 7 estados de interfaz (Inicio, Vacío inicial, Lista con tareas + contadores, Edición inline exclusiva máx. 1 con `Enter`/`Escape`, Error inline `role="alert"` + `aria-invalid` + `aria-describedby` sin truncamiento silencioso `maxlength`, Filtro sin coincidencias con `Limpiar filtros`, Banner de recuperación ante corrupción/cuota con `Restablecer almacenamiento` / `Reintentar guardado`), barra `Deshacer` (5 s) con `clearTimeout` limpio, gestión explícita de foco, `window.addEventListener('storage', ...)` multi-pestaña y render eficiente vía `DocumentFragment` + `textContent` (prohibido `innerHTML` y `element.style.*`).
- **Exclusiones:** Duplicar lógica de negocio o serialización en DOM; `window.confirm()`, frameworks/CDNs externos; validación independiente final (cubierta en `EXP-05`).
- **Entradas y contratos:** Contratos de `src/domain.js` y `src/storage.js` (`EXP-03`), `docs/arquitectura.md` §6–§7 y `docs/ux.md` §1–§2.

## Criterios de Aceptación
- CA-EXP04-01: [CA-01, CA-02, CA-03, RF-01, RF-02] El formulario inicia en prioridad `media`, crea tareas válidas normalizando espacios (limpiando input y anunciando en `aria-live="polite"`) y bloquea `""`, `"   "`, `"\t\n"` o `> 200` caracteres mostrando mensaje inline con `aria-invalid="true"`, `aria-describedby` y `role="alert"`, manteniendo foco en el campo y sin alterar `localStorage`.
- CA-EXP04-02: [CA-04, RN-08, RNF-06] Crear y persistir una tarea con título `<img src=x onerror="window.__xss=1"><b>hola</b>` la renderiza literalmente como texto plano mediante `textContent`, sin inyectar nodos HTML ni ejecutar JavaScript antes ni después de recargar.
- CA-EXP04-03: [CA-05, CA-06, RF-03, SUP-05] Pulsar `Editar` abre edición inline en una sola tarjeta a la vez; `Guardar`/`Enter` actualiza título y prioridad preservando `id`, `creadaEn` y `completada`; `Cancelar`/`Escape` descarta cambios y devuelve foco; guardar vacío muestra error inline sin mutar la tarea.
- CA-EXP04-04: [CA-07, CA-08, RF-04, RF-05, SUP-03] Activar el checkbox alterna `pendiente` ↔ `completada` actualizando estilo, contadores y visibilidad; pulsar `Eliminar` remueve sin `window.confirm()`, muestra `Deshacer` (5 s) que restaura la tarea íntegra, pasa a Vacío inicial si era la última y ubica el foco en un control útil.
- CA-EXP04-05: [CA-09, RF-06, RF-07] Los filtros combinados `AND` (estado × prioridad × búsqueda) actualizan vista y `mostrando` sin alterar contadores globales; con `total > 0` y `0` coincidencias muestra `Filtro sin coincidencias` con botón `Limpiar filtros` funcional.
- CA-EXP04-06: [CA-10, CA-11, CA-12, CA-13, RF-08, RF-09] Recargar restaura todas las tareas con filtros reiniciados; con storage vacío muestra Vacío inicial sin errores; con JSON corrupto/esquema inválido muestra banner `role="alert"` con `Restablecer almacenamiento` y permite seguir operando; ante `QuotaExceededError`/`SecurityError` muestra aviso accesible sin crash.
- CA-EXP04-07: [CA-14, RNF-01, RNF-02, RNF-03] En `375×667` y `1280×800` cumple `scrollWidth <= innerWidth`, objetivos táctiles `≥ 44×44 px` en móvil, doble codificación de prioridades, `0` requests externos, flujo operable por teclado con `:focus-visible` y respeto a `prefers-reduced-motion`.

## Gestión y trazabilidad
- ID local: EXP-04
- Tipo (F08): Story
- Prioridad propuesta: Alta
- Requisitos / CU: OBJ-01–OBJ-03; RF-01–RF-09; RN-01–RN-08; RNF-01–RNF-06; CA-01–CA-14; CU-01; `docs/ux.md`
- Dependencias: EXP-01, EXP-02, EXP-03
- Estimación propuesta (Fibonacci, pendiente consenso humano): 8 puntos
- Rama prevista: `feat/EXP-04-interfaz-interaccion`
- Responsables: Assignee/Desarrollador/Reviewer humano PENDIENTE (`DEC-00`); especialidad auxiliar AI: `isw-desarrollo`.
