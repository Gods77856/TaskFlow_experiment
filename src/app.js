import {
  DEFAULT_FILTERS,
  DEFAULT_PRIORITY,
  PRIORITIES,
  STATUS_FILTERS,
  computeCounters,
  createTask,
  deleteTask,
  filterTasks,
  hasActiveFilters,
  restoreTask,
  toggleTask,
  updateTask,
  validateTitle,
} from './domain.js';
import { createTaskStorage } from './storage.js';

const UNDO_TIMEOUT_MS = 5000;
const TOAST_TITLE_MAX_LEN = 60;

const PRIORITY_LABELS = Object.freeze({
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
});

const STATUS_LABELS = Object.freeze({
  todas: 'Todas',
  pendientes: 'Pendientes',
  completadas: 'Completadas',
});

const PRIORITY_SET = new Set(PRIORITIES);
const STATUS_FILTER_SET = new Set(STATUS_FILTERS);

const appState = {
  tasks: [],
  filters: { ...DEFAULT_FILTERS },
  editingId: null,
  editDraft: null,
  editError: null,
  undoBuffer: null,
  storageStatus: {
    mode: 'ok',
    code: null,
    message: null,
    discardedCount: 0,
  },
};

let storage = null;
let dom = null;

function resolveSafePriority(priority) {
  return PRIORITY_SET.has(priority) ? priority : DEFAULT_PRIORITY;
}

function truncateForToast(title) {
  if (typeof title !== 'string') {
    return '';
  }
  if (title.length <= TOAST_TITLE_MAX_LEN) {
    return title;
  }
  return `${title.slice(0, TOAST_TITLE_MAX_LEN - 1)}…`;
}

function announcePolite(message) {
  if (!dom || !dom.liveStatus || typeof message !== 'string') {
    return;
  }
  const normalized = message.trim();
  if (!normalized) {
    return;
  }
  if (dom.liveStatus.textContent === normalized) {
    dom.liveStatus.textContent = `${normalized}\u00A0`;
    return;
  }
  dom.liveStatus.textContent = normalized;
}

function findTaskCardById(taskId) {
  if (!dom || !dom.taskList || typeof taskId !== 'string') {
    return null;
  }
  const children = dom.taskList.children;
  for (let i = 0; i < children.length; i += 1) {
    if (children[i].dataset.taskId === taskId) {
      return children[i];
    }
  }
  return null;
}

function focusElementSafely(element) {
  if (element && typeof element.focus === 'function' && !element.hidden && !element.disabled) {
    element.focus();
    return true;
  }
  return false;
}

function setCreateValidationError(message) {
  if (!dom) {
    return;
  }
  dom.titleInput.classList.add('input--error');
  dom.titleInput.setAttribute('aria-invalid', 'true');
  dom.titleInput.setAttribute('aria-describedby', dom.titleError.id);
  dom.titleError.textContent = '';
  dom.titleError.textContent = message;
  dom.titleError.hidden = false;
}

function clearCreateValidationError() {
  if (!dom) {
    return;
  }
  dom.titleInput.classList.remove('input--error');
  dom.titleInput.removeAttribute('aria-invalid');
  dom.titleInput.removeAttribute('aria-describedby');
  dom.titleError.textContent = '';
  dom.titleError.hidden = true;
}

function syncInlineEditErrorDom(inputEl, errorEl, message) {
  if (!inputEl || !errorEl) {
    return;
  }
  if (message) {
    inputEl.classList.add('input--error');
    inputEl.setAttribute('aria-invalid', 'true');
    inputEl.setAttribute('aria-describedby', errorEl.id);
    errorEl.textContent = '';
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    inputEl.classList.remove('input--error');
    inputEl.removeAttribute('aria-invalid');
    inputEl.removeAttribute('aria-describedby');
    errorEl.textContent = '';
    errorEl.hidden = true;
  }
}

function clearUndoBuffer() {
  if (appState.undoBuffer && appState.undoBuffer.timerId !== null) {
    window.clearTimeout(appState.undoBuffer.timerId);
  }
  appState.undoBuffer = null;
}

function persistTasks() {
  if (appState.storageStatus.mode === 'corrupted') {
    return false;
  }

  const res = storage.save(appState.tasks);
  if (res.ok) {
    if (appState.storageStatus.mode !== 'ok') {
      appState.storageStatus = {
        mode: 'ok',
        code: null,
        message: null,
        discardedCount: 0,
      };
    }
    return true;
  }

  appState.storageStatus = {
    mode: 'memory-only',
    code: res.errorCode,
    message: res.message,
    discardedCount: 0,
  };
  return false;
}

