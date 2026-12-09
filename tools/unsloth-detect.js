'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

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

function inspectWebUi(distDir) {
    if (!distDir) {
        return { found: false, distDir: '', patched: false, hasBackup: false };
    }
    const indexPath = path.join(distDir, 'index.html');
    const backupPath = indexPath + '.fa-orig';
    let patched = false;
    try {
        const html = fs.readFileSync(indexPath, 'utf8');
        patched = html.indexOf('UNSLOTH_RTL_START') !== -1 || html.indexOf('/unsloth-rtl.js') !== -1;
    } catch (e) {}
    return {
        found: true,
        distDir: distDir,
        indexPath: indexPath,
        patched: patched,
        hasBackup: fs.existsSync(backupPath)
    };
}

function inspectSystem(opts) {
    const options = opts || {};
    const exePath = resolveDesktopExe(options.customDesktopPath);
    const distDir = resolveWebDistDir(options.customDistDir);
    const runtimeDir = getRuntimeDir();
    const webUi = inspectWebUi(distDir);
    const daemon = readDaemonState(runtimeDir);
    const pluginInstalled = fs.existsSync(path.join(runtimeDir, 'plugin', 'unsloth-rtl.js'));
    const launcherInstalled = fs.existsSync(path.join(runtimeDir, 'launch-unsloth-rtl.vbs'));

    const psScript = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$exe = $env:URTL_EXE_PATH',
        '$ver = ""',
        '$runningCount = 0',
        'if ($exe -and (Test-Path $exe)) {',
        '  try { $ver = [string](Get-Item $exe).VersionInfo.ProductVersion } catch {}',
        '}',
        '$procs = @(Get-Process -Name "unsloth-studio" -ErrorAction SilentlyContinue)',
        '$runningCount = $procs.Count',
        '$desk = [Environment]::GetFolderPath("Desktop")',
        '$prog = [Environment]::GetFolderPath("Programs")',
        '$sh = New-Object -ComObject WScript.Shell',
        '$shortcuts = @()',
        'foreach ($p in @((Join-Path $desk "Unsloth.lnk"), (Join-Path $prog "Unsloth.lnk"))) {',
        '  if (Test-Path $p) {',
        '    $l = $sh.CreateShortcut($p)',
        '    $managed = ($l.TargetPath -match "wscript" -and $l.Arguments -match "launch-unsloth-rtl\\.vbs") -or ($l.Arguments -match "unsloth-rtl")',
        '    $shortcuts += @{ path = $p; target = [string]$l.TargetPath; args = [string]$l.Arguments; managed = [bool]$managed }',
        '  }',
        '}',
        '$guard = @{ registered = $false; enabled = $false; state = "Missing" }',
        'try {',
        '  $gt = Get-ScheduledTask -TaskName "UnslothRTL-AutoGuard" -ErrorAction SilentlyContinue',
        '  if ($gt) {',
        '    $st = [string]$gt.State',
        '    $guard = @{ registered = $true; enabled = ($st -ne "Disabled"); state = $st }',
        '  } else {',
        '    $rv = (Get-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "UnslothRTL-AutoGuard" -ErrorAction SilentlyContinue)."UnslothRTL-AutoGuard"',
        '    if ($rv) { $guard = @{ registered = $true; enabled = $true; state = "Ready (HKCU)" } }',
        '  }',
        '} catch {}',
        '$entries = @()',
        'foreach ($k in @("HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts", "HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts")) {',
        '  $props = Get-ItemProperty -Path $k',
        '  if (-not $props) { continue }',
        '  foreach ($p in $props.PSObject.Properties) {',
        '    if ($p.Name -match "^PS(Path|ParentPath|ChildName|Drive|Provider)$") { continue }',
        '    $entries += @{ name = [string]$p.Name; file = [string]$p.Value }',
        '  }',
        '}',
        '$curated = @(' + CURATED_FONTS.map(function (f) { return "'" + f.replace(/'/g, "''") + "'"; }).join(',') + ')',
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
        '@{ version = $ver; isRunning = ($runningCount -gt 0); runningCount = $runningCount; shortcuts = $shortcuts; guardTask = $guard; fonts = $fonts; fontFiles = $fontFiles } | ConvertTo-Json -Depth 5 -Compress'
    ].join('\n');

    let psData = {
        version: '',
        isRunning: false,
        runningCount: 0,
        shortcuts: [],
        guardTask: { registered: false, enabled: false, state: 'Missing' },
        fonts: [],
        fontFiles: {}
    };
    try {
        const raw = execFileSync('powershell.exe', ['-NoProfile', '-Command', psScript], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_EXE_PATH: exePath || '' }),
            timeout: 12000,
            windowsHide: true
        }).trim();
        if (raw) psData = JSON.parse(raw);
    } catch (e) {}

    const shortcutsManaged = Array.isArray(psData.shortcuts) && psData.shortcuts.some(function (s) { return s.managed; });
    return {
        desktop: {
            found: !!exePath,
            exePath: exePath,
            appDir: exePath ? path.dirname(exePath) : '',
            version: psData.version || '',
            isRunning: !!psData.isRunning,
            runningCount: Number(psData.runningCount || 0)
        },
        webUi: webUi,
        runtime: {
            runtimeDir: runtimeDir,
            pluginInstalled: pluginInstalled,
            launcherInstalled: launcherInstalled,
            shortcutsManaged: shortcutsManaged,
            shortcuts: Array.isArray(psData.shortcuts) ? psData.shortcuts : [],
            daemon: daemon,
            guardTask: psData.guardTask || { registered: false, enabled: false, state: 'Missing' }
        },
        fonts: Array.isArray(psData.fonts) ? psData.fonts : [],
        fontFiles: psData.fontFiles || {},
        profilePath: getProfilePath(),
        savedProfile: readSavedProfile()
    };
}

module.exports = {
    CURATED_FONTS: CURATED_FONTS,
    getRuntimeDir: getRuntimeDir,
    getProfilePath: getProfilePath,
    readSavedProfile: readSavedProfile,
    saveProfile: saveProfile,
    resolveDesktopExe: resolveDesktopExe,
    resolveWebDistDir: resolveWebDistDir,
    readDaemonState: readDaemonState,
    inspectWebUi: inspectWebUi,
    inspectSystem: inspectSystem
};
