// ===== ProjectForge — App.js =====
(() => {
'use strict';

// ===== Data Layer =====
const STORAGE_KEY = 'projectforge_data';

const defaultData = () => ({
    projects: [],
    notes: [],
    activity: [],
    settings: { theme: 'dark' }
});

let DATA = loadData();

function loadData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch (e) { console.warn('Failed to load data', e); }
    return defaultData();
}

function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(DATA)); }
    catch (e) { console.warn('Failed to save data', e); }
}

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 9); }

function addActivity(text) {
    DATA.activity.unshift({ id: genId(), text, time: new Date().toISOString() });
    if (DATA.activity.length > 50) DATA.activity.length = 50;
    saveData();
}

// ===== DOM Helpers =====
const $ = (s, p) => (p || document).querySelector(s);
const $$ = (s, p) => [...(p || document).querySelectorAll(s)];

function el(tag, attrs = {}, children = []) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
        if (k === 'className') e.className = v;
        else if (k === 'textContent') e.textContent = v;
        else if (k === 'innerHTML') e.innerHTML = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
        else e.setAttribute(k, v);
    }
    for (const c of children) {
        if (typeof c === 'string') e.appendChild(document.createTextNode(c));
        else if (c) e.appendChild(c);
    }
    return e;
}

// ===== Date Helpers =====
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function fmtDateShort(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${d.getMonth()+1}/${d.getDate()}`;
}

function daysBetween(d1, d2) {
    return Math.ceil((new Date(d2) - new Date(d1)) / 86400000);
}

function isOverdue(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const today = new Date();
    today.setHours(0,0,0,0);
    d.setHours(0,0,0,0);
    return d < today;
}

function isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
}

function relativeTime(iso) {
    const diff = (Date.now() - new Date(iso)) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff/86400)}d ago`;
    return fmtDate(iso);
}

function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

// ===== Navigation =====
const navItems = $$('.nav-item');
const views = $$('.view');
let currentView = 'dashboard';

function switchView(viewId) {
    currentView = viewId;
    views.forEach(v => v.classList.toggle('active', v.id === `view-${viewId}`));
    navItems.forEach(n => n.classList.toggle('active', n.dataset.view === viewId));
    renderCurrentView();
}

navItems.forEach(item => {
    item.addEventListener('click', e => {
        e.preventDefault();
        switchView(item.dataset.view);
        // close mobile sidebar
        $('#sidebar').classList.remove('open');
    });
});

// Menu toggle
$('#menuToggle').addEventListener('click', () => {
    $('#sidebar').classList.toggle('open');
});

// ===== Theme Toggle =====
function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    DATA.settings.theme = t;
    const icon = $('#themeToggle .material-icons-round');
    icon.textContent = t === 'dark' ? 'dark_mode' : 'light_mode';
    saveData();
}

$('#themeToggle').addEventListener('click', () => {
    setTheme(DATA.settings.theme === 'dark' ? 'light' : 'dark');
});

// Init theme
setTheme(DATA.settings.theme || 'dark');

// ===== Quick Add Menu =====
const quickAddBtn = $('#quickAddBtn');
let quickMenu = null;

quickAddBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (quickMenu) { quickMenu.remove(); quickMenu = null; return; }
    quickMenu = el('div', { className: 'quick-add-menu active' }, [
        el('button', { className: 'quick-add-item', onClick: () => { closeQuickMenu(); openProjectModal(); } }, [
            el('span', { className: 'material-icons-round', textContent: 'folder_special' }),
            'New Project'
        ]),
        el('button', { className: 'quick-add-item', onClick: () => { closeQuickMenu(); openTaskModal(); } }, [
            el('span', { className: 'material-icons-round', textContent: 'task_alt' }),
            'New Task'
        ]),
        el('button', { className: 'quick-add-item', onClick: () => { closeQuickMenu(); openNoteModal(); } }, [
            el('span', { className: 'material-icons-round', textContent: 'sticky_note_2' }),
            'New Note'
        ]),
    ]);
    $('#mainContent').appendChild(quickMenu);
});

function closeQuickMenu() { if (quickMenu) { quickMenu.remove(); quickMenu = null; } }
document.addEventListener('click', closeQuickMenu);

// ===== Modal System =====
const modalOverlay = $('#modalOverlay');
const modalTitle = $('#modalTitle');
const modalBody = $('#modalBody');

function openModal(title, content) {
    modalTitle.textContent = title;
    modalBody.innerHTML = '';
    if (typeof content === 'string') modalBody.innerHTML = content;
    else modalBody.appendChild(content);
    modalOverlay.classList.add('active');
}

function closeModal() { modalOverlay.classList.remove('active'); }

$('#modalClose').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeDetail(); closeQuickMenu(); hideSearch(); } });

// ===== Detail Panel =====
const detailOverlay = $('#detailOverlay');
const detailPanel = $('#detailPanel');
const detailTitle = $('#detailTitle');
const detailBody = $('#detailBody');

function openDetail(title, content) {
    detailTitle.textContent = title;
    detailBody.innerHTML = '';
    if (typeof content === 'string') detailBody.innerHTML = content;
    else detailBody.appendChild(content);
    detailPanel.classList.add('active');
    detailOverlay.classList.add('active');
}

function closeDetail() {
    detailPanel.classList.remove('active');
    detailOverlay.classList.remove('active');
}

$('#closeDetail').addEventListener('click', closeDetail);
detailOverlay.addEventListener('click', closeDetail);

// ===== PROJECT CRUD =====
const COLORS = ['purple','blue','green','amber','pink','cyan'];

