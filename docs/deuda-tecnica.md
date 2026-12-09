# Deuda Técnica, Pendientes Reales y Reutilización — TaskFlow

Base auditada: `400f310` / `df22e25` (`v1.0.0-exp`).

## 1. Deuda técnica y pendientes observables

| ID | Ítem | Impacto | Evidencia | Urgencia | Costo orientativo | Condición de cierre |
| --- | --- | --- | --- | --- | --- | --- |
| **DT-01** | Alineación documental de `Restablecer almacenamiento` ante cuota (`docs/arquitectura.md §3`) | Bajo | Resuelto en `EXP-06` en `docs/arquitectura.md` (alineado con `src/app.js:256-268`). | Cerrado en `EXP-06` | ~5 min | Cerrado en `PR-05`. |
| **DT-02** | Contraste de `::placeholder` sobre fondo de error (`#64748B` sobre `#FEF2F2` ≈ `4.35:1`) | Bajo | `styles/app.css:279-296`, `docs/revision-informe.md` | Baja | ~5 min | Añadir `.input--error::placeholder { color: #475569; }` antes de release productiva. |
| **DT-03** | Sin tests unitarios/E2E automatizados para `src/app.js` ni inyección en navegador de `CA-12`/`CA-13` / 2 pestañas | Medio | `tests/*.test.mjs` cubre `domain.js` + `storage.js` (`29/29`); `webview_browser` bloquea `page.evaluate` para inyectar JSON corrupto (`docs/qa-informe.md`). | Media (si evoluciona a producto) | 2–4 h | Agregar suite Playwright/E2E real antes de sumar nuevas features de UI. |
| **DT-04** | Pendientes humanos obligatorios: aprobación F08, usabilidad con 5 usuarios y auditoría formal WCAG | Alto (para producción) | `decisiones.md` (`DEC-00`), `docs/ux.md §4`, `prs/PR-01..05` (`aceptacion_humana: PENDIENTE`). | Obligatoria pre-producción | Medio-Alto | Reactivar las 5 Puertas Humanas Obligatorias y ejecutar validación humana real. |
| **DT-05** | Riesgo residual `DEF-QA-06`: rollover de `Date.parse` en fechas sintéticas tipo `2026-02-31` | Muy bajo | `src/domain.js:22-28`, `docs/qa-informe.md`. | Muy baja | ~15 min | Validar calendario exacto solo si se agregan fechas editables por usuario (`dueDate`). |

## 2. Evaluación de reutilización
- **Candidato observado:** `src/storage.js` (`createTaskStorage`, adaptador versionado e inyectable de `localStorage`).
- **Decisión:** No extraer como biblioteca compartida todavía (un solo consumidor real: `src/app.js`). Reevaluar solo si aparece un segundo proyecto con contrato compartido.
