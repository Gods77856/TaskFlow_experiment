# Acuerdos del proyecto

Las 13 especialidades ISW son globales (en Codex vía `~/.codex/skills/isw-*` y en Antigravity vía el plugin `isw-equipo` más sus 12 subagentes *sandbox-safe*). No copiar agentes al repositorio. Consultar la biblioteca metodológica (`ISW_DOCUMENTACION`, por defecto `E:/Agentes/AGENTS.md`) respetando siempre el pedido vigente y las reglas específicas acordadas de este proyecto.

Leer `brief.md`, `configuracion-proceso.md`, `estado.md` y `contexto/sesion.json` antes de actuar. Usar las herramientas portables en `~/.codex/isw/scripts/contexto_proyecto.py` (`preparar`, `git-check`, `checkpoint`, `paquete`, `registrar`, `consultar`).

## Reglas obligatorias del proyecto

- **Git obligatorio (`docs/GIT.md`):** prohibido commitear o editar código directamente en `main`/`master`. Toda tarea corre en su propia rama (`feat/`, `fix/`, `chore/`, `docs/`), se integra mediante Pull Request con evidencia ligada al commit y requiere **aprobación humana** antes del merge.
- **Ceremonia proporcional (`docs/PROCESO.md`):** clasificar cada encargo en **T0 / T1 / T2 / T3** antes de delegar para evitar sobre-ceremonia en cambios chicos y asegurar rigor máximo en cambios críticos.
- **Modo CEO y delegación mínima (`docs/AUTONOMIA.md`):** cuando el usuario habilite `ceo_autonomo`, `isw-coordinador` orquesta las especialidades con paquetes de contexto mínimo (`paquete` ≤ 6.000 caracteres), propiedad exclusiva de archivos, `git worktree` para escritura paralela, tope de 3 ciclos de corrección por ticket y detención obligatoria en las **Puertas Humanas**.
- **Memoria compartida y recuperación (`docs/CONTEXTO.md`):** mantener coherentes `estado.md`, `contexto/sesion.json`, `contexto/funcionalidades.json` + `evidencia/` y `decisiones.md`. Ante cualquier corte o reinicio, correr `checkpoint --marcar-interrumpidas` y `git-check` antes de reanudar.
- **Formato de artefactos:** casos de uso según F07 §3.4; negocio según F24 (2024); **todos los tickets/issues** llevan título, Dado/Cuando/Entonces, Notas Técnicas y Criterios de Aceptación observables. Separar verificación técnica de aprobación humana bajo F08.

Agregar aquí las reglas específicas del stack y los comandos verificados del proyecto cuando se definan.
