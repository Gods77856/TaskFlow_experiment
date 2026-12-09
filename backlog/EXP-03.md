# EXP-03 — Modelo de dominio TaskFlow, validaciones y persistencia resiliente en localStorage

**Dado** que TaskFlow cuenta con la especificación funcional (`docs/requisitos.md`), el caso de uso (`docs/casos-uso/CU-01.md`) y el diseño arquitectónico acordado en `EXP-02` (`docs/arquitectura.md`, `docs/decisiones/DEC-01-arquitectura-vanilla.md`) para operar completamente en cliente sin backend ni dependencias externas

**Cuando** se implementan los módulos JavaScript ES Modules puros `src/domain.js`, `src/storage.js` y `package.json` (`"type": "module"`, 0 deps) junto con su suite automatizada en `tests/domain.test.mjs` y `tests/storage.test.mjs`

**Entonces** todas las operaciones CRUD, invariantes de edición, filtrado no destructivo `AND`, restauración idempotente para `Deshacer`, persistencia versionada `taskflow:v1` y recuperación segura ante `localStorage` vacío, corrupto o bloqueado operan sin excepciones no capturadas y quedan verificadas en verde con `node --test`

## Notas Técnicas
- **Propósito:** Desacoplar la lógica de negocio y el acceso a almacenamiento de la capa DOM (`ARQ-05`) para asegurar integridad de datos, resiliencia ante los cuatro fallos de `localStorage` y pruebas automatizadas rápidas sin navegador (`node --test` en Node v24).
- **Alcance incluido:**
  - `package.json` mínimo (`{ "name": "taskflow", "private": true, "type": "module" }`, 0 dependencias) y `src/domain.js` (0 imports): normalización con `trim()`, validación `1..200` chars, prioridades `{alta, media, baja}` (defecto `media`), `generateTaskId()` portátil (`ARQ-03`), CRUD inmutable (`createTask`, `updateTask`, `toggleTask`, `deleteTask`, `restoreTask` idempotente), ordenamiento descendente estable por `creadaEn`, filtrado `AND` + búsqueda *case-insensitive* (`filterTasks`), contadores (`computeCounters`) y `hasActiveFilters`.
  - `src/storage.js` (depende solo de `src/domain.js`): clave `taskflow:v1`, esquema `{ version: 1, tasks: [...] }`, `createTaskStorage({ storage, key })` inyectable y wrappers (`loadTasks`, `saveTasks`, `resetStorage`), captura total de `CORRUPT_JSON`, `INVALID_SCHEMA`, `PARTIAL_CORRUPTION` (sin sobrescribir al cargar), `QUOTA_EXCEEDED`, `SECURITY_ERROR` y `STORAGE_UNAVAILABLE`.
  - Suite automatizada en `tests/domain.test.mjs` y `tests/storage.test.mjs` ejecutable con `node --test tests/*.test.mjs`, cubriendo casos de éxito, error, límites (`1`, `200`, `201`), los 4 modos de fallo de `localStorage` y benchmark con `500` tareas (`≤ 100 ms`).
- **Exclusiones:** Renderizado DOM, CSS y eventos UI (cubiertos en `EXP-04`); backend, autenticación, dependencias externas y build (`RNF-01`).
- **Entradas y contratos:** `docs/arquitectura.md` §3–§5, `docs/decisiones/DEC-01-arquitectura-vanilla.md`, `docs/requisitos.md` y `docs/casos-uso/CU-01.md`.

## Criterios de Aceptación
- CA-EXP03-01: [CA-01, RF-01, RN-01, RN-02, SUP-01, SUP-07] Al crear una tarea con título `"  Preparar informe  "` y prioridad `"alta"` (o defecto `"media"`), el dominio guarda `"Preparar informe"`, asigna `id` único, `creadaEn` y `completada: false`, mantiene orden descendente y suma `1` a `total` y `pendientes`; verificado en `node --test`.
- CA-EXP03-02: [CA-02, CA-03, RF-02, RN-01, RN-04, SUP-02] Al intentar crear o editar con `""`, `"   "`, `"\t\n"` o `201` caracteres tras `trim()`, retorna error estructurado sin mutar la colección ni escribir en `localStorage`; títulos de `1` y `200` caracteres se aceptan; verificado en `node --test`.
- CA-EXP03-03: [CA-05, CA-06, RF-03, RN-03, RN-04] Editar título y prioridad actualiza solo esos campos y `actualizadaEn`, preservando idénticos `id`, `creadaEn` y `completada`; ante edición inválida o `id` inexistente la colección y storage no cambian; verificado en `node --test`.
- CA-EXP03-04: [CA-07, CA-08, RF-04, RF-05, RN-05, SUP-03] Alternar estado cambia `completada` entre `false` y `true` actualizando contadores; eliminar devuelve `removed` y `removedIndex` y `restoreTask` restaura la tarea íntegra de forma idempotente sin duplicar; verificado en `node --test`.
- CA-EXP03-05: [CA-09, RF-06, RF-07, RN-06, RN-07, SUP-04, SUP-06] Aplicar en conjunto estado `pendientes`, prioridad `alta` y búsqueda `"  PAGAR "` devuelve solo coincidencias sin mutar tareas ni contadores globales, exponiendo `mostrando` exacto y sin persistir filtros; verificado en `node --test`.
- CA-EXP03-06: [CA-10, CA-11, RF-08, RF-09] Toda operación CRUD válida persiste en `taskflow:v1` y recarga íntegra; con storage vacío inicializa colección vacía con `0` errores y contadores en `0`; verificado en `node --test`.
- CA-EXP03-07: [CA-12, CA-13, RF-09, RNF-05] Ante JSON corrupto, esquema inválido o corrupción parcial, `load()` captura el fallo sin sobrescribir ni lanzar excepciones y `reset()` restablece almacenamiento limpio; ante `QuotaExceededError` o `SecurityError`, retorna código de error estructurado sin crash; verificado con fake `Storage` en `node --test`.
- CA-EXP03-08: [RNF-01, RNF-04, RN-08, ARQ-05] `node --test tests/*.test.mjs` finaliza 100 % en verde sin navegador, red ni dependencias externas; títulos HTML/script se conservan literales; con `500` tareas CRUD y filtrado ejecutan en `≤ 100 ms`.

## Gestión y trazabilidad
- ID local: EXP-03
- Tipo (F08): Story
- Prioridad propuesta: Alta
- Requisitos / CU: OBJ-01–OBJ-03; RF-01–RF-09; RN-01–RN-08; RNF-01, RNF-04–RNF-06; CA-01–CA-03, CA-05–CA-13; CU-01
- Dependencias: EXP-01, EXP-02
- Estimación propuesta (Fibonacci, pendiente consenso humano): 5 puntos
- Rama prevista: `feat/EXP-03-dominio-persistencia`
- Responsables: Assignee/Desarrollador/Reviewer humano PENDIENTE (`DEC-00`); especialidad auxiliar AI: `isw-desarrollo`.
