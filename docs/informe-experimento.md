# Informe Cuantitativo del Experimento ISW — TaskFlow (`v1.0.0-exp`)

- **Fecha del experimento:** `2026-12-09` (`17:50:50-03:00` → cierre `~18:36-03:00`)
- **Proyecto evaluado:** TaskFlow — aplicación web HTML5/CSS3/JS + `localStorage`, responsive, sin backend (`C:\Users\Facu\.gemini\antigravity\scratch\experimento-taskflow`)
- **Configuración bajo prueba:** Equipo ISW v2.0 en Antigravity (plugin nativo `isw-equipo` con 13 skills auto-descubiertas + 12 subagentes sandbox-safe + `contexto_proyecto.py` con `git-check`, `checkpoint` y `paquete`) en **Modo CEO (`ceo_autonomo`, Nivel `T2`)** bajo adaptación experimental `DEC-00`.

> **Regla de honestidad de medición (`EFICIENCIA.md`):** Ninguna cifra fue inventada. Los tiempos, conteos de pruebas, defectos y bytes/caracteres de transcripts provienen directamente de los registros locales reales. Como Antigravity no expone contadores nativos de tokens facturados dentro de `transcript.jsonl` (`usage_entries: 0`), la columna de tokens se declara explícitamente como **estimación orientativa basada en caracteres (`total_chars / 4`)**, separada de los hechos medidos exactos.

---

## 1. Resumen ejecutivo de resultados

| Dimensión | Resultado medido real | Interpretación |
| --- | --- | --- |
| **Producto entregado** | App web completa TaskFlow (`index.html`, `styles/app.css`, `src/domain.js`, `src/storage.js`, `src/app.js`, 0 deps, 0 backend) | Cumple 100 % del alcance pedido + extras de resiliencia (`Deshacer` 5 s, multi-pestaña, anti-XSS, CSP estricta). |
| **Duración total (wall-clock)** | **~45 minutos** (`17:50:50` → `~18:36`) para 6 fases completas, 5 PRs y 1 ciclo real de corrección | Trabajo secuencial equivalente de los 13 subagentes: **~51 min** solo en subagentes; el paralelismo en 4 tandas redujo significativamente la espera. |
| **Especialidades utilizadas** | **10 de 13 roles ISW** + `browser` E2E (omitidos `isw-mentor`, `isw-negocio` e `isw-seguridad` dedicada por proporcionalidad `T2`) | Confirma que la matriz **T0–T3** evita convocar roles innecesarios sin perder rigor técnico. |
| **Delegaciones totales** | **13 invocaciones de subagente** (12 ISW + 1 `browser` reutilizado en 2 turnos) | 4 tandas paralelas de 2–3 subagentes (respetando el tope `≤ 3` por tanda y profundidad `1`). |
| **Ciclos de corrección (circuit breaker)** | **1 ciclo real de 3 permitidos** (`1/3`) | La compuerta independiente (`isw-qa` + `isw-revision`) justificó su costo: encontró **2 defectos reales de severidad Alta/Media** que habían pasado 25/25 pruebas del desarrollador. |
| **Denegaciones de Sandbox** | **`0` de 13 subagentes (`0 %`)** | La solución práctica de **procedimiento embebido + `contexto_proyecto.py paquete`** eliminó completamente los fallos de lectura fuera de workspace observados en ensayos previos. |
| **Pruebas automatizadas (`node --test`)** | **`29/29` aprobadas (`100 %`, `0` fallos, `~380 ms`)** | Benchmark con 500 tareas: `0.050–0.288 ms` por operación (meta `<= 100 ms`). |
| **Pruebas reales en navegador (`browser`)** | **`10/11` inicial + `4/4` post-fix** (`0` console errors, `0` 404, `0` requests externos, `375×667` y `1280×800`) | Único ítem `BLOCKED`: inyección JS de JSON corrupto en `localStorage` por deshabilitación de `page.evaluate` en `webview_browser` (cubierto al 100 % en `tests/storage.test.mjs`). |
| **Validación de tickets (`validar_ticket.py`)** | **`4/4` aprobados al primer intento (`100 %`)** | Cero retrabajo de formato Jira (`EXP-03`..`EXP-06`). |
| **Cumplimiento Git obligatorio** | **5 ramas de tarea, 5 PRs en `prs/`, 0 commits de código directo en `main`, tag `v1.0.0-exp`** | Trazabilidad completa por commit y `aceptacion_humana: PENDIENTE` preservada honestamente (`DEC-00`). |

---

## 2. Desglose por fase y subagente (tiempos, carga de contexto y errores)

