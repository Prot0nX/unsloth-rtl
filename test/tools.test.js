'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const cdpDaemon = require(path.join(ROOT, 'tools', 'cdp-daemon.js'));
const runtime = require(path.join(ROOT, 'tools', 'launcher-runtime.js'));
const detect = require(path.join(ROOT, 'tools', 'unsloth-detect.js'));

test('launcher-runtime: buildWebView2PolicyScript configures and removes HKCU policy for unsloth-studio.exe', function () {
    const setPs = runtime.buildWebView2PolicyScript('set', 19229);
    assert.match(setPs, /HKCU:\\Software\\Policies\\Microsoft\\Edge\\WebView2\\AdditionalBrowserArguments/);
    assert.match(setPs, /unsloth-studio\.exe/);
    assert.match(setPs, /--remote-debugging-port=19229 --remote-allow-origins=\*/);

    const rmPs = runtime.buildWebView2PolicyScript('remove');
    assert.match(rmPs, /Remove-ItemProperty/);
    assert.match(rmPs, /unsloth-studio\.exe/);
});

test('launcher-runtime: buildDaemonVbs launches cdp-daemon hidden via node.exe', function () {
    const vbs = runtime.buildDaemonVbs({
        nodeExe: 'C:\\Program Files\\nodejs\\node.exe',
        daemonScript: 'C:\\rt\\cdp-daemon.js'
    });
    assert.match(vbs, /WScript\.Shell/);
    assert.match(vbs, /cdp-daemon\.js/);
    assert.match(vbs, /, 0, False/);
});

test('launcher-runtime: cleanupLegacyWebPatch strips patched HTML safely and never overwrites newer unpatched index.html', function () {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'urtl-legacy-clean-'));
    try {
        const dist1 = path.join(tmp, 'patched');
        fs.mkdirSync(dist1, { recursive: true });
        const patchedHtml = [
            '<!doctype html><html><head><title>Unsloth</title>',
            '    <!-- UNSLOTH_RTL_START -->',
            '    <script src="/unsloth-rtl-config.js"></script>',
            '    <script src="/unsloth-rtl.js"></script>',
            '    <!-- UNSLOTH_RTL_END -->',
            '  </head><body></body></html>'
        ].join('\n');
        fs.writeFileSync(path.join(dist1, 'index.html'), patchedHtml, 'utf8');
        fs.writeFileSync(path.join(dist1, 'index.html.fa-orig'), 'STALE-OLD-HTML', 'utf8');
        fs.writeFileSync(path.join(dist1, 'unsloth-rtl.js'), 'x', 'utf8');
        fs.writeFileSync(path.join(dist1, 'unsloth-rtl-config.js'), 'x', 'utf8');

        const res1 = runtime.cleanupLegacyWebPatch(dist1);
        assert.equal(res1.cleaned, true);
        assert.equal(res1.strippedIndex, true);
        const after1 = fs.readFileSync(path.join(dist1, 'index.html'), 'utf8');
        assert.equal(after1.includes('UNSLOTH_RTL_START'), false);
        assert.equal(after1.includes('STALE-OLD-HTML'), false);
        assert.equal(fs.existsSync(path.join(dist1, 'index.html.fa-orig')), false);
        assert.equal(fs.existsSync(path.join(dist1, 'unsloth-rtl.js')), false);
        assert.equal(fs.existsSync(path.join(dist1, 'unsloth-rtl-config.js')), false);

        // Newer updated Unsloth index.html with leftover .fa-orig backup: must keep new index.html intact
        const dist2 = path.join(tmp, 'updated');
        fs.mkdirSync(dist2, { recursive: true });
        const newerHtml = '<!doctype html><html><head><title>Unsloth v2</title></head><body>new</body></html>';
        fs.writeFileSync(path.join(dist2, 'index.html'), newerHtml, 'utf8');
        fs.writeFileSync(path.join(dist2, 'index.html.fa-orig'), 'STALE-BACKUP', 'utf8');

        const res2 = runtime.cleanupLegacyWebPatch(dist2);
        assert.equal(res2.cleaned, true);
        assert.equal(res2.strippedIndex, false);
        assert.equal(fs.readFileSync(path.join(dist2, 'index.html'), 'utf8'), newerHtml);
        assert.equal(fs.existsSync(path.join(dist2, 'index.html.fa-orig')), false);
    } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
});

test('launcher-runtime: buildRestoreLegacyShortcutsScript targets launch-unsloth-rtl.vbs only', function () {
    const ps = runtime.buildRestoreLegacyShortcutsScript({
        exePath: 'C:\\Unsloth\\unsloth-studio.exe',
        dirs: ['C:\\Users\\Test\\Desktop']
    });
    assert.match(ps, /launch-unsloth-rtl\\\.vbs/);
    assert.match(ps, /unsloth-studio\.exe/);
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
        version: '2.0.0',
        hash: 'abc123',
        config: { defaults: { rtl: true } },
        payloadJs: 'globalThis.__unslothRtl = { hash: "abc123" };'
    });
    assert.match(script, /var nextHash="abc123"/);
    assert.match(script, /__unslothRtlNextHash=nextHash/);
    assert.match(cdpDaemon.buildDisposeScript(), /__unslothRtl\.dispose/);
});

test('unsloth-detect: resolveDesktopExe finds installed Unsloth Desktop or returns empty on missing custom', function () {
    assert.equal(detect.resolveDesktopExe('Z:\\nonexistent\\unsloth-studio.exe'), '');
});
