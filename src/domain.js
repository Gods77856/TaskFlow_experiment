export const PRIORITIES = Object.freeze(['alta', 'media', 'baja']);
export const DEFAULT_PRIORITY = 'media';
export const STATUS_FILTERS = Object.freeze(['todas', 'pendientes', 'completadas']);
export const PRIORITY_FILTERS = Object.freeze(['todas', 'alta', 'media', 'baja']);
export const TITLE_MIN_LENGTH = 1;
export const TITLE_MAX_LENGTH = 200;
export const DEFAULT_FILTERS = Object.freeze({
  estado: 'todas',
  prioridad: 'todas',
  busqueda: '',
});

const PRIORITY_SET = new Set(PRIORITIES);
const STATUS_FILTER_SET = new Set(STATUS_FILTERS);
const PRIORITY_FILTER_SET = new Set(PRIORITY_FILTERS);
const ISO_8601_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})$/;
const RANDOM_BASE36_MODULUS = 36 ** 6;

let fallbackIdSequence = 0;

function isValidIsoTimestamp(value) {
  if (typeof value !== 'string' || !ISO_8601_REGEX.test(value)) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

function resolveTimestampMs(now) {
  const raw = typeof now === 'function' ? now() : now;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.trunc(raw);
  }
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return raw.getTime();
  }
  if (typeof raw === 'string') {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

function resolveIsoTimestamp(now) {
  const raw = typeof now === 'function' ? now() : now;
  if (typeof raw === 'string' && isValidIsoTimestamp(raw)) {
    return raw;
  }
  if (raw instanceof Date && Number.isFinite(raw.getTime())) {
    return raw.toISOString();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return new Date(raw).toISOString();
  }
  return new Date().toISOString();
}

function parseTimestampForSort(isoValue) {
  if (typeof isoValue !== 'string') {
    return Number.NEGATIVE_INFINITY;
  }
  const parsed = Date.parse(isoValue);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

export function normalizeTitle(rawTitle) {
  if (typeof rawTitle !== 'string') {
    return '';
  }
  return rawTitle.trim();
}

export function validateTitle(rawTitle) {
  if (typeof rawTitle !== 'string') {
    return {
      ok: false,
      code: 'TITLE_INVALID_TYPE',
      message: 'El título debe ser una cadena de texto.',
    };
  }

  const normalized = normalizeTitle(rawTitle);

  if (normalized.length < TITLE_MIN_LENGTH) {
    return {
      ok: false,
      code: 'TITLE_EMPTY',
      message: 'El título es obligatorio y no puede estar vacío.',
    };
  }

  if (normalized.length > TITLE_MAX_LENGTH) {
    return {
      ok: false,
      code: 'TITLE_TOO_LONG',
      message: `El título no puede superar los ${TITLE_MAX_LENGTH} caracteres.`,
    };
  }

  return {
    ok: true,
    value: normalized,
  };
}

export function isValidPriority(prioridad) {
  return typeof prioridad === 'string' && PRIORITY_SET.has(prioridad);
}

export function generateTaskId({ cryptoObj, now, random } = {}) {
  const cryptoSource = cryptoObj === undefined ? globalThis?.crypto : cryptoObj;

  if (cryptoSource && typeof cryptoSource.randomUUID === 'function') {
    try {
      const uuid = cryptoSource.randomUUID();
      if (typeof uuid === 'string' && uuid.trim().length > 0) {
        return uuid.trim();
      }
    } catch {
      // Fallback portátil sin dependencias si randomUUID no está disponible en el entorno.
    }
  }

  const timeMs = Math.max(0, resolveTimestampMs(now));
  const base36Time = timeMs.toString(36);
  fallbackIdSequence += 1;
  const seq = fallbackIdSequence.toString(36);

  const rawRandom = typeof random === 'function' ? Number(random()) : Math.random();
  const clampedRandom = Number.isFinite(rawRandom)
    ? Math.min(Math.max(Math.abs(rawRandom), 0), 1 - Number.EPSILON)
    : Math.random();
  const base36Rand = Math.floor(clampedRandom * RANDOM_BASE36_MODULUS)
    .toString(36)
    .padStart(6, '0');

  return `task-${base36Time}-${seq}-${base36Rand}`;
}

export function validateTaskRecord(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  const titleCheck = validateTitle(raw.titulo);
  if (!titleCheck.ok) {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  if (!isValidPriority(raw.prioridad)) {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  if (typeof raw.completada !== 'boolean') {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  if (!isValidIsoTimestamp(raw.creadaEn) || !isValidIsoTimestamp(raw.actualizadaEn)) {
    return { ok: false, code: 'INVALID_TASK_RECORD' };
  }

  const task = Object.freeze({
    id: raw.id.trim(),
    titulo: titleCheck.value,
    prioridad: raw.prioridad,
    completada: raw.completada,
    creadaEn: raw.creadaEn,
    actualizadaEn: raw.actualizadaEn,
  });

  return { ok: true, task };
}

export function sortTasks(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return [];
  }

  return tasks
    .map((task, index) => ({
      task,
      time: parseTimestampForSort(task?.creadaEn),
      index,
    }))
    .sort((a, b) => {
      if (b.time !== a.time) {
        return b.time - a.time;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.task);
}

export function createTask(tasks, input = {}, { now, idGenerator } = {}) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const titulo = input && typeof input === 'object' ? input.titulo : undefined;
  const rawPriority = input && typeof input === 'object' ? input.prioridad : undefined;

  const titleCheck = validateTitle(titulo);
  if (!titleCheck.ok) {
    return {
      ok: false,
      tasks: safeTasks,
      code: titleCheck.code,
      message: titleCheck.message,
    };
  }

  const prioridad = rawPriority === undefined ? DEFAULT_PRIORITY : rawPriority;
  if (!isValidPriority(prioridad)) {
    return {
      ok: false,
      tasks: safeTasks,
      code: 'INVALID_PRIORITY',
      message: 'La prioridad debe ser alta, media o baja.',
    };
  }

  const timestamp = resolveIsoTimestamp(now);
  const hasCustomGenerator = typeof idGenerator === 'function';
  const existingIds = new Set(safeTasks.map((item) => item?.id));
  let generatedId = '';
  const maxAttempts = hasCustomGenerator ? 1 : 5;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = hasCustomGenerator
      ? idGenerator()
      : generateTaskId({ now: timestamp });
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      const trimmedId = candidate.trim();
      if (!existingIds.has(trimmedId)) {
        generatedId = trimmedId;
        break;
      }
    }
  }

  if (generatedId.length === 0) {
    return {
      ok: false,
      tasks: safeTasks,
      code: 'INVALID_TASK_ID',
      message: 'No se pudo generar un identificador único para la tarea.',
    };
  }

  const task = Object.freeze({
    id: generatedId,
    titulo: titleCheck.value,
    prioridad,
    completada: false,
    creadaEn: timestamp,
    actualizadaEn: timestamp,
  });

  const nextTasks = sortTasks([task, ...safeTasks]);

  return {
    ok: true,
    task,
    tasks: nextTasks,
  };
}

export function updateTask(tasks, id, changes = {}, { now } = {}) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const idx =
    typeof id === 'string' ? safeTasks.findIndex((item) => item && item.id === id) : -1;

  if (idx === -1) {
    return {
      ok: false,
      tasks: safeTasks,
      code: 'TASK_NOT_FOUND',
      message: 'No se encontró la tarea solicitada.',
    };
  }

  const existing = safeTasks[idx];
  const changeObj = changes && typeof changes === 'object' ? changes : {};

  let nextTitle = existing.titulo;
  if (Object.hasOwn(changeObj, 'titulo')) {
    const titleCheck = validateTitle(changeObj.titulo);
    if (!titleCheck.ok) {
      return {
        ok: false,
        tasks: safeTasks,
        code: titleCheck.code,
        message: titleCheck.message,
      };
    }
    nextTitle = titleCheck.value;
  }

  let nextPriority = existing.prioridad;
  if (Object.hasOwn(changeObj, 'prioridad') && changeObj.prioridad !== undefined) {
    if (!isValidPriority(changeObj.prioridad)) {
      return {
        ok: false,
        tasks: safeTasks,
        code: 'INVALID_PRIORITY',
        message: 'La prioridad debe ser alta, media o baja.',
      };
    }
    nextPriority = changeObj.prioridad;
  }

  const updatedTask = Object.freeze({
    id: existing.id,
    titulo: nextTitle,
    prioridad: nextPriority,
    completada: existing.completada,
    creadaEn: existing.creadaEn,
    actualizadaEn: resolveIsoTimestamp(now),
  });

  const nextTasks = safeTasks.map((item, i) => (i === idx ? updatedTask : item));

  return {
    ok: true,
    task: updatedTask,
    tasks: nextTasks,
  };
}

export function toggleTask(tasks, id, { now } = {}) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const idx =
    typeof id === 'string' ? safeTasks.findIndex((item) => item && item.id === id) : -1;

  if (idx === -1) {
    return {
      ok: false,
      tasks: safeTasks,
      code: 'TASK_NOT_FOUND',
      message: 'No se encontró la tarea solicitada.',
    };
  }

  const existing = safeTasks[idx];
  const toggledTask = Object.freeze({
    id: existing.id,
    titulo: existing.titulo,
    prioridad: existing.prioridad,
    completada: !existing.completada,
    creadaEn: existing.creadaEn,
    actualizadaEn: resolveIsoTimestamp(now),
  });

  const nextTasks = safeTasks.map((item, i) => (i === idx ? toggledTask : item));

  return {
    ok: true,
    task: toggledTask,
    tasks: nextTasks,
  };
}

export function deleteTask(tasks, id) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const idx =
    typeof id === 'string' ? safeTasks.findIndex((item) => item && item.id === id) : -1;

  if (idx === -1) {
    return {
      ok: false,
      tasks: safeTasks,
      code: 'TASK_NOT_FOUND',
      message: 'No se encontró la tarea solicitada.',
    };
  }

  const removed = safeTasks[idx];
  const nextTasks = [...safeTasks.slice(0, idx), ...safeTasks.slice(idx + 1)];

  return {
    ok: true,
    removed,
    removedIndex: idx,
    tasks: nextTasks,
  };
}

