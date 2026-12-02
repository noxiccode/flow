import { test } from "node:test";
import assert from "node:assert/strict";
import { createTask, toggleTask, renameTask, deleteTask, filterTasks, summarize,
  deserializeTasks, normalizeTitle } from "../tasks.mjs";

const seed = () => createTask([], "  Подготовить проект  ", "a");
test("creates a trimmed task without mutating the input", () => {
  const original = [];
  assert.deepEqual(createTask(original, "  Test ", "1"), [{ id: "1", title: "Test", completed: false }]);
  assert.deepEqual(original, []);
});
test("rejects empty names and duplicate IDs", () => {
  const tasks = seed();
  assert.equal(createTask(tasks, "  ", "b"), tasks);
  assert.equal(createTask(tasks, "new", "a"), tasks);
});
test("limits the task title length", () => assert.equal(normalizeTitle("a".repeat(200)).length, 160));
test("toggles in both directions", () => {
  const tasks = seed();
  assert.equal(toggleTask(tasks, "a")[0].completed, true);
  assert.deepEqual(toggleTask(toggleTask(tasks, "a"), "a"), tasks);
  assert.equal(tasks[0].completed, false);
});
test("renames a task, retains its completion state", () => {
  const tasks = toggleTask(seed(), "a");
  assert.deepEqual(renameTask(tasks, "a", " New "), [{ id: "a", title: "New", completed: true }]);
  assert.equal(renameTask(tasks, "a", " "), tasks);
});
test("deletes only the selected task", () => {
  const tasks = createTask(seed(), "second", "b");
  assert.deepEqual(deleteTask(tasks, "a"), [{ id: "b", title: "second", completed: false }]);
});
test("filters and calculates completion", () => {
  const tasks = toggleTask(createTask(seed(), "second", "b"), "a");
  assert.equal(filterTasks(tasks, "active")[0].id, "b");
  assert.equal(filterTasks(tasks, "completed")[0].id, "a");
  assert.equal(filterTasks(tasks, "all").length, 2);
  assert.deepEqual(summarize(tasks), { total: 2, completed: 1, active: 1, percent: 50 });
  assert.equal(summarize([]).percent, 0);
});
test("serialization round trip preserves tasks and status", () => {
  const tasks = toggleTask(seed(), "a");
  assert.deepEqual(deserializeTasks(JSON.stringify(tasks)), tasks);
  assert.deepEqual(deserializeTasks(null), []);
});
test("rejects invalid storage safely", () => {
  for (const raw of ["{", "{}", "[null]", '[{"id":"a","title":" ","completed":false}]',
    '[{"id":"a","title":"x","completed":1}]',
    '[{"id":"a","title":"x","completed":false},{"id":"a","title":"y","completed":true}]']) {
    assert.throws(() => deserializeTasks(raw));
  }
});

test("preserves a long list and its last task through updates and reload", () => {
  let tasks = Array.from({ length: 100 }, (_, i) => ({
    id: String(i + 1), title: "Task " + (i + 1), completed: false
  }));
  tasks = toggleTask(tasks, "100");
  tasks = renameTask(tasks, "100", "Updated last task");
  tasks = deleteTask(tasks, "1");
  const restored = deserializeTasks(JSON.stringify(tasks));
  assert.equal(restored.length, 99);
  assert.deepEqual(restored.at(-1), { id: "100", title: "Updated last task", completed: true });
  assert.deepEqual(summarize(restored), { total: 99, completed: 1, active: 98, percent: 1 });
});
