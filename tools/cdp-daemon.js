#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const detect = require('./unsloth-detect');

const DEFAULT_CDP_PORT = 19229;

function isTargetEligible(target) {
    if (!target || typeof target !== 'object') return false;
    const rawUrl = String(target.url || '');
    if (!rawUrl || rawUrl.startsWith('devtools://') || rawUrl.startsWith('edge://') || rawUrl.startsWith('chrome://')) {
        return false;
    }
    if (target.type !== 'page' && target.type !== 'iframe') return false;
    if (rawUrl === 'about:blank') return target.type === 'page';
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
        return (
            parsed.hostname === 'tauri.localhost' ||
            parsed.hostname === '127.0.0.1' ||
            parsed.hostname === 'localhost' ||
            parsed.hostname === '[::1]'
        );
    } catch (e) {
        return false;
    }
}

function buildInjectionScript(opts) {
    const version = (opts && opts.version) || '1.0.0';
    const hash = (opts && opts.hash) || 'local';
    const config = (opts && opts.config) || {};
    const payloadJs = (opts && opts.payloadJs) || '';
    return [
        '(function(){try{',
        'if(!document||!document.documentElement)return "not-ready";',
        'var nextHash=' + JSON.stringify(hash) + ';',
        'var nextCfg=' + JSON.stringify(config) + ';',
        'if(globalThis.__unslothRtl&&globalThis.__unslothRtl.hash===nextHash&&document.getElementById("unsloth-fa-rtl-style")){',
        '  if(nextCfg&&nextCfg.defaults&&typeof globalThis.__unslothRtl.applyPrefs==="function"){',
        '    globalThis.__unslothRtl.applyPrefs(nextCfg.defaults);',
        '  }',
        '  return "synced";',
        '}',
        'globalThis.__unslothRtlNextVersion=' + JSON.stringify(version) + ';',
        'globalThis.__unslothRtlNextHash=nextHash;',
        'globalThis.__unslothRtlInitialConfig=nextCfg;',
        payloadJs,
        'return globalThis.__unslothRtl?"injected":"error:not-booted";',
        '}catch(err){return "error:"+(err&&err.message?err.message:String(err));}})();'
    ].join('\n');
}

function buildDisposeScript() {
    return '(function(){try{if(globalThis.__unslothRtl&&typeof globalThis.__unslothRtl.dispose==="function"){globalThis.__unslothRtl.dispose();}return "disposed";}catch(e){return "error";}})();';
}

function connectCdp(wsUrl, timeoutMs) {
    const timeout = timeoutMs || 4000;
    return new Promise(function (resolve, reject) {
        const socket = new WebSocket(wsUrl);
        const pending = new Map();
        let seq = 0;

        const timer = setTimeout(function () {
            try { socket.close(); } catch (e) {}
            reject(new Error('CDP connection timeout'));
        }, timeout);

        function cleanup(reason) {
            pending.forEach(function (entry) {
                clearTimeout(entry.timer);
                entry.reject(new Error(reason));
            });
            pending.clear();
        }

        socket.addEventListener('error', function () {
            clearTimeout(timer);
            reject(new Error('CDP socket error'));
        });

        socket.addEventListener('close', function () {
            cleanup('CDP socket closed');
        });

        socket.addEventListener('message', function (ev) {
            let msg;
            try { msg = JSON.parse(ev.data); } catch (e) { return; }
            if (!msg || typeof msg.id !== 'number') return;
            const entry = pending.get(msg.id);
            if (!entry) return;
            clearTimeout(entry.timer);
            pending.delete(msg.id);
            if (msg.error) entry.reject(new Error(msg.error.message || 'CDP error'));
            else entry.resolve(msg.result);
        });

        socket.addEventListener('open', function () {
            clearTimeout(timer);
            resolve({
                socket: socket,
                send: function (method, params) {
                    if (socket.readyState !== WebSocket.OPEN) {
                        return Promise.reject(new Error('CDP socket closed'));
                    }
                    return new Promise(function (res, rej) {
                        const id = ++seq;
                        const callTimer = setTimeout(function () {
                            pending.delete(id);
                            rej(new Error(method + ' timeout'));
                        }, 5000);
                        pending.set(id, { resolve: res, reject: rej, timer: callTimer });
                        socket.send(JSON.stringify({ id: id, method: method, params: params || {} }));
                    });
                },
                close: function () {
                    cleanup('CDP closed');
                    try { socket.close(); } catch (e) {}
                }
            });
        });
    });
}

