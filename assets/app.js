/* To Do calendar: data lives in localStorage, with a daily JSON backup
   written to a folder you choose (File System Access API, Chrome/Edge). */
(() => {
  'use strict';

  // ---------- Constants ----------
  const STORAGE_KEY = 'todoCalendar.v1';
  const VIEW_KEY = 'todoCalendar.view';
  const BACKUPS_TO_KEEP = 30;
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const DEFAULT_MONTH_COLORS = [
    '#a4c2f4', // Jan  icy blue
    '#eab6d0', // Feb  pink
    '#b6e3c1', // Mar  mint
    '#cdb8ee', // Apr  lavender
    '#ffe599', // May  butter yellow
    '#9fdde3', // Jun  aqua
    '#f7a8a0', // Jul  coral
    '#f9cb9c', // Aug  peach
    '#e6c88f', // Sep  harvest gold
    '#f6b26b', // Oct  pumpkin
    '#b6d7a8', // Nov  sage (your original sheet green)
    '#e59999', // Dec  cranberry
  ];
  const DEFAULT_TAGS = [
    { id: 'urgent', name: 'Urgent', color: '#d93025' },
    { id: 'hurry', name: 'Hurry', color: '#f29900' },
    { id: 'normal', name: 'Normal', color: '#7f8790' },
    { id: 'relaxed', name: 'Relaxed', color: '#1e9e8a' },
  ];

  // ---------- Small helpers ----------
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k === 'dataset') Object.assign(n.dataset, v);
      else if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) n.append(kid);
    return n;
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };
  const dayDiff = (a, b) => { // whole days from a to b, DST-safe
    const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b.split('-').map(Number);
    return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
  };
  const todayKey = () => dateKey(new Date());
  const shortDate = (k) => { const d = parseKey(k); return `${d.getMonth() + 1}/${d.getDate()}`; };

  // ---------- State ----------
  function defaultState() {
    return {
      version: 1,
      tasks: {},          // { 'YYYY-MM-DD': [{ id, text, done, tag }] }
      recurring: [],      // [{ id, text, tag, freq, days, every, start, end, done:{}, skip:{} }]
      settings: { theme: 'system', minRows: 8, monthColors: DEFAULT_MONTH_COLORS.slice(), tags: clone(DEFAULT_TAGS) },
      meta: { lastBackupDate: null, lastBackupAt: null, importedSheet: null },
    };
  }

  function normalize(s) {
    const d = defaultState();
    s = s && typeof s === 'object' ? s : {};
    return {
      version: 1,
      tasks: s.tasks && typeof s.tasks === 'object' ? s.tasks : {},
      recurring: Array.isArray(s.recurring) ? s.recurring : [],
      settings: {
        ...d.settings, ...(s.settings || {}),
        monthColors: Array.isArray(s.settings?.monthColors) && s.settings.monthColors.length === 12
          ? s.settings.monthColors : d.settings.monthColors,
        tags: Array.isArray(s.settings?.tags) ? s.settings.tags : d.settings.tags,
      },
      meta: { ...d.meta, ...(s.meta || {}) },
    };
  }

  let state;
  try { state = normalize(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
  catch (e) { console.error('Could not read saved data', e); state = defaultState(); }
  const isFirstRun = localStorage.getItem(STORAGE_KEY) === null;

  const undoStack = [];
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { toast('Could not save: ' + e.message); }
    scheduleQuietBackup();
  }
  /** Change state with undo support, then save and redraw. */
  function mutate(fn, message) {
    undoStack.push(JSON.stringify(state));
    if (undoStack.length > 100) undoStack.shift();
    fn();
    persist();
    render();
    if (message) toast(message, true);
  }
  function undo() {
    if (!undoStack.length) return toast('Nothing to undo');
    state = normalize(JSON.parse(undoStack.pop()));
    persist();
    applyTheme();
    render();
    toast('Undone');
  }

  // ---------- View ----------
  let view = (() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(VIEW_KEY));
      if (v && Number.isInteger(v.y) && Number.isInteger(v.m)) return v;
    } catch (e) { /* ignore */ }
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() };
  })();
  function goMonth(delta) {
    const d = new Date(view.y, view.m + delta, 1);
    view = { y: d.getFullYear(), m: d.getMonth() };
    sessionStorage.setItem(VIEW_KEY, JSON.stringify(view));
    render();
  }
  function goToday() {
    const t = new Date();
    view = { y: t.getFullYear(), m: t.getMonth() };
    sessionStorage.setItem(VIEW_KEY, JSON.stringify(view));
    render();
  }

  // ---------- Recurring rules ----------
  function occursOn(rule, k) {
    if (k < rule.start) return false;
    if (rule.end && k > rule.end) return false;
    if (rule.skip && rule.skip[k]) return false;
    switch (rule.freq) {
      case 'daily': return true;
      case 'weekly': return (rule.days || []).includes(parseKey(k).getDay());
      case 'interval': return dayDiff(rule.start, k) % Math.max(1, rule.every || 1) === 0;
      case 'monthly': return parseKey(k).getDate() === parseKey(rule.start).getDate();
      default: return false;
    }
  }
  function describeRule(rule) {
    switch (rule.freq) {
      case 'daily': return 'Repeats every day';
      case 'weekly': return 'Repeats weekly on ' + (rule.days || []).slice().sort().map((d) => DAY_NAMES[d].slice(0, 3)).join(', ');
      case 'interval': return `Repeats every ${rule.every} days`;
      case 'monthly': return `Repeats monthly on day ${parseKey(rule.start).getDate()}`;
      default: return '';
    }
  }
  /** Items shown on a day: repeating tasks first, then one-off tasks. */
  function itemsFor(k) {
    const items = [];
    for (const r of state.recurring) {
      if (occursOn(r, k)) items.push({ kind: 'rec', id: r.id, text: r.text, tag: r.tag, done: !!(r.done && r.done[k]), rule: r });
    }
    for (const t of state.tasks[k] || []) items.push({ kind: 'task', id: t.id, text: t.text, tag: t.tag, done: !!t.done });
    return items;
  }
  const findRule = (id) => state.recurring.find((r) => r.id === id);
  const findTask = (k, id) => (state.tasks[k] || []).find((t) => t.id === id);

  /** Split a rule so that edits from day k onward don't rewrite earlier history.
      Returns the rule that covers k and later. */
  function splitRule(rule, k) {
    if (rule.start >= k) return rule;
    const later = clone(rule);
    later.id = uid();
    later.start = k;
    later.done = {}; later.skip = {};
    for (const [d, v] of Object.entries(rule.done || {})) if (d >= k) { later.done[d] = v; delete rule.done[d]; }
    for (const [d, v] of Object.entries(rule.skip || {})) if (d >= k) { later.skip[d] = v; delete rule.skip[d]; }
    rule.end = addDays(k, -1);
    state.recurring.splice(state.recurring.indexOf(rule) + 1, 0, later);
    return later;
  }
  /** Stop a rule from day k on (keeps earlier history). */
  function endRule(rule, k) {
    if (rule.start >= k) {
      state.recurring = state.recurring.filter((r) => r !== rule);
      return;
    }
    rule.end = addDays(k, -1);
    for (const d of Object.keys(rule.done || {})) if (d >= k) delete rule.done[d];
    for (const d of Object.keys(rule.skip || {})) if (d >= k) delete rule.skip[d];
  }

  // ---------- Tags ----------
  const tagById = (id) => state.settings.tags.find((t) => t.id === id);

  // ---------- Rendering ----------
  const calendarEl = $('#calendar');

  function render() {
    const { y, m } = view;
    document.documentElement.style.setProperty('--month', state.settings.monthColors[m]);
    $('#month-title').textContent = `${MONTH_NAMES[m]} ${y}`;
    document.title = `To Do · ${MONTH_NAMES[m]} ${y}`;

    const first = new Date(y, m, 1);
    const startKey = addDays(dateKey(first), -first.getDay());
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const weeks = Math.ceil((first.getDay() + daysInMonth) / 7);
    const today = todayKey();
    const minRows = Math.max(1, Number(state.settings.minRows) || 1);

    const frag = document.createDocumentFragment();
    DAY_NAMES.forEach((n) => frag.append(el('div', { class: 'dow' }, n)));

    for (let i = 0; i < weeks * 7; i++) {
      const k = addDays(startKey, i);
      const d = parseKey(k);
      const outside = d.getMonth() !== m;
      const items = itemsFor(k);
      const list = el('ul', { class: 'tasks' });
      for (const it of items) list.append(renderItem(it, k));
      const fillers = Math.max(1, minRows - items.length);
      for (let f = 0; f < fillers; f++) list.append(el('li', { class: 'slot', title: 'Click to add a task' }));

      frag.append(el('section', {
        class: 'day' + (outside ? ' outside' : '') + (k === today ? ' today' : ''),
        dataset: { date: k },
      },
      el('header', { class: 'day-head' }, el('span', {}, shortDate(k))),
      list));
    }
    calendarEl.replaceChildren(frag);
    renderLegend();
    renderBackupStatus();
    $('#theme-btn').textContent = document.documentElement.dataset.theme === 'dark' ? '☀' : '☾';
  }

  function renderItem(it, k) {
    const tag = tagById(it.tag);
    const li = el('li', {
      class: 'task' + (it.done ? ' done' : '') + (tag ? ' has-tag' : ''),
      draggable: 'true',
      dataset: { id: it.id, kind: it.kind },
      style: tag ? `--tag:${tag.color}` : null,
      title: [tag ? tag.name : '', it.kind === 'rec' ? describeRule(it.rule) : ''].filter(Boolean).join(' · ') || null,
    },
    el('input', { type: 'checkbox', checked: it.done, 'aria-label': `Mark "${it.text}" done` }),
    el('span', { class: 'text' }, it.text));
    if (it.kind === 'rec') li.append(el('span', { class: 'rep', 'aria-label': 'Repeating' }, '↻'));
    return li;
  }

  function renderLegend() {
    $('#tag-legend').replaceChildren(...state.settings.tags.map((t) =>
      el('li', {}, el('span', { class: 'tag-dot', style: `--tag:${t.color}` }), t.name)));
  }

  // ---------- Calendar interactions ----------
  calendarEl.addEventListener('change', (e) => {
    if (!e.target.matches('.task input[type="checkbox"]')) return;
    const li = e.target.closest('.task');
    const k = li.closest('.day').dataset.date;
    const checked = e.target.checked;
    mutate(() => {
      if (li.dataset.kind === 'rec') {
        const r = findRule(li.dataset.id);
        r.done = r.done || {};
        if (checked) r.done[k] = true; else delete r.done[k];
      } else {
        findTask(k, li.dataset.id).done = checked;
      }
    });
  });

  calendarEl.addEventListener('click', (e) => {
    if (e.target.matches('input')) return;
    const day = e.target.closest('.day');
    if (!day) return;
    const task = e.target.closest('.task');
    if (task) return openTaskDialog(day.dataset.date, task.dataset.kind, task.dataset.id);
    const slot = e.target.closest('.slot');
    if (slot) return startInlineAdd(day.dataset.date, slot);
  });

  /** Type straight into an empty row, like a spreadsheet. Enter adds and moves to the next row. */
  function startInlineAdd(k, slot) {
    const input = el('input', { type: 'text', placeholder: 'New task', 'aria-label': `New task for ${shortDate(k)}` });
    slot.replaceChildren(input);
    input.focus();
    let finished = false;
    const finish = (keepGoing) => {
      if (finished) return;
      finished = true;
      const text = input.value.trim();
      if (!text) { render(); return; }
      mutate(() => { (state.tasks[k] = state.tasks[k] || []).push({ id: uid(), text, done: false, tag: null }); });
      if (keepGoing) {
        const next = calendarEl.querySelector(`.day[data-date="${k}"] .slot`);
        if (next) startInlineAdd(k, next);
      }
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { finished = true; render(); }
    });
    input.addEventListener('blur', () => finish(false));
  }

  // ---------- Drag and drop ----------
  let drag = null; // { kind, id, from }

  calendarEl.addEventListener('dragstart', (e) => {
    const li = e.target.closest && e.target.closest('.task');
    if (!li) return;
    drag = { kind: li.dataset.kind, id: li.dataset.id, from: li.closest('.day').dataset.date };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', li.querySelector('.text').textContent);
    requestAnimationFrame(() => li.classList.add('dragging'));
  });
  calendarEl.addEventListener('dragend', () => { drag = null; clearDropMarks(); render(); });

  function clearDropMarks() {
    calendarEl.querySelectorAll('.drop-target, .drop-before').forEach((n) => n.classList.remove('drop-target', 'drop-before'));
  }
  /** Which row the pointer is above: the task to insert before, or null for "end of list". */
  function dropBefore(day, y) {
    for (const li of day.querySelectorAll('.task:not(.dragging), .slot')) {
      const r = li.getBoundingClientRect();
      if (y < r.top + r.height / 2) return li.classList.contains('task') ? li : null;
    }
    return null;
  }
  calendarEl.addEventListener('dragover', (e) => {
    const day = e.target.closest('.day');
    if (!drag || !day) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    clearDropMarks();
    day.classList.add('drop-target');
    const before = dropBefore(day, e.clientY);
    const marker = before || day.querySelector('.slot');
    if (marker) marker.classList.add('drop-before');
  });
  calendarEl.addEventListener('dragleave', (e) => {
    if (!calendarEl.contains(e.relatedTarget)) clearDropMarks();
  });
  calendarEl.addEventListener('drop', (e) => {
    const day = e.target.closest('.day');
    if (!drag || !day) return;
    e.preventDefault();
    const to = day.dataset.date;
    const before = dropBefore(day, e.clientY);
    const beforeId = before && before.dataset.kind === 'task' ? before.dataset.id : null;
    const beforeIsRec = before && before.dataset.kind === 'rec';
    const { kind, id, from } = drag;
    drag = null;

    if (kind === 'rec') {
      if (from === to) return render(); // repeating tasks stay at the top of their day
      mutate(() => {
        const r = findRule(id);
        r.skip = r.skip || {};
        r.skip[from] = true;
        const done = !!(r.done && r.done[from]);
        if (r.done) delete r.done[from];
        insertTask(to, { id: uid(), text: r.text, tag: r.tag || null, done }, beforeId, beforeIsRec);
      }, `Moved "${findRule(id).text}" to ${shortDate(to)} (just this once)`);
      return;
    }
    if (from === to && beforeId === id) return render(); // dropped onto itself
    mutate(() => {
      const list = state.tasks[from] || [];
      const idx = list.findIndex((t) => t.id === id);
      if (idx < 0) return;
      const [task] = list.splice(idx, 1);
      if (!list.length) delete state.tasks[from];
      insertTask(to, task, beforeId, beforeIsRec);
    });
  });
  function insertTask(k, task, beforeId, atStart) {
    const list = (state.tasks[k] = state.tasks[k] || []);
    let at = atStart ? 0 : list.length;
    if (beforeId) { const i = list.findIndex((t) => t.id === beforeId); if (i >= 0) at = i; }
    list.splice(at, 0, task);
  }

  // ---------- Task dialog ----------
  const taskDialog = $('#task-dialog');
  const taskForm = $('#task-form');
  let editing = null; // { k, kind, id }
  let pickedTag = null;

  // Weekday buttons for weekly repeats
  $('#repeat-weekly').append(...DAY_SHORT.map((s, i) =>
    el('label', { title: DAY_NAMES[i] }, el('input', { type: 'checkbox', value: String(i) }), s)));

  function renderTagPicker() {
    const opts = [{ id: null, name: 'None', color: null }, ...state.settings.tags];
    $('#task-tags').replaceChildren(...opts.map((t) => el('button', {
      type: 'button', class: 'tag-chip', 'aria-pressed': String((pickedTag || null) === t.id),
      style: t.color ? `--tag:${t.color}` : null,
      onclick: () => { pickedTag = t.id; renderTagPicker(); },
    }, t.color ? el('span', { class: 'tag-dot', style: `--tag:${t.color}` }) : null, t.name)));
  }

  function syncRepeatFields() {
    const v = $('#task-repeat').value;
    $('#repeat-weekly').hidden = v !== 'weekly';
    $('#repeat-interval').hidden = v !== 'interval';
  }
  $('#task-repeat').addEventListener('change', syncRepeatFields);

  function openTaskDialog(k, kind, id) {
    editing = { k, kind, id };
    const isRec = kind === 'rec';
    const src = isRec ? findRule(id) : findTask(k, id);
    if (!src) return;
    $('#task-dialog-title').textContent = `${isRec ? 'Repeating task' : 'Task'} · ${DAY_NAMES[parseKey(k).getDay()]} ${shortDate(k)}`;
    $('#task-text').value = src.text;
    pickedTag = src.tag || null;
    renderTagPicker();
    $('#task-repeat').value = isRec ? src.freq : 'none';
    const days = isRec && src.freq === 'weekly' ? src.days : [parseKey(k).getDay()];
    $('#repeat-weekly').querySelectorAll('input').forEach((c) => { c.checked = days.includes(Number(c.value)); });
    $('#task-every').value = isRec && src.every ? src.every : 2;
    syncRepeatFields();
    $('#repeat-note').hidden = !isRec;
    $('#task-delete').hidden = isRec;
    $('#task-skip').hidden = !isRec;
    $('#task-end').hidden = !isRec;
    taskDialog.showModal();
    $('#task-text').select();
  }

  function readRepeat() {
    const freq = $('#task-repeat').value;
    if (freq === 'none') return null;
    const days = [...$('#repeat-weekly').querySelectorAll('input:checked')].map((c) => Number(c.value));
    const every = Math.max(2, Math.min(365, Number($('#task-every').value) || 2));
    return { freq, days, every };
  }

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $('#task-text').value.trim();
    if (!text || !editing) return;
    const rep = readRepeat();
    if (rep && rep.freq === 'weekly' && !rep.days.length) {
      toast('Pick at least one day for a weekly repeat');
      return;
    }
    const { k, kind, id } = editing;
    mutate(() => {
      if (kind === 'task') {
        const t = findTask(k, id);
        if (!rep) { t.text = text; t.tag = pickedTag; return; }
        // One-off → repeating: the series starts on this day.
        state.tasks[k] = state.tasks[k].filter((x) => x.id !== id);
        if (!state.tasks[k].length) delete state.tasks[k];
        const rule = { id: uid(), text, tag: pickedTag, ...rep, start: k, end: null, done: {}, skip: {} };
        if (rep.freq === 'weekly' && !rep.days.includes(parseKey(k).getDay())) {
          // This day isn't one of the chosen weekdays: keep it as a one-off too.
          insertTask(k, { id: uid(), text, tag: pickedTag, done: t.done }, null, false);
        } else if (t.done) rule.done[k] = true;
        state.recurring.push(rule);
      } else {
        const rule = findRule(id);
        if (!rep) {
          // Repeating → one-off: stop the series here, keep this day as a single task.
          const done = !!(rule.done && rule.done[k]);
          endRule(rule, k);
          insertTask(k, { id: uid(), text, tag: pickedTag, done }, null, true);
          return;
        }
        const r = splitRule(rule, k);
        Object.assign(r, { text, tag: pickedTag, freq: rep.freq, days: rep.days, every: rep.every });
      }
    });
    taskDialog.close();
  });

  $('#task-cancel').addEventListener('click', () => taskDialog.close());
  $('#task-delete').addEventListener('click', () => {
    const { k, id } = editing;
    const t = findTask(k, id);
    mutate(() => {
      state.tasks[k] = state.tasks[k].filter((x) => x.id !== id);
      if (!state.tasks[k].length) delete state.tasks[k];
    }, `Deleted "${t.text}"`);
    taskDialog.close();
  });
  $('#task-skip').addEventListener('click', () => {
    const { k, id } = editing;
    mutate(() => {
      const r = findRule(id);
      (r.skip = r.skip || {})[k] = true;
      if (r.done) delete r.done[k];
    }, `Skipped ${shortDate(k)}`);
    taskDialog.close();
  });
  $('#task-end').addEventListener('click', () => {
    const { k, id } = editing;
    const name = findRule(id).text;
    mutate(() => endRule(findRule(id), k), `"${name}" no longer repeats from ${shortDate(k)} on`);
    taskDialog.close();
  });

  // ---------- Theme ----------
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    const t = state.settings.theme;
    document.documentElement.dataset.theme = t === 'light' || t === 'dark' ? t : (systemDark.matches ? 'dark' : 'light');
    $('#theme-btn').textContent = document.documentElement.dataset.theme === 'dark' ? '☀' : '☾';
  }
  systemDark.addEventListener('change', applyTheme);
  $('#theme-btn').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    state.settings.theme = next;
    persist();
    applyTheme();
  });

  // ---------- Settings dialog ----------
  const settingsDialog = $('#settings-dialog');

  function openSettings() {
    $('#set-theme').value = state.settings.theme || 'system';
    $('#set-min-rows').value = state.settings.minRows;
    renderMonthColorInputs();
    renderTagEditor();
    renderBackupInfo();
    renderImportInfo();
    settingsDialog.showModal();
  }
  $('#settings-btn').addEventListener('click', openSettings);

  $('#set-theme').addEventListener('change', (e) => { state.settings.theme = e.target.value; persist(); applyTheme(); });
  $('#set-min-rows').addEventListener('change', (e) => {
    state.settings.minRows = Math.max(1, Math.min(20, Number(e.target.value) || 1));
    persist(); render();
  });

  function renderMonthColorInputs() {
    $('#set-month-colors').replaceChildren(...MONTH_NAMES.map((name, i) => el('label', {},
      el('input', {
        type: 'color', value: state.settings.monthColors[i],
        oninput: (e) => { state.settings.monthColors[i] = e.target.value; persist(); render(); },
      }), name.slice(0, 3))));
  }
  $('#reset-colors').addEventListener('click', () => {
    state.settings.monthColors = DEFAULT_MONTH_COLORS.slice();
    persist(); render(); renderMonthColorInputs();
  });

  function renderTagEditor() {
    $('#set-tags').replaceChildren(...state.settings.tags.map((t) => el('div', { class: 'tag-row' },
      el('input', { type: 'color', value: t.color, 'aria-label': `${t.name} color`,
        oninput: (e) => { t.color = e.target.value; persist(); render(); } }),
      el('input', { type: 'text', value: t.name, 'aria-label': 'Tag name',
        onchange: (e) => { t.name = e.target.value.trim() || t.name; persist(); render(); } }),
      el('button', { type: 'button', class: 'btn btn-quiet', title: 'Remove tag', onclick: () => {
        mutate(() => {
          state.settings.tags = state.settings.tags.filter((x) => x !== t);
          for (const list of Object.values(state.tasks)) for (const x of list) if (x.tag === t.id) x.tag = null;
          for (const r of state.recurring) if (r.tag === t.id) r.tag = null;
        }, `Removed tag "${t.name}"`);
        renderTagEditor();
      } }, '✕'))));
  }
  $('#add-tag').addEventListener('click', () => {
    state.settings.tags.push({ id: uid(), name: 'New tag', color: '#8e63ce' });
    persist(); render(); renderTagEditor();
    const inputs = $('#set-tags').querySelectorAll('input[type="text"]');
    inputs[inputs.length - 1].select();
  });

  // ---------- Spreadsheet import ----------
  function importSheet() {
    const data = window.TODO_IMPORT;
    if (!data || !data.tasks) return 0;
    let added = 0;
    for (const [k, list] of Object.entries(data.tasks)) {
      const existing = state.tasks[k] = state.tasks[k] || [];
      for (const t of list) {
        if (existing.some((x) => x.text.toLowerCase() === t.text.toLowerCase())) continue;
        existing.push({ id: uid(), text: t.text, done: !!t.done, tag: null });
        added++;
      }
    }
    state.meta.importedSheet = { source: data.source, generated: data.generated, at: new Date().toISOString() };
    return added;
  }
  function renderImportInfo() {
    const data = window.TODO_IMPORT;
    const info = state.meta.importedSheet;
    $('#set-import-info').textContent = !data
      ? 'No spreadsheet data found. Run: python tools/import_xlsx.py "To Do.xlsx"'
      : (info ? `Imported from ${info.source} on ${new Date(info.at).toLocaleDateString()}. Importing again only adds tasks that aren't already there.`
        : `Ready to import from ${data.source}.`);
    $('#import-sheet').disabled = !data;
  }
  $('#import-sheet').addEventListener('click', () => {
    let n = 0;
    mutate(() => { n = importSheet(); });
    toast(`Imported ${n} task${n === 1 ? '' : 's'}`, true);
    renderImportInfo();
  });

  // ---------- Backups ----------
  // Uses the File System Access API: you pick a folder once, and the page then
  // writes todo-backup-YYYY-MM-DD.json there (today's file is refreshed as you
  // make changes; the last 30 days are kept).
  const canPickFolder = 'showDirectoryPicker' in window;
  let backupDir = null;      // FileSystemDirectoryHandle
  let backupState = 'none';  // none | ok | needs-permission | unsupported | error
  let bannerDismissed = false;

  const idb = (() => {
    let dbp;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('todoCalendar', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const tx = async (mode, fn) => {
      const db = await open();
      return new Promise((res, rej) => {
        const t = db.transaction('kv', mode);
        const req = fn(t.objectStore('kv'));
        t.oncomplete = () => res(req && req.result);
        t.onerror = () => rej(t.error);
      });
    };
    return {
      get: (k) => tx('readonly', (s) => s.get(k)),
      set: (k, v) => tx('readwrite', (s) => s.put(v, k)),
    };
  })();

  async function hasPermission(ask) {
    if (!backupDir) return false;
    const opts = { mode: 'readwrite' };
    let p = await backupDir.queryPermission(opts);
    if (p !== 'granted' && ask) p = await backupDir.requestPermission(opts);
    return p === 'granted';
  }

  async function writeBackup(ask) {
    if (!canPickFolder) { backupState = 'unsupported'; renderBackupStatus(); return false; }
    if (!backupDir) { backupState = 'none'; renderBackupStatus(); return false; }
    try {
      if (!(await hasPermission(ask))) { backupState = 'needs-permission'; renderBackupStatus(); return false; }
      const today = todayKey();
      const snapshot = { ...state, meta: { ...state.meta, lastBackupDate: today, lastBackupAt: new Date().toISOString() } };
      const fh = await backupDir.getFileHandle(`todo-backup-${today}.json`, { create: true });
      const w = await fh.createWritable();
      await w.write(JSON.stringify(snapshot, null, 2));
      await w.close();
      // Only mark as backed up once the file is really written.
      state.meta.lastBackupDate = snapshot.meta.lastBackupDate;
      state.meta.lastBackupAt = snapshot.meta.lastBackupAt;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      await pruneBackups();
      backupState = 'ok';
    } catch (e) {
      console.error('Backup failed', e);
      backupState = 'error';
    }
    renderBackupStatus();
    return backupState === 'ok';
  }

  async function pruneBackups() {
    const names = [];
    for await (const [name, h] of backupDir.entries()) {
      if (h.kind === 'file' && /^todo-backup-\d{4}-\d{2}-\d{2}\.json$/.test(name)) names.push(name);
    }
    names.sort();
    for (const n of names.slice(0, Math.max(0, names.length - BACKUPS_TO_KEEP))) await backupDir.removeEntry(n);
  }

  // Refresh today's backup a few seconds after changes, if we already have permission.
  let quietTimer = null;
  function scheduleQuietBackup() {
    if (!backupDir || backupState === 'needs-permission') return;
    clearTimeout(quietTimer);
    quietTimer = setTimeout(() => writeBackup(false), 4000);
  }

  async function chooseBackupFolder() {
    try {
      const dir = await window.showDirectoryPicker({ id: 'todo-backups', mode: 'readwrite' });
      backupDir = dir;
      await idb.set('backupDir', dir);
      if (await writeBackup(true)) toast(`Backups will be saved to the "${dir.name}" folder`);
    } catch (e) {
      if (e.name !== 'AbortError') toast('Could not use that folder: ' + e.message);
    }
    renderBackupInfo();
  }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `todo-backup-${todayKey()}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function renderBackupStatus() {
    const btn = $('#backup-status');
    const last = state.meta.lastBackupDate;
    const backedUpToday = last === todayKey();
    btn.classList.toggle('warn', !backedUpToday);
    btn.textContent = backedUpToday ? '✓ Backed up today' : (last ? `⚠ Last backup ${shortDate(last)}` : '⚠ Not backed up');

    const banner = $('#backup-banner');
    let text = '', action = '';
    if (!backedUpToday && !bannerDismissed) {
      if (backupState === 'unsupported') { text = 'This browser can’t save to a folder automatically. Download a backup copy instead.'; action = 'Download backup'; }
      else if (backupState === 'needs-permission') { text = `Today’s backup is waiting for permission to write to the "${backupDir.name}" folder.`; action = 'Back up now'; }
      else if (backupState === 'none') { text = 'Choose a folder for daily backups (e.g. the backups folder in this project).'; action = 'Choose folder'; }
      else if (backupState === 'error') { text = 'The last backup attempt failed.'; action = 'Try again'; }
    }
    banner.hidden = !text;
    $('#backup-banner-text').textContent = text;
    $('#backup-banner-btn').textContent = action;
  }

  function renderBackupInfo() {
    const last = state.meta.lastBackupAt ? new Date(state.meta.lastBackupAt).toLocaleString() : 'never';
    $('#set-backup-info').textContent = !canPickFolder
      ? `Automatic folder backups need Chrome or Edge. Last backup: ${last}.`
      : (backupDir ? `Saving daily to the "${backupDir.name}" folder (last ${BACKUPS_TO_KEEP} days kept). Last backup: ${last}.`
        : `No backup folder chosen yet. Last backup: ${last}.`);
    $('#choose-backup-folder').hidden = !canPickFolder;
    $('#backup-now').hidden = !canPickFolder;
  }

  function onBackupAction() {
    if (backupState === 'unsupported') return downloadBackup();
    if (backupState === 'none') return chooseBackupFolder();
    return writeBackup(true).then((ok) => ok && toast('Backed up'));
  }

  $('#backup-banner-btn').addEventListener('click', onBackupAction);
  $('#backup-banner-close').addEventListener('click', () => { bannerDismissed = true; renderBackupStatus(); });
  $('#backup-status').addEventListener('click', () => {
    if (state.meta.lastBackupDate === todayKey()) return openSettings();
    onBackupAction();
  });
  $('#choose-backup-folder').addEventListener('click', chooseBackupFolder);
  $('#backup-now').addEventListener('click', async () => {
    if (!backupDir) return chooseBackupFolder();
    if (await writeBackup(true)) toast('Backed up');
    renderBackupInfo();
  });
  $('#download-backup').addEventListener('click', downloadBackup);
  $('#restore-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data.tasks !== 'object') throw new Error('not a To Do backup file');
      if (!confirm(`Replace everything with the backup "${file.name}"? (You can undo with Ctrl+Z.)`)) return;
      mutate(() => { state = normalize(data); }, `Restored ${file.name}`);
      applyTheme();
      settingsDialog.close();
    } catch (err) {
      toast('Could not restore: ' + err.message);
    }
  });

  async function initBackups() {
    if (!canPickFolder) { backupState = 'unsupported'; renderBackupStatus(); return; }
    try { backupDir = (await idb.get('backupDir')) || null; } catch (e) { backupDir = null; }
    if (!backupDir) { backupState = 'none'; renderBackupStatus(); return; }
    await writeBackup(false);
  }
  // Catch the day rolling over while the page stays open.
  setInterval(() => { if (state.meta.lastBackupDate !== todayKey()) writeBackup(false); }, 30 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // Redraw only if the date changed (moves the "today" highlight).
      if (!calendarEl.querySelector(`.day.today[data-date="${todayKey()}"]`) && !calendarEl.querySelector('.slot input')) render();
      if (state.meta.lastBackupDate !== todayKey()) writeBackup(false); }
  });

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg, withUndo) {
    const t = $('#toast');
    t.replaceChildren(el('span', {}, msg));
    if (withUndo) t.append(el('button', { type: 'button', onclick: () => { t.hidden = true; undo(); } }, 'Undo'));
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, withUndo ? 6000 : 3500);
  }

  // ---------- Keyboard ----------
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = (t instanceof Element && t.matches('input, select, textarea, [contenteditable]')) || document.querySelector('dialog[open]');
    if (typing) return;
    if (e.key === 'ArrowLeft') goMonth(-1);
    else if (e.key === 'ArrowRight') goMonth(1);
    else if (e.key === 't' || e.key === 'T') goToday();
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  });

  $('#prev-month').addEventListener('click', () => goMonth(-1));
  $('#next-month').addEventListener('click', () => goMonth(1));
  $('#today-btn').addEventListener('click', goToday);

  // ---------- Start ----------
  if (isFirstRun && window.TODO_IMPORT) {
    const n = importSheet();
    persist();
    setTimeout(() => toast(`Imported ${n} tasks from ${window.TODO_IMPORT.source}`), 300);
  }
  applyTheme();
  render();
  initBackups();
})();
