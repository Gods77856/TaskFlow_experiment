# EXP-06 — Paquete de entrega reproducible, memoria compartida y cierre de métricas del experimento

**Dado** que `EXP-03` y `EXP-04` superaron la validación QA, la revisión independiente y la prueba en navegador de `EXP-05` y se integraron en `main` con PRs locales trazables bajo `DEC-00`

**Cuando** se prepara la documentación de entrega reproducible, se actualiza la memoria compartida del proyecto y se consolida el informe real de métricas del experimento

**Entonces** el repositorio en `main` queda autocontenido, verificable de punta a punta con comandos reproducibles, con trazabilidad honesta (`aceptacion_humana: PENDIENTE` y `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`) y con métricas reales de calidad, tiempos, carga de contexto, errores y retrabajo

## Notas Técnicas
- **Propósito:** Cerrar el ciclo de entrega, gestión del conocimiento y evaluación experimental (`OBJ-04`, `brief.md`, `configuracion-proceso.md`, `DEC-00`).
- **Alcance incluido:**
  - Paquete de entrega reproducible (`README.md`, `docs/operacion.md` con arranque local HTTP, comandos de pruebas/validación y recuperación local Git) + etiqueta `v1.0.0-exp`.
  - Actualización coherente de las 4 capas de memoria compartida (`estado.md`, `contexto/sesion.json`, `contexto/funcionalidades.json` + `evidencia/`, `contexto/mapa.json` + `INDICE.md` y `backlog/tablero.md`) conservando `aceptacion_humana: PENDIENTE`.
  - Consolidación de `docs/informe-experimento.md` con mediciones observadas (sin fabricar tokens ni datos).
- **Exclusiones:** Despliegue externo/producción, `git push`, publicación en Jira/GitHub remotos (sin conectores activos en esta sesión).
- **Entradas y contratos:** Historial Git de `main`, evidencia de `EXP-05`, PRs en `prs/`, `docs/experimento-protocolo.md` y `DEC-00`.

## Criterios de Aceptación
- CA-EXP06-01: [OBJ-04, RNF-01] `README.md` y `docs/operacion.md` documentan ejecución reproducible local y todos los comandos verificados pasan en verde sobre el commit final de `main`.
- CA-EXP06-02: [OBJ-04, DEC-00] Las 4 capas de memoria compartida, `backlog/tablero.md` y `prs/` reflejan el estado final exacto ligado a commits reales con `aceptacion_humana: PENDIENTE` y `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`.
- CA-EXP06-03: [OBJ-04] `docs/informe-experimento.md` reporta métricas reales observadas de calidad, tiempos, carga de contexto/tokens (separando datos exactos de estimaciones), errores, retrabajo y límites abiertos.
- CA-EXP06-04: [configuracion-proceso.md] Sobre `main` final se verifican árbol limpio, `git-check`, `node --test tests/*.test.mjs` al 100 % y `validar_ticket.py` en verde para todos los tickets en `backlog/`.

## Gestión y trazabilidad
- ID local: EXP-06
- Tipo (F08): Task
- Prioridad propuesta: Media
- Requisitos / CU: OBJ-04; RNF-01; `brief.md`; `configuracion-proceso.md`; `DEC-00`
- Dependencias: EXP-05
- Estimación propuesta (Fibonacci, pendiente consenso humano): 2 puntos
- Rama prevista: `docs/EXP-06-entrega-cierre`
- Responsables: Assignee/Desarrollador/Reviewer humano PENDIENTE (`DEC-00`); especialidad auxiliar AI: `isw-entrega`, `isw-conocimiento`, `isw-coordinador`.
