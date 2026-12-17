# Tally

**A personal to-do calendar and notes app that runs on your own PC, with an optional iPhone app that syncs over Tailscale.**

No accounts, no cloud, and nothing to install beyond Python. Your tasks and notes stay on your computer, with daily backups.

- [Features](#features)
- [Run it on your PC](#run-it-on-your-pc)
- [Start it automatically with Windows](#start-it-automatically-with-windows)
- [Quick Sticky hotkey (optional)](#quick-sticky-hotkey-optional)
- [Set up the iPhone app (optional)](#set-up-the-iphone-app-optional)
- [Put it on the web (GitHub Pages)](#put-it-on-the-web-github-pages)
- [Data and backups](#data-and-backups)
- [Importing an old Google Sheet](#importing-an-old-google-sheet)
- [Project layout](#project-layout)

---

## Features

### Calendar
- Month, week or year view of your tasks, with seasonal colors for each month. The week view is the roomy one, with bigger text and each task's description shown under it.
- **Tags:** Urgent, Normal and Relaxed, shown as colored pills. You can rename them and change their colors.
- **Times:** typing "Dentist 1pm" sets the time to 1:00pm and keeps "Dentist".
- **Repeating tasks:** daily, weekly on chosen days, every N days, or monthly. Editing one changes it from that day on and leaves earlier days as they were.
- **Drag and drop:** move a task to another day, or reorder it within a day.
- **Keyboard-first:** arrow keys move between rows; start typing to fill a row; press Enter to go to the next one.
- **Undo and redo:** Ctrl+Z and Ctrl+Y.
- **Holidays:** the holiday's name and icon on its day, with a border in its colors. Settings > Holidays picks Subtle (a thin colored outline), Festive (a garland, like holly on Christmas) or Off.

### Notes
- **Stickies** for quick thoughts and **full notes** for longer writing.
- **Folders:** nested, renamable and colored. Notes outside a folder show under **Unfiled**.
- **Lists:** stars, tags, per-note colors, and sorting (newest, last edited, title, length, tag, or your own order).
- **Writing aids:** automatic bullets and checklists, autocorrect, first-word capitals, links and headings.
- **Split a note:** Ctrl+Shift+− splits a note in two at the cursor.
- **Quick Sticky:** press `Q` on the calendar to jot a sticky without leaving it, or set up a [hotkey](#quick-sticky-hotkey-optional) that works anywhere on your PC.
- **Recently Deleted:** keeps deleted notes for 30 days. You can also export notes as Markdown.

### iPhone app (optional)
- Shows today's list with large checkboxes; swipe between days or weeks.
- Add tasks, edit them, or skip a repeating task for one day. Swipe a task left to move it to tomorrow or delete it.
- Tap the date to jump to any day on a month calendar; pull down to sync.
- The gear in the top right has the account, sync status, this phone's theme and the buddy switch; it shows a dot when something isn't synced.
- On empty days the little buddy hangs out on the add bar: tap to call it over, or pick it up and toss it.
- Jot and edit stickies.
- Syncs both ways, merging changes made on both sides, and works offline: through your account when signed in, or through the PC helper.

Press `?` in the app to see every keyboard shortcut.

---

## Run it on your PC

**You need:** Windows, [Python 3](https://www.python.org/downloads/) (check "Add Python to PATH" during install), and Chrome or Edge.

1. Clone or download this repository.
2. Double-click **`Open Tally.cmd`**.

This starts a small helper (`tools/serve.py`) in the background and opens Tally at:

```
http://127.0.0.1:8765/tally.html
```

Bookmark that address. The helper only accepts connections from your own computer (and, if you set it up, your phone over Tailscale). It saves backups and keeps the phone in sync. Running `Open Tally.cmd` again is safe: if the helper is already running, it just opens the page.

To run the helper by hand instead:

```
python tools/serve.py          # start the helper
python tools/serve.py --open   # start it if needed and open the page
```

---

## Start it automatically with Windows

To skip the launcher after every restart, have Windows start the helper when you sign in. It runs silently, with no window.

1. Press **Win + R**, type `shell:startup` and press Enter. This opens your Startup folder.
2. Right-click in the folder and choose **New → Shortcut**.
3. For the location, enter the following. Replace the paths with where Python and Tally are on your PC.
   ```
   "C:\Path\To\Python\pythonw.exe" "C:\Path\To\Tally\tools\serve.py"
   ```
   To find `pythonw.exe`, run `where pythonw` in a terminal.
4. Name it **Tally helper** and click Finish.
5. Right-click the new shortcut, choose **Properties**, set **Start in** to your Tally folder (for example `C:\Path\To\Tally`), and click OK.

From then on, the helper starts every time you sign in, and the bookmark works straight away.

> **After updating Tally** (a `git pull` or new download), restart the helper so it picks up the new code. Either sign out and back in, or end `pythonw.exe` in Task Manager and double-click the Startup shortcut.

---

## Quick Sticky hotkey (optional)

Jot a sticky note from anywhere on your PC, even when Tally isn't open. Press the hotkey, type, then press **Ctrl+Enter** (or Esc, or just close the window). The note goes to **Notes → Unfiled**.

Set it up once from the Tally folder:

```
powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1
```

This adds a **Tally Quick Sticky** shortcut to your Start Menu with the hotkey **Ctrl+Alt+N**.
- **A different key:** add `-Hotkey "CTRL+ALT+S"`.
- **Remove it:** add `-Remove`.
- **Needs:** the helper running (see [Start it automatically](#start-it-automatically-with-windows)), plus Chrome or Edge.
- **If the hotkey doesn't respond at first:** sign out and back in once so Windows picks it up.

---

## Set up the iPhone app (optional)

The phone reaches the helper on your PC through [Tailscale](https://tailscale.com), a free private network between your own devices. Nothing is exposed to the internet.

**Your PC needs to be on and awake to sync,** but the Tally tab doesn't need to be open. When the PC can't be reached, the phone keeps working offline and catches up later.

### 1. Install Tailscale on both devices
- **PC:** download it from [tailscale.com/download](https://tailscale.com/download) and sign in.
- **iPhone:** install **Tailscale** from the App Store and sign in with the **same account**.

Both devices should now appear in your [Tailscale admin console](https://login.tailscale.com/admin/machines).

### 2. Share Tally with your phone
Open a **new** terminal on the PC (any folder works) and run:

```
tailscale serve --bg 8765
```

- If the terminal says `tailscale` is not recognized, open a new terminal window or use the full path: `& "C:\Program Files\Tailscale\tailscale.exe" serve --bg 8765`.
- If it asks you to enable HTTPS for your tailnet, open the link it gives you, approve, and run the command again.

It prints an address like `https://your-pc.your-tailnet.ts.net`. This only needs to be done once; it keeps running after restarts.

### 3. Sync the PC first
Refresh the Tally tab on your PC. The sync icon in the bottom bar (two circling arrows) should show "Synced" when you hover over it. This creates the shared copy the phone will join.

### 4. Add it to your Home Screen
1. On the iPhone, make sure Tailscale is connected.
2. In **Safari**, open your address with `/mobile.html` on the end:
   ```
   https://your-pc.your-tailnet.ts.net/mobile.html
   ```
3. Tap **Share → Add to Home Screen**.

Tally now opens like an app. The pill at the top right shows the sync status; tap it to sync right away.

**Troubleshooting**
| What you see | What to do |
| --- | --- |
| `{"error": "forbidden"}` | The helper is an older version. Restart it (see the note under [Start it automatically](#start-it-automatically-with-windows)). |
| "Waiting for PC" | The PC hasn't synced yet. Refresh the Tally tab on the PC. |
| "Can't reach PC" | Check that the PC is on and awake, and that Tailscale is connected on both devices. |

---

## Put it on the web (GitHub Pages)

Anyone can use Tally from a link, with no install. Each person's tasks and notes stay in their own browser.

1. The repository has to be **public** (GitHub Pages on a free account needs that).
2. On GitHub: **Settings > Pages**, under "Build and deployment" choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute the site is at `https://<your-username>.github.io/Tally/`.

On the website there's no helper and no phone sync (those need `tools/serve.py` on your PC), but backups still work:

- **Chrome or Edge:** in Backups, **Choose backup folder…** (e.g. a new `Tally backups` folder in Documents). Tally saves `tally-backup-YYYY-MM-DD.json` there every day and after each change, keeping the last 30 days. If the browser asks again on a later visit, click **Allow** on the banner.
- **Other browsers:** **Download a copy** now and then; **Restore from file** brings it back.

Each person's tasks belong to the site's address: if the address changes (say, adding a custom domain later), people need to download a copy and restore it at the new address.

Your own data is never in the repository: the spreadsheets, `assets/import-data.js`, `backups/` and `data/` are all git-ignored.

## Accounts and sync (Supabase)

With an account, people sign in with Google and their tasks and notes sync across all their devices: the PC page, the phone page and any browser. Nobody's PC has to be on; the shared copy lives in a free [Supabase](https://supabase.com) project. Each person has one row in the `tally_data` table, and row level security means they can only read and write their own. The sign-in is remembered on each device until they sign out.

Setup (once, by whoever hosts the site):

1. Create a Supabase project. In **SQL Editor** create the `tally_data` table with row level security (user_id, data, version, updated_at; one row per person, policies so `auth.uid() = user_id`).
2. In Google Cloud make an OAuth client (Web application) with the redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`, and publish the consent screen so anyone can sign in. Put its client ID and secret into Supabase under **Authentication > Sign In / Providers > Google**.
3. In Supabase **Authentication > URL Configuration**, set the Site URL to the Pages address and add `https://<your-username>.github.io/Tally/**` (and `http://127.0.0.1:8765/**` for the helper) to the redirect URLs.
4. Put the project URL and its **publishable key** (Project Settings > API Keys) at the top of `assets/cloud.js`. The publishable key is meant to be public; the table's security rules are what protect the data. Until the key is filled in, Tally runs without accounts, exactly as before.

Good to know:

- On the free plan, Supabase pauses a project after about a week with no use at all. The **Keep Supabase awake** GitHub Action (`.github/workflows/keep-supabase-awake.yml`) prevents that by calling a tiny `public.keepalive()` database function every day. Create the function once in the SQL Editor:
  ```sql
  create function public.keepalive() returns text language sql stable as $$ select 'ok' $$;
  grant execute on function public.keepalive() to anon;
  ```
  GitHub normally turns off scheduled Actions after 60 days without commits; this one re-enables itself on every run so it keeps going. If the project ever does pause, resume it from the Supabase dashboard. Tasks are never lost: every device also keeps its own copy.
- The project owner can see the table in the Supabase dashboard. Tally never shows anyone else's tasks.
- On a phone, open the site: it first shows how to add Tally to the Home Screen (on iPhone, **Share > Add to Home Screen**). Then open it from the Home Screen and sign in there, since the Home Screen app keeps its own sign-in.


## Data and backups

- **Where it lives:** tasks and notes are saved in the browser (localStorage) as you go. Hover over the save icon in the bottom bar to see the last save.
- **Daily backups:** the helper writes `backups/tally-backup-YYYY-MM-DD.json`, refreshes it a few seconds after each change, and keeps 30 days. If the browser's data is ever wiped, Tally restores the newest backup on its own. To restore by hand, use ⚙ → **Restore from file…**.
- **Phone sync:** the shared copy is kept in `data/sync.json`. Each device merges its changes into it piece by piece (each task, note, setting and so on). If both sides changed the very same thing, the device that syncs second keeps its version.
- **Opened as a plain file:** opening `tally.html` directly as a file works, but it can't back up or sync. A banner offers to move its tasks to the helper version.

`backups/` and `data/` are in `.gitignore`, so your personal data is never committed.

---

## Importing an old Google Sheet

Export the sheet as `.xlsx`, then run:

```
pip install openpyxl
python tools/import_xlsx.py "To Do.xlsx"
```

This writes `assets/import-data.js` (also gitignored). Tally imports it automatically the first time it runs. You can also import it later from ⚙ → **Import spreadsheet tasks**, which skips duplicates.

---

## Project layout

| Path | What it is |
| --- | --- |
| `tally.html` | The PC app (calendar and notes) |
| `index.html` | Front page: opens `tally.html` (for GitHub Pages) |
| `mobile.html`, `sw.js` | The iPhone app and its offline cache |
| `quick.html` | The Quick Sticky window (hotkey) |
| `assets/app.js` | PC app logic |
| `assets/mobile.js` | Phone app logic |
| `assets/core.js` | Shared date, repeat and time-parsing helpers |
| `assets/holidays.js` | Holiday dates and their border art |
| `assets/sync.js` | Three-way merge sync between devices |
| `assets/cloud.js` | Google sign-in and the Supabase sync transport |
| `assets/vendor/supabase.js` | supabase-js 2.120.1 (MIT), vendored so the site has no outside script |
| `tools/serve.py` | Local helper: serves the app, backups and the sync API |
| `tools/quick-sticky-shortcut.ps1` | Makes the Quick Sticky hotkey shortcut |
| `tools/import_xlsx.py` | One-time importer for an old Google Sheet |
| `Open Tally.cmd` | Starts the helper and opens the app |
| `CHANGELOG.md` | What changed in each version |
