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
