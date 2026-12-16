#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const GUI_DIR = path.join(ROOT, 'src', 'gui');
const cfgApi = require(path.join(ROOT, 'src', 'payload', 'config.js'));
const detect = require(path.join(ROOT, 'tools', 'unsloth-detect.js'));
const cdpDaemon = require(path.join(ROOT, 'tools', 'cdp-daemon.js'));
const guardianApi = require(path.join(ROOT, 'tools', 'guardian.js'));
const runtime = require(path.join(ROOT, 'tools', 'launcher-runtime.js'));
const buildTool = require(path.join(ROOT, 'tools', 'build-payload.js'));

const FREE_FONT_CATALOG = {
    Vazirmatn: { repo: 'rastikerdar/vazirmatn', license: 'SIL OFL' },
    Estedad: { repo: 'aminabedi68/Estedad', license: 'SIL OFL' },
    Shabnam: { repo: 'rastikerdar/shabnam-font', license: 'SIL OFL' },
    Sahel: { repo: 'rastikerdar/sahel-font', license: 'SIL OFL' },
    Mikhak: { repo: 'aminabedi68/Mikhak', license: 'SIL OFL' },
    Samim: { repo: 'rastikerdar/samim-font', license: 'SIL OFL' },
    Parastoo: { repo: 'rastikerdar/parastoo-font', license: 'SIL OFL' },
    Tanha: { repo: 'rastikerdar/tanha-font', license: 'SIL OFL' }
};

const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; font-src 'self' data:";

function getPkgVersion() {
    try {
        return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || '1.0.0';
    } catch (e) {
        return '1.0.0';
    }
}

function isAllowedFontPath(filePath) {
    if (!filePath || typeof filePath !== 'string' || !/\.(ttf|otf)$/i.test(filePath)) return false;
    const resolved = path.resolve(filePath).toLowerCase();
    const winFonts = path.resolve(path.join(process.env.WINDIR || 'C:\\Windows', 'Fonts')).toLowerCase() + path.sep;
    const userFonts = path.resolve(path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'Windows', 'Fonts')).toLowerCase() + path.sep;
    return (resolved.startsWith(winFonts) || resolved.startsWith(userFonts)) && fs.existsSync(resolved);
}

let cachedFontFiles = {};

function resolveArbitraryFontFile(family, weight) {
    const ps = [
        '$ErrorActionPreference = "SilentlyContinue"',
        '$f = $env:URTL_FONT_QUERY; $esc = [regex]::Escape($f); $w = $env:URTL_FONT_WEIGHT',
        '$entries = @()',
        'foreach ($k in @("HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts", "HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts")) {',
        '  $props = Get-ItemProperty -Path $k',
        '  if (-not $props) { continue }',
        '  foreach ($p in $props.PSObject.Properties) {',
        '    if ($p.Name -match "^PS(Path|ParentPath|ChildName|Drive|Provider)$") { continue }',
        '    if ($p.Name -match "^$esc([\\s\\-(\\[]|$)" -or $p.Name -eq $f) { $entries += @{ name = [string]$p.Name; file = [string]$p.Value } }',
        '  }',
        '}',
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
        '$resolvedEntries = @($entries | ForEach-Object { @{ name = $_.name; path = (Resolve-FontPath $_.file) } } | Where-Object { $_.path })',
        'if (-not $resolvedEntries.Count) { exit 0 }',
        'if ($w -eq "700") { $hit = $resolvedEntries | Where-Object { $_.name -match "\\bBold\\b" -and $_.name -notmatch "(Semi|Extra|Ultra)" } | Select-Object -First 1 }',
        'if (-not $hit) { $hit = $resolvedEntries | Where-Object { $_.name -match "Regular" -or $_.name -match "^$esc\\s*\\(" } | Select-Object -First 1 }',
        'if (-not $hit) { $hit = $resolvedEntries | Select-Object -First 1 }',
        'Write-Output $hit.path'
    ].join('\n');
    try {
        const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_FONT_QUERY: family, URTL_FONT_WEIGHT: weight }),
            timeout: 8000,
            windowsHide: true
        }).trim();
        return isAllowedFontPath(out) ? path.resolve(out) : null;
    } catch (e) {
        return null;
    }
}

