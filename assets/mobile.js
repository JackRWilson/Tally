/* Tally on the phone: today's list (check off, add, edit) and quick notes.
   Same data as the PC page; TallySync keeps them in step through your account (cloud.js) or the helper. */
(() => {
  'use strict';
  const { dateKey, parseKey, addDays, todayKey, uid, fmtTime, itemsFor, withAutoTime } = TallyCore;
  const STORAGE_KEY = 'todoCalendar.v1';
  const DEFAULT_TAGS = [
    { id: 'urgent', name: 'Urgent', color: '#d0675f' },
    { id: 'normal', name: 'Normal', color: '#6f9bd1' },
    { id: 'relaxed', name: 'Relaxed', color: '#6cb383' },
  ];
  const MONTH_COLORS = ['#a4c2f4', '#eab6d0', '#b6e3c1', '#cdb8ee', '#ffe599', '#9fdde3',
    '#f7a8a0', '#f9cb9c', '#e6c88f', '#f6b26b', '#b6d7a8', '#b8b9da'];
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k === 'style') n.style.cssText = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
    return n;
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---------- State ----------
  // The PC page owns the full clean-up of old data; here we only fill in gaps.
  function normalize(s) {
    s = s && typeof s === 'object' ? s : {};
    return {
      ...s,
      version: s.version || 7,
      tasks: s.tasks && typeof s.tasks === 'object' ? s.tasks : {},
      recurring: Array.isArray(s.recurring) ? s.recurring : [],
      settings: s.settings && typeof s.settings === 'object' ? s.settings : {},
      meta: s.meta && typeof s.meta === 'object' ? s.meta : {},
      notes: {
        folders: Array.isArray(s.notes?.folders) ? s.notes.folders : [],
        items: Array.isArray(s.notes?.items) ? s.notes.items : [],
        trash: Array.isArray(s.notes?.trash) ? s.notes.trash : [],
      },
    };
  }
  let state = normalize((() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; } })());
  let day = todayKey();
  let tab = 'day';
  let sync = null;

  const tags = () => (Array.isArray(state.settings.tags) && state.settings.tags.length ? state.settings.tags : DEFAULT_TAGS);
  const tagById = (id) => tags().find((t) => t.id === id);
  const defaultTag = () => (tagById('normal') ? 'normal' : tags()[0].id);

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (sync) sync.schedule(800);
  }
  /** Change the data, save it and redraw. Keeps one step to undo for the toast. */
  let undoSnap = null;
  function mutate(fn, { undo = false } = {}) {
    const before = JSON.stringify(state);
    fn();
    undoSnap = undo ? before : null;
    save();
    render();
  }

  // ---------- Look ----------
  function applyTheme() {
    const t = state.settings.theme || 'system';
    const dark = t === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : t.endsWith('dark');
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const colors = Array.isArray(state.settings.monthColors) && state.settings.monthColors.length === 12 ? state.settings.monthColors : MONTH_COLORS;
    document.documentElement.style.setProperty('--month', colors[parseKey(day).getMonth()]);
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  // ---------- Header and week ----------
  function renderHeader() {
    const d = parseKey(day), t = todayKey();
    const rel = day === t ? 'Today' : day === addDays(t, 1) ? 'Tomorrow' : day === addDays(t, -1) ? 'Yesterday' : WEEKDAYS[d.getDay()];
    $('#today-btn').replaceChildren(
      el('span', { class: 'rel' }, tab === 'notes' ? 'Notes' : rel),
      ...(tab === 'notes' ? [] : [el('span', { class: 'date' }, `${MONTHS[d.getMonth()]} ${d.getDate()}`)]));
    const week = $('#week');
    week.hidden = tab !== 'day';
    if (week.hidden) return;
    const start = addDays(day, -d.getDay());
    week.replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const k = addDays(start, i), kd = parseKey(k);
      const open = itemsFor(state, k).filter((x) => !x.done).length;
      return el('button', {
        type: 'button', class: 'wd' + (k === day ? ' on' : '') + (k === t ? ' today' : ''),
        'aria-label': `${WEEKDAYS[kd.getDay()]} ${MONTHS[kd.getMonth()]} ${kd.getDate()}`,
        onclick: () => goDay(k),
      }, el('span', { class: 'wd-name' }, WEEKDAYS[kd.getDay()][0]), el('span', { class: 'wd-num' }, kd.getDate()),
      el('span', { class: 'wd-dot' + (open ? ' has' : '') }));
    }));
  }

  // ---------- Day list ----------
  function renderDay() {
    const items = itemsFor(state, day);
    // Timed tasks in time order first, then the rest as they were added.
    const order = items.map((it, i) => ({ it, i })).sort((a, b) =>
      (a.it.time ? 0 : 1) - (b.it.time ? 0 : 1) || (a.it.time || '').localeCompare(b.it.time || '') || a.i - b.i);
    $('#day-list').replaceChildren(...order.map(({ it }) => {
      const tag = tagById(it.tag);
      return el('li', { class: 'item' + (it.done ? ' done' : '') },
        checkBox(it),
        el('button', { type: 'button', class: 'item-body', onclick: () => openTask(it) },
          el('span', { class: 'item-text' }, it.text || '(untitled)'),
          el('span', { class: 'item-meta' },
            it.kind === 'rec' ? el('span', { class: 'rep', title: 'Repeats' }, '↻') : null,
            it.time ? el('span', { class: 'time' }, fmtTime(it.time)) : null,
            tag ? el('span', { class: 'tag-dot', style: `background:${tag.color}`, title: tag.name }) : null)));
    }));
    $('#day-empty').hidden = items.length > 0;
  }

  function checkBox(it) {
    const b = el('button', { type: 'button', class: 'check', role: 'checkbox', 'aria-checked': String(it.done), 'aria-label': 'Done', onclick: () => toggle(it) });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg>';
    return b;
  }
  function toggle(it) {
    mutate(() => {
      if (it.kind === 'rec') {
        const r = state.recurring.find((x) => x.id === it.id);
        if (!r) return;
        r.done = r.done || {};
        if (it.done) delete r.done[day]; else r.done[day] = true;
      } else {
        const t = (state.tasks[day] || []).find((x) => x.id === it.id);
        if (t) t.done = !it.done;
      }
    });
    if (!it.done && navigator.vibrate) navigator.vibrate(8);
  }

  function addTask(text) {
    const { text: clean, time } = withAutoTime(state.settings, text.trim(), null);
    if (!clean) return;
    mutate(() => {
      (state.tasks[day] = state.tasks[day] || []).push({ id: uid(), text: clean, done: false, tag: defaultTag(), time });
    });
  }

  /** Split a repeating rule at day k so edits from k on leave earlier days alone. */
  function splitRule(rule, k) {
    if (rule.start >= k) return rule;
    const later = clone(rule);
    later.id = uid(); later.start = k; later.done = {}; later.skip = {};
    for (const [d, v] of Object.entries(rule.done || {})) if (d >= k) { later.done[d] = v; delete rule.done[d]; }
    for (const [d, v] of Object.entries(rule.skip || {})) if (d >= k) { later.skip[d] = v; delete rule.skip[d]; }
    rule.end = addDays(k, -1);
    state.recurring.splice(state.recurring.indexOf(rule) + 1, 0, later);
    return later;
  }

  // ---------- Task sheet ----------
  let editing = null; // the item being edited
  let sheetTag = null;
  function renderTagChips(box, current, pick) {
    box.replaceChildren(...tags().map((t) => el('button', {
      type: 'button', class: 'chip' + (t.id === current ? ' on' : ''), style: `--c:${t.color}`,
      'aria-pressed': String(t.id === current), onclick: () => pick(t.id),
    }, t.name)));
  }
  function openTask(it) {
    editing = it;
    sheetTag = it.tag || defaultTag();
    $('#task-text').value = it.text;
    $('#task-time').value = it.time || '';
    $('#task-rec').hidden = it.kind !== 'rec';
    $('#task-delete').textContent = it.kind === 'rec' ? 'Skip this day' : 'Delete';
    const pick = (id) => { sheetTag = id; renderTagChips($('#task-tags'), sheetTag, pick); };
    pick(sheetTag);
    $('#task-sheet').showModal();
    document.activeElement.blur(); // no keyboard until they tap the text
  }
  $('#task-form').addEventListener('submit', () => {
    const it = editing;
    if (!it) return;
    const text = $('#task-text').value.trim(), time = $('#task-time').value || null, tag = sheetTag;
    if (!text) return;
    if (text === it.text && time === (it.time || null) && tag === (it.tag || defaultTag())) return;
    mutate(() => {
      if (it.kind === 'rec') {
        const r = state.recurring.find((x) => x.id === it.id);
        if (!r) return;
        const later = splitRule(r, day);
        Object.assign(later, { text, time, tag });
      } else {
        const t = (state.tasks[day] || []).find((x) => x.id === it.id);
        if (t) Object.assign(t, { text, time, tag });
      }
    });
  });
  $('#task-delete').addEventListener('click', () => {
    const it = editing;
    $('#task-sheet').close();
    if (!it) return;
    mutate(() => {
      if (it.kind === 'rec') {
        const r = state.recurring.find((x) => x.id === it.id);
        if (r) { r.skip = r.skip || {}; r.skip[day] = true; if (r.done) delete r.done[day]; }
      } else {
        state.tasks[day] = (state.tasks[day] || []).filter((x) => x.id !== it.id);
        if (!state.tasks[day].length) delete state.tasks[day];
      }
    }, { undo: true });
    toast(it.kind === 'rec' ? 'Skipped for this day' : 'Task deleted', true);
  });
  $('#task-sheet').addEventListener('close', () => { editing = null; });
  // Tap above a sheet to close it.
  $('#task-sheet').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });

  // ---------- Notes ----------
  let noteQuery = '';
  const noteTitle = (n) => (n.text || '').split('\n').find((l) => l.trim())?.trim() || 'Empty note';
  function renderNotes() {
    const q = noteQuery.toLowerCase();
    const list = state.notes.items
      .filter((n) => !q || (n.text || '').toLowerCase().includes(q))
      .sort((a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0) || (b.updated || '').localeCompare(a.updated || ''));
    const folders = Object.fromEntries(state.notes.folders.map((f) => [f.id, f]));
    $('#notes-list').replaceChildren(...list.map((n) => {
      const lines = (n.text || '').split('\n').filter((l) => l.trim());
      const tag = tagById(n.tag), f = folders[n.folder];
      return el('li', {},
        el('button', { type: 'button', class: 'note-card', style: n.color ? `--note:${n.color}` : null, onclick: () => openNote(n.id) },
          el('span', { class: 'note-title' }, n.starred ? el('span', { class: 'star' }, '★ ') : null, noteTitle(n)),
          lines.length > 1 ? el('span', { class: 'note-preview' }, lines.slice(1, 4).join('\n')) : null,
          el('span', { class: 'note-meta' },
            f ? el('span', { class: 'folder', style: `--c:${f.color || 'currentColor'}` }, f.name) : null,
            el('span', { class: 'spacer' }),
            tag ? el('span', { class: 'tag-dot', style: `background:${tag.color}` }) : null)));
    }));
    $('#notes-empty').hidden = list.length > 0;
  }
  $('#notes-search').addEventListener('input', (e) => { noteQuery = e.target.value; renderNotes(); });

  let openId = null, openFresh = false, noteTimer = null;
  const openNoteItem = () => state.notes.items.find((n) => n.id === openId);
  function renderNoteBar() {
    const n = openNoteItem();
    if (!n) return;
    $('#note-star').classList.toggle('on', !!n.starred);
    $('#note-star').setAttribute('aria-pressed', String(!!n.starred));
    renderTagChips($('#note-tags'), n.tag || defaultTag(), (id) => { n.tag = id; touch(n); renderNoteBar(); });
  }
  function touch(n) { n.updated = new Date().toISOString(); save(); }
  function openNote(id, fresh = false) {
    openId = id; openFresh = fresh;
    const n = openNoteItem();
    $('#note-text').value = n.text || '';
    renderNoteBar();
    $('#note-sheet').showModal();
    document.activeElement.blur();
    if (fresh) $('#note-text').focus();
  }
  $('#new-note').addEventListener('click', () => {
    const now = new Date().toISOString();
    const n = { id: uid(), kind: 'sticky', folder: null, starred: false, tag: defaultTag(), text: '', created: now, updated: now };
    state.notes.items.push(n);
    openNote(n.id, true);
  });
  $('#note-text').addEventListener('input', (e) => {
    const n = openNoteItem();
    if (!n) return;
    n.text = e.target.value;
    n.updated = new Date().toISOString();
    clearTimeout(noteTimer);
    noteTimer = setTimeout(save, 400);
  });
  $('#note-star').addEventListener('click', () => { const n = openNoteItem(); if (n) { n.starred = !n.starred; touch(n); renderNoteBar(); } });
  $('#note-done').addEventListener('click', () => $('#note-sheet').close());
  $('#note-delete').addEventListener('click', () => {
    const n = openNoteItem();
    openId = null;
    $('#note-sheet').close();
    if (!n) return;
    mutate(() => {
      state.notes.items = state.notes.items.filter((x) => x !== n);
      if ((n.text || '').trim()) state.notes.trash.push({ id: uid(), deleted: new Date().toISOString(), notes: [n] });
    }, { undo: true });
    toast('Moved to Recently Deleted', true);
  });
  $('#note-sheet').addEventListener('close', () => {
    clearTimeout(noteTimer);
    const n = openNoteItem();
    openId = null;
    if (n) {
      // A new sticky left empty isn't kept.
      if (openFresh && !(n.text || '').trim()) state.notes.items = state.notes.items.filter((x) => x !== n);
      else if (n.text !== $('#note-text').value) { n.text = $('#note-text').value; n.updated = new Date().toISOString(); }
      save();
    }
    render();
  });

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg, withUndo = false) {
    const t = $('#toast');
    t.replaceChildren(...[el('span', {}, msg), withUndo && undoSnap ? el('button', {
      type: 'button', onclick: () => {
        if (!undoSnap) return;
        state = normalize(JSON.parse(undoSnap)); undoSnap = null;
        save(); render(); t.hidden = true;
      },
    }, 'Undo') : null].filter(Boolean));
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 4000);
  }

  // ---------- Navigation ----------
  function goDay(k) { day = k; applyTheme(); render(); }
  function setTab(t) {
    tab = t;
    for (const b of document.querySelectorAll('.tab')) b.setAttribute('aria-current', String(b.dataset.tab === t));
    $('#view-day').hidden = t !== 'day';
    $('#view-notes').hidden = t !== 'notes';
    $('#add-form').hidden = t !== 'day';
    render();
  }
  for (const b of document.querySelectorAll('.tab')) b.addEventListener('click', () => setTab(b.dataset.tab));
  $('#today-btn').addEventListener('click', () => { if (tab === 'day') goDay(todayKey()); });
  $('#add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#add-input');
    if (inp.value.trim()) addTask(inp.value);
    inp.value = '';
  });

  // Swipe left/right on the list to change day.
  let touchStart = null;
  const dayView = $('#view-day'), week = $('#week');
  for (const area of [dayView, week]) {
    area.addEventListener('touchstart', (e) => { const p = e.touches[0]; touchStart = { x: p.clientX, y: p.clientY, at: Date.now() }; }, { passive: true });
    area.addEventListener('touchend', (e) => {
      if (!touchStart) return;
      const p = e.changedTouches[0], dx = p.clientX - touchStart.x, dy = p.clientY - touchStart.y;
      const fast = Date.now() - touchStart.at < 600;
      touchStart = null;
      if (fast && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        const step = area === week ? 7 : 1;
        goDay(addDays(day, dx < 0 ? step : -step));
        dayView.classList.remove('slide-l', 'slide-r');
        void dayView.offsetWidth;
        dayView.classList.add(dx < 0 ? 'slide-l' : 'slide-r');
      }
    }, { passive: true });
  }

  // Keep the add bar above the on-screen keyboard (iOS doesn't resize the page for it).
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const fit = () => {
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--kb', `${kb}px`);
      document.documentElement.classList.toggle('kb-up', kb > 80);
    };
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
  }

  // ---------- Render ----------
  function render() {
    renderHeader();
    if (tab === 'day') renderDay(); else renderNotes();
  }

  // ---------- Sync ----------
  // Signed in: the account in the cloud holds the shared copy. Otherwise the
  // helper on the PC does, if this page came from it.
  const cloud = window.TallyCloud && TallyCloud.available ? TallyCloud : null;
  let mode = 'none'; // 'cloud' | 'helper' | 'none'
  function renderSync(st, at) {
    const btn = $('#sync-btn');
    if (mode === 'none') {
      btn.hidden = !cloud;
      btn.dataset.state = 'signin';
      $('#sync-text').textContent = 'Sign in';
      btn.title = '';
      return;
    }
    btn.hidden = false;
    btn.dataset.state = st;
    const words = {
      syncing: 'Syncing',
      synced: at ? `Synced ${fmtTime(`${at.getHours()}:${String(at.getMinutes()).padStart(2, '0')}`)}` : 'Synced',
      offline: 'Offline',
      error: mode === 'cloud' ? 'Not synced' : 'Can’t reach PC',
      waiting: 'Waiting for PC',
    };
    $('#sync-text').textContent = words[st] || '';
    btn.title = st !== 'error' ? ''
      : mode === 'cloud' ? 'Couldn’t reach your account. Changes are kept here and sync when it’s back.'
        : 'Couldn’t reach the PC. Changes are kept here and sync when it’s back.';
  }
  const syncOpts = {
    getState: () => state,
    setState: (s) => { state = normalize(s); localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); undoSnap = null; applyTheme(); render(); },
    isBusy: () => {
      const a = document.activeElement;
      return !!(a && a.matches && a.matches('input, textarea')) || !!document.querySelector('dialog[open]');
    },
    onStatus: renderSync,
  };
  async function helperThere() {
    try {
      const res = await fetch('/api/sync/version', { cache: 'no-store' });
      return res.ok && /json/.test(res.headers.get('content-type') || '');
    } catch { return false; }
  }
  async function startSync() {
    if (sync) sync.stop();
    sync = null;
    if (cloud && cloud.user()) {
      mode = 'cloud';
      // This phone last held someone else's tasks: start blank, theirs are safe in their account.
      sync = cloud.startSync({ ...syncOpts, onSwitch: () => syncOpts.setState(null) });
    } else if (await helperThere()) {
      mode = 'helper';
      sync = TallySync.create({ ...syncOpts, key: 'tally', pullFirst: true });
      sync.syncNow();
    } else mode = 'none';
    renderSync('idle');
  }

  // ---------- Account ----------
  const SIGNIN_PROMPT_OFF = 'tally.signinPromptOff';
  function openAccount() {
    const u = cloud.user();
    $('#account-text').textContent = u
      ? `Signed in as ${u.email}. Your tasks and notes sync with every device you sign in on.`
      : 'Sign in to keep track of your tasks and notes on all your devices.';
    $('#account-in').hidden = !!u;
    $('#account-skip').hidden = !!u;
    $('#account-out').hidden = !u;
    $('#account-sync').hidden = !u;
    $('#account-sheet').showModal();
  }
  $('#sync-btn').addEventListener('click', () => { if (cloud) openAccount(); else if (sync) sync.syncNow(); });
  // Tap above the sheet to close it (e.g. opened by accident).
  for (const id of ['#account-sheet', '#install-sheet']) {
    $(id).addEventListener('click', (e) => {
      if (e.target === e.currentTarget && e.clientY < e.currentTarget.getBoundingClientRect().top) e.currentTarget.close();
    });
  }
  if (cloud) {
    cloud.onChange(async (u) => {
      await startSync();
      if (u) toast(`Signed in as ${u.email}`);
    });
    $('#account-in').addEventListener('click', async () => {
      const { error } = await cloud.signInWithGoogle();
      if (error) toast('Couldn’t start the Google sign-in. Try again.');
    });
    $('#account-sync').addEventListener('click', () => { $('#account-sheet').close(); if (sync) sync.syncNow(); });
    $('#account-out').addEventListener('click', async () => {
      if (!confirm('Sign out on this phone? Your tasks stay here and in your account, but stop syncing until you sign in again.')) return;
      $('#account-sheet').close();
      if (sync) await sync.syncNow(); // send the last changes up first
      await cloud.signOut();
      toast('Signed out');
    });
    $('#account-sheet').addEventListener('close', () => {
      if ($('#account-sheet').returnValue === 'skip') localStorage.setItem(SIGNIN_PROMPT_OFF, '1');
    });
  }

  // A new day at midnight: move "today" along if it was showing.
  let lastToday = todayKey();
  setInterval(() => {
    const t = todayKey();
    if (t !== lastToday) { if (day === lastToday && !document.querySelector('dialog[open]')) goDay(t); lastToday = t; }
  }, 60000);

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---------- Add to Home Screen ----------
  // In the browser (not opened from the Home Screen), suggest adding it first:
  // on iPhone the Home Screen app keeps its own sign-in, separate from Safari.
  const INSTALL_PROMPT_OFF = 'tally.installPromptOff';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const SHARE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11M8 7l4-3.5L16 7"/><path d="M8.5 10.5H6v10h12v-10h-2.5"/></svg>';
  let installEvent = null; // Android: Chrome's own install prompt, when it offers one
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; renderInstall(); });
  window.addEventListener('appinstalled', () => {
    if ($('#install-sheet').open) $('#install-sheet').close('installed');
    toast('Added. Open Tally from your Home Screen and sign in there.');
  });
  function renderInstall() {
    const steps = isIOS
      ? [`Tap ${SHARE_SVG} <b>Share</b> (in Safari's toolbar, or under <b>⋯</b>)`, 'Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>', 'Open <b>Tally</b> from your Home Screen and sign in']
      : installEvent ? ['Tap <b>Install</b> below', 'Open <b>Tally</b> from your Home Screen and sign in']
        : ['Tap the browser menu <b>⋮</b>', 'Tap <b>Add to Home screen</b> or <b>Install app</b>', 'Open <b>Tally</b> from your Home Screen and sign in'];
    $('#install-steps').innerHTML = steps.map((s) => `<li>${s}</li>`).join('');
    $('#install-go').hidden = !installEvent || isIOS;
  }
  $('#install-go').addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    installEvent = null;
    renderInstall();
    if (outcome === 'accepted') $('#install-sheet').close('installed');
  });
  /** Shows the Add to Home Screen sheet; resolves once it's closed. */
  function askInstall() {
    renderInstall();
    $('#install-sheet').showModal();
    return new Promise((resolve) => $('#install-sheet').addEventListener('close', () => {
      if ($('#install-sheet').returnValue === 'browser') localStorage.setItem(INSTALL_PROMPT_OFF, '1');
      resolve($('#install-sheet').returnValue);
    }, { once: true }));
  }

  applyTheme();
  render();
  (async () => {
    if (cloud) await cloud.init();
    await startSync();
    // In the browser: suggest the Home Screen first; signing in comes after, in the app.
    if (!standalone && !localStorage.getItem(INSTALL_PROMPT_OFF) && !(cloud && cloud.user())) {
      if (await askInstall() === 'installed') return;
    }
    // First visit with the cloud set up: offer to sign in (once).
    if (cloud && !cloud.user() && !localStorage.getItem(SIGNIN_PROMPT_OFF)) openAccount();
  })();
})();
