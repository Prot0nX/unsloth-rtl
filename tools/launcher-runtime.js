'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const detect = require('./unsloth-detect');
const webPatcher = require('./web-patcher');
const cdpDaemon = require('./cdp-daemon');

const ROOT = path.join(__dirname, '..');
const TASK_NAME = 'UnslothRTL-AutoGuard';

function buildLauncherVbs(opts) {
    const exePath = opts.exePath;
    const nodeExe = opts.nodeExe || process.execPath;
    const daemonScript = opts.daemonScript;
    const cdpPort = Number(opts.cdpPort || cdpDaemon.DEFAULT_CDP_PORT);

    const vbsEsc = function (s) {
        return String(s).replace(/"/g, '""');
    };

    return [
        "' Silent launcher for Unsloth Studio with WebView2 CDP RTL injection",
        'Set sh = CreateObject("WScript.Shell")',
        'Set fso = CreateObject("Scripting.FileSystemObject")',
        'Set env = sh.Environment("PROCESS")',
        'env("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS") = "--remote-debugging-port=' + cdpPort + ' --remote-allow-origins=*"',
        'daemonScript = "' + vbsEsc(daemonScript) + '"',
        'nodeExe = "' + vbsEsc(nodeExe) + '"',
        'If fso.FileExists(daemonScript) And fso.FileExists(nodeExe) Then',
        '  sh.Run Chr(34) & nodeExe & Chr(34) & " " & Chr(34) & daemonScript & Chr(34), 0, False',
        'End If',
        'exePath = "' + vbsEsc(exePath) + '"',
        'If fso.FileExists(exePath) Then',
        '  sh.CurrentDirectory = fso.GetParentFolderName(exePath)',
        '  sh.Run Chr(34) & exePath & Chr(34), 1, False',
        'End If'
    ].join('\r\n') + '\r\n';
}

function buildGuardPsScript(opts) {
    const runtimeDir = opts.runtimeDir;
    const vbsPath = opts.vbsPath;
    const exePath = opts.exePath;
    const payloadPath = opts.payloadPath;
    const distDir = opts.distDir || '';
    const profilePath = opts.profilePath;

    const psEsc = function (s) {
        return "'" + String(s || '').replace(/'/g, "''") + "'";
    };

    return [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$runtimeDir = ' + psEsc(runtimeDir),
        '$vbsPath = ' + psEsc(vbsPath),
        '$exePath = ' + psEsc(exePath),
        '$payloadPath = ' + psEsc(payloadPath),
        '$distDir = ' + psEsc(distDir),
        '$profilePath = ' + psEsc(profilePath),
        '$nodeExe = ' + psEsc(process.execPath),
        '$daemonJs = Join-Path $runtimeDir "runtime\\cdp-daemon.js"',
        '$pidFile = Join-Path $runtimeDir "daemon.pid"',
        '',
        'if (Test-Path $vbsPath) {',
        '  $sh = New-Object -ComObject WScript.Shell',
        '  $desk = [Environment]::GetFolderPath("Desktop")',
        '  $prog = [Environment]::GetFolderPath("Programs")',
        '  foreach ($lnk in @((Join-Path $desk "Unsloth.lnk"), (Join-Path $prog "Unsloth.lnk"))) {',
        '    if (Test-Path $lnk) {',
        '      $s = $sh.CreateShortcut($lnk)',
        '      if ($s.TargetPath -ieq $exePath) {',
        '        $s.TargetPath = "$env:SystemRoot\\System32\\wscript.exe"',
        '        $s.Arguments = "`"$vbsPath`""',
        '        $s.WorkingDirectory = (Split-Path -Parent $exePath)',
        '        $s.IconLocation = "$exePath,0"',
        '        $s.Save()',
        '      }',
        '    }',
        '  }',
        '}',
        '',
        '$needDaemon = $true',
        'if (Test-Path $pidFile) {',
        '  $pidVal = (Get-Content $pidFile -Raw).Trim()',
        '  if ($pidVal -match "^\\d+$") {',
        '    $p = Get-Process -Id ([int]$pidVal) -ErrorAction SilentlyContinue',
        '    if ($p -and $p.ProcessName -eq "node") { $needDaemon = $false }',
        '  }',
        '}',
        'if ($needDaemon -and (Test-Path $daemonJs) -and (Test-Path $nodeExe)) {',
        '  Start-Process -FilePath $nodeExe -ArgumentList @($daemonJs) -WindowStyle Hidden',
        '}',
        '',
        'if ($distDir -and (Test-Path (Join-Path $distDir "index.html")) -and (Test-Path (Join-Path $runtimeDir "runtime\\web-patcher.js"))) {',
        '  $idx = Get-Content (Join-Path $distDir "index.html") -Raw',
        '  if ($idx -notmatch "UNSLOTH_RTL_START") {',
        '    & $nodeExe (Join-Path $runtimeDir "runtime\\web-patcher-cli.js") --patch $distDir $payloadPath $profilePath',
        '  }',
        '}'
    ].join('\r\n') + '\r\n';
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

    for (const file of ['cdp-daemon.js', 'unsloth-detect.js', 'web-patcher.js']) {
        fs.copyFileSync(path.join(ROOT, 'tools', file), path.join(rtToolsDir, file));
    }

    const cliHelper = [
        "'use strict';",
        "const fs = require('fs');",
        "const wp = require('./web-patcher');",
        "const args = process.argv.slice(2);",
        "if (args[0] === '--patch' && args[1] && args[2]) {",
        "  const cfg = args[3] && fs.existsSync(args[3]) ? JSON.parse(fs.readFileSync(args[3], 'utf8')) : {};",
        "  wp.patchWebUi(args[1], args[2], cfg);",
        "}"
    ].join('\n');
    fs.writeFileSync(path.join(rtToolsDir, 'web-patcher-cli.js'), cliHelper, 'utf8');

    const profilePath = detect.saveProfile(profileConfig || {});
    return {
        runtimeDir: dir,
        pluginPath: dstPayload,
        daemonScript: path.join(rtToolsDir, 'cdp-daemon.js'),
        profilePath: profilePath
    };
}

function configureShortcuts(exePath, vbsPath, runtimeDir) {
    if (!exePath || !vbsPath) return { updated: 0 };
    const backupDir = path.join(runtimeDir, 'shortcut-backups');
    fs.mkdirSync(backupDir, { recursive: true });

    const ps = [
        '$ErrorActionPreference = "Stop"',
        '$exe = $env:URTL_EXE',
        '$vbs = $env:URTL_VBS',
        '$bak = $env:URTL_BAK',
        '$sh = New-Object -ComObject WScript.Shell',
        '$desk = [Environment]::GetFolderPath("Desktop")',
        '$prog = [Environment]::GetFolderPath("Programs")',
        '$targets = @((Join-Path $desk "Unsloth.lnk"), (Join-Path $prog "Unsloth.lnk"))',
        '$updated = 0',
        'foreach ($lnk in $targets) {',
        '  if (-not (Test-Path $lnk)) { continue }',
        '  $name = Split-Path -Leaf $lnk',
        '  $tag = if ($lnk.StartsWith($desk, [StringComparison]::OrdinalIgnoreCase)) { "desktop_" + $name } else { "menu_" + $name }',
        '  $bakFile = Join-Path $bak $tag',
        '  $s = $sh.CreateShortcut($lnk)',
        '  $alreadyManaged = ($s.TargetPath -match "wscript") -and ($s.Arguments -match "launch-unsloth-rtl\\.vbs")',
        '  if (-not $alreadyManaged -and -not (Test-Path $bakFile)) {',
        '    Copy-Item -LiteralPath $lnk -Destination $bakFile -Force',
        '  }',
        '  $s.TargetPath = "$env:SystemRoot\\System32\\wscript.exe"',
        '  $s.Arguments = "`"$vbs`""',
        '  $s.WorkingDirectory = (Split-Path -Parent $exe)',
        '  $s.IconLocation = "$exe,0"',
        '  $s.Description = "Unsloth Studio (Persian RTL)"',
        '  $s.Save()',
        '  $updated++',
        '}',
        'Write-Output (@{ updated = $updated } | ConvertTo-Json -Compress)'
    ].join('\n');

    const raw = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
        encoding: 'utf8',
        env: Object.assign({}, process.env, { URTL_EXE: exePath, URTL_VBS: vbsPath, URTL_BAK: backupDir }),
        timeout: 10000,
        windowsHide: true
    }).trim();
    return raw ? JSON.parse(raw) : { updated: 0 };
}

