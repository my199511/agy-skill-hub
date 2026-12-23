$ErrorActionPreference = "Stop"

$RepoSlug = "my199511/agy-skill-hub"
$TargetDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\agy-skill-hub"

function Copy-PluginRuntime {
    param([string]$SourceRoot)

    Write-Host "Installing agy-skill-hub to $TargetDir ..."
    New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

    foreach ($sub in @("mcp", "sidecars", "ui", "assets", "skills")) {
        $dest = Join-Path $TargetDir $sub
        if (Test-Path $dest) { Remove-Item -Recurse -Force $dest }
        $src = Join-Path $SourceRoot $sub
        if (Test-Path $src) {
            Copy-Item -Recurse -Force $src $dest
        }
    }

    foreach ($file in @("plugin.json", "mcp_config.json", "LICENSE", "README.md", "README_EN.md")) {
        $src = Join-Path $SourceRoot $file
        if (Test-Path $src) {
            Copy-Item -Force $src (Join-Path $TargetDir $file)
        }
    }
}

$ScriptPath = $MyInvocation.MyCommand.Path
$LocalRoot = if ($ScriptPath) { Split-Path -Parent $ScriptPath } else { "" }

if ($LocalRoot -and (Test-Path (Join-Path $LocalRoot "plugin.json"))) {
    Copy-PluginRuntime -SourceRoot $LocalRoot
} else {
    $TempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("agy-skill-hub-" + [System.Guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null
    try {
        $ZipPath = Join-Path $TempRoot "agy-skill-hub.zip"
        $ArchiveUrl = "https://github.com/$RepoSlug/archive/refs/heads/main.zip"
        Write-Host "Downloading $RepoSlug from GitHub..."
        Invoke-WebRequest -Uri $ArchiveUrl -OutFile $ZipPath -UseBasicParsing
        Expand-Archive -Path $ZipPath -DestinationPath $TempRoot -Force
        $Manifest = Get-ChildItem -Path $TempRoot -Filter "plugin.json" -Recurse | Select-Object -First 1
        if (-not $Manifest) {
            throw "Failed to locate plugin.json in downloaded archive."
        }
        Copy-PluginRuntime -SourceRoot $Manifest.Directory.FullName
    } finally {
        if (Test-Path $TempRoot) { Remove-Item -Recurse -Force $TempRoot }
    }
}

Write-Host "Installed successfully!"
Write-Host "Open Antigravity -> left sidebar '技能中心' (or run /skill-hub in chat)."
