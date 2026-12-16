'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawn, spawnSync } = require('child_process');
const detect = require('./unsloth-detect');
const cdpDaemon = require('./cdp-daemon');

const ROOT = path.join(__dirname, '..');

function psQuote(s) {
    return "'" + String(s || '').replace(/'/g, "''") + "'";
}

function encodePs(script) {
    return Buffer.from(String(script), 'utf16le').toString('base64');
}

function buildWebView2PolicyValue(cdpPort) {
    const port = Number(cdpPort || cdpDaemon.DEFAULT_CDP_PORT);
    return '--remote-debugging-port=' + port + ' --remote-allow-origins=*';
}

function buildWebView2PolicyScript(action, cdpPort) {
    const regPath = detect.WEBVIEW2_POLICY_PATH;
    const valName = detect.WEBVIEW2_VALUE_NAME;
    if (action === 'remove') {
        return [
            '$ErrorActionPreference = "SilentlyContinue"',
            '$p = ' + psQuote(regPath),
            '$n = ' + psQuote(valName),
            'if (Test-Path $p) {',
            '  Remove-ItemProperty -Path $p -Name $n -Force',
            '  $props = (Get-ItemProperty -Path $p).PSObject.Properties | Where-Object { $_.Name -notmatch "^PS" }',
            '  if (-not $props -or $props.Count -eq 0) { Remove-Item -Path $p -Force }',
            '}',
            'Write-Output (@{ removed = $true } | ConvertTo-Json -Compress)'
        ].join('\n');
    }
    const val = buildWebView2PolicyValue(cdpPort);
    return [
        '$ErrorActionPreference = "Stop"',
        '$p = ' + psQuote(regPath),
        '$n = ' + psQuote(valName),
        '$v = ' + psQuote(val),
        'if (-not (Test-Path $p)) { New-Item -Path $p -Force | Out-Null }',
        '$cur = ""',
        'try { $obj = Get-ItemProperty -Path $p -Name $n -ErrorAction SilentlyContinue; if ($obj) { $cur = [string]$obj.$n } } catch {}',
        'if ($cur -eq $v) { Write-Output (@{ configured = $true; healed = $false; value = $v } | ConvertTo-Json -Compress); exit 0 }',
        'Set-ItemProperty -Path $p -Name $n -Value $v -Type String -Force',
        'Write-Output (@{ configured = $true; healed = $true; value = $v } | ConvertTo-Json -Compress)'
    ].join('\n');
}

function configureWebView2Policy(cdpPort, opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    if (platform !== 'win32') return { configured: false, healed: false };
    const script = buildWebView2PolicyScript('set', cdpPort);
    const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
        encoding: 'utf8',
        timeout: 8000,
        windowsHide: true
    }).trim();
    return raw ? JSON.parse(raw) : { configured: true, healed: false };
}

function configureWebView2PolicyAsync(cdpPort, opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    if (platform !== 'win32') return Promise.resolve({ configured: false, healed: false });
    const spawnProcess = o.spawnProcess || spawn;
    const script = buildWebView2PolicyScript('set', cdpPort);
    return new Promise(function (resolve) {
        let out = '';
        let done = false;
        const finish = function (val) {
            if (!done) {
                done = true;
                clearTimeout(timer);
                resolve(val);
            }
        };
        let child;
        try {
            child = spawnProcess('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
                windowsHide: true,
                stdio: ['ignore', 'pipe', 'ignore']
            });
        } catch (e) {
            finish({ configured: false, error: e.message });
            return;
        }
        const timer = setTimeout(function () {
            try { child.kill(); } catch (e) {}
            finish({ configured: false, error: 'timeout' });
        }, 8000);
        if (timer && typeof timer.unref === 'function') timer.unref();
        if (child.stdout && typeof child.stdout.setEncoding === 'function') child.stdout.setEncoding('utf8');
        if (child.stdout && typeof child.stdout.on === 'function') child.stdout.on('data', function (d) { out += d; });
        child.on('error', function (err) { finish({ configured: false, error: err.message }); });
        child.on('close', function () {
            const line = String(out || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).pop() || '';
            if (line.startsWith('{')) {
                try { finish(JSON.parse(line)); return; } catch (e) {}
            }
            finish({ configured: false });
        });
    });
}

