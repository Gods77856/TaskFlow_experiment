# EXP-01 — Especificación funcional (RF/RNF/CA), CU-01 y diseño UX

**Dado** que el usuario definió el objetivo experimental de construir TaskFlow desde cero (gestión de tareas web responsive con creación, edición, eliminación, completado, filtrado, prioridades, persistencia `localStorage` y validación anti-vacío sin backend)

**Cuando** se redactan la especificación funcional (`docs/requisitos.md`), el caso de uso estructurado (`docs/casos-uso/CU-01.md`) y el diseño de experiencia de usuario (`docs/ux.md`)

**Entonces** todo el alcance funcional (`RF-01`–`RF-09`), reglas de negocio (`RN-01`–`RN-08`), requisitos no funcionales (`RNF-01`–`RNF-06`), criterios de aceptación verificables (`CA-01`–`CA-14`), los 7 estados de UI y el protocolo de verificación UX quedan formalizados e integrados en `main` (`PR-01`, commit `c881400`)

## Notas Técnicas
- **Propósito:** Establecer la línea base verificable de requisitos y UX antes de diseñar arquitectura o escribir código, eliminando ambigüedades sobre validaciones, filtros combinados, `Deshacer` y manejo de fallos en `localStorage`.
- **Alcance incluido:**
  - `docs/requisitos.md`: 4 objetivos (`OBJ-01`–`OBJ-04`), 9 requisitos funcionales (`RF-01`–`RF-09`), 8 reglas de negocio (`RN-01`–`RN-08`), 6 requisitos no funcionales (`RNF-01`–`RNF-06`), 7 supuestos explícitos (`SUP-01`–`SUP-07`) y 14 criterios de aceptación (`CA-01`–`CA-14`).
  - `docs/casos-uso/CU-01.md`: caso de uso principal con precondiciones, flujo principal, flujos alternativos y postcondiciones.
  - `docs/ux.md`: 7 estados de interfaz, accesibilidad por teclado, objetivos táctiles `≥ 44×44 px`, métricas HEART y checklist de validación UX.
- **Exclusiones:** Diseño de módulos técnicos (cubierto en `EXP-02`) e implementación de código (`EXP-03`, `EXP-04`).
- **Entradas y contratos:** `brief.md`, `configuracion-proceso.md` y `docs/experimento-protocolo.md`.

## Criterios de Aceptación
- CA-EXP01-01: [OBJ-01–OBJ-03] `docs/requisitos.md` define requisitos funcionales (`RF-01`–`RF-09`), reglas de negocio (`RN-01`–`RN-08`), requisitos no funcionales (`RNF-01`–`RNF-06`) y criterios de aceptación (`CA-01`–`CA-14`) sin ambigüedad y trazables.
- CA-EXP01-02: [CU-01] `docs/casos-uso/CU-01.md` documenta el flujo completo CRUD, filtrado, persistencia y recuperación ante fallos.
- CA-EXP01-03: [RNF-02, RNF-03] `docs/ux.md` especifica los 7 estados de interfaz, doble codificación de prioridades, `Deshacer` (5 s) y criterios responsive (`375×667` y `1280×800`).
- CA-EXP01-04: [DEC-00] Los artefactos se integran en `main` mediante rama `docs/EXP-01-especificacion` y `PR-01` (`c881400`).

## Gestión y trazabilidad
- ID local: EXP-01
- Clave Jira: TF-2 (`https://facumauvecin.atlassian.net/browse/TF-2`)
- Tipo (F08): Task (`Tarea`)
- Prioridad propuesta: Alta
- Requisitos / CU: OBJ-01–OBJ-04; RF-01–RF-09; RN-01–RN-08; RNF-01–RNF-06; CA-01–CA-14; CU-01
- Dependencias: Ninguna (inicio tras `EXP-00`)
- Estimación propuesta (Fibonacci, pendiente consenso humano): 3 puntos
- Rama / PR / Commit: `docs/EXP-01-especificacion` · `PR-01` · `c881400`
- Responsables: Assignee/Reviewer humano en Jira (Facundo Mauvecin) bajo `DEC-00`; especialidad auxiliar AI: `isw-requisitos`, `isw-ux`.