function writeAtomicJson(filePath, data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = filePath + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fs.renameSync(tmp, filePath);
}

function createDaemon(options) {
    const opts = options || {};
    const runtimeDir = opts.runtimeDir || detect.getRuntimeDir();
    const pluginPath = opts.pluginPath || path.join(runtimeDir, 'plugin', 'unsloth-rtl.js');
    const profilePath = opts.profilePath || detect.getProfilePath();
    const port = Number(opts.port || process.env.UNSLOTH_RTL_CDP_PORT || DEFAULT_CDP_PORT);
    const statePath = path.join(runtimeDir, 'daemon-state.json');
    const pidPath = path.join(runtimeDir, 'daemon.pid');

    const clients = new Map();
    let stopped = false;
    let polling = false;
    let lastError = '';
    let lastInjectedAt = null;
    let timer = null;

    function loadBundle() {
        const fallback = path.join(__dirname, '..', 'payload', 'unsloth-rtl.js');
        const target = fs.existsSync(pluginPath) ? pluginPath : fallback;
        const payloadJs = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
        const config = detect.readSavedProfile(profilePath) || { version: '1.0.0', defaults: {} };
        const hash = crypto.createHash('sha256').update(payloadJs).digest('hex').slice(0, 16);
        return { payloadJs: payloadJs, config: config, hash: hash, version: config.version || '1.0.0' };
    }

    async function evalOnClient(client, expression) {
        const res = await client.cdp.send('Runtime.evaluate', { expression: expression, returnByValue: true });
        if (res && res.exceptionDetails) {
            throw new Error(res.exceptionDetails.text || 'Runtime.evaluate exception');
        }
        return res && res.result ? res.result.value : undefined;
    }

    async function injectClient(client, bundle) {
        if (!bundle.payloadJs) return 'missing-payload';
        const script = buildInjectionScript(bundle);
        try {
            await client.cdp.send('Page.enable');
            await client.cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: script });
        } catch (e) {}
        const result = await evalOnClient(client, script);
        if (typeof result === 'string' && result.startsWith('error:')) {
            client.ready = false;
            throw new Error(result);
        }
        client.ready = true;
        client.lastHash = bundle.hash;
        client.lastConfig = JSON.stringify(bundle.config);
        lastInjectedAt = new Date().toISOString();
        return result;
    }

    function writeStatus() {
        try {
            writeAtomicJson(statePath, {
                pid: process.pid,
                port: port,
                connectedTargets: clients.size,
                readyTargets: Array.from(clients.values()).filter(function (c) { return c.ready; }).length,
                lastInjectedAt: lastInjectedAt,
                lastError: lastError,
                updatedAt: new Date().toISOString()
            });
        } catch (e) {}
    }

    async function poll() {
        if (stopped || polling) return;
        polling = true;
        try {
            const resp = await fetch('http://127.0.0.1:' + port + '/json/list', {
                signal: AbortSignal.timeout(2000)
            });
            if (!resp.ok) {
                lastError = 'http-' + resp.status;
                writeStatus();
                return;
            }
            const targets = await resp.json();
            if (!Array.isArray(targets)) return;
            lastError = '';

            const bundle = loadBundle();
            const cfgStr = JSON.stringify(bundle.config);
            const eligible = targets.filter(function (t) {
                return isTargetEligible(t) && t.webSocketDebuggerUrl;
            });
            const activeIds = new Set(eligible.map(function (t) { return t.id; }));

            Array.from(clients.entries()).forEach(function (pair) {
                const id = pair[0];
                const client = pair[1];
                if (!activeIds.has(id) || client.cdp.socket.readyState !== WebSocket.OPEN) {
                    client.cdp.close();
                    clients.delete(id);
                }
            });

            for (const target of eligible) {
                if (clients.has(target.id)) {
                    const existing = clients.get(target.id);
                    try {
                        const alive = await evalOnClient(
                            existing,
                            'Boolean(globalThis.__unslothRtl&&document.getElementById("unsloth-fa-rtl-style"))'
                        );
                        if (!alive || existing.lastHash !== bundle.hash || existing.lastConfig !== cfgStr) {
                            await injectClient(existing, bundle);
                        }
                    } catch (e) {
                        existing.cdp.close();
                        clients.delete(target.id);
                    }
                    continue;
                }
                try {
                    const cdp = await connectCdp(target.webSocketDebuggerUrl);
                    const client = {
                        id: target.id,
                        url: target.url || '',
                        cdp: cdp,
                        ready: false,
                        lastHash: '',
                        lastConfig: ''
                    };
                    clients.set(target.id, client);
                    await injectClient(client, bundle);
                } catch (e) {
                    lastError = e.message;
                }
            }
        } catch (e) {
            lastError = e && e.code === 'ECONNREFUSED' ? 'waiting-for-unsloth' : (e && e.message ? e.message : 'unreachable');
            Array.from(clients.values()).forEach(function (c) { c.cdp.close(); });
            clients.clear();
        } finally {
            polling = false;
            writeStatus();
        }
    }

    async function disposeAllOpenTargets() {
        try {
            const resp = await fetch('http://127.0.0.1:' + port + '/json/list', {
                signal: AbortSignal.timeout(1500)
            });
            if (!resp.ok) return { disposed: 0 };
            const targets = await resp.json();
            if (!Array.isArray(targets)) return { disposed: 0 };
            let count = 0;
            for (const target of targets) {
                if (!isTargetEligible(target) || !target.webSocketDebuggerUrl) continue;
                try {
                    const cdp = await connectCdp(target.webSocketDebuggerUrl, 2000);
                    await cdp.send('Runtime.evaluate', { expression: buildDisposeScript(), returnByValue: true });
                    cdp.close();
                    count++;
                } catch (e) {}
            }
            return { disposed: count };
        } catch (e) {
            return { disposed: 0 };
        }
    }

    function start() {
        fs.mkdirSync(runtimeDir, { recursive: true });
        if (fs.existsSync(pidPath)) {
            const existingPid = Number(fs.readFileSync(pidPath, 'utf8').trim());
            if (existingPid && existingPid !== process.pid) {
                try {
                    process.kill(existingPid, 0);
                    return { alreadyRunning: true, pid: existingPid, port: port, stop: function () {} };
                } catch (e) {}
            }
        }
        fs.writeFileSync(pidPath, String(process.pid), 'utf8');
        void poll();
        timer = setInterval(function () { void poll(); }, 2000);
        return {
            alreadyRunning: false,
            port: port,
            stop: function () {
                stopped = true;
                if (timer) clearInterval(timer);
                Array.from(clients.values()).forEach(function (c) { c.cdp.close(); });
                clients.clear();
                try {
                    if (fs.existsSync(pidPath) && fs.readFileSync(pidPath, 'utf8').trim() === String(process.pid)) {
                        fs.unlinkSync(pidPath);
                    }
                } catch (e) {}
            }
        };
    }

    return {
        poll: poll,
        start: start,
        disposeAllOpenTargets: disposeAllOpenTargets
    };
}

if (require.main === module) {
    const args = process.argv.slice(2);
    const daemon = createDaemon();
    if (args.includes('--dispose')) {
        daemon.disposeAllOpenTargets().then(function (r) {
            console.log(JSON.stringify(r));
            process.exit(0);
        });
    } else if (args.includes('--once')) {
        daemon.poll().then(function () {
            const st = detect.readDaemonState();
            console.log(JSON.stringify(st));
            process.exit(0);
        });
    } else {
        const handle = daemon.start();
        if (handle && handle.alreadyRunning) {
            process.exit(0);
        }
        process.on('SIGINT', function () { handle.stop(); process.exit(0); });
        process.on('SIGTERM', function () { handle.stop(); process.exit(0); });
    }
}

module.exports = {
    DEFAULT_CDP_PORT: DEFAULT_CDP_PORT,
    isTargetEligible: isTargetEligible,
    buildInjectionScript: buildInjectionScript,
    buildDisposeScript: buildDisposeScript,
    connectCdp: connectCdp,
    createDaemon: createDaemon
};
