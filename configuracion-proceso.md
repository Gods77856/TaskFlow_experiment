# Configuración del proceso — TaskFlow (Experimento ISW)

Estado: **ACTIVA (con adaptación experimental registrada)**. Base: F08, `Metodologia para proyectos.pdf`, pp. 1–6 + políticas ISW.

| Aspecto | Base ISW / F08 | Decisión del proyecto y motivo |
| --- | --- | --- |
| Modo de autonomía | `guiado` o `ceo_autonomo` | **`ceo_autonomo`** (autorizado explícitamente para el experimento sin intervención humana) |
| Ceremonia por defecto | Proporcional T0–T3 | **`T2` (Feature estándar multi-componente)** |
| Git obligatorio (`docs/GIT.md`) | `main` protegida; rama por tarea; PR con aprobación humana; evidencia ligada al commit | **ACTIVO localmente.** Ramas `docs/EXP-*` y `feat/EXP-*`; PRs documentados en `prs/`; merge a `main` solo tras QA + Revisión independiente bajo adaptación experimental `DEC-00`. |
| Concurrencia | Lecturas en paralelo; propiedad exclusiva por archivo; `git worktree` para escritura paralela; único integrador | **ACTIVO** (`isw-coordinador` como único integrador) |
| Circuit breakers (límites) | Máx. 3 ciclos/ticket; corte tras 2 fallos idénticos; ≤ 2–3 subagentes/tanda; ≤ 6 delegaciones T2; paquete ≤ 6.000 chars | **ACTIVO** (medido en `docs/informe-experimento.md`) |
| Stack | Según necesidad | HTML5 semántico + CSS3 moderno + JavaScript ES Modules (sin backend, sin build obligatorio) + pruebas automatizadas con `node --test` |
| Tickets / Jira | Story para código; Task sin código; formato obligatorio (Dado/Cuando/Entonces + Notas Técnicas + Criterios de Aceptación) | **Sincronizado en Jira Cloud (`TF`, tablero `34`) vía `twg` CLI** (`backlog/mapa-jira.json`, `6/6` tickets validados con `validar_ticket.py`, `TF-1`..`TF-7` en estado `Finalizada` bajo `DEC-00`). |
| DONE | Implementación en rama, pruebas en verde sobre commit, evidencia y aprobación humana | **Adaptación `DEC-00`:** evidencia técnica + revisión independiente + verificación browser obligatorias; `aceptacion_humana` se conserva `PENDIENTE` sin falsificar firmas |

## Destinos y acceso
- Sitio/proyecto Jira: **`facumauvecin.atlassian.net`** · espacio **`TF`** (*TaskFlow Experimento ISW*, tablero `34`, `https://facumauvecin.atlassian.net/jira/software/projects/TF/boards/34`) conectado mediante Atlassian `twg` CLI (OAuth).
- Repositorio GitHub público: `https://github.com/Gods77856/TaskFlow_experiment` (`origin` vía SSH bajo cuenta `Gods77856`).
- Entorno de ejecución/pruebas: `node --test` (Node v24) + GitHub Actions CI (`.github/workflows/ci.yml`) + servidor estático local + subagente `browser`.

## Comandos verificados del proyecto
- Pruebas unitarias/integración JS: `node --test tests/*.test.mjs` (`29/29` en verde).
- Validación de tickets: `python -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\validar_ticket.py" backlog/<ID>.md`.
- Comprobación Git: `python -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\contexto_proyecto.py" git-check --proyecto "."`.