function openProjectModal(existing = null) {
    const isEdit = !!existing;
    const form = el('form', { id: 'projectForm' }, [
        el('div', { className: 'form-group' }, [
            el('label', { innerHTML: 'Project Name <span class="required">*</span>' }),
            el('input', { className: 'form-input', id: 'projName', type: 'text', placeholder: 'e.g. Website Redesign', value: existing?.name || '', required: 'true' })
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { textContent: 'Description' }),
            el('textarea', { className: 'form-textarea', id: 'projDesc', placeholder: 'Brief description of the project...', textContent: existing?.description || '' })
        ]),
        el('div', { className: 'form-row' }, [
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'Start Date' }),
                el('input', { className: 'form-input', id: 'projStart', type: 'date', value: existing?.startDate || todayISO() })
            ]),
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'End Date' }),
                el('input', { className: 'form-input', id: 'projEnd', type: 'date', value: existing?.endDate || '' })
            ])
        ]),
        el('div', { className: 'form-row' }, [
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'Status' }),
                (() => {
                    const sel = el('select', { className: 'form-select', id: 'projStatus' });
                    ['Active','On Hold','Completed'].forEach(s => {
                        const opt = el('option', { value: s.toLowerCase().replace(' ','-'), textContent: s });
                        if (existing?.status === s.toLowerCase().replace(' ','-')) opt.selected = true;
                        sel.appendChild(opt);
                    });
                    return sel;
                })()
            ]),
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'Priority' }),
                (() => {
                    const sel = el('select', { className: 'form-select', id: 'projPriority' });
                    ['High','Medium','Low'].forEach(s => {
                        const opt = el('option', { value: s.toLowerCase(), textContent: s });
                        if (existing?.priority === s.toLowerCase()) opt.selected = true;
                        sel.appendChild(opt);
                    });
                    return sel;
                })()
            ])
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { textContent: 'Color' }),
            (() => {
                const wrap = el('div', { className: 'color-options' });
                COLORS.forEach(c => {
                    const dot = el('div', {
                        className: `color-option${(existing?.color||'purple')===c?' selected':''}`,
                        'data-color': c,
                        onClick: () => {
                            $$('.color-option', wrap).forEach(d => d.classList.remove('selected'));
                            dot.classList.add('selected');
                        }
                    });
                    wrap.appendChild(dot);
                });
                return wrap;
            })()
        ]),
        el('div', { className: 'form-actions' }, [
            el('button', { className: 'btn-outline', type: 'button', textContent: 'Cancel', onClick: closeModal }),
            el('button', { className: 'btn-primary', type: 'submit', textContent: isEdit ? 'Save Changes' : 'Create Project' })
        ])
    ]);

    form.addEventListener('submit', e => {
        e.preventDefault();
        const name = $('#projName').value.trim();
        if (!name) return;

        const color = $('.color-option.selected')?.dataset.color || 'purple';

        if (isEdit) {
            Object.assign(existing, {
                name,
                description: $('#projDesc').value.trim(),
                startDate: $('#projStart').value,
                endDate: $('#projEnd').value,
                status: $('#projStatus').value,
                priority: $('#projPriority').value,
                color,
                updatedAt: new Date().toISOString()
            });
            addActivity(`Updated project <strong>${name}</strong>`);
        } else {
            DATA.projects.push({
                id: genId(),
                name,
                description: $('#projDesc').value.trim(),
                startDate: $('#projStart').value,
                endDate: $('#projEnd').value,
                status: $('#projStatus').value,
                priority: $('#projPriority').value,
                color,
                tasks: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
            addActivity(`Created project <strong>${name}</strong>`);
        }
        saveData();
        closeModal();
        renderAll();
    });

    openModal(isEdit ? 'Edit Project' : 'New Project', form);
    setTimeout(() => $('#projName').focus(), 100);
}

function deleteProject(id) {
    const proj = DATA.projects.find(p => p.id === id);
    if (!proj) return;
    if (!confirm(`Delete project "${proj.name}" and all its tasks?`)) return;
    DATA.projects = DATA.projects.filter(p => p.id !== id);
    addActivity(`Deleted project <strong>${proj.name}</strong>`);
    saveData();
    closeDetail();
    renderAll();
}

// ===== TASK CRUD =====
function openTaskModal(projectId = null, existing = null) {
    const isEdit = !!existing;
    const form = el('form', { id: 'taskForm' }, [
        el('div', { className: 'form-group' }, [
            el('label', { innerHTML: 'Task Name <span class="required">*</span>' }),
            el('input', { className: 'form-input', id: 'taskName', type: 'text', placeholder: 'e.g. Design homepage mockup', value: existing?.name || '', required: 'true' })
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { textContent: 'Description' }),
            el('textarea', { className: 'form-textarea', id: 'taskDesc', placeholder: 'Task details...', textContent: existing?.description || '' })
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { innerHTML: 'Project <span class="required">*</span>' }),
            (() => {
                const sel = el('select', { className: 'form-select', id: 'taskProject' });
                if (DATA.projects.length === 0) {
                    sel.appendChild(el('option', { value: '', textContent: '— No projects yet —' }));
                } else {
                    DATA.projects.forEach(p => {
                        const opt = el('option', { value: p.id, textContent: p.name });
                        if (projectId === p.id || existing?.projectId === p.id) opt.selected = true;
                        sel.appendChild(opt);
                    });
                }
                return sel;
            })()
        ]),
        el('div', { className: 'form-row' }, [
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'Due Date' }),
                el('input', { className: 'form-input', id: 'taskDue', type: 'date', value: existing?.dueDate || '' })
            ]),
            el('div', { className: 'form-group' }, [
                el('label', { textContent: 'Priority' }),
                (() => {
                    const sel = el('select', { className: 'form-select', id: 'taskPriority' });
                    ['High','Medium','Low'].forEach(s => {
                        const opt = el('option', { value: s.toLowerCase(), textContent: s });
                        if (existing?.priority === s.toLowerCase()) opt.selected = true;
                        sel.appendChild(opt);
                    });
                    return sel;
                })()
            ])
        ]),
        el('div', { className: 'form-actions' }, [
            el('button', { className: 'btn-outline', type: 'button', textContent: 'Cancel', onClick: closeModal }),
            el('button', { className: 'btn-primary', type: 'submit', textContent: isEdit ? 'Save Task' : 'Add Task' })
        ])
    ]);

    form.addEventListener('submit', e => {
        e.preventDefault();
        const name = $('#taskName').value.trim();
        const pId = $('#taskProject').value;
        if (!name || !pId) return;

        const proj = DATA.projects.find(p => p.id === pId);
        if (!proj) return;

        if (isEdit) {
            Object.assign(existing, {
                name,
                description: $('#taskDesc').value.trim(),
                dueDate: $('#taskDue').value,
                priority: $('#taskPriority').value,
            });
            addActivity(`Updated task <strong>${name}</strong> in ${proj.name}`);
        } else {
            proj.tasks.push({
                id: genId(),
                name,
                description: $('#taskDesc').value.trim(),
                dueDate: $('#taskDue').value,
                priority: $('#taskPriority').value,
                completed: false,
                createdAt: new Date().toISOString()
            });
            addActivity(`Added task <strong>${name}</strong> to ${proj.name}`);
        }
        saveData();
        closeModal();
        renderAll();
    });

    openModal(isEdit ? 'Edit Task' : 'New Task', form);
    setTimeout(() => $('#taskName').focus(), 100);
}

