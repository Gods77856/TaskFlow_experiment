# Arquitectura de Software — TaskFlow

- **Proyecto:** TaskFlow (Experimento ISW — Modo CEO `ceo_autonomo`, Nivel `T2`, adaptación `DEC-00`)
- **Rama / Base:** `docs/EXP-02-arquitectura-backlog` (`c881400`)
- **Estado:** DISEÑO INTEGRADO (listo para implementación; **no representa componentes ya implementados**)
- **Trazabilidad:** `docs/requisitos.md`, `docs/ux.md`, `docs/decisiones/DEC-01-arquitectura-vanilla.md`

---

## 1. Contexto, restricciones y escenarios de calidad

- **100 % client-side (`RNF-01`):** `0` llamadas a backend/APIs externas y `0` dependencias externas obligatorias en ejecución.
- **Stack definido:** HTML5 semántico + CSS3 + JavaScript ES Modules nativo, sin paso de build obligatorio.
- **Ejecución y pruebas:** navegador moderno servido vía HTTP estático local + pruebas automatizadas en Node.js v24 con `node --test tests/*.test.mjs`.

| Escenario | Meta / Referencia | Decisión arquitectónica habilitadora |
| --- | --- | --- |
| **Resiliencia de persistencia** | `0` excepciones no capturadas ante storage vacío, corrupto, esquema inválido, cuota o bloqueo (`RF-09`, `RNF-05`, `CA-11`..`CA-13`). | Adaptador `src/storage.js` con sobre versionado `taskflow:v1`, `try/catch` total, carga no destructiva y degradación explícita a modo en memoria. |
| **Seguridad cliente (anti-XSS)** | `0` ejecución de scripts ni inyección HTML en títulos (`RN-08`, `RNF-06`, `CA-04`). | Render exclusivo con `createElement` + `textContent`; prohibido `innerHTML` con datos de usuario o storage. |
| **Rendimiento** | Con `500` tareas: CRUD/filtro `<= 100 ms`, carga inicial `<= 300 ms` (`RNF-04`). | Operaciones puras en memoria y renderizado mediante `DocumentFragment` + `replaceChildren`. |
| **Testabilidad y mantenibilidad** | Pruebas deterministas rápidas en `node --test` sin DOM/JSDOM (`ARQ-05`). | 3 módulos con grafo acíclico y `Storage`/reloj/ID inyectables. |
| **Accesibilidad y responsive** | `360×640` a `1440×900`, `scrollWidth <= innerWidth`, 100 % operable con teclado (`RNF-02`, `RNF-03`, `CA-14`). | HTML semántico, CSS mobile-first, gestión explícita de foco y `role="alert"` / `aria-live="polite"`. |

---

## 2. Estructura de archivos y dependencias

```text
experimento-taskflow/
├── package.json                # { "name": "taskflow", "private": true, "type": "module" } (0 deps)
├── index.html                  # Shell HTML5 semántico, landmarks, controles base y CSP estricta
├── styles/
│   └── app.css                 # Sistema visual mobile-first, doble codificación de prioridad, a11y
├── src/
│   ├── domain.js               # Lógica de negocio pura e inmutable (0 dependencias DOM/Storage)
│   ├── storage.js              # Adaptador localStorage versionado e inyectable (depende solo de domain.js)
│   └── app.js                  # Estado UI en memoria, bindings DOM, foco, Deshacer (5 s) y evento storage
└── tests/
    ├── domain.test.mjs         # Pruebas unitarias puras (RN-01..RN-07, límites, filtros, 500 tareas)
    └── storage.test.mjs        # Pruebas de contrato/resiliencia con fake Storage
```

Dependencias estrictamente unidireccionales: `index.html + app.css` → `src/app.js` → `src/storage.js` → `src/domain.js` (0 imports en `domain.js`).

---

## 3. Modelo de datos, dueño del estado y recuperación

- **Entidad `Task` (inmutable):** `{ id, titulo, prioridad ('alta'|'media'|'baja'), completada (boolean), creadaEn (ISO-8601), actualizadaEn (ISO-8601) }`.
- **Dueño del estado:** `appState` en `src/app.js`: `tasks`, `filters` (`estado`, `prioridad`, `busqueda` — efímeros), `editingId` (máx. 1), `undoBuffer` (`{ task, index, timerId }` por 5000 ms) y `storageStatus` (`mode`: `'ok' | 'corrupted' | 'memory-only'`, `code`, `message`, `discardedCount`).
- **Política de recuperación:**
  1. Error de validación (`RN-04`): nunca muta memoria ni `localStorage`.
  2. Corrupción al iniciar (`CORRUPT_JSON`, `INVALID_SCHEMA`, `PARTIAL_CORRUPTION`): **no sobrescribe `localStorage` silenciosamente**; arranca seguro (`[]` o ítems válidos) y muestra banner `role="alert"` con `Restablecer almacenamiento` (`storage.reset(appState.tasks)`).
  3. Fallo de escritura (`QUOTA_EXCEEDED`, `SECURITY_ERROR`, `STORAGE_UNAVAILABLE`): mantiene cambio en memoria (`memory-only`) con banner `role="alert"` y botón `Reintentar guardado` (ocultando `Restablecer almacenamiento` ante cuota para no destruir el snapshot previo; decisión cerrada en `B-01/DEF-QA-01`).
  4. Multi-pestaña (`window.addEventListener('storage', ...)`): recarga `taskflow:v1` con política *last-write-wins*, preservando edición en curso salvo que la tarea haya sido eliminada en otra pestaña.

