'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const WEBVIEW2_POLICY_PATH = 'HKCU:\\Software\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments';
const WEBVIEW2_VALUE_NAME = 'unsloth-studio.exe';
const RUN_KEY_PATH = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const RUN_VALUE_NAME = 'UnslothRTL-Daemon';
const LEGACY_TASK_NAME = 'UnslothRTL-AutoGuard';

const CURATED_FONTS = [
    'Vazirmatn', 'Estedad', 'Shabnam', 'Sahel', 'Mikhak', 'Samim', 'Parastoo', 'Tanha',
    'Vazirmatn FD', 'Vazirmatn NL', 'Vazir', 'Dana', 'Yekan Bakh', 'YekanBakh',
    'B Yekan', 'IRANSansX', 'IRANYekan', 'Nahid', 'Gandom', 'Lalezar'
];

function getRuntimeDir(env) {
    const e = env || process.env;
    const localAppData = e.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'unsloth-rtl');
}

function getProfilePath(env) {
    const e = env || process.env;
    const appData = e.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'unsloth-rtl', 'config.json');
}

function readSavedProfile(profilePath) {
    const p = profilePath || getProfilePath();
    try {
        if (!fs.existsSync(p)) return null;
        return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (e) {
        return null;
    }
}

function saveProfile(profile, profilePath) {
    const p = profilePath || getProfilePath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    const tmp = p + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(profile, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, p);
    return p;
}

function resolveDesktopExe(customPath, env) {
    const e = env || process.env;
    const localAppData = e.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    if (customPath && typeof customPath === 'string' && customPath.trim()) {
        const trimmed = customPath.trim();
        for (const c of [trimmed, path.join(trimmed, 'unsloth-studio.exe')]) {
            if (fs.existsSync(c) && fs.statSync(c).isFile()) return path.resolve(c);
        }
        return '';
    }
    const candidates = [
        path.join(localAppData, 'Unsloth Studio (Desktop)', 'unsloth-studio.exe'),
        path.join(e.ProgramFiles || 'C:\\Program Files', 'Unsloth Studio (Desktop)', 'unsloth-studio.exe')
    ];

    for (const c of candidates) {
        if (c && fs.existsSync(c) && fs.statSync(c).isFile()) {
            return path.resolve(c);
        }
    }
    return '';
}

function resolveWebDistDir(customDist, env) {
    const e = env || process.env;
    const studioHome = e.UNSLOTH_STUDIO_HOME || e.STUDIO_HOME || path.join(os.homedir(), '.unsloth', 'studio');
    const candidates = [];
    if (customDist && typeof customDist === 'string' && customDist.trim()) {
        candidates.push(customDist.trim());
    }
    candidates.push(path.join(studioHome, 'unsloth_studio', 'Lib', 'site-packages', 'studio', 'frontend', 'dist'));
    for (const c of candidates) {
        if (c && fs.existsSync(path.join(c, 'index.html'))) {
            return path.resolve(c);
        }
    }
    return '';
}

function inspectLegacyWebPatch(distDir) {
    if (!distDir) {
        return { found: false, distDir: '', patched: false, hasBackup: false, hasLegacyArtifacts: false };
    }
    const indexPath = path.join(distDir, 'index.html');
    const backupPath = indexPath + '.fa-orig';
    let patched = false;
    try {
        const html = fs.readFileSync(indexPath, 'utf8');
        patched = html.indexOf('UNSLOTH_RTL_START') !== -1 || html.indexOf('/unsloth-rtl.js') !== -1;
    } catch (e) {}
    const hasBackup = fs.existsSync(backupPath);
    const hasPayload = fs.existsSync(path.join(distDir, 'unsloth-rtl.js'));
    const hasConfig = fs.existsSync(path.join(distDir, 'unsloth-rtl-config.js'));
    return {
        found: true,
        distDir: distDir,
        indexPath: indexPath,
        patched: patched,
        hasBackup: hasBackup,
        hasLegacyArtifacts: patched || hasBackup || hasPayload || hasConfig
    };
}

function readDaemonState(runtimeDir) {
    const dir = runtimeDir || getRuntimeDir();
    const statePath = path.join(dir, 'daemon-state.json');
    const pidPath = path.join(dir, 'daemon.pid');
    let state = null;
    let pid = null;
    let alive = false;
    try {
        if (fs.existsSync(statePath)) {
            state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
        }
    } catch (e) {}
    try {
        if (fs.existsSync(pidPath)) {
            pid = Number(fs.readFileSync(pidPath, 'utf8').trim()) || null;
        }
    } catch (e) {}
    if (pid) {
        try {
            process.kill(pid, 0);
            alive = true;
        } catch (e) {
            alive = false;
        }
    }
    return { pid: pid, alive: alive, state: state };
}

function readRelaunchStatus(runtimeDir, maxAgeMs) {
    const dir = runtimeDir || getRuntimeDir();
    const limit = maxAgeMs !== undefined ? maxAgeMs : 120000;
    const statusPath = path.join(dir, 'relaunch-status.json');
    if (!fs.existsSync(statusPath)) return null;
    try {
        const parsed = JSON.parse(fs.readFileSync(statusPath, 'utf8'));
        if (!parsed || typeof parsed !== 'object' || typeof parsed.at !== 'number') return null;
        if (limit > 0 && Date.now() - parsed.at > limit) return null;
        return parsed;
    } catch (e) {
        return null;
    }
}

function readJsonSafe(filePath, fallback) {
    try {
        if (!filePath || !fs.existsSync(filePath)) return fallback;
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
        return fallback;
    }
}

function shortcutScanDirs(env, home) {
    const e = env || process.env;
    const h = home || os.homedir();
    const appData = e.APPDATA || path.join(h, 'AppData', 'Roaming');
    const quickLaunch = path.join(appData, 'Microsoft', 'Internet Explorer', 'Quick Launch');
    const dirs = [
        path.join(h, 'Desktop'),
        e.OneDrive && path.join(e.OneDrive, 'Desktop'),
        e.OneDriveConsumer && path.join(e.OneDriveConsumer, 'Desktop'),
        e.OneDriveCommercial && path.join(e.OneDriveCommercial, 'Desktop'),
        path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
        path.join(quickLaunch, 'User Pinned', 'TaskBar'),
        path.join(quickLaunch, 'User Pinned', 'StartMenu'),
        quickLaunch,
        e.PUBLIC && path.join(e.PUBLIC, 'Desktop'),
        e.ProgramData && path.join(e.ProgramData, 'Microsoft', 'Windows', 'Start Menu', 'Programs')
    ].filter(Boolean);
    const seen = new Set();
    return dirs.filter(function (d) {
        const key = d.replace(/[\\/]+$/, '').toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function inspectSystem(opts) {
    const options = opts || {};
    const exePath = resolveDesktopExe(options.customDesktopPath);
    const distDir = resolveWebDistDir(options.customDistDir);
    const runtimeDir = getRuntimeDir();
    const legacyWeb = inspectLegacyWebPatch(distDir);
    const daemon = readDaemonState(runtimeDir);
    const guardianRaw = readJsonSafe(path.join(runtimeDir, 'guardian-state.json'), {});
    const relaunchStatus = readRelaunchStatus(runtimeDir);
    const pluginInstalled = fs.existsSync(path.join(runtimeDir, 'plugin', 'unsloth-rtl.js'));
    const scanDirs = shortcutScanDirs();

    const psQuote = function (s) { return "'" + String(s || '').replace(/'/g, "''") + "'"; };
    const psScript = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$ProgressPreference = "SilentlyContinue"',
        '$exe = $env:URTL_EXE_PATH',
        '$ver = ""',
        'if ($exe -and (Test-Path $exe)) {',
        '  try { $ver = [string](Get-Item $exe).VersionInfo.ProductVersion } catch {}',
        '}',
        '$procs = @(Get-Process -Name "unsloth-studio" -ErrorAction SilentlyContinue)',
        '$runningCount = $procs.Count',
        '$polPath = ' + psQuote(WEBVIEW2_POLICY_PATH),
        '$polValName = ' + psQuote(WEBVIEW2_VALUE_NAME),
        '$polVal = ""',
        'try { $polObj = Get-ItemProperty -Path $polPath -Name $polValName -ErrorAction SilentlyContinue; if ($polObj) { $polVal = [string]$polObj.$polValName } } catch {}',
        '$runPath = ' + psQuote(RUN_KEY_PATH),
        '$runValName = ' + psQuote(RUN_VALUE_NAME),
        '$runCmd = ""',
        'try { $runObj = Get-ItemProperty -Path $runPath -Name $runValName -ErrorAction SilentlyContinue; if ($runObj) { $runCmd = [string]$runObj.$runValName } } catch {}',
        '$legacyGuard = $false',
        'try {',
        '  if (Get-ScheduledTask -TaskName ' + psQuote(LEGACY_TASK_NAME) + ' -ErrorAction SilentlyContinue) { $legacyGuard = $true }',
        '  $lg = (Get-ItemProperty -Path $runPath -Name ' + psQuote(LEGACY_TASK_NAME) + ' -ErrorAction SilentlyContinue).' + psQuote(LEGACY_TASK_NAME),
        '  if ($lg) { $legacyGuard = $true }',
        '} catch {}',
        '$dirs = New-Object System.Collections.Generic.List[string]',
        'foreach ($d in @(' + scanDirs.map(psQuote).join(', ') + ')) { if ($d) { $dirs.Add($d) } }',
        'foreach ($k in @("Desktop", "Programs", "CommonDesktopDirectory", "CommonPrograms")) { try { $p = [Environment]::GetFolderPath($k); if ($p) { $dirs.Add($p) } } catch {} }',
        '$seenD = @{}; $lnkFiles = New-Object System.Collections.Generic.List[string]',
        'foreach ($d in $dirs) {',
        '  $dk = $d.TrimEnd("\\").ToLowerInvariant()',
        '  if ($seenD.ContainsKey($dk) -or -not (Test-Path -LiteralPath $d)) { continue }',
        '  $seenD[$dk] = $true',
        '  Get-ChildItem -LiteralPath $d -Filter "*.lnk" -File -ErrorAction SilentlyContinue | ForEach-Object { $lnkFiles.Add($_.FullName) }',
        '  Get-ChildItem -LiteralPath $d -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match "^unsloth" } | ForEach-Object {',
        '    Get-ChildItem -LiteralPath $_.FullName -Filter "*.lnk" -File -ErrorAction SilentlyContinue | ForEach-Object { $lnkFiles.Add($_.FullName) }',
        '  }',
        '}',
        '$sh = New-Object -ComObject WScript.Shell',
        '$seenF = @{}; $legacyVbs = @()',
        'foreach ($f in $lnkFiles) {',
        '  $fk = $f.ToLowerInvariant(); if ($seenF.ContainsKey($fk)) { continue }; $seenF[$fk] = $true',
        '  try {',
        '    $l = $sh.CreateShortcut($f)',
        '    if (([string]$l.Arguments) -match "launch-unsloth-rtl\\.vbs") { $legacyVbs += $f }',
        '  } catch {}',
        '}',
        '$entries = @()',
        'foreach ($k in @("HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts", "HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts")) {',
        '  $props = Get-ItemProperty -Path $k',
        '  if (-not $props) { continue }',
        '  foreach ($p in $props.PSObject.Properties) {',
        '    if ($p.Name -match "^PS(Path|ParentPath|ChildName|Drive|Provider)$") { continue }',
        '    $entries += @{ name = [string]$p.Name; file = [string]$p.Value }',
        '  }',
        '}',
        '$curated = @(' + CURATED_FONTS.map(psQuote).join(',') + ')',
        '$fonts = @()',
        '$fontFiles = @{}',
        'function Resolve-FontPath($val) {',
        '  if (-not $val) { return "" }',
        '  $p = [string]$val',
        '  if (-not [IO.Path]::IsPathRooted($p)) {',
        '    $u = Join-Path $env:LOCALAPPDATA ("Microsoft\\Windows\\Fonts\\" + $p)',
        '    $w = Join-Path $env:WINDIR ("Fonts\\" + $p)',
        '    $p = if (Test-Path $u) { $u } else { $w }',
        '  }',
        '  if ($p -match "\\.(ttf|otf)$" -and (Test-Path $p)) { return $p }',
        '  return ""',
        '}',
        'foreach ($f in $curated) {',
        '  $esc = [regex]::Escape($f)',
        '  $hits = @($entries | Where-Object { $_.name -match "^$esc([\\s\\-(\\[]|$)" -or $_.name -eq $f })',
        '  if ($hits.Count -gt 0) {',
        '    $hv = $false; $hs = $false',
        '    foreach ($h in $hits) { if ($h.name -match "Variable" -or $h.file -match "(\\[wght\\]|Variable|VF\\.)") { $hv = $true } else { $hs = $true } }',
        '    $mode = if ($hv -and -not $hs) { "variable" } elseif ($hs -and -not $hv) { "static" } else { "auto" }',
        '    $fonts += @{ family = $f; variable = $mode }',
        '    $resolved = @($hits | ForEach-Object { @{ name = [string]$_.name; path = (Resolve-FontPath $_.file) } } | Where-Object { $_.path })',
        '    $reg = $resolved | Where-Object { $_.name -match "Regular" -or $_.name -match "^$esc\\s*\\(" } | Select-Object -First 1',
        '    if (-not $reg) { $reg = $resolved | Select-Object -First 1 }',
        '    $bold = $resolved | Where-Object { $_.name -match "\\bBold\\b" -and $_.name -notmatch "(Semi|Extra|Ultra)" } | Select-Object -First 1',
        '    if (-not $bold) { $bold = $reg }',
        '    $fontFiles[$f] = @{ "400" = [string]$reg.path; "700" = [string]$bold.path }',
        '  }',
        '}',
        '@{ version = $ver; isRunning = ($runningCount -gt 0); runningCount = $runningCount; policyValue = $polVal; runCmd = $runCmd; legacyGuard = [bool]$legacyGuard; legacyVbs = $legacyVbs; fonts = $fonts; fontFiles = $fontFiles } | ConvertTo-Json -Depth 5 -Compress'
    ].join('\n');

    let psData = {
        version: '',
        isRunning: false,
        runningCount: 0,
        policyValue: '',
        runCmd: '',
        legacyGuard: false,
        legacyVbs: [],
        fonts: [],
        fontFiles: {}
    };
    try {
        const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
        const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_EXE_PATH: exePath || '' }),
            timeout: 12000,
            windowsHide: true
        }).trim();
        if (raw) psData = JSON.parse(raw);
    } catch (e) {}

    const polValue = String(psData.policyValue || '');
    const runCmd = String(psData.runCmd || '');
    const legacyVbsShortcuts = Array.isArray(psData.legacyVbs) ? psData.legacyVbs : (psData.legacyVbs ? [psData.legacyVbs] : []);
    const savedProfile = readSavedProfile();
    const recoveryMode = (savedProfile && savedProfile.recovery) || 'auto';

    return {
        desktop: {
            found: !!exePath,
            exePath: exePath,
            appDir: exePath ? path.dirname(exePath) : '',
            version: psData.version || '',
            isRunning: !!psData.isRunning,
            runningCount: Number(psData.runningCount || 0)
        },
        legacyWeb: legacyWeb,
        runtime: {
            runtimeDir: runtimeDir,
            pluginInstalled: pluginInstalled,
            webview2Policy: {
                configured: polValue.indexOf('--remote-debugging-port=') !== -1,
                matchesPort: polValue.indexOf('--remote-debugging-port=19229') !== -1,
                value: polValue
            },
            autoStart: {
                registered: Boolean(runCmd),
                method: runCmd ? 'hkcu-run' : 'none',
                command: runCmd
            },
            legacyGuardPresent: !!psData.legacyGuard,
            legacyVbsShortcuts: legacyVbsShortcuts,
            daemon: daemon,
            guardian: {
                recoveryMode: recoveryMode,
                lastGoodAt: Number(guardianRaw.lastGoodAt) || 0,
                lastUpdateRecoveredAt: Number(guardianRaw.lastUpdateRecoveredAt) || 0,
                lastDecision: guardianRaw.lastDecision || null
            },
            relaunchStatus: relaunchStatus
        },
        fonts: Array.isArray(psData.fonts) ? psData.fonts : [],
        fontFiles: psData.fontFiles || {},
        profilePath: getProfilePath(),
        savedProfile: savedProfile
    };
}

module.exports = {
    WEBVIEW2_POLICY_PATH: WEBVIEW2_POLICY_PATH,
    WEBVIEW2_VALUE_NAME: WEBVIEW2_VALUE_NAME,
    RUN_KEY_PATH: RUN_KEY_PATH,
    RUN_VALUE_NAME: RUN_VALUE_NAME,
    LEGACY_TASK_NAME: LEGACY_TASK_NAME,
    CURATED_FONTS: CURATED_FONTS,
    getRuntimeDir: getRuntimeDir,
    getProfilePath: getProfilePath,
    readSavedProfile: readSavedProfile,
    saveProfile: saveProfile,
    resolveDesktopExe: resolveDesktopExe,
    resolveWebDistDir: resolveWebDistDir,
    inspectLegacyWebPatch: inspectLegacyWebPatch,
    readDaemonState: readDaemonState,
    readRelaunchStatus: readRelaunchStatus,
    shortcutScanDirs: shortcutScanDirs,
    inspectSystem: inspectSystem
};