export function restoreTask(tasks, task, index = 0) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const validation = validateTaskRecord(task);

  if (!validation.ok) {
    return {
      ok: false,
      restored: false,
      tasks: safeTasks,
      code: validation.code,
      message: 'La tarea a restaurar no es válida.',
    };
  }

  const validTask = validation.task;
  const existing = safeTasks.find((item) => item && item.id === validTask.id);
  if (existing) {
    return {
      ok: true,
      restored: false,
      task: existing,
      tasks: safeTasks,
    };
  }

  const normalizedIndex =
    typeof index === 'number' && Number.isFinite(index) ? Math.trunc(index) : 0;
  const insertIndex = Math.max(0, Math.min(normalizedIndex, safeTasks.length));
  const nextTasks = [
    ...safeTasks.slice(0, insertIndex),
    validTask,
    ...safeTasks.slice(insertIndex),
  ];

  return {
    ok: true,
    restored: true,
    task: validTask,
    tasks: sortTasks(nextTasks),
  };
}

export function filterTasks(tasks, filters = DEFAULT_FILTERS) {
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  if (safeTasks.length === 0) {
    return [];
  }

  const estado =
    filters && STATUS_FILTER_SET.has(filters.estado)
      ? filters.estado
      : DEFAULT_FILTERS.estado;
  const prioridad =
    filters && PRIORITY_FILTER_SET.has(filters.prioridad)
      ? filters.prioridad
      : DEFAULT_FILTERS.prioridad;
  const busqueda =
    filters && typeof filters.busqueda === 'string'
      ? filters.busqueda.trim().toLowerCase()
      : DEFAULT_FILTERS.busqueda;

  const filtered = safeTasks.filter((task) => {
    if (!task || typeof task !== 'object') {
      return false;
    }
    if (estado === 'pendientes' && task.completada) {
      return false;
    }
    if (estado === 'completadas' && !task.completada) {
      return false;
    }
    if (prioridad !== 'todas' && task.prioridad !== prioridad) {
      return false;
    }
    if (busqueda.length > 0) {
      if (typeof task.titulo !== 'string') {
        return false;
      }
      if (!task.titulo.toLowerCase().includes(busqueda)) {
        return false;
      }
    }
    return true;
  });

  return sortTasks(filtered);
}

export function computeCounters(allTasks, visibleTasks = allTasks) {
  const safeAll = Array.isArray(allTasks) ? allTasks : [];
  const safeVisible = Array.isArray(visibleTasks) ? visibleTasks : [];

  let completadas = 0;
  for (let i = 0; i < safeAll.length; i += 1) {
    if (safeAll[i]?.completada === true) {
      completadas += 1;
    }
  }

  const total = safeAll.length;
  const pendientes = total - completadas;

  return {
    total,
    pendientes,
    completadas,
    mostrando: safeVisible.length,
  };
}

export function hasActiveFilters(filters) {
  if (!filters || typeof filters !== 'object') {
    return false;
  }

  const hasEstado =
    STATUS_FILTER_SET.has(filters.estado) && filters.estado !== DEFAULT_FILTERS.estado;
  const hasPrioridad =
    PRIORITY_FILTER_SET.has(filters.prioridad) &&
    filters.prioridad !== DEFAULT_FILTERS.prioridad;
  const hasBusqueda =
    typeof filters.busqueda === 'string' && filters.busqueda.trim().length > 0;

  return hasEstado || hasPrioridad || hasBusqueda;
}
