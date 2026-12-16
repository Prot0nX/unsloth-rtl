'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const UNSLOTH_IMAGE_RE = /^unsloth-studio\.exe$/i;

function sleepMs(ms) {
    return new Promise(function (resolve) {
        setTimeout(resolve, Math.max(0, ms));
    });
}

function formatClock(d) {
    const dt = d || new Date();
    const pad = function (n, l) { return String(n).padStart(l || 2, '0'); };
    return pad(dt.getHours()) + ':' + pad(dt.getMinutes()) + ':' + pad(dt.getSeconds()) + '.' + pad(dt.getMilliseconds(), 3);
}

function atomicWriteJson(filePath, data) {
    if (!filePath) return;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = filePath + '.' + process.pid + '.' + crypto.randomUUID() + '.tmp';
    try {
        fs.writeFileSync(tmp, JSON.stringify(data) + '\n', 'utf8');
        fs.renameSync(tmp, filePath);
    } catch (err) {
        try { fs.unlinkSync(tmp); } catch (e) {}
        throw err;
    }
}

function appendLog(logPath, msg) {
    if (!logPath) return;
    try {
        fs.mkdirSync(path.dirname(logPath), { recursive: true });
        fs.appendFileSync(logPath, formatClock() + ' ' + msg + '\n', 'utf8');
    } catch (e) {}
}

function parseTasklistPids(stdout, matcher, excludePids) {
    const excluded = excludePids || new Set();
    const pids = [];
    const seen = new Set();
    let matchesImage;
    if (typeof matcher === 'function') {
        matchesImage = matcher;
    } else if (matcher instanceof RegExp) {
        matchesImage = function (name) { return matcher.test(name); };
    } else {
        const list = Array.isArray(matcher) ? matcher : [matcher || 'unsloth-studio.exe'];
        const allowed = new Set(list.map(function (s) { return String(s || '').toLowerCase(); }));
        matchesImage = function (name) { return allowed.has(String(name || '').toLowerCase()); };
    }

    const lines = String(stdout || '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const m = /^"([^"]+)","(\d+)"/.exec(line);
        if (!m || !matchesImage(m[1])) continue;
        const pid = Number(m[2]);
        if (!Number.isInteger(pid) || pid <= 0 || excluded.has(pid) || seen.has(pid)) continue;
        seen.add(pid);
        pids.push(pid);
    }
    return pids;
}

function defaultListPids(excludePids) {
    const res = spawnSync('tasklist.exe', ['/FI', 'IMAGENAME eq unsloth-studio.exe', '/FO', 'CSV', '/NH'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true,
        timeout: 8000
    });
    if (!res || res.error || res.status !== 0) return [];
    return parseTasklistPids(res.stdout, UNSLOTH_IMAGE_RE, excludePids);
}

function defaultGracefulKill(pids) {
    if (!pids || !pids.length) return;
    try {
        const args = [];
        for (let i = 0; i < pids.length; i++) {
            args.push('/PID', String(pids[i]));
        }
        spawnSync('taskkill.exe', args, {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 5000
        });
    } catch (e) {}
}

function defaultForceKill(pids) {
    if (!pids || !pids.length) return;
    try {
        const args = ['/F'];
        for (let i = 0; i < pids.length; i++) {
            args.push('/PID', String(pids[i]));
        }
        spawnSync('taskkill.exe', args, {
            stdio: 'ignore',
            windowsHide: true,
            timeout: 5000
        });
    } catch (e) {}
}

function defaultIsPidAlive(pid) {
    if (!Number.isInteger(pid) || pid <= 0) return false;
    try {
        process.kill(pid, 0);
        return true;
    } catch (err) {
        return !!(err && err.code === 'EPERM');
    }
}

async function defaultProbePort(port) {
    try {
        const resp = await fetch('http://127.0.0.1:' + port + '/json/version', {
            signal: AbortSignal.timeout(1500)
        });
        return resp.ok;
    } catch (e) {
        return false;
    }
}

