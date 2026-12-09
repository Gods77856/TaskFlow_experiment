# TaskFlow

Aplicación web de gestión de tareas **100 % del lado del cliente** (HTML5 semántico, CSS3 responsive y JavaScript ES Modules nativo con persistencia en `localStorage`), sin backend, sin compilación y con **0 dependencias externas**.

Construida de punta a punta por el equipo de agentes **ISW** en modo `ceo_autonomo` (Nivel `T2`) bajo la adaptación experimental registrada en [`decisiones.md`](decisiones.md) (`DEC-00`).

---

## Capacidades principales

- **CRUD completo:** crear tareas con título obligatorio (`1..200` caracteres tras `trim()`) y prioridad (`Alta`, `Media`, `Baja`; defecto `Media`), editar inline preservando `id`, `creadaEn` y `completada`, alternar `pendiente` ↔ `completada` y eliminar con barra `Deshacer` (5 s) sin `window.confirm()`.
- **Validación accesible:** rechaza títulos vacíos, solo espacios o `> 200` caracteres sin mutar memoria ni `localStorage`, mostrando `role="alert"`, `aria-invalid="true"`, actualización en vivo y retorno de foco.
- **Filtros combinables (`AND`) y contadores:** estado (`Todas`, `Pendientes`, `Completadas`) × prioridad × búsqueda literal *case-insensitive*, estados vacíos diferenciados (*Sin tareas registradas* vs. *Filtro sin coincidencias*) y botón `Limpiar filtros`.
- **Persistencia resiliente (`taskflow:v1`):** esquema `{ version: 1, tasks: [...] }` con manejo seguro de almacenamiento vacío, JSON corrupto, esquema inválido, corrupción parcial (no destructiva), `QuotaExceededError` (conservando snapshot previo), `SecurityError` y sincronización multi-pestaña (`storage` event).
- **Seguridad cliente y responsive:** renderizado exclusivo con `createElement` + `textContent` (`0` `innerHTML`, `0` `.style.`), CSP estricta, `0` peticiones externas y diseño mobile-first verificado en `375×667` y `1280×800`.

---

## Inicio rápido reproducible

### 1. Ejecutar las pruebas automatizadas (Node.js v20+, verificado en v24.18.0)
```powershell
npm test
# equivalente:
node --test tests/*.test.mjs
```
Última verificación: **`29/29 pass`, `0 fail`, `~380 ms`** ([`evidencia/exp05-tests-post-fix.txt`](evidencia/exp05-tests-post-fix.txt)).

### 2. Abrir la aplicación localmente (HTTP estático requerido por ES Modules)
```powershell
python -m http.server 4173 --bind 127.0.0.1
```
Abrir `http://127.0.0.1:4173/index.html` en un navegador moderno. Detener con `Ctrl+C`.

---

## Estructura y trazabilidad

```text
experimento-taskflow/
├── index.html                  # HTML5 semántico, landmarks, CSP estricta y favicon data:
├── package.json                # { "name": "taskflow", "private": true, "type": "module" } (0 deps)
├── styles/app.css              # CSS3 mobile-first, doble codificación de prioridad, >=44px táctil
├── src/
│   ├── domain.js               # Dominio puro e inmutable (0 imports)
│   ├── storage.js              # Adaptador localStorage taskflow:v1 inyectable y resiliente
│   └── app.js                  # Controlador UI, DocumentFragment/textContent, foco, Deshacer y sync
├── tests/                      # domain.test.mjs y storage.test.mjs (29 pruebas node --test)
├── docs/                       # Requisitos, CU-01, UX, Arquitectura, DEC-01, QA, Revisión, Operación, Deuda e Informe
├── backlog/                    # Tablero y tickets EXP-03..EXP-06 validados con validar_ticket.py
├── prs/                        # PR-01..PR-05 con evidencia ligada a commit
├── evidencia/                  # Salidas reales de validaciones y pruebas
└── contexto/                   # Memoria compartida (sesion.json, funcionalidades.json, mapa.json, INDICE.md)
```

| Documento | Contenido |
| --- | --- |
| [`docs/requisitos.md`](docs/requisitos.md) · [`docs/casos-uso/CU-01.md`](docs/casos-uso/CU-01.md) · [`docs/ux.md`](docs/ux.md) | Requisitos, casos de uso F07 §3.4, 7 estados UX y métricas HEART |
| [`docs/arquitectura.md`](docs/arquitectura.md) · [`docs/decisiones/DEC-01-arquitectura-vanilla.md`](docs/decisiones/DEC-01-arquitectura-vanilla.md) | Contratos `domain.js` / `storage.js` / `app.js` y decisiones `ARQ-01`..`ARQ-06` |
| [`docs/qa-informe.md`](docs/qa-informe.md) · [`docs/revision-informe.md`](docs/revision-informe.md) | Matriz `CA-01`..`CA-14`, pruebas navegador y dictámenes independientes |
| [`docs/operacion.md`](docs/operacion.md) · [`docs/deuda-tecnica.md`](docs/deuda-tecnica.md) | Runbook local, CI preparado, release `v1.0.0-exp`, rollback y deuda técnica |
| [`docs/informe-experimento.md`](docs/informe-experimento.md) | Métricas reales de tiempo, carga de contexto/tokens, calidad, errores y conclusiones |

## Estado de aceptación
- **Adaptación experimental (`DEC-00`):** Integrado localmente en `main` (`ADAPTACION_EXPERIMENTAL_SIN_HUMANO`). `aceptacion_humana` permanece **`PENDIENTE`** hasta revisión humana real.
