/* Tally cloud: Google sign-in and syncing through Supabase, so the same tasks
   show up on every device someone signs in on. Each person's tasks are one row
   in public.tally_data that only they can read or write (row level security).
   The sign-in is remembered on the device until they sign out.
   Email and password sign-ins need a second step: a code emailed to them.
   Until it's entered the session doesn't count (and the database refuses it). */
(() => {
  const URL = 'https://vyckrfabtcdlgjzxynpq.supabase.co';
  // The publishable (anon) key is meant to be public: what protects the data is
  // the table's row level security, not this key.
  const KEY = 'sb_publishable_ronigwqrt3Mlmn56K3KIwg_3GzYi1Gd';
  const LAST_USER = 'tally.cloudUser';
  const SYNC_KEY = 'tally.cloud';

  const available = !!window.supabase && !KEY.startsWith('PASTE') && location.protocol !== 'file:';
  const client = available ? window.supabase.createClient(URL, KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'tally.auth' },
  }) : null;

  let user = null;
  let pending = null; // signed in with a password, still waiting for the emailed code
  const listeners = [];

  /** Did this sign-in pass more than a password (Google, or the emailed code)? */
  function strong(session) {
    try {
      const amr = JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).amr;
      return !Array.isArray(amr) || amr.some((m) => m.method !== 'password');
    } catch (e) { return true; } // can't tell here; the database still checks
  }
  function take(session) {
    const ok = session && strong(session);
    pending = session && !ok ? session.user : null;
    return ok ? session.user : null;
  }

  /** Reads the remembered sign-in (and finishes a Google sign-in coming back). */
  async function init() {
    if (!client) return null;
    try {
      const { data } = await client.auth.getSession();
      user = take(data.session);
    } catch (e) { user = null; }
    client.auth.onAuthStateChange((event, session) => {
      const next = take(session);
      if ((next && next.id) === (user && user.id)) { user = next; return; }
      user = next;
      // Let supabase finish its own work before anyone reacts.
      setTimeout(() => listeners.forEach((fn) => fn(user)), 0);
    });
    // Tidy the address bar after coming back from Google.
    if (/access_token=|error_description=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    return user;
  }

  function signInWithGoogle() {
    return client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
    });
  }

  /** Email and password. Each returns a message to show, or null when it worked. */
  function friendly(error) {
    const m = (error && error.message) || '';
    if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
    if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Sign in instead.';
    if (/email not confirmed/i.test(m)) return 'Confirm your email first: check your inbox for the link.';
    if (/rate limit/i.test(m)) return 'Too many tries. Wait a minute and try again.';
    if (/expired|invalid.*token|token.*invalid|otp/i.test(m)) return 'That code didn’t work. Check it, or send a new one.';
    if (/only request this after|security purposes/i.test(m)) return 'Wait a minute before sending another code.';
    if (/fetch|network/i.test(m)) return 'Couldn’t reach the server. Check your connection.';
    return m || 'Something went wrong. Try again.';
  }
  async function signInWithEmail(email, password) {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) return friendly(error);
    if (data.session && !strong(data.session)) pending = data.session.user;
    return null;
  }
  /** The second step: email a one-time code, then check it. */
  async function sendCode(email) {
    const { error } = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    return error ? friendly(error) : null;
  }
  async function verifyCode(email, code) {
    const { error } = await client.auth.verifyOtp({ email, token: code, type: 'email' });
    return error ? friendly(error) : null;
  }
  /** { error } on failure, { confirm: true } when the account needs its email confirmed first. */
  async function signUpWithEmail(email, password) {
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) return { error: friendly(error) };
    if (data.session && !strong(data.session)) pending = data.session.user;
    return { confirm: !data.session };
  }

  /** Wires up an email form: { root, email, password, msg, signIn, signUp } elements
      and onDone() once signed in. Enter in the password box signs in. After the
      password, root gets class code-mode and its .signin-code part asks for the
      emailed code (#…-code input, [data-code=verify|resend|back] buttons). */
  function bindEmailForm(f) {
    const say = (text, ok) => { f.msg.textContent = text || ''; f.msg.hidden = !text; f.msg.classList.toggle('ok', !!ok); };
    const q = (s) => f.root.querySelector(s);
    const codeBox = q('.signin-code input'), codeText = q('.signin-code-text');
    const btns = () => [f.signIn, f.signUp, ...f.root.querySelectorAll('[data-code]')];
    const busy = (on) => { btns().forEach((b) => { b.disabled = on; }); };
    const codeMode = (email, sent) => {
      f.root.classList.toggle('code-mode', !!email);
      if (!email) return;
      codeText.textContent = sent ? `We emailed a sign-in code to ${email}. Enter it to finish signing in.`
        : `Finish signing in as ${email} with the code we emailed you.`;
      codeBox.value = '';
      setTimeout(() => codeBox.focus(), 50);
    };
    // Password worked: send the code and switch to the code step.
    const second = async () => {
      const email = pending ? pending.email : f.email.value.trim();
      f.password.value = '';
      const err = await sendCode(email);
      codeMode(email, !err);
      say(err || '');
    };
    const values = () => {
      const email = f.email.value.trim(), password = f.password.value;
      if (!/^\S+@\S+\.\S+$/.test(email)) { say('Enter your email address.'); f.email.focus(); return null; }
      if (password.length < 6) { say('Passwords are at least 6 characters.'); f.password.focus(); return null; }
      return { email, password };
    };
    f.signIn.addEventListener('click', async () => {
      const v = values();
      if (!v) return;
      busy(true); say('');
      const err = await signInWithEmail(v.email, v.password);
      if (err) say(err); else if (pending) await second(); else { f.password.value = ''; f.onDone(); }
      busy(false);
    });
    f.signUp.addEventListener('click', async () => {
      const v = values();
      if (!v) return;
      busy(true); say('');
      const r = await signUpWithEmail(v.email, v.password);
      if (r.error) say(r.error);
      else if (r.confirm) say('Almost done: check your email for a link to confirm your account, then sign in here.', true);
      else if (pending) await second();
      else { f.password.value = ''; f.onDone(); }
      busy(false);
    });
    f.password.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.signIn.click(); } });
    q('[data-code=verify]').addEventListener('click', async () => {
      const code = codeBox.value.replace(/\D/g, '');
      if (code.length < 6) { say('Enter the code from the email.'); codeBox.focus(); return; }
      if (!pending) { codeMode(null); return; }
      busy(true); say('');
      const err = await verifyCode(pending.email, code);
      busy(false);
      if (err) { say(err); codeBox.select(); } else { codeMode(null); f.onDone(); }
    });
    q('[data-code=resend]').addEventListener('click', async () => {
      if (!pending) return;
      busy(true);
      const err = await sendCode(pending.email);
      busy(false);
      say(err || 'Sent a new code. Check your email.', !err);
    });
    q('[data-code=back]').addEventListener('click', async () => {
      await signOut();
      say('');
      codeMode(null);
    });
    codeBox.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); q('[data-code=verify]').click(); } });
    // Opening the form again picks up where they left off (code step if waiting).
    return { reset: () => { say(''); f.password.value = ''; codeMode(pending && pending.email, false); } };
  }

  async function signOut() {
    if (client) await client.auth.signOut({ scope: 'local' });
    user = null;
    pending = null;
    listeners.forEach((fn) => fn(null));
  }

  /** The shared copy for TallySync: one row per person, with a version number
      so two devices saving at once can't overwrite each other. */
  function transport(uid) {
    const table = () => client.from('tally_data');
    const fail = (error) => { const e = new Error(`cloud: ${error.message || error.code}`); e.cause = error; throw e; };
    return async (method, body) => {
      if (method === 'VERSION') {
        const { data, error } = await table().select('version').eq('user_id', uid).maybeSingle();
        if (error) fail(error);
        return { version: data ? Number(data.version) : 0 };
      }
      if (method === 'GET') {
        const { data, error } = await table().select('data, version').eq('user_id', uid).maybeSingle();
        if (error) fail(error);
        return data ? { version: Number(data.version), state: data.data } : { version: 0, state: null };
      }
      const v = Number(body.version) || 0;
      if (!v) {
        const { error } = await table().insert({ user_id: uid, data: body.state, version: 1 });
        if (error && error.code === '23505') return { conflict: true }; // another device got there first
        if (error) fail(error);
        return { version: 1 };
      }
      const { data, error } = await table()
        .update({ data: body.state, version: v + 1, updated_at: new Date().toISOString() })
        .eq('user_id', uid).eq('version', v).select('version');
      if (error) fail(error);
      if (!data || !data.length) return { conflict: true }; // someone saved in between
      return { version: v + 1 };
    };
  }

  /** Starts syncing for the signed-in person. If someone else used this
      device's copy last, theirs is put aside and this person's tasks come down
      instead (onSwitch(blank) is asked to swap in a blank state first). */
  function startSync(opts) {
    if (!user || !window.TallySync) return null;
    const last = localStorage.getItem(LAST_USER);
    if (last && last !== user.id) {
      localStorage.removeItem(`${SYNC_KEY}.syncBase`);
      localStorage.removeItem(`${SYNC_KEY}.syncVersion`);
      if (opts.onSwitch) opts.onSwitch();
    }
    localStorage.setItem(LAST_USER, user.id);
    const sync = TallySync.create({ ...opts, key: SYNC_KEY, transport: transport(user.id) });
    sync.schedule(100);
    return sync;
  }

  window.TallyCloud = {
    available,
    init,
    user: () => user,
    /** Waiting on the emailed code (the person's email), or null. */
    pendingEmail: () => (pending ? pending.email : null),
    onChange: (fn) => listeners.push(fn),
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    bindEmailForm,
    signOut,
    startSync,
    // For automated tests only (password accounts made in the Supabase dashboard).
    _signInWithPassword: (email, password) => client.auth.signInWithPassword({ email, password }),
  };
})();
