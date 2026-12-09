import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  createTask,
  deleteTask,
  restoreTask,
  toggleTask,
  updateTask,
} from '../src/domain.js';
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  createTaskStorage,
  loadTasks,
  resetStorage,
  saveTasks,
} from '../src/storage.js';

function createFakeStorage(initialEntries = {}, overrides = {}) {
  const data = new Map(Object.entries(initialEntries));
  const calls = [];

  return {
    data,
    calls,
    getItem(key) {
      calls.push({ op: 'getItem', key });
      if (overrides.getItem) {
        return overrides.getItem(key, data);
      }
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      calls.push({ op: 'setItem', key, value });
      if (overrides.setItem) {
        return overrides.setItem(key, value, data);
      }
      data.set(key, String(value));
    },
    removeItem(key) {
      calls.push({ op: 'removeItem', key });
      if (overrides.removeItem) {
        return overrides.removeItem(key, data);
      }
      data.delete(key);
    },
  };
}

function sampleTask(overrides = {}) {
  return {
    id: 'task-1',
    titulo: 'Preparar informe',
    prioridad: 'alta',
    completada: false,
    creadaEn: '2026-12-09T10:00:00.000Z',
    actualizadaEn: '2026-12-09T10:00:00.000Z',
    ...overrides,
  };
}

describe('Persistencia normal y round-trip taskflow:v1 (CA-10, CA-11)', () => {
  it('CA-11: storage vacío inicializa lista vacía sin errores ni escrituras', () => {
    const fake = createFakeStorage();
    const store = createTaskStorage({ storage: fake });

    assert.equal(store.key, STORAGE_KEY);
    const loaded = store.load();

    assert.deepEqual(loaded, {
      status: 'empty',
      errorCode: null,
      tasks: [],
      discardedCount: 0,
      message: null,
    });
    assert.deepEqual(
      fake.calls.map((c) => c.op),
      ['getItem'],
      'Cargar desde storage vacío no debe escribir ni borrar',
    );
  });

  it('CA-10: persiste ciclo CRUD completo en esquema { version: 1, tasks } y recarga íntegro', () => {
    const fake = createFakeStorage();
    const store = createTaskStorage({ storage: fake });

    let tasks = createTask(
      [],
      { titulo: '<img src=x onerror="window.__xss=1"><b>hola</b>', prioridad: 'alta' },
      { now: '2026-12-09T10:00:00.000Z', idGenerator: () => 't-xss' },
    ).tasks;
    tasks = createTask(
      tasks,
      { titulo: '  Revisar PR  ', prioridad: 'media' },
      { now: '2026-12-09T10:01:00.000Z', idGenerator: () => 't-pr' },
    ).tasks;
    tasks = updateTask(
      tasks,
      't-pr',
      { titulo: 'Revisar PR #3', prioridad: 'baja' },
      { now: '2026-12-09T10:02:00.000Z' },
    ).tasks;
    tasks = toggleTask(tasks, 't-pr', { now: '2026-12-09T10:03:00.000Z' }).tasks;

    const del = deleteTask(tasks, 't-xss');
    tasks = restoreTask(del.tasks, del.removed, del.removedIndex).tasks;

    const saved = store.save(tasks);
    assert.deepEqual(saved, { ok: true, errorCode: null, message: null });

    const rawStored = JSON.parse(fake.data.get(STORAGE_KEY));
    assert.equal(rawStored.version, SCHEMA_VERSION);
    assert.equal(rawStored.tasks.length, 2);

    const reloaded = store.load();
    assert.equal(reloaded.status, 'ok');
    assert.equal(reloaded.errorCode, null);
    assert.equal(reloaded.discardedCount, 0);
    assert.deepEqual(reloaded.tasks, tasks);

    // Wrappers loadTasks / saveTasks / resetStorage con storage inyectado
    const viaWrapper = loadTasks({ storage: fake });
    assert.equal(viaWrapper.status, 'ok');
    assert.deepEqual(viaWrapper.tasks, tasks);

    const saveViaWrapper = saveTasks(tasks, { storage: fake });
    assert.equal(saveViaWrapper.ok, true);
  });
});

