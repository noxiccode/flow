import { STORAGE_KEY, MAX_TITLE_LENGTH, normalizeTitle, createTask, toggleTask, renameTask,
  deleteTask, filterTasks, summarize, deserializeTasks } from "./tasks.mjs";

const $ = id => document.getElementById(id);
const form = $("add-form");
const input = $("task-input");
const list = $("task-list");
const filters = [...document.querySelectorAll(".filter")];
const warning = $("storage-warning");
let tasks = [];
let filter = "all";
let editingId = null;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const ease = "cubic-bezier(.2,.8,.2,1)";
const number = value => String(value).padStart(2, "0");

function animate(node, frames, options) {
  if (!node || reduceMotion.matches || typeof node.animate !== "function") return null;
  return node.animate(frames, options);
}

function snapshotRows() {
  return new Map([...list.children].map(row => [row.dataset.id, row.getBoundingClientRect()]));
}

// The task state is updated immediately. This inert, temporary visual copy
// provides an exit animation without postponing persistence or focus.
function animateExit(row) {
  if (reduceMotion.matches || typeof row.animate !== "function") return;
  const rect = row.getBoundingClientRect();
  const ghost = row.cloneNode(true);
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  for (const element of ghost.querySelectorAll("[id]")) element.removeAttribute("id");
  Object.assign(ghost.style, {
    position: "fixed", left: rect.left + "px", top: rect.top + "px",
    width: rect.width + "px", height: rect.height + "px", margin: "0",
    pointerEvents: "none", zIndex: "2", background: "var(--paper)"
  });
  document.body.append(ghost);
  const animation = animate(ghost, [{ opacity: 1, transform: "translateX(0)" },
    { opacity: 0, transform: "translateX(12px)" }], { duration: 200, easing: ease });
  if (animation) animation.finished.then(() => ghost.remove(), () => ghost.remove());
  else ghost.remove();
}

function warn(message) {
  warning.textContent = message;
  warning.hidden = false;
}

try {
  tasks = deserializeTasks(localStorage.getItem(STORAGE_KEY));
} catch {
  warn("Не удалось загрузить сохранённые задачи. Новый список будет сохранён при следующем изменении, если хранилище доступно.");
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    warning.hidden = true;
  } catch {
    warn("Не удалось сохранить задачи. Изменения доступны до закрытия или обновления страницы.");
  }
}

function announce(message) { $("announcement").textContent = message; }

function makeIcon(path) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const element = document.createElementNS(ns, "path");
  element.setAttribute("d", path);
  svg.append(element);
  return svg;
}

function actionButton(kind, label, icon) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "task-action " + kind;
  button.dataset.action = kind;
  button.setAttribute("aria-label", label);
  button.title = label;
  button.append(makeIcon(icon));
  return button;
}

function updateSummary(stats) {
  $("remaining").textContent = number(stats.active);
  $("progress-text").textContent = stats.completed + " из " + stats.total;
  $("progress").setAttribute("aria-valuenow", String(stats.percent));
  $("progress").setAttribute("aria-valuetext", stats.total ? stats.completed + " из " + stats.total + " выполнено" : "Нет задач");
  $("progress-fill").style.transform = "scaleX(" + stats.percent / 100 + ")";
  $("all-count").textContent = number(stats.total);
}

