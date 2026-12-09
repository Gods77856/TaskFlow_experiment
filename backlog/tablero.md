# Tablero de Backlog Local — TaskFlow (Experimento ISW)

- **Destino Jira remoto:** `SIN CONECTOR EN ESTA SESIÓN` (backlog local en `backlog/` validado con `validar_ticket.py`; no se inventan claves Jira remotas ni cuentas humanas).
- **Convención de tipos (F08):** `Story` para código de producto (`EXP-03`, `EXP-04`); `Task` para trabajo sin código de producto (`EXP-01`, `EXP-02`, `EXP-05`, `EXP-06`).
- **Adaptación experimental (`DEC-00`):** Responsables humanos en `PENDIENTE`; `aceptacion_humana` nunca se falsifica.

| ID local | Clave Jira | Tipo | Título | Estado | Estimación propuesta | Dependencias | Especialidad AI | Artefacto |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `EXP-01` | Local | Task | Requisitos (`RF/RNF/CA`), `CU-01` y UX | Integrado (`PR-01`, `c881400`) | — | Ninguna | `isw-requisitos`, `isw-ux` | `docs/requisitos.md`, `docs/ux.md` |
| `EXP-02` | Local | Task | Arquitectura vanilla (`DEC-01`) y backlog local | En curso (`docs/EXP-02-arquitectura-backlog`) | — | `EXP-01` | `isw-arquitectura`, `isw-jira` | `docs/arquitectura.md`, `backlog/` |
| `EXP-03` | Local | Story | Modelo de dominio, validaciones y persistencia `localStorage` | Por hacer | 5 pts | `EXP-01`, `EXP-02` | `isw-desarrollo` | `backlog/EXP-03.md` |
| `EXP-04` | Local | Story | UI HTML5 semántica, CSS3 responsive, CRUD, filtros y Deshacer | Por hacer | 8 pts | `EXP-03` | `isw-desarrollo` | `backlog/EXP-04.md` |
| `EXP-05` | Local | Task | Validación integral QA, revisión independiente y navegador | Por hacer | 3 pts | `EXP-03`, `EXP-04` | `isw-qa`, `isw-revision`, `browser` | `backlog/EXP-05.md` |
| `EXP-06` | Local | Task | Paquete de entrega reproducible, memoria y métricas finales | Por hacer | 2 pts | `EXP-05` | `isw-entrega`, `isw-conocimiento` | `backlog/EXP-06.md` |
