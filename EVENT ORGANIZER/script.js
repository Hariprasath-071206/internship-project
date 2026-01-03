// DOM elements
const eventForm = document.getElementById("event-form");
const formTitleEl = document.getElementById("form-title");
const cancelEditBtn = document.getElementById("cancel-edit");

const titleInput = document.getElementById("title");
const descInput = document.getElementById("description");
const locationInput = document.getElementById("location");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const categoryInput = document.getElementById("category");
const capacityInput = document.getElementById("capacity");
const statusInput = document.getElementById("status");
const featuredInput = document.getElementById("featured");

const statusFilter = document.getElementById("status-filter");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const searchInput = document.getElementById("search-input");

const eventListEl = document.getElementById("event-list");
const clearAllBtn = document.getElementById("clear-all");

const statTotal = document.getElementById("stat-total");
const statUpcoming = document.getElementById("stat-upcoming");
const statPast = document.getElementById("stat-past");

// State
let events = [];
let editingId = null;

const STORAGE_KEY = "event-organizer-events";

/*************** Storage ***************/
function loadFromStorage() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (data) {
    events = JSON.parse(data);
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

/*************** Helpers ***************/
function buildDateTime(dateStr, timeStr) {
  if (!dateStr) return null;
  const time = timeStr || "00:00";
  return new Date(`${dateStr}T${time}`);
}

function formatDateTime(isoString) {
  if (!isoString) return "No date";
  const d = new Date(isoString);
  return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

function isPast(isoString) {
  if (!isoString) return false;
  const d = new Date(isoString);
  return d.getTime() < Date.now();
}

/*************** CRUD ***************/
function addEvent(data) {
  const event = {
    id: Date.now().toString(),
    title: data.title,
    description: data.description || "",
    location: data.location || "",
    category: data.category || "other",
    capacity: data.capacity ? Number(data.capacity) : null,
    status: data.status || "draft",
    featured: data.featured || false,
    dateTime: data.dateTime ? data.dateTime.toISOString() : null,
    createdAt: new Date().toISOString(),
  };
  events.push(event);
  saveToStorage();
  render();
}

function updateEvent(id, data) {
  events = events.map((event) =>
    event.id === id ? { ...event, ...data } : event
  );
  saveToStorage();
  render();
}

function deleteEvent(id) {
  events = events.filter((event) => event.id !== id);
  saveToStorage();
  render();
}

function clearAllEvents() {
  if (!events.length) return;
  if (!confirm("Clear all events?")) return;
  events = [];
  saveToStorage();
  render();
}

/*************** Form handling ***************/
function resetForm() {
  eventForm.reset();
  editingId = null;
  formTitleEl.textContent = "Create New Event";
  cancelEditBtn.hidden = true;
}

eventForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {
    alert("Event title is required.");
    return;
  }

  const dateTime = buildDateTime(dateInput.value, timeInput.value);

  const data = {
    title,
    description: descInput.value.trim(),
    location: locationInput.value.trim(),
    category: categoryInput.value,
    capacity: capacityInput.value,
    status: statusInput.value,
    featured: featuredInput.checked,
    dateTime,
  };

  if (editingId) {
    updateEvent(editingId, {
      ...data,
      dateTime: dateTime ? dateTime.toISOString() : null,
    });
  } else {
    addEvent(data);
  }

  resetForm();
});

cancelEditBtn.addEventListener("click", () => {
  resetForm();
});

/*************** Filters & search ***************/
statusFilter.addEventListener("change", render);
categoryFilter.addEventListener("change", render);
sortSelect.addEventListener("change", render);
searchInput.addEventListener("input", render);

clearAllBtn.addEventListener("click", clearAllEvents);