function restoreShortcuts(exePath, runtimeDir) {
    const backupDir = path.join(runtimeDir, 'shortcut-backups');
    const ps = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$exe = $env:URTL_EXE',
        '$bak = $env:URTL_BAK',
        '$sh = New-Object -ComObject WScript.Shell',
        '$desk = [Environment]::GetFolderPath("Desktop")',
        '$prog = [Environment]::GetFolderPath("Programs")',
        '$restored = 0',
        'foreach ($pair in @(@{ lnk=(Join-Path $desk "Unsloth.lnk"); tag="desktop_Unsloth.lnk" }, @{ lnk=(Join-Path $prog "Unsloth.lnk"); tag="menu_Unsloth.lnk" })) {',
        '  $lnk = $pair.lnk',
        '  $bakFile = Join-Path $bak $pair.tag',
        '  if (Test-Path $bakFile) {',
        '    Copy-Item -LiteralPath $bakFile -Destination $lnk -Force',
        '    $restored++',
        '  } elseif ((Test-Path $lnk) -and $exe) {',
        '    $s = $sh.CreateShortcut($lnk)',
        '    if (($s.TargetPath -match "wscript") -and ($s.Arguments -match "launch-unsloth-rtl\\.vbs")) {',
        '      $s.TargetPath = $exe',
        '      $s.Arguments = ""',
        '      $s.WorkingDirectory = (Split-Path -Parent $exe)',
        '      $s.IconLocation = "$exe,0"',
        '      $s.Save()',
        '      $restored++',
        '    }',
        '  }',
        '}',
        'Write-Output (@{ restored = $restored } | ConvertTo-Json -Compress)'
    ].join('\n');
    try {
        const raw = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_EXE: exePath || '', URTL_BAK: backupDir }),
            timeout: 10000,
            windowsHide: true
        }).trim();
        return raw ? JSON.parse(raw) : { restored: 0 };
    } catch (e) {
        return { restored: 0 };
    }
}