function mapLoadResultToStorageStatus(loaded) {
  if (loaded.status === 'ok' || loaded.status === 'empty') {
    return {
      mode: 'ok',
      code: null,
      message: null,
      discardedCount: 0,
    };
  }

  if (loaded.status === 'corrupted' || loaded.status === 'partial') {
    return {
      mode: 'corrupted',
      code: loaded.errorCode,
      message: loaded.message,
      discardedCount: loaded.discardedCount || 0,
    };
  }

  return {
    mode: 'memory-only',
    code: loaded.errorCode,
    message: loaded.message,
    discardedCount: 0,
  };
}

function buildNoMatchSummary(filters) {
  const parts = [];
  if (filters.estado !== 'todas' && STATUS_LABELS[filters.estado]) {
    parts.push(`Estado: ${STATUS_LABELS[filters.estado]}`);
  }
  if (filters.prioridad !== 'todas' && PRIORITY_LABELS[filters.prioridad]) {
    parts.push(`Prioridad: ${PRIORITY_LABELS[filters.prioridad]}`);
  }
  const trimmedSearch = typeof filters.busqueda === 'string' ? filters.busqueda.trim() : '';
  if (trimmedSearch.length > 0) {
    parts.push(`Búsqueda: «${trimmedSearch}»`);
  }

  if (parts.length === 0) {
    return 'Ninguna tarea coincide con los filtros aplicados.';
  }
  return `No hay tareas que coincidan con ${parts.join(' · ')}.`;
}

function renderStorageBanner() {
  const { mode, code, message } = appState.storageStatus;

  if (mode === 'ok') {
    dom.storageBanner.hidden = true;
    dom.storageBanner.classList.remove('storage-banner--warning');
    dom.storageBannerTitle.textContent = '';
    dom.storageBannerMessage.textContent = '';
    dom.btnResetStorage.hidden = true;
    dom.btnRetrySave.hidden = true;
    return;
  }

  dom.storageBanner.hidden = false;

  if (mode === 'corrupted') {
    const isPartial = code === 'PARTIAL_CORRUPTION';
    dom.storageBanner.classList.toggle('storage-banner--warning', isPartial);
    dom.storageBannerTitle.textContent = isPartial
      ? 'Recuperación parcial de datos'
      : 'Datos dañados en el almacenamiento local';
    const baseMsg =
      message || 'Los datos almacenados no son válidos y no se sobrescribieron.';
    dom.storageBannerMessage.textContent = `${baseMsg} Podés seguir operando en memoria o pulsar «Restablecer almacenamiento» para reparar y guardar tus tareas actuales.`;
    dom.btnResetStorage.hidden = false;
    dom.btnRetrySave.hidden = true;
    return;
  }

  const isQuota = code === 'QUOTA_EXCEEDED';
  dom.storageBanner.classList.add('storage-banner--warning');
  dom.storageBannerTitle.textContent = isQuota
    ? 'Cuota de almacenamiento agotada (modo en memoria)'
    : 'Almacenamiento local no disponible (modo en memoria)';
  const baseMessage =
    message || 'No se pudieron persistir los cambios en localStorage. Permanecen solo en memoria.';
  dom.storageBannerMessage.textContent = isQuota
    ? `${baseMessage} Liberá espacio en el navegador o eliminá algunas tareas y pulsá «Reintentar guardado».`
    : baseMessage;
  dom.btnRetrySave.hidden = false;
  dom.btnResetStorage.hidden = true;
}

function renderUndoBar() {
  if (!appState.undoBuffer || !appState.undoBuffer.task) {
    dom.undoToast.hidden = true;
    dom.undoToastMessage.textContent = '';
    return;
  }

  const titlePreview = truncateForToast(appState.undoBuffer.task.titulo);
  dom.undoToastMessage.textContent = `Tarea eliminada: «${titlePreview}»`;
  dom.undoToast.hidden = false;
}

function renderFilterControls() {
  for (let i = 0; i < dom.statusButtons.length; i += 1) {
    const btn = dom.statusButtons[i];
    const isActive = btn.dataset.filterStatus === appState.filters.estado;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    btn.classList.toggle('segmented-control__btn--active', isActive);
  }

  if (dom.filterPriority.value !== appState.filters.prioridad) {
    dom.filterPriority.value = appState.filters.prioridad;
  }

  if (dom.filterSearch.value !== appState.filters.busqueda) {
    dom.filterSearch.value = appState.filters.busqueda;
  }

  dom.btnClearFilters.disabled = !hasActiveFilters(appState.filters);
}

