# Especificación de Requisitos — TaskFlow

- **Proyecto:** TaskFlow (Experimento ISW — Modo CEO `ceo_autonomo`, Nivel `T2`, adaptación `DEC-00`)
- **Rama / Base:** `docs/EXP-01-especificacion` (`9b889bb`)
- **Estado técnico:** PROPUESTA INTEGRADA (cruzada con `docs/ux.md`)
- **Aceptación humana:** PENDIENTE (`DEC-00`: adaptación experimental sin intervención humana; no se simula firma humana)
- **Fuentes:** `brief.md`, `configuracion-proceso.md`, `decisiones.md` (`DEC-00`), base F07 §3.4 y F08 pp. 2–4.

---

## 1. Actores, frontera y vocabulario

| Tipo | Nombre | Descripción e interés observable |
| --- | --- | --- |
| **Actor primario lógico** | Usuario local de TaskFlow | Persona que gestiona su lista de tareas desde navegador móvil o escritorio sin cuenta ni backend. |
| **Actor de soporte** | `localStorage` del navegador | Almacenamiento local por origen; puede estar vacío, corrupto, sin cuota o bloqueado. |
| **Interesado** | Equipo ISW / Coordinador | Requiere requisitos y criterios objetivos trazables para ejecutar y medir el experimento. |

- **Dentro de alcance:** CRUD de tareas (título obligatorio, prioridad `alta|media|baja`), validación anti-vacías, edición preservando invariantes, completar/reactivar, eliminar con opción breve `Deshacer` (5 s), filtrado combinado `AND` (estado × prioridad × búsqueda), contadores, persistencia `localStorage` resiliente, responsive móvil/escritorio, sin backend ni dependencias externas obligatorias.
- **Fuera de alcance:** Backend, cuentas/login, sincronización en nube, subtareas, fechas límite, adjuntos, drag-and-drop.

---

## 2. Objetivos (`OBJ`) y Reglas de negocio (`RN`)

- **OBJ-01:** Permitir crear, editar, completar/reactivar y eliminar tareas localmente sin backend.
- **OBJ-02:** Proteger la integridad ante entradas vacías/inválidas y ante almacenamiento vacío, corrupto o fallido.
- **OBJ-03:** Facilitar la localización mediante filtros combinados, búsqueda y contadores claros en móvil y escritorio.
- **OBJ-04:** Proveer trazabilidad completa para medir el desempeño del equipo ISW bajo `DEC-00`.

| ID | Regla de negocio |
| --- | --- |
| **RN-01** | **Validez y normalización del título:** al menos `1` carácter no-espacio tras `trim()`; longitud máxima propuesta `200` caracteres (`SUP-02`). |
| **RN-02** | **Dominio de prioridad:** `{alta, media, baja}`; valor inicial por defecto `media` (`SUP-01`). |
| **RN-03** | **Invariantes de edición:** editar actualiza solo `titulo` y `prioridad` (y `actualizadaEn` si aplica); conserva intactos `id`, `creadaEn` y `completada`. |
| **RN-04** | **No mutación ante entrada inválida:** toda creación o edición inválida se rechaza sin alterar la colección ni `localStorage`. |
| **RN-05** | **Estado binario reversible:** toda tarea inicia en `pendiente` (`completada: false`) y alterna libremente con `completada`. |
| **RN-06** | **Filtrado no destructivo (`AND`):** estado × prioridad × búsqueda solo filtran la vista; nunca alteran tareas guardadas. |
| **RN-07** | **Búsqueda textual:** subcadena sobre `titulo` tras `trim()`, insensible a mayúsculas/minúsculas (`SUP-04`). |
| **RN-08** | **Seguridad literal (anti-XSS):** todo título se renderiza como texto plano (`textContent`), nunca como HTML ejecutable. |

---

## 3. Requisitos Funcionales (`RF`) y No Funcionales (`RNF`)

