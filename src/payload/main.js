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
