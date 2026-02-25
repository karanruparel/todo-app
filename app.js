// ── State ──────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'todos-v1';

let todos = load();
let filter = 'all'; // 'all' | 'active' | 'completed'

// ── Persistence ────────────────────────────────────────────────────────────
function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// ── Helpers ────────────────────────────────────────────────────────────────
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function filteredTodos() {
  if (filter === 'active')    return todos.filter(t => !t.done);
  if (filter === 'completed') return todos.filter(t => t.done);
  return todos;
}

// ── Render ─────────────────────────────────────────────────────────────────
const list      = document.getElementById('todo-list');
const footer    = document.getElementById('footer');
const footerCnt = document.getElementById('footer-count');
const emptyEl   = document.getElementById('empty-state');
const subtitle  = document.getElementById('subtitle');

function render() {
  const visible = filteredTodos();
  const activeCount = todos.filter(t => !t.done).length;

  // Subtitle
  subtitle.textContent = activeCount === 1
    ? '1 task remaining'
    : `${activeCount} tasks remaining`;

  // Empty state
  const isEmpty = visible.length === 0;
  emptyEl.classList.toggle('visible', isEmpty);
  list.style.display = isEmpty ? 'none' : '';

  // Footer
  const hasCompleted = todos.some(t => t.done);
  footer.style.display = todos.length ? '' : 'none';
  footerCnt.textContent = `${activeCount} left`;
  document.getElementById('clear-completed').style.visibility =
    hasCompleted ? 'visible' : 'hidden';

  // List
  list.innerHTML = '';
  visible.forEach(todo => {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' completed' : ''}`;
    li.dataset.id = todo.id;

    li.innerHTML = `
      <div class="checkbox${todo.done ? ' checked' : ''}" data-action="toggle" role="checkbox" aria-checked="${todo.done}" tabindex="0"></div>
      <span class="todo-text" contenteditable="false" data-action="focus-edit">${escapeHtml(todo.text)}</span>
      <button class="delete-btn" data-action="delete" aria-label="Delete task">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    `;

    list.appendChild(li);
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Actions ────────────────────────────────────────────────────────────────
function addTodo(text) {
  text = text.trim();
  if (!text) return;
  todos.unshift({ id: uid(), text, done: false });
  save();
  render();
}

function toggleTodo(id) {
  const t = todos.find(t => t.id === id);
  if (t) { t.done = !t.done; save(); render(); }
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  save();
  render();
}

function updateText(id, newText) {
  newText = newText.trim();
  if (!newText) { deleteTodo(id); return; }
  const t = todos.find(t => t.id === id);
  if (t) { t.text = newText; save(); }
}

function clearCompleted() {
  todos = todos.filter(t => !t.done);
  save();
  render();
}

// ── Event Delegation ───────────────────────────────────────────────────────
list.addEventListener('click', e => {
  const item = e.target.closest('.todo-item');
  if (!item) return;
  const id = item.dataset.id;
  const action = e.target.closest('[data-action]')?.dataset.action;

  if (action === 'toggle') toggleTodo(id);
  if (action === 'delete') deleteTodo(id);
  if (action === 'focus-edit') startEdit(e.target, id);
});

// Keyboard toggle checkbox
list.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const action = e.target.dataset.action;
  if (action === 'toggle') {
    e.preventDefault();
    const id = e.target.closest('.todo-item').dataset.id;
    toggleTodo(id);
  }
});

// ── Inline editing ─────────────────────────────────────────────────────────
function startEdit(span, id) {
  span.contentEditable = 'true';
  span.focus();
  // move cursor to end
  const range = document.createRange();
  range.selectNodeContents(span);
  range.collapse(false);
  window.getSelection().removeAllRanges();
  window.getSelection().addRange(range);

  function commit() {
    span.contentEditable = 'false';
    updateText(id, span.textContent);
    render();
  }

  span.addEventListener('blur', commit, { once: true });
  span.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
    if (e.key === 'Escape') { render(); } // cancel
  }, { once: true });
}

// ── Form ───────────────────────────────────────────────────────────────────
document.getElementById('add-form').addEventListener('submit', e => {
  e.preventDefault();
  const input = document.getElementById('new-todo');
  addTodo(input.value);
  input.value = '';
});

// ── Filters ────────────────────────────────────────────────────────────────
document.querySelector('.filters').addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  filter = btn.dataset.filter;
  document.querySelectorAll('.filter-btn').forEach(b =>
    b.classList.toggle('active', b === btn)
  );
  render();
});

// ── Clear completed ────────────────────────────────────────────────────────
document.getElementById('clear-completed').addEventListener('click', clearCompleted);

// ── Boot ───────────────────────────────────────────────────────────────────
render();