function removeWebView2Policy(opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    if (platform !== 'win32') return { removed: false };
    try {
        const script = buildWebView2PolicyScript('remove');
        execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
            encoding: 'utf8',
            timeout: 8000,
            windowsHide: true
        });
        return { removed: true };
    } catch (e) {
        return { removed: false, error: e.message };
    }
}

function buildDaemonVbs(opts) {
    const o = opts || {};
    const nodeExe = o.nodeExe || process.execPath;
    const daemonScript = o.daemonScript;
    const vbsEsc = function (s) { return String(s || '').replace(/"/g, '""'); };
    return [
        "' Hidden startup runner for Unsloth RTL CDP daemon",
        'Set sh = CreateObject("WScript.Shell")',
        'Set fso = CreateObject("Scripting.FileSystemObject")',
        'nodeExe = "' + vbsEsc(nodeExe) + '"',
        'daemonScript = "' + vbsEsc(daemonScript) + '"',
        'If fso.FileExists(nodeExe) And fso.FileExists(daemonScript) Then',
        '  sh.Run Chr(34) & nodeExe & Chr(34) & " " & Chr(34) & daemonScript & Chr(34), 0, False',
        'End If'
    ].join('\r\n') + '\r\n';
}

function registerAutoStart(vbsPath, opts) {
    const o = opts || {};
    if ((o.platform || process.platform) !== 'win32') return { registered: false };
    const cmd = 'wscript.exe "' + vbsPath + '"';
    const script = [
        '$ErrorActionPreference = "Stop"',
        '$runPath = ' + psQuote(detect.RUN_KEY_PATH),
        'if (-not (Test-Path $runPath)) { New-Item -Path $runPath -Force | Out-Null }',
        'Set-ItemProperty -Path $runPath -Name ' + psQuote(detect.RUN_VALUE_NAME) + ' -Value ' + psQuote(cmd) + ' -Type String -Force',
        'Remove-ItemProperty -Path $runPath -Name ' + psQuote(detect.LEGACY_TASK_NAME) + ' -ErrorAction SilentlyContinue',
        'try { Unregister-ScheduledTask -TaskName ' + psQuote(detect.LEGACY_TASK_NAME) + ' -Confirm:$false -ErrorAction SilentlyContinue } catch {}',
        'Write-Output "OK"'
    ].join('\n');
    try {
        execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
            encoding: 'utf8',
            timeout: 10000,
            windowsHide: true
        });
        return { registered: true, method: 'hkcu-run', command: cmd };
    } catch (e) {
        return { registered: false, error: e.message };
    }
}

function unregisterAutoStart(opts) {
    const o = opts || {};
    if ((o.platform || process.platform) !== 'win32') return { removed: false };
    const script = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$runPath = ' + psQuote(detect.RUN_KEY_PATH),
        'Remove-ItemProperty -Path $runPath -Name ' + psQuote(detect.RUN_VALUE_NAME) + ' -Force',
        'Remove-ItemProperty -Path $runPath -Name ' + psQuote(detect.LEGACY_TASK_NAME) + ' -Force',
        'Unregister-ScheduledTask -TaskName ' + psQuote(detect.LEGACY_TASK_NAME) + ' -Confirm:$false'
    ].join('\n');
    try {
        execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
            encoding: 'utf8',
            timeout: 10000,
            windowsHide: true
        });
        return { removed: true };
    } catch (e) {
        return { removed: false };
    }
}

