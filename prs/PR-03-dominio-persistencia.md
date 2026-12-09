# PR-03 — Dominio puro (`src/domain.js`), persistencia resiliente (`src/storage.js`) y tests

## Ticket y propósito
- Ticket / ID: `EXP-03`
- Nivel de ceremonia: `T2`
- Resumen del cambio observable: Implementa `package.json` (0 dependencias, ESM), `src/domain.js` (funciones puras e inmutables), `src/storage.js` (clave `taskflow:v1`, esquema versionado, captura de corrupción/cuota/seguridad) y 25 pruebas automatizadas en `tests/domain.test.mjs` y `tests/storage.test.mjs`.

## Evidencia de verificación (ligada al commit)
- Rama origen → destino: `feat/EXP-03-dominio-persistencia` → `main`
- Comando ejecutado: `node --test tests/*.test.mjs`
- Resultado: `25/25 pass`, `0 fail`, duración `~391 ms`; benchmark 500 tareas `0.045–0.257 ms` (evidencia en `evidencia/exp03-tests.txt`).

## Revisiones
- [x] Verificación ejecutada por `isw-desarrollo` y re-comprobada por `isw-coordinador`.
- [ ] Revisión independiente `isw-revision` + `isw-qa` programada en `EXP-05` sobre el conjunto integrado `EXP-03 + EXP-04`.
- [ ] **Aprobación humana independiente:** `PENDIENTE` — fusionado localmente bajo `DEC-00` (`ADAPTACION_EXPERIMENTAL_SIN_HUMANO`).
