(() => {
  const KEY = 'oibsip-todo-v1';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);

  const form = $('#add-form'), input = $('#task-input'), msg = $('#form-msg');
  const pendingList = $('#pending-list'), doneList = $('#done-list');

  /* ---------- state + localStorage ---------- */
  // task = { id, text, createdAt (ms), completedAt (ms | null) }
  let tasks = load();
  let editingId = null;   // which task is being edited inline
  let freshId = null;     // which task should play the "pop in" animation

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(data) ? data.filter((t) => t && typeof t.id === 'string' && typeof t.text === 'string') : [];
    } catch { return []; }          // corrupted JSON or storage blocked
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); }
    catch { /* storage unavailable: the app still works for this session */ }
  }

  /* ---------- helpers ---------- */
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmt = (ms) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(ms);
  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;   // textContent (not innerHTML) keeps user text safe
    return n;
  }
  function iconBtn(label, symbol, cls, onClick) {
    const b = el('button', 'icon ' + cls, symbol);
    b.type = 'button'; b.setAttribute('aria-label', label); b.title = label;
    b.addEventListener('click', onClick);
    return b;
  }
  function timeTag(prefix, ms) {
    const t = el('time', null, prefix + ' ' + fmt(ms));
    t.dateTime = new Date(ms).toISOString();
    return t;
  }

  /* ---------- actions ---------- */
  function addTask(text) {
    const task = { id: newId(), text, createdAt: Date.now(), completedAt: null };
    tasks.push(task); freshId = task.id;
    save(); render();
  }
  function toggle(id) {
    const t = tasks.find((x) => x.id === id);
    t.completedAt = t.completedAt ? null : Date.now();
    freshId = id; save(); render();
  }
  function remove(id, li) {
    li.classList.add('leaving');
    setTimeout(() => { tasks = tasks.filter((t) => t.id !== id); if (editingId === id) editingId = null; save(); render(); }, reduce ? 0 : 220);
  }
  function startEdit(id) { editingId = id; render(); }
  function cancelEdit() { editingId = null; render(); }
  function saveEdit(id, field) {
    const text = field.value.trim();
    if (!text) { field.classList.add('invalid'); setTimeout(() => field.classList.remove('invalid'), 400); field.focus(); return; }
    tasks.find((t) => t.id === id).text = text;
    editingId = null; save(); render();
  }

  /* ---------- rendering ---------- */
  function taskItem(t) {
    const done = !!t.completedAt;
    const li = el('li', 'task' + (done ? ' done' : '') + (t.id === freshId ? ' enter' : ''));

    const check = el('input', 'check');
    check.type = 'checkbox'; check.checked = done;
    check.setAttribute('aria-label', (done ? 'Mark as pending: ' : 'Mark complete: ') + t.text);
    check.addEventListener('change', () => toggle(t.id));

    const body = el('div', 'body');
    const actions = el('div', 'actions');

    if (editingId === t.id) {
      const field = el('input', 'edit-input'); field.type = 'text'; field.value = t.text; field.maxLength = 120;
      field.setAttribute('aria-label', 'Edit task');
      field.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); saveEdit(t.id, field); }
        if (e.key === 'Escape') cancelEdit();
      });
      body.append(field);
      actions.append(iconBtn('Save changes', '✓', 'ok', () => saveEdit(t.id, field)), iconBtn('Cancel editing', '↩', '', cancelEdit));
    } else {
      body.append(el('span', 'text', t.text));
      const meta = el('span', 'meta');
      meta.append(timeTag('Added', t.createdAt));
      if (done) { meta.append(' · '); meta.append(timeTag('Completed', t.completedAt)); }
      body.append(meta);
      actions.append(iconBtn('Edit task', '✎', '', () => startEdit(t.id)), iconBtn('Delete task', '✕', 'del', () => remove(t.id, li)));
    }
    li.append(check, body, actions);
    return li;
  }

  function fill(ul, items, emptyText) {
    ul.replaceChildren();
    if (!items.length) { ul.append(el('li', 'empty', emptyText)); return; }
    items.forEach((t) => ul.append(taskItem(t)));
  }

  function render() {
    const pending = tasks.filter((t) => !t.completedAt).sort((a, b) => b.createdAt - a.createdAt);
    const done = tasks.filter((t) => t.completedAt).sort((a, b) => b.completedAt - a.completedAt);

    fill(pendingList, pending, 'All clear! Add a task above to get started.');
    fill(doneList, done, 'Nothing completed yet. Finish a task and it will show up here.');

    $('#pending-count').textContent = pending.length + ' pending';
    $('#done-count').textContent = done.length + ' completed';
    $('#clear-done').hidden = done.length === 0;

    const total = tasks.length;
    $('#bar').style.width = (total ? Math.round((done.length / total) * 100) : 0) + '%';
    $('#summary').textContent = total
      ? (done.length === total ? 'Everything is done. Nice work!' : `${done.length} of ${total} tasks done`)
      : 'No tasks yet';

    freshId = null;
    const ef = document.querySelector('.edit-input');
    if (ef) { ef.focus(); ef.setSelectionRange(ef.value.length, ef.value.length); }
  }

  /* ---------- events ---------- */
  function setMsg(text) { msg.textContent = text; input.setAttribute('aria-invalid', text ? 'true' : 'false'); }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { setMsg('Please type a task first.'); input.focus(); return; }
    setMsg(''); addTask(text); input.value = ''; input.focus();
  });
  input.addEventListener('input', () => { if (msg.textContent) setMsg(''); });

  $('#clear-done').addEventListener('click', () => {
    if (confirm('Delete all completed tasks? This cannot be undone.')) {
      tasks = tasks.filter((t) => !t.completedAt); save(); render();
    }
  });

  $('#today').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  render();
})();
