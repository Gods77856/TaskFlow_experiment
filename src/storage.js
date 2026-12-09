import { sortTasks, validateTaskRecord } from './domain.js';

export const STORAGE_KEY = 'taskflow:v1';
export const SCHEMA_VERSION = 1;

function isQuotaExceededError(error) {
  if (!error || typeof error !== 'object') {
    return false;
  }
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

function isSecurityError(error) {
  if (!error || typeof error !== 'object') {
    return false;
  }
  return error.name === 'SecurityError' || error.code === 18;
}

function hasStorageMethods(candidate, requiredMethods) {
  if (!candidate || typeof candidate !== 'object') {
    return false;
  }
  return requiredMethods.every((method) => typeof candidate[method] === 'function');
}

function resolveStorageBackend(options, requiredMethods) {
  let candidate;
  let hasExplicitStorage = false;

  try {
    if (options && typeof options === 'object' && Object.hasOwn(options, 'storage')) {
      const explicitValue = options.storage;
      if (explicitValue !== undefined) {
        hasExplicitStorage = true;
        candidate = explicitValue;
      }
    }
  } catch (error) {
    if (isSecurityError(error)) {
      return {
        ok: false,
        errorCode: 'SECURITY_ERROR',
        message:
          'El navegador bloqueó el acceso a localStorage. Los cambios funcionarán solo en memoria.',
      };
    }
    return {
      ok: false,
      errorCode: 'STORAGE_UNAVAILABLE',
      message:
        'El almacenamiento local no está disponible. Los cambios funcionarán solo en memoria.',
    };
  }

  if (!hasExplicitStorage) {
    try {
      candidate = globalThis?.localStorage;
    } catch (error) {
      if (isSecurityError(error)) {
        return {
          ok: false,
          errorCode: 'SECURITY_ERROR',
          message:
            'El navegador bloqueó el acceso a localStorage. Los cambios funcionarán solo en memoria.',
        };
      }
      return {
        ok: false,
        errorCode: 'STORAGE_UNAVAILABLE',
        message:
          'El almacenamiento local no está disponible. Los cambios funcionarán solo en memoria.',
      };
    }
  }

  try {
    if (!hasStorageMethods(candidate, requiredMethods)) {
      return {
        ok: false,
        errorCode: 'STORAGE_UNAVAILABLE',
        message:
          'El almacenamiento local no está disponible. Los cambios funcionarán solo en memoria.',
      };
    }
  } catch (error) {
    if (isSecurityError(error)) {
      return {
        ok: false,
        errorCode: 'SECURITY_ERROR',
        message:
          'El navegador bloqueó el acceso a localStorage. Los cambios funcionarán solo en memoria.',
      };
    }
    return {
      ok: false,
      errorCode: 'STORAGE_UNAVAILABLE',
      message:
        'El almacenamiento local no está disponible. Los cambios funcionarán solo en memoria.',
    };
  }

  return { ok: true, backend: candidate };
}

function classifyWriteError(error) {
  if (isQuotaExceededError(error)) {
    return {
      ok: false,
      errorCode: 'QUOTA_EXCEEDED',
      message:
        'Se agotó la cuota de localStorage. Los cambios permanecen solo en memoria.',
    };
  }
  if (isSecurityError(error)) {
    return {
      ok: false,
      errorCode: 'SECURITY_ERROR',
      message:
        'El navegador bloqueó la escritura en localStorage. Los cambios permanecen solo en memoria.',
    };
  }
  return {
    ok: false,
    errorCode: 'WRITE_ERROR',
    message:
      'No se pudieron guardar los cambios en localStorage. Permanecen solo en memoria.',
  };
}

function sanitizeTasksForWrite(tasks) {
  if (!Array.isArray(tasks)) {
    return { ok: false };
  }
  const clean = [];
  const seenIds = new Set();
  for (let i = 0; i < tasks.length; i += 1) {
    const check = validateTaskRecord(tasks[i]);
    if (!check.ok || seenIds.has(check.task.id)) {
      return { ok: false };
    }
    seenIds.add(check.task.id);
    clean.push(check.task);
  }
  return { ok: true, tasks: clean };
}

export function createTaskStorage(options = {}) {
  const safeOptions = options && typeof options === 'object' ? options : {};
  const resolvedKey =
    typeof safeOptions.key === 'string' && safeOptions.key.length > 0
      ? safeOptions.key
      : STORAGE_KEY;

  function load() {
    const resolved = resolveStorageBackend(safeOptions, ['getItem']);
    if (!resolved.ok) {
      return {
        status: 'unavailable',
        errorCode: resolved.errorCode,
        tasks: [],
        discardedCount: 0,
        message: resolved.message,
      };
    }

    let raw;
    try {
      raw = resolved.backend.getItem(resolvedKey);
    } catch (error) {
      if (isSecurityError(error)) {
        return {
          status: 'unavailable',
          errorCode: 'SECURITY_ERROR',
          tasks: [],
          discardedCount: 0,
          message:
            'El navegador bloqueó la lectura de localStorage. Los cambios funcionarán solo en memoria.',
        };
      }
      return {
        status: 'unavailable',
        errorCode: 'STORAGE_UNAVAILABLE',
        tasks: [],
        discardedCount: 0,
        message:
          'No se pudo leer el almacenamiento local. Los cambios funcionarán solo en memoria.',
      };
    }

    if (raw === null || raw === undefined) {
      return {
        status: 'empty',
        errorCode: null,
        tasks: [],
        discardedCount: 0,
        message: null,
      };
    }

    if (typeof raw !== 'string') {
      return {
        status: 'corrupted',
        errorCode: 'INVALID_SCHEMA',
        tasks: [],
        discardedCount: 0,
        message:
          'Los datos almacenados tienen un formato incompatible. No se sobrescribió el almacenamiento.',
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        status: 'corrupted',
        errorCode: 'CORRUPT_JSON',
        tasks: [],
        discardedCount: 0,
        message:
          'Los datos guardados contienen JSON corrupto. No se sobrescribió el almacenamiento.',
      };
    }

    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed) ||
      parsed.version !== SCHEMA_VERSION ||
      !Array.isArray(parsed.tasks)
    ) {
      return {
        status: 'corrupted',
        errorCode: 'INVALID_SCHEMA',
        tasks: [],
        discardedCount: 0,
        message:
          'El esquema de datos almacenados no es válido. No se sobrescribió el almacenamiento.',
      };
    }

    const validTasks = [];
    const seenIds = new Set();
    let discardedCount = 0;

    for (let i = 0; i < parsed.tasks.length; i += 1) {
      const check = validateTaskRecord(parsed.tasks[i]);
      if (!check.ok || seenIds.has(check.task.id)) {
        discardedCount += 1;
        continue;
      }
      seenIds.add(check.task.id);
      validTasks.push(check.task);
    }

    const sortedTasks = sortTasks(validTasks);

    if (discardedCount > 0) {
      return {
        status: 'partial',
        errorCode: 'PARTIAL_CORRUPTION',
        tasks: sortedTasks,
        discardedCount,
        message: `Se recuperaron ${sortedTasks.length} tareas válidas y se descartaron ${discardedCount} registros inválidos o duplicados sin sobrescribir el almacenamiento.`,
      };
    }

    return {
      status: 'ok',
      errorCode: null,
      tasks: sortedTasks,
      discardedCount: 0,
      message: null,
    };
  }

  function save(tasks) {
    const sanitized = sanitizeTasksForWrite(tasks);
    if (!sanitized.ok) {
      return {
        ok: false,
        errorCode: 'WRITE_ERROR',
        message: 'La colección de tareas a guardar no es válida.',
      };
    }

    const resolved = resolveStorageBackend(safeOptions, ['setItem']);
    if (!resolved.ok) {
      return {
        ok: false,
        errorCode: resolved.errorCode,
        message: resolved.message,
      };
    }

    try {
      const payload = JSON.stringify({
        version: SCHEMA_VERSION,
        tasks: sanitized.tasks,
      });
      resolved.backend.setItem(resolvedKey, payload);
      return {
        ok: true,
        errorCode: null,
        message: null,
      };
    } catch (error) {
      return classifyWriteError(error);
    }
  }

  function reset(tasks = []) {
    const sanitized = sanitizeTasksForWrite(tasks);
    if (!sanitized.ok) {
      return {
        ok: false,
        errorCode: 'WRITE_ERROR',
        message: 'La colección de tareas para restablecer no es válida.',
      };
    }

    const resolved = resolveStorageBackend(safeOptions, ['removeItem', 'setItem']);
    if (!resolved.ok) {
      return {
        ok: false,
        errorCode: resolved.errorCode,
        message: resolved.message,
      };
    }

    let payload;
    try {
      payload = JSON.stringify({
        version: SCHEMA_VERSION,
        tasks: sanitized.tasks,
      });
    } catch (error) {
      return classifyWriteError(error);
    }

    let previousRaw = null;
    let didRemove = false;

    try {
      if (typeof resolved.backend.getItem === 'function') {
        previousRaw = resolved.backend.getItem(resolvedKey);
      }

      if (sanitized.tasks.length > 0) {
        resolved.backend.setItem(resolvedKey, payload);
      } else {
        resolved.backend.removeItem(resolvedKey);
        didRemove = true;
        resolved.backend.setItem(resolvedKey, payload);
      }

      return {
        ok: true,
        errorCode: null,
        message: null,
      };
    } catch (error) {
      if (didRemove && typeof previousRaw === 'string') {
        try {
          resolved.backend.setItem(resolvedKey, previousRaw);
        } catch {
          // Mejor esfuerzo para restaurar el snapshot previo si el backend rechaza la recuperación.
        }
      }
      return classifyWriteError(error);
    }
  }

  return Object.freeze({
    key: resolvedKey,
    load,
    save,
    reset,
  });
}

export function loadTasks(options = {}) {
  return createTaskStorage(options).load();
}

export function saveTasks(tasks, options = {}) {
  return createTaskStorage(options).save(tasks);
}

export function resetStorage(tasks = [], options = {}) {
  return createTaskStorage(options).reset(tasks);
}
