'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const gui = require(path.join(ROOT, 'tools', 'gui-installer.js'));

test('gui-installer: serves updated UI, enforces CSRF token on POST, runs dry-run, and reports policy/autoStart state', async function () {
    const srv = gui.createGuiServer({ autoShutdown: false });
    const info = await srv.start(0);
    try {
        const htmlRes = await fetch(info.url);
        assert.equal(htmlRes.status, 200);
        const html = await htmlRes.text();
        assert.match(html, /Unsloth RTL/);
        assert.match(html, /id="policy-pill"/);
        assert.match(html, /id="sw-auto-start"/);
        assert.match(html, /id="seg-recovery"/);
        assert.match(html, /id="btn-relaunch"/);
        assert.match(html, /id="action-status-bar"/);
        assert.match(html, /id="log-tab-badge"/);
        assert.match(html, /id="btn-copy-log"/);
        assert.match(html, /id="exec-log"/);
        assert.equal(html.includes('__URTL_TOKEN__'), false);
        assert.match(htmlRes.headers.get('content-security-policy') || '', /default-src 'self'/);

        const cssRes = await fetch(info.url + 'app.css');
        assert.equal(cssRes.status, 200);
        const jsRes = await fetch(info.url + 'app.js');
        assert.equal(jsRes.status, 200);

        const stateRes = await fetch(info.url + 'api/state');
        assert.equal(stateRes.status, 200);
        const stateJson = await stateRes.json();
        assert.ok(stateJson.freeCatalog && stateJson.freeCatalog.Vazirmatn);
        assert.ok(stateJson.runtime && stateJson.runtime.webview2Policy);
        assert.ok(stateJson.runtime && stateJson.runtime.autoStart);
        assert.ok(stateJson.cdp && typeof stateJson.cdp.status === 'string');

        const noTok = await fetch(info.url + 'api/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'dry-run' })
        });
        assert.equal(noTok.status, 403);

        const dryRes = await fetch(info.url + 'api/action', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Urtl-Token': info.token
            },
            body: JSON.stringify({
                action: 'dry-run',
                recovery: 'auto',
                autoStart: true,
                settings: { fontName: 'Vazirmatn' }
            })
        });
        assert.equal(dryRes.status, 200);
        const dryJson = await dryRes.json();
        assert.equal(dryJson.ok, true);
        assert.ok(Array.isArray(dryJson.logs) && dryJson.logs.length >= 4);
        assert.ok(dryJson.summary && dryJson.summary.level === 'ok');
        assert.ok(dryJson.summary.okCount >= 4 && dryJson.summary.errCount === 0);
        assert.equal(typeof dryJson.summary.durationMs, 'number');

        const badRes = await fetch(info.url + 'api/action', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Urtl-Token': info.token
            },
            body: JSON.stringify({ action: 'nonexistent-action' })
        });
        assert.equal(badRes.status, 400);
        const badJson = await badRes.json();
        assert.equal(badJson.ok, false);
        assert.ok(badJson.summary && badJson.summary.level === 'err');
        assert.ok(Array.isArray(badJson.logs) && /^\[err\]/.test(badJson.logs[0]));
    } finally {
        await srv.close();
    }
});