function toggleTask(projectId, taskId) {
    const proj = DATA.projects.find(p => p.id === projectId);
    if (!proj) return;
    const task = proj.tasks.find(t => t.id === taskId);
    if (!task) return;
    task.completed = !task.completed;
    addActivity(`${task.completed ? 'Completed' : 'Reopened'} task <strong>${task.name}</strong>`);
    saveData();
    renderAll();
}

function deleteTask(projectId, taskId) {
    const proj = DATA.projects.find(p => p.id === projectId);
    if (!proj) return;
    const task = proj.tasks.find(t => t.id === taskId);
    if (!task) return;
    proj.tasks = proj.tasks.filter(t => t.id !== taskId);
    addActivity(`Deleted task <strong>${task.name}</strong>`);
    saveData();
    renderAll();
}

// ===== NOTE CRUD =====
const NOTE_COLORS = ['#8b5cf6','#3b82f6','#10b981','#f59e0b','#ec4899','#06b6d4'];

function openNoteModal(existing = null) {
    const isEdit = !!existing;
    const form = el('form', { id: 'noteForm' }, [
        el('div', { className: 'form-group' }, [
            el('label', { innerHTML: 'Title <span class="required">*</span>' }),
            el('input', { className: 'form-input', id: 'noteTitle', type: 'text', placeholder: 'Note title...', value: existing?.title || '', required: 'true' })
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { textContent: 'Content' }),
            el('textarea', { className: 'form-textarea', id: 'noteContent', placeholder: 'Write your thoughts...', textContent: existing?.content || '', style: 'min-height:140px' })
        ]),
        el('div', { className: 'form-group' }, [
            el('label', { textContent: 'Color' }),
            (() => {
                const wrap = el('div', { className: 'color-options' });
                NOTE_COLORS.forEach(c => {
                    const dot = el('div', {
                        className: `color-option${(existing?.color||NOTE_COLORS[0])===c?' selected':''}`,
                        style: `background:${c}`,
                        'data-color': c,
                        onClick: () => {
                            $$('.color-option', wrap).forEach(d => d.classList.remove('selected'));
                            dot.classList.add('selected');
                        }
                    });
                    wrap.appendChild(dot);
                });
                return wrap;
            })()
        ]),
        el('div', { className: 'form-actions' }, [
            el('button', { className: 'btn-outline', type: 'button', textContent: 'Cancel', onClick: closeModal }),
            el('button', { className: 'btn-primary', type: 'submit', textContent: isEdit ? 'Save Note' : 'Add Note' })
        ])
    ]);

    form.addEventListener('submit', e => {
        e.preventDefault();
        const title = $('#noteTitle').value.trim();
        if (!title) return;
        const color = $('.color-option.selected')?.dataset.color || NOTE_COLORS[0];

        if (isEdit) {
            Object.assign(existing, { title, content: $('#noteContent').value.trim(), color, updatedAt: new Date().toISOString() });
            addActivity(`Updated note <strong>${title}</strong>`);
        } else {
            DATA.notes.push({ id: genId(), title, content: $('#noteContent').value.trim(), color, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
            addActivity(`Created note <strong>${title}</strong>`);
        }
        saveData();
        closeModal();
        renderAll();
    });

    openModal(isEdit ? 'Edit Note' : 'New Note', form);
    setTimeout(() => $('#noteTitle').focus(), 100);
}

function deleteNote(id) {
    const note = DATA.notes.find(n => n.id === id);
    if (!note) return;
    if (!confirm(`Delete note "${note.title}"?`)) return;
    DATA.notes = DATA.notes.filter(n => n.id !== id);
    addActivity(`Deleted note <strong>${note.title}</strong>`);
    saveData();
    closeDetail();
    renderAll();
}

// ===== Rendering =====
function renderAll() {
    renderDashboard();
    renderProjects();
    renderCalendar();
    renderTimeline();
    renderNotes();
    updatePendingFilter();
}

function renderCurrentView() {
    switch (currentView) {
        case 'dashboard': renderDashboard(); break;
        case 'projects': renderProjects(); break;
        case 'calendar': renderCalendar(); break;
        case 'timeline': renderTimeline(); break;
        case 'notes': renderNotes(); break;
    }
}

// ===== Dashboard =====
function getAllTasks() {
    const all = [];
    DATA.projects.forEach(p => {
        p.tasks.forEach(t => {
            all.push({ ...t, projectId: p.id, projectName: p.name, projectColor: p.color });
        });
    });
    return all;
}

function renderDashboard() {
    // Date
    const now = new Date();
    $('#dashboardDate').textContent = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

    const allTasks = getAllTasks();
    const pending = allTasks.filter(t => !t.completed);
    const overdue = pending.filter(t => isOverdue(t.dueDate));
    const completed = allTasks.filter(t => t.completed);
    const activeProjects = DATA.projects.filter(p => p.status !== 'completed');

    // Stats
    $('#statProjects').textContent = activeProjects.length;
    $('#statTasks').textContent = pending.length;
    $('#statOverdue').textContent = overdue.length;
    $('#statCompleted').textContent = completed.length;

    // Pending list
    renderPendingList('all');

    // Upcoming deadlines
    renderUpcomingDeadlines();

    // Activity
    renderActivityFeed();

    // Progress
    renderProgressOverview();
}

function renderPendingList(filterProjectId) {
    const container = $('#pendingList');
    let tasks = getAllTasks().filter(t => !t.completed);
    if (filterProjectId !== 'all') {
        tasks = tasks.filter(t => t.projectId === filterProjectId);
    }

    // Sort: overdue first, then by due date
    tasks.sort((a, b) => {
        const aOver = isOverdue(a.dueDate) ? 0 : 1;
        const bOver = isOverdue(b.dueDate) ? 0 : 1;
        if (aOver !== bOver) return aOver - bOver;
        if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
    });

    if (tasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="material-icons-round">inbox</span><p>No pending tasks</p></div>';
        return;
    }

    container.innerHTML = '';
    tasks.forEach(t => {
        const item = el('div', { className: 'task-item', onClick: () => openTaskDetail(t.projectId, t.id) }, [
            el('div', {
                className: `task-checkbox${t.completed?' checked':''}`,
                onClick: e => { e.stopPropagation(); toggleTask(t.projectId, t.id); }
            }),
            el('div', { className: 'task-info' }, [
                el('div', { className: 'task-title', textContent: t.name }),
                el('div', { className: 'task-meta' }, [
                    el('span', { className: `task-badge ${t.priority}`, textContent: t.priority }),
                    ...(t.dueDate ? [
                        el('span', { className: `task-date${isOverdue(t.dueDate)?' overdue':''}`, innerHTML: `<span class="material-icons-round">schedule</span> ${fmtDate(t.dueDate)}` })
                    ] : []),
                    el('span', { className: 'task-project-tag', textContent: t.projectName })
                ])
            ])
        ]);
        container.appendChild(item);
    });
}

function updatePendingFilter() {
    const sel = $('#pendingFilter');
    const val = sel.value;
    sel.innerHTML = '<option value="all">All Projects</option>';
    DATA.projects.forEach(p => {
        sel.appendChild(el('option', { value: p.id, textContent: p.name }));
    });
    sel.value = val || 'all';
}

$('#pendingFilter').addEventListener('change', function() {
    renderPendingList(this.value);
});

function renderUpcomingDeadlines() {
    const container = $('#upcomingDeadlines');
    const today = new Date();
    today.setHours(0,0,0,0);

    let deadlines = [];
    DATA.projects.forEach(p => {
        if (p.endDate) {
            deadlines.push({ name: p.name + ' (Project Deadline)', date: p.endDate, project: p.name, isProject: true, id: p.id });
        }
        p.tasks.filter(t => !t.completed && t.dueDate).forEach(t => {
            deadlines.push({ name: t.name, date: t.dueDate, project: p.name, isProject: false, projectId: p.id, taskId: t.id });
        });
    });

    deadlines.sort((a, b) => new Date(a.date) - new Date(b.date));
    // Show next 10
    deadlines = deadlines.slice(0, 10);

    if (deadlines.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="material-icons-round">event_available</span><p>No upcoming deadlines</p></div>';
        return;
    }

    container.innerHTML = '';
    deadlines.forEach(dl => {
        const d = new Date(dl.date);
        const over = isOverdue(dl.date);
        const item = el('div', {
            className: 'deadline-item',
            onClick: () => {
                if (dl.isProject) openProjectDetail(dl.id);
                else openTaskDetail(dl.projectId, dl.taskId);
            }
        }, [
            el('div', { className: `deadline-date-box${over?' overdue':''}` }, [
                el('span', { className: 'day', textContent: d.getDate() }),
                el('span', { className: 'month', textContent: MONTHS_SHORT[d.getMonth()] })
            ]),
            el('div', { className: 'deadline-info' }, [
                el('div', { className: 'deadline-title', textContent: dl.name }),
                el('div', { className: 'deadline-project', textContent: dl.project })
            ])
        ]);
        container.appendChild(item);
    });
}

function renderActivityFeed() {
    const container = $('#activityFeed');
    if (DATA.activity.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="material-icons-round">explore</span><p>Start adding projects to see activity</p></div>';
        return;
    }
    container.innerHTML = '';
    DATA.activity.slice(0, 15).forEach(a => {
        container.appendChild(el('div', { className: 'activity-item' }, [
            el('div', { className: 'activity-dot' }),
            el('div', {}, [
                el('div', { className: 'activity-text', innerHTML: a.text }),
                el('div', { className: 'activity-time', textContent: relativeTime(a.time) })
            ])
        ]));
    });
}

function renderProgressOverview() {
    const container = $('#progressOverview');
    const activeProjects = DATA.projects.filter(p => p.tasks.length > 0);

    if (activeProjects.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="material-icons-round">analytics</span><p>Add tasks to projects to see progress</p></div>';
        return;
    }

    container.innerHTML = '';
    activeProjects.forEach(p => {
        const total = p.tasks.length;
        const done = p.tasks.filter(t => t.completed).length;
        const pct = total ? Math.round((done / total) * 100) : 0;

        container.appendChild(el('div', { className: 'progress-item' }, [
            el('div', { className: 'progress-item-header' }, [
                el('span', { className: 'progress-item-name', textContent: p.name }),
                el('span', { className: 'progress-item-pct', textContent: `${done}/${total} (${pct}%)` })
            ]),
            el('div', { className: 'progress-bar-bg' }, [
                el('div', { className: 'progress-bar-fill', style: `width:${pct}%` })
            ])
        ]));
    });
}

// ===== Projects View =====
function renderProjects() {
    const grid = $('#projectsGrid');
    if (DATA.projects.length === 0) {
        grid.innerHTML = '<div class="empty-state large"><span class="material-icons-round">rocket_launch</span><h3>No projects yet</h3><p>Create your first project to start tracking progress</p></div>';
        return;
    }

    grid.innerHTML = '';
    grid.classList.add('drag-container');
    DATA.projects.forEach(p => {
        const total = p.tasks.length;
        const done = p.tasks.filter(t => t.completed).length;
        const sizeClass = p.size && p.size !== 'normal' ? ` size-${p.size}` : '';

        const card = el('div', {
            className: `project-card draggable-item resizable-card${sizeClass}`,
            'data-color': p.color,
            'data-id': p.id,
            onClick: (e) => { if (!e.target.closest('.drag-handle') && !e.target.closest('.resize-handle') && !e.target.closest('.size-picker')) openProjectDetail(p.id); }
        }, [
            el('span', { className: 'drag-handle material-icons-round', textContent: 'drag_indicator' }),
            el('div', { className: 'project-card-header' }, [
                el('div', { className: 'project-card-title', textContent: p.name }),
                el('span', { className: `project-card-status ${p.status}`, textContent: p.status.replace('-',' ') })
            ]),
            el('div', { className: 'project-card-desc', textContent: p.description || 'No description' }),
            el('div', { className: 'project-card-footer' }, [
                el('span', { className: 'project-card-tasks', innerHTML: `<span class="material-icons-round">check_circle_outline</span> ${done}/${total} tasks` }),
                el('span', { className: 'project-card-dates', textContent: p.startDate && p.endDate ? `${fmtDateShort(p.startDate)} — ${fmtDateShort(p.endDate)}` : (p.startDate ? `Started ${fmtDateShort(p.startDate)}` : '') })
            ]),
            createResizeHandle(p.id, p.size || 'normal', 'project')
        ]);
        grid.appendChild(card);
    });
    initDragAndDrop(grid, 'projects');
}

$('#addProjectBtn').addEventListener('click', () => openProjectModal());

function openProjectDetail(projId) {
    const proj = DATA.projects.find(p => p.id === projId);
    if (!proj) return;

    const total = proj.tasks.length;
    const done = proj.tasks.filter(t => t.completed).length;
    const pct = total ? Math.round((done/total)*100) : 0;

    const content = el('div', {}, [
        // Info
        el('div', { className: 'detail-section' }, [
            el('div', { className: 'detail-section-title', textContent: 'Project Info' }),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Status' }),
                el('div', { className: 'detail-field-value', innerHTML: `<span class="project-card-status ${proj.status}">${proj.status.replace('-',' ')}</span>` })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Description' }),
                el('div', { className: 'detail-field-value', textContent: proj.description || '—' })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Timeline' }),
                el('div', { className: 'detail-field-value', textContent: `${fmtDate(proj.startDate)} → ${fmtDate(proj.endDate)}` })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Priority' }),
                el('div', { className: 'detail-field-value', innerHTML: `<span class="task-badge ${proj.priority}">${proj.priority}</span>` })
            ]),
            // Progress bar
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Progress' }),
                el('div', { className: 'progress-bar-bg', style: 'margin-top:6px' }, [
                    el('div', { className: 'progress-bar-fill', style: `width:${pct}%` })
                ]),
                el('div', { className: 'detail-field-value', style: 'font-size:0.8rem;color:var(--text-muted);margin-top:4px', textContent: `${done}/${total} tasks completed (${pct}%)` })
            ]),
        ]),

        // Tasks
        el('div', { className: 'detail-section' }, [
            el('div', { className: 'detail-section-title', textContent: 'Tasks' }),
            (() => {
                const list = el('div', { className: 'detail-task-list' });
                if (proj.tasks.length === 0) {
                    list.appendChild(el('div', { className: 'empty-state', innerHTML: '<span class="material-icons-round">task_alt</span><p>No tasks yet</p>' }));
                } else {
                    proj.tasks.forEach(t => {
                        const tItem = el('div', { className: `task-item${t.completed?' completed':''}` }, [
                            el('div', {
                                className: `task-checkbox${t.completed?' checked':''}`,
                                onClick: () => { toggleTask(proj.id, t.id); openProjectDetail(proj.id); }
                            }),
                            el('div', { className: 'task-info', onClick: () => { closeDetail(); setTimeout(() => openTaskDetail(proj.id, t.id), 300); } }, [
                                el('div', { className: 'task-title', textContent: t.name }),
                                el('div', { className: 'task-meta' }, [
                                    el('span', { className: `task-badge ${t.priority}`, textContent: t.priority }),
                                    ...(t.dueDate ? [el('span', { className: `task-date${isOverdue(t.dueDate)&&!t.completed?' overdue':''}`, textContent: fmtDate(t.dueDate) })] : [])
                                ])
                            ])
                        ]);
                        list.appendChild(tItem);
                    });
                }
                return list;
            })(),
            // Add task inline
            (() => {
                const wrap = el('div', { className: 'inline-task-add' });
                const input = el('input', { type: 'text', placeholder: 'Quick add task...' });
                const btn = el('button', { className: 'btn-primary', style: 'padding:8px 12px', innerHTML: '<span class="material-icons-round" style="font-size:18px">add</span>' });
                const addTask = () => {
                    const name = input.value.trim();
                    if (!name) return;
                    proj.tasks.push({
                        id: genId(), name, description: '', dueDate: '', priority: 'medium', completed: false, createdAt: new Date().toISOString()
                    });
                    addActivity(`Added task <strong>${name}</strong> to ${proj.name}`);
                    saveData();
                    input.value = '';
                    openProjectDetail(proj.id); // re-render
                    renderAll();
                };
                btn.addEventListener('click', addTask);
                input.addEventListener('keydown', e => { if (e.key === 'Enter') addTask(); });
                wrap.appendChild(input);
                wrap.appendChild(btn);
                return wrap;
            })(),
        ]),

        // Actions
        el('div', { className: 'detail-actions' }, [
            el('button', { className: 'btn-outline', onClick: () => { closeDetail(); openProjectModal(proj); }, innerHTML: '<span class="material-icons-round" style="font-size:16px">edit</span> Edit' }),
            el('button', { className: 'btn-outline', onClick: () => { closeDetail(); openTaskModal(proj.id); }, innerHTML: '<span class="material-icons-round" style="font-size:16px">add_task</span> Add Task' }),
            el('button', { className: 'btn-danger', onClick: () => deleteProject(proj.id), innerHTML: '<span class="material-icons-round" style="font-size:16px">delete</span> Delete' })
        ])
    ]);

    openDetail(proj.name, content);
}

