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
