# EXP-02 — Arquitectura modular vanilla (DEC-01) y backlog validado

**Dado** que la especificación funcional y UX (`EXP-01`) define todos los invariantes, restricciones sin dependencias externas (`RNF-01`) y requisitos de seguridad anti-XSS (`RN-08`, `RNF-06`) para TaskFlow

**Cuando** se diseñan la arquitectura modular cliente (`docs/arquitectura.md`), el ADR `DEC-01` (`docs/decisiones/DEC-01-arquitectura-vanilla.md`) y el backlog trazable validado en `backlog/`

**Entonces** quedan congelados los contratos exactos de `src/domain.js`, `src/storage.js` (`taskflow:v1`) y `src/app.js`, la separación estricta dominio/DOM (`ARQ-05`) y los tickets ejecutables `EXP-03`–`EXP-06` integrados en `main` (`PR-02`, commit `46a7b97`)

## Notas Técnicas
- **Propósito:** Definir la estructura técnica de mínimo acoplamiento y el plan de entregas atomizadas para que desarrollo, QA y revisión trabajen en paralelo sobre contratos claros y testeables en Node sin navegador.
- **Alcance incluido:**
  - `docs/arquitectura.md`: capas `domain` (0 imports), `storage` (`createTaskStorage` inyectable, clave `taskflow:v1`, 4 modos de fallo) y `app` (`DocumentFragment` + `textContent`, CSP estricta, 0 `innerHTML`).
  - `docs/decisiones/DEC-01-arquitectura-vanilla.md`: ADR justificando HTML5 + CSS3 + ES Modules puros sin frameworks ni build.
  - `backlog/EXP-03.md`–`EXP-06.md` y `backlog/tablero.md`: backlog validado con `validar_ticket.py`.
- **Exclusiones:** Implementación de código de producto (`EXP-03`, `EXP-04`) y pruebas en navegador (`EXP-05`).
- **Entradas y contratos:** `docs/requisitos.md`, `docs/casos-uso/CU-01.md` y `docs/ux.md`.

## Criterios de Aceptación
- CA-EXP02-01: [RNF-01, ARQ-05] `docs/arquitectura.md` y `DEC-01` definen contratos explícitos entre `domain`, `storage` y `app` con 0 dependencias externas y separación estricta dominio/DOM.
- CA-EXP02-02: [RNF-05, RNF-06] La arquitectura especifica el esquema `taskflow:v1`, los 4 modos de fallo de `localStorage` y las defensas CSP + `textContent` anti-XSS.
- CA-EXP02-03: [F08] Los tickets del backlog cumplen el formato obligatorio (Dado/Cuando/Entonces, Notas Técnicas, Criterios de Aceptación) y aprueban `validar_ticket.py`.
- CA-EXP02-04: [DEC-00] Los artefactos se integran en `main` mediante rama `docs/EXP-02-arquitectura-backlog` y `PR-02` (`46a7b97`).

## Gestión y trazabilidad
- ID local: EXP-02
- Clave Jira: TF-3 (`https://facumauvecin.atlassian.net/browse/TF-3`)
- Tipo (F08): Task (`Tarea`)
- Prioridad propuesta: Alta
- Requisitos / CU: ARQ-01–ARQ-05; RNF-01–RNF-06; `DEC-01`
- Dependencias: EXP-01 (`TF-2`)
- Estimación propuesta (Fibonacci, pendiente consenso humano): 3 puntos
- Rama / PR / Commit: `docs/EXP-02-arquitectura-backlog` · `PR-02` · `46a7b97`
- Responsables: Assignee/Reviewer humano en Jira (Facundo Mauvecin) bajo `DEC-00`; especialidad auxiliar AI: `isw-arquitectura`, `isw-jira`.
