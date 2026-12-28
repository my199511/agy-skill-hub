$ErrorActionPreference = "Stop"

$RepoSlug = "my199511/agy-skill-hub"
$Ref = if ($env:AGY_SKILL_HUB_REF) { $env:AGY_SKILL_HUB_REF } else { "main" }
$TargetDir = Join-Path $env:USERPROFILE ".gemini\config\plugins\agy-skill-hub"

function Get-ManifestVersion {
    param([string]$ManifestPath)
    if (Test-Path $ManifestPath) {
        try {
            return (Get-Content -Raw -Path $ManifestPath | ConvertFrom-Json).version
        } catch {
            return $null
        }
    }
    return $null
}

function Copy-PluginRuntime {
    param([string]$SourceRoot)

    $prevVer = Get-ManifestVersion -ManifestPath (Join-Path $TargetDir "plugin.json")
    $newVer = Get-ManifestVersion -ManifestPath (Join-Path $SourceRoot "plugin.json")

    if ($prevVer -and $newVer) {
        if ($prevVer -eq $newVer) {
            Write-Host "Reinstalling agy-skill-hub v$newVer to $TargetDir ..."
        } else {
            Write-Host "Updating agy-skill-hub v$prevVer -> v$newVer in $TargetDir ..."
        }
    } elseif ($newVer) {
        Write-Host "Installing agy-skill-hub v$newVer to $TargetDir ..."
    } else {
        Write-Host "Installing agy-skill-hub to $TargetDir ..."
    }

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

if ($LocalRoot -and (Test-Path (Join-Path $LocalRoot "plugin.json")) -and (-not $env:AGY_SKILL_HUB_REF)) {
    Copy-PluginRuntime -SourceRoot $LocalRoot
} else {
    $TempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("agy-skill-hub-" + [System.Guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null
    try {
        $ZipPath = Join-Path $TempRoot "agy-skill-hub.zip"
        if ($Ref.StartsWith("v")) {
            $ArchiveUrl = "https://github.com/$RepoSlug/archive/refs/tags/$Ref.zip"
        } else {
            $ArchiveUrl = "https://github.com/$RepoSlug/archive/refs/heads/$Ref.zip"
        }
        Write-Host "Downloading $RepoSlug ($Ref) from GitHub..."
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
