# Unsloth RTL

[نسخه فارسی (README.fa.md)](README.fa.md)

Unsloth RTL adds automatic Persian and Arabic RTL layout, custom Persian typography (`Vazirmatn` by default), optional UI translation, and a local management GUI to Unsloth Studio Desktop and Unsloth Web UI (`localhost:8888`) on Windows.

## Screenshots

![Unsloth RTL GUI live preview](docs/screenshots/gui-preview.png)

![Unsloth RTL GUI execution log](docs/screenshots/gui-logs.png)

## What it does

- Detects mixed Persian/Arabic and English text per paragraph, Streamdown Markdown list, user message, and reasoning block, and ignores leading filenames, URLs, emojis, and bullets when choosing direction.
- Votes on table cell content so tables with numeric or English ID columns keep the right direction for Persian rows.
- Keeps code blocks, tool call arguments and results, and `KaTeX` or MathJax formulas `LTR` and monospace.
- Applies `Vazirmatn` (variable or static weights from Regular through Black) across the Unsloth root tokens, message threads, composer input, and headings, resets RTL heading `letter-spacing` to zero, and supports optional `ss01` Persian digits.
- Adds a native sidebar toggle (`RTL فارسی`) above settings along with an in-app draggable control panel, four presets (`Standard`, `Full Persian`, `Reading`, `Dev`), and live sync across tabs.
- Includes a local desktop GUI manager (`install-gui.cmd`) with a real-time miniature chat preview, one-click installation of eight SIL OFL Persian fonts (`Vazirmatn`, `Estedad`, `Shabnam`, `Sahel`, `Mikhak`, `Samim`, `Parastoo`, `Tanha`), custom font input, execution status banner, and color-coded operation logs.

## Requirements

- Windows 10 or Windows 11
- Node.js 22 or newer on `PATH`
- Unsloth Studio Desktop and/or Unsloth Studio Web UI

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

3. Choose a preset and Persian font (if the selected font is missing on Windows, click "Install to Windows").
4. Click "Install & Activate" (or "Save & Sync Live" after initial setup). Review the execution log tab to confirm every step passed.
5. Click "Launch Unsloth", or launch Unsloth Studio from your updated Desktop or Start Menu shortcut.

### Command line

Double-click `install.cmd` for default settings, or run `Patch-UnslothRTL.ps1` with parameters:

```powershell
# Install with defaults (Standard preset, Vazirmatn, Web UI patch, Auto-Guard)
.\install.cmd

# Install Full Persian profile with UI translation and Persian digits
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -Preset full-fa -Font Vazirmatn -LocalizeUi -PersianDigits

# Sync settings only without recreating shortcuts
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -SyncOnly

# Preview the build and patch without writing to Unsloth files
powershell -NoProfile -ExecutionPolicy Bypass -File .\Patch-UnslothRTL.ps1 -DryRun

# Check installation, daemon, shortcut, and Auto-Guard status
npm run status
```

Useful `Patch-UnslothRTL.ps1` switches: `-NoWebPatch`, `-NoAutoGuard`, `-Launch`, `-DesktopPath <exe>`, and `-DistDir <path>`.

## Keyboard shortcuts

Shortcuts work inside Unsloth Studio Desktop and Web UI when focus is active in the window:

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+Alt+Shift+S` | Toggle the in-app RTL settings panel |
| `Ctrl+Alt+Shift+R` | Toggle RTL mode on or off |
| `Ctrl+Alt+Shift+D` | Copy a diagnostic report to clipboard |

## How it works

The installer stages runtime files under `%LOCALAPPDATA%\unsloth-rtl` without modifying `unsloth-studio.exe`. A silent launcher (`launch-unsloth-rtl.vbs`) starts Unsloth Studio with `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS` pointing to local CDP port `19229`, while `tools/cdp-daemon.js` watches open WebView2 pages and injects or updates `unsloth-rtl.js` live.

When Unsloth Web UI (`studio\frontend\dist\index.html`) is found, the patcher injects local `/unsloth-rtl.js` and `/unsloth-rtl-config.json` references using a reversible backup (`index.html.fa-orig`) that respects strict CSP rules. A user-level Scheduled Task named `UnslothRTL-AutoGuard` (with a `HKCU\...\Run` fallback when scheduled task registration is restricted) restores shortcuts and Web UI patches after Unsloth updates.

## Uninstall and restore

You can revert all changes in any of three ways:

- Open `install-gui.cmd` and click "Restore Original".
- Double-click `uninstall.cmd`.
- Run `npm run uninstall-rtl` (or `.\Patch-UnslothRTL.ps1 -Restore`).

Uninstalling removes live injections from open windows, stops the CDP daemon, removes the `UnslothRTL-AutoGuard` task, restores original Desktop and Start Menu shortcuts, restores `index.html.fa-orig` in Web UI, and deletes `%LOCALAPPDATA%\unsloth-rtl`.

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