function openTaskDetail(projectId, taskId) {
    const proj = DATA.projects.find(p => p.id === projectId);
    if (!proj) return;
    const task = proj.tasks.find(t => t.id === taskId);
    if (!task) return;

    const content = el('div', {}, [
        el('div', { className: 'detail-section' }, [
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Project' }),
                el('div', { className: 'detail-field-value', innerHTML: `<span class="task-project-tag">${proj.name}</span>` })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Status' }),
                el('div', { className: 'detail-field-value', innerHTML: task.completed ? '<span class="task-badge" style="background:rgba(16,185,129,0.15);color:var(--green)">Completed</span>' : '<span class="task-badge" style="background:rgba(59,130,246,0.15);color:var(--blue)">Pending</span>' })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Priority' }),
                el('div', { className: 'detail-field-value', innerHTML: `<span class="task-badge ${task.priority}">${task.priority}</span>` })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Due Date' }),
                el('div', { className: `detail-field-value${isOverdue(task.dueDate)&&!task.completed?' task-date overdue':''}`, textContent: fmtDate(task.dueDate) })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Description' }),
                el('div', { className: 'detail-field-value', textContent: task.description || '—' })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Created' }),
                el('div', { className: 'detail-field-value', textContent: fmtDate(task.createdAt) })
            ]),
        ]),
        el('div', { className: 'detail-actions' }, [
            el('button', {
                className: task.completed ? 'btn-outline' : 'btn-success',
                onClick: () => { toggleTask(projectId, taskId); openTaskDetail(projectId, taskId); },
                innerHTML: task.completed ? '<span class="material-icons-round" style="font-size:16px">undo</span> Reopen' : '<span class="material-icons-round" style="font-size:16px">check</span> Complete'
            }),
            el('button', { className: 'btn-outline', onClick: () => { closeDetail(); openTaskModal(projectId, task); }, innerHTML: '<span class="material-icons-round" style="font-size:16px">edit</span> Edit' }),
            el('button', { className: 'btn-danger', onClick: () => { deleteTask(projectId, taskId); closeDetail(); }, innerHTML: '<span class="material-icons-round" style="font-size:16px">delete</span> Delete' })
        ])
    ]);

    openDetail(task.name, content);
}