function buildRestoreLegacyShortcutsScript(opts) {
    const o = opts || {};
    const exePath = o.exePath || '';
    const dirs = Array.isArray(o.dirs) ? o.dirs : detect.shortcutScanDirs();
    return [
        '$ErrorActionPreference = "Continue"',
        '$ProgressPreference = "SilentlyContinue"',
        '$exe = ' + psQuote(exePath),
        '$cwd = ' + psQuote(exePath ? path.dirname(exePath) : ''),
        '$res = @{ restored = 0; failed = 0 }',
        '$dirs = New-Object System.Collections.Generic.List[string]',
        'foreach ($d in @(' + dirs.map(psQuote).join(', ') + ')) { if ($d) { $dirs.Add($d) } }',
        'foreach ($k in @("Desktop", "Programs", "CommonDesktopDirectory", "CommonPrograms")) { try { $p = [Environment]::GetFolderPath($k); if ($p) { $dirs.Add($p) } } catch {} }',
        '$seenD = @{}; $files = New-Object System.Collections.Generic.List[string]',
        'foreach ($d in $dirs) {',
        '  $dk = $d.TrimEnd("\\").ToLowerInvariant()',
        '  if ($seenD.ContainsKey($dk) -or -not (Test-Path -LiteralPath $d)) { continue }',
        '  $seenD[$dk] = $true',
        '  Get-ChildItem -LiteralPath $d -Filter "*.lnk" -File -ErrorAction SilentlyContinue | ForEach-Object { $files.Add($_.FullName) }',
        '  Get-ChildItem -LiteralPath $d -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match "^unsloth" } | ForEach-Object {',
        '    Get-ChildItem -LiteralPath $_.FullName -Filter "*.lnk" -File -ErrorAction SilentlyContinue | ForEach-Object { $files.Add($_.FullName) }',
        '  }',
        '}',
        '$sh = New-Object -ComObject WScript.Shell',
        '$seenF = @{}',
        'foreach ($f in $files) {',
        '  $fk = $f.ToLowerInvariant(); if ($seenF.ContainsKey($fk)) { continue }; $seenF[$fk] = $true',
        '  try {',
        '    $s = $sh.CreateShortcut($f)',
        '    if (([string]$s.Arguments) -match "launch-unsloth-rtl\\.vbs" -and $exe) {',
        '      $s.TargetPath = $exe',
        '      $s.Arguments = ""',
        '      $s.WorkingDirectory = $cwd',
        '      $s.IconLocation = "$exe,0"',
        '      $s.Description = "Unsloth Studio"',
        '      $s.Save()',
        '      $res.restored++',
        '    }',
        '  } catch { $res.failed++ }',
        '}',
        'Write-Output ($res | ConvertTo-Json -Compress)'
    ].join('\n');
}

function restoreLegacyShortcuts(exePath, runtimeDir, opts) {
    const o = opts || {};
    if ((o.platform || process.platform) !== 'win32') return { restored: 0 };
    let res = { restored: 0 };
    if (exePath) {
        try {
            const script = buildRestoreLegacyShortcutsScript({ exePath: exePath, dirs: detect.shortcutScanDirs() });
            const raw = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encodePs(script)], {
                encoding: 'utf8',
                timeout: 12000,
                windowsHide: true
            }).trim();
            if (raw) res = JSON.parse(raw);
        } catch (e) {}
    }
    if (runtimeDir) {
        try { fs.rmSync(path.join(runtimeDir, 'shortcut-backups'), { recursive: true, force: true }); } catch (e) {}
        try { fs.unlinkSync(path.join(runtimeDir, 'launch-unsloth-rtl.vbs')); } catch (e) {}
    }
    return res;
}

function stripLegacyWebBlock(html) {
    const blockRe = /\s*<!-- UNSLOTH_RTL_START -->[\s\S]*?<!-- UNSLOTH_RTL_END -->\s*/g;
    let out = String(html || '').replace(blockRe, '\n');
    out = out.replace(/^\s*<script src="\/unsloth-rtl(?:-config)?\.js"><\/script>\s*$/gm, '');
    return out;
}

