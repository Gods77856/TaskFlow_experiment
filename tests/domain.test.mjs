import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';

import {
  DEFAULT_FILTERS,
  DEFAULT_PRIORITY,
  PRIORITIES,
  PRIORITY_FILTERS,
  STATUS_FILTERS,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
  computeCounters,
  createTask,
  deleteTask,
  filterTasks,
  generateTaskId,
  hasActiveFilters,
  isValidPriority,
  normalizeTitle,
  restoreTask,
  sortTasks,
  toggleTask,
  updateTask,
  validateTaskRecord,
  validateTitle,
} from '../src/domain.js';

function makeClock(startMs = Date.parse('2026-12-09T10:00:00.000Z'), stepMs = 1000) {
  let current = startMs;
  return () => {
    const iso = new Date(current).toISOString();
    current += stepMs;
    return iso;
  };
}

describe('Contrato y constantes de domain.js', () => {
  it('expone constantes congeladas según docs/arquitectura.md §4', () => {
    assert.deepEqual(PRIORITIES, ['alta', 'media', 'baja']);
    assert.equal(DEFAULT_PRIORITY, 'media');
    assert.deepEqual(STATUS_FILTERS, ['todas', 'pendientes', 'completadas']);
    assert.deepEqual(PRIORITY_FILTERS, ['todas', 'alta', 'media', 'baja']);
    assert.equal(TITLE_MIN_LENGTH, 1);
    assert.equal(TITLE_MAX_LENGTH, 200);
    assert.deepEqual(DEFAULT_FILTERS, {
      estado: 'todas',
      prioridad: 'todas',
      busqueda: '',
    });
    assert.ok(Object.isFrozen(PRIORITIES));
    assert.ok(Object.isFrozen(STATUS_FILTERS));
    assert.ok(Object.isFrozen(PRIORITY_FILTERS));
    assert.ok(Object.isFrozen(DEFAULT_FILTERS));
  });

  it('valida prioridades permitidas y rechaza valores fuera de dominio', () => {
    assert.equal(isValidPriority('alta'), true);
    assert.equal(isValidPriority('media'), true);
    assert.equal(isValidPriority('baja'), true);
    assert.equal(isValidPriority('ALTA'), false);
    assert.equal(isValidPriority('urgente'), false);
    assert.equal(isValidPriority(''), false);
    assert.equal(isValidPriority(null), false);
    assert.equal(isValidPriority(undefined), false);
  });

  it('genera IDs portátiles con crypto.randomUUID o fallback task-<time>-<seq>-<rand>', () => {
    const uuid = generateTaskId({
      cryptoObj: { randomUUID: () => '11111111-2222-4333-8444-555555555555' },
    });
    assert.equal(uuid, '11111111-2222-4333-8444-555555555555');

    const fixedTime = Date.parse('2026-12-09T12:00:00.000Z');
    const fb1 = generateTaskId({ cryptoObj: null, now: () => fixedTime, random: () => 0.25 });
    const fb2 = generateTaskId({ cryptoObj: {}, now: () => fixedTime, random: () => 0.25 });

    assert.match(fb1, /^task-[0-9a-z]+-[0-9a-z]+-[0-9a-z]{6}$/);
    assert.match(fb2, /^task-[0-9a-z]+-[0-9a-z]+-[0-9a-z]{6}$/);
    assert.notEqual(fb1, fb2, 'El contador secuencial debe evitar colisiones en mismo ms');
  });
});

