# Unsloth RTL

[نسخه فارسی (README.fa.md)](README.fa.md)

Unsloth RTL adds automatic Persian and Arabic RTL layout, Persian typography (`Vazirmatn` by default), optional UI translation, and a local management GUI to Unsloth Studio on Windows. All files stay outside Unsloth's own installation directory so updates do not remove it.

## How v2 survives Unsloth updates

Version 2 does not edit files inside Unsloth Studio or `frontend/dist`, and it does not replace shortcuts with `.vbs` wrappers:

1. Per-app WebView2 registry policy: the installer writes `--remote-debugging-port=19229 --remote-allow-origins=*` for `unsloth-studio.exe` under `HKCU\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments`. Because this lives in the current user's registry, WebView2 keeps CDP enabled whether Unsloth starts from a shortcut, a pinned taskbar icon, or its own updater. No administrator rights are needed.
2. External runtime and background daemon: runtime files are staged in `%LOCALAPPDATA%\unsloth-rtl`, and `cdp-daemon.js` starts silently at sign-in via `HKCU\Software\Microsoft\Windows\CurrentVersion\Run\UnslothRTL-Daemon`.
3. Update Guardian: `guardian.js` tracks the size and modification time of `unsloth-studio.exe`. If Unsloth is running without CDP (for example, when installed while the app was already open), the Guardian repairs the WebView2 policy and follows your recovery setting (`auto`, `prompt`, or `off`). In `auto` mode, it restarts Unsloth once only when the binary changed within the last 3 minutes; otherwise it shows a confirmation dialog in Persian.
4. Automatic v1 cleanup: upgrading from v1 restores any `launch-unsloth-rtl.vbs` shortcuts back to `unsloth-studio.exe` and removes leftover `index.html.fa-orig` and `UNSLOTH_RTL_START` artifacts without overwriting newer `index.html` files.

## Screenshots

![Unsloth RTL GUI live preview](docs/screenshots/gui-preview.png)

![Unsloth RTL GUI execution log](docs/screenshots/gui-logs.png)

## Features

- Detects mixed Persian/Arabic and English text per paragraph, Streamdown Markdown list, user message, and reasoning block, ignoring leading filenames, URLs, emojis, and bullets when choosing direction.
- Votes on table cell content so tables with numeric or English ID columns keep the right direction for Persian rows.
- Keeps code blocks, tool call arguments and results, and `KaTeX` or MathJax formulas `LTR` and monospace.
- Applies `Vazirmatn` (variable or static weights from Regular through Black) across the Unsloth root tokens, message threads, composer input, and headings, resets RTL heading `letter-spacing` to zero, and supports optional `ss01` Persian digits.
- Adds a sidebar toggle (`RTL فارسی`) above settings along with an in-app draggable control panel, four presets (`Standard`, `Full Persian`, `Reading`, `Dev`), and live sync across tabs.
- Includes a local desktop GUI manager (`install-gui.cmd`) with a live chat preview, one-click installation of eight SIL OFL Persian fonts (`Vazirmatn`, `Estedad`, `Shabnam`, `Sahel`, `Mikhak`, `Samim`, `Parastoo`, `Tanha`), custom font input, execution status banner, and color-coded operation logs.

## Requirements

- Windows 10 or Windows 11
- Node.js 22 or newer on `PATH`
- Unsloth Studio Desktop

## Installation

### Desktop GUI (recommended)

1. Clone this repository or download it as a ZIP archive:

```powershell
git clone https://github.com/Prot0nX/unsloth-rtl.git
cd unsloth-rtl
```

2. Double-click `install-gui.cmd`, or start it from a terminal:

```powershell
npm run gui
```

3. Choose a preset, recovery mode (`Auto`, `Prompt`, or `Off`), and Persian font. If the selected font is missing on Windows, click "Install to Windows".
4. Click "Install & Activate" (or "Save & Sync Live" after initial setup) and check the execution log tab.
5. Start Unsloth normally from any shortcut or click "Launch Unsloth" (or "Relaunch to Activate" if Unsloth was already running without CDP).

### Command line

Double-click `install.cmd` for default settings, or run `Patch-UnslothRTL.ps1` with parameters:

```powershell
# Install with defaults (Standard preset, Vazirmatn, Auto recovery, HKCU Run auto-start)
.\install.cmd

# Install Full Persian profile with UI translation and Persian digits
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -Preset full-fa -Font Vazirmatn -LocalizeUi -PersianDigits

# Sync settings only
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -SyncOnly

# Preview build, WebView2 policy, and Guardian policy without modifying the system
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -DryRun

# Check installation, WebView2 policy, daemon, Guardian, and live CDP status
npm run status
```

Other `Patch-UnslothRTL.ps1` switches: `-Recovery <auto|prompt|off>`, `-NoAutoStart`, `-Launch`, and `-DesktopPath <exe>`.

## Keyboard shortcuts

Shortcuts work inside Unsloth Studio when the window has focus:

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+Alt+Shift+S` | Toggle the in-app RTL settings panel |
| `Ctrl+Alt+Shift+R` | Toggle RTL mode on or off |
| `Ctrl+Alt+Shift+D` | Copy a diagnostic report to clipboard |

## Uninstall and restore

You can revert all changes in three ways:

- Open `install-gui.cmd` and click "Restore Original".
- Double-click `uninstall.cmd`.
- Run `npm run uninstall-rtl` (or `.\Patch-UnslothRTL.ps1 -Restore`).

Uninstalling removes live injections from open windows, stops the CDP daemon, deletes the `UnslothRTL-Daemon` auto-start entry and the `unsloth-studio.exe` WebView2 HKCU policy, cleans any leftover v1 shortcuts or `.fa-orig` files, and deletes `%LOCALAPPDATA%\unsloth-rtl`.

## Development

Unsloth RTL uses built-in Node.js modules with zero external npm dependencies:

```powershell
# Assemble payload/unsloth-rtl.js from src/payload/
npm run build

# Run unit tests
npm test

# Open the GUI manager locally
npm run gui
```

## License

MIT. See [LICENSE](LICENSE).