/**
 * Safely removes v1 web-patcher artifacts WITHOUT overwriting a newer unpatched
 * index.html with an outdated index.html.fa-orig backup.
 */
function cleanupLegacyWebPatch(distDir) {
    if (!distDir || !fs.existsSync(distDir)) {
        return { cleaned: false, strippedIndex: false, removedFiles: [] };
    }
    let strippedIndex = false;
    const removedFiles = [];
    const indexPath = path.join(distDir, 'index.html');
    if (fs.existsSync(indexPath)) {
        try {
            const raw = fs.readFileSync(indexPath, 'utf8');
            if (raw.indexOf('UNSLOTH_RTL_START') !== -1 || raw.indexOf('/unsloth-rtl.js') !== -1) {
                const clean = stripLegacyWebBlock(raw);
                const tmp = indexPath + '.' + process.pid + '.tmp';
                fs.writeFileSync(tmp, clean, 'utf8');
                fs.renameSync(tmp, indexPath);
                strippedIndex = true;
            }
        } catch (e) {}
    }
    for (const name of ['index.html.fa-orig', 'unsloth-rtl.js', 'unsloth-rtl-config.js']) {
        const fp = path.join(distDir, name);
        if (fs.existsSync(fp)) {
            try {
                fs.unlinkSync(fp);
                removedFiles.push(name);
            } catch (e) {}
        }
    }
    return {
        cleaned: strippedIndex || removedFiles.length > 0,
        strippedIndex: strippedIndex,
        removedFiles: removedFiles
    };
}

function stageRuntimeFiles(runtimeDir, profileConfig) {
    const dir = runtimeDir || detect.getRuntimeDir();
    const pluginDir = path.join(dir, 'plugin');
    const rtToolsDir = path.join(dir, 'runtime');
    fs.mkdirSync(pluginDir, { recursive: true });
    fs.mkdirSync(rtToolsDir, { recursive: true });

    const srcPayload = path.join(ROOT, 'payload', 'unsloth-rtl.js');
    const dstPayload = path.join(pluginDir, 'unsloth-rtl.js');
    fs.copyFileSync(srcPayload, dstPayload);

    for (const file of ['cdp-daemon.js', 'unsloth-detect.js', 'guardian.js', 'launcher-runtime.js', 'relaunch-worker.js']) {
        fs.copyFileSync(path.join(ROOT, 'tools', file), path.join(rtToolsDir, file));
    }

    const daemonScript = path.join(rtToolsDir, 'cdp-daemon.js');
    const vbsPath = path.join(dir, 'run-daemon.vbs');
    fs.writeFileSync(vbsPath, buildDaemonVbs({
        nodeExe: process.execPath,
        daemonScript: daemonScript
    }), 'utf8');

    // Clean obsolete v1 staging artifacts if upgrading in place
    for (const oldFile of ['launch-unsloth-rtl.vbs', 'auto-guard.ps1', 'run-auto-guard.vbs']) {
        try { fs.unlinkSync(path.join(dir, oldFile)); } catch (e) {}
    }
    for (const oldRt of ['web-patcher.js', 'web-patcher-cli.js']) {
        try { fs.unlinkSync(path.join(rtToolsDir, oldRt)); } catch (e) {}
    }

    const profilePath = detect.saveProfile(profileConfig || {});
    return {
        runtimeDir: dir,
        pluginPath: dstPayload,
        daemonScript: daemonScript,
        daemonVbs: vbsPath,
        profilePath: profilePath
    };
}

function stopDaemon(runtimeDir) {
    const dir = runtimeDir || detect.getRuntimeDir();
    const pidPath = path.join(dir, 'daemon.pid');
    if (fs.existsSync(pidPath)) {
        const pid = Number(fs.readFileSync(pidPath, 'utf8').trim());
        if (pid) {
            try { process.kill(pid); } catch (e) {}
        }
        try { fs.unlinkSync(pidPath); } catch (e) {}
    }
    return { stopped: true };
}

