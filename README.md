# To-Do-Calendar

A monthly to-do calendar that runs straight from a file. No server, nothing to install.

## Use it

Open `to_do.html` in Chrome or Edge (double-click it).

- **Add a task:** click an empty row in a day and type. Enter adds the task and moves to the next row. Esc stops.
- **Check off:** tick the box. Done tasks get that month's highlight color.
- **Edit, tag, repeat:** click a task's text.
  - **Tags:** Urgent, Hurry, Normal or Relaxed. Tags show as a colored stripe on the task.
  - **Repeat:** daily, weekly on chosen days, every N days, or monthly. Editing a repeating task changes it from that day forward, so earlier history stays as it was.
- **Move:** drag a task to another day, or up and down within a day. Dragging a repeating task moves only that one day's copy.
- **Navigate:** use the ‹ › arrows, the ← → keys, or **Today** (or press `T`).
- **Undo:** Ctrl+Z, or the Undo button in the pop-up message.
- **Settings (⚙):** theme, minimum rows per day, each month's check-off color, and tag names and colors.

## Data and backups

Tasks are saved in the browser (localStorage). The first time you open the page, choose the `backups/` folder in this project when it asks. After that, the page writes `todo-backup-YYYY-MM-DD.json` there every day and keeps today's file up to date as you make changes. It keeps the last 30 days.

If the browser asks for permission again, a banner shows up. Click it once.

`backups/` is in `.gitignore`.

To restore, open ⚙ → **Restore from file…** and pick a backup.

## Importing the old Google Sheet

```
python tools/import_xlsx.py "To Do.xlsx"
```

This writes `assets/import-data.js`. The page imports it automatically the first time it runs. You can also import it later from ⚙ → **Import spreadsheet tasks**, which skips duplicates.
