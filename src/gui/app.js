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
      applyPath: 'بررسی مسیر',
      tabMain: 'سریع و فونت',
      tabAdv: 'تایپوگرافی و چت',
      secPresets: 'پروفایل‌های آماده',
      secPresetsHint: 'انتخاب سریع یا سفارشی‌سازی کامل',
      secCore: 'نصب و قابلیت‌های اصلی',
      rtlShort: 'راست‌چین هوشمند (RTL)',
      fontShort: 'فونت سفارشی فارسی',
      localizeUi: 'فارسی‌سازی رابط کاربری Unsloth',
      localizeUiSub: 'ترجمه دکمه‌ها و منوها (قابل بازگشت در لحظه)',
      autoStart: 'شروع خودکار سرویس با ویندوز',
      autoStartSub: 'اجرای بی‌صدای سرویس CDP بدون نیاز به دستکاری فایل‌های Unsloth',
      recoveryMode: 'بازیابی پس از آپدیت',
      recAuto: 'خودکار',
      recPrompt: 'بپرس',
      recOff: 'خاموش',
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
      copyLog: 'کپی لاگ',
      copiedLog: 'کپی شد',
      clearLog: 'پاک کردن',
      viewLogs: 'نمایش لاگ',
      dismiss: 'بستن',
      btnInstall: 'نصب و فعال‌سازی فارسی‌ساز',
      btnSync: 'ذخیره و اعمال زنده',
      btnLaunch: 'اجرای Unsloth',
      btnRelaunch: 'راه‌اندازی مجدد برای فعال‌سازی',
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
      daemonOff: 'CDP در انتظار',
      policyOn: 'WebView2 متصل',
      policyOff: 'WebView2 غیرفعال',
      guardOn: 'شروع خودکار',
      fontNotInstalled: 'فونت {font} روی ویندوز نصب نیست؛ می‌توانید یک‌کلیکی نصب کنید.',
      installingFont: 'در حال دانلود و نصب {font}...',
      fontInstalledOk: 'فونت {font} با موفقیت روی ویندوز نصب شد.',
      busyText: 'در حال اجرا...',
      lvlOk: 'موفق',
      lvlWarn: 'هشدار',
      lvlErr: 'خطا',
      lvlInfo: 'اطلاع',
      actionLabels: {
        install: 'نصب و فعال‌سازی فارسی‌ساز',
        sync: 'ذخیره و اعمال زنده',
        'dry-run': 'تست بدون تغییر',
        restore: 'حذف و بازگردانی',
        'launch-unsloth': 'اجرای Unsloth',
        'relaunch-unsloth': 'راه‌اندازی مجدد Unsloth',
        'close-unsloth': 'بستن Unsloth',
        'install-font': 'نصب فونت'
      },
      statusRunning: 'در حال انجام: {action}',
      statusRunningDetail: 'لطفاً صبر کنید، مراحل اجرا در حال ثبت در گزارش است...',
      statusOk: '{action} با موفقیت انجام شد',
      statusWarn: '{action} با هشدار انجام شد',
      statusErr: '{action} با خطا متوقف شد',
      stepsDone: '{ok} مورد موفق',
      withWarns: '{warn} هشدار',
      withErrs: '{err} خطا',
      msUnit: '{ms}ms',
      logStarted: 'شروع عملیات: {action}',
      logDoneOk: 'عملیات {action} با موفقیت انجام شد.',
      logDoneWarn: 'عملیات {action} با هشدار انجام شد؛ جزئیات بالا را بررسی کنید.',
      logDoneErr: 'عملیات {action} با خطا متوقف شد.',
      fontValidationErr: 'نام فونت معتبر نیست؛ فقط حروف انگلیسی، عدد، فاصله و خط تیره مجاز است.'
    },
    en: {
      subtitle: 'Smart Persian RTL & typography manager for Unsloth Studio',
      runningBadge: 'Running',
      desktopPathLabel: 'Custom Unsloth Desktop exe (optional):',
      applyPath: 'Inspect path',
      tabMain: 'Quick & Font',
      tabAdv: 'Typography & Chat',
      secPresets: 'Presets',
      secPresetsHint: 'Quick profile or customize everything',
      secCore: 'Install & Core Features',
      rtlShort: 'Smart RTL',
      fontShort: 'Custom Persian font',
      localizeUi: 'Localize Unsloth UI chrome',
      localizeUiSub: 'Reversible translation of buttons and menus',
      autoStart: 'Auto-start service with Windows',
      autoStartSub: 'Run silent CDP daemon without touching Unsloth files',
      recoveryMode: 'Post-update recovery',
      recAuto: 'Auto',
      recPrompt: 'Prompt',
      recOff: 'Off',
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
      copyLog: 'Copy',
      copiedLog: 'Copied',
      clearLog: 'Clear',
      viewLogs: 'View logs',
      dismiss: 'Dismiss',
      btnInstall: 'Install & Activate',
      btnSync: 'Save & Sync Live',
      btnLaunch: 'Launch Unsloth',
      btnRelaunch: 'Relaunch to Activate',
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
      policyOn: 'WebView2 Hooked',
      policyOff: 'WebView2 Idle',
      guardOn: 'Auto-Start',
      fontNotInstalled: 'Font {font} is not installed on Windows; click to install.',
      installingFont: 'Downloading and installing {font}...',
      fontInstalledOk: 'Installed {font} to Windows fonts.',
      busyText: 'Working...',
      lvlOk: 'OK',
      lvlWarn: 'WARN',
      lvlErr: 'ERR',
      lvlInfo: 'INFO',
      actionLabels: {
        install: 'Install & Activate',
        sync: 'Save & Sync Live',
        'dry-run': 'Dry Run',
        restore: 'Restore Original',
        'launch-unsloth': 'Launch Unsloth',
        'relaunch-unsloth': 'Relaunch Unsloth',
        'close-unsloth': 'Close Unsloth',
        'install-font': 'Install Font'
      },
      statusRunning: 'Running: {action}',
      statusRunningDetail: 'Please wait while execution steps are logged...',
      statusOk: '{action} completed successfully',
      statusWarn: '{action} completed with warnings',
      statusErr: '{action} failed',
      stepsDone: '{ok} succeeded',
      withWarns: '{warn} warnings',
      withErrs: '{err} errors',
      msUnit: '{ms}ms',
      logStarted: 'Started action: {action}',
      logDoneOk: '{action} completed successfully.',
      logDoneWarn: '{action} completed with warnings; review details above.',
      logDoneErr: '{action} stopped with errors.',
      fontValidationErr: 'Invalid font name; use A-Z, 0-9, spaces, or hyphens only.'
    }
  };

  var state = null;
  var guiLang = 'fa';
  var activePreset = 'standard';
  var recoveryMode = 'auto';
  var settings = Object.assign({}, PRESETS.standard, {
    fontName: 'Vazirmatn',
    monoFont: '',
    panelLang: 'fa',
    accentMode: 'unsloth',
    showFab: true
  });
  var loadedFontUrls = {};
  var busy = false;
  var didAutoFitWindow = false;
  var plainLogLines = [];
  var lastBannerState = null;
  var activeSideTab = 'preview';

  function $(id) {
    return document.getElementById(id);
  }

  function measureOverflow() {
    var cp = document.querySelector('.controls-pane');
    var sp = document.querySelector('.side-pane');
    var cpOver = cp ? Math.max(0, cp.scrollHeight - cp.clientHeight) : 0;
    var spOver = sp ? Math.max(0, sp.scrollHeight - sp.clientHeight) : 0;
    return Math.max(cpOver, spOver);
  }

  function applyDensityForViewport() {
    if (window.innerWidth <= 880) {
      document.documentElement.removeAttribute('data-density');
      return 0;
    }
    document.documentElement.removeAttribute('data-density');
    var overflow = measureOverflow();
    if (overflow > 2 || window.innerHeight <= 650) {
      document.documentElement.setAttribute('data-density', 'compact');
      overflow = measureOverflow();
    }
    return overflow;
  }

  function fitAppWindow(force) {
    if (didAutoFitWindow && !force) return;
    if (window.innerWidth <= 880) return;

    var chromeH = window.outerHeight - window.innerHeight;
    var chromeW = window.outerWidth - window.innerWidth;
    var isAppWin = window.outerHeight > 0 && window.innerHeight > 0 && chromeH >= 20 && chromeH <= 84 && chromeW >= 0 && chromeW <= 40;

    var overflow = applyDensityForViewport();
    if (!isAppWin) return;

    var shell = document.querySelector('.app-shell');
    if (!shell) return;
    var availH = (window.screen && window.screen.availHeight) ? window.screen.availHeight : 768;
    var availW = (window.screen && window.screen.availWidth) ? window.screen.availWidth : 1366;
    var maxOuterH = Math.min(availH - 36, 820);
    var maxOuterW = Math.min(availW - 40, 1140);

    var neededInnerH = Math.ceil(shell.getBoundingClientRect().height) + overflow + 6;
    var targetOuterH = Math.min(maxOuterH, Math.max(540, neededInnerH + chromeH));
    var targetOuterW = Math.min(maxOuterW, Math.max(960, window.outerWidth));

    didAutoFitWindow = true;
    if (Math.abs(window.outerHeight - targetOuterH) > 6 || Math.abs(window.outerWidth - targetOuterW) > 6) {
      try {
        window.resizeTo(targetOuterW, targetOuterH);
      } catch (e) {}
    }

    requestAnimationFrame(function () {
      applyDensityForViewport();
      var availTop = (window.screen && typeof window.screen.availTop === 'number') ? window.screen.availTop : 0;
      if (window.screenY + window.outerHeight > availTop + availH - 8) {
        var nextY = Math.max(availTop + 12, availTop + Math.floor((availH - window.outerHeight) / 2));
        try {
          window.moveTo(window.screenX, nextY);
        } catch (e) {}
      }
    });
  }

  function scheduleFitAppWindow(force) {
    requestAnimationFrame(function () {
      var run = function () { setTimeout(function () { fitAppWindow(force); }, 60); };
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(run, run);
      } else {
        run();
      }
    });
  }

  function getActionLabel(action) {
    var map = I18N[guiLang].actionLabels || {};
    return map[action] || String(action || '');
  }

  function statusSvg(level) {
    if (level === 'running') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    }
    if (level === 'ok') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';
    }
    if (level === 'warn') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
    }
    return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
  }

  function parseLogLine(line) {
    var raw = String(line || '');
    var m = raw.match(/^\[(ok|warn|err|info)\]\s*(.*)$/i);
    if (m) return { level: m[1].toLowerCase(), msg: m[2] };
    return { level: 'info', msg: raw };
  }

  function appendRunDivider(label) {
    var box = $('exec-log');
    if (!box) return;
    var ts = new Date().toTimeString().slice(0, 8);
    plainLogLines.push('--- ' + label + ' [' + ts + '] ---');
    var div = document.createElement('div');
    div.className = 'log-divider';
    var left = document.createElement('span');
    left.textContent = label;
    var right = document.createElement('span');
    right.className = 'log-ts';
    right.textContent = ts;
    div.appendChild(left);
    div.appendChild(right);
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function appendLog(line) {
    var box = $('exec-log');
    if (!box) return;
    var ts = new Date().toTimeString().slice(0, 8);
    var parsed = parseLogLine(line);
    var t = I18N[guiLang];
    var lvlMap = { ok: t.lvlOk, warn: t.lvlWarn, err: t.lvlErr, info: t.lvlInfo };
    plainLogLines.push('[' + ts + '] [' + parsed.level + '] ' + parsed.msg);

    var row = document.createElement('div');
    row.className = 'log-row is-' + parsed.level;

    var tsEl = document.createElement('span');
    tsEl.className = 'log-ts';
    tsEl.textContent = ts;

    var lvlEl = document.createElement('span');
    lvlEl.className = 'log-lvl';
    lvlEl.textContent = lvlMap[parsed.level] || t.lvlInfo;

    var msgEl = document.createElement('span');
    msgEl.className = 'log-msg' + (/[\u0600-\u06FF]/.test(parsed.msg) ? '' : ' is-ltr');
    msgEl.textContent = parsed.msg;

    row.appendChild(tsEl);
    row.appendChild(lvlEl);
    row.appendChild(msgEl);
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;
  }

  function buildSummaryDetail(summary, errorText) {
    var t = I18N[guiLang];
    if (!summary) return errorText || '';
    var parts = [];
    if (summary.okCount > 0) parts.push(t.stepsDone.replace('{ok}', String(summary.okCount)));
    if (summary.warnCount > 0) parts.push(t.withWarns.replace('{warn}', String(summary.warnCount)));
    if (summary.errCount > 0) parts.push(t.withErrs.replace('{err}', String(summary.errCount)));
    if (errorText && summary.errCount === 0) parts.push(errorText);
    if (typeof summary.durationMs === 'number' && summary.durationMs >= 0) {
      parts.push(t.msUnit.replace('{ms}', String(summary.durationMs)));
    }
    return parts.join(' \u00b7 ') || errorText || '';
  }

  function renderStatusBanner() {
    var bar = $('action-status-bar');
    var badge = $('log-tab-badge');
    if (!bar) return;
    if (!lastBannerState) {
      bar.setAttribute('hidden', '');
      return;
    }
    var t = I18N[guiLang];
    var st = lastBannerState;
    var level = st.level || 'info';
    var actionLabel = getActionLabel(st.action);
    var title = '';
    var detail = '';

    if (level === 'running') {
      title = t.statusRunning.replace('{action}', actionLabel);
      detail = t.statusRunningDetail;
    } else if (level === 'ok') {
      title = t.statusOk.replace('{action}', actionLabel);
      detail = st.customDetail || buildSummaryDetail(st.summary, st.errorText);
    } else if (level === 'warn') {
      title = t.statusWarn.replace('{action}', actionLabel);
      detail = st.customDetail || buildSummaryDetail(st.summary, st.errorText);
    } else {
      title = t.statusErr.replace('{action}', actionLabel);
      detail = st.customDetail || (st.customDetailKey ? t[st.customDetailKey] : '') || buildSummaryDetail(st.summary, st.errorText);
    }

    bar.setAttribute('data-state', level);
    $('status-banner-icon').innerHTML = statusSvg(level);
    $('status-banner-title').textContent = title;
    $('status-banner-detail').textContent = detail;
    bar.removeAttribute('hidden');

    var openLogBtn = $('btn-status-open-log');
    if (openLogBtn) {
      if (activeSideTab === 'preview') openLogBtn.removeAttribute('hidden');
      else openLogBtn.setAttribute('hidden', '');
    }

    if (badge) {
      var lvlBadgeText = level === 'running' ? '...' : (level === 'ok' ? t.lvlOk : (level === 'warn' ? t.lvlWarn : t.lvlErr));
      badge.className = 'tab-badge is-' + level;
      badge.textContent = st.summary && level !== 'running'
        ? lvlBadgeText + ' ' + String(st.summary.total || 0)
        : lvlBadgeText;
      badge.removeAttribute('hidden');
    }
  }

  function setStatusBanner(nextState) {
    lastBannerState = nextState;
    renderStatusBanner();
    applyDensityForViewport();
  }

  function clearStatusBanner() {
    lastBannerState = null;
    var bar = $('action-status-bar');
    if (bar) bar.setAttribute('hidden', '');
    applyDensityForViewport();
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
    renderStatusBanner();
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
    setSegValue('seg-recovery', recoveryMode || 'auto');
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
    var cdpReady = state.cdp && state.cdp.status === 'ready';
    dmPill.className = 'pill ' + ((alive && cdpReady) ? 'pill-ok' : (alive ? 'pill-warn' : 'pill-muted'));
    dmPill.textContent = (alive && cdpReady) ? t.daemonOn : t.daemonOff;

    var pPill = $('policy-pill');
    var pConfigured = state.runtime && state.runtime.webview2Policy && state.runtime.webview2Policy.configured;
    if (pPill) {
      pPill.className = 'pill ' + (pConfigured ? 'pill-ok' : 'pill-muted');
      pPill.textContent = pConfigured ? t.policyOn : t.policyOff;
    }

    var gPill = $('guard-pill');
    if (state.runtime && state.runtime.autoStart && state.runtime.autoStart.registered) {
      gPill.removeAttribute('hidden');
      gPill.className = 'pill pill-ok';
      gPill.textContent = t.guardOn;
    } else {
      gPill.setAttribute('hidden', '');
    }

    var rPill = $('running-pill');
    var closeBtn = $('btn-close-app');
    var relaunchBtn = $('btn-relaunch');
    var isRunning = state.desktop && state.desktop.isRunning;
    if (isRunning) {
      rPill.removeAttribute('hidden');
      closeBtn.removeAttribute('hidden');
      if (relaunchBtn) {
        if (!cdpReady) relaunchBtn.removeAttribute('hidden');
        else relaunchBtn.setAttribute('hidden', '');
      }
    } else {
      rPill.setAttribute('hidden', '');
      closeBtn.setAttribute('hidden', '');
      if (relaunchBtn) relaunchBtn.setAttribute('hidden', '');
    }

    var installed = state.runtime && (state.runtime.pluginInstalled || pConfigured);
    $('btn-install').textContent = installed ? t.btnSync : t.btnInstall;
    $('btn-install').dataset.mode = installed ? 'sync' : 'install';
    $('btn-launch').textContent = t.btnLaunch;
    if (relaunchBtn) relaunchBtn.textContent = t.btnRelaunch;
    $('btn-dryrun').textContent = t.btnDryRun;
    $('btn-close-app').textContent = t.btnCloseApp;
    $('btn-restore').textContent = t.btnRestore;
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

  function setBusy(nextBusy, activeBtnId) {
    busy = nextBusy;
    ['btn-install', 'btn-launch', 'btn-relaunch', 'btn-dryrun', 'btn-close-app', 'btn-restore', 'btn-install-font'].forEach(function (id) {
      var b = $(id);
      if (b) b.disabled = nextBusy;
    });
    if (nextBusy && activeBtnId && $(activeBtnId)) {
      var targetBtn = $(activeBtnId);
      var innerSpan = targetBtn.querySelector('span[data-i18n]');
      if (innerSpan) innerSpan.textContent = I18N[guiLang].busyText;
      else targetBtn.textContent = I18N[guiLang].busyText;
    } else if (!nextBusy) {
      renderStatus();
    }
  }

  async function refreshState() {
    var q = new URLSearchParams();
    var dp = $('input-desktop-path').value.trim();
    if (dp) q.set('desktopPath', dp);
    var res = await fetch('/api/state?' + q.toString());
    state = await res.json();
    if (state.savedProfile && state.savedProfile.defaults && !$('btn-install').dataset.dirty) {
      Object.assign(settings, state.savedProfile.defaults);
      if (state.savedProfile.preset && PRESETS[state.savedProfile.preset]) {
        activePreset = state.savedProfile.preset;
      }
      if (typeof state.savedProfile.autoStart === 'boolean') $('sw-auto-start').checked = state.savedProfile.autoStart;
      if (state.savedProfile.recovery) recoveryMode = state.savedProfile.recovery;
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
    var data = {};
    try {
      data = await res.json();
    } catch (e) {}
    return Object.assign({ httpStatus: res.status }, data, { ok: res.ok && data.ok !== false });
  }

  function deriveSummary(res) {
    if (res && res.summary) return res.summary;
    var items = Array.isArray(res && res.logs) ? res.logs : [];
    var okCount = 0;
    var warnCount = 0;
    var errCount = 0;
    items.forEach(function (line) {
      var lvl = parseLogLine(line).level;
      if (lvl === 'ok') okCount++;
      else if (lvl === 'warn') warnCount++;
      else if (lvl === 'err') errCount++;
    });
    if (!res || !res.ok) errCount = Math.max(errCount, 1);
    var level = (!res || !res.ok || errCount > 0) ? 'err' : (warnCount > 0 ? 'warn' : 'ok');
    return { level: level, okCount: okCount, warnCount: warnCount, errCount: errCount, total: items.length };
  }

  async function executeAction(action, triggerBtnId) {
    if (busy) return;
    if (!validateFontInput($('inp-font-name'), $('err-font-name'), false) ||
        !validateFontInput($('inp-mono-font'), $('err-mono-font'), true)) {
      setStatusBanner({ level: 'err', action: action, customDetailKey: 'fontValidationErr' });
      return;
    }

    var t = I18N[guiLang];
    var actionLabel = getActionLabel(action);
    setBusy(true, triggerBtnId);
    switchSideTab('log');
    appendRunDivider(actionLabel);
    appendLog('[info] ' + t.logStarted.replace('{action}', actionLabel));
    setStatusBanner({ level: 'running', action: action });

    try {
      var res = await postJson('/api/action', {
        action: action,
        preset: activePreset,
        autoStart: $('sw-auto-start').checked,
        recovery: recoveryMode,
        desktopPath: $('input-desktop-path').value.trim(),
        settings: settings
      });
      if (Array.isArray(res.logs) && res.logs.length > 0) {
        res.logs.forEach(appendLog);
      } else if (res.error) {
        appendLog('[err] ' + res.error);
      }

      var summary = deriveSummary(res);
      var level = summary.level || (res.ok ? 'ok' : 'err');
      if (level === 'ok') {
        appendLog('[ok] ' + I18N[guiLang].logDoneOk.replace('{action}', actionLabel));
      } else if (level === 'warn') {
        appendLog('[warn] ' + I18N[guiLang].logDoneWarn.replace('{action}', actionLabel));
      } else {
        appendLog('[err] ' + I18N[guiLang].logDoneErr.replace('{action}', actionLabel));
      }

      if (res.state) {
        state = res.state;
        renderStatus();
        renderFontChips();
      }
      if (res.ok && (action === 'install' || action === 'sync')) {
        delete $('btn-install').dataset.dirty;
      }

      setStatusBanner({
        level: level,
        action: action,
        summary: summary,
        errorText: res.error || ''
      });
    } catch (e) {
      var msg = (e && e.message) ? e.message : String(e);
      appendLog('[err] ' + msg);
      setStatusBanner({
        level: 'err',
        action: action,
        summary: { level: 'err', okCount: 0, warnCount: 0, errCount: 1, total: 1 },
        errorText: msg
      });
    } finally {
      setBusy(false);
    }
  }

  function switchSideTab(tabName) {
    activeSideTab = tabName === 'log' ? 'log' : 'preview';
    var isPreview = activeSideTab === 'preview';
    $('side-tab-preview').setAttribute('aria-selected', isPreview ? 'true' : 'false');
    $('side-tab-log').setAttribute('aria-selected', isPreview ? 'false' : 'true');
    if (isPreview) {
      $('side-panel-preview').removeAttribute('hidden');
      $('side-panel-log').setAttribute('hidden', '');
    } else {
      $('side-panel-log').removeAttribute('hidden');
      $('side-panel-preview').setAttribute('hidden', '');
    }
    var openLogBtn = $('btn-status-open-log');
    if (openLogBtn && lastBannerState) {
      if (isPreview) openLogBtn.removeAttribute('hidden');
      else openLogBtn.setAttribute('hidden', '');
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
        applyDensityForViewport();
      });
    });

    document.querySelectorAll('[data-side-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSideTab(btn.getAttribute('data-side-tab'));
        applyDensityForViewport();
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
      scheduleFitAppWindow(true);
    });

    window.addEventListener('resize', function () {
      applyDensityForViewport();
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

    $('seg-recovery').querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('btn-install').dataset.dirty = '1';
        recoveryMode = btn.getAttribute('data-val');
        setSegValue('seg-recovery', recoveryMode);
      });
    });

    $('btn-install-font').addEventListener('click', async function () {
      if (busy) return;
      var fam = (settings.fontName || '').trim();
      setBusy(true, 'btn-install-font');
      switchSideTab('log');
      appendRunDivider(getActionLabel('install-font') + ': ' + fam);
      appendLog('[info] ' + I18N[guiLang].installingFont.replace('{font}', fam));
      setStatusBanner({ level: 'running', action: 'install-font' });
      try {
        var res = await postJson('/api/install-font', { family: fam });
        if (res.ok) {
          appendLog('[ok] ' + I18N[guiLang].fontInstalledOk.replace('{font}', fam));
          setStatusBanner({
            level: 'ok',
            action: 'install-font',
            summary: { level: 'ok', okCount: 1, warnCount: 0, errCount: 0, total: 1 }
          });
          await refreshState();
        } else {
          var errMsg = res.error || 'Font install failed';
          appendLog('[err] ' + errMsg);
          setStatusBanner({
            level: 'err',
            action: 'install-font',
            summary: { level: 'err', okCount: 0, warnCount: 0, errCount: 1, total: 1 },
            errorText: errMsg
          });
        }
      } catch (e) {
        var msg = e && e.message ? e.message : String(e);
        appendLog('[err] ' + msg);
        setStatusBanner({
          level: 'err',
          action: 'install-font',
          summary: { level: 'err', okCount: 0, warnCount: 0, errCount: 1, total: 1 },
          errorText: msg
        });
      } finally {
        setBusy(false);
        var instBtn = $('btn-install-font');
        var lbl = instBtn ? instBtn.querySelector('[data-i18n="installFontBtn"]') : null;
        if (lbl) lbl.textContent = I18N[guiLang].installFontBtn;
      }
    });

    $('btn-install').addEventListener('click', function () {
      var mode = $('btn-install').dataset.mode === 'sync' ? 'sync' : 'install';
      executeAction(mode, 'btn-install');
    });
    $('btn-launch').addEventListener('click', function () { executeAction('launch-unsloth', 'btn-launch'); });
    $('btn-relaunch').addEventListener('click', function () { executeAction('relaunch-unsloth', 'btn-relaunch'); });
    $('btn-dryrun').addEventListener('click', function () { executeAction('dry-run', 'btn-dryrun'); });
    $('btn-close-app').addEventListener('click', function () { executeAction('close-unsloth', 'btn-close-app'); });
    $('btn-restore').addEventListener('click', function () { executeAction('restore', 'btn-restore'); });
    $('btn-status-open-log').addEventListener('click', function () { switchSideTab('log'); });
    $('btn-status-dismiss').addEventListener('click', clearStatusBanner);
    $('btn-copy-log').addEventListener('click', async function () {
      var text = plainLogLines.join('\n');
      if (!text) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        var btn = $('btn-copy-log');
        btn.textContent = I18N[guiLang].copiedLog;
        setTimeout(function () {
          if ($('btn-copy-log')) $('btn-copy-log').textContent = I18N[guiLang].copyLog;
        }, 1500);
      } catch (e) {}
    });
    $('btn-clear-log').addEventListener('click', function () {
      $('exec-log').innerHTML = '';
      plainLogLines = [];
      var badge = $('log-tab-badge');
      if (badge) badge.setAttribute('hidden', '');
    });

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
    scheduleFitAppWindow(true);
  }).catch(function (e) {
    appendLog('[err] Initial state load failed: ' + (e && e.message ? e.message : String(e)));
    scheduleFitAppWindow(true);
  });
})();