describe('Resiliencia ante corrupción sin sobrescribir al cargar (CA-12, ARQ-01)', () => {
  it('captura CORRUPT_JSON sin lanzar excepción ni sobrescribir el valor corrupto', () => {
    const rawCorrupt = '{ "version": 1, "tasks": [INVALID_JSON';
    const fake = createFakeStorage({ [STORAGE_KEY]: rawCorrupt });
    const store = createTaskStorage({ storage: fake });

    const loaded = store.load();
    assert.equal(loaded.status, 'corrupted');
    assert.equal(loaded.errorCode, 'CORRUPT_JSON');
    assert.deepEqual(loaded.tasks, []);
    assert.equal(loaded.discardedCount, 0);
    assert.ok(typeof loaded.message === 'string' && loaded.message.length > 0);
    assert.equal(fake.data.get(STORAGE_KEY), rawCorrupt, 'No debe sobrescribir localStorage');
    assert.deepEqual(
      fake.calls.map((c) => c.op),
      ['getItem'],
    );
  });

  it('captura INVALID_SCHEMA incluyendo array plano, versión incorrecta y sobre inválido sin sobrescribir', () => {
    const badPayloads = [
      JSON.stringify([sampleTask()]), // array plano sin sobre versionado
      JSON.stringify({ version: 2, tasks: [sampleTask()] }), // versión no soportada
      JSON.stringify({ tasks: [sampleTask()] }), // sin version
      JSON.stringify({ version: 1, tasks: 'no-es-array' }), // tasks inválido
      JSON.stringify(null),
      JSON.stringify('texto'),
    ];

    for (const raw of badPayloads) {
      const fake = createFakeStorage({ [STORAGE_KEY]: raw });
      const loaded = loadTasks({ storage: fake });

      assert.equal(loaded.status, 'corrupted');
      assert.equal(loaded.errorCode, 'INVALID_SCHEMA');
      assert.deepEqual(loaded.tasks, []);
      assert.equal(loaded.discardedCount, 0);
      assert.equal(fake.data.get(STORAGE_KEY), raw, 'No debe sobrescribir ante esquema inválido');
      assert.deepEqual(
        fake.calls.map((c) => c.op),
        ['getItem'],
      );
    }
  });

  it('captura PARTIAL_CORRUPTION descartando ítems inválidos e IDs duplicados sin sobrescribir', () => {
    const validOlder = sampleTask({
      id: 'ok-1',
      titulo: 'Válida 1',
      creadaEn: '2026-12-09T09:00:00.000Z',
      actualizadaEn: '2026-12-09T09:00:00.000Z',
    });
    const validNewer = sampleTask({
      id: 'ok-2',
      titulo: 'Válida 2',
      prioridad: 'baja',
      completada: true,
      creadaEn: '2026-12-09T11:00:00.000Z',
      actualizadaEn: '2026-12-09T11:05:00.000Z',
    });
    const duplicateId = sampleTask({
      id: 'ok-1',
      titulo: 'Duplicada que debe descartarse',
      creadaEn: '2026-12-09T12:00:00.000Z',
      actualizadaEn: '2026-12-09T12:00:00.000Z',
    });
    const badTitle = sampleTask({ id: 'bad-1', titulo: '   ' });
    const badPriority = sampleTask({ id: 'bad-2', prioridad: 'urgente' });
    const badDate = sampleTask({ id: 'bad-3', creadaEn: 'fecha-rota' });

    const rawPartial = JSON.stringify({
      version: 1,
      tasks: [validOlder, badTitle, validNewer, badPriority, duplicateId, badDate, null],
    });

    const fake = createFakeStorage({ [STORAGE_KEY]: rawPartial });
    const loaded = loadTasks({ storage: fake });

    assert.equal(loaded.status, 'partial');
    assert.equal(loaded.errorCode, 'PARTIAL_CORRUPTION');
    assert.equal(loaded.discardedCount, 5);
    assert.deepEqual(loaded.tasks.map((t) => t.id), ['ok-2', 'ok-1']);
    assert.ok(typeof loaded.message === 'string' && loaded.message.length > 0);
    assert.equal(fake.data.get(STORAGE_KEY), rawPartial, 'No debe sobrescribir al detectar corrupción parcial');
    assert.deepEqual(
      fake.calls.map((c) => c.op),
      ['getItem'],
    );
  });
});

