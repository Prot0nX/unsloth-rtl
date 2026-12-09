'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const webPatcher = require(path.join(ROOT, 'tools', 'web-patcher.js'));
const cdpDaemon = require(path.join(ROOT, 'tools', 'cdp-daemon.js'));
const runtime = require(path.join(ROOT, 'tools', 'launcher-runtime.js'));
const detect = require(path.join(ROOT, 'tools', 'unsloth-detect.js'));
const { buildPayload } = require(path.join(ROOT, 'tools', 'build-payload.js'));

test('web-patcher: patches idempotently, syncs config, and restores backup cleanly', function () {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'urtl-web-test-'));
    try {
        const dist = path.join(tmp, 'dist');
        fs.mkdirSync(dist, { recursive: true });
        const origHtml = '<!doctype html><html><head><title>Unsloth</title></head><body><div id="root"></div></body></html>';
        fs.writeFileSync(path.join(dist, 'index.html'), origHtml, 'utf8');
        const built = buildPayload();

        webPatcher.patchWebUi(dist, built.outFile, { version: '1.0.0', defaults: { fontName: 'Vazirmatn' } });
        const firstPatched = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
        assert.match(firstPatched, /UNSLOTH_RTL_START/);
        assert.match(firstPatched, /\/unsloth-rtl\.js/);
        assert.ok(fs.existsSync(path.join(dist, 'index.html.fa-orig')));
        assert.ok(fs.existsSync(path.join(dist, 'unsloth-rtl.js')));
        assert.ok(fs.existsSync(path.join(dist, 'unsloth-rtl-config.js')));

        webPatcher.patchWebUi(dist, built.outFile, { version: '1.0.0', defaults: { fontName: 'Sahel' } });
        const secondPatched = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
        assert.equal(secondPatched.match(/UNSLOTH_RTL_START/g).length, 1);
        const cfgJs = fs.readFileSync(path.join(dist, 'unsloth-rtl-config.js'), 'utf8');
        assert.match(cfgJs, /Sahel/);

        webPatcher.restoreWebUi(dist);
        assert.equal(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'), origHtml);
        assert.equal(fs.existsSync(path.join(dist, 'index.html.fa-orig')), false);
        assert.equal(fs.existsSync(path.join(dist, 'unsloth-rtl.js')), false);
        assert.equal(fs.existsSync(path.join(dist, 'unsloth-rtl-config.js')), false);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('cdp-daemon: target eligibility filters tauri.localhost and loopback pages only', function () {
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'http://tauri.localhost/' }), true);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'https://tauri.localhost/chat' }), true);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'http://127.0.0.1:8888/' }), true);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'about:blank' }), true);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'devtools://devtools/bundled/inspector.html' }), false);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'service_worker', url: 'http://tauri.localhost/sw.js' }), false);
    assert.equal(cdpDaemon.isTargetEligible({ type: 'page', url: 'https://example.com/' }), false);
});

test('cdp-daemon: buildInjectionScript and buildDisposeScript wrap payload safely', function () {
    const script = cdpDaemon.buildInjectionScript({
        version: '1.0.0',
        hash: 'abc123',
        config: { defaults: { rtl: true } },
        payloadJs: 'globalThis.__unslothRtl = { hash: "abc123" };'
    });
    assert.match(script, /var nextHash="abc123"/);
    assert.match(script, /__unslothRtlNextHash=nextHash/);
    assert.match(cdpDaemon.buildDisposeScript(), /__unslothRtl\.dispose/);
});

test('launcher-runtime: buildLauncherVbs sets WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS', function () {
    const vbs = runtime.buildLauncherVbs({
        exePath: 'C:\\Unsloth\\unsloth-studio.exe',
        daemonScript: 'C:\\rt\\cdp-daemon.js',
        pidPath: 'C:\\rt\\daemon.pid',
        cdpPort: 19229
    });
    assert.match(vbs, /WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS/);
    assert.match(vbs, /--remote-debugging-port=19229 --remote-allow-origins=\*/);
    assert.match(vbs, /unsloth-studio\.exe/);
});

test('launcher-runtime: buildGuardPsScript produces PowerShell guard and exports register/unregister', function () {
    assert.equal(typeof runtime.registerAutoGuard, 'function');
    assert.equal(typeof runtime.unregisterAutoGuard, 'function');
    const ps = runtime.buildGuardPsScript({
        runtimeDir: 'C:\\rt',
        vbsPath: 'C:\\rt\\launch-unsloth-rtl.vbs',
        exePath: 'C:\\Unsloth\\unsloth-studio.exe',
        payloadPath: 'C:\\rt\\plugin\\unsloth-rtl.js',
        distDir: 'C:\\Unsloth\\dist',
        profilePath: 'C:\\cfg\\config.json'
    });
    assert.match(ps, /launch-unsloth-rtl\.vbs/);
    assert.match(ps, /cdp-daemon\.js/);
});

test('unsloth-detect: resolveDesktopExe finds installed Unsloth Desktop or returns empty on missing custom', function () {
    assert.equal(detect.resolveDesktopExe('Z:\\nonexistent\\unsloth-studio.exe'), '');
});
