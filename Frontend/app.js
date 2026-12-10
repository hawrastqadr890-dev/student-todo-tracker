const API_URL = "http://localhost:5144/tasks";

const titleInput = document.getElementById("titleInput");
const subjectInput = document.getElementById("subjectInput");
const dateInput = document.getElementById("dateInput");
const priorityInput = document.getElementById("priorityInput");
const addBtn = document.getElementById("addBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const searchInput = document.getElementById("searchInput");
const taskList = document.getElementById("taskList");
const clearCompletedBtn = document.getElementById("clearCompletedBtn");
const filterButtons = document.querySelectorAll(".filter-btn");
const themeToggleBtn = document.getElementById("themeToggleBtn");

let allTasks = [];
let currentFilter = "all";
let searchQuery = "";
let editingTaskId = null;

// ١. ڕێکخستنی دۆخی تاریک (Dark Mode)
if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeToggleBtn.textContent = "☀️ دۆخی ڕووناک";
}

themeToggleBtn.onclick = () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("theme", isDark ? "dark" : "light");
  themeToggleBtn.textContent = isDark ? "☀️ دۆخی ڕووناک" : "🌙 دۆخی تاریک";
};

// ٢. هێنانی داتاکان لە سێرڤەرەوە
async function loadTasks() {
  try {
    const response = await fetch(API_URL);
    allTasks = await response.json();
    updateStats();
    renderTasks();
  } catch (error) {
    console.error("هەڵە لە پەیوەندی:", error);
  }
}

// ٣. نوێکردنەوەی ئامارەکان
function updateStats() {
  const total = allTasks.length;
  const completed = allTasks.filter(t => t.isDone).length;
  const pending = total - completed;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("completedCount").textContent = completed;
}

// ٤. پیشاندانی ئەرکەکان بەپێی فلتەر و گەڕان
function renderTasks() {
  taskList.innerHTML = "";
  const today = new Date().toISOString().split("T")[0];

  const priorityLabels = {
    high: "بەپەلە",
    medium: "مامناوەند",
    low: "ئاسایی"
  };

  const filteredTasks = allTasks.filter(task => {
    const matchesFilter =
      currentFilter === "pending" ? !task.isDone :
      currentFilter === "completed" ? task.isDone : true;

    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery) ||
      task.subject.toLowerCase().includes(searchQuery);

    return matchesFilter && matchesSearch;
  });

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<p style="text-align:center; color:#94a3b8; padding:20px;">هیچ ئەرکێک نەدۆزرایەوە</p>`;
    return;
  }

  filteredTasks.forEach((task) => {
    const li = document.createElement("li");
    if (task.isDone) li.classList.add("done");

    const infoDiv = document.createElement("div");
    infoDiv.className = "task-info";

    const priority = task.priority || "medium";
    const isOverdue = task.dueDate && task.dueDate !== "بێ کات" && task.dueDate < today && !task.isDone;

    infoDiv.innerHTML = `
      <span class="task-title">${task.title}</span>
      <div class="badges">
        <span class="badge">${task.subject}</span>
        <span class="badge priority-${priority}">${priorityLabels[priority]}</span>
        <span class="badge date">${task.dueDate}</span>
        ${isOverdue ? '<span class="badge overdue">وادەی بەسەرچووە!</span>' : ''}
      </div>
    `;

    infoDiv.onclick = async () => {
      await fetch(`${API_URL}/${task.id}/toggle`, { method: "PUT" });
      loadTasks();
    };

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "actions";

    // دوگمەی دەستکاری
    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "دەستکاری";
    editBtn.onclick = () => startEdit(task);

    // دوگمەی سڕینەوە
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "سڕینەوە";
    deleteBtn.onclick = async () => {
      if (editingTaskId === task.id) resetForm();
      await fetch(`${API_URL}/${task.id}`, { method: "DELETE" });
      loadTasks();
    };

    actionsDiv.appendChild(editBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(infoDiv);
    li.appendChild(actionsDiv);
    taskList.appendChild(li);
  });
}

// ٥. ئامادەکردنی فۆڕم بۆ دەستکاریکردن
function startEdit(task) {
  editingTaskId = task.id;
  titleInput.value = task.title;
  subjectInput.value = task.subject === "گشتی" ? "" : task.subject;
  dateInput.value = task.dueDate === "بێ کات" ? "" : task.dueDate;
  priorityInput.value = task.priority || "medium";

  addBtn.textContent = "پاشەکەوتکردنی گۆڕانکاری";
  cancelEditBtn.style.display = "inline-block";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  editingTaskId = null;
  titleInput.value = "";
  subjectInput.value = "";
  dateInput.value = "";
  priorityInput.value = "medium";
  addBtn.textContent = "+ زیادکردنی ئەرک";
  cancelEditBtn.style.display = "none";
}

cancelEditBtn.onclick = resetForm;

// ٦. زیادکردن یان نوێکردنەوەی ئەرک
addBtn.onclick = async () => {
  if (titleInput.value.trim() === "") {
    alert("تکایە ناوی ئەرکەکە بنووسە!");
    return;
  }

  const taskData = {
    title: titleInput.value.trim(),
    subject: subjectInput.value.trim() || "گشتی",
    dueDate: dateInput.value || "بێ کات",
    priority: priorityInput.value,
    isDone: false
  };

  if (editingTaskId !== null) {
    await fetch(`${API_URL}/${editingTaskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskData)
    });
  } else {
    await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskData)
    });
  }

  resetForm();
  loadTasks();
};

// ٧. گەڕانی خێرا
searchInput.oninput = (e) => {
  searchQuery = e.target.value.trim().toLowerCase();
  renderTasks();
};

// ٨. دوگمەکانی فلتەر
filterButtons.forEach(btn => {
  btn.onclick = () => {
    filterButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  };
});

// ٩. پاککردنەوەی تەواوبووەکان
clearCompletedBtn.onclick = async () => {
  await fetch(`${API_URL}/completed`, { method: "DELETE" });
  loadTasks();
};

loadTasks();