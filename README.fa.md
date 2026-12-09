<div dir="rtl">

# فارسی‌ساز Unsloth Studio (Unsloth RTL)

[English (README.md)](README.md)

ابزار Unsloth RTL پشتیبانی هوشمند از راست‌به‌چپ (RTL/LTR)، تایپوگرافی استاندارد فارسی با پیش‌فرض وزیرمتن (`Vazirmatn`)، ترجمه اختیاری رابط کاربری و محیط گرافیکی مدیریت (GUI) را روی ویندوز برای نسخه دسکتاپ Unsloth Studio و نسخه وب (`localhost:8888`) فراهم می‌کند.

## تصاویر محیط گرافیکی

![پیش‌نمایش زنده در محیط گرافیکی Unsloth RTL](docs/screenshots/gui-preview.png)

![گزارش رنگی اجرا در محیط گرافیکی Unsloth RTL](docs/screenshots/gui-logs.png)

## قابلیت‌ها

- تشخیص هوشمند جهت RTL/LTR برای هر پاراگراف، لیست‌های Markdown (ساختار Streamdown)، پیام‌های کاربر و بخش تفکر مدل (Reasoning)، همراه با نادیده‌گرفتن نام فایل، آدرس وب، ایموجی و بولت در ابتدای خط.
- رأی‌گیری بین سلول‌های جدول تا ستون‌های عددی یا انگلیسی اول جدول باعث چپ‌چین شدن ردیف‌های فارسی نشوند.
- حفظ جهت LTR و فونت monospace برای بلوک‌های کد، خروجی ابزارها و فرمول‌های ریاضی `KaTeX` و MathJax.
- اعمال فونت فارسی (پشتیبانی از نسخه‌های Variable و Static از وزن نازک تا بسیار ضخیم)، صفر کردن `letter-spacing` در تیترهای فارسی و نمایش اختیاری اعداد فارسی (`ss01`).
- افزودن دکمه `RTL فارسی` در سایدبار اصلی برنامه بالای بخش تنظیمات همراه با پنل شناور، ۴ پروفایل آماده (`استاندارد`، `فارسی کامل`، `مطالعه`، `توسعه‌دهنده`) و همگام‌سازی زنده تنظیمات.
- محیط گرافیکی نصب و مدیریت (`install-gui.cmd`) شامل پیش‌نمایش زنده چت، نصب تک‌کلیکی ۸ فونت آزاد فارسی (`Vazirmatn`، `Estedad`، `Shabnam`، `Sahel`، `Mikhak`، `Samim`، `Parastoo`، `Tanha`) روی ویندوز، بنر وضعیت لحظه‌ای و گزارش رنگی اجرا.

## پیش‌نیازها

- ویندوز ۱۰ یا ویندوز ۱۱
- Node.js نسخه ۲۲ یا جدیدتر در `PATH`
- برنامه Unsloth Studio Desktop یا نسخه وب Unsloth

## راهنمای نصب

### روش اول: نصب با محیط گرافیکی (پیشنهادی)

۱. مخزن را کلون یا دانلود کنید و وارد پوشه آن شوید:

```powershell
git clone https://github.com/Prot0nX/unsloth-rtl.git
cd unsloth-rtl
```

۲. روی فایل `install-gui.cmd` دابل‌کلیک کنید یا در ترمینال بزنید:

```powershell
npm run gui
```

۳. پروفایل و فونت فارسی دلخواه را انتخاب کنید. اگر فونت انتخاب‌شده روی ویندوز نباشد، دکمه «نصب برای ویندوز» همان‌جا ظاهر می‌شود.
۴. دکمه «نصب و فعال‌سازی فارسی‌ساز» (یا پس از نصب اولیه «ذخیره و اعمال زنده») را بزنید و نتیجه مرحله‌به‌مرحله را در تب گزارش اجرا ببینید.
۵. روی «اجرای Unsloth» کلیک کنید یا برنامه را از شورتکات به‌روزشده دسکتاپ و استارت‌منو باز کنید.

### روش دوم: نصب از خط فرمان

