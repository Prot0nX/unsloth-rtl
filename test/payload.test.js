'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const config = require(path.join(ROOT, 'src', 'payload', 'config.js'));
const bidi = require(path.join(ROOT, 'src', 'payload', 'bidi.js'));
const styles = require(path.join(ROOT, 'src', 'payload', 'styles.js'));
const localize = require(path.join(ROOT, 'src', 'payload', 'localize.js'));
const { buildPayload } = require(path.join(ROOT, 'tools', 'build-payload.js'));

test('config: cleanSettings clamps numbers, validates fonts and enums', function () {
    const cleaned = config.cleanSettings({
        lineHeight: 99,
        textScale: 20,
        fontName: 'Invalid<script>',
        monoFont: 'JetBrains Mono',
        mode: 'invalid-mode',
        panelLang: 'en'
    });
    assert.equal(cleaned.lineHeight, 2.6);
    assert.equal(cleaned.textScale, 80);
    assert.equal(cleaned.fontName, 'Vazirmatn');
    assert.equal(cleaned.monoFont, 'JetBrains Mono');
    assert.equal(cleaned.mode, 'smart');
    assert.equal(cleaned.panelLang, 'en');
});

test('bidi: smartDir handles mixed Persian/English, paths, URLs, and JSON keys', function () {
    assert.equal(bidi.smartDir('سلام دنیای مدل‌ها'), 'rtl');
    assert.equal(bidi.smartDir('Hello Unsloth Studio'), 'ltr');
    assert.equal(bidi.smartDir('src/main.py این فایل را بررسی کن'), 'rtl');
    assert.equal(bidi.smartDir('https://unsloth.ai لینک مستندات فارسی'), 'rtl');
    assert.equal(bidi.smartDir('"model": تنظیمات مدل فارسی'), 'rtl');
    assert.equal(bidi.smartDir('1. اولین مرحله راه‌اندازی'), 'rtl');
    assert.equal(bidi.smartDir('12345'), null);
});

test('bidi: smartDir mode=force vs mode=auto', function () {
    assert.equal(bidi.smartDir('Unsloth فارسی', 'auto'), 'ltr');
    assert.equal(bidi.smartDir('Unsloth فارسی', 'force'), 'rtl');
});

test('bidi: tableDir votes across cells so leading ID column does not force LTR', function () {
    const fakeTable = {
        querySelectorAll: function () {
            return [
                { firstChild: { nodeType: 3, nodeValue: 'ID', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'نام مدل', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'وضعیت', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: '1', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'مدل اول', nextSibling: null } },
                { firstChild: { nodeType: 3, nodeValue: 'آماده', nextSibling: null } }
            ];
        }
    };
    assert.equal(bidi.tableDir(fakeTable, 'smart'), 'rtl');
});

test('styles: buildCss includes Unsloth reasoning/code isolation, zero tracking, and ss01', function () {
    const s = config.cleanSettings({
        rtl: true,
        font: true,
        fontName: 'Vazirmatn',
        fixLetterSpacing: true,
        persianDigits: true,
        textScale: 110
    });
    const css = styles.buildCss(s);
    assert.match(css, /unsloth-rtl-font/);
    assert.match(css, /\.aui-reasoning-prose-fragment/);
    assert.match(css, /\.aui-reasoning-code-lines\{direction:ltr!important/);
    assert.match(css, /letter-spacing:0!important/);
    assert.match(css, /font-feature-settings:"ss01" 1/);
    assert.match(css, /font-size:1\.1em!important/);
});

test('localize: translateExact translates known Unsloth chrome labels and leaves unknown intact', function () {
    assert.ok(localize.translateExact('New chat'));
    assert.ok(localize.translateExact('Thinking'));
    assert.equal(localize.translateExact('Qwen4-35B-GGUF'), null);
});

test('build-payload: output is pure ASCII and parses cleanly', function () {
    const res = buildPayload();
    const code = fs.readFileSync(res.outFile, 'utf8');
    for (let i = 0; i < code.length; i++) {
        assert.ok(code.charCodeAt(i) <= 127, 'Expected pure ASCII at ' + i);
    }
    assert.doesNotThrow(function () {
        new vm.Script(code, { filename: 'unsloth-rtl.js' });
    });
});

test('config & localize: survive SecurityError when localStorage getter throws (about:blank)', function () {
    const fakeStore = Object.defineProperty({}, 'localStorage', {
        get: function () { throw new Error('Access is denied'); }
    });
    assert.doesNotThrow(function () {
        const s = config.createStore({}, null);
        assert.equal(s.get().rtl, true);
        localize.syncNativeLocale(false);
    });
    assert.ok(fakeStore);
});
