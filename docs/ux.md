# Especificación UX — TaskFlow

> **Alcance:** Gestor de tareas web client-side (HTML/CSS/JS, persistencia en `localStorage`, sin backend) orientado a uso responsive en móvil y escritorio.
> **Nota de estado:** Este documento define diseño de interacción, criterios visuales, métricas HEART propuestas y protocolo de evaluación previos a la implementación. **Una especificación o maqueta no prueba el funcionamiento del producto ni sustituye la validación con usuarios reales.**

---

## 1. Usuario, contexto y recorrido principal

### 1.1 Perfil de usuario y contexto de uso
- **Usuario objetivo:** Persona que organiza pendientes diarios personales o laborales desde un navegador móvil o de escritorio sin crear cuenta ni instalar software.
- **Restricciones conocidas:** Sin autenticación ni sincronización entre dispositivos; la persistencia depende exclusivamente de `localStorage` en el navegador actual. El diseño debe funcionar sin conexión tras la carga inicial y sin dependencias pesadas.
- **Tarea principal:** Capturar una tarea con prioridad (`Alta`, `Media`, `Baja`), visualizar/filtrar pendientes por estado y prioridad, actualizarlos o marcarlos como completados, y recuperar el trabajo al recargar el navegador.

### 1.2 Recorrido principal y máquina de estados de interfaz

```mermaid
flowchart TD
    Start["Inicio: carga DOM e hidratación localStorage"] --> Check{"¿Datos válidos en localStorage?"}
    Check -- "Clave ausente o lista vacía" --> Empty["Estado: Vacío inicial"]
    Check -- "Lista válida con >=1 tarea" --> List["Estado: Lista con tareas"]
    Check -- "JSON inválido / esquema roto / storage inaccesible" --> Corrupt["Estado: Recuperación ante datos corruptos"]

    Corrupt -- "Acción: Restablecer almacenamiento o continuar en memoria" --> Empty

    Empty -- "Enviar tarea válida" --> List
    Empty -- "Enviar vacío o solo espacios" --> ValErr["Estado: Error de validación"]
    List -- "Crear con texto vacío/espacios" --> ValErr
    ValErr -- "Escribir texto válido y enviar" --> List

    List -- "Activar Editar en una tarea" --> Edit["Estado: Edición inline"]
    Edit -- "Guardar con texto válido / Enter" --> List
    Edit -- "Guardar con texto vacío/espacios" --> ValErrEdit["Estado: Error de validación (en edición)"]
    ValErrEdit -- "Corregir texto y Guardar" --> List
    Edit -- "Cancelar / Escape" --> List

    List -- "Aplicar filtros Estado x Prioridad con 0 resultados" --> NoMatch["Estado: Filtro sin coincidencias"]
    NoMatch -- "Acción: Limpiar filtros" --> List
    List -- "Eliminar última tarea" --> Empty
```

### 1.3 Especificación de TODOS los estados de interfaz

