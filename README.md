# Tally

**A to-do calendar and notes app that keeps up with you on all of your devices.**

### > [Open Tally](https://jackrwilson.github.io/Tally/)

Nothing to download. Open the link, sign in with Google, and your tasks and notes sync across every device you use. A quick tour shows you around the first time.

- [Getting started](#getting-started)
- [Features](#features)
- [Your data](#your-data)
- [Run your own copy](#run-your-own-copy)
- [Run it locally on Windows (optional)](#run-it-locally-on-windows-optional)
- [Project layout](#project-layout)

---

## Getting started

### On your computer
1. Open **[jackrwilson.github.io/Tally](https://jackrwilson.github.io/Tally/)** in Chrome, Edge, Safari or Firefox.
2. Click **Sign in with Google**, or **Use without an account** to keep everything in that browser only.
3. Follow the short tour, then click an empty row in any day and start typing.

### On your phone
1. Open the same link in Safari (iPhone) or Chrome (Android).
2. Follow the prompt to **add Tally to your Home Screen**. On iPhone: **Share → Add to Home Screen**.
3. Open Tally from your Home Screen and sign in there with the same Google account.

Tally then opens full screen like an app, works offline, and syncs whenever it's online.

---

## Features

### Calendar
- **Month, week and year views**, with a seasonal color for each month. The week view is the roomy one, with each task's notes shown in full.
- **Tags:** Urgent, Normal and Relaxed, shown as colored pills. Rename them and change their colors in Settings.
- **Times:** type "Dentist 1pm" (or just "1p") and Tally sets the time to 1:00pm and keeps "Dentist".
- **Repeating tasks:** daily, weekly on chosen days, every N days, or monthly. Editing one changes it from that day on and leaves earlier days alone.
- **Drag and drop:** move a task to another day or reorder it within a day.
- **Keyboard-first:** arrow keys move around, start typing to fill a row, Enter goes to the next one. Press `?` to see every shortcut.
- **Undo and redo**, plus **find and replace** (Ctrl+F, Ctrl+H).
- **Holidays:** the holiday's name and icon on its day, with a subtle outline or a festive border (Settings → Holidays).

### Notes
- **Stickies** for quick thoughts and **full notes** for longer writing.
- **Formatting in full notes:** bold, italic, underline, strikethrough, text sizes and colors, highlights, alignment, and tables with columns and rows you can drag to size. Paste from Word, Google Docs or Excel and it comes along.
- **Folders:** nested, renamable and colored. Notes outside a folder show under **Unfiled**.
- **Stars, tags, colors and sorting**, plus automatic bullets and checklists, autocorrect, links and headings.
- **Quick Sticky:** press `Q` on the calendar to jot a note without leaving it.
- **Recently Deleted** keeps deleted notes for 30 days. Export everything as Markdown.

### On your phone
- Today's list with big checkboxes. Swipe the list to change days, or tap the date to jump to any day on a month calendar.
- **Swipe a task left** to move it to tomorrow or delete it. Repeating tasks get **Skip**.
- **Pull down** to sync right away. The **gear** holds your account, sync status, the phone's theme and more, and shows a dot if something isn't synced.
- Jot and edit sticky notes.

### And a little buddy
A small character sits on the bottom bar, a different one each month. It has coffee in the morning, puts on a night cap and dozes or finds something to do when you're away (fishing, reading, stretching, building an igloo) and cheers when today's tasks are done. Click it and it hops; pick it up, swing it and toss it. On the phone it hangs out on empty days. You can turn it off in Settings.

---

## Your data

- **Signed in:** your tasks and notes are stored in your own row of a [Supabase](https://supabase.com) database, protected so only your account can read or write it. Every device also keeps its own copy, so Tally works offline and nothing is lost if the connection drops.
- **Without an account:** everything stays in that browser.
- **Backups (Chrome and Edge):** in the Backups window (the box icon in the bottom bar), choose a folder and Tally saves a dated backup there every day, keeping the last 30. In other browsers, **Download a copy** now and then. **Restore from file** brings a backup back.
- **Sync:** each device merges its changes piece by piece (each task, note and setting), so edits made on different devices are combined. If two devices change the very same thing, the one that syncs last wins.

---

## Run your own copy

Tally is a plain static site, with no build step and no server of its own. To host your own:

<details>
<summary><b>1. Put it on GitHub Pages</b></summary>

1. Fork this repository (it needs to be **public** for Pages on a free account).
2. In the fork, go to **Settings → Pages**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
3. After a minute it's live at `https://<your-username>.github.io/Tally/`.

Without step 2 below, Tally runs with no accounts: each person's tasks stay in their browser, with folder backups.
</details>

<details>
<summary><b>2. Add Google sign-in and sync (Supabase, free)</b></summary>

1. Create a [Supabase](https://supabase.com) project. In the **SQL Editor**, run:
   ```sql
   create table public.tally_data (
     user_id uuid primary key default auth.uid() references auth.users on delete cascade,
     data jsonb not null,
     version bigint not null default 1,
     updated_at timestamptz not null default now()
   );
   alter table public.tally_data enable row level security;
   create policy "read own"   on public.tally_data for select to authenticated using (auth.uid() = user_id);
   create policy "insert own" on public.tally_data for insert to authenticated with check (auth.uid() = user_id);
   create policy "update own" on public.tally_data for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
   revoke all on public.tally_data from anon, authenticated; -- only what's needed:
   grant select, insert, update on public.tally_data to authenticated;

   -- Lets the daily GitHub Action keep the free project from pausing.
   create function public.keepalive() returns text language sql stable as $$ select 'ok' $$;
   grant execute on function public.keepalive() to anon;
   ```
2. In [Google Cloud](https://console.cloud.google.com), create an OAuth client (Web application) with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, and publish the consent screen. Put its client ID and secret into Supabase under **Authentication → Sign In / Providers → Google**.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to your Pages address and add `https://<your-username>.github.io/Tally/**` to the redirect URLs.
4. Put your project URL and **publishable key** (Project Settings → API Keys) at the top of `assets/cloud.js`, and put the same project URL in the `Content-Security-Policy` line near the top of `tally.html`, `mobile.html`, `quick.html` and `index.html` (browsers block the connection otherwise). The publishable key is meant to be public; the table's security rules protect the data.

**Keeping it awake:** Supabase's free plan pauses a project after about a week without use. The **Keep Supabase awake** GitHub Action (`.github/workflows/keep-supabase-awake.yml`) calls `keepalive()` once a day and re-enables itself each run, so GitHub's 60-day limit on scheduled workflows doesn't stop it.

**Privacy:** the project owner can see the table in the Supabase dashboard. Tally itself never shows anyone else's tasks.
</details>

---

## Run it locally on Windows (optional)

This is how Tally started: a small Python helper on your own PC that serves the app, writes daily backups to a folder, and can sync an iPhone over Tailscale. You don't need any of it to use the website.

<details>
<summary><b>Run the helper</b></summary>

**You need:** Windows, [Python 3](https://www.python.org/downloads/) (check "Add Python to PATH"), and Chrome or Edge.

1. Clone or download this repository.
2. Double-click **`Open Tally.cmd`**. It starts the helper (`tools/serve.py`) and opens `http://127.0.0.1:8765/tally.html`.

The helper only accepts connections from your own computer (and your phone over Tailscale, if set up). It writes `backups/tally-backup-YYYY-MM-DD.json` daily and after each change, keeps 30 days, and restores the newest one if the browser's data is ever wiped. Signing in works here too (add `http://127.0.0.1:8765/**` to Supabase's redirect URLs).

To run it by hand: `python tools/serve.py` (add `--open` to open the page).
</details>

<details>
<summary><b>Start it automatically with Windows</b></summary>

1. Press **Win + R**, type `shell:startup` and press Enter.
2. Right-click → **New → Shortcut**, with this location (use your own paths; `where pythonw` finds Python):
   ```
   "C:\Path\To\Python\pythonw.exe" "C:\Path\To\Tally\tools\serve.py"
   ```
3. Name it **Tally helper**. In its **Properties**, set **Start in** to your Tally folder.

After updating Tally, restart the helper (sign out and back in, or end `pythonw.exe` in Task Manager and run the shortcut).
</details>

<details>
<summary><b>Quick Sticky hotkey</b></summary>

Jot a sticky from anywhere on your PC with **Ctrl+Alt+N**, even when Tally isn't open. It goes to **Notes → Unfiled** and syncs to your account. The window opens in Chrome or Edge; the first time, click **Sign in with Google** in it (even if you use Tally in another browser).

```
powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1
```

Add `-Hotkey "CTRL+ALT+S"` for a different key, `-Url http://127.0.0.1:8765/quick.html` if you use the helper without an account, or `-Remove` to take it away. If the hotkey doesn't respond at first, sign out and back in once.
</details>

<details>
<summary><b>Sync an iPhone over Tailscale (without an account)</b></summary>

The phone reaches the helper through [Tailscale](https://tailscale.com), a free private network between your own devices. The PC needs to be on and awake to sync.

1. Install Tailscale on the PC and the iPhone, signed in to the same account.
2. On the PC, run `tailscale serve --bg 8765`. It prints an address like `https://your-pc.your-tailnet.ts.net` (approve HTTPS if it asks).
3. Refresh Tally on the PC so it creates the shared copy (`data/sync.json`).
4. On the iPhone, open `https://your-pc.your-tailnet.ts.net/mobile.html` in Safari and **Add to Home Screen**.

If the phone says "Waiting for PC", refresh Tally on the PC. "Can't reach PC" means the PC is asleep or Tailscale isn't connected.
</details>

<details>
<summary><b>Import an old Google Sheet</b></summary>

Export the sheet as `.xlsx`, then:

```
pip install openpyxl
python tools/import_xlsx.py "To Do.xlsx"
```

This writes `assets/import-data.js` (git-ignored), which Tally imports the first time it runs. You can also import it later from Settings → **Import spreadsheet tasks**, which skips duplicates.
</details>

Personal data is never committed: spreadsheets, `assets/import-data.js`, `backups/` and `data/` are all git-ignored.

---

## Project layout

| Path | What it is |
| --- | --- |
| `index.html` | Front page: opens the app |
| `tally.html` | The computer app (calendar and notes) |
| `mobile.html`, `sw.js` | The phone app and its offline cache |
| `quick.html` | The Quick Sticky window (hotkey) |
| `assets/app.js`, `assets/mobile.js` | Computer and phone app logic |
| `assets/core.js` | Shared date, repeat and time-parsing helpers, and the saved copy (repairing it, sharing it between tabs) |
| `assets/boot.js`, `assets/front.js`, `assets/quick.js` | Small scripts for `tally.html` (theme, phones), `index.html` and `quick.html` |
| `assets/rich.js`, `assets/rich.css` | Formatting and tables in full notes |
| `assets/sync.js` | Three-way merge sync between devices |
| `assets/cloud.js` | Google sign-in and syncing through Supabase |
| `assets/tour.js` | The first-time tour |
| `assets/buddy.js`, `assets/buddy-acts.js` | The little buddy, and its library of acts |
| `assets/holidays.js` | Holiday dates and their border art |
| `assets/vendor/supabase.js` | supabase-js (MIT), included so the site loads no outside scripts |
| `.github/workflows/keep-supabase-awake.yml` | Daily ping that keeps the free Supabase project awake |
| `tools/serve.py` | Optional local helper: serves the app, backups and Tailscale sync |
| `tools/quick-sticky-shortcut.ps1` | Makes the Quick Sticky hotkey shortcut |
| `tools/import_xlsx.py` | One-time importer for an old Google Sheet |
| `Open Tally.cmd` | Starts the helper and opens the app |
| `CHANGELOG.md` | What changed in each version |

## License

[MIT](LICENSE)
