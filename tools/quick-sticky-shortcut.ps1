# Makes a Start Menu shortcut that opens Tally's Quick Sticky window, with a
# hotkey that works from anywhere in Windows (default Ctrl+Alt+N).
#
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1 -Hotkey "CTRL+ALT+S"
#   powershell -ExecutionPolicy Bypass -File tools\quick-sticky-shortcut.ps1 -Remove
#
# The Tally helper must be running (it is if it starts with Windows). The sticky
# lands in Notes > Unfiled; an open Tally tab picks it up within a few seconds.
param(
  [string]$Hotkey = "CTRL+ALT+N",
  [int]$Port = 8765,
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
$s.Arguments = "--app=http://127.0.0.1:$Port/quick.html --window-size=460,380"
$s.Hotkey = $Hotkey
$s.Description = 'Tally Quick Sticky'
$s.IconLocation = "$browser,0"
$s.Save()
"Made $link"
"Press $Hotkey anywhere to jot a sticky."