function getFontFile(family, weight) {
    if (cachedFontFiles[family] && cachedFontFiles[family][weight] && isAllowedFontPath(cachedFontFiles[family][weight])) {
        return path.resolve(cachedFontFiles[family][weight]);
    }
    const found = resolveArbitraryFontFile(family, weight);
    if (found) {
        cachedFontFiles[family] = cachedFontFiles[family] || {};
        cachedFontFiles[family][weight] = found;
    }
    return found;
}

function getFontInstallPsScript() {
    return [
        '$ErrorActionPreference = "Stop"',
        '$repo = $env:URTL_FONT_REPO',
        '$family = $env:URTL_FONT_FAMILY',
        '[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12',
        '$headers = @{ "User-Agent" = "unsloth-rtl-installer" }',
        '$rel = Invoke-RestMethod -Uri ("https://api.github.com/repos/" + $repo + "/releases/latest") -Headers $headers -TimeoutSec 25',
        '$asset = $rel.assets | Where-Object { $_.name -match "\\.zip$" -and $_.name -notmatch "(webfont|woff|src|source)" } | Select-Object -First 1',
        'if (-not $asset) { $asset = $rel.assets | Where-Object { $_.name -match "\\.zip$" } | Select-Object -First 1 }',
        'if (-not $asset) { throw "No ZIP release asset found for $family." }',
        '$tmp = Join-Path $env:TEMP ("urtl-font-" + [guid]::NewGuid().ToString("N"))',
        'New-Item -ItemType Directory -Path $tmp -Force | Out-Null',
        'try {',
        '  $zipPath = Join-Path $tmp "font.zip"',
        '  $extDir = Join-Path $tmp "extract"',
        '  Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zipPath -Headers $headers -TimeoutSec 60',
        '  Expand-Archive -Path $zipPath -DestinationPath $extDir -Force',
        '  $all = @(Get-ChildItem -Path $extDir -Recurse -File -Include *.ttf,*.otf | Where-Object { $_.FullName -notmatch "\\\\(web|woff|variable|hinted-?off)\\\\" })',
        '  $picks = @($all | Where-Object { $_.Name -match "^" + [regex]::Escape($family) + "[-_ ]?(Regular|Medium|SemiBold|Bold|Light|Variable|\\[wght\\])?\\.(ttf|otf)$" })',
        '  if ($picks.Count -eq 0) { $picks = @($all | Where-Object { $_.Name -notmatch "(FD|NL|Digits|UI)" } | Select-Object -First 6) }',
        '  if ($picks.Count -eq 0) { $picks = @($all | Select-Object -First 6) }',
        '  if ($picks.Count -eq 0) { throw "No TTF/OTF files found in release archive." }',
        '  $destDir = Join-Path $env:LOCALAPPDATA "Microsoft\\Windows\\Fonts"',
        '  New-Item -ItemType Directory -Path $destDir -Force | Out-Null',
        '  $regKey = "HKCU:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts"',
        '  if (-not (Test-Path $regKey)) { New-Item -Path $regKey -Force | Out-Null }',
        '  $installed = @()',
        '  foreach ($f in $picks) {',
        '    $dst = Join-Path $destDir $f.Name',
        '    Copy-Item -LiteralPath $f.FullName -Destination $dst -Force',
        '    $tag = [IO.Path]::GetFileNameWithoutExtension($f.Name) + " (TrueType)"',
        '    Set-ItemProperty -Path $regKey -Name $tag -Value $dst -Force',
        '    $installed += $f.Name',
        '  }',
        '  Add-Type -TypeDefinition "using System; using System.Runtime.InteropServices; public class FontNotify { [DllImport(\\"gdi32.dll\\")] public static extern int AddFontResource(string lpFilename); [DllImport(\\"user32.dll\\")] public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam, uint fuFlags, uint uTimeout, out IntPtr lpdwResult); }"',
        '  foreach ($fn in $installed) { [void][FontNotify]::AddFontResource((Join-Path $destDir $fn)) }',
        '  $out = [IntPtr]::Zero',
        '  [void][FontNotify]::SendMessageTimeout([IntPtr]0xffff, 0x001D, [IntPtr]0, [IntPtr]0, 2, 1000, [ref]$out)',
        '  Write-Output (@{ installed = $installed; tag = $rel.tag_name } | ConvertTo-Json -Compress)',
        '} finally {',
        '  Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue',
        '}'
    ].join('\n');
}