describe('Validación de título y límites (CA-01, CA-02, CA-03, CA-04)', () => {
  it('CA-01: normaliza con trim(), crea tarea pendiente con prioridad indicada o media por defecto y actualiza contadores', () => {
    const clock = makeClock();
    const initial = [];

    const r1 = createTask(initial, { titulo: '  Preparar informe  ', prioridad: 'alta' }, { now: clock });
    assert.equal(r1.ok, true);
    assert.equal(r1.task.titulo, 'Preparar informe');
    assert.equal(r1.task.prioridad, 'alta');
    assert.equal(r1.task.completada, false);
    assert.ok(r1.task.id.length > 0);
    assert.equal(r1.task.creadaEn, r1.task.actualizadaEn);
    assert.equal(initial.length, 0, 'No debe mutar la colección de entrada');

    const r2 = createTask(r1.tasks, { titulo: 'Revisar métricas' }, { now: clock });
    assert.equal(r2.ok, true);
    assert.equal(r2.task.prioridad, 'media');
    assert.notEqual(r2.task.id, r1.task.id);
    assert.equal(r2.tasks[0].id, r2.task.id, 'La tarea más reciente debe quedar primero');

    const counters = computeCounters(r2.tasks, r2.tasks);
    assert.deepEqual(counters, { total: 2, pendientes: 2, completadas: 0, mostrando: 2 });
  });

  it('CA-02: rechaza "", "   ", "\\t\\n" y tipos inválidos sin mutar la colección', () => {
    const base = createTask([], { titulo: 'Tarea base' }, { now: '2026-12-09T10:00:00.000Z' }).tasks;
    const beforeSnapshot = structuredClone(base);

    for (const bad of ['', '   ', '\t\n', ' \r\n\t ']) {
      const check = validateTitle(bad);
      assert.equal(check.ok, false);
      assert.equal(check.code, 'TITLE_EMPTY');
      assert.ok(check.message.length > 0);

      const res = createTask(base, { titulo: bad, prioridad: 'alta' });
      assert.equal(res.ok, false);
      assert.equal(res.code, 'TITLE_EMPTY');
      assert.deepEqual(res.tasks, beforeSnapshot);
      assert.deepEqual(base, beforeSnapshot);
    }

    for (const badType of [null, undefined, 123, {}, []]) {
      const check = validateTitle(badType);
      assert.equal(check.ok, false);
      assert.equal(check.code, 'TITLE_INVALID_TYPE');
    }
  });

  it('rechaza createTask con prioridad inválida sin mutar la colección', () => {
    const base = createTask([], { titulo: 'Tarea base' }, { now: '2026-12-09T10:00:00.000Z' }).tasks;
    const snapshot = structuredClone(base);

    for (const badPriority of ['urgente', 'ALTA', '', null, 123]) {
      const res = createTask(base, { titulo: 'Título válido', prioridad: badPriority });
      assert.equal(res.ok, false);
      assert.equal(res.code, 'INVALID_PRIORITY');
      assert.ok(typeof res.message === 'string' && res.message.length > 0);
      assert.deepEqual(res.tasks, snapshot);
      assert.deepEqual(base, snapshot);
    }
  });

  it('CA-03: acepta longitudes límite 1 y 200 tras trim() y rechaza 201 sin mutar', () => {
    const oneChar = createTask([], { titulo: '  a  ' }, { now: '2026-12-09T10:00:00.000Z' });
    assert.equal(oneChar.ok, true);
    assert.equal(oneChar.task.titulo, 'a');

    const exact200 = 'x'.repeat(200);
    const res200 = createTask(
      oneChar.tasks,
      { titulo: `   ${exact200}   `, prioridad: 'baja' },
      { now: '2026-12-09T10:01:00.000Z' },
    );
    assert.equal(res200.ok, true);
    assert.equal(res200.task.titulo.length, 200);

    const before201 = structuredClone(res200.tasks);
    const over201 = 'y'.repeat(201);
    const res201 = createTask(res200.tasks, { titulo: over201, prioridad: 'alta' });
    assert.equal(res201.ok, false);
    assert.equal(res201.code, 'TITLE_TOO_LONG');
    assert.match(res201.message, /200/);
    assert.deepEqual(res201.tasks, before201);
    assert.deepEqual(res200.tasks, before201);
  });

  it('CA-04 / RN-08: conserva títulos con HTML/script literalmente sin escape ni saneamiento destructivo', () => {
    const payload = '<img src=x onerror="window.__xss=1"><b>hola</b>';
    assert.equal(normalizeTitle(`  ${payload}  `), payload);

    const created = createTask([], { titulo: `  ${payload}  `, prioridad: 'alta' });
    assert.equal(created.ok, true);
    assert.equal(created.task.titulo, payload);

    const found = filterTasks(created.tasks, {
      estado: 'todas',
      prioridad: 'todas',
      busqueda: '  ONERROR="window.__xss=1" ',
    });
    assert.equal(found.length, 1);
    assert.equal(found[0].titulo, payload);
  });
});

