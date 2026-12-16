'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const RECOVERY_MODES = Object.freeze(['auto', 'prompt', 'off']);

const GUARDIAN_DEFAULTS = Object.freeze({
    maxAutoAttempts: 2,
    freshAppWindowMs: 3 * 60 * 1000,
    promptCooldownMs: 30 * 60 * 1000,
    confirmMissingPolls: 3,
    inFlightRetryMs: 45 * 1000,
    proactiveHealDelayMs: 10 * 1000,
    maxHandledSessions: 8
});

const STATE_FILE = 'guardian-state.json';
const PROMPT_TITLE = 'فارسی‌ساز Unsloth';

function appFingerprint(exePath) {
    if (!exePath) return '';
    const norm = String(exePath).toLowerCase();
    try {
        const st = fs.statSync(exePath);
        return norm + '|' + st.size + ':' + Math.round(st.mtimeMs);
    } catch (e) {
        return '';
    }
}

function readGuardianState(runtimeDir) {
    if (!runtimeDir) return {};
    try {
        const parsed = JSON.parse(fs.readFileSync(path.join(runtimeDir, STATE_FILE), 'utf8'));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
        return {};
    }
}

function writeGuardianState(runtimeDir, state) {
    if (!runtimeDir) return;
    const filePath = path.join(runtimeDir, STATE_FILE);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = filePath + '.' + process.pid + '.' + crypto.randomUUID() + '.tmp';
    try {
        fs.writeFileSync(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8');
        fs.renameSync(tmp, filePath);
    } catch (err) {
        try { fs.unlinkSync(tmp); } catch (e) {}
        throw err;
    }
}

function decideRecovery(opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    const mode = o.mode || 'auto';
    const rtlEnabled = o.rtlEnabled !== false;
    const sessionHandled = !!o.sessionHandled;
    const inFlight = !!o.relaunchInFlight;
    const fingerprint = o.fingerprint || '';
    const lastGoodFingerprint = o.lastGoodFingerprint || '';
    const autoAttempts = Number(o.autoAttempts) || 0;
    const appAgeMs = o.appAgeMs !== undefined ? o.appAgeMs : null;
    const lastPromptAt = Number(o.lastPromptAt) || 0;
    const now = o.now !== undefined ? o.now : Date.now();
    const maxAutoAttempts = o.maxAutoAttempts !== undefined ? o.maxAutoAttempts : GUARDIAN_DEFAULTS.maxAutoAttempts;
    const freshAppWindowMs = o.freshAppWindowMs !== undefined ? o.freshAppWindowMs : GUARDIAN_DEFAULTS.freshAppWindowMs;
    const promptCooldownMs = o.promptCooldownMs !== undefined ? o.promptCooldownMs : GUARDIAN_DEFAULTS.promptCooldownMs;

    if (platform !== 'win32') return { action: 'none', reason: 'unsupported-platform' };
    if (mode === 'off') return { action: 'none', reason: 'recovery-off' };
    if (!rtlEnabled) return { action: 'none', reason: 'rtl-disabled' };
    if (sessionHandled) return { action: 'none', reason: 'already-handled-session' };
    if (inFlight) return { action: 'none', reason: 'relaunch-in-flight' };

    const updated = Boolean(fingerprint && lastGoodFingerprint && fingerprint !== lastGoodFingerprint);
    let promptReason = updated ? 'post-update' : 'debug-port-missing';

    if (mode === 'auto' && updated) {
        const fresh = Number.isFinite(appAgeMs) && appAgeMs >= 0 && appAgeMs <= freshAppWindowMs;
        if (autoAttempts >= maxAutoAttempts) promptReason = 'auto-attempts-exhausted';
        else if (!fresh) promptReason = 'app-not-fresh';
        else return { action: 'auto-relaunch', reason: 'post-update' };
    }

    if (lastPromptAt && now - lastPromptAt < promptCooldownMs) {
        return { action: 'none', reason: 'prompt-cooldown' };
    }
    return { action: 'prompt', reason: promptReason };
}

function encodePs(script) {
    return Buffer.from(String(script), 'utf16le').toString('base64');
}

function runPowerShell(script, opts) {
    const o = opts || {};
    const spawnProcess = o.spawnProcess || spawn;
    const env = o.env || process.env;
    const timeoutMs = o.timeoutMs || 12000;

    return new Promise(function (resolveRun) {
        let out = '';
        let done = false;
        let timer = null;
        function finish(value) {
            if (!done) {
                done = true;
                if (timer) clearTimeout(timer);
                resolveRun(value);
            }
        }
        let child;
        try {
            child = spawnProcess('powershell.exe', [
                '-NoProfile',
                '-NonInteractive',
                '-ExecutionPolicy',
                'Bypass',
                '-EncodedCommand',
                encodePs(script)
            ], {
                windowsHide: true,
                stdio: ['ignore', 'pipe', 'ignore'],
                env: env
            });
        } catch (e) {
            finish({ code: -1, out: '' });
            return;
        }
        timer = setTimeout(function () {
            try { child.kill(); } catch (e) {}
            finish({ code: -1, out: out });
        }, timeoutMs);
        if (timer && typeof timer.unref === 'function') timer.unref();
        if (child.stdout && typeof child.stdout.setEncoding === 'function') {
            child.stdout.setEncoding('utf8');
        }
        if (child.stdout && typeof child.stdout.on === 'function') {
            child.stdout.on('data', function (d) { out += d; });
        }
        child.on('error', function () { finish({ code: -1, out: out }); });
        child.on('close', function (code) { finish({ code: code, out: out }); });
    });
}

async function findUnslothProcessInfo(opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    if (platform !== 'win32') {
        return { running: false, pid: null, startedAt: null, sessionKey: '' };
    }
    const script = [
        "$ProgressPreference = 'SilentlyContinue'",
        "$p = Get-CimInstance Win32_Process -Filter \"Name = 'unsloth-studio.exe'\" -Property ProcessId, CreationDate -ErrorAction SilentlyContinue | Sort-Object CreationDate | Select-Object -First 1",
        'if (-not $p) { exit 3 }',
        '$ms = ([DateTimeOffset]$p.CreationDate).ToUnixTimeMilliseconds()',
        'Write-Output (@{ pid = [int]$p.ProcessId; startedAt = $ms } | ConvertTo-Json -Compress)'
    ].join('\n');

    const res = await runPowerShell(script, {
        spawnProcess: o.spawnProcess,
        env: o.env,
        timeoutMs: 10000
    });
    const line = String(res.out || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).pop() || '';
    if (res.code === 0 && line.startsWith('{')) {
        try {
            const parsed = JSON.parse(line);
            const pid = Number(parsed.pid) || null;
            const startedAt = Number.isFinite(parsed.startedAt) && parsed.startedAt > 0 ? parsed.startedAt : null;
            if (pid) {
                return {
                    running: true,
                    pid: pid,
                    startedAt: startedAt,
                    sessionKey: pid + ':' + (startedAt || 0)
                };
            }
        } catch (e) {}
    }
    return { running: false, pid: null, startedAt: null, sessionKey: '' };
}

function promptText(reason) {
    const isUpdate = reason === 'post-update' || reason === 'auto-attempts-exhausted' || reason === 'app-not-fresh';
    const head = isUpdate
        ? 'برنامه Unsloth Studio به‌روزرسانی شده و این بار بدون پورت دیباگ اجرا شده است؛ برای همین فارسی‌ساز فعلاً غیرفعال است.'
        : 'برنامه Unsloth Studio بدون پورت دیباگ اجرا شده است؛ برای همین فارسی‌ساز فعلاً غیرفعال است.';
    return head + '\n\nUnsloth یک‌بار راه‌اندازی مجدد شود تا فارسی‌ساز دوباره فعال شود؟\n(سیاست WebView2 هم ترمیم شده است تا دفعه بعد نیازی به این کار نباشد.)';
}

function showRelaunchPrompt(opts) {
    const o = opts || {};
    const platform = o.platform || process.platform;
    if (platform !== 'win32') return Promise.resolve(false);
    const title = o.title || PROMPT_TITLE;
    const text = o.text || '';
    const env = Object.assign({}, o.env || process.env, {
        URTL_PROMPT_TEXT: text,
        URTL_PROMPT_TITLE: title
    });
    // 1 OKCancel + 64 Information + 4096 SystemModal + 524288 Right + 1048576 RtlReading
    const script = '$ws = New-Object -ComObject WScript.Shell; $ans = $ws.Popup($env:URTL_PROMPT_TEXT, 0, $env:URTL_PROMPT_TITLE, 1 + 64 + 4096 + 524288 + 1048576); if ($ans -eq 1) { exit 10 } else { exit 0 }';
    return runPowerShell(script, {
        spawnProcess: o.spawnProcess,
        env: env,
        timeoutMs: 30 * 60 * 1000
    }).then(function (res) {
        return res.code === 10;
    });
}

function createRecoveryGuardian(opts) {
    const o = opts || {};
    const runtimeDir = o.runtimeDir;
    const platform = o.platform || process.platform;
    const env = o.env || process.env;
    const getExePath = typeof o.getExePath === 'function' ? o.getExePath : function () { return o.exePath || ''; };
    const getSettings = o.getSettings || function () { return {}; };
    const schedule = o.schedule || function () { return { scheduled: false, reason: 'no-scheduler' }; };
    const heal = o.heal || function () { return Promise.resolve({ updated: false }); };
    const prompt = o.prompt || showRelaunchPrompt;
    const getProcessInfo = o.getProcessInfo || function () { return findUnslothProcessInfo({ platform: platform, env: env }); };
    const getInFlight = o.getInFlight || function () { return { inFlight: false }; };
    const now = o.now || function () { return Date.now(); };
    const log = o.log || function (msg) {
        if (!runtimeDir) return;
        try {
            fs.mkdirSync(runtimeDir, { recursive: true });
            fs.appendFileSync(path.join(runtimeDir, 'guardian.log'), new Date().toISOString() + ' ' + msg + '\n', 'utf8');
        } catch (e) {}
    };
    const cfg = Object.assign({}, GUARDIAN_DEFAULTS, o.options || {});

    let healPromise = null;
    let lastHeal = null;
    let connected = false;
    let missingPolls = 0;
    let missingReason = '';
    let evaluating = false;
    let settled = false;
    let retryAfter = 0;
    let lastDecision = null;
    let healTimer = null;

    function safeWrite(state) {
        try {
            writeGuardianState(runtimeDir, state);
        } catch (err) {
            log('guardian state write failed: ' + (err && err.message ? err.message : err));
        }
    }

    function healOnce() {
        if (!healPromise) {
            healPromise = Promise.resolve()
                .then(function () { return heal(); })
                .then(function (res) {
                    lastHeal = Object.assign({}, res || {}, { at: now() });
                    if (res && res.healed) log('healed WebView2 HKCU policy for unsloth-studio.exe');
                    return lastHeal;
                })
                .catch(function (err) {
                    lastHeal = { error: err && err.message ? err.message : String(err), at: now() };
                    return lastHeal;
                });
        }
        return healPromise;
    }

    function markSessionHandled(state, sessionKey, action) {
        if (!sessionKey) return;
        const list = Array.isArray(state.handledSessions)
            ? state.handledSessions.filter(function (s) { return s && s.key !== sessionKey; })
            : [];
        list.push({ key: sessionKey, action: action, at: now() });
        state.handledSessions = list.slice(-cfg.maxHandledSessions);
    }

    function relaunch() {
        return schedule({
            runtimeDir: runtimeDir,
            exePath: getExePath(),
            respectInFlight: true
        });
    }

    async function evaluate() {
        evaluating = true;
        try {
            await healOnce();
            if (connected) return;

            const profile = getSettings() || {};
            const defaults = (profile.defaults && typeof profile.defaults === 'object') ? profile.defaults : profile;
            const rawMode = profile.recovery || defaults.recovery || 'auto';
            const mode = RECOVERY_MODES.includes(rawMode) ? rawMode : 'auto';
            const rtlEnabled = defaults.rtl !== false;

            const state = readGuardianState(runtimeDir);
            const exe = getExePath();
            const fingerprint = appFingerprint(exe);
            const autoAttempts = (state.autoAttempts && state.autoAttempts.fingerprint === fingerprint)
                ? (Number(state.autoAttempts.count) || 0)
                : 0;
            const updated = Boolean(fingerprint && state.lastGoodFingerprint && fingerprint !== state.lastGoodFingerprint);
            const inFlight = getInFlight() || {};

            const procInfo = await getProcessInfo();
            if (!procInfo || !procInfo.running) {
                settled = false;
                return;
            }
            const sessionKey = procInfo.sessionKey || '';
            const appAgeMs = Number.isFinite(procInfo.startedAt) ? (now() - procInfo.startedAt) : null;
            const sessionHandled = Boolean(
                sessionKey && Array.isArray(state.handledSessions) && state.handledSessions.some(function (s) { return s && s.key === sessionKey; })
            );

            const decision = decideRecovery({
                platform: platform,
                mode: mode,
                rtlEnabled: rtlEnabled,
                sessionHandled: sessionHandled,
                relaunchInFlight: !!inFlight.inFlight,
                fingerprint: fingerprint,
                lastGoodFingerprint: state.lastGoodFingerprint || '',
                autoAttempts: autoAttempts,
                appAgeMs: appAgeMs,
                lastPromptAt: Number(state.lastPromptAt) || 0,
                now: now(),
                maxAutoAttempts: cfg.maxAutoAttempts,
                freshAppWindowMs: cfg.freshAppWindowMs,
                promptCooldownMs: cfg.promptCooldownMs
            });

            lastDecision = Object.assign({}, decision, {
                mode: mode,
                updated: updated,
                appAgeMs: appAgeMs,
                missingReason: missingReason,
                at: now()
            });
            log('recovery decision: ' + decision.action + ' (' + decision.reason + ')');

            if (decision.action === 'auto-relaunch') {
                markSessionHandled(state, sessionKey, 'auto-relaunch');
                state.autoAttempts = { fingerprint: fingerprint, count: autoAttempts + 1, lastAt: now() };
                state.lastDecision = lastDecision;
                safeWrite(state);
                const res = relaunch();
                lastDecision.result = res;
            } else if (decision.action === 'prompt') {
                markSessionHandled(state, sessionKey, 'prompt');
                state.lastPromptAt = now();
                state.lastDecision = lastDecision;
                safeWrite(state);
                Promise.resolve(prompt({ text: promptText(decision.reason), env: env, platform: platform }))
                    .then(function (accepted) {
                        if (!lastDecision) return;
                        lastDecision.promptAccepted = Boolean(accepted);
                        if (accepted && !connected) lastDecision.result = relaunch();
                    })
                    .catch(function () {});
            } else {
                state.lastDecision = lastDecision;
                safeWrite(state);
            }

            if (decision.reason === 'relaunch-in-flight') {
                retryAfter = now() + cfg.inFlightRetryMs;
            } else {
                settled = true;
            }
        } catch (err) {
            log('guardian evaluate failed: ' + (err && err.message ? err.message : err));
            settled = true;
        } finally {
            evaluating = false;
        }
    }

    return {
        start: function () {
            if (healTimer) return;
            healTimer = setTimeout(function () { void healOnce(); }, cfg.proactiveHealDelayMs);
            if (healTimer && typeof healTimer.unref === 'function') healTimer.unref();
        },
        stop: function () {
            if (healTimer) clearTimeout(healTimer);
            healTimer = null;
        },
        healOnce: healOnce,
        onDebugPortReady: function () {
            missingPolls = 0;
            missingReason = '';
            if (connected) return;
            connected = true;
            const fingerprint = appFingerprint(getExePath());
            if (!fingerprint) return;
            const state = readGuardianState(runtimeDir);
            if (state.lastGoodFingerprint && state.lastGoodFingerprint !== fingerprint) {
                state.lastUpdateRecoveredAt = now();
            }
            state.lastGoodFingerprint = fingerprint;
            state.lastGoodAt = now();
            delete state.autoAttempts;
            safeWrite(state);
        },
        onAppClosed: function () {
            connected = false;
            missingPolls = 0;
            missingReason = '';
            settled = false;
            retryAfter = 0;
            healPromise = null;
        },
        onDebugPortMissing: function (info) {
            if (connected) return;
            missingPolls++;
            missingReason = (info && info.reason) || 'debug-port-missing';
            if (missingPolls === 1) void healOnce();
            if (missingPolls < cfg.confirmMissingPolls || evaluating || settled) return;
            if (retryAfter && now() < retryAfter) return;
            void evaluate();
        },
        idle: async function () {
            while (evaluating) {
                await new Promise(function (r) { setTimeout(r, 5); });
            }
            if (healPromise) await healPromise;
        },
        status: function () {
            const state = readGuardianState(runtimeDir);
            return {
                connected: connected,
                missingReason: missingReason,
                lastDecision: lastDecision,
                lastHeal: lastHeal,
                lastGoodAt: Number(state.lastGoodAt) || 0,
                lastUpdateRecoveredAt: Number(state.lastUpdateRecoveredAt) || 0
            };
        }
    };
}

module.exports = {
    RECOVERY_MODES: RECOVERY_MODES,
    GUARDIAN_DEFAULTS: GUARDIAN_DEFAULTS,
    PROMPT_TITLE: PROMPT_TITLE,
    appFingerprint: appFingerprint,
    readGuardianState: readGuardianState,
    writeGuardianState: writeGuardianState,
    decideRecovery: decideRecovery,
    findUnslothProcessInfo: findUnslothProcessInfo,
    promptText: promptText,
    showRelaunchPrompt: showRelaunchPrompt,
    createRecoveryGuardian: createRecoveryGuardian
};
