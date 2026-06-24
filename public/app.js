const API = '/api/todos';
let todos = [];
let currentFilter = 'all';
let editingId = null;

// DOM refs
const todoList    = document.getElementById('todo-list');
const todoForm    = document.getElementById('todo-form');
const todoInput   = document.getElementById('todo-input');
const prioritySel = document.getElementById('priority-select');
const emptyState  = document.getElementById('empty-state');
const filterBtns  = document.querySelectorAll('.filter-btn');
const clearBtn    = document.getElementById('clear-completed');
const overlay     = document.getElementById('modal-overlay');
const editInput   = document.getElementById('edit-input');
const editPriority= document.getElementById('edit-priority');
const modalSave   = document.getElementById('modal-save');
const modalCancel = document.getElementById('modal-cancel');

// Toast
let toastTimer;
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// API helpers
async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

// Load all todos
async function loadTodos() {
  try {
    todos = await apiFetch(API);
    render();
  } catch (e) {
    showToast('Failed to load tasks');
  }
}

// Create
todoForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = todoInput.value.trim();
  if (!title) return;
  try {
    const todo = await apiFetch(API, {
      method: 'POST',
      body: JSON.stringify({ title, priority: prioritySel.value }),
    });
    todos.unshift(todo);
    todoInput.value = '';
    render();
    showToast('Task added');
  } catch (e) {
    showToast(e.message);
  }
});

// Toggle complete
async function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  try {
    const updated = await apiFetch(`${API}/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: !todo.completed }),
    });
    const idx = todos.findIndex(t => t.id === id);
    todos[idx] = updated;
    render();
  } catch (e) {
    showToast('Could not update task');
  }
}

// Delete
async function deleteTodo(id) {
  try {
    await apiFetch(`${API}/${id}`, { method: 'DELETE' });
    todos = todos.filter(t => t.id !== id);
    render();
    showToast('Task deleted');
  } catch (e) {
    showToast('Could not delete task');
  }
}

// Open edit modal
function openEdit(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  editingId = id;
  editInput.value = todo.title;
  editPriority.value = todo.priority;
  overlay.classList.add('open');
  editInput.focus();
}

// Save edit
modalSave.addEventListener('click', async () => {
  const title = editInput.value.trim();
  if (!title) return;
  try {
    const updated = await apiFetch(`${API}/${editingId}`, {
      method: 'PUT',
      body: JSON.stringify({ title, priority: editPriority.value }),
    });
    const idx = todos.findIndex(t => t.id === editingId);
    todos[idx] = updated;
    closeModal();
    render();
    showToast('Task updated');
  } catch (e) {
    showToast('Could not update task');
  }
});

function closeModal() {
  overlay.classList.remove('open');
  editingId = null;
}

modalCancel.addEventListener('click', closeModal);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// Clear completed
clearBtn.addEventListener('click', async () => {
  const count = todos.filter(t => t.completed).length;
  if (!count) return showToast('No completed tasks to clear');
  try {
    await apiFetch(API, { method: 'DELETE' });
    todos = todos.filter(t => !t.completed);
    render();
    showToast(`Cleared ${count} completed task${count > 1 ? 's' : ''}`);
  } catch (e) {
    showToast('Could not clear tasks');
  }
});

// Filters
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// Format date
function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// Render
function render() {
  const filtered = todos.filter(t => {
    if (currentFilter === 'active')    return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true;
  });

  // Stats (always from full list)
  const total     = todos.length;
  const completed = todos.filter(t => t.completed).length;
  const active    = total - completed;
  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-done').textContent  = completed;

  if (filtered.length === 0) {
    todoList.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }
  emptyState.style.display = 'none';

  todoList.innerHTML = filtered.map(todo => `
    <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
      <input
        type="checkbox"
        class="todo-checkbox"
        ${todo.completed ? 'checked' : ''}
        aria-label="Mark '${escHtml(todo.title)}' as ${todo.completed ? 'active' : 'complete'}"
        onchange="toggleTodo(${todo.id})"
      />
      <div class="todo-body">
        <div class="todo-title">${escHtml(todo.title)}</div>
        <div class="todo-meta">
          <span class="priority-badge ${todo.priority}">${todo.priority}</span>
          <span class="todo-date">${formatDate(todo.createdAt)}</span>
        </div>
      </div>
      <div class="todo-actions">
        <button class="action-btn edit" onclick="openEdit(${todo.id})" title="Edit task" aria-label="Edit task">
          <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button class="action-btn delete" onclick="deleteTodo(${todo.id})" title="Delete task" aria-label="Delete task">
          <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
        </button>
      </div>
    </li>
  `).join('');
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Init
loadTodos();