function buildEditTaskCardContent(task, safePriority) {
  const form = document.createElement('form');
  form.className = 'task-edit-form';
  form.noValidate = true;

  const fields = document.createElement('div');
  fields.className = 'task-edit-fields';

  const titleLabel = document.createElement('label');
  titleLabel.className = 'sr-only';
  titleLabel.setAttribute('for', 'task-edit-title');
  titleLabel.textContent = 'Editar título de la tarea';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.id = 'task-edit-title';
  titleInput.name = 'titulo';
  titleInput.className = 'input task-edit-input';
  titleInput.autocomplete = 'off';
  titleInput.setAttribute('aria-required', 'true');
  titleInput.value = appState.editDraft ? appState.editDraft.titulo : task.titulo;

  const priorityLabel = document.createElement('label');
  priorityLabel.className = 'sr-only';
  priorityLabel.setAttribute('for', 'task-edit-priority');
  priorityLabel.textContent = 'Editar prioridad de la tarea';

  const prioritySelect = document.createElement('select');
  prioritySelect.id = 'task-edit-priority';
  prioritySelect.name = 'prioridad';
  prioritySelect.className = 'select task-edit-select';

  const selectedPriority = appState.editDraft
    ? resolveSafePriority(appState.editDraft.prioridad)
    : safePriority;

  for (let i = 0; i < PRIORITIES.length; i += 1) {
    const p = PRIORITIES[i];
    const option = document.createElement('option');
    option.value = p;
    option.textContent = PRIORITY_LABELS[p];
    if (p === selectedPriority) {
      option.selected = true;
    }
    prioritySelect.appendChild(option);
  }

  fields.append(titleLabel, titleInput, priorityLabel, prioritySelect);

  const errorEl = document.createElement('p');
  errorEl.id = 'task-edit-error';
  errorEl.className = 'field-error';
  errorEl.setAttribute('role', 'alert');
  errorEl.hidden = true;

  syncInlineEditErrorDom(titleInput, errorEl, appState.editError);

  const actions = document.createElement('div');
  actions.className = 'task-edit-actions';

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn--primary task-btn-save';
  saveBtn.textContent = 'Guardar';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn--secondary task-btn-cancel';
  cancelBtn.dataset.action = 'cancel-edit';
  cancelBtn.textContent = 'Cancelar';

  actions.append(saveBtn, cancelBtn);
  form.append(fields, errorEl, actions);

  return form;
}

function buildReadTaskCardContent(task, safePriority) {
  const row = document.createElement('div');
  row.className = 'task-row';

  const main = document.createElement('div');
  main.className = 'task-main';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.dataset.action = 'toggle';
  checkbox.checked = Boolean(task.completada);
  checkbox.setAttribute(
    'aria-label',
    task.completada
      ? `Marcar como pendiente: ${task.titulo}`
      : `Marcar como completada: ${task.titulo}`,
  );

  const body = document.createElement('div');
  body.className = 'task-body';

  const titleEl = document.createElement('p');
  titleEl.className = 'task-title';
  titleEl.textContent = task.titulo;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const badge = document.createElement('span');
  badge.className = `priority-badge priority-badge--${safePriority}`;
  badge.textContent = PRIORITY_LABELS[safePriority];
  meta.appendChild(badge);

  if (task.completada) {
    const statusTag = document.createElement('span');
    statusTag.className = 'task-status-tag';
    statusTag.textContent = 'Completada';
    meta.appendChild(statusTag);
  }

  body.append(titleEl, meta);
  main.append(checkbox, body);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn--ghost task-btn-edit';
  editBtn.dataset.action = 'edit';
  editBtn.setAttribute('aria-label', `Editar tarea: ${task.titulo}`);
  editBtn.textContent = 'Editar';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn--danger-ghost task-btn-delete';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.setAttribute('aria-label', `Eliminar tarea: ${task.titulo}`);
  deleteBtn.textContent = 'Eliminar';

  actions.append(editBtn, deleteBtn);
  row.append(main, actions);

  return row;
}

function renderTaskCard(task) {
  const safePriority = resolveSafePriority(task.prioridad);
  const li = document.createElement('li');
  li.className = `task-card task-card--${safePriority}`;
  li.dataset.taskId = task.id;

  if (task.completada) {
    li.classList.add('task-card--completed');
  }

  if (appState.editingId === task.id) {
    li.classList.add('task-card--editing');
    li.appendChild(buildEditTaskCardContent(task, safePriority));
  } else {
    li.appendChild(buildReadTaskCardContent(task, safePriority));
  }

  return li;
}