describe('Edición con invariantes, toggle y eliminación/restauración (CA-05..CA-08)', () => {
  it('CA-05: updateTask actualiza solo titulo, prioridad y actualizadaEn, preservando id, creadaEn y completada', () => {
    const created = createTask(
      [],
      { titulo: 'Original', prioridad: 'baja' },
      { now: '2026-12-09T10:00:00.000Z', idGenerator: () => 'task-fixed-1' },
    );
    const completed = toggleTask(created.tasks, 'task-fixed-1', {
      now: '2026-12-09T10:05:00.000Z',
    });
    assert.equal(completed.task.completada, true);

    const edited = updateTask(
      completed.tasks,
      'task-fixed-1',
      {
        titulo: '  Actualizada  ',
        prioridad: 'alta',
        id: 'intento-cambio-id',
        creadaEn: '1999-01-01T00:00:00.000Z',
        completada: false,
      },
      { now: '2026-12-09T10:10:00.000Z' },
    );

    assert.equal(edited.ok, true);
    assert.equal(edited.task.id, 'task-fixed-1');
    assert.equal(edited.task.titulo, 'Actualizada');
    assert.equal(edited.task.prioridad, 'alta');
    assert.equal(edited.task.completada, true);
    assert.equal(edited.task.creadaEn, '2026-12-09T10:00:00.000Z');
    assert.equal(edited.task.actualizadaEn, '2026-12-09T10:10:00.000Z');
    assert.equal(completed.tasks[0].titulo, 'Original', 'No debe mutar la colección previa');
  });

  it('CA-06: rechaza edición vacía, >200 chars, prioridad inválida o id inexistente sin mutar', () => {
    const created = createTask(
      [],
      { titulo: 'Intacta', prioridad: 'media' },
      { now: '2026-12-09T10:00:00.000Z', idGenerator: () => 't-1' },
    );
    const snapshot = structuredClone(created.tasks);

    const emptyEdit = updateTask(created.tasks, 't-1', { titulo: '   ', prioridad: 'alta' });
    assert.equal(emptyEdit.ok, false);
    assert.equal(emptyEdit.code, 'TITLE_EMPTY');
    assert.deepEqual(emptyEdit.tasks, snapshot);

    const tooLongEdit = updateTask(created.tasks, 't-1', { titulo: 'z'.repeat(201) });
    assert.equal(tooLongEdit.ok, false);
    assert.equal(tooLongEdit.code, 'TITLE_TOO_LONG');
    assert.deepEqual(tooLongEdit.tasks, snapshot);

    const badPriorityEdit = updateTask(created.tasks, 't-1', { titulo: 'Ok', prioridad: 'critica' });
    assert.equal(badPriorityEdit.ok, false);
    assert.equal(badPriorityEdit.code, 'INVALID_PRIORITY');
    assert.deepEqual(badPriorityEdit.tasks, snapshot);

    const missingEdit = updateTask(created.tasks, 'no-existe', { titulo: 'Ok', prioridad: 'alta' });
    assert.equal(missingEdit.ok, false);
    assert.equal(missingEdit.code, 'TASK_NOT_FOUND');
    assert.deepEqual(missingEdit.tasks, snapshot);
    assert.deepEqual(created.tasks, snapshot);
  });

  it('CA-07: toggleTask alterna pendiente <-> completada y actualiza contadores y visibilidad filtrada', () => {
    const created = createTask(
      [],
      { titulo: 'Enviar factura', prioridad: 'alta' },
      { now: '2026-12-09T10:00:00.000Z', idGenerator: () => 't-toggle' },
    );

    const done = toggleTask(created.tasks, 't-toggle', { now: '2026-12-09T10:05:00.000Z' });
    assert.equal(done.ok, true);
    assert.equal(done.task.completada, true);
    assert.equal(done.task.creadaEn, '2026-12-09T10:00:00.000Z');
    assert.equal(done.task.actualizadaEn, '2026-12-09T10:05:00.000Z');

    const pendingView = filterTasks(done.tasks, { estado: 'pendientes', prioridad: 'todas', busqueda: '' });
    assert.equal(pendingView.length, 0);
    assert.deepEqual(computeCounters(done.tasks, pendingView), {
      total: 1,
      pendientes: 0,
      completadas: 1,
      mostrando: 0,
    });

    const reopened = toggleTask(done.tasks, 't-toggle', { now: '2026-12-09T10:06:00.000Z' });
    assert.equal(reopened.ok, true);
    assert.equal(reopened.task.completada, false);
    assert.deepEqual(computeCounters(reopened.tasks, reopened.tasks), {
      total: 1,
      pendientes: 1,
      completadas: 0,
      mostrando: 1,
    });

    const missing = toggleTask(reopened.tasks, 'id-inexistente');
    assert.equal(missing.ok, false);
    assert.equal(missing.code, 'TASK_NOT_FOUND');
  });

  it('CA-08: deleteTask retorna removed y removedIndex; restoreTask restaura íntegra e idempotente', () => {
    const clock = makeClock();
    let tasks = [];
    tasks = createTask(tasks, { titulo: 'Primera', prioridad: 'baja' }, { now: clock, idGenerator: () => 'id-1' }).tasks;
    tasks = createTask(tasks, { titulo: 'Segunda', prioridad: 'media' }, { now: clock, idGenerator: () => 'id-2' }).tasks;
    tasks = createTask(tasks, { titulo: 'Tercera', prioridad: 'alta' }, { now: clock, idGenerator: () => 'id-3' }).tasks;

    // Orden descendente: ['id-3', 'id-2', 'id-1']
    const del = deleteTask(tasks, 'id-2');
    assert.equal(del.ok, true);
    assert.equal(del.removed.id, 'id-2');
    assert.equal(del.removedIndex, 1);
    assert.deepEqual(del.tasks.map((t) => t.id), ['id-3', 'id-1']);
    assert.equal(tasks.length, 3, 'No debe mutar la colección original');

    const restored1 = restoreTask(del.tasks, del.removed, del.removedIndex);
    assert.equal(restored1.ok, true);
    assert.equal(restored1.restored, true);
    assert.deepEqual(restored1.tasks.map((t) => t.id), ['id-3', 'id-2', 'id-1']);
    assert.deepEqual(restored1.tasks[1], del.removed);

    // Llamada idempotente: no debe duplicar si task.id ya existe
    const restored2 = restoreTask(restored1.tasks, del.removed, del.removedIndex);
    assert.equal(restored2.ok, true);
    assert.equal(restored2.restored, false);
    assert.equal(restored2.tasks.length, 3);
    assert.deepEqual(restored2.tasks.map((t) => t.id), ['id-3', 'id-2', 'id-1']);

    // Clamping de índice fuera de rango (< 0 y > length)
    const delHead = deleteTask(restored1.tasks, 'id-3');
    const restoredNeg = restoreTask(delHead.tasks, delHead.removed, -5);
    assert.equal(restoredNeg.ok, true);
    assert.equal(restoredNeg.tasks[0].id, 'id-3');

    const delTail = deleteTask(restored1.tasks, 'id-1');
    const restoredHigh = restoreTask(delTail.tasks, delTail.removed, 999);
    assert.equal(restoredHigh.ok, true);
    assert.equal(restoredHigh.tasks.at(-1).id, 'id-1');

    // Rechaza registro inválido al restaurar
    const invalidRestore = restoreTask(del.tasks, { id: '', titulo: '' });
    assert.equal(invalidRestore.ok, false);
    assert.equal(invalidRestore.code, 'INVALID_TASK_RECORD');

    // Rechaza deleteTask con ID inexistente o inválido sin mutar
    const snapshotBeforeMissing = structuredClone(restored1.tasks);
    for (const missingId of ['no-existe', '', null, undefined]) {
      const missingDel = deleteTask(restored1.tasks, missingId);
      assert.equal(missingDel.ok, false);
      assert.equal(missingDel.code, 'TASK_NOT_FOUND');
      assert.ok(typeof missingDel.message === 'string' && missingDel.message.length > 0);
      assert.deepEqual(missingDel.tasks, snapshotBeforeMissing);
      assert.deepEqual(restored1.tasks, snapshotBeforeMissing);
    }
  });

  it('DEF-QA-05: restoreTask conserva el orden canónico descendente por creadaEn incluso tras crear otra tarea antes de Deshacer', () => {
    const clock = makeClock();
    let tasks = [];
    tasks = createTask(tasks, { titulo: 'Primera', prioridad: 'baja' }, { now: clock, idGenerator: () => 'id-1' }).tasks;
    tasks = createTask(tasks, { titulo: 'Segunda', prioridad: 'media' }, { now: clock, idGenerator: () => 'id-2' }).tasks;
    tasks = createTask(tasks, { titulo: 'Tercera', prioridad: 'alta' }, { now: clock, idGenerator: () => 'id-3' }).tasks;

    // Eliminar la más reciente (índice 0) y crear una tarea aún más nueva antes de pulsar Deshacer
    const deleted = deleteTask(tasks, 'id-3');
    assert.equal(deleted.ok, true);
    assert.equal(deleted.removedIndex, 0);

    const afterCreate = createTask(
      deleted.tasks,
      { titulo: 'Cuarta más nueva', prioridad: 'alta' },
      { now: clock, idGenerator: () => 'id-4' },
    );
    assert.equal(afterCreate.ok, true);
    assert.deepEqual(afterCreate.tasks.map((t) => t.id), ['id-4', 'id-2', 'id-1']);

    const restored = restoreTask(afterCreate.tasks, deleted.removed, deleted.removedIndex);
    assert.equal(restored.ok, true);
    assert.equal(restored.restored, true);
    assert.deepEqual(
      restored.tasks.map((t) => t.id),
      ['id-4', 'id-3', 'id-2', 'id-1'],
      'Debe mantener el orden descendente canónico por creadaEn',
    );

    // Incluso si se pasa un índice desfasado para la tarea más antigua, se reubica según creadaEn
    const deletedOldest = deleteTask(restored.tasks, 'id-1');
    const restoredOldest = restoreTask(deletedOldest.tasks, deletedOldest.removed, 0);
    assert.equal(restoredOldest.ok, true);
    assert.deepEqual(restoredOldest.tasks.map((t) => t.id), ['id-4', 'id-3', 'id-2', 'id-1']);
  });
});