describe('Resiliencia ante cuota, bloqueo de seguridad y storage no disponible (CA-13, ARQ-02)', () => {
  it('captura QUOTA_EXCEEDED en save() y reset() sin lanzar excepciones', () => {
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    const fake = createFakeStorage(
      {},
      {
        setItem() {
          throw quotaError;
        },
      },
    );

    const store = createTaskStorage({ storage: fake });
    const saveRes = store.save([sampleTask()]);
    assert.equal(saveRes.ok, false);
    assert.equal(saveRes.errorCode, 'QUOTA_EXCEEDED');
    assert.ok(typeof saveRes.message === 'string' && saveRes.message.length > 0);

    const resetRes = store.reset([sampleTask()]);
    assert.equal(resetRes.ok, false);
    assert.equal(resetRes.errorCode, 'QUOTA_EXCEEDED');

    // También detecta código legacy Firefox/WebKit
    const legacyQuotaFake = createFakeStorage(
      {},
      {
        setItem() {
          const err = new Error('Legacy quota');
          err.name = 'NS_ERROR_DOM_QUOTA_REACHED';
          err.code = 1014;
          throw err;
        },
      },
    );
    const legacyRes = saveTasks([sampleTask()], { storage: legacyQuotaFake });
    assert.equal(legacyRes.ok, false);
    assert.equal(legacyRes.errorCode, 'QUOTA_EXCEEDED');
  });

  it('captura SECURITY_ERROR al invocar métodos de Storage', () => {
    const secError = new DOMException('Access denied', 'SecurityError');
    const fake = createFakeStorage(
      {},
      {
        getItem() {
          throw secError;
        },
        setItem() {
          throw secError;
        },
        removeItem() {
          throw secError;
        },
      },
    );

    const store = createTaskStorage({ storage: fake });

    const loadRes = store.load();
    assert.equal(loadRes.status, 'unavailable');
    assert.equal(loadRes.errorCode, 'SECURITY_ERROR');
    assert.deepEqual(loadRes.tasks, []);

    const saveRes = store.save([sampleTask()]);
    assert.equal(saveRes.ok, false);
    assert.equal(saveRes.errorCode, 'SECURITY_ERROR');

    const resetRes = store.reset([]);
    assert.equal(resetRes.ok, false);
    assert.equal(resetRes.errorCode, 'SECURITY_ERROR');
  });

  it('captura SECURITY_ERROR incluso al leer la propiedad globalThis.localStorage', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked by sandbox', 'SecurityError');
      },
    });

    try {
      const store = createTaskStorage();

      const loadRes = store.load();
      assert.equal(loadRes.status, 'unavailable');
      assert.equal(loadRes.errorCode, 'SECURITY_ERROR');
      assert.deepEqual(loadRes.tasks, []);

      const saveRes = saveTasks([sampleTask()]);
      assert.equal(saveRes.ok, false);
      assert.equal(saveRes.errorCode, 'SECURITY_ERROR');

      const resetRes = resetStorage([]);
      assert.equal(resetRes.ok, false);
      assert.equal(resetRes.errorCode, 'SECURITY_ERROR');
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(globalThis, 'localStorage', originalDescriptor);
      } else {
        delete globalThis.localStorage;
      }
    }
  });

  it('captura STORAGE_UNAVAILABLE cuando storage es null y WRITE_ERROR ante error genérico', () => {
    const unavailable = createTaskStorage({ storage: null });
    assert.equal(unavailable.load().errorCode, 'STORAGE_UNAVAILABLE');
    assert.equal(unavailable.load().status, 'unavailable');
    assert.equal(unavailable.save([]).errorCode, 'STORAGE_UNAVAILABLE');
    assert.equal(unavailable.reset([]).errorCode, 'STORAGE_UNAVAILABLE');

    const genericErrFake = createFakeStorage(
      {},
      {
        setItem() {
          throw new Error('Fallo genérico de E/S');
        },
      },
    );
    const writeErr = saveTasks([sampleTask()], { storage: genericErrFake });
    assert.equal(writeErr.ok, false);
    assert.equal(writeErr.errorCode, 'WRITE_ERROR');

    // Rechaza payloads inválidos en save() sin tocar Storage
    const cleanFake = createFakeStorage();
    const badSave1 = saveTasks('no-array', { storage: cleanFake });
    const badSave2 = saveTasks([sampleTask({ titulo: '   ' })], { storage: cleanFake });
    assert.equal(badSave1.ok, false);
    assert.equal(badSave1.errorCode, 'WRITE_ERROR');
    assert.equal(badSave2.ok, false);
    assert.equal(badSave2.errorCode, 'WRITE_ERROR');
    assert.equal(cleanFake.calls.length, 0, 'No debe escribir en Storage si la colección es inválida');
  });
});