function renderAll() {
  const visibleTasks = filterTasks(appState.tasks, appState.filters);
  const counters = computeCounters(appState.tasks, visibleTasks);

  dom.counterTotal.textContent = String(counters.total);
  dom.counterPending.textContent = String(counters.pendientes);
  dom.counterCompleted.textContent = String(counters.completadas);
  dom.counterShowing.textContent = `Mostrando ${counters.mostrando} de ${counters.total}`;

  renderFilterControls();
  renderStorageBanner();
  renderUndoBar();

  if (counters.total === 0) {
    dom.taskList.replaceChildren();
    dom.taskList.hidden = true;
    dom.emptyInitial.hidden = false;
    dom.emptyNoMatch.hidden = true;
    return visibleTasks;
  }

  if (visibleTasks.length === 0) {
    dom.taskList.replaceChildren();
    dom.taskList.hidden = true;
    dom.emptyInitial.hidden = true;
    dom.emptyNoMatch.hidden = false;
    dom.emptyNoMatchDetail.textContent = buildNoMatchSummary(appState.filters);
    return visibleTasks;
  }

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < visibleTasks.length; i += 1) {
    fragment.appendChild(renderTaskCard(visibleTasks[i]));
  }
  dom.taskList.replaceChildren(fragment);
  dom.taskList.hidden = false;
  dom.emptyInitial.hidden = true;
  dom.emptyNoMatch.hidden = true;

  return visibleTasks;
}

function closeEditingState() {
  appState.editingId = null;
  appState.editDraft = null;
  appState.editError = null;
}

function ensureEditingVisible(visibleTasks) {
  if (appState.editingId === null) {
    return;
  }
  const stillVisible = visibleTasks.some((t) => t.id === appState.editingId);
  if (!stillVisible) {
    closeEditingState();
  }
}

function focusAfterListChange(nextVisibleTasks, preferredIndex, fallbackToEmptyCreate = false) {
  if (appState.tasks.length === 0 && fallbackToEmptyCreate) {
    focusElementSafely(dom.titleInput);
    return;
  }

  if (nextVisibleTasks.length === 0) {
    if (!focusElementSafely(dom.btnEmptyClearFilters)) {
      focusElementSafely(dom.titleInput);
    }
    return;
  }

  const clampedIndex = Math.max(0, Math.min(preferredIndex, nextVisibleTasks.length - 1));
  const targetTask = nextVisibleTasks[clampedIndex];
  const card = findTaskCardById(targetTask.id);
  const focusTarget = card
    ? card.querySelector('.task-checkbox, .task-edit-input, button')
    : null;

  if (!focusElementSafely(focusTarget)) {
    focusElementSafely(dom.titleInput);
  }
}

function handleCreateSubmit(event) {
  event.preventDefault();

  const rawTitle = dom.titleInput.value;
  const rawPriority = dom.prioritySelect.value;

  const result = createTask(appState.tasks, {
    titulo: rawTitle,
    prioridad: rawPriority,
  });

  if (!result.ok) {
    setCreateValidationError(result.message);
    focusElementSafely(dom.titleInput);
    return;
  }

  clearCreateValidationError();
  appState.tasks = result.tasks;
  persistTasks();

  dom.titleInput.value = '';
  dom.prioritySelect.value = DEFAULT_PRIORITY;

  const visibleTasks = renderAll();
  const isVisible = visibleTasks.some((t) => t.id === result.task.id);

  focusElementSafely(dom.titleInput);
  announcePolite(
    isVisible
      ? `Tarea creada: ${result.task.titulo}. Total: ${appState.tasks.length}.`
      : `Tarea creada: ${result.task.titulo}. Quedó oculta por los filtros activos.`,
  );
}

function handleCreateTitleInput() {
  if (dom.titleError.hidden) {
    return;
  }
  const check = validateTitle(dom.titleInput.value);
  if (check.ok) {
    clearCreateValidationError();
  } else if (dom.titleError.textContent !== check.message) {
    setCreateValidationError(check.message);
  }
}