| ID | Requisito |
| --- | --- |
| **RF-01** | Crear tarea con título obligatorio y prioridad (`alta`, `media`, `baja`), en estado `pendiente`, limpiando el input y actualizando lista y contadores. |
| **RF-02** | Impedir crear o guardar ediciones con título vacío o solo espacios/saltos, con mensaje accesible (`role="alert"`, `aria-invalid`, `aria-describedby`) y foco en el campo. |
| **RF-03** | Editar título y prioridad inline (máximo 1 tarea en edición simultánea), guardar con `Enter`/botón o cancelar con `Escape`/botón sin mutar la tarea. |
| **RF-04** | Alternar estado `pendiente` ↔ `completada` con feedback visual y accesible inmediato. |
| **RF-05** | Eliminar tarea inmediatamente con barra accesible `Deshacer` (5 s), sin `window.confirm()` bloqueante, preservando gestión de foco. |
| **RF-06** | Mostrar lista, contadores (`total`, `pendientes`, `completadas`, `mostrando`) y estados vacíos diferenciados (*sin tareas* vs. *sin coincidencias por filtro*). |
| **RF-07** | Filtrar por estado (`todas`, `pendientes`, `completadas`), prioridad (`todas`, `alta`, `media`, `baja`) y búsqueda textual en conjunción `AND`, con botón `Limpiar filtros`. |
| **RF-08** | Persistir automáticamente en `localStorage` cada operación CRUD y restaurar íntegro al recargar. |
| **RF-09** | Tolerar `localStorage` vacío, JSON corrupto, esquema inválido y `QuotaExceededError`/`SecurityError` sin excepciones no capturadas, mostrando banner accesible con opción `Restablecer almacenamiento`. |
| **RNF-01** | **[ACORDADO]** `0` llamadas a backend/terceros y `0` dependencias externas obligatorias en ejecución. |
| **RNF-02** | **[PROPUESTO]** Responsive `360×640` a `1440×900` con `scrollWidth <= innerWidth` y objetivos táctiles `≥ 44×44 px` en móvil. |
| **RNF-03** | **[PROPUESTO]** 100 % operable con teclado (`Tab`, `Enter`, `Space`, `Escape`), etiquetas accesibles, `role="alert"` / `aria-live="polite"` y contraste objetivo `≥ 4.5:1` *(no implica certificación WCAG formal)*. |
| **RNF-04** | **[PROPUESTO]** Con `500` tareas, operaciones CRUD/filtro `≤ 100 ms` y carga inicial `≤ 300 ms`. |
| **RNF-05** | **[PROPUESTO]** `0` excepciones no capturadas (`pageerror`) ante los 4 fallos de `localStorage`. |
| **RNF-06** | **[PROPUESTO]** `0` ejecución de scripts ni inyección HTML en títulos (`textContent`). |

---

## 4. Criterios de Aceptación (`CA-01`..`CA-14`)

- **CA-01 (Creación + normalización):** Dado TaskFlow listo, cuando se ingresa `"  Preparar informe  "` prioridad `alta`, entonces se crea con título `"Preparar informe"`, `alta`, `pendiente`, `id` único y `creadaEn`, limpiando input y sumando `1` a `pendientes`.
- **CA-02 (Rechazo vacío/espacios `""`, `"   "`, `"\t\n"`):** Dado `N` tareas, cuando se envía vacío/espacios, entonces persisten exactamente `N` tareas, `localStorage` no cambia, se muestra `role="alert"` y el foco permanece en el input inválido.
- **CA-03 (Límites `1`, `200`, `201` chars):** Acepta `1` y `200` chars; rechaza/impide `201` con aviso accesible.
- **CA-04 (Anti-XSS):** Título `<img src=x onerror="window.__xss=1"><b>hola</b>` se muestra literal sin crear nodos HTML ni ejecutar script.
- **CA-05 (Edición con invariantes):** Editar título y prioridad conserva `id`, `creadaEn` y `completada` incluso tras recargar.
- **CA-06 (Edición inválida y cancelación):** Guardar título vacío en edición rechaza y conserva el original; `Escape`/`Cancelar` descarta cambios.
- **CA-07 (Toggle y filtro):** Completar tarea bajo filtro `pendientes` la persiste, ajusta contadores y la oculta de `pendientes`; reactivarla en `completadas` la devuelve a `pendiente`.
- **CA-08 (Eliminación, Deshacer y foco):** Eliminar remueve de UI y `localStorage`, ofrece `Deshacer` (que la restaura íntegra), muestra estado vacío si era la última y mantiene foco en un control útil.
- **CA-09 (Filtrado `AND` + búsqueda + sin coincidencias):** Estado `pendientes` + prioridad `alta` + búsqueda `"  PAGAR "` muestra solo coincidencias sin alterar contadores globales; búsqueda sin resultados muestra estado diferenciado con `Limpiar filtros`.
- **CA-10 (Persistencia tras recarga):** Recargar la página restaura exactamente todas las tareas y sus campos.
- **CA-11 (`localStorage` vacío):** Arranca con `0` errores, estado vacío inicial y contadores en `0`.
- **CA-12 (JSON corrupto / esquema inválido):** Arranca con `0` excepciones no capturadas, muestra banner de recuperación accesible con `Restablecer almacenamiento` y permite crear nuevas tareas.
- **CA-13 (`QuotaExceededError` / `SecurityError`):** Captura error sin crash y avisa que los cambios no se pudieron persistir.
- **CA-14 (Responsive + teclado + sin red):** En `375×667` y `1280×800`, `scrollWidth <= innerWidth`, `0` requests externos y flujo CRUD/filtro operable por teclado.

---

## 5. Supuestos (`SUP`) y preguntas abiertas para Arquitectura (`ARQ`)
- `SUP-01`: prioridad inicial `media`. `SUP-02`: máx. `200` chars. `SUP-03`: eliminación inmediata + barra `Deshacer` (5 s) sin `window.confirm()`. `SUP-04`: búsqueda *case-insensitive*. `SUP-05`: máx. 1 tarea en edición simultánea. `SUP-06`: filtros no se persisten al recargar. `SUP-07`: orden por creación descendente (más recientes arriba).
- **Para `isw-arquitectura`:** definir `ARQ-01` (esquema versionado `{ version: 1, tasks: [...] }` vs array y recuperación ante corrupción parcial), `ARQ-02` (política ante `QuotaExceededError`), `ARQ-03` (generación de `id` portátil), `ARQ-04` (multi-pestaña), `ARQ-05` (desacoplamiento dominio/storage puro testeable en `node --test`) y `ARQ-06` (orden y búsqueda).
