# Estado para retomar — TaskFlow

- Objetivo activo / etapa: **EXPERIMENTO COMPLETADO (`v1.0.0-exp`)** — Todas las fases (`EXP-01`..`EXP-06`) integradas localmente en `main`.
- Modo de autonomía y ceremonia: `ceo_autonomo` (adaptación experimental `DEC-00`) · Nivel `T2`.
- Rama Git activa y release local: `main` · Etiqueta `v1.0.0-exp` (sin remoto conectado ni `git push`).
- Alcance entregado: App web TaskFlow completa (HTML5, CSS3 responsive, JS ES Modules + `localStorage` `taskflow:v1`, 0 dependencias, 0 backend) + documentación completa, backlog local validado, 5 PRs locales e informe de métricas (`docs/informe-experimento.md`).
- Decisiones aceptadas y pendientes del CEO: `DEC-00` (adaptación experimental) y `DEC-01` (arquitectura vanilla `ARQ-01`..`ARQ-06`). Pendiente revisión humana real para uso en producción (`DT-04`).
- Último resultado y archivos: `README.md`, `docs/operacion.md`, `docs/deuda-tecnica.md`, `docs/informe-experimento.md`, `prs/PR-05-entrega-cierre.md`, `contexto/funcionalidades.json`, `contexto/mapa.json`, `contexto/INDICE.md`.
- Versión/huella y evidencia de la última comprobación: `node --test tests/*.test.mjs` (**29/29 pass**, `~380 ms`, `evidencia/exp05-tests-post-fix.txt`), `validar_ticket.py` (**4/4 válidos**), `browser` E2E (`10/11` + `4/4` post-fix, `0` console errors, `0` 404).
- Estado técnico: `VERIFICADA`. Aceptación humana: **`PENDIENTE`** (`ADAPTACION_EXPERIMENTAL_SIN_HUMANO`, `DEC-00`).
- Riesgos, supuestos y bloqueos materiales: Sin conector remoto Jira ni `gh` autenticado; deuda técnica menor registrada en `docs/deuda-tecnica.md` (`DT-02`..`DT-05`).
- Último punto seguro y siguiente acción concreta: Release local `v1.0.0-exp` en `main` lista para revisión humana, pruebas con usuarios reales y, si se publica en remoto, activar Branch Protection Rules (`docs/operacion.md §5`) y desactivar `DEC-00`.
- Actualización: 2026-12-09 · `isw-coordinador` + `isw-conocimiento`.