function handleStatusFilterClick(event) {
  const btn = event.currentTarget;
  const nextStatus = btn.dataset.filterStatus;
  if (!STATUS_FILTER_SET.has(nextStatus) || appState.filters.estado === nextStatus) {
    return;
  }

  appState.filters.estado = nextStatus;
  const candidateVisible = filterTasks(appState.tasks, appState.filters);
  ensureEditingVisible(candidateVisible);
  const visibleTasks = renderAll();
  announcePolite(
    `Filtro de estado: ${STATUS_LABELS[nextStatus]}. Mostrando ${visibleTasks.length} de ${appState.tasks.length}.`,
  );
}

function handlePriorityFilterChange() {
  const nextPriority = dom.filterPriority.value;
  appState.filters.prioridad = nextPriority;
  const candidateVisible = filterTasks(appState.tasks, appState.filters);
  ensureEditingVisible(candidateVisible);
  const visibleTasks = renderAll();
  const label = nextPriority === 'todas' ? 'Todas' : PRIORITY_LABELS[nextPriority] || nextPriority;
  announcePolite(
    `Filtro de prioridad: ${label}. Mostrando ${visibleTasks.length} de ${appState.tasks.length}.`,
  );
}

function handleSearchFilterInput() {
  appState.filters.busqueda = dom.filterSearch.value;
  const candidateVisible = filterTasks(appState.tasks, appState.filters);
  ensureEditingVisible(candidateVisible);
  renderAll();
}

function handleClearFilters() {
  appState.filters = { ...DEFAULT_FILTERS };
  const visibleTasks = renderAll();

  if (visibleTasks.length > 0) {
    focusElementSafely(dom.taskList);
  } else {
    focusElementSafely(dom.titleInput);
  }

  announcePolite(
    `Filtros limpiados. Mostrando ${visibleTasks.length} de ${appState.tasks.length} tareas.`,
  );
}

function startEditingTask(taskId) {
  const target = appState.tasks.find((t) => t.id === taskId);
  if (!target) {
    return;
  }

  appState.editingId = target.id;
  appState.editDraft = {
    titulo: target.titulo,
    prioridad: target.prioridad,
  };
  appState.editError = null;

  renderAll();

  const editInput = document.getElementById('task-edit-title');
  if (focusElementSafely(editInput)) {
    const len = editInput.value.length;
    editInput.setSelectionRange(len, len);
  }
}

function cancelEditingTask(taskId) {
  if (appState.editingId !== taskId) {
    return;
  }

  closeEditingState();
  renderAll();

  const card = findTaskCardById(taskId);
  const editBtn = card ? card.querySelector('.task-btn-edit') : null;
  if (!focusElementSafely(editBtn)) {
    focusElementSafely(dom.titleInput);
  }
  announcePolite('Edición cancelada.');
}

function saveEditingTask(taskId) {
  if (appState.editingId !== taskId) {
    return;
  }

  const editInput = document.getElementById('task-edit-title');
  const editPriority = document.getElementById('task-edit-priority');
  const editErrorEl = document.getElementById('task-edit-error');

  const rawTitle = editInput ? editInput.value : appState.editDraft?.titulo ?? '';
  const rawPriority = editPriority
    ? editPriority.value
    : appState.editDraft?.prioridad ?? DEFAULT_PRIORITY;

  appState.editDraft = {
    titulo: rawTitle,
    prioridad: rawPriority,
  };

  const prevVisible = filterTasks(appState.tasks, appState.filters);
  const prevIndex = prevVisible.findIndex((t) => t.id === taskId);

  const result = updateTask(appState.tasks, taskId, {
    titulo: rawTitle,
    prioridad: rawPriority,
  });

  if (!result.ok) {
    appState.editError = result.message;
    syncInlineEditErrorDom(editInput, editErrorEl, result.message);
    focusElementSafely(editInput);
    return;
  }

  appState.tasks = result.tasks;
  closeEditingState();
  persistTasks();

  const nextVisible = renderAll();
  const updatedCard = findTaskCardById(taskId);

  if (updatedCard) {
    const editBtn = updatedCard.querySelector('.task-btn-edit');
    if (!focusElementSafely(editBtn)) {
      focusElementSafely(dom.titleInput);
    }
    announcePolite(`Tarea actualizada: ${result.task.titulo}.`);
  } else {
    focusAfterListChange(nextVisible, Math.max(0, prevIndex));
    announcePolite(
      `Tarea actualizada: ${result.task.titulo}. Quedó oculta por los filtros activos.`,
    );
  }
}