// ===== Calendar =====
let calYear, calMonth;
{
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth();
}

$('#calPrev').addEventListener('click', () => { calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; } renderCalendar(); });
$('#calNext').addEventListener('click', () => { calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; } renderCalendar(); });
$('#calToday').addEventListener('click', () => { const n = new Date(); calYear = n.getFullYear(); calMonth = n.getMonth(); renderCalendar(); });

function renderCalendar() {
    $('#calMonthLabel').textContent = `${MONTHS[calMonth]} ${calYear}`;

    const grid = $('#calendarGrid');
    grid.innerHTML = '';

    // Headers
    DAYS.forEach(d => grid.appendChild(el('div', { className: 'cal-header', textContent: d })));

    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const today = new Date();

    // Collect events for this month
    const events = {};
    DATA.projects.forEach(p => {
        if (p.endDate) {
            const d = new Date(p.endDate);
            if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
                const key = d.getDate();
                if (!events[key]) events[key] = [];
                events[key].push({ name: p.name, type: 'deadline', projectId: p.id });
            }
        }
        if (p.startDate) {
            const d = new Date(p.startDate);
            if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
                const key = d.getDate();
                if (!events[key]) events[key] = [];
                events[key].push({ name: p.name + ' starts', type: 'start', projectId: p.id });
            }
        }
        p.tasks.forEach(t => {
            if (t.dueDate) {
                const d = new Date(t.dueDate);
                if (d.getFullYear() === calYear && d.getMonth() === calMonth) {
                    const key = d.getDate();
                    if (!events[key]) events[key] = [];
                    events[key].push({ name: t.name, type: 'task', projectId: p.id, taskId: t.id });
                }
            }
        });
    });

    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        grid.appendChild(el('div', { className: 'cal-day empty' }));
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const isToday = isSameDay(new Date(calYear, calMonth, d), today);
        const dayEl = el('div', { className: `cal-day${isToday?' today':''}` }, [
            el('div', { className: 'cal-day-number', textContent: d })
        ]);

        if (events[d]) {
            events[d].slice(0, 3).forEach(ev => {
                const evEl = el('div', { className: `cal-event ${ev.type}`, textContent: ev.name });
                evEl.addEventListener('click', () => {
                    if (ev.taskId) openTaskDetail(ev.projectId, ev.taskId);
                    else openProjectDetail(ev.projectId);
                });
                dayEl.appendChild(evEl);
            });
            if (events[d].length > 3) {
                dayEl.appendChild(el('div', { className: 'cal-event task', textContent: `+${events[d].length - 3} more` }));
            }
        }

        grid.appendChild(dayEl);
    }
}

