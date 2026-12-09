# EXP-05 — Validación integral QA, revisión independiente de código y prueba real en navegador

**Dado** que las Stories `EXP-03` y `EXP-04` están implementadas en sus ramas Git con su suite automatizada y aplicación servible localmente

**Cuando** se ejecutan la validación integral QA (`node --test` y verificación real en navegador a `375×667` y `1280×800`) y la revisión independiente de código sobre el commit candidato

**Entonces** se obtiene evidencia verificable y trazable de los criterios `CA-01`–`CA-14`, `0` errores `pageerror`/consola, `0` requests externos, ausencia de defectos bloqueantes y dictámenes independientes listos para habilitar la integración a `main` bajo `DEC-00`

## Notas Técnicas
- **Propósito:** Ejecutar la compuerta de calidad independiente exigida por `configuracion-proceso.md` y `DEC-00` (QA automatizado + prueba real en navegador + revisión independiente de código) evitando marcar trabajo como `DONE` solo por código generado.
- **Alcance incluido:**
  - Ejecución y captura de evidencia real de `node --test tests/*.test.mjs` sobre el commit evaluado (`CA-01`–`CA-13` y benchmark de `500` tareas `≤ 100 ms`).
  - Revisión independiente de código (`isw-revision`): auditoría de separación dominio/vista (`ARQ-05`), ausencia de `innerHTML` y estilos inline, cumplimiento de invariantes (`RN-01`–`RN-08`), manejo de errores y suficiencia de pruebas.
  - Prueba real en navegador sobre servidor estático local cubriendo `docs/ux.md` §4 y `CA-01`–`CA-14` en `375×667` y `1280×800` (vacío inicial, alta, rechazo vacío y `201` chars, anti-XSS, edición inline, toggle/eliminar/Deshacer, filtros `AND` y sin coincidencias, recarga `localStorage`, JSON corrupto + `Restablecer almacenamiento` y teclado).
- **Exclusiones:** Nuevas funcionalidades; certificación WCAG formal y pruebas moderadas con 5 usuarios humanos (se registran como pendientes humanos).
- **Entradas y contratos:** Commits de `EXP-03` y `EXP-04`, `docs/requisitos.md`, `docs/ux.md`, `docs/arquitectura.md`.

## Criterios de Aceptación
- CA-EXP05-01: [CA-01–CA-14, CU-01] Existe informe QA ligado al commit exacto con resultado observable (`APROBADA`/`FALLIDA`/`NO_EJECUTADA`) para `CA-01`–`CA-14` y evidencia real de `node --test tests/*.test.mjs` al 100 % en verde.
- CA-EXP05-02: [CA-04, CA-11–CA-14, RNF-01, RNF-02, RNF-05, RNF-06] La prueba real en navegador demuestra en `375×667` y `1280×800` que `scrollWidth <= innerWidth`, `0` requests externos, `0` errores en consola incluso ante JSON corrupto y render literal anti-XSS.
- CA-EXP05-03: [RNF-03, RNF-04, docs/ux.md §4] Se verifica operabilidad por teclado, los 7 estados de interfaz y rendimiento con `500` tareas (`≤ 100 ms` CRUD/filtro).
- CA-EXP05-04: [ARQ-05, RN-01–RN-08, DEC-00] Existe dictamen de revisión independiente (`isw-revision`) sobre el diff de `EXP-03` y `EXP-04` con severidad por hallazgo y `0` bloqueantes sin resolver.

## Gestión y trazabilidad
- ID local: EXP-05
- Tipo (F08): Task
- Prioridad propuesta: Alta
- Requisitos / CU: OBJ-01–OBJ-04; CA-01–CA-14; CU-01; `docs/ux.md` §4
- Dependencias: EXP-03, EXP-04
- Estimación propuesta (Fibonacci, pendiente consenso humano): 3 puntos
- Rama prevista: `docs/EXP-05-qa-revision`
- Responsables: Assignee/Desarrollador/Reviewer humano PENDIENTE (`DEC-00`); especialidad auxiliar AI: `isw-qa`, `isw-revision` y `browser`.