| Estado | Cuándo ocurre | Qué muestra la interfaz | Interacción y recuperación |
|---|---|---|---|
| **1. Inicio / Carga** | Al abrir o recargar la página (lectura síncrona de `localStorage`). | Render inmediato de cabecera, barra de creación rápida y zona de lista. Filtros inicializados siempre en `Estado: Todas` y `Prioridad: Todas` para evitar ocultar tareas al volver. | Transiciona automáticamente a *Vacío inicial*, *Lista con tareas* o *Recuperación ante datos corruptos*. |
| **2. Vacío inicial** | No existen tareas guardadas (`total === 0`) y el almacenamiento es válido. | Formulario de creación en primer plano (prioridad por defecto `Media`). En la zona de lista: mensaje claro y sobrio (*"Aún no tenés tareas. Escribí tu primera tarea arriba y elegí su prioridad."*) y contadores en `0`. | Al crear la primera tarea válida, desaparece el estado vacío, aparece la tarjeta y se anuncia la creación en la región `aria-live="polite"`. |
| **3. Lista con tareas (éxito / operación)** | Existen `>= 1` tareas y al menos una coincide con los filtros activos. | Resumen compacto (`X pendientes · Y completadas`), barra de filtros combinables (**Estado:** `Todas / Pendientes / Completadas` + **Prioridad:** `Todas / Alta / Media / Baja` + búsqueda), contador visible (`Mostrando N de M`) y tarjetas con: checkbox de completado, título, badge de prioridad (`Alta`/`Media`/`Baja`) y botones `Editar` y `Eliminar`. | Al completar/desmarcar, la tarjeta actualiza estado visual (texto tachado y atenuado manteniendo legibilidad) y persiste al instante. Al eliminar, se remueve la tarea, persiste y ofrece barra breve de recuperación (*"Tarea eliminada — Deshacer"*, 5 s). |
| **4. Edición inline (Guardar / Cancelar)** | El usuario pulsa `Editar` en una tarjeta. Solo una tarea en edición simultánea. | La tarjeta se transforma en sitio en: campo de texto prellenado con el título actual, selector de prioridad preseleccionado, botón primario `Guardar` y botón secundario `Cancelar`. | `Enter` en el input o clic en `Guardar` valida, persiste y vuelve a vista de lectura. `Escape` o clic en `Cancelar` descarta cambios sin alterar datos. |
| **5. Error de validación (vacío o solo espacios)** | Al enviar el formulario de alta o guardar en edición con `titulo.trim() === ""`. | No se crea ni guarda nada. El input adopta borde de error + `aria-invalid="true"` + mensaje inline específico debajo del campo vinculado con `aria-describedby` y anunciado en región `role="alert"`. | El foco permanece/vuelve al input con error y conserva la prioridad seleccionada. El error se limpia automáticamente al ingresar al menos un carácter válido (o al cancelar en edición). |
| **6. Filtro sin coincidencias** | Existen tareas guardadas (`total > 0`), pero la combinación activa de **Estado** × **Prioridad** (o búsqueda) devuelve `0` ítems. | Se distingue explícitamente del *Vacío inicial*: muestra el contexto del filtro activo y un botón destacado `Limpiar filtros`. | Al pulsar `Limpiar filtros`, restablece filtros a `Todas / Todas` (y búsqueda vacía), vuelve a mostrar la lista completa, mueve el foco a la lista y anuncia el nuevo conteo vía `aria-live="polite"`. |
| **7. Recuperación ante datos corruptos / fallo de almacenamiento** | (a) `localStorage` contiene JSON malformado o estructura/campos inválidos al iniciar; (b) `localStorage` está bloqueado o excede cuota al guardar. | La app **nunca** falla en pantalla en blanco ni borra datos silenciosamente. Muestra un banner de advertencia superior (`role="alert"`) con acción explícita `Restablecer almacenamiento` para datos dañados o aviso de modo en memoria si falla escritura. | Permite continuar operando con estabilidad sin perder control ni ocultar el incidente. |

### 1.4 Decisiones de interacción
1. **Edición inline vs. Modal:** Se elige **edición inline** porque edita 2 campos (título y prioridad), conserva el contexto de la lista y reduce fricción en móvil.
2. **Filtros combinables visibles:** Controles visibles para Estado, Prioridad y búsqueda, evitando confusión al llegar a 0 resultados.
3. **Eliminación con barra `Deshacer` (5 s):** Borrado inmediato sin `window.confirm()`, con opción accesible de recuperación breve.

---

## 2. Lineamientos visuales modernos, responsive y de accesibilidad

### 2.1 Sistema visual base
- **Estética:** Interfaz moderna, limpia y de baja fricción: fondo neutro (`#F8FAFC`), tarjetas elevadas (`#FFFFFF`, borde `#E2E8F0`, radio `12px`), tipografía de sistema, espaciado en múltiplos de `4px`/`8px`, texto base `16px`, `overflow-wrap: anywhere` en títulos largos.
- **Movimiento:** Transiciones `150ms–200ms` respetando `@media (prefers-reduced-motion: reduce)`.

### 2.2 Breakpoints (Mobile-First)
- **Móvil (`< 640px`):** 1 columna, padding `16px`, formulario apilado, controles táctiles `>= 44×44px`, cero scroll horizontal.
- **Tablet (`640px – 1023px`):** contenedor centrado `max-width: 720px`, formulario horizontal y filtros con `flex-wrap`.
- **Escritorio (`>= 1024px`):** contenedor `max-width: 840px`, estados `:hover` y `:focus-visible` nítidos, acciones siempre visibles (sin depender de hover).

### 2.3 Jerarquía visual por prioridad (doble codificación)
- **Alta:** badge `#FEE2E2` / texto `#991B1B` / borde lateral `#DC2626` + etiqueta `Alta`.
- **Media:** badge `#FEF3C7` / texto `#92400E` / borde lateral `#D97706` + etiqueta `Media`.
- **Baja:** badge `#F1F5F9` / texto `#334155` / borde lateral `#64748B` + etiqueta `Baja`.
- **Completada:** conserva badge textual de prioridad + checkbox marcado + título tachado (`#475569`).

