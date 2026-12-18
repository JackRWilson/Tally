# Makes a Start Menu shortcut that opens Tally's Quick Sticky window, with a
# hotkey that works from anywhere in Windows (default Ctrl+Alt+N).
#
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1 -Hotkey "CTRL+ALT+S"
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1 -Remove
#
# It opens the window from the live site, so the sticky goes where your Tally is:
# Notes > Unfiled, synced to your account. The window needs Chrome or Edge (other
# browsers can't open a small one); click "Sign in with Google" in it once.
# Using the PC helper without an account instead? Add -Url http://127.0.0.1:8765/quick.html
param(
  [string]$Hotkey = "CTRL+ALT+N",
  [string]$Url = "https://jackrwilson.github.io/Tally/quick.html",
  [switch]$Remove
)

$link = Join-Path ([Environment]::GetFolderPath('Programs')) 'Tally Quick Sticky.lnk'
if ($Remove) {
  if (Test-Path $link) { Remove-Item $link -Confirm:$false; "Removed $link" } else { "No shortcut to remove." }
  return
}

# Chrome, or Edge if there's no Chrome: both can open a page as a small app window.
$browser = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $browser) { throw "Couldn't find Chrome or Edge." }

$shell = New-Object -ComObject WScript.Shell
$s = $shell.CreateShortcut($link)
$s.TargetPath = $browser
$s.Arguments = "--app=$Url --window-size=460,380"
$s.Hotkey = $Hotkey
$s.Description = 'Tally Quick Sticky'
$s.IconLocation = "$browser,0"
$s.Save()
"Made $link"
"Press $Hotkey anywhere to jot a sticky."