function handleToggleTask(taskId) {
  const prevVisible = filterTasks(appState.tasks, appState.filters);
  const prevIndex = prevVisible.findIndex((t) => t.id === taskId);

  const result = toggleTask(appState.tasks, taskId);
  if (!result.ok) {
    return;
  }

  appState.tasks = result.tasks;
  persistTasks();

  const nextVisible = renderAll();
  const updatedCard = findTaskCardById(taskId);

  if (updatedCard) {
    const checkbox = updatedCard.querySelector('.task-checkbox');
    focusElementSafely(checkbox);
  } else {
    focusAfterListChange(nextVisible, Math.max(0, prevIndex));
  }

  announcePolite(
    result.task.completada
      ? `Tarea marcada como completada: ${result.task.titulo}.`
      : `Tarea reactivada como pendiente: ${result.task.titulo}.`,
  );
}

function handleDeleteTask(taskId) {
  const prevVisible = filterTasks(appState.tasks, appState.filters);
  const prevIndex = prevVisible.findIndex((t) => t.id === taskId);

  const result = deleteTask(appState.tasks, taskId);
  if (!result.ok) {
    return;
  }

  if (appState.editingId === taskId) {
    closeEditingState();
  }

  appState.tasks = result.tasks;
  persistTasks();

  clearUndoBuffer();
  const timerId = window.setTimeout(() => {
    const activeEl = document.activeElement;
    if (activeEl && dom.undoToast.contains(activeEl)) {
      focusAfterListChange(filterTasks(appState.tasks, appState.filters), 0, true);
    }
    appState.undoBuffer = null;
    renderUndoBar();
  }, UNDO_TIMEOUT_MS);

  appState.undoBuffer = {
    task: result.removed,
    index: result.removedIndex,
    timerId,
  };

  const nextVisible = renderAll();
  focusAfterListChange(nextVisible, Math.max(0, prevIndex), true);
  announcePolite('Tarea eliminada. Podés deshacer durante 5 segundos.');
}

function handleUndoDelete() {
  if (!appState.undoBuffer || !appState.undoBuffer.task) {
    return;
  }

  const { task, index } = appState.undoBuffer;
  clearUndoBuffer();

  const result = restoreTask(appState.tasks, task, index);
  if (result.ok && result.restored) {
    appState.tasks = result.tasks;
    persistTasks();
    renderAll();

    const restoredCard = findTaskCardById(result.task.id);
    const focusTarget = restoredCard
      ? restoredCard.querySelector('.task-checkbox')
      : dom.taskList.hidden
        ? dom.titleInput
        : dom.taskList;
    focusElementSafely(focusTarget);

    announcePolite(`Tarea restaurada: ${result.task.titulo}.`);
    return;
  }

  renderUndoBar();
}

function handleResetStorage() {
  const res = storage.reset(appState.tasks);
  if (res.ok) {
    appState.storageStatus = {
      mode: 'ok',
      code: null,
      message: null,
      discardedCount: 0,
    };
    renderStorageBanner();
    focusElementSafely(dom.titleInput);
    announcePolite('Almacenamiento restablecido correctamente.');
    return;
  }

  appState.storageStatus = {
    mode: 'memory-only',
    code: res.errorCode,
    message: res.message,
    discardedCount: 0,
  };
  renderStorageBanner();
  if (!focusElementSafely(dom.btnResetStorage)) {
    focusElementSafely(dom.btnRetrySave);
  }
  announcePolite(res.message || 'No se pudo restablecer el almacenamiento.');
}

function handleRetrySave() {
  const res = storage.save(appState.tasks);
  if (res.ok) {
    appState.storageStatus = {
      mode: 'ok',
      code: null,
      message: null,
      discardedCount: 0,
    };
    renderStorageBanner();
    focusElementSafely(dom.titleInput);
    announcePolite('Cambios guardados correctamente en el almacenamiento local.');
    return;
  }

  appState.storageStatus = {
    mode: 'memory-only',
    code: res.errorCode,
    message: res.message,
    discardedCount: 0,
  };
  renderStorageBanner();
  focusElementSafely(dom.btnRetrySave);
  announcePolite(res.message || 'No se pudieron guardar los cambios en localStorage.');
}

function handleTaskListClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest('button[data-action]');
  if (!button || !dom.taskList.contains(button)) {
    return;
  }

  const card = button.closest('li[data-task-id]');
  if (!card) {
    return;
  }
  const taskId = card.dataset.taskId;
  const action = button.dataset.action;

  if (action === 'edit') {
    startEditingTask(taskId);
  } else if (action === 'delete') {
    handleDeleteTask(taskId);
  } else if (action === 'cancel-edit') {
    cancelEditingTask(taskId);
  }
}