function render({ enterId = null, previous = null, filterChange = false } = {}) {
  updateSummary(summarize(tasks));
  for (const button of filters) {
    const active = button.dataset.filter === filter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  const visible = filterTasks(tasks, filter);
  list.replaceChildren();
  visible.forEach((task, index) => {
    const row = document.createElement("li");
    row.className = "task-row" + (task.completed ? " completed" : "");
    row.dataset.id = task.id;
    const rowNum = document.createElement("span");
    rowNum.className = "row-num";
    rowNum.setAttribute("aria-hidden", "true");
    rowNum.textContent = number(index + 1);
    row.append(rowNum);
    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "task-check";
    check.id = "task-check-" + index;
    check.checked = task.completed;
    check.setAttribute("aria-label", "Выполнено: " + task.title);
    row.append(check);
    if (editingId === task.id) {
      const edit = document.createElement("form");
      edit.className = "edit-form";
      const field = document.createElement("input");
      field.className = "edit-input";
      field.value = task.title;
      field.required = true;
      field.maxLength = MAX_TITLE_LENGTH;
      field.setAttribute("aria-label", "Редактировать задачу");
      const save = document.createElement("button");
      save.type = "submit";
      save.textContent = "Сохранить";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.dataset.action = "cancel";
      cancel.textContent = "Отмена";
      edit.append(field, save, cancel);
      row.append(edit);
    } else {
      const label = document.createElement("label");
      label.htmlFor = check.id;
      label.className = "task-title";
      label.textContent = task.title;
      const actions = document.createElement("div");
      actions.className = "task-actions";
      actions.append(
        actionButton("edit", "Редактировать: " + task.title, "M14 5l5 5M4 20l5-1L21 7l-4-4L5 15z"),
        actionButton("delete", "Удалить: " + task.title, "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5")
      );
      row.append(label, actions);
    }
    list.append(row);
  });
  $("empty").hidden = visible.length > 0;
  const emptyCopy = {
    all: ["Пока нет задач", "Добавьте первую задачу выше."],
    active: ["Нет активных задач", "Добавьте новую задачу или верните выполненную в список."],
    completed: ["Нет выполненных задач", "Отметьте задачу, когда закончите."]
  };
  $("empty-title").textContent = emptyCopy[filter][0];
  $("empty-detail").textContent = emptyCopy[filter][1];
  for (const row of list.children) {
    if (row.dataset.id === enterId || filterChange) {
      animate(row, [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: filterChange ? 180 : 280, easing: ease });
    } else if (previous?.has(row.dataset.id)) {
      const dy = previous.get(row.dataset.id).top - row.getBoundingClientRect().top;
      if (Math.abs(dy) > 1) animate(row, [{ transform: "translateY(" + dy + "px)" }, { transform: "translateY(0)" }], { duration: 240, easing: ease });
    }
  }
}

function findRow(id) { return [...list.children].find(row => row.dataset.id === id); }
function focusTask(id, selector) { (findRow(id)?.querySelector(selector) || input).focus(); }
function update(next, message, motion) { tasks = next; persist(); render(motion); announce(message); }
function newId() { return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2); }

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = normalizeTitle(input.value);
  if (!title) {
    $("form-error").textContent = "Введите название задачи.";
    $("form-error").hidden = false;
    input.focus();
    return;
  }
  $("form-error").hidden = true;
  input.value = "";
  editingId = null;
  if (filter === "completed") filter = "all";
  const id = newId();
  update(createTask(tasks, title, id), "Задача добавлена", { enterId: id });
  input.focus();
});
input.addEventListener("input", () => { $("form-error").hidden = true; });
for (const button of filters) {
  button.addEventListener("click", () => {
    if (filter === button.dataset.filter) return;
    filter = button.dataset.filter; editingId = null; render({ filterChange: true });
  });
}

list.addEventListener("change", event => {
  if (!event.target.matches(".task-check")) return;
  const row = event.target.closest(".task-row");
  const id = row.dataset.id;
  const checked = event.target.checked;
  const next = toggleTask(tasks, id);
  const message = checked ? "Задача выполнена" : "Задача снова активна";
  if (filter === "all" && editingId === null) {
    tasks = next; persist();
    row.classList.toggle("completed", checked);
    const stats = summarize(tasks);
    updateSummary(stats);
    announce(message);
    return;
  }
  const previous = snapshotRows();
  const nextId = row.nextElementSibling?.dataset.id || row.previousElementSibling?.dataset.id;
  if (filter !== "all") animateExit(row);
  editingId = null;
  update(next, message, { previous });
  focusTask(filter === "all" ? id : nextId, ".task-check");
});

list.addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const row = button.closest(".task-row");
  const id = row.dataset.id;
  if (button.dataset.action === "delete") {
    const nextId = row.nextElementSibling?.dataset.id || row.previousElementSibling?.dataset.id;
    const previous = snapshotRows();
    animateExit(row);
    editingId = null;
    update(deleteTask(tasks, id), "Задача удалена", { previous });
    focusTask(nextId, ".task-check");
  } else if (button.dataset.action === "edit") {
    editingId = id;
    render();
    const field = findRow(id)?.querySelector(".edit-input");
    field?.focus();
    field?.select();
  } else if (button.dataset.action === "cancel") {
    editingId = null; render(); focusTask(id, ".edit");
  }
});

list.addEventListener("submit", event => {
  if (!event.target.matches(".edit-form")) return;
  event.preventDefault();
  const field = event.target.querySelector(".edit-input");
  if (!normalizeTitle(field.value)) {
    field.setCustomValidity("Введите название задачи");
    field.reportValidity();
    return;
  }
  const id = event.target.closest(".task-row").dataset.id;
  editingId = null;
  update(renameTask(tasks, id, field.value), "Задача изменена");
  focusTask(id, ".edit");
});
list.addEventListener("input", event => {
  if (event.target.matches(".edit-input")) event.target.setCustomValidity("");
});
list.addEventListener("keydown", event => {
  if (event.key === "Escape" && event.target.matches(".edit-input")) {
    const id = editingId;
    editingId = null;
    render();
    focusTask(id, ".edit");
  }
});
render();
