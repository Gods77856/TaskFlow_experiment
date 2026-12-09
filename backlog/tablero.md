# Tablero de Backlog Local — TaskFlow (Experimento ISW)

- **Destino Jira remoto:** `SIN CONECTOR EN ESTA SESIÓN` (backlog local en `backlog/` validado `4/4` con `validar_ticket.py`; no se inventan claves Jira remotas ni cuentas humanas).
- **Convención de tipos (F08):** `Story` para código de producto (`EXP-03`, `EXP-04`); `Task` para trabajo sin código de producto (`EXP-01`, `EXP-02`, `EXP-05`, `EXP-06`).
- **Adaptación experimental (`DEC-00`):** Integrados técnicamente en `main` bajo `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`; `aceptacion_humana` permanece **`PENDIENTE`** en todos los ítems.

| ID local | Clave Jira | Tipo | Título | Estado técnico | Aceptación humana | PR / Commit | Artefacto principal |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `EXP-01` | Local | Task | Requisitos (`RF/RNF/CA`), `CU-01` y UX | `VERIFICADA` (Integrado) | `PENDIENTE` (`DEC-00`) | `PR-01` (`c881400`) | `docs/requisitos.md`, `docs/ux.md` |
| `EXP-02` | Local | Task | Arquitectura vanilla (`DEC-01`) y backlog local | `VERIFICADA` (Integrado) | `PENDIENTE` (`DEC-00`) | `PR-02` (`46a7b97`) | `docs/arquitectura.md`, `backlog/` |
| `EXP-03` | Local | Story | Modelo de dominio, validaciones y persistencia `localStorage` | `VERIFICADA` (`29/29`) | `PENDIENTE` (`DEC-00`) | `PR-03` (`851ebb2`) + `PR-04` (`400f310`) | `src/domain.js`, `src/storage.js`, `tests/*.test.mjs` |
| `EXP-04` | Local | Story | UI HTML5 semántica, CSS3 responsive, CRUD, filtros y Deshacer | `VERIFICADA` (`browser` + `29/29`) | `PENDIENTE` (`DEC-00`) | `PR-04` (`df22e25`) | `index.html`, `styles/app.css`, `src/app.js` |
| `EXP-05` | Local | Task | Validación integral QA, revisión independiente y navegador | `VERIFICADA` (`7/7` cerrados) | `PENDIENTE` (`DEC-00`) | `PR-04` (`df22e25`) | `docs/qa-informe.md`, `docs/revision-informe.md` |
| `EXP-06` | Local | Task | Paquete de entrega reproducible, memoria y métricas finales | `VERIFICADA` (Cierre `v1.0.0-exp`) | `PENDIENTE` (`DEC-00`) | `PR-05` (`main`) | `docs/operacion.md`, `docs/informe-experimento.md`, `README.md` |
