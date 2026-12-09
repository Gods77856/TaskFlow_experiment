# PR-05 — Paquete de Entrega (`v1.0.0-exp`), Memoria Compartida e Informe del Experimento

## Ticket y propósito
- Ticket / ID: `EXP-06`
- Nivel de ceremonia: `T2`
- Resumen del cambio observable: Integra `README.md`, `docs/operacion.md`, `docs/deuda-tecnica.md`, `docs/informe-experimento.md`, alineación de `docs/arquitectura.md §3`, `backlog/tablero.md`, `estado.md` y las 4 capas de memoria persistente compartida (`contexto/funcionalidades.json`, `contexto/mapa.json`, `contexto/INDICE.md`, `contexto/sesion.json`).

## Evidencia de verificación (ligada al commit)
- Rama origen → destino: `docs/EXP-06-entrega-cierre` → `main`
- Controles ejecutados sobre `main` final: `node --test tests/*.test.mjs` (`29/29 pass`), chequeo estático anti-XSS/CSP (`0` coincidencias), `validar_ticket.py` (`4/4` válidos), `contexto_proyecto.py consultar` y `git-check`.

## Revisiones
- [x] Preparado por `isw-entrega` + `isw-conocimiento` y consolidado por `isw-coordinador`.
- [x] Sin secretos, sin despliegue no autorizado ni aprobación humana falsificada.
- [ ] **Aprobación humana independiente:** `PENDIENTE` — fusionado localmente bajo adaptación experimental `DEC-00` (`ADAPTACION_EXPERIMENTAL_SIN_HUMANO`).