/*************** Rendering ***************/
function render() {
  // Filter + search
  let filtered = events.filter((event) => {
    // status filter
    const now = new Date();
    const hasDate = !!event.dateTime;
    const past = hasDate && new Date(event.dateTime) < now;

    switch (statusFilter.value) {
      case "upcoming":
        if (!hasDate || past) return false;
        break;
      case "past":
        if (!past) return false;
        break;
      case "draft":
      case "published":
      case "archived":
        if (event.status !== statusFilter.value) return false;
        break;
      default:
        break;
    }

    // category filter
    if (
      categoryFilter.value !== "all" &&
      event.category !== categoryFilter.value
    ) {
      return false;
    }

    // search
    const term = searchInput.value.trim().toLowerCase();
    if (term) {
      const combined = (event.title + " " + event.location).toLowerCase();
      if (!combined.includes(term)) return false;
    }

    return true;
  });

  // sort
  if (sortSelect.value === "upcoming") {
    filtered.sort((a, b) => {
      const aTime = a.dateTime ? new Date(a.dateTime).getTime() : Infinity;
      const bTime = b.dateTime ? new Date(b.dateTime).getTime() : Infinity;
      return aTime - bTime;
    });
  } else if (sortSelect.value === "newest") {
    filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } else if (sortSelect.value === "oldest") {
    filtered.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }

  // stats
  statTotal.textContent = events.length.toString();
  const upcomingCount = events.filter(
    (ev) => ev.dateTime && !isPast(ev.dateTime)
  ).length;
  const pastCount = events.filter(
    (ev) => ev.dateTime && isPast(ev.dateTime)
  ).length;
  statUpcoming.textContent = upcomingCount.toString();
  statPast.textContent = pastCount.toString();

  // list
  eventListEl.innerHTML = "";

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      "No events match your filters. Try changing search or filters.";
    eventListEl.appendChild(empty);
    return;
  }

  filtered.forEach((event) => {
    const li = document.createElement("li");
    li.className = "event-card";
    li.dataset.id = event.id;

    // main section
    const main = document.createElement("div");
    main.className = "event-main";

    const titleRow = document.createElement("div");
    const titleEl = document.createElement("h3");
    titleEl.textContent = event.title;

    titleRow.appendChild(titleEl);

    if (event.featured) {
      const badge = document.createElement("span");
      badge.className = "badge-featured";
      badge.textContent = "Featured";
      titleRow.appendChild(badge);
    }

    main.appendChild(titleRow);

    if (event.description) {
      const descEl = document.createElement("p");
      descEl.textContent = event.description;
      main.appendChild(descEl);
    }

    const meta = document.createElement("div");
    meta.className = "event-meta";

    const locSpan = document.createElement("span");
    locSpan.textContent = event.location || "Location: not specified";

    const catSpan = document.createElement("span");
    catSpan.textContent = event.category.toUpperCase();

    meta.appendChild(locSpan);
    meta.appendChild(catSpan);
    main.appendChild(meta);

    // info section
    const info = document.createElement("div");
    info.className = "event-info";

    const dateEl = document.createElement("p");
    dateEl.textContent = formatDateTime(event.dateTime);
    info.appendChild(dateEl);

    if (event.capacity) {
      const capEl = document.createElement("p");
      capEl.textContent = `Capacity: ${event.capacity}`;
      info.appendChild(capEl);
    }

    const statusBadge = document.createElement("span");
    statusBadge.className = "event-status " + `status-${event.status}`;
    statusBadge.textContent = event.status.toUpperCase();
    info.appendChild(statusBadge);

    // actions section
    const actions = document.createElement("div");
    actions.className = "event-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "btn ghost";
    editBtn.textContent = "Edit";

    const featureBtn = document.createElement("button");
    featureBtn.className = "btn primary small";
    featureBtn.textContent = event.featured ? "Unfeature" : "Feature";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn danger small";
    deleteBtn.textContent = "Delete";

    actions.appendChild(editBtn);
    actions.appendChild(featureBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(main);
    li.appendChild(info);
    li.appendChild(actions);

    eventListEl.appendChild(li);
  });
}

/*************** Event list actions (edit / delete / feature) ***************/
eventListEl.addEventListener("click", (e) => {
  const li = e.target.closest(".event-card");
  if (!li) return;
  const id = li.dataset.id;
  const event = events.find((ev) => ev.id === id);
  if (!event) return;

  if (e.target.textContent === "Delete") {
    if (confirm("Delete this event?")) {
      deleteEvent(id);
    }
  } else if (e.target.textContent === "Edit") {
    // load into form
    editingId = id;
    formTitleEl.textContent = "Edit Event";
    cancelEditBtn.hidden = false;

    titleInput.value = event.title;
    descInput.value = event.description;
    locationInput.value = event.location;
    categoryInput.value = event.category;
    capacityInput.value = event.capacity || "";
    statusInput.value = event.status;
    featuredInput.checked = event.featured;

    if (event.dateTime) {
      const d = new Date(event.dateTime);
      dateInput.value = d.toISOString().slice(0, 10);
      timeInput.value = d.toTimeString().slice(0, 5);
    } else {
      dateInput.value = "";
      timeInput.value = "";
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  } else if (
    e.target.textContent === "Feature" ||
    e.target.textContent === "Unfeature"
  ) {
    updateEvent(id, { featured: !event.featured });
  }
});

/*************** Init ***************/
loadFromStorage();
render();