### 2.4 Accesibilidad operativa (límite normativo explícito)
> Estos criterios son **objetivos de diseño y buenas prácticas**, no certificación de conformidad WCAG. Una declaración normativa exigiría auditoría dedicada sobre la implementación real.

- Contraste objetivo `>= 4.5:1` en texto y `>= 3:1` en bordes/foco.
- HTML semántico (`<header>`, `<main>`, `<form>`, `<ul>/<li>`, `<button>`, `<label>`), `aria-label` contextuales en `Editar`/`Eliminar`, `textContent` (nunca `innerHTML` con entrada de usuario).
- Gestión explícita de foco (`:focus-visible`, foco en error, foco en edición/retorno, foco tras borrar o limpiar filtros) + `role="status" aria-live="polite"` y `role="alert"`.

---

## 3. Métricas UX — Tabla HEART (compacta)

| Categoría HEART | Objetivo | Señal | Métrica | Fórmula | Unidad | Cohorte | Ventana | Fuente | Valor actual | Meta propuesta (hipótesis) | Decisión que habilita |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Task Success** (éxito) | Crear, editar y completar sin fricción | Envíos válidos al primer intento | Tasa de éxito al 1.er intento | `(Envíos válidos sin error previo / Total envíos) × 100` | `%` | Humanos (nuevos vs. recurrentes) | 14 días | Contadores locales agregados | **sin datos** | `>= 90%` / `>= 95%` | Rediseñar formulario o edición si `< 90%` |
| **Task Success** (error/recuperación) | Minimizar errores evitables y recuperar corrupción | Envíos vacíos y recuperaciones de storage | Tasa de error vacío / tasa recuperación corrupción | `(Vacíos / Envíos) × 100`; `(Recuperadas / Corrupciones) × 100` | `%` | Todas las sesiones humanas | 14 días | Eventos locales sin contenido | **sin datos** | `< 10%` / `100%` | Corregir storage como crítico si `< 100%` |
| **Engagement** | Organizar y resolver pendientes | Uso de filtros o completado con carga real | Sesiones calificadas con filtro o completado | `(Sesiones >=3 tareas que filtran o completan / Total sesiones >=3 tareas) × 100` | `%` | Recurrentes (`>= 3` tareas) | 7 días | Contadores locales agregados | **sin datos** | `>= 60%` | Revisar visibilidad de filtros en móvil |
| **Retention** | Sostener uso recurrente con persistencia local | Retorno con acción CRUD | Retención útil D7 por navegador | `(Cohortes Día 0 con CRUD en D1–D7 / Cohortes Día 0) × 100` | `%` | Nuevas cohortes (navegador) | 7 días | Metadatos mínimos locales | **sin datos** | `>= 30%` | Evaluar si la falta de sync limita el hábito |

Exclusión obligatoria de tráfico automatizado (`navigator.webdriver === true`) y prohibición de almacenar títulos/PII en métricas o telemetría externa.

---

## 4. Pruebas de usabilidad y verificación en navegador

- **Pruebas con usuarios realizadas:** Ninguna hasta la fecha.
- **Pruebas propuestas:** Protocolo moderado de 6 tareas neutrales (5 participantes, 3 móvil / 2 escritorio) + checklist técnico-funcional en navegador para Fase 4:
  - [ ] Vacío inicial sin errores de consola.
  - [ ] Validación anti-vacío (`""` y `"   "`) bloquea alta/edición, no altera `localStorage`, muestra `role="alert"` y mantiene foco.
  - [ ] Alta con prioridades `Alta`/`Media`/`Baja` + doble codificación visual y textual.
  - [ ] Edición inline (`Enter`/Guardar y `Escape`/Cancelar) sin perder datos.
  - [ ] Completar/reactivar y eliminar con `Deshacer` (retornando a vacío inicial al borrar la última).
  - [ ] Filtros combinados Estado × Prioridad (+ búsqueda) y estado *Filtro sin coincidencias* con `Limpiar filtros`.
  - [ ] Persistencia tras recarga (`F5`).
  - [ ] Recuperación ante JSON corrupto en `localStorage` sin crash y con botón `Restablecer almacenamiento`.
  - [ ] Responsive `375×667` y `1280×800` sin scroll horizontal (`scrollWidth <= clientWidth`) y operación completa por teclado.
