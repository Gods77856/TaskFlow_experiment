# Operación, CI y Paquete de Release `v1.0.0-exp` — TaskFlow

- **Proyecto:** TaskFlow (Experimento ISW — Modo `ceo_autonomo`, Nivel `T2`, adaptación `DEC-00`)
- **Commit de producto validado:** `400f310` (fusionado en `main` en `df22e25`)
- **Etiqueta local prevista:** `v1.0.0-exp`
- **Estado técnico:** `LISTO_PARA_INTEGRACION_LOCAL` · **Aceptación humana:** `PENDIENTE` (`ADAPTACION_EXPERIMENTAL_SIN_HUMANO`, `DEC-00`)
- **Entorno autorizado:** Exclusivamente **local** (sin despliegue remoto, sin `git push`, sin conectores remotos GitHub/Jira).

---

## 1. Requisitos mínimos y ejecución reproducible local

- **Stack:** Aplicación web 100 % estática en cliente (`index.html`, `styles/app.css`, `src/domain.js`, `src/storage.js`, `src/app.js`). `0` dependencias npm, `0` variables de entorno, `0` secretos, `0` paso de build.
- **Software mínimo:** Navegador moderno (ES Modules + `localStorage`), Python 3 (`http.server`) o servidor estático local, Node.js `>= 20` (verificado en `v24.18.0`) y Git local.

### Arranque local (HTTP estático obligatorio)
> `index.html` carga ES Modules (`<script type="module">`) bajo CSP estricta (`default-src 'self'`). Los navegadores bloquean módulos ES bajo `file://` por CORS de origen nulo; siempre servir por HTTP local en loopback.

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Abrir: `http://127.0.0.1:4173/index.html` (detener con `Ctrl+C`).

### Comandos verificados de prueba y control local
```powershell
# 1. Suite automatizada (29/29 pass, 0 fail sobre 400f310 / main)
node --test tests/*.test.mjs

# 2. Chequeo de sintaxis y seguridad estática anti-XSS / CSP
node --check src/domain.js; node --check src/storage.js; node --check src/app.js
Select-String -Path src\*.js -Pattern 'innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|style\.'

# 3. Validación de formato de tickets locales
$py = "$env:USERPROFILE\.codex\isw\.venv\Scripts\python.exe"
foreach ($t in Get-ChildItem backlog\EXP-*.md) { & $py -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\validar_ticket.py" $t.FullName }

# 4. Comprobación Git obligatoria
& $py -B -X utf8 "$env:USERPROFILE\.codex\isw\scripts\contexto_proyecto.py" git-check --proyecto "."
```

---

## 2. Pipeline CI (Preparado y validado solo localmente)

> **Estado:** **PREPARADO Y VALIDADO SOLO LOCALMENTE — SIN EJECUCIÓN EN CI REMOTO.** Al conectar un remoto GitHub, colocar en `.github/workflows/ci.yml`:

```yaml
name: TaskFlow CI
on:
  pull_request: { branches: [main] }
  push: { branches: [main] }
permissions: { contents: read }
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '24' }
      - name: Syntax & static security check (anti-XSS / CSP)
        run: |
          node --check src/domain.js && node --check src/storage.js && node --check src/app.js
          ! grep -En 'innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|style\.' src/*.js
          ! grep -En 'https?://|<style\b|\bon[a-z]+=' index.html
      - name: Automated tests
        run: node --test tests/*.test.mjs
```

---

## 3. Release Notes — `v1.0.0-exp`

### Capacidades terminadas técnicamente (verificadas sobre `400f310` / `main`)
- **CRUD completo + validaciones:** alta con normalización `trim()`, prioridades `Alta`/`Media`/`Baja` (doble codificación), rechazo de títulos vacíos/espacios y `> 200` chars con actualización en vivo del error, edición inline exclusiva (`Enter`/`Escape`) preservando invariantes, completar/reactivar y eliminar con `Deshacer` (5 s) + orden canónico restaurado y gestión de foco.
- **Filtros `AND` y persistencia resiliente:** estado × prioridad × búsqueda *case-insensitive*, contadores globales independientes, estado diferenciado *Filtro sin coincidencias* con `Limpiar filtros`, persistencia en `localStorage` (`taskflow:v1`), protección no destructiva ante corrupción, conservación del snapshot previo ante `QuotaExceededError` (`B-01/DEF-QA-01`) y sincronización multi-pestaña (`B-02/DEF-QA-02`).
- **Seguridad cliente y responsive:** CSP estricta sin `'unsafe-inline'`, `0` `innerHTML`/`style.`, `0` requests externos, `0` errores `404` (`<link rel="icon" href="data:,">`), verificado en `375×667` y `1280×800`, y `29/29` pruebas `node --test` en verde.

### Pendientes humanos y límites bajo `DEC-00`
- Aprobación humana de PRs y aceptación de producto (`aceptacion_humana: PENDIENTE`, `ADAPTACION_EXPERIMENTAL_SIN_HUMANO`).
- Pruebas moderadas con usuarios reales (`docs/ux.md §4`) y auditoría formal WCAG.
- Prueba manual en DevTools de corrupción JSON (`CA-12`, bloqueada en `webview_browser` por restricción de `page.evaluate`, cubierta 100 % en `tests/storage.test.mjs`) y prueba en 2 pestañas reales.
- Sin despliegue remoto, sin remoto GitHub ni publicación Jira en esta sesión.

---

## 4. Checklist de salud y Rollback local con Git

### Verificación de salud
1. `git status` limpio en `main` y `contexto_proyecto.py git-check` sin alertas de rama sucia.
2. `node --test tests/*.test.mjs` → `29/29 pass`, `0 fail`.
3. Abrir `http://127.0.0.1:4173/index.html` → `0` errores en consola, `0` respuestas `>= 400`, `0` requests externos, clave `taskflow:v1` operativa al crear y recargar (`F5`).

### Rollback local seguro (sin reescribir historia; no ejecutado destructivamente)
```powershell
git log --oneline --decorate -n 10
git checkout -b fix/rollback-v1.0.0-exp main
git revert -m 1 <SHA_DEL_MERGE_PROBLEMATICO>
node --test tests/*.test.mjs
```
Para inspeccionar la versión etiquetada sin tocar `main`: `git worktree add ../wt-v1.0.0-exp v1.0.0-exp`. Prohibido `git reset --hard` + `git push --force` en `main`.

---

## 5. Branch Protection Rules al publicar en un remoto real
Antes de conectar GitHub/GitLab y desactivar `DEC-00`, configurar obligatoriamente sobre `main`:
1. Exigir Pull Request (prohibir commits directos a `main`).
2. Exigir al menos `1` aprobación humana independiente y descartar aprobaciones ante nuevos commits.
3. Exigir el check `verify` de CI en verde y conversaciones resueltas.
4. Bloquear `force push` y borrado de `main`, y reactivar las **5 Puertas Humanas Obligatorias**.