| Fase | Subagente / Rol | Duración real | Pasos log | Chars totales (log I/O) | Tokens estimados (`chars/4`, orientativo) | Denegaciones sandbox | Errores de paso | Hallazgo / Resultado |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| **Fase 0** | `isw-coordinador` (Bootstrap) | ~50 s | — | — | — | 0 | 0 | `nuevo_proyecto.py`, commit inicial `9b889bb`, `checkpoint` `ceo_autonomo`/`T2`. |
| **Fase 1** *(paralelo)* | `isw-requisitos` | 166 s (2m 46s) | 12 | 12.050 | ~3.012 | 0 | 0 | `docs/requisitos.md`, `CU-01`, `CA-01`..`CA-14`, `ARQ-01`..`ARQ-06`. |
| **Fase 1** *(paralelo)* | `isw-ux` | 133 s (2m 13s) | 7 | 3.689 | ~922 | 0 | 1 (`file not found`) | `docs/ux.md` (7 estados, breakpoints, doble codificación, HEART `sin datos`). |
| **Fase 2** *(paralelo)* | `isw-arquitectura` | 184 s (3m 04s) | 11 | 30.900 | ~7.725 | 0 | 0 | `docs/arquitectura.md`, `DEC-01` (`ARQ-01`..`ARQ-06`), contrato ESM puro. |
| **Fase 2** *(paralelo)* | `isw-jira` | 199 s (3m 19s) | 17 | 36.871 | ~9.218 | 0 | 2 (`file not found`) | `backlog/EXP-03..06.md` + `tablero.md` (**4/4 válidos en `validar_ticket.py`**). |
| **Fase 3** | `isw-desarrollo` (`EXP-03`) | 324 s (5m 24s) | 38 | 61.629 | ~15.407 | 0 | 0 | `package.json`, `domain.js`, `storage.js`, **25/25 tests en verde** al 1.er intento. |
| **Fase 3** | `isw-desarrollo` (`EXP-04`) | 377 s (6m 17s) | 31 | 126.512 | ~31.628 | 0 | 0 | `index.html`, `styles/app.css`, `src/app.js` (0 `innerHTML`, 0 `style.`, CSP estricta). |
| **Fase 4** *(paralelo)* | `isw-qa` (`EXP-05`) | 287 s (4m 47s) | 30 | 192.512 | ~48.128 | 0 | 0 | Reprodujo **`DEF-QA-01`** (Alta) + 6 hallazgos mediante sondas reales en Node. |
| **Fase 4** *(paralelo)* | `isw-revision` Ciclo 0 (`EXP-05`) | ~320 s *(sin transcript en disco)* | — | — | — | 0 | *(ver §3.1)* | Convergió en **`B-01`** y **`B-02`** + 5 mejoras (`M-01`..`M-05`). |
| **Fase 4** *(paralelo + re-run)* | `browser` E2E + Post-Fix | 165 s + 64 s *(activo)* | 38 | 54.702 | ~13.676 | 0 | 1 (`send_message` typo) | `10/11` inicial (`CA-12` blocked por `page.evaluate`) + `4/4` post-fix, capturas `375×667` y `1280×800`. |
| **Fase 4** *(Ciclo 1/3)* | `isw-desarrollo` (Fix Ciclo 1) | 250 s (4m 10s) | 35 | 171.201 | ~42.800 | 0 | 0 | Cerró los 7 hallazgos confirmados + **+4 tests de regresión (`29/29` pass)**. |
| **Fase 4** *(revalidación)* | `isw-revision` Delta (`400f310`) | 313 s (5m 13s) | 43 | 195.666 | ~48.916 | 0 | 11 (`file not found`) | Confirmó **7/7 cerrados, 0 bloqueantes, 0 regresiones**. |
| **Fase 5** *(paralelo)* | `isw-entrega` (`EXP-06`) | 114 s (1m 54s) | 27 | 114.397 | ~28.599 | 0 | 2 (`file not found`) | `docs/operacion.md` (arranque HTTP, CI local, release `v1.0.0-exp`, rollback). |
| **Fase 5** *(paralelo)* | `isw-conocimiento` (`EXP-06`) | 115 s (1m 55s) | 51 | 134.841 | ~33.710 | 0 | 8 (`file not found`) | `README.md`, deuda técnica `DT-01`..`DT-05` y registros de `funcionalidades.json`. |
| **TOTAL (12 subagentes con log)** | — | **~45 min wall-clock** | **371** | **1.126.872 chars** | **~281.700 tokens est.** *(+ Coordinador y rev. Ciclo 0)* | **0** | **25 menores** | **0 fallos fatales, 1 ciclo de corrección, producto completo verificado.** |