function handleTaskListChange(event) {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }
  const card = target.closest('li[data-task-id]');
  if (!card || !dom.taskList.contains(card)) {
    return;
  }

  if (target.matches('input.task-checkbox[data-action="toggle"]')) {
    handleToggleTask(card.dataset.taskId);
    return;
  }

  if (target.id === 'task-edit-priority' && appState.editDraft) {
    appState.editDraft.prioridad = target.value;
  }
}

function handleTaskListInput(event) {
  const target = event.target;
  if (target.id !== 'task-edit-title' || !appState.editDraft) {
    return;
  }

  appState.editDraft.titulo = target.value;
  if (appState.editError !== null) {
    const check = validateTitle(target.value);
    if (check.ok) {
      appState.editError = null;
      const errorEl = document.getElementById('task-edit-error');
      syncInlineEditErrorDom(target, errorEl, null);
    } else if (appState.editError !== check.message) {
      appState.editError = check.message;
      const errorEl = document.getElementById('task-edit-error');
      syncInlineEditErrorDom(target, errorEl, check.message);
    }
  }
}

function handleTaskListSubmit(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const form = event.target.closest('form.task-edit-form');
  if (!form || !dom.taskList.contains(form)) {
    return;
  }
  event.preventDefault();

  const card = form.closest('li[data-task-id]');
  if (!card) {
    return;
  }
  saveEditingTask(card.dataset.taskId);
}

function handleTaskListKeydown(event) {
  if (event.key !== 'Escape' || appState.editingId === null || !(event.target instanceof Element)) {
    return;
  }

  const form = event.target.closest('form.task-edit-form');
  if (!form || !dom.taskList.contains(form)) {
    return;
  }

  event.preventDefault();
  cancelEditingTask(appState.editingId);
}

function handleExternalStorageChange(event) {
  if (!event || (event.key !== null && event.key !== storage.key)) {
    return;
  }

  const activeEl = document.activeElement;
  const activeEditForm =
    activeEl instanceof Element ? activeEl.closest('form.task-edit-form') : null;
  const wasInEditForm = Boolean(activeEditForm && dom.taskList.contains(activeEditForm));
  const wasInEditTitle = wasInEditForm && activeEl.id === 'task-edit-title';
  const wasInEditPriority = wasInEditForm && activeEl.id === 'task-edit-priority';
  const wasInEditSave = wasInEditForm && activeEl.classList.contains('task-btn-save');
  const wasInEditCancel = wasInEditForm && activeEl.classList.contains('task-btn-cancel');
  const selectionStart = wasInEditTitle ? activeEl.selectionStart : null;
  const selectionEnd = wasInEditTitle ? activeEl.selectionEnd : null;
  const hadUndoBuffer = Boolean(appState.undoBuffer);
  const wasInUndoToast = Boolean(activeEl && dom.undoToast.contains(activeEl));

  const prevEditingId = appState.editingId;
  const prevVisible =
    prevEditingId !== null ? filterTasks(appState.tasks, appState.filters) : [];
  const prevEditingIndex =
    prevEditingId !== null ? prevVisible.findIndex((t) => t.id === prevEditingId) : 0;

  const loaded = storage.load();
  appState.tasks = loaded.tasks;
  appState.storageStatus = mapLoadResultToStorageStatus(loaded);

  clearUndoBuffer();

  const nextVisible = filterTasks(appState.tasks, appState.filters);
  let editCloseReason = null;

  if (appState.editingId !== null) {
    const stillExists = appState.tasks.some((t) => t.id === appState.editingId);
    ensureEditingVisible(nextVisible);
    if (appState.editingId === null) {
      editCloseReason = stillExists ? 'filtered' : 'deleted';
    }
  }

  const renderedVisible = renderAll();

  if (editCloseReason !== null) {
    if (wasInEditForm) {
      focusAfterListChange(renderedVisible, Math.max(0, prevEditingIndex), true);
    } else if (hadUndoBuffer && wasInUndoToast) {
      focusAfterListChange(renderedVisible, 0, true);
    }
    announcePolite(
      editCloseReason === 'deleted'
        ? 'La tarea que estabas editando fue eliminada en otra pestaña.'
        : 'La tarea que estabas editando dejó de ser visible con los filtros activos tras un cambio en otra pestaña. Se cerró la edición.',
    );
    return;
  }

  if (wasInEditTitle) {
    const nextEditInput = document.getElementById('task-edit-title');
    if (focusElementSafely(nextEditInput) && selectionStart !== null && selectionEnd !== null) {
      const maxPos = nextEditInput.value.length;
      nextEditInput.setSelectionRange(
        Math.min(selectionStart, maxPos),
        Math.min(selectionEnd, maxPos),
      );
    }
  } else if (wasInEditPriority) {
    const nextEditPriority = document.getElementById('task-edit-priority');
    focusElementSafely(nextEditPriority);
  } else if (wasInEditSave) {
    const editingCard = findTaskCardById(appState.editingId);
    const nextSaveBtn = editingCard ? editingCard.querySelector('.task-btn-save') : null;
    if (!focusElementSafely(nextSaveBtn)) {
      focusElementSafely(dom.titleInput);
    }
  } else if (wasInEditCancel) {
    const editingCard = findTaskCardById(appState.editingId);
    const nextCancelBtn = editingCard ? editingCard.querySelector('.task-btn-cancel') : null;
    if (!focusElementSafely(nextCancelBtn)) {
      focusElementSafely(dom.titleInput);
    }
  } else if (hadUndoBuffer && wasInUndoToast) {
    focusAfterListChange(renderedVisible, 0, true);
  }

  announcePolite('Lista sincronizada con otra pestaña.');
}

