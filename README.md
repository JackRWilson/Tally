# Tally

Tally is a monthly to-do calendar that runs on your own computer. No hosting, nothing to install beyond Python.

## Use it

Double-click **`Open Tally.cmd`**. It starts a small helper in the background (only reachable from this computer) and opens the calendar at `http://127.0.0.1:8765/tally.html`. Bookmark that page if you like, but run the launcher first after a restart.

- **Add a task:** click an empty row in a day and type. Enter adds the task and moves to the next row. Esc stops.
- **Check off:** tick the box. Done tasks get that month's highlight color.
- **Edit, tag, repeat:** click a task's text.
  - **Tags:** Relaxed, Normal or Urgent. New tasks start as Normal. Tags show as a colored stripe on the task.
  - **Time (optional):** set a time and it shows before the task, e.g. `2:30p`.
  - **Repeat:** daily, weekly on chosen days, every N days, or monthly. Editing a repeating task changes it from that day forward, so earlier history stays as it was.
- **Move:** drag a task to another day, or up and down within a day. Dragging a repeating task moves only that one day's copy.
- **Navigate:** use the ‹ › arrows, the ← → keys, or **Today** (or press `T`).
- **Undo:** Ctrl+Z, or the Undo button in the pop-up message.
- **Settings (⚙):** theme, minimum rows per day, each month's check-off color, and tag names and colors.

## Data and backups

Tasks are saved in the browser (localStorage). While the calendar is opened through the launcher, the helper (`tools/serve.py`) writes `backups/tally-backup-YYYY-MM-DD.json` and refreshes today's file a few seconds after each change. It keeps the last 30 days. If the browser's data is ever wiped, the page restores the newest backup on its own.

Opening `tally.html` directly as a file still works, but Chrome won't let a file page write to folders, so it can't back up. A banner offers to move its tasks over to the launcher version.

`backups/` is in `.gitignore`. To restore by hand, open ⚙ → **Restore from file…**.

## Importing the old Google Sheet

```
python tools/import_xlsx.py "To Do.xlsx"
```

This writes `assets/import-data.js`. The page imports it automatically the first time it runs. You can also import it later from ⚙ → **Import spreadsheet tasks**, which skips duplicates.
