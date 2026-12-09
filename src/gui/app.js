(function () {
  'use strict';

  var TOKEN = (document.querySelector('meta[name="urtl-token"]') || {}).content || '';
  var FONT_NAME_RE = /^[A-Za-z0-9 -]{1,64}$/;

  var PRESETS = {
    standard: {
      rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
      inputDir: 'auto', font: true, lineHeight: 1.85, textScale: 100,
      codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    },
    'full-fa': {
      rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
      inputDir: 'auto', font: true, lineHeight: 1.85, textScale: 100,
      codeFont: true, persianDigits: true, fixLetterSpacing: true, localizeUi: true
    },
    reading: {
      rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
      inputDir: 'auto', font: true, lineHeight: 2.1, textScale: 105,
      codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    },
    dev: {
      rtl: true, mode: 'smart', lists: true, tables: true, reasoningRtl: true,
      inputDir: 'auto', font: true, lineHeight: 1.75, textScale: 100,
      codeFont: true, persianDigits: false, fixLetterSpacing: true, localizeUi: false
    }
  };

  var I18N = {
    fa: {
      subtitle: 'راست‌چین هوشمند و تایپوگرافی فارسی برای Unsloth Studio',
      runningBadge: 'در حال اجرا',
      desktopPathLabel: 'مسیر اجرای Unsloth Desktop (اختیاری):',
      distPathLabel: 'مسیر frontend\\dist نسخه وب (اختیاری):',
      applyPath: 'بررسی مسیرها',
      tabMain: 'سریع و فونت',
      tabAdv: 'تایپوگرافی و چت',
      secPresets: 'پروفایل‌های آماده',
      secPresetsHint: 'انتخاب سریع یا سفارشی‌سازی کامل',
      secCore: 'نصب و قابلیت‌های اصلی',
      rtlShort: 'راست‌چین هوشمند (RTL)',
      fontShort: 'فونت سفارشی فارسی',
      localizeUi: 'فارسی‌سازی رابط کاربری Unsloth',
      localizeUiSub: 'ترجمه دکمه‌ها و منوها (قابل بازگشت در لحظه)',
      patchWeb: 'پشتیبانی هم‌زمان نسخه وب (localhost:8888)',
      patchWebSub: 'تزریق در مرورگر علاوه بر پنجره دسکتاپ',
      autoGuard: 'نگهبان خودکار آپدیت (Auto-Guard)',
      autoGuardSub: 'حفظ اتصال CDP پس از آپدیت Unsloth',
      installFontBtn: 'نصب برای ویندوز',
      fontName: 'نام فونت اصلی',
      monoFont: 'فونت بلوک کد (اختیاری)',
      fontInvalid: 'فقط حروف انگلیسی، عدد، فاصله و خط تیره مجاز است.',
      lineHeight: 'فاصله خطوط فارسی',
      textScale: 'اندازه متن فارسی',
      secTypoFine: 'جزئیات تایپوگرافی',
      codeFont: 'فونت فارسی برای متن فارسی داخل کد',
      persianDigits: 'اعداد فارسی در متن (OpenType ss01)',
      fixLetterSpacing: 'اصلاح فاصله حروف در تیترها',
      secChatDir: 'جهت‌دهی چت و بخش تفکر',
      dirMode: 'الگوریتم تشخیص جهت',
      optSmart: 'هوشمند',
      optAuto: 'خودکار',
      optForce: 'همیشه RTL',
      inputDir: 'جهت کادر نوشتن پیام',
      optRtl: 'راست',
      optLtr: 'چپ',
      reasoningRtl: 'راست‌چین بلوک‌های تفکر (Reasoning)',
      listsRtl: 'فهرست‌ها و بولت‌های RTL',
      tablesRtl: 'جدول‌های فارسی RTL',
      secPanelOpts: 'پنل زنده داخل Unsloth',
      showFab: 'نمایش دکمه شناور سریع',
      accentMode: 'رنگ تاکیدی پنل',
      accBlue: 'آبی',
      accNeutral: 'خنثی',
      panelLang: 'زبان پنل داخل برنامه',
      tabPreview: 'پیش‌نمایش زنده چت',
      tabLog: 'گزارش اجرا',
      logTitle: 'رویدادهای سیستم',
      clearLog: 'پاک کردن',
      btnInstall: 'نصب و فعال‌سازی فارسی‌ساز',
      btnSync: 'ذخیره و اعمال زنده',
      btnLaunch: 'اجرای Unsloth',
      btnDryRun: 'تست بدون تغییر',
      btnCloseApp: 'بستن Unsloth',
      btnRestore: 'حذف و بازگردانی',
      presetMeta: {
        standard: ['استاندارد', 'RTL + وزیرمتن'],
        'full-fa': ['فارسی کامل', 'ترجمه + اعداد'],
        reading: ['مطالعه', 'متن خوانا و باز'],
        dev: ['توسعه‌دهنده', 'فشرده و کد']
      },
      desktopFound: 'Unsloth v',
      desktopMissing: 'Unsloth یافت نشد',
      daemonOn: 'CDP زنده فعال',
      daemonOff: 'CDP غیرفعال',
      webPatched: 'وب پچ شده',
      webUnpatched: 'وب آماده',
      guardOn: 'نگهبان فعال',
      fontNotInstalled: 'فونت {font} روی ویندوز نصب نیست؛ می‌توانید یک‌کلیکی نصب کنید.',
      installingFont: 'در حال دانلود و نصب {font}...',
      fontInstalledOk: 'فونت {font} با موفقیت روی ویندوز نصب شد.',
      busyText: 'در حال اجرا...'
    },
    en: {
      subtitle: 'Smart Persian RTL & typography manager for Unsloth Studio',
      runningBadge: 'Running',
      desktopPathLabel: 'Custom Unsloth Desktop exe (optional):',
      distPathLabel: 'Custom Web UI dist path (optional):',
      applyPath: 'Inspect paths',
      tabMain: 'Quick & Font',
      tabAdv: 'Typography & Chat',
      secPresets: 'Presets',
      secPresetsHint: 'Quick profile or customize everything',
      secCore: 'Install & Core Features',
      rtlShort: 'Smart RTL',
      fontShort: 'Custom Persian font',
      localizeUi: 'Localize Unsloth UI chrome',
      localizeUiSub: 'Reversible translation of buttons and menus',
      patchWeb: 'Patch Web UI (localhost:8888)',
      patchWebSub: 'Inject into browser alongside Desktop CDP',
      autoGuard: 'Auto-Guard across updates',
      autoGuardSub: 'Keep CDP hook active after Unsloth updates',
      installFontBtn: 'Install to Windows',
      fontName: 'Main font family',
      monoFont: 'Code font (optional)',
      fontInvalid: 'Use A-Z, 0-9, spaces, or hyphens only.',
      lineHeight: 'Persian line height',
      textScale: 'Persian text scale',
      secTypoFine: 'Typography Details',
      codeFont: 'Persian fallback inside code blocks',
      persianDigits: 'Persian digits in prose (OpenType ss01)',
      fixLetterSpacing: 'Fix heading letter-spacing',
      secChatDir: 'Chat & Reasoning Direction',
      dirMode: 'Detection mode',
      optSmart: 'Smart',
      optAuto: 'Auto',
      optForce: 'Always RTL',
      inputDir: 'Composer direction',
      optRtl: 'Right',
      optLtr: 'Left',
      reasoningRtl: 'RTL reasoning / thinking blocks',
      listsRtl: 'RTL lists and bullets',
      tablesRtl: 'RTL Markdown tables',
      secPanelOpts: 'In-App Floating Panel',
      showFab: 'Show quick floating button',
      accentMode: 'Panel accent',
      accBlue: 'Blue',
      accNeutral: 'Neutral',
      panelLang: 'In-app panel language',
      tabPreview: 'Live Chat Preview',
      tabLog: 'Execution Log',
      logTitle: 'System events',
      clearLog: 'Clear',
      btnInstall: 'Install & Activate',
      btnSync: 'Save & Sync Live',
      btnLaunch: 'Launch Unsloth',
      btnDryRun: 'Dry Run',
      btnCloseApp: 'Close Unsloth',
      btnRestore: 'Restore Original',
      presetMeta: {
        standard: ['Standard', 'RTL + Vazirmatn'],
        'full-fa': ['Full Persian', 'UI + digits'],
        reading: ['Reading', 'Relaxed prose'],
        dev: ['Dev', 'Compact code']
      },
      desktopFound: 'Unsloth v',
      desktopMissing: 'Unsloth not found',
      daemonOn: 'CDP Active',
      daemonOff: 'CDP Idle',
      webPatched: 'Web Patched',
      webUnpatched: 'Web Ready',
      guardOn: 'Auto-Guard',
      fontNotInstalled: 'Font {font} is not installed on Windows; click to install.',
      installingFont: 'Downloading and installing {font}...',
      fontInstalledOk: 'Installed {font} to Windows fonts.',
      busyText: 'Working...'
    }
  };

  var state = null;
  var guiLang = 'fa';
  var activePreset = 'standard';
  var settings = Object.assign({}, PRESETS.standard, {
    fontName: 'Vazirmatn',
    monoFont: '',
    panelLang: 'fa',
    accentMode: 'unsloth',
    showFab: true
  });
  var loadedFontUrls = {};
  var busy = false;

  function $(id) {
    return document.getElementById(id);
  }

  function appendLog(line) {
    var box = $('exec-log');
    if (!box) return;
    var ts = new Date().toTimeString().slice(0, 8);
    box.textContent += '[' + ts + '] ' + line + '\n';
    box.scrollTop = box.scrollHeight;
  }

  function applyGuiLanguage() {
    var t = I18N[guiLang];
    document.documentElement.lang = guiLang;
    document.documentElement.dir = guiLang === 'fa' ? 'rtl' : 'ltr';
    $('btn-lang').textContent = guiLang === 'fa' ? 'EN' : 'FA';
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (t[k]) el.textContent = t[k];
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-title');
      if (t[k]) el.setAttribute('title', t[k]);
    });
    renderPresets();
    renderStatus();
    renderFontInstallHint();
  }

  function renderPresets() {
    var grid = $('preset-grid');
    if (!grid) return;
    var meta = I18N[guiLang].presetMeta;
    grid.innerHTML = '';
    Object.keys(PRESETS).forEach(function (key) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-btn';
      btn.setAttribute('aria-pressed', activePreset === key ? 'true' : 'false');
      var title = document.createElement('strong');
      title.textContent = meta[key][0];
      var sub = document.createElement('span');
      sub.textContent = meta[key][1];
      btn.appendChild(title);
      btn.appendChild(sub);
      btn.addEventListener('click', function () {
        activePreset = key;
        Object.assign(settings, PRESETS[key]);
        syncControlsFromSettings();
        renderPresets();
        updateLivePreview();
      });
      grid.appendChild(btn);
    });
  }

  function setSegValue(groupId, val) {
    var grp = $(groupId);
    if (!grp) return;
    grp.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-val') === val ? 'true' : 'false');
    });
  }

  function syncControlsFromSettings() {
    $('sw-rtl').checked = !!settings.rtl;
    $('sw-font').checked = !!settings.font;
    $('sw-localize-ui').checked = !!settings.localizeUi;
    $('inp-font-name').value = settings.fontName || 'Vazirmatn';
    $('inp-mono-font').value = settings.monoFont || '';
    $('rng-line-height').value = String(settings.lineHeight || 1.85);
    $('val-line-height').textContent = Number(settings.lineHeight || 1.85).toFixed(2);
    $('rng-text-scale').value = String(settings.textScale || 100);
    $('val-text-scale').textContent = Math.round(settings.textScale || 100) + '%';
    $('sw-code-font').checked = !!settings.codeFont;
    $('sw-persian-digits').checked = !!settings.persianDigits;
    $('sw-letter-spacing').checked = !!settings.fixLetterSpacing;
    $('sw-reasoning').checked = settings.reasoningRtl !== false;
    $('sw-lists').checked = !!settings.lists;
    $('sw-tables').checked = !!settings.tables;
    $('sw-fab').checked = settings.showFab !== false;
    setSegValue('seg-mode', settings.mode || 'smart');
    setSegValue('seg-input-dir', settings.inputDir || 'auto');
    setSegValue('seg-accent', settings.accentMode || 'unsloth');
    setSegValue('seg-panel-lang', settings.panelLang || 'fa');
    renderFontChips();
    renderFontInstallHint();
  }

  function renderFontChips() {
    var wrap = $('font-chips-wrap');
    var list = $('installed-fonts-list');
    if (!wrap || !state) return;
    wrap.innerHTML = '';
    if (list) list.innerHTML = '';

    var installedMap = {};
    (state.fonts || []).forEach(function (f) {
      installedMap[f.family] = true;
      if (list) {
        var opt = document.createElement('option');
        opt.value = f.family;
        list.appendChild(opt);
      }
    });

    $('font-count-badge').textContent = String((state.fonts || []).length);

    var candidates = Object.keys(state.freeCatalog || {});
    (state.fonts || []).forEach(function (f) {
      if (candidates.indexOf(f.family) === -1) candidates.push(f.family);
    });

    candidates.slice(0, 10).forEach(function (fam) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip-btn';
      var isSelected = (settings.fontName || '').toLowerCase() === fam.toLowerCase();
      chip.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      chip.textContent = installedMap[fam] ? fam : fam + ' (+)';
      chip.addEventListener('click', function () {
        settings.fontName = fam;
        $('inp-font-name').value = fam;
        validateFontInput($('inp-font-name'), $('err-font-name'), false);
        renderFontChips();
        renderFontInstallHint();
        updateLivePreview();
      });
      wrap.appendChild(chip);
    });
  }

  function renderFontInstallHint() {
    var bar = $('font-install-bar');
    var msg = $('font-install-msg');
    if (!bar || !state) return;
    var fam = (settings.fontName || '').trim();
    var isInstalled = (state.fonts || []).some(function (f) {
      return f.family.toLowerCase() === fam.toLowerCase();
    });
    var inCatalog = state.freeCatalog && Object.prototype.hasOwnProperty.call(state.freeCatalog, fam);
    if (!isInstalled && inCatalog) {
      msg.textContent = I18N[guiLang].fontNotInstalled.replace('{font}', fam);
      bar.removeAttribute('hidden');
    } else {
      bar.setAttribute('hidden', '');
    }
  }

  function ensurePreviewFont(family) {
    if (!family || !FONT_NAME_RE.test(family) || loadedFontUrls[family]) return;
    loadedFontUrls[family] = true;
    if (typeof FontFace === 'undefined') return;
    var url400 = '/api/font?family=' + encodeURIComponent(family) + '&weight=400';
    var f400 = new FontFace('Preview_' + family, 'url(' + url400 + ')');
    f400.load().then(function (loaded) {
      document.fonts.add(loaded);
      updateLivePreview();
    }).catch(function () {});
  }

  function updateLivePreview() {
    var shell = $('preview-shell');
    if (!shell) return;
    var fam = (settings.fontName || 'Vazirmatn').trim();
    if (settings.font) ensurePreviewFont(fam);

    var fontStack = settings.font
      ? '"Preview_' + fam + '", "' + fam + '", "Tahoma", system-ui, sans-serif'
      : 'system-ui, sans-serif';
    shell.style.fontFamily = fontStack;

    var dir = settings.rtl ? 'rtl' : 'ltr';
    var align = settings.rtl ? 'right' : 'left';
    var scale = settings.rtl ? (Number(settings.textScale || 100) / 100) : 1;
    var lh = settings.rtl ? Number(settings.lineHeight || 1.85) : 1.5;

    [$('pv-user-p'), $('pv-h3'), $('pv-assist-p'), $('pv-ul')].forEach(function (node) {
      if (!node) return;
      node.setAttribute('dir', dir);
      node.style.textAlign = align;
      node.style.lineHeight = String(lh);
      node.style.fontSize = scale + 'em';
      node.style.fontFeatureSettings = settings.persianDigits ? '"ss01" 1' : 'normal';
    });

    var rp = $('pv-reasoning-p');
    if (rp) {
      var rRtl = settings.rtl && settings.reasoningRtl !== false;
      rp.setAttribute('dir', rRtl ? 'rtl' : 'ltr');
      rp.style.textAlign = rRtl ? 'right' : 'left';
      rp.style.lineHeight = String(rRtl ? lh : 1.5);
    }

    var inp = $('pv-input');
    if (inp) {
      var iDir = settings.inputDir === 'ltr' ? 'ltr' : 'rtl';
      inp.setAttribute('dir', iDir);
      inp.style.textAlign = iDir === 'rtl' ? 'right' : 'left';
    }

    $('pv-nav-chat').textContent = settings.localizeUi ? 'گفتگو' : 'Chat';
    $('pv-thinking-lbl').textContent = settings.localizeUi ? 'در حال تفکر' : 'Thinking';
    $('pv-send-btn').textContent = settings.localizeUi ? 'ارسال' : 'Send';
  }

  function renderStatus() {
    if (!state) return;
    var t = I18N[guiLang];
    $('version-badge').textContent = 'v' + (state.version || '1.0.0');

    var dPill = $('desktop-pill');
    var dTxt = $('desktop-pill-text');
    if (state.desktop && state.desktop.found) {
      dPill.className = 'pill pill-ok';
      dTxt.textContent = t.desktopFound + (state.desktop.version || 'Desktop');
    } else {
      dPill.className = 'pill pill-err';
      dTxt.textContent = t.desktopMissing;
    }

    var dmPill = $('daemon-pill');
    var alive = state.runtime && state.runtime.daemon && state.runtime.daemon.alive;
    dmPill.className = 'pill ' + (alive ? 'pill-ok' : 'pill-muted');
    dmPill.textContent = alive ? t.daemonOn : t.daemonOff;

    var wPill = $('webui-pill');
    var wPatched = state.webUi && state.webUi.patched;
    wPill.className = 'pill ' + (wPatched ? 'pill-ok' : 'pill-muted');
    wPill.textContent = wPatched ? t.webPatched : t.webUnpatched;

    var gPill = $('guard-pill');
    if (state.runtime && state.runtime.guardTask && state.runtime.guardTask.registered) {
      gPill.removeAttribute('hidden');
      gPill.className = 'pill pill-ok';
      gPill.textContent = t.guardOn;
    } else {
      gPill.setAttribute('hidden', '');
    }

    var rPill = $('running-pill');
    var closeBtn = $('btn-close-app');
    if (state.desktop && state.desktop.isRunning) {
      rPill.removeAttribute('hidden');
      closeBtn.removeAttribute('hidden');
    } else {
      rPill.setAttribute('hidden', '');
      closeBtn.setAttribute('hidden', '');
    }

    var installed = state.runtime && (state.runtime.pluginInstalled || state.runtime.shortcutsManaged || wPatched);
    $('btn-install').textContent = installed ? t.btnSync : t.btnInstall;
    $('btn-install').dataset.mode = installed ? 'sync' : 'install';
  }

  function validateFontInput(inp, errEl, allowEmpty) {
    var v = inp.value.trim();
    var ok = (allowEmpty && v === '') || FONT_NAME_RE.test(v);
    if (!ok) {
      inp.setAttribute('aria-invalid', 'true');
      errEl.removeAttribute('hidden');
      return false;
    }
    inp.removeAttribute('aria-invalid');
    errEl.setAttribute('hidden', '');
    return true;
  }

  function setBusy(nextBusy) {
    busy = nextBusy;
    ['btn-install', 'btn-launch', 'btn-dryrun', 'btn-restore', 'btn-install-font'].forEach(function (id) {
      var b = $(id);
      if (b) b.disabled = nextBusy;
    });
  }

  async function refreshState() {
    var q = new URLSearchParams();
    var dp = $('input-desktop-path').value.trim();
    var wd = $('input-dist-path').value.trim();
    if (dp) q.set('desktopPath', dp);
    if (wd) q.set('distDir', wd);
    var res = await fetch('/api/state?' + q.toString());
    state = await res.json();
    if (state.savedProfile && state.savedProfile.defaults && !$('btn-install').dataset.dirty) {
      Object.assign(settings, state.savedProfile.defaults);
      if (state.savedProfile.preset && PRESETS[state.savedProfile.preset]) {
        activePreset = state.savedProfile.preset;
      }
      if (typeof state.savedProfile.patchWeb === 'boolean') $('sw-patch-web').checked = state.savedProfile.patchWeb;
      if (typeof state.savedProfile.autoGuard === 'boolean') $('sw-auto-guard').checked = state.savedProfile.autoGuard;
    }
    syncControlsFromSettings();
    renderPresets();
    renderStatus();
    updateLivePreview();
  }

  async function postJson(url, payload) {
    var res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Urtl-Token': TOKEN
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  }

  async function executeAction(action) {
    if (busy) return;
    if (!validateFontInput($('inp-font-name'), $('err-font-name'), false)) return;
    if (!validateFontInput($('inp-mono-font'), $('err-mono-font'), true)) return;

    setBusy(true);
    try {
      var res = await postJson('/api/action', {
        action: action,
        preset: activePreset,
        patchWeb: $('sw-patch-web').checked,
        autoGuard: $('sw-auto-guard').checked,
        desktopPath: $('input-desktop-path').value.trim(),
        distDir: $('input-dist-path').value.trim(),
        settings: settings
      });
      if (Array.isArray(res.logs)) {
        res.logs.forEach(appendLog);
      } else if (res.error) {
        appendLog('[err] ' + res.error);
      }
      if (res.state) {
        state = res.state;
        renderStatus();
        renderFontChips();
      }
      if (action === 'install' || action === 'dry-run' || action === 'restore') {
        switchSideTab('log');
      }
    } catch (e) {
      appendLog('[err] ' + (e && e.message ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  }

  function switchSideTab(tabName) {
    var isPreview = tabName === 'preview';
    $('side-tab-preview').setAttribute('aria-selected', isPreview ? 'true' : 'false');
    $('side-tab-log').setAttribute('aria-selected', isPreview ? 'false' : 'true');
    if (isPreview) {
      $('side-panel-preview').removeAttribute('hidden');
      $('side-panel-log').setAttribute('hidden', '');
    } else {
      $('side-panel-log').removeAttribute('hidden');
      $('side-panel-preview').setAttribute('hidden', '');
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.getAttribute('data-tab');
        document.querySelectorAll('[data-tab]').forEach(function (b) {
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        if (tab === 'main') {
          $('panel-main').removeAttribute('hidden');
          $('panel-adv').setAttribute('hidden', '');
        } else {
          $('panel-adv').removeAttribute('hidden');
          $('panel-main').setAttribute('hidden', '');
        }
      });
    });

    document.querySelectorAll('[data-side-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSideTab(btn.getAttribute('data-side-tab'));
      });
    });

    $('btn-theme').addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', cur);
      if (cur === 'light') {
        $('icon-sun').setAttribute('hidden', '');
        $('icon-moon').removeAttribute('hidden');
      } else {
        $('icon-moon').setAttribute('hidden', '');
        $('icon-sun').removeAttribute('hidden');
      }
    });

    $('btn-lang').addEventListener('click', function () {
      guiLang = guiLang === 'fa' ? 'en' : 'fa';
      applyGuiLanguage();
    });

    $('btn-refresh').addEventListener('click', function () {
      refreshState().then(function () { appendLog('[info] Refreshed system status'); });
    });

    $('btn-path-toggle').addEventListener('click', function () {
      var bar = $('path-bar');
      if (bar.hasAttribute('hidden')) bar.removeAttribute('hidden');
      else bar.setAttribute('hidden', '');
    });

    $('btn-path-apply').addEventListener('click', function () {
      refreshState().then(function () { appendLog('[info] Re-checked custom paths'); });
    });

    function bindSwitch(id, key) {
      $(id).addEventListener('change', function () {
        $('btn-install').dataset.dirty = '1';
        settings[key] = $(id).checked;
        updateLivePreview();
      });
    }
    bindSwitch('sw-rtl', 'rtl');
    bindSwitch('sw-font', 'font');
    bindSwitch('sw-localize-ui', 'localizeUi');
    bindSwitch('sw-code-font', 'codeFont');
    bindSwitch('sw-persian-digits', 'persianDigits');
    bindSwitch('sw-letter-spacing', 'fixLetterSpacing');
    bindSwitch('sw-reasoning', 'reasoningRtl');
    bindSwitch('sw-lists', 'lists');
    bindSwitch('sw-tables', 'tables');
    bindSwitch('sw-fab', 'showFab');

    $('inp-font-name').addEventListener('input', function () {
      $('btn-install').dataset.dirty = '1';
      if (validateFontInput($('inp-font-name'), $('err-font-name'), false)) {
        settings.fontName = $('inp-font-name').value.trim();
        renderFontChips();
        renderFontInstallHint();
        updateLivePreview();
      }
    });

    $('inp-mono-font').addEventListener('input', function () {
      $('btn-install').dataset.dirty = '1';
      if (validateFontInput($('inp-mono-font'), $('err-mono-font'), true)) {
        settings.monoFont = $('inp-mono-font').value.trim();
      }
    });

    $('rng-line-height').addEventListener('input', function () {
      $('btn-install').dataset.dirty = '1';
      settings.lineHeight = Number($('rng-line-height').value);
      $('val-line-height').textContent = settings.lineHeight.toFixed(2);
      updateLivePreview();
    });

    $('rng-text-scale').addEventListener('input', function () {
      $('btn-install').dataset.dirty = '1';
      settings.textScale = Number($('rng-text-scale').value);
      $('val-text-scale').textContent = Math.round(settings.textScale) + '%';
      updateLivePreview();
    });

    function bindSeg(groupId, key) {
      $(groupId).querySelectorAll('.seg-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          $('btn-install').dataset.dirty = '1';
          settings[key] = btn.getAttribute('data-val');
          setSegValue(groupId, settings[key]);
          updateLivePreview();
        });
      });
    }
    bindSeg('seg-mode', 'mode');
    bindSeg('seg-input-dir', 'inputDir');
    bindSeg('seg-accent', 'accentMode');
    bindSeg('seg-panel-lang', 'panelLang');

    $('btn-install-font').addEventListener('click', async function () {
      if (busy) return;
      var fam = (settings.fontName || '').trim();
      setBusy(true);
      appendLog('[info] ' + I18N[guiLang].installingFont.replace('{font}', fam));
      switchSideTab('log');
      try {
        var res = await postJson('/api/install-font', { family: fam });
        if (res.ok) {
          appendLog('[ok] ' + I18N[guiLang].fontInstalledOk.replace('{font}', fam));
          await refreshState();
        } else {
          appendLog('[err] ' + (res.error || 'Font install failed'));
        }
      } catch (e) {
        appendLog('[err] ' + (e && e.message ? e.message : String(e)));
      } finally {
        setBusy(false);
      }
    });

    $('btn-install').addEventListener('click', function () {
      var mode = $('btn-install').dataset.mode === 'sync' ? 'sync' : 'install';
      executeAction(mode);
    });
    $('btn-launch').addEventListener('click', function () { executeAction('launch-unsloth'); });
    $('btn-dryrun').addEventListener('click', function () { executeAction('dry-run'); });
    $('btn-close-app').addEventListener('click', function () { executeAction('close-unsloth'); });
    $('btn-restore').addEventListener('click', function () { executeAction('restore'); });
    $('btn-clear-log').addEventListener('click', function () { $('exec-log').textContent = ''; });

    window.addEventListener('beforeunload', function () {
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/shutdown?token=' + encodeURIComponent(TOKEN));
      }
    });
  }

  bindEvents();
  applyGuiLanguage();
  refreshState().then(function () {
    appendLog('[info] Unsloth RTL GUI ready');
  }).catch(function (e) {
    appendLog('[err] Initial state load failed: ' + (e && e.message ? e.message : String(e)));
  });
})();
