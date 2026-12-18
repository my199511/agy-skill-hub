$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$TargetDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\agy-skill-hub"

Write-Host "Installing agy-skill-hub to $TargetDir ..."
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

foreach ($sub in @("mcp", "ui", "assets", "skills")) {
    $dest = Join-Path $TargetDir $sub
    if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
    Copy-Item -Recurse -Force (Join-Path $ScriptDir $sub) $dest
}

foreach ($file in @("plugin.json", "mcp_config.json", "LICENSE", "README.md", "README_EN.md")) {
    $src = Join-Path $ScriptDir $file
    if (Test-Path $src) {
        Copy-Item -Force $src (Join-Path $TargetDir $file)
    }
}

Write-Host "Installed successfully!"
Write-Host "Open Antigravity -> left sidebar '技能中心' (or run /skill-hub in chat)."
