# Windows: creates "MedClip Studio" on the Desktop. Run once in PowerShell:
#   powershell -ExecutionPolicy Bypass -File .\scripts\make-desktop-shortcut.ps1
$ErrorActionPreference = 'Stop'
$medclip = Split-Path -Parent $PSScriptRoot
$desktop = [Environment]::GetFolderPath('Desktop')
$lnk = Join-Path $desktop 'MedClip Studio.lnk'
$shell = New-Object -ComObject WScript.Shell
$s = $shell.CreateShortcut($lnk)
$s.TargetPath = 'powershell.exe'
$s.Arguments = "-NoExit -Command ""Set-Location '$medclip'; Write-Host 'MedClip Studio: npx medclip methods | check <clip> | build <clip>'"""
$s.WorkingDirectory = $medclip
$s.Description = 'Open a terminal in the MedClip Studio folder'
$ico = Join-Path $medclip 'assets\brand\MedClip-Studio.ico'
if (Test-Path $ico) { $s.IconLocation = $ico }
$s.Save()
Write-Host "Created: $lnk"