// ===== Timeline =====
let tlOffset = 0; // weeks offset from current
const TL_DAYS = 28; // show 4 weeks

$('#tlPrev').addEventListener('click', () => { tlOffset--; renderTimeline(); });
$('#tlNext').addEventListener('click', () => { tlOffset++; renderTimeline(); });

function renderTimeline() {
    const wrapper = $('#timelineWrapper');
    const projectsWithDates = DATA.projects.filter(p => p.startDate);

    if (projectsWithDates.length === 0) {
        wrapper.innerHTML = '<div class="empty-state large"><span class="material-icons-round">view_timeline</span><h3>No projects to display</h3><p>Add projects with start/end dates to see the timeline</p></div>';
        return;
    }

    const today = new Date();
    today.setHours(0,0,0,0);
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() + (tlOffset * 7) - 7);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + TL_DAYS);

    $('#tlRangeLabel').textContent = `${fmtDate(startDate.toISOString())} — ${fmtDate(endDate.toISOString())}`;

    // Build chart
    const chart = el('div', { className: 'timeline-chart' });

    // Header
    const header = el('div', { className: 'timeline-header' });
    header.appendChild(el('div', { className: 'timeline-label-col', textContent: 'Project' }));
    const dates = el('div', { className: 'timeline-dates' });

    for (let i = 0; i < TL_DAYS; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const isT = isSameDay(d, today);
        dates.appendChild(el('div', {
            className: `timeline-date-col${isT?' today':''}`,
            textContent: `${d.getDate()}\n${MONTHS_SHORT[d.getMonth()]}`
        }));
    }
    header.appendChild(dates);
    chart.appendChild(header);

    // Rows
    projectsWithDates.forEach(p => {
        const row = el('div', { className: 'timeline-row' });
        row.appendChild(el('div', { className: 'timeline-row-label', textContent: p.name }));

        const barsWrap = el('div', { className: 'timeline-row-bars' });

        const pStart = new Date(p.startDate);
        pStart.setHours(0,0,0,0);
        const pEnd = p.endDate ? new Date(p.endDate) : new Date(pStart.getTime() + 7 * 86400000);
        pEnd.setHours(0,0,0,0);

        const colWidth = 100 / TL_DAYS;
        const startOffset = daysBetween(startDate, pStart);
        const duration = daysBetween(pStart, pEnd) + 1;

        const left = Math.max(0, startOffset) * colWidth;
        const right = Math.min(TL_DAYS, startOffset + duration) * colWidth;
        const barWidth = right - left;

        if (barWidth > 0 && left < 100) {
            const bar = el('div', {
                className: `timeline-bar ${p.color}`,
                style: `left:${left}%;width:${Math.max(barWidth, colWidth)}%`,
                textContent: p.name,
                onClick: () => openProjectDetail(p.id)
            });
            barsWrap.appendChild(bar);
        }

        // Today line
        const todayOffset = daysBetween(startDate, today);
        if (todayOffset >= 0 && todayOffset < TL_DAYS) {
            barsWrap.appendChild(el('div', {
                className: 'timeline-today-line',
                style: `left:${(todayOffset + 0.5) * colWidth}%`
            }));
        }

        row.appendChild(barsWrap);
        chart.appendChild(row);
    });

    wrapper.innerHTML = '';
    wrapper.appendChild(chart);
}

