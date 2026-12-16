param(
    [switch]$Status,
    [switch]$Install,
    [switch]$SyncOnly,
    [switch]$Restore,
    [switch]$DryRun,
    [switch]$NoWebPatch,
    [switch]$NoAutoGuard,
    [switch]$NoAutoStart,
    [switch]$Launch,
    [switch]$Silent,
    [ValidateSet("standard", "full-fa", "reading", "dev")]
    [string]$Preset = "standard",
    [ValidateSet("auto", "prompt", "off")]
    [string]$Recovery = "auto",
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
$env:URTL_RECOVERY = $Recovery
$env:URTL_FONT = $Font
$env:URTL_MONO = $MonoFont
$env:URTL_LOCALIZE = if ($LocalizeUi) { "1" } else { "0" }
$env:URTL_DIGITS = if ($PersianDigits) { "1" } else { "0" }
$env:URTL_LH = [string]$LineHeight
$env:URTL_SCALE = [string]$TextScale
$env:URTL_NOAUTOSTART = if ($NoAutoStart -or $NoAutoGuard) { "1" } else { "0" }
$env:URTL_DESKTOP = $DesktopPath
$env:URTL_DIST = $DistDir
$env:URTL_LAUNCH = if ($Launch) { "1" } else { "0" }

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
const guardian = require(path.join(root, 'tools', 'guardian.js'));
const cdpDaemon = require(path.join(root, 'tools', 'cdp-daemon.js'));

const mode = process.env.URTL_MODE;
const desktopPath = process.env.URTL_DESKTOP || '';
const distDir = process.env.URTL_DIST || '';

(async () => {
  if (mode === 'status') {
    const sys = detect.inspectSystem({ customDesktopPath: desktopPath, customDistDir: distDir });
    const cdp = await cdpDaemon.probeCdpState({ timeoutMs: 1000 });
    console.log(JSON.stringify({
      desktop: sys.desktop,
      legacyWeb: sys.legacyWeb,
      runtime: {
        pluginInstalled: sys.runtime.pluginInstalled,
        webview2Policy: sys.runtime.webview2Policy,
        autoStart: sys.runtime.autoStart,
        legacyGuardPresent: sys.runtime.legacyGuardPresent,
        legacyVbsShortcuts: sys.runtime.legacyVbsShortcuts,
        daemon: sys.runtime.daemon,
        guardian: sys.runtime.guardian,
        relaunchStatus: sys.runtime.relaunchStatus
      },
      cdp: cdp,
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

  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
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
    version: pkg.version || '2.0.0',
    preset: process.env.URTL_PRESET,
    autoStart: process.env.URTL_NOAUTOSTART !== '1',
    recovery: process.env.URTL_RECOVERY || 'auto',
    defaults: settings
  };

  if (mode === 'dry-run') {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unsloth-rtl-ps-dry-'));
    try {
      const psPolicy = runtime.buildWebView2PolicyScript('set', cdpDaemon.DEFAULT_CDP_PORT);
      const vbs = runtime.buildDaemonVbs({ daemonScript: path.join(tmp, 'cdp-daemon.js') });
      const rec = guardian.decideRecovery({
        platform: 'win32',
        mode: cfg.recovery,
        rtlEnabled: true,
        fingerprint: 'new|1:2',
        lastGoodFingerprint: 'old|1:1',
        appAgeMs: 10000
      });
      console.log('[ok] Dry run completed (policy=' + psPolicy.length + ' chars, vbs=' + vbs.length + ' chars, recovery=' + rec.action + ')');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    return;
  }

  if (mode === 'sync') {
    const res = runtime.syncConfigOnly({ customDesktopPath: desktopPath, autoStart: cfg.autoStart, config: cfg });
    res.logs.forEach(l => console.log(l));
  } else {
    const res = runtime.installAll({
      customDesktopPath: desktopPath,
      customDistDir: distDir,
      autoStart: cfg.autoStart,
      config: cfg
    });
    res.logs.forEach(l => console.log(l));
  }

  if (process.env.URTL_LAUNCH === '1') {
    const exe = detect.resolveDesktopExe(desktopPath);
    if (exe) {
      const rtDir = detect.getRuntimeDir();
      const lres = runtime.launchUnslothWithRtl(exe, path.join(rtDir, 'runtime', 'cdp-daemon.js'), cdpDaemon.DEFAULT_CDP_PORT);
      console.log('[ok] Launched Unsloth Studio (PID ' + lres.pid + ')');
    }
  }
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
