'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const guardianApi = require(path.join(ROOT, 'tools', 'guardian.js'));
const workerApi = require(path.join(ROOT, 'tools', 'relaunch-worker.js'));

function makeFakeExe(root) {
    const dir = path.join(root, 'Unsloth Studio (Desktop)');
    fs.mkdirSync(dir, { recursive: true });
    const exe = path.join(dir, 'unsloth-studio.exe');
    fs.writeFileSync(exe, 'unsloth-v1', 'utf8');
    return exe;
}

function simulateUpdate(exe) {
    fs.writeFileSync(exe, 'unsloth-v2-updated-binary-bytes', 'utf8');
}

test('guardian: decideRecovery handles post-update fresh relaunch, stale prompt, caps, and cooldowns', function () {
    const base = {
        platform: 'win32',
        mode: 'auto',
        fingerprint: 'B',
        lastGoodFingerprint: 'A',
        appAgeMs: 20000,
        now: 1000000
    };
    const cases = [
        [{}, 'auto-relaunch', 'post-update'],
        [{ platform: 'linux' }, 'none', 'unsupported-platform'],
        [{ mode: 'off' }, 'none', 'recovery-off'],
        [{ rtlEnabled: false }, 'none', 'rtl-disabled'],
        [{ sessionHandled: true }, 'none', 'already-handled-session'],
        [{ relaunchInFlight: true }, 'none', 'relaunch-in-flight'],
        [{ mode: 'prompt' }, 'prompt', 'post-update'],
        [{ appAgeMs: 10 * 60000 }, 'prompt', 'app-not-fresh'],
        [{ appAgeMs: null }, 'prompt', 'app-not-fresh'],
        [{ autoAttempts: 2 }, 'prompt', 'auto-attempts-exhausted'],
        [{ fingerprint: 'A' }, 'prompt', 'debug-port-missing'],
        [{ lastGoodFingerprint: '' }, 'prompt', 'debug-port-missing'],
        [{ fingerprint: 'A', lastPromptAt: 1000000 - 60000 }, 'none', 'prompt-cooldown']
    ];
    for (const [overrides, action, reason] of cases) {
        assert.deepEqual(
            guardianApi.decideRecovery(Object.assign({}, base, overrides)),
            { action: action, reason: reason },
            JSON.stringify(overrides)
        );
    }
    assert.match(guardianApi.promptText('post-update'), /به‌روزرسانی/);
    assert.doesNotMatch(guardianApi.promptText('debug-port-missing'), /به‌روزرسانی شده/);
});

