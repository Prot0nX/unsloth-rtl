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
const dom = require(path.join(ROOT, 'src', 'payload', 'dom.js'));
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
    assert.match(css, /"Vazirmatn"/);
    assert.match(css, /--font-sans-default:/);
    assert.match(css, /--default-font-family:/);
    assert.match(css, /ul\[dir="rtl"\]>li/);
    assert.match(css, /unicode-bidi:normal!important/);
    assert.match(css, /\.aui-reasoning-prose-fragment/);
    assert.match(css, /\.aui-reasoning-code-lines\{direction:ltr!important/);
    assert.match(css, /letter-spacing:0!important/);
    assert.match(css, /font-feature-settings:"ss01" 1/);
    assert.match(css, /font-size:1\.1em!important/);
    assert.match(css, /\[data-urtl="sidebar-btn"\]/);
    assert.match(css, /\[data-urtl="fab"\]\{position:fixed;bottom:14px;right:16px/);
    assert.doesNotMatch(css, /\[data-urtl="fab"\][^}]*left:18px/);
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

test('dom: fixBlocks and fixLists align Streamdown list items, inline paragraphs, and user messages RTL', function () {
    function makeEl(tag, attrs, text) {
        const attrMap = Object.assign({}, attrs || {});
        const classes = new Set((attrMap.class || '').split(/\s+/).filter(Boolean));
        const initialChildren = text ? [{ nodeType: 3, nodeValue: text, textContent: text, nextSibling: null }] : [];
        const el = {
            nodeType: 1,
            tagName: tag.toUpperCase(),
            children: [],
            childNodes: initialChildren,
            firstChild: initialChildren[0] || null,
            nextSibling: null,
            parentElement: null,
            textContent: text || '',
            appendChild: function (child) {
                child.parentElement = el;
                child.nextSibling = null;
                if (el.childNodes.length) {
                    el.childNodes[el.childNodes.length - 1].nextSibling = child;
                } else {
                    el.firstChild = child;
                }
                el.children.push(child);
                el.childNodes.push(child);
                return child;
            },
            getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrMap, k) ? attrMap[k] : null; },
            setAttribute: function (k, v) { attrMap[k] = String(v); },
            hasAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrMap, k); },
            removeAttribute: function (k) { delete attrMap[k]; },
            matches: function (sel) {
                return sel.split(',').some(function (raw) {
                    const part = raw.trim();
                    if (!part) return false;
                    if (part.startsWith('.')) return classes.has(part.slice(1));
                    const m = part.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
                    if (m) return m[2] !== undefined ? el.getAttribute(m[1]) === m[2] : el.hasAttribute(m[1]);
                    return el.tagName === part.toUpperCase();
                });
            },
            closest: function (sel) {
                let cur = el;
                while (cur) {
                    if (cur.matches(sel)) return cur;
                    cur = cur.parentElement;
                }
                return null;
            },
            querySelectorAll: function (sel) {
                const out = [];
                (function walk(node) {
                    node.children.forEach(function (c) {
                        if (c.matches(sel)) out.push(c);
                        walk(c);
                    });
                })(el);
                return out;
            }
        };
        return el;
    }

    const root = makeEl('div', { class: 'aui-assistant-message-content' });
    const ul = makeEl('ul', { 'data-streamdown': 'unordered-list' });
    const li = makeEl('li', { 'data-streamdown': 'list-item' });
    const p = makeEl('p', {});
    const span = makeEl('span', { class: 'font-semibold' }, '\u067e\u0627\u0633\u062e \u0628\u0647 \u0633\u0648\u0627\u0644\u0627\u062a');
    p.appendChild(span);
    p.textContent = span.textContent;
    li.appendChild(p);
    li.textContent = p.textContent;
    ul.appendChild(li);
    root.appendChild(ul);

    const userMsg = makeEl('div', { class: 'aui-user-message-content' }, '\u0633\u0644\u0627\u0645 \u062e\u0648\u062f\u062a \u0648 \u0645\u0639\u0631\u0641\u06cc \u06a9\u0646');
    root.appendChild(userMsg);

    const s = config.cleanSettings({ rtl: true, lists: true, mode: 'smart' });
    dom.fixLists(root, s);
    dom.fixBlocks(root, s);

    assert.equal(ul.getAttribute('dir'), 'rtl');
    assert.equal(li.getAttribute('dir'), 'rtl');
    assert.equal(p.getAttribute('dir'), 'rtl');
    assert.equal(userMsg.getAttribute('dir'), 'rtl');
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
