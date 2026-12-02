export const STORAGE_KEY = "flow.tasks.v1";
export const MAX_TITLE_LENGTH = 160;

export function normalizeTitle(value) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, MAX_TITLE_LENGTH);
}

export function createTask(tasks, title, id) {
  const clean = normalizeTitle(title);
  if (!clean || typeof id !== "string" || !id || tasks.some(task => task.id === id)) return tasks;
  return [...tasks, { id, title: clean, completed: false }];
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function renameTask(tasks, id, title) {
  const clean = normalizeTitle(title);
  if (!clean) return tasks;
  return tasks.map(task => task.id === id ? { ...task, title: clean } : task);
}

export function deleteTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}

export function filterTasks(tasks, filter) {
  if (filter === "active") return tasks.filter(task => !task.completed);
  if (filter === "completed") return tasks.filter(task => task.completed);
  return tasks;
}

export function summarize(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed,
    percent: tasks.length ? Math.round(completed / tasks.length * 100) : 0 };
}

export function deserializeTasks(raw) {
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new TypeError("Invalid stored tasks");
  const ids = new Set();
  return parsed.map(task => {
    if (!task || typeof task.id !== "string" || !task.id || ids.has(task.id) ||
        typeof task.title !== "string" || !normalizeTitle(task.title) ||
        typeof task.completed !== "boolean") throw new TypeError("Invalid task");
    ids.add(task.id);
    return { id: task.id, title: normalizeTitle(task.title), completed: task.completed };
  });
}
