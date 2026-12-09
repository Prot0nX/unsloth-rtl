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
