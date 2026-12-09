#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src', 'payload');
const OUT_DIR = path.join(ROOT, 'payload');
const OUT_FILE = path.join(OUT_DIR, 'unsloth-rtl.js');

const ORDER = ['config', 'bidi', 'styles', 'dom', 'localize', 'panel', 'diagnostics', 'main'];

function assertPureAscii(text, label) {
    for (let i = 0; i < text.length; i++) {
        if (text.charCodeAt(i) > 127) {
            throw new Error('Non-ASCII character in ' + label + ' at index ' + i);
        }
    }
}

function buildPayload() {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const parts = [];
    parts.push('/* UNSLOTH_RTL_BUNDLE v' + (pkg.version || '1.0.0') + ' */');
    parts.push('(function () {');
    parts.push("'use strict';");
    parts.push('var __modules = {};');
    parts.push('function __define(id, fn) { __modules[id] = { fn: fn, exports: null }; }');
    parts.push('function __req(id) {');
    parts.push('  var clean = id.replace(/^\\.\\//, "");');
    parts.push('  var m = __modules[clean];');
    parts.push('  if (!m) throw new Error("Unknown module: " + id);');
    parts.push('  if (!m.exports) { var mod = { exports: {} }; m.fn(mod, mod.exports, __req); m.exports = mod.exports; }');
    parts.push('  return m.exports;');
    parts.push('}');

    ORDER.forEach(function (name) {
        const file = path.join(SRC, name + '.js');
        const code = fs.readFileSync(file, 'utf8');
        assertPureAscii(code, name + '.js');
        parts.push('__define(' + JSON.stringify(name) + ', function (module, exports, require) {');
        parts.push(code.trim());
        parts.push('});');
    });

    parts.push('__req("main");');
    parts.push('})();');
    const bundle = parts.join('\n') + '\n';
    assertPureAscii(bundle, 'payload/unsloth-rtl.js');
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(OUT_FILE, bundle, 'utf8');
    return { outFile: OUT_FILE, bytes: Buffer.byteLength(bundle, 'utf8') };
}

if (require.main === module) {
    const res = buildPayload();
    console.log('[build-payload] Built', res.outFile, '(' + res.bytes + ' bytes)');
}

module.exports = { buildPayload: buildPayload };
