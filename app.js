const STORAGE_KEY = "students_crud_v1";

const DEFAULT_STUDENTS = [
  { id: "1", name: "Sok", age: 20, gender: "Male" },
  { id: "2", name: "Maly", age: 25, gender: "Female" }
];

const form = document.getElementById("studentForm");
const idInput = document.getElementById("studentId");
const nameInput = document.getElementById("studentName");
const ageInput = document.getElementById("studentAge");
const genderInput = document.getElementById("studentGender");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const resetDemoBtn = document.getElementById("resetDemoBtn");
const searchInput = document.getElementById("searchInput");
const messageBox = document.getElementById("messageBox");
const studentCount = document.getElementById("studentCount");
const tableBody = document.getElementById("studentTableBody");

let students = loadFromStorage();
let editingIndex = null; // null = Add mode, number = Edit/Update mode

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...DEFAULT_STUDENTS];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DEFAULT_STUDENTS];
  } catch {
    return [...DEFAULT_STUDENTS];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function setMessage(text, type = "") {
  messageBox.textContent = text;
  messageBox.className = `message full-width ${type}`.trim();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// 1. Load / Render data from array to table
function renderTable(filterText = "") {
  const query = filterText.trim().toLowerCase();

  const filtered = students
    .map((student, index) => ({ student, index }))
    .filter(({ student }) => {
      if (!query) return true;
      return (
        student.id.toLowerCase().includes(query) ||
        student.name.toLowerCase().includes(query) ||
        student.gender.toLowerCase().includes(query)
      );
    });

  studentCount.textContent = String(filtered.length);

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5" class="empty-row">No matching students found.</td></tr>`;
    return;
  }

  tableBody.innerHTML = filtered
    .map(
      ({ student, index }) => `
        <tr>
          <td>${escapeHtml(student.id)}</td>
          <td>${escapeHtml(student.name)}</td>
          <td>${escapeHtml(student.age)}</td>
          <td>${escapeHtml(student.gender)}</td>
          <td>
            <button type="button" class="btn btn-edit" data-action="edit" data-index="${index}">Edit</button>
            <button type="button" class="btn btn-delete" data-action="delete" data-index="${index}">Delete</button>
          </td>
        </tr>
      `
    )
    .join("");
}

function resetFormMode() {
  form.reset();
  editingIndex = null;
  submitBtn.textContent = "Add Student";
  cancelBtn.classList.add("hidden");
  idInput.disabled = false;
}

function validateForm(student) {
  if (!student.id) return "Please enter Student ID.";
  if (!student.name) return "Please enter Student Name.";
  if (!Number.isInteger(student.age) || student.age < 1 || student.age > 120) {
    return "Please enter a valid age (1 - 120).";
  }
  if (!student.gender) return "Please select Gender.";

  const duplicateIndex = students.findIndex(
    (item, idx) => item.id.toLowerCase() === student.id.toLowerCase() && idx !== editingIndex
  );
  if (duplicateIndex !== -1) {
    return `Student ID "${student.id}" already exists.`;
  }

  return "";
}

// 2. Add & 4. Update
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const studentData = {
    id: idInput.value.trim(),
    name: nameInput.value.trim(),
    age: Number(ageInput.value),
    gender: genderInput.value
  };

  const error = validateForm(studentData);
  if (error) {
    setMessage(error, "error");
    return;
  }

  if (editingIndex === null) {
    students.push(studentData);
    setMessage(`Added student "${studentData.name}".`, "success");
  } else {
    students[editingIndex] = studentData;
    setMessage(`Updated student "${studentData.name}".`, "success");
  }

  saveToStorage();
  renderTable(searchInput.value);
  resetFormMode();
});

// 3. Edit & 6. Delete (Event Delegation)
tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const action = button.dataset.action;
  const index = Number(button.dataset.index);
  const target = students[index];
  if (!target) return;

  if (action === "edit") {
    editingIndex = index;
    idInput.value = target.id;
    nameInput.value = target.name;
    ageInput.value = target.age;
    genderInput.value = target.gender;

    idInput.disabled = true; // Keep primary ID immutable during edit
    submitBtn.textContent = "Update Student";
    cancelBtn.classList.remove("hidden");
    setMessage(`Editing ID ${target.id}...`, "");
    nameInput.focus();
  }

  if (action === "delete") {
    const confirmed = window.confirm(`Delete student "${target.name}" (ID: ${target.id})?`);
    if (!confirmed) return;

    students.splice(index, 1);
    saveToStorage();

    if (editingIndex === index) {
      resetFormMode();
    } else if (editingIndex !== null && index < editingIndex) {
      editingIndex -= 1;
    }

    renderTable(searchInput.value);
    setMessage(`Deleted student "${target.name}".`, "success");
  }
});

cancelBtn.addEventListener("click", () => {
  resetFormMode();
  setMessage("Edit cancelled.", "");
});

resetDemoBtn.addEventListener("click", () => {
  students = [...DEFAULT_STUDENTS];
  saveToStorage();
  resetFormMode();
  renderTable(searchInput.value);
  setMessage("Reset to default sample students.", "success");
});

searchInput.addEventListener("input", () => {
  renderTable(searchInput.value);
});

// Initial load
renderTable();