برای نصب با تنظیمات پیش‌فرض روی `install.cmd` دابل‌کلیک کنید یا اسکریپت `Patch-UnslothRTL.ps1` را با پارامتر دلخواه اجرا کنید:

```powershell
# نصب پیش‌فرض (پروفایل استاندارد، فونت Vazirmatn، پچ نسخه وب و نگهبان آپدیت)
.\install.cmd

# نصب با پروفایل فارسی کامل، ترجمه رابط کاربری و اعداد فارسی
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -Preset full-fa -Font Vazirmatn -LocalizeUi -PersianDigits

# همگام‌سازی تنظیمات بدون تغییر شورتکات‌ها
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -SyncOnly

# تست بدون اعمال تغییر روی فایل‌های Unsloth
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -DryRun

# بررسی وضعیت نصب، سرویس CDP، شورتکات‌ها و نگهبان آپدیت
npm run status
```

سایر سوئیچ‌های کاربردی `Patch-UnslothRTL.ps1`: `-NoWebPatch`، `-NoAutoGuard`، `-Launch`، `-DesktopPath <exe>` و `-DistDir <path>`.

## کلیدهای میانبر داخل Unsloth

| کلید میانبر | عملکرد |
| :--- | :--- |
| `Ctrl+Alt+Shift+S` | باز و بسته کردن پنل تنظیمات فارسی‌ساز |
| `Ctrl+Alt+Shift+R` | روشن و خاموش کردن سریع RTL |
| `Ctrl+Alt+Shift+D` | کپی گزارش عیب‌یابی در کلیپ‌بورد |

## نحوه کار

نصّاب فایل‌های اجرایی فارسی‌ساز را بدون دستکاری فایل `unsloth-studio.exe` در مسیر `%LOCALAPPDATA%\unsloth-rtl` قرار می‌دهد. لانچر بی‌صدای `launch-unsloth-rtl.vbs` برنامه Unsloth Studio را با متغیر `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` روی پورت محلی `19229` اجرا می‌کند و سرویس پس‌زمینه `tools/cdp-daemon.js` اسکریپت `unsloth-rtl.js` را به‌صورت زنده به پنجره‌های فعال تزریق می‌کند.

در صورت شناسایی نسخه وب (`studio\frontend\dist\index.html`)، فایل `index.html.fa-orig` به‌عنوان نسخه پشتیبان ذخیره می‌شود و فایل‌های محلی `/unsloth-rtl.js` و `/unsloth-rtl-config.json` با رعایت قواعد CSP به صفحه اضافه می‌شوند. همچنین یک تسک کاربری با نام `UnslothRTL-AutoGuard` (و در صورت محدودیت دسترسی، کلید `HKCU\...\Run`) پس از به‌روزرسانی‌های Unsloth شورتکات‌ها و پچ وب را بازسازی می‌کند.

## حذف و بازگردانی به حالت اولیه

برای حذف کامل فارسی‌ساز یکی از روش‌های زیر را انجام دهید:

- باز کردن `install-gui.cmd` و کلیک روی دکمه «حذف و بازگردانی»
- دابل‌کلیک روی فایل `uninstall.cmd`
- اجرای `npm run uninstall-rtl` (یا `.\Patch-UnslothRTL.ps1 -Restore`)

فرآیند حذف، اسکریپت زنده را از پنجره‌های باز پاک می‌کند، سرویس CDP را متوقف می‌سازد، تسک نگهبان آپدیت را برمی‌دارد، شورتکات‌های اصلی و فایل `index.html.fa-orig` را برمی‌گرداند و پوشه `%LOCALAPPDATA%\unsloth-rtl` را پاک می‌کند.

## توسعه و تست

این پروژه بدون وابستگی خارجی npm و تنها با ماژول‌های داخلی Node.js اجرا می‌شود:

```powershell
# ساخت فایل تجمیعی payload/unsloth-rtl.js از پوشه src/payload
npm run build

# اجرای تست‌های واحد
npm test

# اجرای محیط گرافیکی مدیریت
npm run gui
```

## مجوز انتشار

تحت مجوز MIT منتشر شده است. فایل [LICENSE](LICENSE) را ببینید.

</div>