// ===== Notes =====
function renderNotes() {
    const grid = $('#notesGrid');
    if (DATA.notes.length === 0) {
        grid.innerHTML = '<div class="empty-state large"><span class="material-icons-round">edit_note</span><h3>No notes yet</h3><p>Jot down quick ideas, reminders, or thoughts</p></div>';
        return;
    }

    grid.innerHTML = '';
    grid.classList.add('drag-container');
    DATA.notes.forEach(n => {
        const sizeClass = n.size && n.size !== 'normal' ? ` size-${n.size}` : '';
        const card = el('div', {
            className: `note-card draggable-item resizable-card${sizeClass}`,
            'data-id': n.id,
            onClick: (e) => { if (!e.target.closest('.drag-handle') && !e.target.closest('.resize-handle') && !e.target.closest('.size-picker')) openNoteDetail(n.id); }
        }, [
            el('span', { className: 'drag-handle material-icons-round', textContent: 'drag_indicator' }),
            el('div', { className: 'note-card-title', textContent: n.title }),
            el('div', { className: 'note-card-body', textContent: n.content || 'No content' }),
            el('div', { className: 'note-card-footer' }, [
                el('span', { textContent: relativeTime(n.updatedAt) }),
                el('div', { className: 'note-color-dot', style: `background:${n.color}` })
            ]),
            createResizeHandle(n.id, n.size || 'normal', 'note')
        ]);
        grid.appendChild(card);
    });
    initDragAndDrop(grid, 'notes');
}

$('#addNoteBtn').addEventListener('click', () => openNoteModal());

function openNoteDetail(noteId) {
    const note = DATA.notes.find(n => n.id === noteId);
    if (!note) return;

    const content = el('div', {}, [
        el('div', { className: 'detail-section' }, [
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Content' }),
                el('div', { className: 'detail-field-value', style: 'white-space:pre-wrap;line-height:1.7', textContent: note.content || '—' })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Created' }),
                el('div', { className: 'detail-field-value', textContent: fmtDate(note.createdAt) })
            ]),
            el('div', { className: 'detail-field' }, [
                el('label', { textContent: 'Last Updated' }),
                el('div', { className: 'detail-field-value', textContent: fmtDate(note.updatedAt) })
            ]),
        ]),
        el('div', { className: 'detail-actions' }, [
            el('button', { className: 'btn-outline', onClick: () => { closeDetail(); openNoteModal(note); }, innerHTML: '<span class="material-icons-round" style="font-size:16px">edit</span> Edit' }),
            el('button', { className: 'btn-danger', onClick: () => deleteNote(note.id), innerHTML: '<span class="material-icons-round" style="font-size:16px">delete</span> Delete' })
        ])
    ]);

    openDetail(note.title, content);
}

// ===== Search =====
const searchInput = $('#globalSearch');
let searchResults = null;

searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    hideSearch();
    if (q.length < 2) return;

    const results = [];

    // Search projects
    DATA.projects.forEach(p => {
        if (p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q))) {
            results.push({ name: p.name, type: 'Project', icon: 'folder_special', action: () => openProjectDetail(p.id) });
        }
        // Search tasks
        p.tasks.forEach(t => {
            if (t.name.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q))) {
                results.push({ name: t.name, type: `Task in ${p.name}`, icon: 'task_alt', action: () => openTaskDetail(p.id, t.id) });
            }
        });
    });

    // Search notes
    DATA.notes.forEach(n => {
        if (n.title.toLowerCase().includes(q) || (n.content && n.content.toLowerCase().includes(q))) {
            results.push({ name: n.title, type: 'Note', icon: 'sticky_note_2', action: () => openNoteDetail(n.id) });
        }
    });

    if (results.length === 0) return;

    searchResults = el('div', { className: 'search-results active' });
    results.slice(0, 10).forEach(r => {
        searchResults.appendChild(el('div', {
            className: 'search-result-item',
            onClick: () => { hideSearch(); searchInput.value = ''; r.action(); }
        }, [
            el('span', { className: 'material-icons-round', textContent: r.icon }),
            el('div', { className: 'search-result-info' }, [
                el('div', { className: 'search-result-name', textContent: r.name }),
                el('div', { className: 'search-result-type', textContent: r.type })
            ])
        ]));
    });

    $('#mainContent').appendChild(searchResults);
});

function hideSearch() {
    if (searchResults) { searchResults.remove(); searchResults = null; }
}

document.addEventListener('click', e => {
    if (!e.target.closest('.topbar-search') && !e.target.closest('.search-results')) hideSearch();
});

