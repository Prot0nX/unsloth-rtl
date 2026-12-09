param(
    [switch]$Status,
    [switch]$Install,
    [switch]$SyncOnly,
    [switch]$Restore,
    [switch]$DryRun,
    [switch]$NoWebPatch,
    [switch]$NoAutoGuard,
    [switch]$Launch,
    [switch]$Silent,
    [ValidateSet("standard", "full-fa", "reading", "dev")]
    [string]$Preset = "standard",
    [string]$Font = "Vazirmatn",
    [string]$MonoFont = "",
    [switch]$LocalizeUi,
    [switch]$PersianDigits,
    [double]$LineHeight = 1.85,
    [int]$TextScale = 100,
    [string]$DesktopPath = "",
    [string]$DistDir = ""
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js 22+ is required on PATH."
    exit 1
}

$env:URTL_ROOT = $Root
$env:URTL_PRESET = $Preset
$env:URTL_FONT = $Font
$env:URTL_MONO = $MonoFont
$env:URTL_LOCALIZE = if ($LocalizeUi) { "1" } else { "0" }
$env:URTL_DIGITS = if ($PersianDigits) { "1" } else { "0" }
$env:URTL_LH = [string]$LineHeight
$env:URTL_SCALE = [string]$TextScale
$env:URTL_NOWEB = if ($NoWebPatch) { "1" } else { "0" }
$env:URTL_NOGUARD = if ($NoAutoGuard) { "1" } else { "0" }
$env:URTL_DESKTOP = $DesktopPath
$env:URTL_DIST = $DistDir

if ($Status) {
    $env:URTL_MODE = "status"
} elseif ($Restore) {
    $env:URTL_MODE = "restore"
} elseif ($DryRun) {
    $env:URTL_MODE = "dry-run"
} elseif ($SyncOnly) {
    $env:URTL_MODE = "sync"
} else {
    $env:URTL_MODE = "install"
}

$js = @'
const path = require('path');
const fs = require('fs');
const os = require('os');
const root = process.env.URTL_ROOT;
const cfgApi = require(path.join(root, 'src', 'payload', 'config.js'));
const detect = require(path.join(root, 'tools', 'unsloth-detect.js'));
const buildTool = require(path.join(root, 'tools', 'build-payload.js'));
const runtime = require(path.join(root, 'tools', 'launcher-runtime.js'));
const webPatcher = require(path.join(root, 'tools', 'web-patcher.js'));

const mode = process.env.URTL_MODE;
const desktopPath = process.env.URTL_DESKTOP || '';
const distDir = process.env.URTL_DIST || '';

(async () => {
  if (mode === 'status') {
    const sys = detect.inspectSystem({ customDesktopPath: desktopPath, customDistDir: distDir });
    console.log(JSON.stringify({
      desktop: sys.desktop,
      webUi: sys.webUi,
      runtime: {
        pluginInstalled: sys.runtime.pluginInstalled,
        launcherInstalled: sys.runtime.launcherInstalled,
        shortcutsManaged: sys.runtime.shortcutsManaged,
        daemon: sys.runtime.daemon,
        guardTask: sys.runtime.guardTask
      },
      fontsCount: sys.fonts.length,
      profilePath: sys.profilePath
    }, null, 2));
    return;
  }

  if (mode === 'restore') {
    const res = await runtime.restoreAll({ customDesktopPath: desktopPath, customDistDir: distDir });
    res.logs.forEach(l => console.log(l));
    return;
  }

  buildTool.buildPayload();
  const baseDefaults = cfgApi.buildDefaults({
    preset: process.env.URTL_PRESET,
    font: process.env.URTL_FONT
  });
  const settings = cfgApi.cleanSettings({
    fontName: process.env.URTL_FONT,
    monoFont: process.env.URTL_MONO || '',
    localizeUi: process.env.URTL_LOCALIZE === '1' ? true : baseDefaults.localizeUi,
    persianDigits: process.env.URTL_DIGITS === '1' ? true : baseDefaults.persianDigits,
    lineHeight: Number(process.env.URTL_LH) || baseDefaults.lineHeight,
    textScale: Number(process.env.URTL_SCALE) || baseDefaults.textScale
  }, baseDefaults);

  const cfg = {
    version: '1.0.0',
    preset: process.env.URTL_PRESET,
    patchWeb: process.env.URTL_NOWEB !== '1',
    autoGuard: process.env.URTL_NOGUARD !== '1',
    defaults: settings
  };

  if (mode === 'dry-run') {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unsloth-rtl-ps-dry-'));
    try {
      const fakeDist = path.join(tmp, 'dist');
      fs.mkdirSync(fakeDist, { recursive: true });
      fs.writeFileSync(path.join(fakeDist, 'index.html'), '<!doctype html><html><head></head><body></body></html>', 'utf8');
      webPatcher.patchWebUi(fakeDist, path.join(root, 'payload', 'unsloth-rtl.js'), cfg);
      console.log('[ok] Dry run completed in', fakeDist);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    return;
  }

  if (mode === 'sync') {
    const res = runtime.syncConfigOnly({ customDistDir: distDir, patchWeb: cfg.patchWeb, config: cfg });
    res.logs.forEach(l => console.log(l));
    return;
  }

  const res = runtime.installAll({
    customDesktopPath: desktopPath,
    customDistDir: distDir,
    patchWeb: cfg.patchWeb,
    autoGuard: cfg.autoGuard,
    config: cfg
  });
  res.logs.forEach(l => console.log(l));
})();
'@

$tmpJs = Join-Path $env:TEMP ("urtl-cli-" + [guid]::NewGuid().ToString("N") + ".js")
Set-Content -LiteralPath $tmpJs -Value $js -Encoding ASCII
try {
    & node $tmpJs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Remove-Item -LiteralPath $tmpJs -Force -ErrorAction SilentlyContinue
}

if ($Launch -and -not $Restore -and -not $DryRun -and -not $Status) {
    $rtDir = Join-Path $env:LOCALAPPDATA "unsloth-rtl"
    $vbs = Join-Path $rtDir "launch-unsloth-rtl.vbs"
    if (Test-Path $vbs) {
        Start-Process -FilePath "wscript.exe" -ArgumentList @("`"$vbs`"") -WindowStyle Hidden
    }
}