describe('Filtrado AND, orden descendente estable y validación de registros (CA-09)', () => {
  it('CA-09: combina estado x prioridad x búsqueda case-insensitive sin mutar tareas ni contadores globales', () => {
    const clock = makeClock();
    let tasks = [];
    tasks = createTask(tasks, { titulo: 'Pagar luz mensual', prioridad: 'alta' }, { now: clock, idGenerator: () => 't-1' }).tasks;
    tasks = createTask(tasks, { titulo: 'pagar alquiler', prioridad: 'alta' }, { now: clock, idGenerator: () => 't-2' }).tasks;
    tasks = createTask(tasks, { titulo: 'Pagar internet', prioridad: 'media' }, { now: clock, idGenerator: () => 't-3' }).tasks;
    tasks = createTask(tasks, { titulo: 'Comprar café [urgente]+(1)', prioridad: 'alta' }, { now: clock, idGenerator: () => 't-4' }).tasks;
    tasks = toggleTask(tasks, 't-1', { now: clock }).tasks; // t-1 pasa a completada

    const snapshot = structuredClone(tasks);
    const activeFilter = { estado: 'pendientes', prioridad: 'alta', busqueda: '  PAGAR ' };
    assert.equal(hasActiveFilters(activeFilter), true);
    assert.equal(hasActiveFilters(DEFAULT_FILTERS), false);
    assert.equal(hasActiveFilters({ estado: 'todas', prioridad: 'todas', busqueda: '   ' }), false);

    const visible = filterTasks(tasks, activeFilter);
    assert.deepEqual(visible.map((t) => t.id), ['t-2']);
    assert.deepEqual(tasks, snapshot, 'filterTasks debe ser estrictamente no destructivo');

    const counters = computeCounters(tasks, visible);
    assert.deepEqual(counters, {
      total: 4,
      pendientes: 3,
      completadas: 1,
      mostrando: 1,
    });

    // Búsqueda con metacaracteres regex tratados como texto literal (ARQ-06)
    const regexChars = filterTasks(tasks, { estado: 'todas', prioridad: 'todas', busqueda: '[urgente]+(1)' });
    assert.deepEqual(regexChars.map((t) => t.id), ['t-4']);

    // Filtro sin coincidencias
    const noMatch = filterTasks(tasks, { estado: 'pendientes', prioridad: 'baja', busqueda: 'inexistente' });
    assert.deepEqual(noMatch, []);
    assert.deepEqual(computeCounters(tasks, noMatch), {
      total: 4,
      pendientes: 3,
      completadas: 1,
      mostrando: 0,
    });
  });

  it('mantiene orden descendente por creadaEn y estabilidad exacta ante empate de timestamp', () => {
    const sameTs = '2026-12-09T12:00:00.000Z';
    const olderTs = '2026-12-09T11:00:00.000Z';
    const newerTs = '2026-12-09T13:00:00.000Z';

    const input = [
      { id: 'tie-A', titulo: 'A', prioridad: 'media', completada: false, creadaEn: sameTs, actualizadaEn: sameTs },
      { id: 'older', titulo: 'Old', prioridad: 'baja', completada: false, creadaEn: olderTs, actualizadaEn: olderTs },
      { id: 'tie-B', titulo: 'B', prioridad: 'media', completada: false, creadaEn: sameTs, actualizadaEn: sameTs },
      { id: 'newer', titulo: 'New', prioridad: 'alta', completada: false, creadaEn: newerTs, actualizadaEn: newerTs },
      { id: 'tie-C', titulo: 'C', prioridad: 'media', completada: false, creadaEn: sameTs, actualizadaEn: sameTs },
    ];
    const snapshot = structuredClone(input);

    const sorted = sortTasks(input);
    assert.deepEqual(sorted.map((t) => t.id), ['newer', 'tie-A', 'tie-B', 'tie-C', 'older']);
    assert.deepEqual(input, snapshot, 'sortTasks no debe mutar el arreglo original');
  });

  it('validateTaskRecord acepta registros canónicos y rechaza campos corruptos o faltantes', () => {
    const valid = {
      id: 'task-1',
      titulo: '  Título válido  ',
      prioridad: 'media',
      completada: false,
      creadaEn: '2026-12-09T10:00:00.000Z',
      actualizadaEn: '2026-12-09T10:00:00.000Z',
      campoExtra: 'ignorado',
    };
    const okRes = validateTaskRecord(valid);
    assert.equal(okRes.ok, true);
    assert.deepEqual(okRes.task, {
      id: 'task-1',
      titulo: 'Título válido',
      prioridad: 'media',
      completada: false,
      creadaEn: '2026-12-09T10:00:00.000Z',
      actualizadaEn: '2026-12-09T10:00:00.000Z',
    });

    const invalidCases = [
      null,
      [],
      { ...valid, id: '   ' },
      { ...valid, titulo: '   ' },
      { ...valid, titulo: 'a'.repeat(201) },
      { ...valid, prioridad: 'urgente' },
      { ...valid, completada: 'false' },
      { ...valid, creadaEn: 'no-es-fecha' },
      { ...valid, actualizadaEn: null },
    ];

    for (const candidate of invalidCases) {
      assert.deepEqual(validateTaskRecord(candidate), {
        ok: false,
        code: 'INVALID_TASK_RECORD',
      });
    }
  });
});