async function installFreeFont(family) {
    if (!family || !Object.prototype.hasOwnProperty.call(FREE_FONT_CATALOG, family)) {
        return { status: 400, payload: { ok: false, error: 'Unsupported font family: ' + family } };
    }
    const entry = FREE_FONT_CATALOG[family];
    try {
        const out = execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', getFontInstallPsScript()], {
            encoding: 'utf8',
            env: Object.assign({}, process.env, { URTL_FONT_REPO: entry.repo, URTL_FONT_FAMILY: family }),
            timeout: 90000,
            windowsHide: true
        }).trim();
        cachedFontFiles = {};
        const parsed = out ? JSON.parse(out) : { installed: [] };
        return { status: 200, payload: { ok: true, family: family, installed: parsed.installed || [], tag: parsed.tag || '' } };
    } catch (e) {
        return { status: 500, payload: { ok: false, error: e && e.message ? e.message : String(e) } };
    }
}

async function collectState(customDesktopPath, skipCdpProbe) {
    const sys = detect.inspectSystem({
        customDesktopPath: customDesktopPath
    });
    if (sys.fontFiles) cachedFontFiles = sys.fontFiles;
    const saved = sys.savedProfile || {};
    const defaults = cfgApi.buildDefaults(saved);
    const cdp = skipCdpProbe
        ? { port: cdpDaemon.DEFAULT_CDP_PORT, status: 'skipped', reason: 'skipped', targetCount: 0 }
        : await cdpDaemon.probeCdpState({ timeoutMs: 1000 });
    return {
        version: getPkgVersion(),
        desktop: sys.desktop,
        legacyWeb: sys.legacyWeb,
        runtime: sys.runtime,
        cdp: {
            port: cdp.port,
            status: cdp.status,
            reason: cdp.reason,
            targetCount: cdp.targetCount
        },
        fonts: sys.fonts,
        freeCatalog: FREE_FONT_CATALOG,
        defaults: defaults,
        savedProfile: saved,
        profilePath: sys.profilePath
    };
}

function buildConfigFromBody(body, state) {
    const rawSettings = (body && body.settings && typeof body.settings === 'object') ? body.settings : {};
    const cleaned = cfgApi.cleanSettings(rawSettings, cfgApi.BASE_DEFAULTS);
    const fontList = (state && Array.isArray(state.fonts)) ? state.fonts.map(function (f) { return f.family; }) : [];
    const rawRecovery = body && typeof body.recovery === 'string' ? body.recovery : 'auto';
    const recovery = guardianApi.RECOVERY_MODES.includes(rawRecovery) ? rawRecovery : 'auto';
    const autoStart = body && body.autoStart !== false && body.autoGuard !== false;
    return {
        version: getPkgVersion(),
        preset: (body && typeof body.preset === 'string') ? body.preset : 'custom',
        autoStart: autoStart,
        recovery: recovery,
        installedFonts: fontList,
        defaults: cleaned
    };
}

function summarizeLogs(ok, logs, startedAt) {
    const items = Array.isArray(logs) ? logs : [];
    let okCount = 0;
    let warnCount = 0;
    let errCount = 0;
    for (const line of items) {
        const s = String(line || '').trim();
        if (s.indexOf('[ok]') === 0) okCount++;
        else if (s.indexOf('[warn]') === 0) warnCount++;
        else if (s.indexOf('[err]') === 0) errCount++;
    }
    const level = (!ok || errCount > 0) ? 'err' : (warnCount > 0 ? 'warn' : 'ok');
    return {
        level: level,
        okCount: okCount,
        warnCount: warnCount,
        errCount: errCount,
        total: items.length,
        durationMs: Math.max(0, Date.now() - (startedAt || Date.now()))
    };
}