function registerAutoGuard(guardPsPath) {
    const runtimeDir = path.dirname(guardPsPath);
    const guardVbsPath = path.join(runtimeDir, 'run-auto-guard.vbs');
    const vbsEsc = String(guardPsPath).replace(/"/g, '""');
    fs.writeFileSync(
        guardVbsPath,
        'Set sh = CreateObject("WScript.Shell")\r\n' +
        'sh.Run "powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File " & Chr(34) & "' + vbsEsc + '" & Chr(34), 0, False\r\n',
        'utf8'
    );

    const psTask = [
        '$ErrorActionPreference = "Stop"',
        '$script = $env:URTL_GUARD',
        '$user = [Security.Principal.WindowsIdentity]::GetCurrent().Name',
        '$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$script`""',
        '$trigLogon = New-ScheduledTaskTrigger -AtLogOn -User $user',
        '$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited',
        '$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable',
        'Register-ScheduledTask -TaskName "' + TASK_NAME + '" -Action $action -Trigger $trigLogon -Principal $principal -Settings $settings -Force | Out-Null',
        'Write-Output "OK"'
    ].join('\n');
    try {
        execFileSync('powershell.exe', ['-NoProfile', '-Command', psTask], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_GUARD: guardPsPath }),
            timeout: 10000,
            windowsHide: true
        });
        return { registered: true, method: 'scheduled-task' };
    } catch (taskErr) {
        const psRun = [
            '$ErrorActionPreference = "Stop"',
            '$vbs = $env:URTL_GUARD_VBS',
            '$runKey = "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run"',
            'if (-not (Test-Path $runKey)) { New-Item -Path $runKey -Force | Out-Null }',
            'Set-ItemProperty -Path $runKey -Name "' + TASK_NAME + '" -Value ("wscript.exe `"$vbs`"") -Force',
            'Write-Output "OK"'
        ].join('\n');
        try {
            execFileSync('powershell.exe', ['-NoProfile', '-Command', psRun], {
                encoding: 'utf8',
                env: Object.assign({}, process.env, { URTL_GUARD_VBS: guardVbsPath }),
                timeout: 8000,
                windowsHide: true
            });
            return { registered: true, method: 'hkcu-run' };
        } catch (runErr) {
            return { registered: false, error: taskErr.message + ' | ' + runErr.message };
        }
    }
}

function unregisterAutoGuard() {
    const ps = [
        '$ErrorActionPreference = "SilentlyContinue"',
        'Unregister-ScheduledTask -TaskName "' + TASK_NAME + '" -Confirm:$false',
        'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "' + TASK_NAME + '" -Force'
    ].join('\n');
    try {
        execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
            encoding: 'utf8',
            timeout: 8000,
            windowsHide: true
        });
        return { removed: true };
    } catch (e) {
        return { removed: false };
    }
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

