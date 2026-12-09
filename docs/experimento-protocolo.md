# Protocolo del Experimento ISW — TaskFlow

- **Inicio del experimento:** `2026-12-09T17:50:50-03:00`
- **Proyecto:** `experimento-taskflow` (gestor de tareas web HTML/CSS/JS + `localStorage`, responsive, sin backend)
- **Configuración bajo prueba:** Equipo ISW v2.0 en Antigravity (plugin nativo `isw-equipo` + 12 subagentes sandbox-safe + `contexto_proyecto.py` con `paquete`, `git-check` y `checkpoint`).

## Plan de tareas reales por fase
1. **Fase 0 — Bootstrap (`isw-coordinador`):** crear proyecto con `nuevo_proyecto.py`, configurar `main`, brief, proceso, `DEC-00` y `checkpoint`.
2. **Fase 1 — Especificación y UX (Tanda paralela 1: `isw-requisitos` + `isw-ux`):** casos de uso, requisitos verificables, recorridos de estados y métricas HEART; rama `docs/EXP-01-especificacion` → PR-01 → merge.
3. **Fase 2 — Arquitectura y Backlog Jira (Tanda paralela 2: `isw-arquitectura` + `isw-jira`):** diseño modular + ADR + 4 tickets Jira validados con `validar_ticket.py`; rama `docs/EXP-02-arquitectura-backlog` → PR-02 → merge.
4. **Fase 3 — Implementación (`isw-desarrollo` en ramas por ticket):**
   - `EXP-01` (`feat/EXP-01-modelo-persistencia`): modelo de dominio puro (`src/store.js`), validaciones anti-vacío, prioridades, filtros y `localStorage` resiliente + tests `node --test`.
   - `EXP-02` (`feat/EXP-02-ui-responsive`): HTML semántico (`index.html`), CSS moderno responsive (`styles/app.css`) y controlador UI (`src/app.js`).
5. **Fase 4 — Validación independiente (Tanda paralela 3: `isw-qa` + `isw-revision` + `browser`):**
   - `isw-qa` ejecuta suite y diseña casos frontera/regresión.
   - `isw-revision` audita el diff completo en solo lectura buscando defectos accionables.
   - Ciclo real de corrección (`isw-desarrollo`) si surgen hallazgos bloqueantes o mejoras válidas.
   - Verificación interactiva real en navegador (`browser` subagent) + responsive + recarga de `localStorage`.
6. **Fase 5 — Entrega, Conocimiento e Informe (`isw-entrega` + `isw-conocimiento`):**
   - Runbook de ejecución/release, registro en `contexto/funcionalidades.json`, mapa AST/rutas, tag `v1.0.0-exp` e informe cuantitativo final (`docs/informe-experimento.md`).

## Métricas reales a medir (sin inventar datos)
- **Tiempo real:** marca de tiempo ISO y duración exacta (segundos) de cada fase y cada subagente.
- **Carga de contexto y tokens:** caracteres exactos de cada `paquete` enviado y cada respuesta devuelta + estimación explícita (~4 chars/token) claramente separada de contadores exactos del proveedor (declarando honestamente si el cliente no expone el contador nativo por subagente).
- **Calidad:** tasa de aprobación `validar_ticket.py`, pruebas `node --test` (aprobadas/fallidas), defectos encontrados por `isw-revision` e `isw-qa`, verificación E2E real en navegador y cumplimiento de 100 % de los requisitos del usuario.
- **Errores, sandbox y retrabajo:** conteo real de denegaciones de sandbox, errores de comandos/scripts, ciclos de corrección consumidos vs. límite de 3 y delegaciones totales vs. tope T2.
