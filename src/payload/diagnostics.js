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