function launchUnslothWithRtl(exePath, vbsPath, daemonScript) {
    if (!exePath || !fs.existsSync(exePath)) {
        throw new Error('Unsloth Studio executable not found.');
    }
    const st = detect.readDaemonState();
    if (!st.alive && daemonScript && fs.existsSync(daemonScript)) {
        startDaemonDetached(daemonScript);
    }
    const env = Object.assign({}, process.env, {
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=' + cdpDaemon.DEFAULT_CDP_PORT + ' --remote-allow-origins=*',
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
    return { launched: true, method: 'start-process', pid: pid };
}

function closeUnslothSafely() {
    try {
        execFileSync('powershell.exe', ['-NoProfile', '-Command', 'Get-Process -Name "unsloth-studio" -ErrorAction SilentlyContinue | Stop-Process -Force'], {
            encoding: 'utf8',
            timeout: 8000,
            windowsHide: true
        });
        return { closed: true };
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
    logs.push('[ok] Staged runtime plugin in ' + staged.runtimeDir);

    let shortcuts = { updated: 0 };
    if (exePath) {
        const vbsPath = path.join(runtimeDir, 'launch-unsloth-rtl.vbs');
        fs.writeFileSync(vbsPath, buildLauncherVbs({
            exePath: exePath,
            daemonScript: staged.daemonScript,
            pidPath: path.join(runtimeDir, 'daemon.pid')
        }), 'utf8');
        shortcuts = configureShortcuts(exePath, vbsPath, runtimeDir);
        logs.push('[ok] Updated shortcuts (' + shortcuts.updated + ') with WebView2 CDP launcher');
    } else {
        logs.push('[warn] Unsloth Studio Desktop executable not found; skipped shortcut hook');
    }

    let webResult = { patched: false };
    if (opts.patchWeb !== false && distDir) {
        webResult = webPatcher.patchWebUi(distDir, staged.pluginPath, opts.config);
        logs.push('[ok] Patched Web UI index.html at ' + distDir);
    } else if (!distDir) {
        logs.push('[warn] Web UI frontend dist not found; skipped Web UI patch');
    }

    let guardResult = { registered: false };
    if (opts.autoGuard !== false && exePath) {
        const guardPsPath = path.join(runtimeDir, 'auto-guard.ps1');
        fs.writeFileSync(guardPsPath, buildGuardPsScript({
            runtimeDir: runtimeDir,
            vbsPath: path.join(runtimeDir, 'launch-unsloth-rtl.vbs'),
            exePath: exePath,
            payloadPath: staged.pluginPath,
            distDir: opts.patchWeb !== false ? distDir : '',
            profilePath: staged.profilePath
        }), 'utf8');
        guardResult = registerAutoGuard(guardPsPath);
        logs.push(guardResult.registered ? '[ok] Registered Auto-Guard (' + (guardResult.method || 'scheduled-task') + ')' : '[warn] Auto-Guard registration skipped: ' + (guardResult.error || ''));
    }

    stopDaemon(runtimeDir);
    const daemonInfo = startDaemonDetached(staged.daemonScript);
    logs.push('[ok] Started background CDP daemon (PID ' + daemonInfo.pid + ')');

    return {
        ok: true,
        runtimeDir: runtimeDir,
        shortcuts: shortcuts,
        webUi: webResult,
        guard: guardResult,
        daemon: daemonInfo,
        logs: logs
    };
}

function syncConfigOnly(options) {
    const opts = options || {};
    const runtimeDir = detect.getRuntimeDir();
    const exePath = detect.resolveDesktopExe(opts.customDesktopPath);
    const distDir = detect.resolveWebDistDir(opts.customDistDir);
    const staged = stageRuntimeFiles(runtimeDir, opts.config);
    const logs = ['[ok] Saved config and synced runtime plugin'];

    if (exePath) {
        const vbsPath = path.join(runtimeDir, 'launch-unsloth-rtl.vbs');
        fs.writeFileSync(vbsPath, buildLauncherVbs({
            exePath: exePath,
            daemonScript: staged.daemonScript
        }), 'utf8');
    }

    if (opts.patchWeb !== false && distDir) {
        if (detect.inspectWebUi(distDir).patched) {
            webPatcher.syncWebConfig(distDir, staged.pluginPath, opts.config);
            logs.push('[ok] Synced Web UI config at ' + distDir);
        } else {
            webPatcher.patchWebUi(distDir, staged.pluginPath, opts.config);
            logs.push('[ok] Patched Web UI index.html at ' + distDir);
        }
    } else if (opts.patchWeb !== false && !distDir) {
        logs.push('[warn] Web UI frontend dist not found; Desktop CDP sync only');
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

    unregisterAutoGuard();
    logs.push('[ok] Removed Auto-Guard scheduled task');

    const shRes = restoreShortcuts(exePath, runtimeDir);
    logs.push('[ok] Restored original shortcuts (' + (shRes.restored || 0) + ')');

    if (distDir) {
        webPatcher.restoreWebUi(distDir);
        logs.push('[ok] Restored Web UI frontend files');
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
    TASK_NAME: TASK_NAME,
    buildLauncherVbs: buildLauncherVbs,
    buildGuardPsScript: buildGuardPsScript,
    stageRuntimeFiles: stageRuntimeFiles,
    configureShortcuts: configureShortcuts,
    restoreShortcuts: restoreShortcuts,
    registerAutoGuard: registerAutoGuard,
    unregisterAutoGuard: unregisterAutoGuard,
    startDaemonDetached: startDaemonDetached,
    stopDaemon: stopDaemon,
    launchUnslothWithRtl: launchUnslothWithRtl,
    closeUnslothSafely: closeUnslothSafely,
    installAll: installAll,
    syncConfigOnly: syncConfigOnly,
    restoreAll: restoreAll
};
