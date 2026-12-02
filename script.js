const STORAGE_KEY = "prin135-todos-v2";
const DEFAULT_TODOS = [
  { id: "1", text: "Reply to emails", hours: 1, completed: false },
  { id: "2", text: "Fix login bug", hours: 4, completed: false },
  { id: "3", text: "Build reports page", hours: 6, completed: true },
  { id: "4", text: "Plan project", hours: 2, completed: false },
];

let todos = loadTodos();
let currentFilter = "all";
let editing = null; 

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const hoursInput = document.getElementById("hours-input");
const list = document.getElementById("todo-list");
const emptyEl = document.getElementById("empty-state");
const countEl = document.getElementById("todo-count");
const toggleAllBtn = document.getElementById("toggle-all");
const clearBtn = document.getElementById("clear-completed");
const filterButtons = document.querySelectorAll(".filter");

function loadTodos() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved)) return saved;
  } catch (e) {}
  return DEFAULT_TODOS.map((t) => ({ ...t }));
}
function saveTodos() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch (e) {}
}


function getDifficulty(hours) {
  if (hours > 4) return "Hard";
  if (hours > 2) return "Medium";
  return "Easy";
}
function parseHours(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function fmt(n) {
  return String(Math.round(n * 100) / 100);
}
function visibleTodos() {
  if (currentFilter === "active") return todos.filter((t) => !t.completed);
  if (currentFilter === "completed") return todos.filter((t) => t.completed);
  return todos;
}


function createEditor(todo, field) {
  const el = document.createElement("input");
  el.className = "edit-input" + (field === "hours" ? " edit-hours" : " task-name");
  el.setAttribute("aria-label", field === "hours" ? "Hours" : "Task text");
  if (field === "hours") {
    el.type = "number"; el.min = "0"; el.step = "0.25"; el.value = todo.hours;
  } else {
    el.type = "text"; el.maxLength = 200; el.value = todo.text;
  }

  const finish = (shouldSave) => {
    if (!editing) return;
    editing = null; 
    if (shouldSave) {
      if (field === "hours") todo.hours = parseHours(el.value);
      else if (el.value.trim()) todo.text = el.value.trim();
      saveTodos();
    }
    render();
  };
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  el.addEventListener("blur", () => finish(true));
  return el;
}

function createTodoElement(todo) {
  const li = document.createElement("li");
  li.className = "list-item" + (todo.completed ? " completed" : "");
  li.dataset.id = todo.id;

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = todo.completed;
  checkbox.setAttribute("aria-label", `Mark "${todo.text}" as done`);

  const isEditing = (field) => editing && editing.id === todo.id && editing.field === field;

  let name;
  if (isEditing("text")) {
    name = createEditor(todo, "text");
  } else {
    name = document.createElement("span");
    name.className = "task-name";
    name.textContent = todo.text;
  }

  const hours = typeof todo.hours === "number" ? todo.hours : 0;
  const difficulty = getDifficulty(hours);
  let label;
  if (isEditing("hours")) {
    label = createEditor(todo, "hours");
  } else {
    label = document.createElement("span");
    label.className = `difficulty ${difficulty.toLowerCase()}`;
    label.textContent = `${difficulty} - ${fmt(hours)}H`;
  }

  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete-btn";
  del.textContent = "×";
  del.setAttribute("aria-label", `Delete "${todo.text}"`);

  li.append(checkbox, name, label, del);
  return li;
}

function render() {
  const items = visibleTodos();
  list.replaceChildren(...items.map(createTodoElement));

  emptyEl.hidden = items.length > 0;
  emptyEl.textContent =
    todos.length === 0 ? "Nothing to do yet. Add a task above!" : "No tasks in this view.";

  const remaining = todos.filter((t) => !t.completed);
  const hoursLeft = remaining.reduce((s, t) => s + (t.hours || 0), 0);
  countEl.textContent =
    `${remaining.length} item${remaining.length === 1 ? "" : "s"} left · ` +
    `${fmt(hoursLeft)} hour${hoursLeft === 1 ? "" : "s"} remaining`;

  clearBtn.hidden = !todos.some((t) => t.completed);
  toggleAllBtn.hidden = todos.length === 0;
  toggleAllBtn.textContent =
    todos.length > 0 && todos.every((t) => t.completed) ? "Mark all active" : "Mark all done";

  filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.filter === currentFilter));

  const field = list.querySelector(".edit-input");
  if (field) { field.focus(); field.select(); }
}


form.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    text,
    hours: parseHours(hoursInput.value),
    completed: false,
  });
  saveTodos();
  input.value = "";
  hoursInput.value = "";
  input.focus();
  render();
});

list.addEventListener("click", (e) => {
  if (e.target.matches(".delete-btn")) {
    const id = e.target.closest(".list-item").dataset.id;
    todos = todos.filter((t) => t.id !== id);
    saveTodos();
    render();
  }
});

list.addEventListener("change", (e) => {
  if (e.target.matches('input[type="checkbox"]')) {
    const id = e.target.closest(".list-item").dataset.id;
    const todo = todos.find((t) => t.id === id);
    if (todo) todo.completed = !todo.completed;
    saveTodos();
    render();
  }
});

list.addEventListener("dblclick", (e) => {
  const li = e.target.closest(".list-item");
  if (!li) return;
  if (e.target.matches(".task-name")) editing = { id: li.dataset.id, field: "text" };
  else if (e.target.matches(".difficulty")) editing = { id: li.dataset.id, field: "hours" };
  else return;
  render();
});

filterButtons.forEach((btn) =>
  btn.addEventListener("click", () => {
    currentFilter = btn.dataset.filter;
    render();
  })
);

toggleAllBtn.addEventListener("click", () => {
  const allDone = todos.length > 0 && todos.every((t) => t.completed);
  todos.forEach((t) => (t.completed = !allDone));
  saveTodos();
  render();
});

clearBtn.addEventListener("click", () => {
  todos = todos.filter((t) => !t.completed);
  saveTodos();
  render();
});

render();