test('guardian: appFingerprint detects binary updates cleanly', function () {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'urtl-fp-'));
    try {
        const exe = makeFakeExe(dir);
        const before = guardianApi.appFingerprint(exe);
        assert.ok(before.length > 0);
        assert.equal(guardianApi.appFingerprint(exe), before);
        simulateUpdate(exe);
        assert.notEqual(guardianApi.appFingerprint(exe), before);
        assert.equal(guardianApi.appFingerprint(''), '');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('guardian: createRecoveryGuardian heals policy, relaunches once on fresh update, and resets after recovery', async function () {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'urtl-guard-'));
    try {
        const exe = makeFakeExe(dir);
        const runtimeDir = path.join(dir, 'runtime');
        const calls = { schedule: [], prompt: [], heal: 0 };
        let clock = 5000000;
        let session = { running: true, pid: 101, startedAt: clock - 15000, sessionKey: '101:1' };

        const makeGuardian = function (mode) {
            return guardianApi.createRecoveryGuardian({
                runtimeDir: runtimeDir,
                platform: 'win32',
                getExePath: function () { return exe; },
                getSettings: function () { return { recovery: mode || 'auto', defaults: { rtl: true } }; },
                schedule: function (opts) { calls.schedule.push(opts); return { scheduled: true }; },
                heal: async function () { calls.heal++; return { configured: true, healed: true }; },
                prompt: async function (args) { calls.prompt.push(args); return true; },
                getProcessInfo: async function () { return session; },
                getInFlight: function () { return { inFlight: false }; },
                now: function () { return clock; },
                options: { confirmMissingPolls: 2 }
            });
        };

        const g1 = makeGuardian('auto');
        g1.onDebugPortReady();
        const goodBefore = guardianApi.readGuardianState(runtimeDir).lastGoodFingerprint;
        assert.ok(goodBefore);

        simulateUpdate(exe);
        session = { running: true, pid: 202, startedAt: clock - 12000, sessionKey: '202:2' };
        const g2 = makeGuardian('auto');
        g2.onDebugPortMissing({ reason: 'port-unreachable' });
        await g2.idle();
        assert.equal(calls.schedule.length, 0);

        g2.onDebugPortMissing({ reason: 'port-unreachable' });
        await g2.idle();
        assert.equal(calls.heal, 1);
        assert.equal(calls.schedule.length, 1);
        assert.equal(g2.status().lastDecision.action, 'auto-relaunch');
        assert.equal(guardianApi.readGuardianState(runtimeDir).autoAttempts.count, 1);

        // Additional polls in the same session do not re-trigger
        g2.onDebugPortMissing({ reason: 'port-unreachable' });
        await g2.idle();
        assert.equal(calls.schedule.length, 1);

        // Closing app and recovering with new debug port updates lastGoodFingerprint and clears autoAttempts
        g2.onAppClosed();
        g2.onDebugPortReady();
        const st = guardianApi.readGuardianState(runtimeDir);
        assert.notEqual(st.lastGoodFingerprint, goodBefore);
        assert.equal(st.autoAttempts, undefined);
        assert.ok(st.lastUpdateRecoveredAt > 0);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('relaunch-worker: parseTasklistPids parses CSV tasklist output', function () {
    const csv = [
        '"unsloth-studio.exe","1234","Console","1","120,000 K"',
        '"other.exe","5555","Console","1","10,000 K"',
        '"unsloth-studio.exe","1234","Console","1","120,000 K"',
        '"Unsloth-Studio.EXE","6789","Console","1","80,000 K"'
    ].join('\n');
    const pids = workerApi.parseTasklistPids(csv, workerApi.UNSLOTH_IMAGE_RE, new Set([6789]));
    assert.deepEqual(pids, [1234]);
});

test('relaunch-worker: runRelaunchJob gracefully shuts down, sets env fallback, verifies CDP port, and cleans job file', async function () {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'urtl-worker-'));
    try {
        const exe = makeFakeExe(dir);
        const jobPath = path.join(dir, 'relaunch-job.json');
        const statusPath = path.join(dir, 'relaunch-status.json');
        const logPath = path.join(dir, 'relaunch.log');
        fs.writeFileSync(jobPath, JSON.stringify({
            nonce: 'nonce-1',
            exe: exe,
            args: [],
            cdpPort: 19229,
            statusPath: statusPath,
            logPath: logPath
        }), 'utf8');

        let alivePids = [401];
        const gracefulCalls = [];
        const forceCalls = [];
        const spawned = [];
        let probeCalls = 0;

        const res = await workerApi.runRelaunchJob(jobPath, {
            sleep: async function () {},
            settleMs: 0,
            gracefulTimeoutMs: 50,
            forceTimeoutMs: 50,
            pollMs: 5,
            verifyDelayMs: 0,
            portWaitMs: 500,
            listPids: function () { return alivePids.slice(); },
            gracefulKill: function (pids) {
                gracefulCalls.push(pids);
                alivePids = [];
            },
            forceKill: function (pids) {
                forceCalls.push(pids);
            },
            spawnProcess: function (cmd, args, opts) {
                spawned.push({ cmd: cmd, args: args, env: opts.env, cwd: opts.cwd });
                return { pid: 999, unref: function () {}, on: function () {} };
            },
            isPidAlive: function (pid) { return pid === 999; },
            probePort: async function () {
                probeCalls++;
                return probeCalls >= 2;
            }
        });

        assert.equal(res.ok, true);
        assert.equal(res.portVerified, true);
        assert.deepEqual(gracefulCalls, [[401]]);
        assert.equal(forceCalls.length, 0);
        assert.equal(spawned.length, 1);
        assert.match(spawned[0].env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS, /--remote-debugging-port=19229/);
        const st = JSON.parse(fs.readFileSync(statusPath, 'utf8'));
        assert.equal(st.stage, 'done');
        assert.equal(st.portVerified, true);
        assert.equal(fs.existsSync(jobPath), false);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
