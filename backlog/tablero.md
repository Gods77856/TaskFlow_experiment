# Tablero de Backlog — TaskFlow (Experimento ISW)

- **Destino Jira remoto:** Espacio **`TF`** (*TaskFlow Experimento ISW*, tablero `34`) en `https://facumauvecin.atlassian.net/jira/software/projects/TF/boards/34` — sincronizado vía `twg` CLI (`backlog/mapa-jira.json`, `6/6` tickets validados con `validar_ticket.py`).
- **Repositorio GitHub público:** `https://github.com/Gods77856/TaskFlow_experiment`
- **Convención de tipos (F08):** `Historia` (`Story`) para código de producto (`EXP-03`, `EXP-04`); `Tarea` (`Task`) para trabajo sin código de producto (`EXP-01`, `EXP-02`, `EXP-05`, `EXP-06`); `Epic` (`TF-1`) para agrupar el experimento completo.
- **Adaptación experimental (`DEC-00`):** Todos los ítems fueron integrados en `main` y transitados a **`Finalizada`** en Jira bajo `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`; `aceptacion_humana` permanece **`PENDIENTE`** (no se simula firma humana en PRs).

| ID local | Clave Jira | Tipo | Título | Estado Jira | Estado técnico | Aceptación humana | PR / Commit | Artefacto principal |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `EPIC-TF` | [`TF-1`](https://facumauvecin.atlassian.net/browse/TF-1) | Epic | TaskFlow — Experimento integral equipo ISW (`v1.0.0-exp`) | `Finalizada` | `VERIFICADA` (`v1.0.0-exp`) | `PENDIENTE` (`DEC-00`) | `main` (`4d99259`) | Repositorio completo + CI |
| `EXP-01` | [`TF-2`](https://facumauvecin.atlassian.net/browse/TF-2) | Tarea | Requisitos (`RF/RNF/CA`), `CU-01` y UX | `Finalizada` | `VERIFICADA` (Integrado) | `PENDIENTE` (`DEC-00`) | `PR-01` (`c881400`) | `docs/requisitos.md`, `docs/ux.md` |
| `EXP-02` | [`TF-3`](https://facumauvecin.atlassian.net/browse/TF-3) | Tarea | Arquitectura vanilla (`DEC-01`) y backlog validado | `Finalizada` | `VERIFICADA` (Integrado) | `PENDIENTE` (`DEC-00`) | `PR-02` (`46a7b97`) | `docs/arquitectura.md`, `backlog/` |
| `EXP-03` | [`TF-4`](https://facumauvecin.atlassian.net/browse/TF-4) | Historia | Modelo de dominio, validaciones y persistencia `localStorage` | `Finalizada` | `VERIFICADA` (`29/29`) | `PENDIENTE` (`DEC-00`) | `PR-03` (`851ebb2`) + `400f310` | `src/domain.js`, `src/storage.js`, `tests/*.test.mjs` |
| `EXP-04` | [`TF-5`](https://facumauvecin.atlassian.net/browse/TF-5) | Historia | UI HTML5 semántica, CSS3 responsive, CRUD, filtros y Deshacer | `Finalizada` | `VERIFICADA` (`browser` + `29/29`) | `PENDIENTE` (`DEC-00`) | `PR-04` (`df22e25`) | `index.html`, `styles/app.css`, `src/app.js` |
| `EXP-05` | [`TF-6`](https://facumauvecin.atlassian.net/browse/TF-6) | Tarea | Validación integral QA, revisión independiente y navegador | `Finalizada` | `VERIFICADA` (`7/7` cerrados) | `PENDIENTE` (`DEC-00`) | `PR-04` (`df22e25`) | `docs/qa-informe.md`, `docs/revision-informe.md` |
| `EXP-06` | [`TF-7`](https://facumauvecin.atlassian.net/browse/TF-7) | Tarea | Paquete de entrega reproducible, memoria y métricas finales | `Finalizada` | `VERIFICADA` (Cierre `v1.0.0-exp`) | `PENDIENTE` (`DEC-00`) | `PR-05` (`15e71f9`) | `docs/operacion.md`, `docs/informe-experimento.md`, `README.md` |