async function runAction(body) {
    const action = body && body.action;
    const customDesktopPath = body && typeof body.desktopPath === 'string' ? body.desktopPath : '';
    const startedAt = Date.now();
    const state = await collectState(customDesktopPath, true);

    if (action === 'install') {
        try {
            const built = buildTool.buildPayload();
            const cfg = buildConfigFromBody(body, state);
            const res = runtime.installAll({
                customDesktopPath: customDesktopPath,
                autoStart: cfg.autoStart,
                config: cfg
            });
            const logs = ['[ok] Built runtime payload (' + built.bytes + ' bytes)'].concat(res.logs || []);
            return {
                status: 200,
                payload: { ok: true, action: action, logs: logs, summary: summarizeLogs(true, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Install failed: ' + msg];
            return {
                status: 500,
                payload: { ok: false, action: action, error: msg, logs: logs, summary: summarizeLogs(false, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        }
    }

    if (action === 'sync') {
        try {
            const built = buildTool.buildPayload();
            const cfg = buildConfigFromBody(body, state);
            const res = runtime.syncConfigOnly({
                customDesktopPath: customDesktopPath,
                autoStart: cfg.autoStart,
                config: cfg
            });
            const logs = ['[ok] Built runtime payload (' + built.bytes + ' bytes)'].concat(res.logs || []);
            return {
                status: 200,
                payload: { ok: true, action: action, logs: logs, summary: summarizeLogs(true, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Sync failed: ' + msg];
            return {
                status: 500,
                payload: { ok: false, action: action, error: msg, logs: logs, summary: summarizeLogs(false, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        }
    }

    if (action === 'dry-run') {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unsloth-rtl-dry-'));
        try {
            const cfg = buildConfigFromBody(body, state);
            const built = buildTool.buildPayload();
            const logs = ['[ok] Verified payload build (' + built.bytes + ' bytes, pure ASCII)'];
            const psSet = runtime.buildWebView2PolicyScript('set', cdpDaemon.DEFAULT_CDP_PORT);
            if (psSet.indexOf('unsloth-studio.exe') === -1) throw new Error('Invalid WebView2 policy script');
            logs.push('[ok] Verified WebView2 per-app HKCU policy script (' + psSet.length + ' chars)');
            const vbs = runtime.buildDaemonVbs({
                daemonScript: path.join(tmpDir, 'cdp-daemon.js')
            });
            logs.push('[ok] Verified hidden daemon VBS runner (' + vbs.length + ' chars)');
            const rec = guardianApi.decideRecovery({
                platform: 'win32',
                mode: cfg.recovery,
                rtlEnabled: true,
                fingerprint: 'new|1:2',
                lastGoodFingerprint: 'old|1:1',
                appAgeMs: 15000
            });
            logs.push('[ok] Verified Guardian recovery policy (mode=' + cfg.recovery + ', sample=' + rec.action + ')');
            return { status: 200, payload: { ok: true, action: action, logs: logs, summary: summarizeLogs(true, logs, startedAt), state: await collectState(customDesktopPath) } };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Dry-run failed: ' + msg];
            return { status: 500, payload: { ok: false, action: action, error: msg, logs: logs, summary: summarizeLogs(false, logs, startedAt), state: state } };
        } finally {
            try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
        }
    }

    if (action === 'restore') {
        try {
            const res = await runtime.restoreAll({
                customDesktopPath: customDesktopPath
            });
            const logs = res.logs || [];
            return {
                status: 200,
                payload: { ok: true, action: action, logs: logs, summary: summarizeLogs(true, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Restore failed: ' + msg];
            return {
                status: 500,
                payload: { ok: false, action: action, error: msg, logs: logs, summary: summarizeLogs(false, logs, startedAt), state: await collectState(customDesktopPath) }
            };
        }
    }

    if (action === 'launch-unsloth') {
        const exe = state.desktop && state.desktop.exePath;
        const rtDir = detect.getRuntimeDir();
        const daemonJs = path.join(rtDir, 'runtime', 'cdp-daemon.js');
        try {
            const res = runtime.launchUnslothWithRtl(exe, daemonJs, cdpDaemon.DEFAULT_CDP_PORT);
            await new Promise(function (r) { setTimeout(r, 700); });
            const logs = ['[ok] Launched Unsloth Studio (PID ' + res.pid + ', WebView2 CDP port ' + cdpDaemon.DEFAULT_CDP_PORT + ')'];
            return {
                status: 200,
                payload: {
                    ok: true,
                    action: action,
                    logs: logs,
                    summary: summarizeLogs(true, logs, startedAt),
                    state: await collectState(customDesktopPath)
                }
            };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Launch failed: ' + msg];
            return {
                status: 500,
                payload: {
                    ok: false,
                    action: action,
                    error: msg,
                    logs: logs,
                    summary: summarizeLogs(false, logs, startedAt),
                    state: await collectState(customDesktopPath)
                }
            };
        }
    }

    if (action === 'relaunch-unsloth') {
        const exe = state.desktop && state.desktop.exePath;
        const rtDir = detect.getRuntimeDir();
        try {
            runtime.configureWebView2Policy(cdpDaemon.DEFAULT_CDP_PORT);
            const res = runtime.scheduleRelaunchWithCdp({
                runtimeDir: rtDir,
                exePath: exe,
                cdpPort: cdpDaemon.DEFAULT_CDP_PORT,
                respectInFlight: true
            });
            if (!res.scheduled) {
                throw new Error('Relaunch skipped: ' + (res.reason || 'unknown'));
            }
            const logs = [
                '[ok] Configured WebView2 HKCU policy',
                '[ok] Scheduled graceful relaunch worker for Unsloth Studio'
            ];
            return {
                status: 200,
                payload: {
                    ok: true,
                    action: action,
                    logs: logs,
                    summary: summarizeLogs(true, logs, startedAt),
                    state: await collectState(customDesktopPath)
                }
            };
        } catch (e) {
            const msg = e && e.message ? e.message : String(e);
            const logs = ['[err] Relaunch failed: ' + msg];
            return {
                status: 500,
                payload: {
                    ok: false,
                    action: action,
                    error: msg,
                    logs: logs,
                    summary: summarizeLogs(false, logs, startedAt),
                    state: await collectState(customDesktopPath)
                }
            };
        }
    }

    if (action === 'close-unsloth') {
        const res = runtime.closeUnslothSafely();
        const logs = [res.closed ? '[ok] Closed running Unsloth Studio process' : '[warn] ' + (res.error || 'Close skipped')];
        return {
            status: 200,
            payload: {
                ok: res.closed,
                action: action,
                logs: logs,
                summary: summarizeLogs(res.closed, logs, startedAt),
                state: await collectState(customDesktopPath)
            }
        };
    }

    const errMsg = 'Unknown action: ' + String(action);
    const logs = ['[err] ' + errMsg];
    return { status: 400, payload: { ok: false, action: action, error: errMsg, logs: logs, summary: summarizeLogs(false, logs, startedAt) } };
}

function sendJson(res, statusCode, data) {
    const body = Buffer.from(JSON.stringify(data), 'utf8');
    res.writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });
    res.end(body);
}

function readJsonBody(req, maxBytes) {
    return new Promise(function (resolve, reject) {
        const chunks = [];
        let size = 0;
        req.on('data', function (chunk) {
            size += chunk.length;
            if (size > maxBytes) {
                reject(new Error('Payload too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', function () {
            try {
                const text = Buffer.concat(chunks).toString('utf8');
                resolve(text ? JSON.parse(text) : {});
            } catch (e) {
                reject(new Error('Invalid JSON'));
            }
        });
        req.on('error', reject);
    });
}

const STATIC_FILES = {
    '/app.css': { file: 'app.css', mime: 'text/css; charset=utf-8' },
    '/app.js': { file: 'app.js', mime: 'application/javascript; charset=utf-8' },
    '/favicon.svg': { file: 'favicon.svg', mime: 'image/svg+xml' }
};

function createGuiServer(options) {
    const opts = options || {};
    const token = crypto.randomBytes(32).toString('hex');
    const autoShutdown = !!opts.autoShutdown;
    let actionBusy = false;

    const server = http.createServer(async function (req, res) {
        const u = new URL(req.url, 'http://127.0.0.1');
        const pathname = u.pathname;

        if (req.method === 'GET' && pathname === '/') {
            const html = fs.readFileSync(path.join(GUI_DIR, 'index.html'), 'utf8').replace('__URTL_TOKEN__', token);
            const buf = Buffer.from(html, 'utf8');
            res.writeHead(200, {
                'Content-Type': 'text/html; charset=utf-8',
                'Content-Length': buf.length,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
                'Content-Security-Policy': CSP
            });
            res.end(buf);
            return;
        }

        if (req.method === 'GET' && Object.prototype.hasOwnProperty.call(STATIC_FILES, pathname)) {
            const entry = STATIC_FILES[pathname];
            const fp = path.join(GUI_DIR, entry.file);
            if (!fs.existsSync(fp)) {
                sendJson(res, 404, { error: 'Not found' });
                return;
            }
            const buf = fs.readFileSync(fp);
            res.writeHead(200, {
                'Content-Type': entry.mime,
                'Content-Length': buf.length,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff'
            });
            res.end(buf);
            return;
        }

        if (req.method === 'GET' && pathname === '/api/state') {
            const desktopPath = u.searchParams.get('desktopPath') || '';
            sendJson(res, 200, await collectState(desktopPath));
            return;
        }

        if (req.method === 'GET' && pathname === '/api/font') {
            const family = (u.searchParams.get('family') || '').trim();
            const weight = (u.searchParams.get('weight') || '400').trim();
            if (!cfgApi.FONT_NAME.test(family) || (weight !== '400' && weight !== '700')) {
                sendJson(res, 400, { error: 'Invalid font request.' });
                return;
            }
            const filePath = getFontFile(family, weight);
            if (!filePath) {
                sendJson(res, 404, { error: 'Font file not found.' });
                return;
            }
            const buf = fs.readFileSync(filePath);
            const mime = /\.otf$/i.test(filePath) ? 'font/otf' : 'font/ttf';
            res.writeHead(200, {
                'Content-Type': mime,
                'Content-Length': buf.length,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff'
            });
            res.end(buf);
            return;
        }

        if (req.method === 'POST' && pathname === '/api/shutdown') {
            const hdrToken = req.headers['x-urtl-token'];
            const qryToken = u.searchParams.get('token');
            if (hdrToken !== token && qryToken !== token) {
                sendJson(res, 403, { error: 'Forbidden' });
                return;
            }
            res.writeHead(204, { 'Cache-Control': 'no-store' });
            res.end();
            if (autoShutdown) {
                setTimeout(function () { server.close(); }, 150);
            }
            return;
        }

        if (req.method === 'POST' && pathname === '/api/install-font') {
            if (req.headers['x-urtl-token'] !== token) {
                sendJson(res, 403, { error: 'Forbidden' });
                return;
            }
            if (actionBusy) {
                sendJson(res, 409, { error: 'Another operation is currently running.' });
                return;
            }
            actionBusy = true;
            try {
                const body = await readJsonBody(req, 4096);
                const result = await installFreeFont(body && body.family);
                sendJson(res, result.status, result.payload);
            } catch (e) {
                const msg = String(e && e.message ? e.message : e);
                const logs = ['[err] ' + msg];
                sendJson(res, 400, { ok: false, error: msg, logs: logs, summary: summarizeLogs(false, logs, Date.now()) });
            } finally {
                actionBusy = false;
            }
            return;
        }

        if (req.method === 'POST' && pathname === '/api/action') {
            if (req.headers['x-urtl-token'] !== token) {
                sendJson(res, 403, { error: 'Forbidden' });
                return;
            }
            if (actionBusy) {
                sendJson(res, 409, { error: 'Another operation is currently running.' });
                return;
            }
            actionBusy = true;
            try {
                const body = await readJsonBody(req, 65536);
                const result = await runAction(body);
                sendJson(res, result.status, result.payload);
            } catch (e) {
                const msg = String(e && e.message ? e.message : e);
                const logs = ['[err] ' + msg];
                sendJson(res, 400, { ok: false, error: msg, logs: logs, summary: summarizeLogs(false, logs, Date.now()) });
            } finally {
                actionBusy = false;
            }
            return;
        }

        sendJson(res, 404, { error: 'Not found' });
    });

    return {
        server: server,
        token: token,
        start: function (port) {
            return new Promise(function (resolve, reject) {
                server.once('error', reject);
                server.listen(port == null ? 0 : port, '127.0.0.1', function () {
                    const addr = server.address();
                    resolve({ port: addr.port, url: 'http://127.0.0.1:' + addr.port + '/', token: token });
                });
            });
        },
        close: function () {
            return new Promise(function (resolve) { server.close(function () { resolve(); }); });
        }
    };
}

function findBrowserExe() {
    const candidates = [
        path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(process.env.ProgramFiles || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env['ProgramFiles(x86)'] || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe')
    ];
    for (const p of candidates) {
        if (p && fs.existsSync(p)) return p;
    }
    return null;
}

function cleanupStaleGuiProfiles() {
    try {
        const tmp = os.tmpdir();
        for (const name of fs.readdirSync(tmp)) {
            if (!/^unsloth-rtl-gui-/.test(name)) continue;
            try { fs.rmSync(path.join(tmp, name), { recursive: true, force: true }); } catch (e) {}
        }
    } catch (e) {}
}

function buildBrowserLaunchArgs(url, profileDir) {
    return [
        '--app=' + url,
        '--user-data-dir=' + profileDir,
        '--window-size=1100,660',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-sync',
        '--disable-features=Translate'
    ];
}

function openDesktopWindow(url) {
    const exe = findBrowserExe();
    if (exe) {
        cleanupStaleGuiProfiles();
        const profileDir = path.join(os.tmpdir(), 'unsloth-rtl-gui-' + process.pid + '-' + Date.now());
        try {
            const defDir = path.join(profileDir, 'Default');
            fs.mkdirSync(defDir, { recursive: true });
            fs.writeFileSync(path.join(defDir, 'Preferences'), JSON.stringify({ translate: { enabled: false } }), 'utf8');
        } catch (e) {}
        const child = spawn(exe, buildBrowserLaunchArgs(url, profileDir), {
            detached: true,
            stdio: 'ignore'
        });
        child.once('exit', function () {
            try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch (e) {}
        });
        child.unref();
        return exe;
    }
    const fallback = spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' });
    fallback.unref();
    return 'default-browser';
}

function parseCli(argv) {
    const out = { port: 0, open: true };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--no-open') out.open = false;
        else if (argv[i] === '--port' && argv[i + 1]) out.port = Number(argv[++i]) || 0;
    }
    return out;
}

if (require.main === module) {
    const cli = parseCli(process.argv.slice(2));
    const gui = createGuiServer({ autoShutdown: cli.open });
    gui.start(cli.port).then(function (info) {
        console.log('URTL_GUI_URL=' + info.url);
        if (cli.open) openDesktopWindow(info.url);
    }).catch(function (err) {
        console.error('Failed to start Unsloth RTL GUI:', err && err.message ? err.message : err);
        process.exit(1);
    });
}

module.exports = {
    FREE_FONT_CATALOG: FREE_FONT_CATALOG,
    getFontInstallPsScript: getFontInstallPsScript,
    createGuiServer: createGuiServer,
    collectState: collectState,
    buildConfigFromBody: buildConfigFromBody,
    buildBrowserLaunchArgs: buildBrowserLaunchArgs
};