function startDaemonDetached(daemonScript) {
    const child = spawn(process.execPath, [daemonScript], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
    });
    child.unref();
    return { started: true, pid: child.pid };
}

function relaunchInFlight(runtimeDir, now, windowMs) {
    const dir = runtimeDir || detect.getRuntimeDir();
    const status = detect.readRelaunchStatus(dir, windowMs || 90000);
    if (!status) return { inFlight: false };
    if (status.stage !== 'done' && status.stage !== 'failed') {
        return { inFlight: true, stage: status.stage };
    }
    return { inFlight: false };
}

function scheduleRelaunchWithCdp(opts) {
    const o = opts || {};
    const runtimeDir = o.runtimeDir || detect.getRuntimeDir();
    const exePath = o.exePath || detect.resolveDesktopExe(o.customDesktopPath);
    const cdpPort = Number(o.cdpPort || cdpDaemon.DEFAULT_CDP_PORT);
    if (!exePath || !fs.existsSync(exePath)) {
        return { scheduled: false, reason: 'executable-not-found' };
    }
    if ((o.platform || process.platform) !== 'win32') {
        return { scheduled: false, reason: 'unsupported-platform' };
    }
    if (o.respectInFlight !== false) {
        const busy = relaunchInFlight(runtimeDir);
        if (busy.inFlight) {
            return { scheduled: false, reason: 'relaunch-in-progress', stage: busy.stage };
        }
    }

    const nonce = crypto.randomUUID();
    const jobPath = path.join(runtimeDir, 'relaunch-job.json');
    const statusPath = path.join(runtimeDir, 'relaunch-status.json');
    const logPath = path.join(runtimeDir, 'relaunch.log');
    const workerRuntime = path.join(runtimeDir, 'runtime', 'relaunch-worker.js');
    const workerPath = fs.existsSync(workerRuntime) ? workerRuntime : path.join(__dirname, 'relaunch-worker.js');

    const writeAtomic = function (fp, data) {
        fs.mkdirSync(path.dirname(fp), { recursive: true });
        const tmp = fp + '.' + process.pid + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(data) + '\n', 'utf8');
        fs.renameSync(tmp, fp);
    };

    writeAtomic(jobPath, {
        nonce: nonce,
        exe: exePath,
        args: [],
        cdpPort: cdpPort,
        statusPath: statusPath,
        logPath: logPath,
        requestedAt: Date.now()
    });
    writeAtomic(statusPath, {
        nonce: nonce,
        stage: 'scheduled',
        ok: null,
        pid: null,
        at: Date.now()
    });

    try {
        const child = (o.spawnProcess || spawn)(process.execPath, [workerPath, jobPath], {
            detached: true,
            stdio: 'ignore',
            windowsHide: true
        });
        if (child && typeof child.on === 'function') child.on('error', function () {});
        if (child && typeof child.unref === 'function') child.unref();
        return { scheduled: true, nonce: nonce, exe: exePath, jobPath: jobPath, statusPath: statusPath };
    } catch (err) {
        writeAtomic(statusPath, {
            nonce: nonce,
            stage: 'failed',
            ok: false,
            error: err.message,
            pid: null,
            at: Date.now()
        });
        return { scheduled: false, reason: 'worker-launch-failed', error: err.message };
    }
}

function launchUnslothWithRtl(exePath, daemonScript, cdpPort) {
    if (!exePath || !fs.existsSync(exePath)) {
        throw new Error('Unsloth Studio executable not found.');
    }
    const port = Number(cdpPort || cdpDaemon.DEFAULT_CDP_PORT);
    configureWebView2Policy(port);
    const st = detect.readDaemonState();
    if (!st.alive && daemonScript && fs.existsSync(daemonScript)) {
        startDaemonDetached(daemonScript);
    }
    const env = Object.assign({}, process.env, {
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: buildWebView2PolicyValue(port),
        URTL_EXE: exePath,
        URTL_CWD: path.dirname(exePath)
    });
    const out = execFileSync('powershell.exe', [
        '-NoProfile',
        '-Command',
        '$p = Start-Process -FilePath $env:URTL_EXE -WorkingDirectory $env:URTL_CWD -PassThru; Write-Output $p.Id'
    ], {
        encoding: 'utf8',
        env: env,
        timeout: 10000,
        windowsHide: true
    }).trim();
    const pid = Number(out);
    if (!pid) {
        throw new Error('Failed to start Unsloth Studio process.');
    }
    return { launched: true, method: 'webview2-policy+start-process', pid: pid };
}

