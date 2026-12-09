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
