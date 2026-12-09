# Registro de decisiones del proyecto

## DEC-00 — Adaptación experimental sin intervención humana (2026-12-09)
- **Contexto:** El usuario solicitó un experimento real de punta a punta con el equipo ISW para medir calidad, tiempo, carga de contexto/tokens y errores, indicando expresamente que no habrá intervención humana para definir alcance ni aprobar PRs.
- **Decisión:** Activar `modo_autonomia = ceo_autonomo` y `nivel_ceremonia = T2`. El Coordinador fija el alcance acotado al prompt, ejecuta revisiones independientes (`isw-qa` + `isw-revision` + verificación real en navegador) y realiza los merges locales `--no-ff` hacia `main` registrando cada PR en `prs/`.
- **Salvaguarda de honestidad F08:** Nunca se falsifica una aprobación humana (`aceptacion_humana` permanece `PENDIENTE` en `contexto/funcionalidades.json`, documentando `ADAPTACION_EXPERIMENTAL_SIN_HUMANO` en los PRs).
- **Alternativas descartadas:** Detener el experimento en cada puerta humana (violaría la consigna experimental) o falsificar aprobación humana (violaría `AGENTS.md` y F08 p. 4).
- **Condición de revisión:** Cualquier paso posterior a producción o repositorio remoto real exige reactivar las 5 Puertas Humanas Obligatorias.