function closeUnslothSafely() {
    try {
        spawnSync('taskkill.exe', ['/IM', 'unsloth-studio.exe'], {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 4000
        });
        const deadline = Date.now() + 3500;
        while (Date.now() < deadline) {
            const out = spawnSync('tasklist.exe', ['/FI', 'IMAGENAME eq unsloth-studio.exe', '/FO', 'CSV', '/NH'], {
                encoding: 'utf8',
                windowsHide: true,
                timeout: 3000
            }).stdout || '';
            if (!/"unsloth-studio\.exe"/i.test(out)) {
                return { closed: true, graceful: true };
            }
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200);
        }
        spawnSync('taskkill.exe', ['/F', '/IM', 'unsloth-studio.exe'], {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 4000
        });
        return { closed: true, graceful: false };
    } catch (e) {
        return { closed: false, error: e.message };
    }
}

function installAll(options) {
    const opts = options || {};
    const exePath = detect.resolveDesktopExe(opts.customDesktopPath);
    const distDir = detect.resolveWebDistDir(opts.customDistDir);
    const runtimeDir = detect.getRuntimeDir();
    const staged = stageRuntimeFiles(runtimeDir, opts.config);
    const logs = [];
    logs.push('[ok] Staged Zero-Touch runtime in ' + staged.runtimeDir);

    const policyRes = configureWebView2Policy(cdpDaemon.DEFAULT_CDP_PORT);
    logs.push('[ok] Configured per-app WebView2 HKCU policy for unsloth-studio.exe');

    const wantAutoStart = opts.autoStart !== false && opts.autoGuard !== false;
    let autoStartRes = { registered: false };
    if (wantAutoStart) {
        autoStartRes = registerAutoStart(staged.daemonVbs);
        logs.push(autoStartRes.registered
            ? '[ok] Registered HKCU Run auto-start (UnslothRTL-Daemon)'
            : '[warn] Auto-start registration skipped: ' + (autoStartRes.error || ''));
    } else {
        unregisterAutoStart();
        logs.push('[info] Auto-start disabled by user option');
    }

    const legacyShortcuts = restoreLegacyShortcuts(exePath, runtimeDir);
    if (legacyShortcuts.restored > 0) {
        logs.push('[ok] Migrated ' + legacyShortcuts.restored + ' legacy VBS shortcut(s) back to clean Unsloth.exe');
    }

    if (distDir) {
        const legacyWeb = cleanupLegacyWebPatch(distDir);
        if (legacyWeb.cleaned) {
            logs.push('[ok] Cleaned legacy Web UI patch files (' + (legacyWeb.removedFiles.join(', ') || 'index.html') + ')');
        }
    }

    stopDaemon(runtimeDir);
    const daemonInfo = startDaemonDetached(staged.daemonScript);
    logs.push('[ok] Started background CDP daemon + Guardian (PID ' + daemonInfo.pid + ')');

    return {
        ok: true,
        runtimeDir: runtimeDir,
        webview2Policy: policyRes,
        autoStart: autoStartRes,
        legacyShortcuts: legacyShortcuts,
        daemon: daemonInfo,
        logs: logs
    };
}

