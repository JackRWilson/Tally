@echo off
rem Starts the Tally backup helper in the background (if it isn't already
rem running) and opens the calendar in your browser.
cd /d "%~dp0"
where pythonw >nul 2>nul && (
  start "" pythonw tools\serve.py --open
) || (
  start "Tally helper" /min python tools\serve.py --open
)
