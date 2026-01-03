// DOM elements
const taskForm = document.getElementById("task-form");
const taskTextInput = document.getElementById("task-text");
const taskPriorityInput = document.getElementById("task-priority");
const taskDueInput = document.getElementById("task-due");
const taskListEl = document.getElementById("task-list");
const filterButtons = document.querySelectorAll(".filter-btn");
const searchInput = document.getElementById("search-input");

// State
let tasks = [];
let currentFilter = "all";
let searchTerm = "";

// Load tasks from localStorage on start
loadTasksFromStorage();
renderTasks();

/*************** Core functions ***************/

function addTask(text, priority, dueDate) {
  const task = {
    id: Date.now().toString(),
    text,
    priority, // "low" | "medium" | "high"
    dueDate: dueDate || null,
    completed: false,
    createdAt: new Date().toISOString(),
  };

  tasks.push(task);
  saveTasksToStorage();
  renderTasks();
}

function updateTask(id, newData) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, ...newData } : task
  );
  saveTasksToStorage();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasksToStorage();
  renderTasks();
}

/*************** Storage ***************/

function saveTasksToStorage() {
  localStorage.setItem("smart-todo-tasks", JSON.stringify(tasks));
}

function loadTasksFromStorage() {
  const data = localStorage.getItem("smart-todo-tasks");
  if (data) {
    tasks = JSON.parse(data);
  }
}

/*************** Rendering ***************/

function renderTasks() {
  taskListEl.innerHTML = "";

  const filtered = tasks.filter((task) => {
    if (currentFilter === "active" && task.completed) return false;
    if (currentFilter === "completed" && !task.completed) return false;

    if (searchTerm) {
      return task.text.toLowerCase().includes(searchTerm.toLowerCase());
    }
    return true;
  });

  if (filtered.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No tasks found.";
    li.style.fontSize = "13px";
    li.style.color = "#6b7280";
    li.style.padding = "6px 2px";
    taskListEl.appendChild(li);
    return;
  }

  filtered.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.priority} ${
      task.completed ? "completed" : ""
    }`;
    li.dataset.id = task.id;

    // main section (checkbox + text)
    const main = document.createElement("div");
    main.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.className = "toggle-complete";

    const textWrapper = document.createElement("div");
    textWrapper.className = "task-text";

    const titleSpan = document.createElement("span");
    titleSpan.className = "title";
    titleSpan.textContent = task.text;

    const metaSpan = document.createElement("span");
    metaSpan.className = "meta";

    const pieces = [];

    // priority badge
    const badge = document.createElement("span");
    badge.className = `badge ${task.priority}`;
    badge.textContent = task.priority.toUpperCase();
    pieces.push(badge.outerHTML);

    if (task.dueDate) {
      pieces.push(`Due: ${task.dueDate}`);
    }

    metaSpan.innerHTML = pieces.join(" • ");

    textWrapper.appendChild(titleSpan);
    textWrapper.appendChild(metaSpan);

    main.appendChild(checkbox);
    main.appendChild(textWrapper);

    // actions
    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "action-btn edit";
    editBtn.textContent = "Edit";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "action-btn delete";
    deleteBtn.textContent = "Delete";

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(main);
    li.appendChild(actions);
    taskListEl.appendChild(li);
  });
}

/*************** Event Listeners ***************/

// Add new task
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const text = taskTextInput.value.trim();
  const priority = taskPriorityInput.value;
  const dueDate = taskDueInput.value;

  if (!text) {
    alert("Please enter a task.");
    return;
  }

  addTask(text, priority, dueDate);

  taskTextInput.value = "";
  taskDueInput.value = "";
  taskTextInput.focus();
});

// Filter buttons
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// Search
searchInput.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderTasks();
});

// Task list actions (event delegation)
taskListEl.addEventListener("click", (e) => {
  const li = e.target.closest(".task-item");
  if (!li) return;
  const id = li.dataset.id;

  // checkbox toggle
  if (e.target.classList.contains("toggle-complete")) {
    const checked = e.target.checked;
    updateTask(id, { completed: checked });
  }

  // delete
  if (e.target.classList.contains("delete")) {
    if (confirm("Delete this task?")) {
      deleteTask(id);
    }
  }

  // edit
  if (e.target.classList.contains("edit")) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const newText = prompt("Edit task:", task.text);
    if (newText && newText.trim() !== "") {
      updateTask(id, { text: newText.trim() });
    }
  }
});