// ===== Drag & Drop Engine (macOS-style) =====
function initDragAndDrop(container, dataKey) {
    let draggedEl = null;
    let placeholder = null;
    let startX, startY, offsetX, offsetY;
    let isDragging = false;
    const DRAG_THRESHOLD = 5;

    container.addEventListener('pointerdown', onPointerDown);

    function onPointerDown(e) {
        const handle = e.target.closest('.drag-handle');
        if (!handle) return;
        const item = handle.closest('.draggable-item');
        if (!item) return;

        e.preventDefault();
        startX = e.clientX;
        startY = e.clientY;
        draggedEl = item;
        isDragging = false;

        // Calculate offset from item's top-left
        const rect = item.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;

        document.addEventListener('pointermove', onPointerMove);
        document.addEventListener('pointerup', onPointerUp);
    }

    function onPointerMove(e) {
        if (!draggedEl) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!isDragging) {
            if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
            isDragging = true;
            startDrag(e);
        }

        // Move the dragged element
        draggedEl.style.left = (e.clientX - offsetX) + 'px';
        draggedEl.style.top = (e.clientY - offsetY) + 'px';

        // Find drop target
        const items = [...container.querySelectorAll('.draggable-item:not(.dragging)')];
        let closest = null;
        let closestDist = Infinity;

        items.forEach(item => {
            const rect = item.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const dist = Math.hypot(e.clientX - centerX, e.clientY - centerY);
            if (dist < closestDist) {
                closestDist = dist;
                closest = item;
            }
        });

        if (closest && placeholder) {
            const rect = closest.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (e.clientY < midY) {
                container.insertBefore(placeholder, closest);
            } else {
                container.insertBefore(placeholder, closest.nextSibling);
            }
        }
    }

    function startDrag(e) {
        const rect = draggedEl.getBoundingClientRect();

        // Create placeholder
        placeholder = document.createElement('div');
        placeholder.className = 'drag-placeholder';
        placeholder.style.width = rect.width + 'px';
        placeholder.style.height = rect.height + 'px';
        // Copy grid sizing
        const cs = getComputedStyle(draggedEl);
        placeholder.style.gridColumn = cs.gridColumn;
        placeholder.style.gridRow = cs.gridRow;

        draggedEl.parentNode.insertBefore(placeholder, draggedEl);

        // Float the item
        draggedEl.classList.add('dragging');
        draggedEl.style.position = 'fixed';
        draggedEl.style.width = rect.width + 'px';
        draggedEl.style.height = rect.height + 'px';
        draggedEl.style.left = rect.left + 'px';
        draggedEl.style.top = rect.top + 'px';
        draggedEl.style.margin = '0';
        draggedEl.style.zIndex = '1000';

        document.body.style.cursor = 'grabbing';
    }

    function onPointerUp() {
        document.removeEventListener('pointermove', onPointerMove);
        document.removeEventListener('pointerup', onPointerUp);

        if (!isDragging || !draggedEl) {
            draggedEl = null;
            return;
        }

        // Insert element at placeholder position
        if (placeholder && placeholder.parentNode) {
            placeholder.parentNode.insertBefore(draggedEl, placeholder);
            placeholder.remove();
        }

        // Reset styles
        draggedEl.classList.remove('dragging');
        draggedEl.style.position = '';
        draggedEl.style.width = '';
        draggedEl.style.height = '';
        draggedEl.style.left = '';
        draggedEl.style.top = '';
        draggedEl.style.margin = '';
        draggedEl.style.zIndex = '';

        document.body.style.cursor = '';

        // Persist new order
        persistOrder(container, dataKey);

        draggedEl = null;
        placeholder = null;
        isDragging = false;
    }
}

function persistOrder(container, dataKey) {
    const ids = [...container.querySelectorAll('.draggable-item')].map(el => el.dataset.id).filter(Boolean);
    if (ids.length === 0) return;

    if (dataKey === 'projects') {
        const reordered = [];
        ids.forEach(id => {
            const item = DATA.projects.find(p => p.id === id);
            if (item) reordered.push(item);
        });
        // Add any not found (shouldn't happen)
        DATA.projects.forEach(p => { if (!reordered.includes(p)) reordered.push(p); });
        DATA.projects = reordered;
    } else if (dataKey === 'notes') {
        const reordered = [];
        ids.forEach(id => {
            const item = DATA.notes.find(n => n.id === id);
            if (item) reordered.push(item);
        });
        DATA.notes.forEach(n => { if (!reordered.includes(n)) reordered.push(n); });
        DATA.notes = reordered;
    }
    saveData();
}

// ===== Resize System =====
const SIZES = [
    { key: 'normal', label: 'Normal', icon: 'crop_square' },
    { key: 'wide',   label: 'Wide',   icon: 'crop_landscape' },
    { key: 'tall',   label: 'Tall',   icon: 'crop_portrait' },
    { key: 'large',  label: 'Large',  icon: 'crop_free' }
];

function createResizeHandle(itemId, currentSize, type) {
    const wrap = el('div', { className: 'resize-wrapper' });
    // Aggressively stop all events from bubbling to the parent card
    ['click', 'mousedown', 'pointerdown'].forEach(evt => {
        wrap.addEventListener(evt, (e) => e.stopPropagation());
    });

    const handle = el('span', {
        className: 'resize-handle material-icons-round',
        textContent: 'aspect_ratio',
        onClick: (e) => {
            e.stopPropagation();
            e.preventDefault();
            // Close any other open size pickers
            $$('.size-picker.active').forEach(sp => sp.classList.remove('active'));
            const existing = wrap.querySelector('.size-picker');
            if (existing) {
                existing.classList.toggle('active');
                return;
            }
            const picker = el('div', { className: 'size-picker active' });
            SIZES.forEach(s => {
                const btn = el('button', {
                    className: `size-option${currentSize === s.key ? ' current' : ''}`,
                    onClick: (ev) => {
                        ev.stopPropagation();
                        ev.preventDefault();
                        setItemSize(itemId, s.key, type);
                        picker.remove();
                    }
                }, [
                    el('span', { className: 'material-icons-round', textContent: s.icon }),
                    s.label
                ]);
                picker.appendChild(btn);
            });
            wrap.appendChild(picker);
        }
    });
    wrap.appendChild(handle);
    return wrap;
}

function setItemSize(itemId, size, type) {
    if (type === 'project') {
        const proj = DATA.projects.find(p => p.id === itemId);
        if (proj) proj.size = size;
    } else if (type === 'note') {
        const note = DATA.notes.find(n => n.id === itemId);
        if (note) note.size = size;
    }
    saveData();
    // Defer render to next frame so the click event finishes on the old DOM
    requestAnimationFrame(() => renderAll());
}

// Close size picker on outside click
document.addEventListener('click', (e) => {
    if (!e.target.closest('.resize-handle') && !e.target.closest('.size-picker')) {
        $$('.size-picker.active').forEach(sp => sp.classList.remove('active'));
    }
});

// ===== Init =====
renderAll();

})();
