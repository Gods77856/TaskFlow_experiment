# DEC-01 — Arquitectura modular Vanilla ES Modules y políticas `ARQ-01`..`ARQ-06`

- **Fecha:** 2026-12-09
- **Estado:** INTEGRADA (aceptación humana `PENDIENTE` bajo adaptación experimental `DEC-00`)
- **Alcance:** TaskFlow — arquitectura cliente sin backend (`docs/arquitectura.md`, `docs/requisitos.md`, `docs/ux.md`)

## Decisiones (`ARQ-01`..`ARQ-06`)

1. **`ARQ-01` — Esquema versionado y corrupción parcial:** Clave `taskflow:v1` con sobre `{ version: 1, tasks: [...] }`. En corrupción total o parcial nunca se sobrescribe automáticamente `localStorage` al cargar; en parcial se recuperan ítems válidos reportando `discardedCount` y en ambos casos se ofrece botón explícito `Restablecer almacenamiento`. *Revisión:* añadir migrador `v1 -> v2` si cambia el esquema.
2. **`ARQ-02` — Política ante `QuotaExceededError` / `SecurityError`:** `storage.js` captura todo error sin lanzar excepciones no controladas; `app.js` conserva el cambio en memoria (`memory-only`) con banner `role="alert"` y botón `Reintentar guardado` (y `Restablecer almacenamiento` ante cuota). *Revisión:* evaluar IndexedDB si crece el volumen de datos.
3. **`ARQ-03` — Generación de `id` portátil:** `globalThis.crypto.randomUUID()` cuando exista, con fallback sin dependencias `task-<base36Time>-<seq>-<base36Rand>` e inyección opcional en pruebas.
4. **`ARQ-04` — Multi-pestaña:** Escuchar `window.addEventListener('storage', ...)` para `taskflow:v1` con política *last-write-wins*, conservando edición activa salvo borrado remoto de la tarea editada.
5. **`ARQ-05` — Desacoplamiento para `node --test`:** 3 módulos ES acíclicos (`domain.js` puro, `storage.js` con `Storage` inyectable, `app.js` DOM) + `package.json` mínimo (`"type": "module"`, 0 dependencias, 0 build) para pruebas limpias en Node v24 sin JSDOM.
6. **`ARQ-06` — Ordenamiento y búsqueda:** Orden descendente estable por `creadaEn` (`SUP-07`); búsqueda literal *case-insensitive* tras `trim()` (`RN-07`, `SUP-04`) sin regex de usuario (evita errores y ReDoS); filtros efímeros en memoria (`SUP-06`).