function syncConfigOnly(options) {
    const opts = options || {};
    const runtimeDir = detect.getRuntimeDir();
    const staged = stageRuntimeFiles(runtimeDir, opts.config);
    const logs = ['[ok] Saved config and synced external runtime'];

    configureWebView2Policy(cdpDaemon.DEFAULT_CDP_PORT);
    logs.push('[ok] Verified WebView2 HKCU policy for unsloth-studio.exe');

    if (opts.autoStart !== false && opts.autoGuard !== false) {
        registerAutoStart(staged.daemonVbs);
    } else {
        unregisterAutoStart();
    }

    const daemonState = detect.readDaemonState(runtimeDir);
    if (!daemonState.alive) {
        const d = startDaemonDetached(staged.daemonScript);
        logs.push('[ok] Started background CDP daemon (PID ' + d.pid + ')');
    } else {
        const ready = daemonState.state && Number(daemonState.state.readyTargets || 0);
        if (ready > 0) {
            logs.push('[ok] Active CDP daemon will live-push updated settings to ' + ready + ' open Unsloth window(s)');
        } else {
            logs.push('[ok] Active CDP daemon is listening (PID ' + daemonState.pid + '); changes apply automatically when Unsloth opens');
        }
    }
    return { ok: true, logs: logs };
}

async function restoreAll(options) {
    const opts = options || {};
    const exePath = detect.resolveDesktopExe(opts.customDesktopPath);
    const distDir = detect.resolveWebDistDir(opts.customDistDir);
    const runtimeDir = detect.getRuntimeDir();
    const logs = [];

    const daemon = cdpDaemon.createDaemon({ runtimeDir: runtimeDir });
    const disposed = await daemon.disposeAllOpenTargets();
    if (disposed.disposed > 0) {
        logs.push('[ok] Disposed live RTL injection from ' + disposed.disposed + ' open window(s)');
    }

    stopDaemon(runtimeDir);
    logs.push('[ok] Stopped CDP daemon');

    unregisterAutoStart();
    logs.push('[ok] Removed HKCU Run auto-start entry');

    removeWebView2Policy();
    logs.push('[ok] Removed WebView2 HKCU policy for unsloth-studio.exe');

    const shRes = restoreLegacyShortcuts(exePath, runtimeDir);
    if (shRes.restored > 0) {
        logs.push('[ok] Restored legacy shortcuts (' + shRes.restored + ')');
    }

    if (distDir) {
        const legacyWeb = cleanupLegacyWebPatch(distDir);
        if (legacyWeb.cleaned) {
            logs.push('[ok] Cleaned legacy Web UI artifacts');
        }
    }

    try {
        fs.rmSync(runtimeDir, { recursive: true, force: true });
        logs.push('[ok] Removed runtime directory ' + runtimeDir);
    } catch (e) {
        logs.push('[warn] Partial cleanup of ' + runtimeDir + ': ' + e.message);
    }

    return { ok: true, logs: logs };
}

module.exports = {
    buildWebView2PolicyValue: buildWebView2PolicyValue,
    buildWebView2PolicyScript: buildWebView2PolicyScript,
    configureWebView2Policy: configureWebView2Policy,
    configureWebView2PolicyAsync: configureWebView2PolicyAsync,
    removeWebView2Policy: removeWebView2Policy,
    buildDaemonVbs: buildDaemonVbs,
    registerAutoStart: registerAutoStart,
    unregisterAutoStart: unregisterAutoStart,
    buildRestoreLegacyShortcutsScript: buildRestoreLegacyShortcutsScript,
    restoreLegacyShortcuts: restoreLegacyShortcuts,
    stripLegacyWebBlock: stripLegacyWebBlock,
    cleanupLegacyWebPatch: cleanupLegacyWebPatch,
    stageRuntimeFiles: stageRuntimeFiles,
    startDaemonDetached: startDaemonDetached,
    stopDaemon: stopDaemon,
    relaunchInFlight: relaunchInFlight,
    scheduleRelaunchWithCdp: scheduleRelaunchWithCdp,
    launchUnslothWithRtl: launchUnslothWithRtl,
    closeUnslothSafely: closeUnslothSafely,
    installAll: installAll,
    syncConfigOnly: syncConfigOnly,
    restoreAll: restoreAll
};