---

## 4. Contrato de `src/domain.js` (funciones puras e inmutables)

- **Constantes:** `PRIORITIES = ['alta', 'media', 'baja']`, `DEFAULT_PRIORITY = 'media'`, `STATUS_FILTERS = ['todas', 'pendientes', 'completadas']`, `PRIORITY_FILTERS = ['todas', 'alta', 'media', 'baja']`, `TITLE_MIN_LENGTH = 1`, `TITLE_MAX_LENGTH = 200`, `DEFAULT_FILTERS`.
- **Funciones:**
  - `normalizeTitle(rawTitle)` → `string` (`trim()`, literal sin escape HTML).
  - `validateTitle(rawTitle)` → `{ ok: true, value }` | `{ ok: false, code: 'TITLE_INVALID_TYPE'|'TITLE_EMPTY'|'TITLE_TOO_LONG', message }`.
  - `isValidPriority(prioridad)` → `boolean`.
  - `generateTaskId({ cryptoObj, now, random } = {})` → `randomUUID()` o fallback `task-<base36Time>-<seq>-<base36Rand>`.
  - `validateTaskRecord(raw)` → `{ ok: true, task }` | `{ ok: false, code: 'INVALID_TASK_RECORD' }`.
  - `createTask(tasks, { titulo, prioridad }, { now, idGenerator } = {})` → `{ ok, task?, tasks, code?, message? }`.
  - `updateTask(tasks, id, { titulo, prioridad }, { now } = {})` → preserva `id`, `creadaEn` y `completada`.
  - `toggleTask(tasks, id, { now } = {})` → invierte `completada`.
  - `deleteTask(tasks, id)` → `{ ok, removed?, removedIndex?, tasks }`.
  - `restoreTask(tasks, task, index = 0)` → idempotente (no duplica si `task.id` ya existe).
  - `sortTasks(tasks)` → descendente por `creadaEn`, estable ante empate.
  - `filterTasks(tasks, filters)` → `AND` (`estado` × `prioridad` × `busqueda` *case-insensitive*) + `sortTasks`.
  - `computeCounters(allTasks, visibleTasks)` → `{ total, pendientes, completadas, mostrando }`.
  - `hasActiveFilters(filters)` → `boolean`.

---

## 5. Contrato de `src/storage.js` (persistencia `taskflow:v1`)

- **Clave y esquema:** `STORAGE_KEY = 'taskflow:v1'`, `SCHEMA_VERSION = 1`, JSON `{ version: 1, tasks: [...] }`.
- **API inyectable:** `createTaskStorage({ storage, key = STORAGE_KEY } = {})` → `{ key, load, save, reset }` + wrappers `loadTasks`, `saveTasks`, `resetStorage`.
- **Resolución segura:** accede a `globalThis.localStorage` dentro de `try/catch` (captura `SecurityError` en acceso de propiedad).
- **Retornos sin excepciones no capturadas:**
  - `load()`: `status` en `'empty' | 'ok' | 'corrupted' | 'partial' | 'unavailable'`; `errorCode` en `null | 'CORRUPT_JSON' | 'INVALID_SCHEMA' | 'PARTIAL_CORRUPTION' | 'SECURITY_ERROR' | 'STORAGE_UNAVAILABLE'`; `tasks`, `discardedCount`, `message`.
  - `save(tasks)`: `{ ok, errorCode: null | 'QUOTA_EXCEEDED' | 'SECURITY_ERROR' | 'STORAGE_UNAVAILABLE' | 'WRITE_ERROR', message }`.
  - `reset(tasks = [])`: `removeItem(key)` + `setItem(key, { version: 1, tasks })`, idempotente.

---

## 6. Seguridad cliente (`RN-08`, `RNF-06`) y orquestación DOM (`src/app.js`)

- **Anti-XSS estricto:** solo `createElement` + `textContent` / `input.value` / `setAttribute`. Prohibido `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, manejadores inline.
- **CSP estricta en `index.html`:** `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'`. Visibilidad y estados solo vía `hidden` y `classList` (sin estilos inline).
- **Validación `201` chars (`CA-03`):** no usar `maxlength="200"` silencioso como barrera única; validar desde `validateTitle()` para garantizar feedback accesible `role="alert"` + `aria-invalid="true"` + foco.
- **Privacidad:** `0` requests externos y sin loguear títulos de usuario en consola.
