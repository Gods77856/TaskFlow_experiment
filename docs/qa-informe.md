# Informe de Validación QA y Navegador E2E — TaskFlow (`EXP-05`)

- **Rama validada:** `feat/EXP-04-interfaz-interaccion`
- **Ciclo 0 auditado:** `37b3b23` (`25/25` `node --test`, `10/11` `browser` E2E, `1` defecto alto reproducido `DEF-QA-01` + `6` hallazgos adicionales)
- **Ciclo 1 revalidado (post-fix):** `400f310` (**`29/29` `node --test` en verde**, `380 ms`; `4/4` revalidación `browser` en `1280×800` con `0` errores consola y `0` 404)
- **Evidencia real:** `evidencia/exp03-tests.txt`, `evidencia/exp05-tests-post-fix.txt`, capturas verificadas del navegador (`375×667` y `1280×800`).

## Matriz consolidada `CA-01`..`CA-14` sobre `400f310`

| Criterio | `node --test` | Navegador E2E (`browser`) | Estado consolidado | Evidencia |
| --- | --- | --- | --- | --- |
| **CA-01** (Creación + normalización) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`"  Preparar informe  "` → `"Preparar informe"`, `Alta`) |
| **CA-02** (Rechazo vacío/espacios) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`""`, `"   "` bloqueados, `aria-invalid="true"`, `role="alert"`) |
| **CA-03** (Límites `1`, `200`, `201` chars) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`"a".repeat(201)` rechazado + actualización en vivo `M-01`) |
| **CA-04** (Anti-XSS literal) | `APROBADA` | `APROBADA` *(DOM/red)* | `APROBADA` | `0` `innerHTML`, `0` nodos `<img>`/`<b>`, `0` requests `/x`, `0` console errors (`page.evaluate` deshabilitado en sandbox) |
| **CA-05** (Edición con invariantes) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`"Comprar café"` → `"Comprar café molido"`, `Alta`, persiste en recarga) |
| **CA-06** (Edición inválida + cancelar) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (vacío rechazado; `Escape` restauró `"Comprar café"`) |
| **CA-07** (Toggle + filtro) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`Total: 3, Pendientes: 2, Completadas: 1`) |
| **CA-08** (Eliminar + `Deshacer` + foco) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` (incl. regresión `DEF-QA-05`) + `browser` (`Deshacer` restauró y segundo borrado confirmó) |
| **CA-09** (Filtros `AND` + sin coincidencias) | `APROBADA` | `APROBADA` | `APROBADA` | `domain.test.mjs` + `browser` (`Pendientes+Alta+"café"` → 1; `"zzzz_inexistente"` → `Limpiar filtros` → 3) |
| **CA-10** (Persistencia tras recarga) | `APROBADA` | `APROBADA` | `APROBADA` | `storage.test.mjs` + `browser` (`reload()` conservó 2 tareas exactas y reseteó filtros a `Todas`) |
| **CA-11** (`localStorage` vacío) | `APROBADA` | `APROBADA` | `APROBADA` | `storage.test.mjs` + `browser` (`"Sin tareas registradas"`, `0` errores consola, `0` 404) |
| **CA-12** (JSON corrupto / esquema inválido) | `APROBADA` | `BLOQUEADA` *(límite sandbox `page.evaluate`)* | `APROBADA_CAPA_CONTRATO` | `storage.test.mjs` (100 % cubierto: `CORRUPT_JSON`, `INVALID_SCHEMA`, `PARTIAL_CORRUPTION`, `reset`); inyección manual en navegador bloqueada por restricción de `webview_browser` |
| **CA-13** (`QuotaExceededError` / `SecurityError`) | `APROBADA` *(post-fix `DEF-QA-01`)* | `NO_EJECUTADA` | `APROBADA_CAPA_CONTRATO` | `storage.test.mjs:409-506` verifica conservación del snapshot previo en `reset()` y rechazo de IDs duplicados |
| **CA-14** (Responsive + teclado + sin red) | `N/A` | `APROBADA` | `APROBADA` | `browser` en `375×667` (`width=360px`, 0 overflow) y `1280×800`; `0` requests externos; `0` 404; `0` console errors |

## Defectos detectados y estado de cierre
- `DEF-QA-01` (Alta — pérdida de snapshot en `reset()` ante cuota): **CERRADO** en `400f310` + 2 pruebas de regresión.
- `DEF-QA-02` (Media — sync multi-pestaña y `editingId`): **CERRADO** en `400f310`.
- `DEF-QA-03` (Media-Baja — foco al expirar `Deshacer` 5 s): **CERRADO** en `400f310`.
- `DEF-QA-04` (Media-Baja — `404 /favicon.ico`): **CERRADO** en `400f310` y verificado en `browser` (`0` 404).
- `DEF-QA-05` (Baja — orden en `restoreTask`): **CERRADO** en `400f310` + prueba de regresión.
- `DEF-QA-07` (Baja — actualización en vivo de error de validación): **CERRADO** en `400f310` y verificado en `browser`.
- `DEF-QA-06` (Baja — rollover JS en fecha `2026-02-31` en datos sintéticos corruptos): aceptado como riesgo residual bajo.

## Límites y pendientes humanos
- Pruebas moderadas con 5 usuarios humanos (`docs/ux.md` §4) y auditoría formal WCAG quedan pendientes de intervención humana (fuera del experimento `DEC-00`).
- Prueba manual en DevTools de inyección de JSON corrupto y 2 pestañas simultáneas recomendada como control humano adicional.
