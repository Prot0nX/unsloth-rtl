'use strict';

const fs = require('fs');
const path = require('path');

const MARK_START = '<!-- UNSLOTH_RTL_START -->';
const MARK_END = '<!-- UNSLOTH_RTL_END -->';

const INJECT_BLOCK = [
    MARK_START,
    '    <script src="/unsloth-rtl-config.js"></script>',
    '    <script src="/unsloth-rtl.js"></script>',
    '    ' + MARK_END
].join('\n');

function stripExistingBlock(html) {
    const blockRe = /\s*<!-- UNSLOTH_RTL_START -->[\s\S]*?<!-- UNSLOTH_RTL_END -->\s*/g;
    let out = html.replace(blockRe, '\n');
    out = out.replace(/^\s*<script src="\/unsloth-rtl(?:-config)?\.js"><\/script>\s*$/gm, '');
    return out;
}

function buildConfigJs(config) {
    const payload = config && typeof config === 'object' ? config : {};
    return 'window.__unslothRtlInitialConfig = ' + JSON.stringify(payload) + ';\n';
}

function syncWebConfig(distDir, payloadPath, config) {
    if (!distDir || !fs.existsSync(distDir)) {
        throw new Error('Web frontend dist directory not found: ' + distDir);
    }
    const targetPayload = path.join(distDir, 'unsloth-rtl.js');
    const targetConfig = path.join(distDir, 'unsloth-rtl-config.js');
    if (payloadPath && fs.existsSync(payloadPath)) {
        fs.copyFileSync(payloadPath, targetPayload);
    }
    fs.writeFileSync(targetConfig, buildConfigJs(config), 'utf8');
    return { payloadFile: targetPayload, configFile: targetConfig };
}

function patchWebUi(distDir, payloadPath, config) {
    if (!distDir) {
        throw new Error('Web frontend dist directory is empty');
    }
    const indexPath = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
        throw new Error('index.html not found at ' + indexPath);
    }
    const backupPath = indexPath + '.fa-orig';
    const rawHtml = fs.readFileSync(indexPath, 'utf8');
    if (!fs.existsSync(backupPath)) {
        fs.writeFileSync(backupPath, stripExistingBlock(rawHtml), 'utf8');
    }

    syncWebConfig(distDir, payloadPath, config);

    const cleanHtml = stripExistingBlock(rawHtml);
    if (!/<\/head>/i.test(cleanHtml)) {
        throw new Error('Cannot locate </head> in ' + indexPath);
    }
    const patchedHtml = cleanHtml.replace(/<\/head>/i, '    ' + INJECT_BLOCK + '\n  </head>');
    const tmp = indexPath + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, patchedHtml, 'utf8');
    fs.renameSync(tmp, indexPath);
    return { indexPath: indexPath, backupPath: backupPath, patched: true };
}

function restoreWebUi(distDir) {
    if (!distDir || !fs.existsSync(distDir)) {
        return { restored: false, reason: 'missing-dist' };
    }
    const indexPath = path.join(distDir, 'index.html');
    const backupPath = indexPath + '.fa-orig';
    if (fs.existsSync(backupPath)) {
        fs.copyFileSync(backupPath, indexPath);
        try { fs.unlinkSync(backupPath); } catch (e) {}
    } else if (fs.existsSync(indexPath)) {
        const cleanHtml = stripExistingBlock(fs.readFileSync(indexPath, 'utf8'));
        fs.writeFileSync(indexPath, cleanHtml, 'utf8');
    }
    for (const name of ['unsloth-rtl.js', 'unsloth-rtl-config.js']) {
        const fp = path.join(distDir, name);
        if (fs.existsSync(fp)) {
            try { fs.unlinkSync(fp); } catch (e) {}
        }
    }
    return { restored: true, indexPath: indexPath };
}

module.exports = {
    MARK_START: MARK_START,
    MARK_END: MARK_END,
    stripExistingBlock: stripExistingBlock,
    buildConfigJs: buildConfigJs,
    syncWebConfig: syncWebConfig,
    patchWebUi: patchWebUi,
    restoreWebUi: restoreWebUi
};
