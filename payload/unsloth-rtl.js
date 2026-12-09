/* UNSLOTH_RTL_BUNDLE v1.0.0 */
(function () {
'use strict';
var __modules = {};
function __define(id, fn) { __modules[id] = { fn: fn, exports: null }; }
function __req(id) {
  var clean = id.replace(/^\.\//, "");
  var m = __modules[clean];
  if (!m) throw new Error("Unknown module: " + id);
  if (!m.exports) { var mod = { exports: {} }; m.fn(mod, mod.exports, __req); m.exports = mod.exports; }
  return m.exports;
}
__define("config", function (module, exports, require) {
'use strict';

var KEY = 'unsloth-rtl-settings';
var FONT_NAME = /^[A-Za-z0-9 -]{1,64}$/;

var DEFAULT_FONT_CHOICES = [
    'Vazirmatn', 'Estedad', 'Shabnam', 'Sahel', 'Mikhak', 'Samim', 'Parastoo', 'Tanha',
    'Vazirmatn FD', 'Vazir', 'Dana', 'Yekan Bakh', 'YekanBakh', 'B Yekan', 'IRANSansX'
];

var LIMITS = {
    lineHeight: [1.2, 2.6],
    textScale: [80, 140]
};

var ENUMS = {
    mode: ['smart', 'auto', 'force'],
    inputDir: ['auto', 'rtl', 'ltr'],
    fontVariable: ['auto', 'variable', 'static'],
    panelLang: ['fa', 'en'],
    accentMode: ['unsloth', 'blue', 'neutral']
};

var BASE_DEFAULTS = {
    rtl: true,
    mode: 'smart',
    lists: true,
    tables: true,
    reasoningRtl: true,
    inputDir: 'auto',
    mirror: false,
    font: true,
    fontName: 'Vazirmatn',
    fontVariable: 'auto',
    codeFont: true,
    monoFont: '',
    lineHeight: 1.85,
    textScale: 100,
    persianDigits: false,
    fixLetterSpacing: true,
    localizeUi: false,
    useNativeFaLocale: false,
    panelLang: 'fa',
    accentMode: 'unsloth',
    showFab: true,
    collapsed: false
};

var PRESETS = {
    standard: {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 1.85, textScale: 100,
        codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    },
    'full-fa': {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 1.85, textScale: 100,
        codeFont: true, persianDigits: true, fixLetterSpacing: true, localizeUi: true
    },
    reading: {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 2.1, textScale: 105,
        codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    },
    dev: {
        rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
        inputDir: 'auto', mirror: false, font: true, lineHeight: 1.75, textScale: 100,
        codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    }
};

function cleanSettings(raw, defaults) {
    var base = defaults || BASE_DEFAULTS;
    var s = {};
    Object.keys(BASE_DEFAULTS).forEach(function (k) {
        var d = base[k] !== undefined ? base[k] : BASE_DEFAULTS[k];
        var v = raw && raw[k];
        if (typeof v !== typeof d) {
            v = d;
        } else if (LIMITS[k]) {
            v = isFinite(v) ? Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v)) : d;
        } else if (ENUMS[k]) {
            if (ENUMS[k].indexOf(v) === -1) v = d;
        } else if (k === 'fontName') {
            if (!FONT_NAME.test(v)) v = d;
        } else if (k === 'monoFont') {
            if (v !== '' && !FONT_NAME.test(v)) v = d;
        }
        s[k] = v;
    });
    return s;
}

function buildDefaults(installCfg) {
    var cfg = installCfg && typeof installCfg === 'object' ? installCfg : {};
    var merged = {};
    Object.keys(BASE_DEFAULTS).forEach(function (k) { merged[k] = BASE_DEFAULTS[k]; });

    if (cfg.preset && PRESETS[cfg.preset]) {
        Object.keys(PRESETS[cfg.preset]).forEach(function (k) {
            merged[k] = PRESETS[cfg.preset][k];
        });
    }
    if (cfg.mode === 'full') merged.mirror = true;
    if (typeof cfg.font === 'string' && FONT_NAME.test(cfg.font)) merged.fontName = cfg.font;

    if (cfg.defaults && typeof cfg.defaults === 'object') {
        return cleanSettings(cfg.defaults, merged);
    }
    return cleanSettings(merged, BASE_DEFAULTS);
}

function getFontChoices(installCfg) {
    var list = [];
    var seen = {};
    var extra = installCfg && Array.isArray(installCfg.installedFonts) ? installCfg.installedFonts : [];
    extra.concat(DEFAULT_FONT_CHOICES).forEach(function (name) {
        if (typeof name !== 'string') return;
        var clean = name.trim();
        if (!FONT_NAME.test(clean) || seen[clean]) return;
        seen[clean] = true;
        list.push(clean);
    });
    return list;
}

function createStore(installCfg, storage) {
    var st = storage;
    if (!st) {
        try {
            if (typeof localStorage !== 'undefined') st = localStorage;
        } catch (e) {
            st = null;
        }
    }
    var defaults = buildDefaults(installCfg);
    var fontChoices = getFontChoices(installCfg);
    var version = (installCfg && typeof installCfg.version === 'string') ? installCfg.version : '1.0.0';

    function load() {
        try {
            var raw = st ? st.getItem(KEY) : null;
            return cleanSettings(JSON.parse(raw || '{}'), defaults);
        } catch (e) {
            return cleanSettings({}, defaults);
        }
    }

    var state = load();

    function save() {
        var diff = {};
        Object.keys(BASE_DEFAULTS).forEach(function (k) {
            if (state[k] !== defaults[k]) diff[k] = state[k];
        });
        try {
            if (!st) return;
            if (Object.keys(diff).length) st.setItem(KEY, JSON.stringify(diff));
            else st.removeItem(KEY);
        } catch (e) {}
    }

    function update(patch) {
        var prev = state;
        var next = {};
        Object.keys(state).forEach(function (k) {
            next[k] = (patch && k in patch) ? patch[k] : state[k];
        });
        state = cleanSettings(next, defaults);
        save();
        return { prev: prev, next: state };
    }

    function applyPreset(name) {
        var p = PRESETS[name];
        if (!p) return null;
        return update(p);
    }

    function reset() {
        var patch = cleanSettings({}, defaults);
        delete patch.collapsed;
        return update(patch);
    }

    function reload() {
        var prev = state;
        state = load();
        return { prev: prev, next: state };
    }

    return {
        KEY: KEY,
        defaults: defaults,
        fontChoices: fontChoices,
        version: version,
        get: function () { return state; },
        update: update,
        applyPreset: applyPreset,
        reset: reset,
        reload: reload
    };
}

module.exports = {
    KEY: KEY,
    FONT_NAME: FONT_NAME,
    DEFAULT_FONT_CHOICES: DEFAULT_FONT_CHOICES,
    LIMITS: LIMITS,
    ENUMS: ENUMS,
    BASE_DEFAULTS: BASE_DEFAULTS,
    PRESETS: PRESETS,
    cleanSettings: cleanSettings,
    buildDefaults: buildDefaults,
    getFontChoices: getFontChoices,
    createStore: createStore
};
});
__define("bidi", function (module, exports, require) {
'use strict';

function isRtlChar(c) {
    return (c >= 0x0590 && c <= 0x08FF) || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFF);
}

function isLatin(c) {
    return (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A);
}

function hasRtl(text) {
    if (!text) return false;
    for (var i = 0; i < text.length; i++) {
        if (isRtlChar(text.charCodeAt(i))) return true;
    }
    return false;
}

function firstStrong(text) {
    if (!text) return null;
    for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if (isRtlChar(c)) return 'rtl';
        if (isLatin(c)) return 'ltr';
    }
    return null;
}

// Strip leading filenames, URLs, list indices, checkboxes, and short JSON/YAML keys before direction check.
var LEADING_NOISE = /^(?:[\s\u200c\u200e\u200f]+|[\uD83C-\uDBFF][\uDC00-\uDFFF][\uFE0E\uFE0F]?|[\u2600-\u27BF][\uFE0E\uFE0F]?|\[[ xX]?\]|\d+[.)]|https?:\/\/\S+|[\w.~-]*[\/\\][\w.\/\\~-]*|"[A-Za-z0-9_.-]{1,32}"\s*:|[A-Za-z0-9_.-]{1,24}\s*:\s|[\w-]+(?:\.[\w-]+)*\.[A-Za-z][\w]{0,5}|[`'"()\[\]{}:;,.\-\u2013\u2014\u2022*#>|+]+)/;

function stripLeadingNoise(text) {
    for (var i = 0; i < 10; i++) {
        var next = text.replace(LEADING_NOISE, '');
        if (next === text) break;
        text = next;
    }
    return text;
}

function smartDir(text, mode) {
    if (!text) return null;
    if (mode === 'force') {
        return hasRtl(text) ? 'rtl' : (firstStrong(text) ? 'ltr' : null);
    }
    if (mode === 'auto') {
        return firstStrong(text);
    }
    if (!hasRtl(text)) return firstStrong(text) ? 'ltr' : null;
    if (firstStrong(text) === 'rtl' || firstStrong(stripLeadingNoise(text)) === 'rtl') return 'rtl';
    var r = 0;
    var l = 0;
    for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        if (isRtlChar(c)) r++;
        else if (isLatin(c)) l++;
    }
    return r >= l ? 'rtl' : 'ltr';
}

function proseText(el) {
    if (!el) return '';
    var out = '';
    var isLi = el.tagName === 'LI';
    for (var n = el.firstChild; n && out.length < 450; n = n.nextSibling) {
        if (n.nodeType === 3) {
            out += n.nodeValue || '';
        } else if (n.nodeType === 1) {
            var tag = n.tagName;
            if (tag === 'CODE' || tag === 'PRE' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'MATH') continue;
            if (n.classList && (n.classList.contains('katex') || n.classList.contains('katex-display'))) continue;
            if (isLi && (tag === 'UL' || tag === 'OL')) continue;
            out += proseText(n);
        }
    }
    return out;
}

function tableDir(table, mode) {
    if (!table || !table.querySelectorAll) return null;
    var cells = table.querySelectorAll('thead th, tr th, tr td');
    var r = 0;
    var l = 0;
    for (var i = 0; i < cells.length && i < 12; i++) {
        var d = smartDir(proseText(cells[i]), mode);
        if (d === 'rtl') r++;
        else if (d === 'ltr') l++;
    }
    if (r > l) return 'rtl';
    if (l > r) return 'ltr';
    return null;
}

module.exports = {
    isRtlChar: isRtlChar,
    isLatin: isLatin,
    hasRtl: hasRtl,
    firstStrong: firstStrong,
    stripLeadingNoise: stripLeadingNoise,
    smartDir: smartDir,
    proseText: proseText,
    tableDir: tableDir
};
});
__define("styles", function (module, exports, require) {
'use strict';

var FAM = 'unsloth-rtl-font';
var EDITOR = '[contenteditable="true"], [contenteditable=""], .ProseMirror, .composer-input, textarea, input';
var FONT_EXCLUDE = ':not(' + [
    'pre', 'pre *', 'code', 'code *', 'kbd', 'samp', '.font-mono', '.font-mono *',
    '[class*="katex"]', '[class*="katex"] *', 'mjx-container', 'mjx-container *',
    '.aui-math-block', '.aui-math-block *', '.aui-math-display', '.aui-math-display *',
    '.aui-reasoning-code-lines', '.aui-reasoning-code-lines *',
    '.cm-editor *', '.monaco-editor *', 'svg', 'svg *', 'i',
    '[data-icon]', '.lucide', '[class*="Hugeicons"]', '[class*="codicon"]'
].join(',') + ')';
var PROSE = 'p,li,dt,dd,td,th,blockquote,.aui-reasoning-prose-fragment';

var STATIC_WEIGHTS = [
    ['Thin', 100], ['ExtraLight', 200], ['Light', 300], ['Regular', 400],
    ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]
];

// Exclude Private Use Area (U+E000-F8FF) so icon glyphs are never overridden.
var UNICODE_RANGE = 'U+0000-DFFF,U+F900-FFFF,U+10000-EFFFF';

function fontCss(S) {
    var font = S.fontName;
    var mode = S.fontVariable || 'auto';
    var faces = [];

    if (mode === 'variable' || mode === 'auto') {
        faces.push(
            '@font-face{font-family:"' + FAM + '";font-weight:100 900;font-display:swap;' +
            'src:local("' + font + ' Variable"),local("' + font + '-Variable"),local("' + font + '");' +
            'unicode-range:' + UNICODE_RANGE + '}'
        );
    }
    if (mode === 'static' || mode === 'auto') {
        STATIC_WEIGHTS.forEach(function (w) {
            var full = w[0] === 'Regular' ? font : font + ' ' + w[0];
            var srcs = w[0] === 'Regular'
                ? 'local("' + font + ' Regular"),local("' + font + '"),local("' + font + '-Regular")'
                : 'local("' + full + '"),local("' + font + '-' + w[0] + '")';
            faces.push(
                '@font-face{font-family:"' + FAM + '";font-weight:' + w[1] + ';font-display:swap;' +
                'src:' + srcs + ';unicode-range:' + UNICODE_RANGE + '}'
            );
        });
    }

    var monoPrefix = S.monoFont ? '"' + S.monoFont + '",' : '';
    var sansStack = '"' + FAM + '","' + font + '","Hellix","Figtree Variable","Inter Variable",ui-sans-serif,system-ui,sans-serif';
    return faces.concat([
        ':root,html,body{--font-sans:' + sansStack + ';--font-sans-default:' + sansStack + ';--default-font-family:' + sansStack + ';--font-heading:' + sansStack + ';--custom-heading-font:' + sansStack + ';--custom-chat-font:' + sansStack + '}',
        'html body, html body *' + FONT_EXCLUDE + '{font-family:' + sansStack + '!important}',
        '.aui-root,.aui-assistant-message-content,.aui-user-message-content,.aui-reasoning-prose-fragment,.aui-composer-root,.composer-input{font-family:' + sansStack + '!important}',
        'pre,pre *,code,code *,kbd,samp,.font-mono,.font-mono *,.aui-reasoning-code-lines,.aui-reasoning-code-lines *{font-family:' +
            monoPrefix + '"JetBrains Mono",ui-monospace,"Cascadia Code",Consolas,' +
            (S.codeFont ? '"' + FAM + '","' + font + '",' : '') + 'monospace!important}'
    ]);
}

function rtlCss(S) {
    var inputSel = '.composer-input,.aui-composer-root textarea,.ProseMirror p,.ProseMirror li,[contenteditable="true"] p,textarea,input[type="text"],input[type="search"],input:not([type])';
    var inputRule;
    if (S.inputDir === 'rtl') {
        inputRule = inputSel + '{direction:rtl;text-align:right;unicode-bidi:plaintext}';
    } else if (S.inputDir === 'ltr') {
        inputRule = inputSel + '{direction:ltr;text-align:left;unicode-bidi:plaintext}';
    } else {
        inputRule = inputSel + '{unicode-bidi:plaintext;text-align:start}';
    }

    var rules = [
        'p,h1,h2,h3,h4,h5,h6,blockquote,td,th,dt,dd,summary,figcaption,label,caption,.aui-reasoning-prose-fragment{unicode-bidi:plaintext;text-align:start}',
        inputRule,
        'pre,pre *,.aui-reasoning-code-fragment,.aui-reasoning-code-lines{direction:ltr!important;text-align:left!important;unicode-bidi:isolate!important}',
        'code,code:not(pre code){direction:ltr;unicode-bidi:isolate}',
        '.katex,.katex-display,.aui-math-block,.aui-math-display,mjx-container{direction:ltr!important;unicode-bidi:isolate!important}',
        '.aui-tool-fallback-args,.aui-tool-fallback-result,.aui-tool-fallback-error{direction:ltr;unicode-bidi:isolate;text-align:left}',
        '[data-urtl-dir="1"]{unicode-bidi:isolate!important;text-align:start!important}',
        '[data-urtl-dir="1"][dir="rtl"]{direction:rtl!important;text-align:right!important}',
        '[data-urtl-dir="1"][dir="ltr"]{direction:ltr!important;text-align:left!important}',
        'ul[dir="rtl"],ol[dir="rtl"],[data-streamdown="unordered-list"][dir="rtl"],[data-streamdown="ordered-list"][dir="rtl"]{direction:rtl!important;text-align:right!important;padding-inline-start:1.6em!important;padding-inline-end:0!important;padding-right:1.6em!important;padding-left:0!important;list-style-position:outside!important}',
        'ul[dir="rtl"]>li,ol[dir="rtl"]>li,[data-streamdown="list-item"][dir="rtl"]{direction:rtl!important;text-align:right!important;unicode-bidi:isolate!important}',
        'ul[dir="rtl"]>li>p,ol[dir="rtl"]>li>p,[data-streamdown="list-item"][dir="rtl"]>p,li[dir="rtl"]>p{direction:rtl!important;text-align:right!important;unicode-bidi:normal!important}',
        'li[dir="rtl"] ul,li[dir="rtl"] ol{padding-right:1.5em!important;padding-left:0!important}',
        '.aui-user-message-content[dir="rtl"],.aui-assistant-message-content [data-urtl-dir="1"][dir="rtl"]{direction:rtl!important;text-align:right!important}',
        'ul:not([dir="rtl"])>li[dir="rtl"],ol:not([dir="rtl"])>li[dir="rtl"]{list-style-position:inside}',
        'blockquote[dir="rtl"]{border-inline-start:3px solid var(--border,rgba(127,127,127,.45))!important;border-left-width:0!important;border-right:3px solid var(--border,rgba(127,127,127,.45))!important;padding-inline-start:1em!important;padding-left:0!important;padding-right:1em!important}',
        '.aui-md-table[dir="rtl"] th,.aui-md-table[dir="rtl"] td,table[dir="rtl"] th,table[dir="rtl"] td{text-align:start}',
        ':is(' + PROSE + ')[dir="rtl"]{line-height:' + S.lineHeight + '}'
    ];

    if (S.textScale !== 100) {
        rules.push(
            ':is(' + PROSE + ')[dir="rtl"]:not(:is(' + PROSE + ')[dir="rtl"] *){font-size:' +
            (S.textScale / 100) + 'em!important}'
        );
    }
    if (S.fixLetterSpacing) {
        rules.push('[dir="rtl"],[data-urtl-dir="1"]{letter-spacing:0!important}');
        rules.push('[data-urtl-dir="1"][dir="rtl"]{font-style:normal}');
    }
    if (S.persianDigits) {
        rules.push(':is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dt,dd,.aui-reasoning-prose-fragment)[dir="rtl"]{font-feature-settings:"ss01" 1}');
    }
    return rules;
}

function panelCss(S) {
    var accent = 'var(--primary,#17b88b)';
    var accentFg = '#061812';
    if (S.accentMode === 'blue') {
        accent = '#2c84db';
        accentFg = '#ffffff';
    } else if (S.accentMode === 'neutral') {
        accent = 'var(--foreground,#e4e4e7)';
        accentFg = 'var(--background,#18181b)';
    }

    var align = S.panelLang === 'en' ? 'left' : 'right';
    return [
        '[data-urtl]{--urtl-accent:' + accent + ';--urtl-accent-fg:' + accentFg + ';--urtl-bg:var(--popover,#1b1d1e);--urtl-fg:var(--foreground,#f2f4f3);--urtl-border:var(--border,rgba(242,244,243,.14));--urtl-muted:rgba(127,127,127,.14)}',
        '[data-urtl], [data-urtl] *{box-sizing:border-box}',
        '[data-urtl="sidebar-btn"]{width:100%;height:34px;margin:0 0 4px 0;padding:0 10px;border-radius:10px;border:1px solid var(--urtl-border);background:transparent;color:var(--urtl-fg);font-family:"' + FAM + '",system-ui,sans-serif;font-size:12px;font-weight:500;letter-spacing:0;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;transition:background-color .14s,border-color .14s}',
        '[data-urtl="sidebar-btn"]:hover{background:var(--urtl-muted);border-color:var(--urtl-accent)}',
        '[data-urtl="sidebar-btn"] .urtl-fab-main{display:inline-flex;align-items:center;gap:7px;min-width:0}',
        '[data-urtl="sidebar-btn"] .urtl-fab-lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
        '[data-urtl="sidebar-btn"] .urtl-fab-state{font-size:10px;font-weight:600;padding:1px 6px;border-radius:6px;background:var(--urtl-muted);color:var(--urtl-fg);opacity:.85;letter-spacing:0}',
        '[data-collapsible="icon"] [data-urtl="sidebar-btn"],[data-urtl="sidebar-btn"][data-compact="1"]{width:34px;height:34px;padding:0;margin:0 auto 4px auto;justify-content:center;border-radius:999px}',
        '[data-collapsible="icon"] [data-urtl="sidebar-btn"] .urtl-fab-lbl,[data-collapsible="icon"] [data-urtl="sidebar-btn"] .urtl-fab-state,[data-urtl="sidebar-btn"][data-compact="1"] .urtl-fab-lbl,[data-urtl="sidebar-btn"][data-compact="1"] .urtl-fab-state{display:none}',
        '[data-urtl="fab"]{position:fixed;bottom:14px;right:16px;z-index:2147483645;display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 11px;border-radius:9px;border:1px solid var(--urtl-border);background:var(--urtl-bg);color:var(--urtl-fg);font-family:"' + FAM + '",system-ui,sans-serif;font-size:12px;font-weight:500;letter-spacing:0;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.28);transition:background-color .14s,border-color .14s,transform .14s}',
        '[data-urtl="fab"]:hover{border-color:var(--urtl-accent)}',
        '[data-urtl="fab"]:active{transform:translateY(1px)}',
        '[data-urtl="fab"] .urtl-fab-main{display:inline-flex;align-items:center;gap:7px}',
        '[data-urtl="fab"] .urtl-fab-state{display:none}',
        '[data-urtl="sidebar-btn"] .urtl-fab-dot,[data-urtl="fab"] .urtl-fab-dot{width:7px;height:7px;border-radius:50%;background:var(--urtl-accent);flex:none}',
        '[data-urtl="sidebar-btn"][data-rtl-off="1"] .urtl-fab-dot,[data-urtl="fab"][data-rtl-off="1"] .urtl-fab-dot{background:rgba(127,127,127,.6)}',
        '[data-urtl="float"]{position:fixed;top:52px;right:16px;width:332px;max-width:calc(100vw - 32px);max-height:calc(100vh - 76px);overflow-y:auto;z-index:2147483646;padding:14px;border-radius:14px;border:1px solid var(--urtl-border);background:var(--urtl-bg);color:var(--urtl-fg);box-shadow:0 16px 40px rgba(0,0,0,.42);font-family:"' + FAM + '",system-ui,sans-serif;font-size:12.5px;line-height:1.55;text-align:' + align + ';letter-spacing:0}',
        '[data-urtl="float"] .urtl-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-weight:600;padding-bottom:9px;border-bottom:1px solid var(--urtl-border);cursor:grab;user-select:none}',
        '[data-urtl="float"] .urtl-head[data-dragging="1"]{cursor:grabbing}',
        '[data-urtl="float"] .urtl-title-wrap{display:flex;align-items:center;gap:7px}',
        '[data-urtl="float"] .urtl-badge{font-size:10.5px;padding:1px 6px;border-radius:6px;border:1px solid var(--urtl-border);opacity:.78;font-variant-numeric:tabular-nums}',
        '[data-urtl="float"] .urtl-presets{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 6px}',
        '[data-urtl="float"] .urtl-chip{background:transparent;color:inherit;font:inherit;font-size:11.5px;padding:3px 9px;border-radius:7px;border:1px solid var(--urtl-border);cursor:pointer;transition:background-color .14s,border-color .14s}',
        '[data-urtl="float"] .urtl-chip:hover{background:var(--urtl-muted)}',
        '[data-urtl="float"] .urtl-chip[aria-pressed="true"]{background:var(--urtl-accent);color:var(--urtl-accent-fg);border-color:transparent;font-weight:600}',
        '[data-urtl="float"] .urtl-sec{margin-top:8px;border-top:1px solid var(--urtl-border);padding-top:6px}',
        '[data-urtl="float"] .urtl-sec-btn{display:flex;width:100%;align-items:center;justify-content:space-between;background:none;border:0;color:inherit;font:inherit;font-size:12px;font-weight:600;padding:4px 0;cursor:pointer;opacity:.9}',
        '[data-urtl="float"] .urtl-sec-btn:hover{opacity:1}',
        '[data-urtl="float"] .urtl-chev{transition:transform .14s;flex:none}',
        '[data-urtl="float"] .urtl-sec-btn[aria-expanded="true"] .urtl-chev{transform:rotate(180deg)}',
        '[data-urtl="float"] .urtl-sec-body[hidden]{display:none}',
        '[data-urtl="float"] .urtl-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;cursor:pointer}',
        '[data-urtl="float"] .urtl-row[data-off]{opacity:.45;pointer-events:none}',
        '[data-urtl="float"] .urtl-ctl{display:flex;align-items:center;gap:6px;direction:ltr}',
        '[data-urtl="float"] .urtl-sw{-webkit-appearance:none;appearance:none;flex:none;margin:0;width:32px;height:18px;border-radius:999px;background:rgba(127,127,127,.42);position:relative;cursor:pointer;transition:background-color .14s}',
        '[data-urtl="float"] .urtl-sw::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:transform .14s}',
        '[data-urtl="float"] .urtl-sw:checked{background:var(--urtl-accent)}',
        '[data-urtl="float"] .urtl-sw:checked::after{transform:translateX(14px)}',
        '[data-urtl="float"] .urtl-range{width:84px;margin:0;accent-color:var(--urtl-accent);cursor:pointer}',
        '[data-urtl="float"] .urtl-val{min-width:2.9em;opacity:.82;text-align:right;font-variant-numeric:tabular-nums}',
        '[data-urtl="float"] .urtl-text,[data-urtl="float"] .urtl-select,[data-urtl="float"] .urtl-btn{background:transparent;color:inherit;font:inherit;border:1px solid var(--urtl-border);border-radius:7px}',
        '[data-urtl="float"] .urtl-text{width:130px;padding:3px 7px;direction:ltr;text-align:left;unicode-bidi:normal}',
        '[data-urtl="float"] .urtl-select{padding:3px 7px;font-size:12px;cursor:pointer}',
        '[data-urtl="float"] .urtl-select option{background:#1b1d1e;color:#f2f4f3}',
        '[data-urtl="float"] .urtl-text[aria-invalid="true"]{border-color:#ef4444}',
        '[data-urtl="float"] .urtl-err{display:flex;align-items:center;gap:4px;font-size:11px;color:#ef4444;margin-top:4px}',
        '[data-urtl="float"] .urtl-err[hidden]{display:none}',
        '[data-urtl="float"] .urtl-btn{padding:4px 10px;cursor:pointer;transition:background-color .14s}',
        '[data-urtl="float"] .urtl-btn:hover{background:var(--urtl-muted)}',
        '[data-urtl="float"] .urtl-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:12px;padding-top:8px;border-top:1px solid var(--urtl-border)}',
        '[data-urtl="float"] .urtl-hint{opacity:.75;font-size:11px;direction:ltr}',
        '[data-urtl="float"] .urtl-x{display:inline-flex;align-items:center;justify-content:center;background:none;border:0;color:inherit;cursor:pointer;opacity:.75;padding:4px;border-radius:7px}',
        '[data-urtl="float"] .urtl-x:hover{opacity:1;background:var(--urtl-muted)}',
        '[data-urtl] :is(.urtl-sw,.urtl-range,.urtl-text,.urtl-select,.urtl-btn,.urtl-chip,.urtl-sec-btn,.urtl-x,[data-urtl="fab"],[data-urtl="sidebar-btn"]):focus-visible{outline:2px solid var(--urtl-accent);outline-offset:2px}',
        '[data-urtl="toast"]{position:fixed;bottom:56px;right:16px;z-index:2147483647;padding:7px 12px;border-radius:8px;border:1px solid var(--urtl-border);background:var(--urtl-bg);color:var(--urtl-fg);font-family:"' + FAM + '",system-ui,sans-serif;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none}',
        '@media (prefers-reduced-motion:reduce){[data-urtl] *{transition:none!important}}'
    ];
}

function buildCss(S) {
    var rules = [];
    if (S.font) rules = rules.concat(fontCss(S));
    if (S.rtl) rules = rules.concat(rtlCss(S));
    return rules.concat(panelCss(S)).join('\n');
}

function injectStyle(doc, cssText) {
    if (!doc || !doc.documentElement) return;
    var el = doc.getElementById('unsloth-fa-rtl-style');
    if (!el) {
        el = doc.createElement('style');
        el.id = 'unsloth-fa-rtl-style';
    }
    if (el.textContent !== cssText) el.textContent = cssText;
    var root = doc.documentElement;
    if (el.parentNode !== root || el.nextSibling) root.appendChild(el);
}

function removeStyle(doc) {
    if (!doc) return;
    var el = doc.getElementById('unsloth-fa-rtl-style');
    if (el && el.parentNode) el.parentNode.removeChild(el);
}

module.exports = {
    FAM: FAM,
    EDITOR: EDITOR,
    FONT_EXCLUDE: FONT_EXCLUDE,
    PROSE: PROSE,
    fontCss: fontCss,
    rtlCss: rtlCss,
    panelCss: panelCss,
    buildCss: buildCss,
    injectStyle: injectStyle,
    removeStyle: removeStyle
};
});
__define("dom", function (module, exports, require) {
'use strict';

var bidi = require('./bidi');
var styles = require('./styles');

var BLOCKS = 'p,li,[data-streamdown="list-item"],h1,h2,h3,h4,h5,h6,blockquote,td,th,dt,dd,summary,figcaption,caption,.aui-reasoning-prose-fragment,.aui-user-message-content';
var UI_LEAVES = 'div,span,a,button,label';
var ROWS = 'a,button,li,[role="button"],[role="link"],[role="menuitem"],[role="option"],[role="treeitem"],[role="listitem"]';
var SKIP = styles.EDITOR + ',pre,code,svg,.katex,mjx-container,.aui-math-block,.aui-math-display,.aui-reasoning-code-lines,[data-urtl]';
var NATIVE_DIR = '[dir]:not([data-urtl-dir])';
var INLINE_CHILD = /^(SPAN|A|B|I|STRONG|EM|SMALL|MARK|BDI|BR|SUB|SUP)$/;

var uiCache = new WeakMap();

function setDir(el, d) {
    if (el.getAttribute('dir') === d) return;
    el.setAttribute('dir', d);
    el.setAttribute('data-urtl-dir', '1');
}

function clearDir(el) {
    if (!el.hasAttribute('data-urtl-dir')) return;
    el.removeAttribute('dir');
    el.removeAttribute('data-urtl-dir');
}

function applyDir(el, d) {
    if (d) setDir(el, d);
    else clearDir(el);
}

function qsa(root, sel) {
    var out = Array.prototype.slice.call(root.querySelectorAll(sel));
    if (root.matches && root.matches(sel)) out.unshift(root);
    return out;
}

function nativeDirNear(el) {
    var a = el.closest(NATIVE_DIR);
    if (a && a !== document.documentElement && a !== document.body) return true;
    return !!el.querySelector(NATIVE_DIR);
}

function isTextLeaf(el) {
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c.firstElementChild || !INLINE_CHILD.test(c.tagName)) return false;
    }
    return true;
}

function fixBlocks(root, S) {
    var mode = (S && S.mode) || 'smart';
    var allowReasoning = !S || S.reasoningRtl !== false;
    qsa(root, BLOCKS).forEach(function (el) {
        if (el.closest(SKIP)) return;
        if (!allowReasoning && el.closest('.aui-reasoning-root, .aui-reasoning-prose-fragment')) {
            clearDir(el);
            return;
        }
        if (el.tagName === 'P' && el.parentElement && el.parentElement.tagName === 'LI' && el.parentElement.hasAttribute('data-urtl-dir')) {
            applyDir(el, el.parentElement.getAttribute('dir'));
            return;
        }
        var text = bidi.proseText(el);
        applyDir(el, bidi.hasRtl(text) ? bidi.smartDir(text, mode) : null);
    });
}

function fixLists(root, S) {
    var mode = (S && S.mode) || 'smart';
    if (S.lists) {
        qsa(root, 'ul,ol,[data-streamdown="unordered-list"],[data-streamdown="ordered-list"]').forEach(function (list) {
            if (list.closest(SKIP)) return;
            var r = 0;
            var l = 0;
            for (var i = 0; i < list.children.length && i < 20; i++) {
                var d = bidi.smartDir(bidi.proseText(list.children[i]), mode);
                if (d === 'rtl') r++;
                else if (d === 'ltr') l++;
            }
            var listDir = r > l ? 'rtl' : (l > r && list.hasAttribute('data-urtl-dir') ? 'ltr' : null);
            applyDir(list, listDir);
            if (listDir === 'rtl') {
                for (var j = 0; j < list.children.length; j++) {
                    var li = list.children[j];
                    if (li.tagName !== 'LI' && li.getAttribute('data-streamdown') !== 'list-item') continue;
                    if (!bidi.hasRtl(bidi.proseText(li))) continue;
                    setDir(li, 'rtl');
                    for (var k = 0; k < li.children.length; k++) {
                        if (li.children[k].tagName === 'P') setDir(li.children[k], 'rtl');
                    }
                }
            }
        });
    } else {
        qsa(root, 'ul[data-urtl-dir],ol[data-urtl-dir],[data-streamdown="unordered-list"][data-urtl-dir],[data-streamdown="ordered-list"][data-urtl-dir]').forEach(clearDir);
    }

    if (S.tables) {
        qsa(root, 'table,.aui-md-table').forEach(function (t) {
            if (t.closest(SKIP)) return;
            var d = bidi.tableDir(t, mode);
            applyDir(t, d === 'rtl' ? 'rtl' : (d === 'ltr' && t.hasAttribute('data-urtl-dir') ? 'ltr' : null));
        });
    } else {
        qsa(root, 'table[data-urtl-dir],.aui-md-table[data-urtl-dir]').forEach(clearDir);
    }
}

// Batched read-then-write prevents layout thrashing during token-by-token streaming.
function fixUi(root, S) {
    var mode = (S && S.mode) || 'smart';
    var writes = [];
    qsa(root, UI_LEAVES).forEach(function (el) {
        if (el.closest(SKIP) || el.closest(BLOCKS)) return;
        var text = (el.textContent || '').trim();
        var cached = uiCache.get(el);
        if (cached === text) return;

        if (text.length < 2 || !bidi.hasRtl(text) || !isTextLeaf(el) || nativeDirNear(el)) {
            writes.push({ el: el, dir: null, text: text });
            return;
        }
        var disp = typeof getComputedStyle === 'function' ? getComputedStyle(el).display : 'block';
        if (/flex|grid/.test(disp)) {
            writes.push({ el: el, dir: null, text: text });
            return;
        }
        writes.push({ el: el, dir: bidi.smartDir(text, mode), text: text });
    });

    for (var i = 0; i < writes.length; i++) {
        var w = writes[i];
        applyDir(w.el, w.dir);
        uiCache.set(w.el, w.text);
    }
}

function fix(root, S) {
    if (!S.rtl || !root || !root.querySelectorAll) return;
    fixBlocks(root, S);
    fixLists(root, S);
    fixUi(root, S);
}

function clearAll(root) {
    if (!root || !root.querySelectorAll) return;
    qsa(root, '[data-urtl-dir]').forEach(clearDir);
    uiCache = new WeakMap();
}

function observe(rootNode, onBatch) {
    var roots = new Set();
    var timer = null;
    var rafId = null;

    function flush() {
        timer = null;
        rafId = null;
        var snapshot = Array.prototype.slice.call(roots);
        roots.clear();
        onBatch(snapshot);
    }

    function schedule() {
        if (timer) return;
        timer = setTimeout(function () {
            if (typeof requestAnimationFrame === 'function') {
                rafId = requestAnimationFrame(flush);
            } else {
                flush();
            }
        }, 80);
    }

    function add(el) {
        if (!el || el.nodeType !== 1 || (el.closest && el.closest(styles.EDITOR + ',[data-urtl]'))) return;
        roots.add(el);
        if (el.closest) {
            var c = el.closest(BLOCKS + ',ul,ol,table,' + ROWS);
            if (c) roots.add(c);
            var li = el.closest('li,[data-streamdown="list-item"]');
            if (li) roots.add(li);
            var list = el.closest('ul,ol,[data-streamdown="unordered-list"],[data-streamdown="ordered-list"]');
            if (list) roots.add(list);
            var msg = el.closest('.aui-assistant-message-content,.aui-user-message-content,.aui-reasoning-root');
            if (msg) roots.add(msg);
        }
    }

    var obs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
            var m = muts[i];
            if (m.type === 'characterData') {
                add(m.target.parentElement);
            } else {
                var target = m.target;
                var hasElementAdded = false;
                for (var j = 0; j < m.addedNodes.length; j++) {
                    var node = m.addedNodes[j];
                    if (node.nodeType === 1) {
                        add(node);
                        hasElementAdded = true;
                    } else if (node.nodeType === 3) {
                        add(target);
                    }
                }
                if (!hasElementAdded && target && target.closest && target.closest(BLOCKS + ',' + ROWS)) {
                    add(target);
                }
            }
        }
        if (roots.size) schedule();
    });

    obs.observe(rootNode, { childList: true, subtree: true, characterData: true });
    return {
        disconnect: function () {
            if (timer) clearTimeout(timer);
            if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
            obs.disconnect();
        }
    };
}

module.exports = {
    BLOCKS: BLOCKS,
    UI_LEAVES: UI_LEAVES,
    ROWS: ROWS,
    SKIP: SKIP,
    setDir: setDir,
    clearDir: clearDir,
    applyDir: applyDir,
    qsa: qsa,
    fixBlocks: fixBlocks,
    fixLists: fixLists,
    fixUi: fixUi,
    fix: fix,
    clearAll: clearAll,
    observe: observe
};
});
__define("localize", function (module, exports, require) {
'use strict';

var STRINGS = {
    'New chat': '\u06af\u0641\u062a\u06af\u0648\u06cc \u062c\u062f\u06cc\u062f',
    'New Chat': '\u06af\u0641\u062a\u06af\u0648\u06cc \u062c\u062f\u06cc\u062f',
    'Chat': '\u06af\u0641\u062a\u06af\u0648',
    'Chats': '\u06af\u0641\u062a\u06af\u0648\u0647\u0627',
    'Models': '\u0645\u062f\u0644\u200c\u0647\u0627',
    'Model': '\u0645\u062f\u0644',
    'Datasets': '\u062f\u06cc\u062a\u0627\u0633\u062a\u200c\u0647\u0627',
    'Training': '\u0622\u0645\u0648\u0632\u0634',
    'Fine-tune': '\u0641\u0627\u06cc\u0646\u200c\u062a\u06cc\u0648\u0646',
    'Export': '\u062e\u0631\u0648\u062c\u06cc',
    'Settings': '\u062a\u0646\u0638\u06cc\u0645\u0627\u062a',
    'General': '\u0639\u0645\u0648\u0645\u06cc',
    'Appearance': '\u0638\u0627\u0647\u0631',
    'System': '\u0633\u06cc\u0633\u062a\u0645',
    'Dark': '\u062a\u0627\u0631\u06cc\u06a9',
    'Light': '\u0631\u0648\u0634\u0646',
    'Search': '\u062c\u0633\u062a\u062c\u0648',
    'Search chats': '\u062c\u0633\u062a\u062c\u0648 \u062f\u0631 \u06af\u0641\u062a\u06af\u0648\u0647\u0627',
    'Send': '\u0627\u0631\u0633\u0627\u0644',
    'Stop': '\u062a\u0648\u0642\u0641',
    'Cancel': '\u0644\u063a\u0648',
    'Save': '\u0630\u062e\u06cc\u0631\u0647',
    'Close': '\u0628\u0633\u062a\u0646',
    'Copy': '\u06a9\u067e\u06cc',
    'Copied': '\u06a9\u067e\u06cc \u0634\u062f',
    'Edit': '\u0648\u06cc\u0631\u0627\u06cc\u0634',
    'Delete': '\u062d\u0630\u0641',
    'Rename': '\u062a\u063a\u06cc\u06cc\u0631 \u0646\u0627\u0645',
    'Pin': '\u0633\u0646\u062c\u0627\u0642',
    'Unpin': '\u0628\u0631\u062f\u0627\u0634\u062a\u0646 \u0633\u0646\u062c\u0627\u0642',
    'Regenerate': '\u062a\u0648\u0644\u06cc\u062f \u0645\u062c\u062f\u062f',
    'Thinking': '\u062f\u0631 \u062d\u0627\u0644 \u062a\u0641\u06a9\u0631',
    'Reasoning': '\u0627\u0633\u062a\u062f\u0644\u0627\u0644',
    'Tools': '\u0627\u0628\u0632\u0627\u0631\u0647\u0627',
    'System prompt': '\u067e\u06cc\u0627\u0645 \u0633\u06cc\u0633\u062a\u0645',
    'Parameters': '\u067e\u0627\u0631\u0627\u0645\u062a\u0631\u0647\u0627',
    'Temperature': '\u062f\u0645\u0627',
    'Load model': '\u0628\u0627\u0631\u06af\u0630\u0627\u0631\u06cc \u0645\u062f\u0644',
    'Unload': '\u062a\u062e\u0644\u06cc\u0647',
    'Download': '\u062f\u0627\u0646\u0644\u0648\u062f',
    'Today': '\u0627\u0645\u0631\u0648\u0632',
    'Yesterday': '\u062f\u06cc\u0631\u0648\u0632'
};

var ATTR_KEYS = ['placeholder', 'aria-label', 'title'];

var originalTexts = new WeakMap();
var originalAttrs = new WeakMap();
var trackedNodes = new Set();
var trackedAttrs = new Set();

function translateExact(str) {
    if (typeof str !== 'string') return null;
    var trimmed = str.trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(STRINGS, trimmed)) {
        return str.replace(trimmed, STRINGS[trimmed]);
    }
    return null;
}

function shouldSkipElement(el) {
    if (!el || !el.closest) return true;
    return !!el.closest('pre,code,kbd,samp,[data-urtl],.aui-user-message-content,.aui-assistant-message-content');
}

function localizeTextNode(node) {
    var parent = node.parentElement;
    if (!parent || shouldSkipElement(parent)) return;
    var current = node.nodeValue || '';
    var translated = translateExact(current);
    if (!translated || translated === current) return;
    if (!originalTexts.has(node)) {
        originalTexts.set(node, current);
        trackedNodes.add(node);
    }
    node.nodeValue = translated;
}

function localizeElementAttrs(el) {
    if (!el || el.nodeType !== 1 || shouldSkipElement(el)) return;
    ATTR_KEYS.forEach(function (attr) {
        if (!el.hasAttribute(attr)) return;
        var current = el.getAttribute(attr);
        var translated = translateExact(current);
        if (!translated || translated === current) return;
        var map = originalAttrs.get(el);
        if (!map) {
            map = {};
            originalAttrs.set(el, map);
            trackedAttrs.add(el);
        }
        if (!(attr in map)) map[attr] = current;
        el.setAttribute(attr, translated);
    });
}

function apply(root) {
    if (!root || typeof document === 'undefined') return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    var cur = walker.currentNode;
    while (cur) {
        if (cur.nodeType === 1) {
            localizeElementAttrs(cur);
        } else if (cur.nodeType === 3) {
            localizeTextNode(cur);
        }
        cur = walker.nextNode();
    }
}

function restore() {
    trackedNodes.forEach(function (node) {
        var orig = originalTexts.get(node);
        if (typeof orig === 'string') node.nodeValue = orig;
        originalTexts.delete(node);
    });
    trackedNodes.clear();

    trackedAttrs.forEach(function (el) {
        var map = originalAttrs.get(el);
        if (map) {
            Object.keys(map).forEach(function (attr) {
                el.setAttribute(attr, map[attr]);
            });
        }
        originalAttrs.delete(el);
    });
    trackedAttrs.clear();
}

function syncNativeLocale(enabled) {
    try {
        if (typeof localStorage === 'undefined') return;
        var prevKey = 'unsloth-rtl-prev-locale';
        var cur = localStorage.getItem('unsloth_locale');
        if (enabled) {
            if (cur !== 'fa') {
                if (cur !== null) localStorage.setItem(prevKey, cur);
                localStorage.setItem('unsloth_locale', 'fa');
            }
        } else {
            var prev = localStorage.getItem(prevKey);
            if (cur === 'fa' && prev !== null) {
                localStorage.setItem('unsloth_locale', prev);
                localStorage.removeItem(prevKey);
            }
        }
    } catch (e) {}
}

module.exports = {
    STRINGS: STRINGS,
    translateExact: translateExact,
    apply: apply,
    restore: restore,
    syncNativeLocale: syncNativeLocale
};
});
__define("panel", function (module, exports, require) {
'use strict';

var config = require('./config');

var PANEL_ID = 'unsloth-rtl-panel';
var FAB_ID = 'unsloth-rtl-fab';
var TOAST_ID = 'unsloth-rtl-toast';

var LABELS = {
    fa: {
        title: '\u0641\u0627\u0631\u0633\u06cc\u200c\u0633\u0627\u0632 Unsloth',
        fab: '\u0641\u0627\u0631\u0633\u06cc RTL',
        presets: {
            standard: '\u0627\u0633\u062a\u0627\u0646\u062f\u0627\u0631\u062f',
            'full-fa': '\u0641\u0627\u0631\u0633\u06cc \u06a9\u0627\u0645\u0644',
            reading: '\u0645\u0637\u0627\u0644\u0639\u0647',
            dev: '\u062a\u0648\u0633\u0639\u0647\u200c\u062f\u0647\u0646\u062f\u0647'
        },
        secTypo: '\u062a\u0627\u06cc\u067e\u0648\u06af\u0631\u0627\u0641\u06cc \u0648 \u0641\u0648\u0646\u062a',
        secDir: '\u062c\u0647\u062a\u200c\u062f\u0647\u06cc \u0648 \u0686\u062a Unsloth',
        secUi: '\u0631\u0627\u0628\u0637 \u06a9\u0627\u0631\u0628\u0631\u06cc \u0648 \u067e\u0646\u0644',
        rtl: '\u0631\u0627\u0633\u062a\u200c\u0686\u06cc\u0646 \u0647\u0648\u0634\u0645\u0646\u062f (RTL)',
        font: '\u0641\u0648\u0646\u062a \u0641\u0627\u0631\u0633\u06cc \u0633\u0641\u0627\u0631\u0634\u06cc',
        fontName: '\u0646\u0627\u0645 \u0641\u0648\u0646\u062a',
        monoFont: '\u0641\u0648\u0646\u062a \u06a9\u062f',
        fontVar: '\u0646\u0648\u0639 \u0641\u0648\u0646\u062a',
        lineHeight: '\u0641\u0627\u0635\u0644\u0647 \u062e\u0637\u0648\u0637',
        textScale: '\u0627\u0646\u062f\u0627\u0632\u0647 \u0645\u062a\u0646',
        codeFont: '\u0641\u0648\u0646\u062a \u0641\u0627\u0631\u0633\u06cc \u062f\u0627\u062e\u0644 \u06a9\u062f',
        persianDigits: '\u0627\u0639\u062f\u0627\u062f \u0641\u0627\u0631\u0633\u06cc (ss01)',
        fixTracking: '\u0627\u0635\u0644\u0627\u062d \u0627\u062a\u0635\u0627\u0644 \u062d\u0631\u0648\u0641 \u062a\u06cc\u062a\u0631\u0647\u0627',
        mode: '\u062d\u0627\u0644\u062a \u062a\u0634\u062e\u06cc\u0635',
        inputDir: '\u062c\u0647\u062a \u06a9\u0627\u062f\u0631 \u067e\u06cc\u0627\u0645',
        lists: '\u0641\u0647\u0631\u0633\u062a\u200c\u0647\u0627\u06cc RTL',
        tables: '\u062c\u062f\u0648\u0644\u200c\u0647\u0627\u06cc RTL',
        reasoningRtl: '\u0628\u062e\u0634 \u062a\u0641\u06a9\u0631 \u0645\u062f\u0644 RTL',
        localizeUi: '\u062a\u0631\u062c\u0645\u0647 \u0631\u0627\u0628\u0637 \u06a9\u0627\u0631\u0628\u0631\u06cc',
        showFab: '\u062f\u06a9\u0645\u0647 \u0634\u0646\u0627\u0648\u0631 \u0633\u0631\u06cc\u0639',
        panelLang: '\u0632\u0628\u0627\u0646 \u067e\u0646\u0644',
        accent: '\u0631\u0646\u06af \u062a\u0627\u06a9\u06cc\u062f\u06cc',
        reset: '\u0628\u0627\u0632\u0646\u0634\u0627\u0646\u06cc',
        fontErr: '\u0641\u0642\u0637 \u062d\u0631\u0648\u0641 \u0627\u0646\u06af\u0644\u06cc\u0633\u06cc\u060c \u0639\u062f\u062f \u0648 \u062e\u0637 \u062a\u06cc\u0631\u0647',
        toggledOn: 'RTL \u0641\u0639\u0627\u0644 \u0634\u062f',
        toggledOff: 'RTL \u063a\u06cc\u0631\u0641\u0639\u0627\u0644 \u0634\u062f'
    },
    en: {
        title: 'Unsloth RTL',
        fab: 'Persian RTL',
        presets: {
            standard: 'Standard',
            'full-fa': 'Full Persian',
            reading: 'Reading',
            dev: 'Dev'
        },
        secTypo: 'Typography & Font',
        secDir: 'Direction & Unsloth Chat',
        secUi: 'UI & Panel',
        rtl: 'Smart RTL direction',
        font: 'Custom Persian font',
        fontName: 'Font family',
        monoFont: 'Code font',
        fontVar: 'Font type',
        lineHeight: 'Line height',
        textScale: 'Persian scale',
        codeFont: 'Persian in code blocks',
        persianDigits: 'Persian digits (ss01)',
        fixTracking: 'Fix heading tracking',
        mode: 'Detection mode',
        inputDir: 'Composer direction',
        lists: 'RTL lists',
        tables: 'RTL tables',
        reasoningRtl: 'RTL reasoning blocks',
        localizeUi: 'Localize UI chrome',
        showFab: 'Quick toggle button',
        panelLang: 'Panel language',
        accent: 'Accent color',
        reset: 'Reset',
        fontErr: 'Use A-Z, 0-9, spaces, or hyphen only',
        toggledOn: 'RTL enabled',
        toggledOff: 'RTL disabled'
    }
};

function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
        Object.keys(attrs).forEach(function (k) {
            if (k === 'className') node.className = attrs[k];
            else if (k === 'textContent') node.textContent = attrs[k];
            else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, String(attrs[k]));
        });
    }
    if (children) {
        children.forEach(function (c) {
            if (c) node.appendChild(c);
        });
    }
    return node;
}

function createController(store, onChange) {
    var toastTimer = null;
    var openSections = { typo: true, dir: true, ui: false };

    function L() {
        var lang = store.get().panelLang === 'en' ? 'en' : 'fa';
        return LABELS[lang];
    }

    function showToast(msg) {
        if (typeof document === 'undefined' || !document.body) return;
        var t = document.getElementById(TOAST_ID);
        if (!t) {
            t = el('div', { id: TOAST_ID, 'data-urtl': 'toast', role: 'status', 'aria-live': 'polite' });
            document.body.appendChild(t);
        }
        t.textContent = msg;
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            if (t && t.parentNode) t.parentNode.removeChild(t);
        }, 1800);
    }

    function findVisibleSidebarFooter() {
        if (typeof document === 'undefined') return null;
        var list = document.querySelectorAll('[data-slot="sidebar-footer"], [data-sidebar="footer"]');
        for (var i = 0; i < list.length; i++) {
            var candidate = list[i];
            if (!candidate || typeof candidate.getBoundingClientRect !== 'function') continue;
            var rect = candidate.getBoundingClientRect();
            if (rect.width >= 28 && rect.height > 0) {
                return { el: candidate, rect: rect };
            }
        }
        return null;
    }

    function syncFab() {
        if (typeof document === 'undefined' || !document.body) return;
        var S = store.get();
        var existing = document.getElementById(FAB_ID);
        if (!S.showFab) {
            if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
            return;
        }
        if (!existing) {
            existing = el('button', {
                id: FAB_ID,
                type: 'button',
                'data-urtl': 'fab',
                title: 'Unsloth RTL (Ctrl+Alt+Shift+S)'
            }, [
                el('span', { className: 'urtl-fab-main' }, [
                    el('span', { className: 'urtl-fab-dot', 'aria-hidden': 'true' }),
                    el('span', { className: 'urtl-fab-lbl' })
                ]),
                el('span', { className: 'urtl-fab-state' })
            ]);
            existing.addEventListener('click', function () {
                togglePanel();
            });
        }

        var footerInfo = findVisibleSidebarFooter();
        if (footerInfo) {
            var footer = footerInfo.el;
            existing.setAttribute('data-urtl', 'sidebar-btn');
            existing.setAttribute('dir', S.panelLang === 'en' ? 'ltr' : 'rtl');
            if (footerInfo.rect.width < 110) existing.setAttribute('data-compact', '1');
            else existing.removeAttribute('data-compact');

            var menu = footer.querySelector('[data-slot="sidebar-menu"], [data-sidebar="menu"]');
            if (menu && menu.parentNode === footer) {
                if (existing.parentNode !== footer || existing.nextElementSibling !== menu) {
                    footer.insertBefore(existing, menu);
                }
            } else if (existing.parentNode !== footer) {
                footer.insertBefore(existing, footer.firstChild);
            }
        } else {
            existing.setAttribute('data-urtl', 'fab');
            existing.removeAttribute('data-compact');
            if (existing.parentNode !== document.body) {
                document.body.appendChild(existing);
            }
        }

        existing.setAttribute('data-rtl-off', S.rtl ? '0' : '1');
        var lbl = existing.querySelector('.urtl-fab-lbl');
        if (lbl) lbl.textContent = L().fab;
        var st = existing.querySelector('.urtl-fab-state');
        if (st) st.textContent = S.rtl ? 'RTL' : 'OFF';
    }

    function makeSwitchRow(labelText, key, disabled) {
        var S = store.get();
        var inp = el('input', { type: 'checkbox', className: 'urtl-sw' });
        inp.checked = !!S[key];
        inp.addEventListener('change', function () {
            var patch = {};
            patch[key] = inp.checked;
            onChange(patch);
            renderPanel();
        });
        return el('label', { className: 'urtl-row', 'data-off': disabled ? '1' : null }, [
            el('span', { textContent: labelText }),
            el('span', { className: 'urtl-ctl' }, [inp])
        ]);
    }

    function makeSelectRow(labelText, key, options) {
        var S = store.get();
        var sel = el('select', { className: 'urtl-select' });
        options.forEach(function (opt) {
            var o = el('option', { value: opt[0], textContent: opt[1] });
            if (S[key] === opt[0]) o.selected = true;
            sel.appendChild(o);
        });
        sel.addEventListener('change', function () {
            var patch = {};
            patch[key] = sel.value;
            onChange(patch);
            renderPanel();
        });
        return el('label', { className: 'urtl-row' }, [
            el('span', { textContent: labelText }),
            el('span', { className: 'urtl-ctl' }, [sel])
        ]);
    }

    function makeRangeRow(labelText, key, min, max, step, fmt) {
        var S = store.get();
        var valSpan = el('span', { className: 'urtl-val', textContent: fmt(S[key]) });
        var rng = el('input', { type: 'range', className: 'urtl-range', min: min, max: max, step: step });
        rng.value = String(S[key]);
        rng.addEventListener('input', function () {
            var num = Number(rng.value);
            valSpan.textContent = fmt(num);
            var patch = {};
            patch[key] = num;
            onChange(patch);
        });
        return el('label', { className: 'urtl-row' }, [
            el('span', { textContent: labelText }),
            el('span', { className: 'urtl-ctl' }, [valSpan, rng])
        ]);
    }

    function makeTextRow(labelText, key, allowEmpty) {
        var S = store.get();
        var errId = 'urtl-err-' + key;
        var inp = el('input', { type: 'text', className: 'urtl-text', spellcheck: 'false', autocomplete: 'off' });
        inp.value = S[key] || '';
        var err = el('div', { id: errId, className: 'urtl-err', role: 'alert', hidden: '' }, [
            el('span', { textContent: L().fontErr })
        ]);
        inp.addEventListener('input', function () {
            var v = inp.value.trim();
            var valid = (allowEmpty && v === '') || config.FONT_NAME.test(v);
            if (!valid) {
                inp.setAttribute('aria-invalid', 'true');
                inp.setAttribute('aria-describedby', errId);
                err.removeAttribute('hidden');
                return;
            }
            inp.removeAttribute('aria-invalid');
            inp.removeAttribute('aria-describedby');
            err.setAttribute('hidden', '');
            var patch = {};
            patch[key] = v;
            onChange(patch);
        });
        return el('div', {}, [
            el('label', { className: 'urtl-row' }, [
                el('span', { textContent: labelText }),
                el('span', { className: 'urtl-ctl' }, [inp])
            ]),
            err
        ]);
    }

    function makeSection(secKey, titleText, rows) {
        var isOpen = !!openSections[secKey];
        var body = el('div', { className: 'urtl-sec-body', hidden: isOpen ? null : '' }, rows);
        var chev = el('span', { className: 'urtl-chev', textContent: 'v', 'aria-hidden': 'true' });
        var btn = el('button', {
            type: 'button',
            className: 'urtl-sec-btn',
            'aria-expanded': isOpen ? 'true' : 'false'
        }, [
            el('span', { textContent: titleText }),
            chev
        ]);
        btn.addEventListener('click', function () {
            openSections[secKey] = !openSections[secKey];
            var next = !!openSections[secKey];
            btn.setAttribute('aria-expanded', next ? 'true' : 'false');
            if (next) body.removeAttribute('hidden');
            else body.setAttribute('hidden', '');
        });
        return el('div', { className: 'urtl-sec' }, [btn, body]);
    }

    function bindDrag(head, box) {
        var dragging = false;
        var sx = 0, sy = 0, bx = 0, by = 0;
        head.addEventListener('mousedown', function (ev) {
            if (ev.target && ev.target.closest('button')) return;
            dragging = true;
            head.setAttribute('data-dragging', '1');
            var rect = box.getBoundingClientRect();
            sx = ev.clientX;
            sy = ev.clientY;
            bx = rect.left;
            by = rect.top;
            ev.preventDefault();
        });
        document.addEventListener('mousemove', function (ev) {
            if (!dragging) return;
            var nx = Math.max(8, Math.min(window.innerWidth - box.offsetWidth - 8, bx + (ev.clientX - sx)));
            var ny = Math.max(8, Math.min(window.innerHeight - 60, by + (ev.clientY - sy)));
            box.style.left = nx + 'px';
            box.style.top = ny + 'px';
            box.style.right = 'auto';
        });
        document.addEventListener('mouseup', function () {
            if (!dragging) return;
            dragging = false;
            head.removeAttribute('data-dragging');
        });
    }

    function renderPanel() {
        if (typeof document === 'undefined') return;
        var box = document.getElementById(PANEL_ID);
        if (!box) return;
        var S = store.get();
        var t = L();
        box.setAttribute('dir', S.panelLang === 'en' ? 'ltr' : 'rtl');
        box.innerHTML = '';

        var closeBtn = el('button', { type: 'button', className: 'urtl-x', 'aria-label': 'Close', textContent: 'x' });
        closeBtn.addEventListener('click', closePanel);
        var head = el('div', { className: 'urtl-head' }, [
            el('div', { className: 'urtl-title-wrap' }, [
                el('span', { textContent: t.title }),
                el('span', { className: 'urtl-badge', textContent: 'v' + store.version })
            ]),
            closeBtn
        ]);
        bindDrag(head, box);
        box.appendChild(head);

        var presetRow = el('div', { className: 'urtl-presets' });
        Object.keys(t.presets).forEach(function (pk) {
            var p = config.PRESETS[pk];
            var active = S.rtl === p.rtl && S.lineHeight === p.lineHeight && S.persianDigits === p.persianDigits && S.localizeUi === p.localizeUi;
            var chip = el('button', {
                type: 'button',
                className: 'urtl-chip',
                'aria-pressed': active ? 'true' : 'false',
                textContent: t.presets[pk]
            });
            chip.addEventListener('click', function () {
                onChange(p);
                renderPanel();
            });
            presetRow.appendChild(chip);
        });
        box.appendChild(presetRow);

        box.appendChild(makeSwitchRow(t.rtl, 'rtl', false));
        box.appendChild(makeSwitchRow(t.font, 'font', false));

        box.appendChild(makeSection('typo', t.secTypo, [
            makeTextRow(t.fontName, 'fontName', false),
            makeTextRow(t.monoFont, 'monoFont', true),
            makeSelectRow(t.fontVar, 'fontVariable', [['auto', 'Auto'], ['variable', 'Variable'], ['static', 'Static']]),
            makeRangeRow(t.lineHeight, 'lineHeight', 1.2, 2.6, 0.05, function (v) { return Number(v).toFixed(2); }),
            makeRangeRow(t.textScale, 'textScale', 80, 140, 5, function (v) { return Math.round(v) + '%'; }),
            makeSwitchRow(t.codeFont, 'codeFont', !S.font),
            makeSwitchRow(t.persianDigits, 'persianDigits', false),
            makeSwitchRow(t.fixTracking, 'fixLetterSpacing', !S.rtl)
        ]));

        box.appendChild(makeSection('dir', t.secDir, [
            makeSelectRow(t.mode, 'mode', [['smart', 'Smart'], ['auto', 'Auto'], ['force', 'Force RTL']]),
            makeSelectRow(t.inputDir, 'inputDir', [['auto', 'Auto'], ['rtl', 'RTL'], ['ltr', 'LTR']]),
            makeSwitchRow(t.lists, 'lists', !S.rtl),
            makeSwitchRow(t.tables, 'tables', !S.rtl),
            makeSwitchRow(t.reasoningRtl, 'reasoningRtl', !S.rtl)
        ]));

        box.appendChild(makeSection('ui', t.secUi, [
            makeSwitchRow(t.localizeUi, 'localizeUi', false),
            makeSwitchRow(t.showFab, 'showFab', false),
            makeSelectRow(t.panelLang, 'panelLang', [['fa', '\u0641\u0627\u0631\u0633\u06cc'], ['en', 'English']]),
            makeSelectRow(t.accent, 'accentMode', [['unsloth', 'Unsloth'], ['blue', 'Blue'], ['neutral', 'Neutral']])
        ]));

        var resetBtn = el('button', { type: 'button', className: 'urtl-btn', textContent: t.reset });
        resetBtn.addEventListener('click', function () {
            store.reset();
            onChange(store.get());
            renderPanel();
        });
        box.appendChild(el('div', { className: 'urtl-foot' }, [
            resetBtn,
            el('span', { className: 'urtl-hint', textContent: 'Ctrl+Alt+Shift+S' })
        ]));
    }

    function openPanel() {
        if (typeof document === 'undefined' || !document.body) return;
        var box = document.getElementById(PANEL_ID);
        if (!box) {
            box = el('aside', {
                id: PANEL_ID,
                'data-urtl': 'float',
                role: 'dialog',
                'aria-label': L().title
            });
            document.body.appendChild(box);
        }
        renderPanel();
        var btn = document.getElementById(FAB_ID);
        if (btn && btn.getAttribute('data-urtl') === 'sidebar-btn' && typeof btn.getBoundingClientRect === 'function') {
            var footer = btn.closest('[data-slot="sidebar-footer"], [data-sidebar="footer"]');
            var anchor = (footer && typeof footer.getBoundingClientRect === 'function') ? footer.getBoundingClientRect() : btn.getBoundingClientRect();
            var panelW = box.offsetWidth || 332;
            var leftPos = Math.min(window.innerWidth - panelW - 12, Math.max(12, Math.round(anchor.right + 12)));
            box.style.left = leftPos + 'px';
            box.style.right = 'auto';
            box.style.top = 'auto';
            box.style.bottom = '16px';
        }
    }

    function closePanel() {
        if (typeof document === 'undefined') return;
        var box = document.getElementById(PANEL_ID);
        if (box && box.parentNode) box.parentNode.removeChild(box);
    }

    function togglePanel() {
        if (typeof document !== 'undefined' && document.getElementById(PANEL_ID)) closePanel();
        else openPanel();
    }

    function dispose() {
        closePanel();
        if (typeof document !== 'undefined') {
            var fab = document.getElementById(FAB_ID);
            if (fab && fab.parentNode) fab.parentNode.removeChild(fab);
            var toast = document.getElementById(TOAST_ID);
            if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
        }
        if (toastTimer) clearTimeout(toastTimer);
    }

    return {
        syncFab: syncFab,
        renderPanel: renderPanel,
        openPanel: openPanel,
        closePanel: closePanel,
        togglePanel: togglePanel,
        showToast: showToast,
        labels: L,
        dispose: dispose
    };
}

module.exports = {
    PANEL_ID: PANEL_ID,
    FAB_ID: FAB_ID,
    LABELS: LABELS,
    createController: createController
};
});
__define("diagnostics", function (module, exports, require) {
'use strict';

function collect(store) {
    var doc = typeof document !== 'undefined' ? document : null;
    var root = doc ? doc.documentElement : null;
    var dirCount = doc ? doc.querySelectorAll('[data-urtl-dir]').length : 0;
    var reasoningCount = doc ? doc.querySelectorAll('.aui-reasoning-prose-fragment[data-urtl-dir]').length : 0;
    var styleEl = doc ? doc.getElementById('unsloth-fa-rtl-style') : null;
    return {
        version: store.version,
        href: typeof location !== 'undefined' ? location.href : '',
        readyState: doc ? doc.readyState : 'unknown',
        htmlLang: root ? root.getAttribute('lang') : null,
        styleInjected: !!styleEl,
        rtlBlocksCount: dirCount,
        reasoningRtlCount: reasoningCount,
        settings: store.get()
    };
}

module.exports = {
    collect: collect
};
});
__define("main", function (module, exports, require) {
'use strict';

var config = require('./config');
var styles = require('./styles');
var dom = require('./dom');
var localize = require('./localize');
var panel = require('./panel');
var diagnostics = require('./diagnostics');

function boot() {
    if (typeof document === 'undefined' || !document.documentElement) return null;

    var runtimeVersion = (typeof globalThis !== 'undefined' && globalThis.__unslothRtlNextVersion) || '1.0.0';
    var runtimeHash = (typeof globalThis !== 'undefined' && globalThis.__unslothRtlNextHash) || 'local';
    var installCfg = (typeof globalThis !== 'undefined' && globalThis.__unslothRtlInitialConfig) || {};
    if (!installCfg.version) installCfg.version = runtimeVersion;

    if (typeof globalThis !== 'undefined' && globalThis.__unslothRtl) {
        if (globalThis.__unslothRtl.hash === runtimeHash && document.getElementById('unsloth-fa-rtl-style')) {
            if (installCfg.defaults && typeof globalThis.__unslothRtl.applyPrefs === 'function') {
                globalThis.__unslothRtl.applyPrefs(installCfg.defaults);
            }
            return globalThis.__unslothRtl;
        }
        try {
            if (typeof globalThis.__unslothRtl.dispose === 'function') globalThis.__unslothRtl.dispose();
        } catch (e) {}
    }

    var store = config.createStore(installCfg);
    if (installCfg.defaults) {
        store.update(installCfg.defaults);
    }

    var uiCtrl = null;
    var observer = null;
    var keyHandler = null;
    var resizeHandler = null;
    var disposed = false;

    function applyAll(patch) {
        if (disposed) return store.get();
        if (patch && typeof patch === 'object') {
            store.update(patch);
        }
        var S = store.get();
        styles.injectStyle(document, styles.buildCss(S));
        if (S.rtl && document.body) {
            dom.fix(document.body, S);
        } else if (document.body) {
            dom.clearAll(document.body);
        }
        if (S.localizeUi && document.body) {
            localize.apply(document.body);
        } else {
            localize.restore();
        }
        if (S.useNativeFaLocale !== undefined) {
            localize.syncNativeLocale(!!S.useNativeFaLocale);
        }
        if (uiCtrl) {
            uiCtrl.syncFab();
            uiCtrl.renderPanel();
        }
        return S;
    }

    uiCtrl = panel.createController(store, function (patch) {
        applyAll(patch);
    });

    function startDom() {
        if (disposed || !document.body) return;
        applyAll();
        if (!observer && typeof MutationObserver !== 'undefined') {
            observer = dom.observe(document.body, function (roots) {
                if (disposed) return;
                var S = store.get();
                roots.forEach(function (r) {
                    if (S.rtl) dom.fix(r, S);
                    if (S.localizeUi) localize.apply(r);
                });
                if (uiCtrl) uiCtrl.syncFab();
            });
        }
        if (!resizeHandler && typeof window !== 'undefined') {
            resizeHandler = function () {
                if (!disposed && uiCtrl) uiCtrl.syncFab();
            };
            window.addEventListener('resize', resizeHandler);
        }
    }

    keyHandler = function (ev) {
        if (disposed) return;
        if (ev.key === 'Escape') {
            uiCtrl.closePanel();
            return;
        }
        if (!(ev.ctrlKey && ev.altKey && ev.shiftKey)) return;
        var k = String(ev.key || '').toUpperCase();
        if (k === 'S') {
            ev.preventDefault();
            uiCtrl.togglePanel();
        } else if (k === 'R') {
            ev.preventDefault();
            var next = !store.get().rtl;
            applyAll({ rtl: next });
            uiCtrl.showToast(next ? uiCtrl.labels().toggledOn : uiCtrl.labels().toggledOff);
        } else if (k === 'D') {
            ev.preventDefault();
            var report = JSON.stringify(diagnostics.collect(store), null, 2);
            if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(report).catch(function () {});
            }
            uiCtrl.showToast('Diagnostics copied');
        }
    };

    document.addEventListener('keydown', keyHandler);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startDom, { once: true });
    } else {
        startDom();
    }

    var api = {
        version: runtimeVersion,
        hash: runtimeHash,
        getSettings: function () { return store.get(); },
        applyPrefs: function (next) { return applyAll(next); },
        openPanel: function () { uiCtrl.openPanel(); },
        closePanel: function () { uiCtrl.closePanel(); },
        togglePanel: function () { uiCtrl.togglePanel(); },
        toggleRtl: function () { return applyAll({ rtl: !store.get().rtl }); },
        getDiagnostics: function () { return diagnostics.collect(store); },
        dispose: function () {
            disposed = true;
            if (observer) observer.disconnect();
            if (keyHandler) document.removeEventListener('keydown', keyHandler);
            if (resizeHandler && typeof window !== 'undefined') window.removeEventListener('resize', resizeHandler);
            uiCtrl.dispose();
            localize.restore();
            if (document.body) dom.clearAll(document.body);
            styles.removeStyle(document);
            if (typeof globalThis !== 'undefined' && globalThis.__unslothRtl === api) {
                delete globalThis.__unslothRtl;
            }
        }
    };

    if (typeof globalThis !== 'undefined') {
        globalThis.__unslothRtl = api;
    }
    return api;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    boot();
}

module.exports = {
    boot: boot
};
});
__req("main");
})();