describe('Restablecimiento idempotente con reset() / resetStorage() (CA-12)', () => {
  it('removeItem + setItem limpia corrupción y es idempotente en llamadas repetidas', () => {
    const fake = createFakeStorage({ [STORAGE_KEY]: '%%%CORRUPT%%%' });
    const store = createTaskStorage({ storage: fake });

    assert.equal(store.load().errorCode, 'CORRUPT_JSON');

    fake.calls.length = 0;
    const firstReset = store.reset();
    assert.deepEqual(firstReset, { ok: true, errorCode: null, message: null });
    assert.deepEqual(
      fake.calls.map((c) => c.op),
      ['getItem', 'removeItem', 'setItem'],
    );
    const snapshotAfterFirst = fake.data.get(STORAGE_KEY);
    assert.deepEqual(JSON.parse(snapshotAfterFirst), { version: 1, tasks: [] });

    const secondReset = resetStorage([], { storage: fake });
    assert.deepEqual(secondReset, { ok: true, errorCode: null, message: null });
    assert.equal(fake.data.get(STORAGE_KEY), snapshotAfterFirst);

    const reloaded = store.load();
    assert.deepEqual(reloaded, {
      status: 'ok',
      errorCode: null,
      tasks: [],
      discardedCount: 0,
      message: null,
    });

    // También restablece conservando tareas válidas en memoria sin borrar previamente
    const validList = [sampleTask()];
    fake.calls.length = 0;
    const resetWithTasks1 = store.reset(validList);
    assert.deepEqual(
      fake.calls.map((c) => c.op),
      ['getItem', 'setItem'],
    );
    const after1 = fake.data.get(STORAGE_KEY);
    const resetWithTasks2 = store.reset(validList);
    const after2 = fake.data.get(STORAGE_KEY);

    assert.equal(resetWithTasks1.ok, true);
    assert.equal(resetWithTasks2.ok, true);
    assert.equal(after1, after2);
    assert.deepEqual(store.load().tasks, validList);
  });

  it('B-01 / DEF-QA-01: reset() ante QuotaExceededError conserva intacto el snapshot previo en taskflow:v1', () => {
    const existingTask = sampleTask({ id: 'persisted-1', titulo: 'Snapshot previo intacto' });
    const newTask = sampleTask({
      id: 'in-memory-2',
      titulo: 'Nueva tarea que excede cuota',
      creadaEn: '2026-12-09T11:00:00.000Z',
      actualizadaEn: '2026-12-09T11:00:00.000Z',
    });
    const initialSnapshot = JSON.stringify({
      version: SCHEMA_VERSION,
      tasks: [existingTask],
    });
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');

    // Caso 1: reset(tasks) con tareas en memoria escribe directo con setItem sin removeItem previo
    const fakeWithTasks = createFakeStorage(
      { [STORAGE_KEY]: initialSnapshot },
      {
        setItem() {
          throw quotaError;
        },
      },
    );
    const storeWithTasks = createTaskStorage({ storage: fakeWithTasks });
    const failedNonEmptyReset = storeWithTasks.reset([newTask, existingTask]);

    assert.equal(failedNonEmptyReset.ok, false);
    assert.equal(failedNonEmptyReset.errorCode, 'QUOTA_EXCEEDED');
    assert.equal(
      fakeWithTasks.calls.some((c) => c.op === 'removeItem'),
      false,
      'No debe invocar removeItem cuando tasks.length > 0',
    );
    assert.equal(
      fakeWithTasks.data.get(STORAGE_KEY),
      initialSnapshot,
      'El snapshot previo debe permanecer intacto ante QuotaExceededError',
    );
    assert.deepEqual(storeWithTasks.load().tasks, [existingTask]);

    // Caso 2: reset([]) tras removeItem restaura previousRaw en catch si falla setItem
    let failNextSet = true;
    const fakeEmptyReset = createFakeStorage(
      { [STORAGE_KEY]: initialSnapshot },
      {
        setItem(key, value, data) {
          if (failNextSet) {
            failNextSet = false;
            throw quotaError;
          }
          data.set(key, String(value));
        },
      },
    );
    const storeEmptyReset = createTaskStorage({ storage: fakeEmptyReset });
    const failedEmptyReset = storeEmptyReset.reset([]);

    assert.equal(failedEmptyReset.ok, false);
    assert.equal(failedEmptyReset.errorCode, 'QUOTA_EXCEEDED');
    assert.equal(
      fakeEmptyReset.data.get(STORAGE_KEY),
      initialSnapshot,
      'Si setItem falla tras removeItem en reset([]), debe restaurar previousRaw',
    );
    assert.deepEqual(storeEmptyReset.load().tasks, [existingTask]);
  });

  it('B-01: save() y reset() rechazan colecciones con IDs duplicados sin tocar localStorage', () => {
    const initialSnapshot = JSON.stringify({
      version: SCHEMA_VERSION,
      tasks: [sampleTask({ id: 'base-1', titulo: 'Original' })],
    });
    const fake = createFakeStorage({ [STORAGE_KEY]: initialSnapshot });
    const store = createTaskStorage({ storage: fake });

    const taskA = sampleTask({ id: 'dup-1', titulo: 'Primera' });
    const taskB = sampleTask({ id: 'dup-1', titulo: 'Duplicada exacta' });
    const taskC = sampleTask({ id: '  dup-1  ', titulo: 'Duplicada tras trim' });

    const saveExactDup = store.save([taskA, taskB]);
    assert.equal(saveExactDup.ok, false);
    assert.equal(saveExactDup.errorCode, 'WRITE_ERROR');

    const saveTrimDup = store.save([taskA, taskC]);
    assert.equal(saveTrimDup.ok, false);
    assert.equal(saveTrimDup.errorCode, 'WRITE_ERROR');

    const resetDup = store.reset([taskA, taskB]);
    assert.equal(resetDup.ok, false);
    assert.equal(resetDup.errorCode, 'WRITE_ERROR');

    assert.equal(
      fake.calls.length,
      0,
      'No debe invocar métodos de Storage si la colección tiene IDs duplicados',
    );
    assert.equal(fake.data.get(STORAGE_KEY), initialSnapshot);
  });
});
