/* The Quick Sticky window (quick.html). */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  // Tally's own data in this browser (the same site), see assets/app.js.
  const STATE = 'todoCalendar.v1', INBOX = 'tally.inbox';
  const DEFAULT_TAGS = [{ id: 'urgent', name: 'Urgent', color: '#d0675f' }, { id: 'normal', name: 'Normal', color: '#6f9bd1' }, { id: 'relaxed', name: 'Relaxed', color: '#6cb383' }];
  let settings = {}, tags = DEFAULT_TAGS, tag = 'normal', starred = false, done = false;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const onPc = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  const cloud = window.TallyCloud && TallyCloud.available ? TallyCloud : null;

  function useSettings(s) {
    settings = s || {};
    if (Array.isArray(settings.tags) && settings.tags.length) tags = settings.tags;
    if (!tags.some((t) => t.id === tag)) tag = tags[0].id;
    applyTheme(); renderTags();
  }
  const HINT = 'Ctrl+Enter or Esc saves it to Unfiled';
  let user = null, viaHelper = false;
  // This window can open in another browser than the one Tally is used in. It
  // signs in for itself then, so the stickies reach the account either way.
  function renderAccount(saved) {
    $('#who').hidden = !user;
    $('#who-text').textContent = $('#who-text').title = user ? `Signed in as ${user.email}` : '';
    const waiting = (load(INBOX) || []).length;
    $('#account').hidden = !cloud || !!user || viaHelper;
    $('#account-text').textContent = saved ? 'Saved here. Sign in and it goes to your account.'
      : waiting ? `Not signed in. ${waiting === 1 ? '1 sticky is' : `${waiting} stickies are`} waiting to reach your account.`
        : 'Not signed in, so stickies can’t reach your account yet.';
  }
  const popup = !!cloud && cloud.signInReturn(); // this is the sign-in window coming back from Google
  const ready = (async () => {
    if (cloud) {
      await cloud.init();
      user = cloud.user();
      cloud.onChange((u) => {
        user = u;
        $('#msg').hidden = true;
        renderAccount();
        $('#hint').textContent = u ? 'Signed in' : HINT;
        if (u) sendWaiting();
        $('#text').focus();
      });
    }
    if (popup) {
      document.body.replaceChildren(Object.assign(document.createElement('p'), { textContent: user ? 'Signed in. You can close this window.' : 'That didn’t work. Close this window and try again.' }));
      if (user) setTimeout(() => window.close(), 400); // (after the other window has been told)
      return;
    }
    // Opened from the PC helper with no account: that shared copy is the one to add to.
    viaHelper = onPc && !user && await fetch('/api/sync', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null)).then((doc) => { if (doc && doc.state) useSettings(doc.state.settings); return !!(doc && doc.state); }).catch(() => false);
    renderAccount();
    if (user) sendWaiting();
  })();
  /** Just signed in, or an earlier one couldn't be sent: send what's waiting. */
  async function sendWaiting() {
    const n = (load(INBOX) || []).length;
    if (n && await deliver() && !saving) $('#hint').textContent = n === 1 ? 'Your waiting sticky was sent to Unfiled' : `${n} waiting stickies sent to Unfiled`;
    if (!saving) useSettings((load(STATE) || {}).settings);
  }
  function applyTheme() {
    const t = settings.theme || 'system';
    const dark = t === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : t.endsWith('dark');
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  function renderTags() {
    $('#tags').replaceChildren(...tags.map((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip' + (t.id === tag ? ' on' : ''); b.textContent = t.name;
      b.style.setProperty('--c', t.color);
      b.addEventListener('click', () => { tag = t.id; renderTags(); $('#text').focus(); });
      return b;
    }));
  }
  useSettings((load(STATE) || {}).settings);
  $('#signin').addEventListener('click', async () => {
    $('#msg').hidden = true;
    try {
      if (await cloud.signInInPopup()) { $('#account-text').textContent = 'Finish signing in in the other window…'; return; }
      // No pop-ups allowed: sign in right here instead. What's written is kept and goes up afterwards.
      if ($('#text').value.trim()) { toInbox(); $('#text').value = ''; }
      const { error } = await cloud.signInWithGoogle();
      if (error) throw error;
    } catch (e) { problem('Couldn’t start the Google sign-in. Check your connection and try again.'); }
  });
  $('#signout').addEventListener('click', async () => {
    $('#signout').disabled = true;
    if (load(INBOX)) await deliver(); // send the last ones up first
    await cloud.signOut();
    $('#signout').disabled = false;
  });
  $('#star').addEventListener('click', () => {
    starred = !starred;
    $('#star').classList.toggle('on', starred); $('#star').setAttribute('aria-pressed', String(starred));
    $('#text').focus();
  });

  /** What's written, without empty lines or an empty bullet at the end. */
  const written = () => $('#text').value.replace(/\s+$/, '').replace(/(?:^|\n)\t*[•◦▪☐☑]$/, '').replace(/\s+$/, '');
  function note() {
    let text = written();
    if (settings.notesAutoCap !== false && window.TallyCore) text = TallyCore.capitalize(text);
    const now = new Date().toISOString();
    return { id: TallyCore.uid(), kind: 'sticky', folder: null, starred, tag, text, created: now, updated: now };
  }
  /** Leave the sticky where Tally picks it up (an open tab right away, otherwise the next time it opens). */
  function toInbox() { localStorage.setItem(INBOX, JSON.stringify([...(load(INBOX) || []), note()])); }
  /** Close the window. One that has been to other pages can't close itself: clear it for the next sticky and say what happened. */
  function finish(what) {
    done = true;
    window.close();
    setTimeout(() => {
      $('#text').value = '';
      starred = false;
      $('#star').classList.remove('on'); $('#star').setAttribute('aria-pressed', 'false');
      $('#save').textContent = 'Save';
      $('#hint').textContent = what;
      done = saving = false;
      $('#text').focus();
    }, 250);
  }
  function problem(text) { $('#msg').textContent = text; $('#msg').hidden = false; }

  /** With no Tally tab open, put the inbox into the saved notes here and sync it, so the phone has it too.
      True when it reached the account, or Tally here will see to it. */
  let sending = null;
  const deliver = () => (sending = (sending || Promise.resolve()).then(deliverNow, deliverNow));
  async function deliverNow() {
    const open = navigator.locks && (await navigator.locks.query()).held.some((l) => l.name === 'tally.open');
    if (!navigator.locks || open) return true; // the open tab takes it from the inbox
    let state = load(STATE);
    const last = localStorage.getItem('tally.cloudUser');
    // Tally was never opened in this browser, or what's saved here is another account's (it's safe in that account).
    const blank = !state || !state.notes || (!!user && !!last && last !== user.id);
    if (!user && (blank || last)) return false; // signed out: it waits in the inbox until someone signs in
    if (blank) {
      // Nothing here yet: add to the account's own copy. No leftovers from an
      // earlier sync, or missing tasks would look like deleted ones.
      for (const k of ['tally.cloud.syncBase', 'tally.cloud.syncVersion', 'tally.cloudUser']) localStorage.removeItem(k);
      state = { tasks: {}, recurring: [], settings: {}, meta: {}, notes: { folders: [], items: [], trash: [] } };
    }
    const have = new Set((state.notes.items || []).map((n) => n.id));
    state.notes.items = [...(state.notes.items || []), ...(load(INBOX) || []).filter((n) => !have.has(n.id))];
    if (!blank) { localStorage.setItem(STATE, JSON.stringify(state)); localStorage.removeItem(INBOX); }
    if (!user) return true;
    let ok = false;
    const sync = await new Promise((resolve) => {
      let s = null;
      setTimeout(() => resolve(s), 6000); // no connection: it's kept here and goes up next time
      s = cloud.startSync({
        pullFirst: blank, // an account with nothing in it yet is left for Tally to fill
        getState: () => state,
        setState: (s) => { state = s; localStorage.setItem(STATE, JSON.stringify(s)); },
        onStatus: (st) => { if (st !== 'syncing') { ok = st === 'synced'; setTimeout(() => resolve(s), 0); } },
      });
    });
    if (sync) sync.stop();
    if (ok && blank) localStorage.removeItem(INBOX);
    return ok || !blank;
  }
  let saving = false;
  async function save() {
    if (done || saving) return;
    if (!written().trim()) return finish('Nothing to save');
    saving = true;
    $('#save').textContent = 'Saving…';
    try {
      await ready;
      if (viaHelper) {
        const n = note();
        const res = await fetch('/api/quick-note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: n.text, tag, starred }) });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Tally said ${res.status}`);
      } else {
        toInbox();
        done = true; // it's safe from here on, even if the window is closed
        if (!await deliver() && !user) {
          // Nowhere for it to go yet: say so instead of closing as if all is well.
          $('#text').value = '';
          renderAccount(true);
          $('#save').textContent = 'Save';
          done = saving = false;
          return;
        }
      }
      finish('Saved to Unfiled');
    } catch (e) {
      if (done) return finish('Saved to Unfiled');
      problem(e.message.includes('fetch') ? 'Couldn’t reach Tally. Is it running?' : e.message);
      saving = false;
      $('#save').textContent = 'Save';
    }
  }
  $('#save').addEventListener('click', save);
  $('#discard').addEventListener('click', () => { if (!saving) finish('Discarded'); });
  addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' && (e.ctrlKey || e.metaKey)) || e.key === 'Escape') { e.preventDefault(); if (!popup) save(); }
  });
  // Closed with the window's X: still save what was written.
  addEventListener('pagehide', () => {
    if (done || popup || !written().trim()) return;
    if (viaHelper) { const n = note(); navigator.sendBeacon('/api/quick-note', new Blob([JSON.stringify({ text: n.text, tag, starred })], { type: 'text/plain' })); } else toInbox();
  });

  // ----- Bullets and checkboxes, as in Tally's notes -----
  // "- " starts a bullet and "[] " a checkbox, Enter adds the next (on an empty
  // one it ends the list), Tab and Shift+Tab indent, a click ticks a box. Typed
  // in with insertText, so Ctrl+Z undoes it.
  const box = $('#text'), BULLETS = ['•', '◦', '▪'], LINE = /^(\t*)([•◦▪☐☑]) /;
  const isBox = (c) => c === '☐' || c === '☑';
  const prefix = (depth, mark) => '\t'.repeat(depth) + (isBox(mark) ? mark : BULLETS[depth % 3]) + ' ';
  const put = (a, b, t) => { box.setSelectionRange(a, b); document.execCommand(t ? 'insertText' : 'delete', false, t); };
  const lineAt = (pos) => {
    const all = box.value, start = all.lastIndexOf('\n', pos - 1) + 1, nl = all.indexOf('\n', pos), end = nl < 0 ? all.length : nl;
    return { start, end, text: all.slice(start, end) };
  };
  const lists = () => settings.notesBullets !== false && box.selectionStart === box.selectionEnd;
  box.addEventListener('beforeinput', (e) => {
    if (e.inputType !== 'insertText' || e.data !== ' ' || e.isComposing || !lists()) return;
    const pos = box.selectionStart, l = lineAt(pos), before = box.value.slice(l.start, pos);
    const bullet = /^(\t*)[-*]$/.exec(before), check = /^(\t*)\[( |x|X)?\]$/.exec(before);
    if (!bullet && !check) return;
    e.preventDefault();
    put(l.start, pos, bullet ? prefix(bullet[1].length, '•') : prefix(check[1].length, check[2] && check[2] !== ' ' ? '☑' : '☐'));
  });
  box.addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || !lists()) return;
    const pos = box.selectionStart, l = lineAt(pos), m = LINE.exec(l.text);
    if (!m) return;
    const depth = m[1].length, at = l.start + m[0].length;
    if (e.key === 'Enter' && !e.shiftKey && pos >= at) {
      e.preventDefault();
      const next = isBox(m[2]) ? '☐' : m[2];
      if (l.text.slice(m[0].length).trim()) put(pos, pos, '\n' + prefix(depth, next));
      else put(l.start, l.end, depth ? prefix(depth - 1, next) : '');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const p = prefix(Math.max(0, Math.min(6, depth + (e.shiftKey ? -1 : 1))), m[2]);
      if (p === m[0]) return;
      put(l.start, at, p);
      const to = Math.max(l.start + p.length, pos + p.length - m[0].length);
      box.setSelectionRange(to, to);
    } else if (e.key === 'Backspace' && pos === at) {
      e.preventDefault();
      put(l.start, pos, depth ? prefix(depth - 1, m[2]) : '');
    }
  });
  box.addEventListener('input', () => { $('#hint').textContent = HINT; }); // (over “Saved” or “Discarded” from the last one)
  box.addEventListener('click', () => {
    const pos = box.selectionStart, l = lineAt(pos), m = LINE.exec(l.text), at = m && l.start + m[1].length;
    if (!m || !isBox(m[2]) || box.selectionEnd !== pos || pos < at || pos > at + 1) return;
    put(at, at + 1, m[2] === '☐' ? '☑' : '☐');
    const end = lineAt(at).end;
    box.setSelectionRange(end, end);
  });

  box.focus();
})();