async function runRelaunchJob(jobPath, deps) {
    const d = deps || {};
    if (!jobPath || typeof jobPath !== 'string' || !fs.existsSync(jobPath)) {
        return { ok: false, error: 'job-not-found' };
    }

    let job;
    try {
        job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
    } catch (e) {
        return { ok: false, error: 'job-parse-error' };
    }

    if (!job || typeof job !== 'object' || !job.exe || !job.nonce) {
        return { ok: false, error: 'invalid-job' };
    }

    const sleep = d.sleep || sleepMs;
    const excludePids = new Set([process.pid, process.ppid].filter(function (n) { return Number.isInteger(n) && n > 0; }));
    const listPids = d.listPids || function () { return defaultListPids(excludePids); };
    const gracefulKill = d.gracefulKill || defaultGracefulKill;
    const forceKill = d.forceKill || defaultForceKill;
    const spawnProcess = d.spawnProcess || spawn;
    const isPidAlive = d.isPidAlive || defaultIsPidAlive;
    const probePort = d.probePort || defaultProbePort;
    const env = d.env || process.env;

    const cdpPort = Number(job.cdpPort || 19229);
    const settleMs = d.settleMs != null ? d.settleMs : 350;
    const gracefulTimeoutMs = d.gracefulTimeoutMs != null ? d.gracefulTimeoutMs : 4500;
    const forceTimeoutMs = d.forceTimeoutMs != null ? d.forceTimeoutMs : 5000;
    const pollMs = d.pollMs != null ? d.pollMs : 250;
    const verifyDelayMs = d.verifyDelayMs != null ? d.verifyDelayMs : 1200;
    const portWaitMs = d.portWaitMs != null ? d.portWaitMs : 20000;

    function writeStatus(stage, extra) {
        const ex = extra || {};
        try {
            const payload = {
                nonce: job.nonce,
                stage: stage,
                ok: ex.ok !== undefined ? ex.ok : null,
                pid: process.pid,
                at: Date.now()
            };
            if (ex.error) payload.error = ex.error;
            if (typeof ex.portVerified === 'boolean') payload.portVerified = ex.portVerified;
            atomicWriteJson(job.statusPath, payload);
        } catch (e) {}
    }

    function cleanupJobFile() {
        try {
            const cur = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
            if (cur && cur.nonce === job.nonce) fs.unlinkSync(jobPath);
        } catch (e) {}
    }

    writeStatus('worker-started');
    appendLog(job.logPath, 'worker started pid=' + process.pid + ' exe=' + job.exe);
    await sleep(settleMs);

    writeStatus('closing-app');
    async function waitUntilExited(timeoutMs) {
        let remaining = listPids().filter(function (p) { return !excludePids.has(p); });
        const deadline = Date.now() + timeoutMs;
        while (remaining.length && Date.now() < deadline) {
            await sleep(pollMs);
            remaining = listPids().filter(function (p) { return !excludePids.has(p); });
        }
        return remaining;
    }

    let appPids = listPids().filter(function (p) { return !excludePids.has(p); });
    if (appPids.length) {
        appendLog(job.logPath, 'graceful close unsloth-studio pids=' + appPids.join(','));
        gracefulKill(appPids);
        appPids = await waitUntilExited(gracefulTimeoutMs);
        if (appPids.length) {
            appendLog(job.logPath, 'force kill unsloth-studio pids=' + appPids.join(','));
            forceKill(appPids);
            await waitUntilExited(forceTimeoutMs);
        }
    }

    writeStatus('launching-app');
    const cdpArgs = '--remote-debugging-port=' + cdpPort + ' --remote-allow-origins=*';
    const spawnEnv = Object.assign({}, env, {
        WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: cdpArgs
    });
    appendLog(job.logPath, 'launching ' + job.exe + ' with CDP port ' + cdpPort);

    let child = null;
    let spawnErr = '';
    try {
        child = spawnProcess(job.exe, Array.isArray(job.args) ? job.args : [], {
            cwd: path.dirname(job.exe),
            env: spawnEnv,
            detached: true,
            stdio: 'ignore',
            windowsHide: false
        });
        if (child && typeof child.on === 'function') {
            child.on('error', function (err) {
                spawnErr = err && err.message ? err.message : String(err);
            });
        }
        if (child && typeof child.unref === 'function') {
            child.unref();
        }
    } catch (err) {
        spawnErr = err && err.message ? err.message : String(err);
    }

    await sleep(verifyDelayMs);

    let verified = false;
    if (!spawnErr) {
        if (child && child.pid && isPidAlive(child.pid)) {
            verified = true;
        } else if (!d.isPidAlive) {
            verified = listPids().some(function (p) { return !excludePids.has(p); });
        }
    }

    let portVerified = null;
    if (verified && portWaitMs > 0) {
        writeStatus('waiting-debug-port');
        portVerified = false;
        const deadline = Date.now() + portWaitMs;
        while (Date.now() < deadline) {
            if (await probePort(cdpPort)) {
                portVerified = true;
                break;
            }
            await sleep(Math.max(pollMs, 250));
        }
        appendLog(job.logPath, 'debug port ' + (portVerified ? 'verified' : 'not detected') + ' (127.0.0.1:' + cdpPort + ')');
    }

    const finalError = spawnErr || (!verified ? 'launch-failed' : '');
    writeStatus(verified ? 'done' : 'failed', {
        ok: verified,
        portVerified: portVerified,
        error: finalError
    });
    appendLog(job.logPath, 'done ok=' + verified + (finalError ? ' error=' + finalError : ''));
    cleanupJobFile();

    const out = { ok: verified };
    if (typeof portVerified === 'boolean') out.portVerified = portVerified;
    if (finalError) out.error = finalError;
    return out;
}

if (require.main === module) {
    const jobArg = process.argv[2];
    runRelaunchJob(jobArg).then(function (res) {
        process.exitCode = res && res.ok ? 0 : 1;
    });
}

module.exports = {
    UNSLOTH_IMAGE_RE: UNSLOTH_IMAGE_RE,
    parseTasklistPids: parseTasklistPids,
    runRelaunchJob: runRelaunchJob
};
