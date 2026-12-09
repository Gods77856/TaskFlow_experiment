# Brief del proyecto: TaskFlow (Experimento ISW)

## Problema y objetivo
Construir desde cero **TaskFlow**, una aplicación web completa de gestión de tareas 100 % del lado del cliente (HTML, CSS y JavaScript sin backend), para evaluar con un caso real el funcionamiento del equipo de agentes ISW en **Modo CEO (`ceo_autonomo`, nivel `T2`)** y recolectar métricas reales de calidad, tiempo, carga de contexto/tokens, errores y retrabajo.

## Alcance funcional requerido
1. **Crear tareas** con título obligatorio y prioridad (`alta`, `media`, `baja`).
2. **Validación anti-tareas vacías:** impedir crear (o guardar al editar) tareas vacías o compuestas únicamente de espacios en blanco, mostrando mensaje accesible y observable.
3. **Editar tareas** existentes (título y prioridad) conservando identidad, fecha y estado.
4. **Completar / reactivar tareas** (toggle de estado con feedback visual y accesible).
5. **Eliminar tareas** de forma segura e inmediata.
6. **Filtrar tareas** por estado (`todas`, `pendientes`, `completadas`) y por prioridad (`todas`, `alta`, `media`, `baja`), más búsqueda/contadores útiles sin complicar la UI.
7. **Persistencia en `localStorage`:** conservar todas las tareas y sobrevivir a recargas de página, manejando de forma segura datos vacíos o corruptos.
8. **Interfaz moderna, responsive y sin backend:** HTML semántico, CSS moderno adaptable a móvil y escritorio, JavaScript modular sin dependencias externas obligatorias.

## Restricciones y adaptación experimental
- **Adaptación experimental autorizada (2026-12-09):** Sin intervención humana durante el experimento. El usuario (CEO) delegó la definición de alcance detallado y la integración/aceptación de PRs exclusivamente para medir el desempeño del equipo ISW.
- **Honestidad de trazabilidad:** En `contexto/funcionalidades.json`, `aceptacion_humana` permanece `PENDIENTE` (no se fabrica identidad humana); la integración a `main` registra explícitamente `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`.
- **Integraciones reales disponibles en esta sesión:** Git local (activo), Node.js v24 (pruebas automatizadas), navegador embebido (`browser` subagent). Sin conector remoto Jira ni sesión `gh` autenticada: backlog Jira local validado por `validar_ticket.py` y PRs trazables en `prs/`.