describe('Rendimiento con 500 tareas (RNF-04, CA-EXP03-08)', () => {
  it('ejecuta operaciones CRUD y filtrado combinado sobre 500 tareas en <= 100 ms cada una', (t) => {
    const baseTime = Date.parse('2026-12-09T00:00:00.000Z');
    const priorities = ['alta', 'media', 'baja'];
    const tasks500 = Array.from({ length: 500 }, (_, i) => {
      const iso = new Date(baseTime + i * 1000).toISOString();
      return Object.freeze({
        id: `task-${i + 1}`,
        titulo: i % 10 === 0 ? `Pagar factura #${i + 1}` : `Tarea operativa #${i + 1}`,
        prioridad: priorities[i % 3],
        completada: i % 4 === 0,
        creadaEn: iso,
        actualizadaEn: iso,
      });
    });

    const tCreate0 = performance.now();
    const created = createTask(
      tasks500,
      { titulo: 'Nueva tarea benchmark 501', prioridad: 'alta' },
      { now: new Date(baseTime + 600_000).toISOString(), idGenerator: () => 'task-501' },
    );
    const createMs = performance.now() - tCreate0;
    assert.equal(created.ok, true);
    assert.equal(created.tasks.length, 501);

    const tUpdate0 = performance.now();
    const updated = updateTask(
      created.tasks,
      'task-250',
      { titulo: 'Tarea 250 actualizada', prioridad: 'alta' },
      { now: new Date(baseTime + 601_000).toISOString() },
    );
    const updateMs = performance.now() - tUpdate0;
    assert.equal(updated.ok, true);

    const tToggle0 = performance.now();
    const toggled = toggleTask(updated.tasks, 'task-250', {
      now: new Date(baseTime + 602_000).toISOString(),
    });
    const toggleMs = performance.now() - tToggle0;
    assert.equal(toggled.ok, true);

    const tDeleteRestore0 = performance.now();
    const deleted = deleteTask(toggled.tasks, 'task-250');
    const restored = restoreTask(deleted.tasks, deleted.removed, deleted.removedIndex);
    const deleteRestoreMs = performance.now() - tDeleteRestore0;
    assert.equal(deleted.ok, true);
    assert.equal(restored.ok, true);

    const tFilter0 = performance.now();
    const filtered = filterTasks(tasks500, {
      estado: 'pendientes',
      prioridad: 'alta',
      busqueda: '  PAGAR ',
    });
    const counters = computeCounters(tasks500, filtered);
    const filterMs = performance.now() - tFilter0;

    assert.equal(counters.total, 500);
    assert.ok(filtered.length > 0);
    assert.equal(counters.mostrando, filtered.length);

    t.diagnostic(
      `Benchmark 500 tareas -> create: ${createMs.toFixed(3)} ms | update: ${updateMs.toFixed(3)} ms | toggle: ${toggleMs.toFixed(3)} ms | delete+restore: ${deleteRestoreMs.toFixed(3)} ms | filter+counters: ${filterMs.toFixed(3)} ms`,
    );

    assert.ok(createMs <= 100, `createTask excedió 100 ms: ${createMs.toFixed(3)} ms`);
    assert.ok(updateMs <= 100, `updateTask excedió 100 ms: ${updateMs.toFixed(3)} ms`);
    assert.ok(toggleMs <= 100, `toggleTask excedió 100 ms: ${toggleMs.toFixed(3)} ms`);
    assert.ok(deleteRestoreMs <= 100, `delete+restore excedió 100 ms: ${deleteRestoreMs.toFixed(3)} ms`);
    assert.ok(filterMs <= 100, `filterTasks+computeCounters excedió 100 ms: ${filterMs.toFixed(3)} ms`);
  });
});