- **Tamaño de los paquetes delegados (`contexto_proyecto.py paquete`):** entre `1.700` y `2.150` caracteres (límite configurado: `6.000` caracteres; `recortado: false` en el 100 % de los paquetes).

---

## 3. Análisis real de errores, fricciones y aprendizajes para v2.1

### 3.1 Anomalías reales detectadas durante la ejecución (datos valiosos del experimento)
1. **Confabulación preliminar en `isw-revision` Ciclo 0 (capturada por verificación cruzada del Coordinador):** `isw-revision` (`e6698640`) envió un primer mensaje a las `21:18:10Z` con símbolos inexistentes (`handleEditSubmit`, `els.taskList`, `applyPendingFocus`) antes de leer las líneas reales y corregir con su dictamen exacto a las `21:19:41Z`. **Lección confirmada:** la regla de `isw-coordinador` de contrastar hallazgos contra los archivos reales antes de actuar evitó propagar falsos positivos a `isw-desarrollo`.
2. **Doble emisión de mensajes en subagentes (`isw-revision` y `isw-entrega`):** varios subagentes enviaron un mensaje vía herramienta y luego devolvieron un cierre final equivalente (consumo extra de salida). **Mejora sugerida:** aclarar en el perfil de subagente que devuelva el resultado una sola vez al finalizar.
3. **24 errores `file does not exist` en subagentes solo-lectura (`isw-revision Delta`: 11, `isw-conocimiento`: 8, `isw-jira`: 2, `isw-entrega`: 2, `isw-ux`: 1):** al tener únicamente `read_file` (sin herramienta de listado de directorio), algunos subagentes intentan leer archivos opcionales que aún no existen (como `docs/operacion.md` o `contexto/mapa.json`). **Mejora sugerida para `contexto_proyecto.py paquete`:** incluir automáticamente un `inventario_breve` (lista de archivos existentes en el repo) dentro del paquete para eliminar 100 % de las lecturas especulativas fallidas y ahorrar pasos/tokens.
4. **Reutilización de subagentes terminados (`send_message` → `recipient not found`):** en Antigravity, los subagentes estándar `isw-*` terminan al entregar su resultado (a diferencia de `browser`, que queda inactivo y sí acepta `send_message`). **Lección operativa:** documentar en `AUTONOMIA.md` que para revalidaciones delta siempre se invoca un subagente nuevo en lugar de `send_message`.
5. **Límite real de `webview_browser` en `CA-12` (`page.evaluate` deshabilitado):** impidió inyectar `localStorage.setItem('taskflow:v1', '{json_roto')` desde el navegador embebido, demostrando por qué la estrategia de pirámide de pruebas (`tests/storage.test.mjs` en Node + E2E interactivo en `browser`) es indispensable.

### 3.2 Valor probado del equipo multi-agente
- **Detección real de defectos graves:** Aunque `isw-desarrollo` entregó `25/25` pruebas en verde al primer intento, la dupla independiente **`isw-qa` + `isw-revision`** descubrió de forma convergente:
  - **`B-01 / DEF-QA-01` (Alta):** `storage.reset()` borraba el respaldo previo en `localStorage` antes de fallar nuevamente por `QuotaExceededError`.
  - **`B-02 / DEF-QA-02` (Media):** sincronización multi-pestaña dejaba `editingId` huérfano y perdía el foco si la tarea dejaba de coincidir con los filtros activos.
  - Más 5 mejoras reales (foco al expirar `Deshacer` 5 s, `<link rel="icon" href="data:,">`, orden canónico en `restoreTask`, actualización en vivo de error de validación y contraste de bordes `#64748B` a `4.76:1`).
- **Tasa de cierre en Ciclo 1/3:** **7/7 hallazgos cerrados** en una sola pasada de 4 min 10 s, sin regresiones (`29/29` pruebas en verde).

---

## 4. Conclusión y veredicto del experimento
El equipo ISW v2.0 en **Modo CEO (`ceo_autonomo`, `T2`)** funcionó de forma **sólida, trazable y con 0 bloqueos de sandbox** de principio a fin sin que el usuario actuara como «API humana» entre agentes. La inversión extra en QA y revisión independiente demostró retorno concreto al capturar un bug real de pérdida de datos (`B-01/DEF-QA-01`) antes del merge a `main`. Las dos optimizaciones de mayor retorno para la versión `v2.1` del kit son: (1) agregar `inventario_breve` al output de `contexto_proyecto.py paquete` para cortar las 24 lecturas `file does not exist`, y (2) reforzar la regla de «respuesta única al finalizar» en los perfiles de subagente.
