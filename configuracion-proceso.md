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
| Tickets / Jira | Story para código; Task sin código; formato obligatorio (Dado/Cuando/Entonces + Notas Técnicas + Criterios de Aceptación) | **Backlog local en `backlog/`** validado 100 % con `validar_ticket.py` (sin conector Jira remoto disponible en esta sesión) |
| DONE | Implementación en rama, pruebas en verde sobre commit, evidencia y aprobación humana | **Adaptación `DEC-00`:** evidencia técnica + revisión independiente + verificación browser obligatorias; `aceptacion_humana` se conserva `PENDIENTE` sin falsificar firmas |

## Destinos y acceso
- Sitio/proyecto Jira: **SIN CONECTOR EN ESTA SESIÓN** (se genera backlog local listo para sincronizar en `backlog/`).
- Repositorio Git: **Local** en `C:\Users\Facu\.gemini\antigravity\scratch\experimento-taskflow` (`gh` no autenticado; sin remoto).
- Entorno de ejecución/pruebas: `node --test` (Node v24.18.0) + servidor estático local + subagente `browser`.

## Comandos verificados del proyecto
- Pruebas unitarias/integración JS: `node --test tests/*.test.mjs` *(se registrará tras crear la suite)*.
- Validación de tickets: `python -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\validar_ticket.py" backlog/<ID>.md`.
- Comprobación Git: `python -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\contexto_proyecto.py" git-check --proyecto "."`.
