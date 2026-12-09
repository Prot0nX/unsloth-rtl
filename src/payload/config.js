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