function queryDomElements() {
  return {
    storageBanner: document.getElementById('storage-banner'),
    storageBannerTitle: document.getElementById('storage-banner-title'),
    storageBannerMessage: document.getElementById('storage-banner-message'),
    btnResetStorage: document.getElementById('btn-reset-storage'),
    btnRetrySave: document.getElementById('btn-retry-save'),

    taskForm: document.getElementById('task-form'),
    titleInput: document.getElementById('task-title'),
    prioritySelect: document.getElementById('task-priority'),
    titleError: document.getElementById('task-title-error'),

    counterTotal: document.getElementById('counter-total'),
    counterPending: document.getElementById('counter-pending'),
    counterCompleted: document.getElementById('counter-completed'),
    counterShowing: document.getElementById('counter-showing'),

    statusButtons: Array.from(document.querySelectorAll('button[data-filter-status]')),
    filterPriority: document.getElementById('filter-priority'),
    filterSearch: document.getElementById('filter-search'),
    btnClearFilters: document.getElementById('btn-clear-filters'),

    taskList: document.getElementById('task-list'),
    emptyInitial: document.getElementById('empty-initial'),
    emptyNoMatch: document.getElementById('empty-no-match'),
    emptyNoMatchDetail: document.getElementById('empty-no-match-detail'),
    btnEmptyClearFilters: document.getElementById('btn-empty-clear-filters'),

    undoToast: document.getElementById('undo-toast'),
    undoToastMessage: document.getElementById('undo-toast-message'),
    btnUndoDelete: document.getElementById('btn-undo-delete'),

    liveStatus: document.getElementById('live-status'),
  };
}

function initApp() {
  dom = queryDomElements();
  storage = createTaskStorage();

  const initialLoad = storage.load();
  appState.tasks = initialLoad.tasks;
  appState.storageStatus = mapLoadResultToStorageStatus(initialLoad);
  appState.filters = { ...DEFAULT_FILTERS };

  dom.prioritySelect.value = DEFAULT_PRIORITY;

  dom.taskForm.addEventListener('submit', handleCreateSubmit);
  dom.titleInput.addEventListener('input', handleCreateTitleInput);

  for (let i = 0; i < dom.statusButtons.length; i += 1) {
    dom.statusButtons[i].addEventListener('click', handleStatusFilterClick);
  }
  dom.filterPriority.addEventListener('change', handlePriorityFilterChange);
  dom.filterSearch.addEventListener('input', handleSearchFilterInput);
  dom.btnClearFilters.addEventListener('click', handleClearFilters);
  dom.btnEmptyClearFilters.addEventListener('click', handleClearFilters);

  dom.btnResetStorage.addEventListener('click', handleResetStorage);
  dom.btnRetrySave.addEventListener('click', handleRetrySave);
  dom.btnUndoDelete.addEventListener('click', handleUndoDelete);

  dom.taskList.addEventListener('click', handleTaskListClick);
  dom.taskList.addEventListener('change', handleTaskListChange);
  dom.taskList.addEventListener('input', handleTaskListInput);
  dom.taskList.addEventListener('submit', handleTaskListSubmit);
  dom.taskList.addEventListener('keydown', handleTaskListKeydown);

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', handleExternalStorageChange);
  }

  renderAll();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
