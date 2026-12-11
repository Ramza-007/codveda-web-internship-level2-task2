// JavaScript source code

//1. STATE AND LOCAL STORAGE 
const STORAGE_KEY = 'codveda-todos';

let tasks = loadTasks();     // the list of task objects: { id, text, done }
let currentFilter = 'all';   // 'all' | 'active' | 'completed'
let editingId = null;        // id of the task being edited, or null

function loadTasks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (err) {
        return [];               // storage blocked or corrupt: start empty
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
        console.warn('Could not save tasks:', err);
    }
}

//  2. GRAB THE ELEMENTS 
const form = document.getElementById('taskForm');
const input = document.getElementById('taskInput');
const formError = document.getElementById('formError');
const list = document.getElementById('taskList');
const emptyMsg = document.getElementById('emptyMsg');
const summary = document.getElementById('summary');
const clearBtn = document.getElementById('clearCompleted');
const filterBtns = [...document.querySelectorAll('.filter')];

//  3. THE FOUR TASK ACTIONS: ADD, TOGGLE, UPDATE, DELETE 
function addTask(text) {
    tasks.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        text: text,
        done: false
    });
    saveTasks();
    render();
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) task.done = !task.done;
    saveTasks();
    render();
}

function updateTask(id, text) {
    const task = tasks.find(t => t.id === id);
    if (task) task.text = text;
    editingId = null;
    saveTasks();
    render();
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    render();
}

//  4. DRAW THE LIST ON THE PAGE 
function makeButton(label, action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task-btn';
    btn.textContent = label;
    btn.dataset.action = action;
    return btn;
}

function createItem(task) {
    const li = document.createElement('li');
    li.className = 'task' + (task.done ? ' is-done' : '');
    li.dataset.id = task.id;

    // Edit mode: show a text box with Save and Cancel
    if (task.id === editingId) {
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'edit-input';
        editInput.value = task.text;
        editInput.maxLength = 120;
        editInput.setAttribute('aria-label', 'Edit task');
        li.append(editInput, makeButton('Save', 'save'), makeButton('Cancel', 'cancel'));
        return li;
    }

    // Normal mode: checkbox, text, Edit and Delete
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = task.done;
    check.dataset.action = 'toggle';
    check.setAttribute('aria-label', 'Mark "' + task.text + '" as complete');

    const text = document.createElement('span');
    text.className = 'task-text';
    text.textContent = task.text;       // textContent keeps user input safe

    li.append(check, text, makeButton('Edit', 'edit'), makeButton('Delete', 'delete'));
    return li;
}

function render() {
    list.innerHTML = '';

    const visible = tasks.filter(t => {
        if (currentFilter === 'active') return !t.done;
        if (currentFilter === 'completed') return t.done;
        return true;
    });

    visible.forEach(task => list.appendChild(createItem(task)));

    // Summary line
    const left = tasks.filter(t => !t.done).length;
    summary.textContent = tasks.length === 0
        ? 'No tasks yet.'
        : left + ' of ' + tasks.length + ' left to do';

    // Empty-state message
    const messages = {
        all: 'Nothing here yet. Add your first task above.',
        active: 'No active tasks. Nice work!',
        completed: 'No completed tasks yet.'
    };
    emptyMsg.textContent = messages[currentFilter];
    emptyMsg.hidden = visible.length > 0;

    clearBtn.disabled = !tasks.some(t => t.done);

    // If a task is being edited, put the cursor in its text box
    const editField = list.querySelector('.edit-input');
    if (editField) {
        editField.focus();
        editField.setSelectionRange(editField.value.length, editField.value.length);
    }
}

//  5. EVENT LISTENERS 

// Add a task
form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();

    if (text === '') {
        formError.textContent = 'Type a task before adding it.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
    }

    addTask(text);
    input.value = '';
    formError.textContent = '';
    input.removeAttribute('aria-invalid');
    input.focus();
});

// Clear the error as soon as they start typing
input.addEventListener('input', () => {
    formError.textContent = '';
    input.removeAttribute('aria-invalid');
});

// One listener for every button and checkbox in the list (event delegation)
list.addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const li = target.closest('.task');
    const id = li.dataset.id;

    switch (target.dataset.action) {
        case 'toggle': toggleTask(id); break;
        case 'delete': deleteTask(id); break;
        case 'edit': editingId = id; render(); break;
        case 'cancel': editingId = null; render(); break;
        case 'save': saveEdit(li); break;
    }
});

// Enter saves an edit, Escape cancels it
list.addEventListener('keydown', e => {
    if (!e.target.classList.contains('edit-input')) return;
    const li = e.target.closest('.task');
    if (e.key === 'Enter') saveEdit(li);
    if (e.key === 'Escape') { editingId = null; render(); }
});

function saveEdit(li) {
    const field = li.querySelector('.edit-input');
    const text = field.value.trim();
    if (text === '') {                       // don't allow an empty task
        field.setAttribute('aria-invalid', 'true');
        field.focus();
        return;
    }
    updateTask(li.dataset.id, text);
}

// Filter buttons
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter;
        editingId = null;
        filterBtns.forEach(b => b.classList.toggle('is-active', b === btn));
        render();
    });
});

// Clear completed
clearBtn.addEventListener('click', () => {
    tasks = tasks.filter(t => !t.done);
    saveTasks();
    render();
});

//  6. START 
render();