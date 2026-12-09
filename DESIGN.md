# DESIGN.md — Unsloth RTL GUI Manager

## 1. Aesthetic Point of View
- **Reference World**: Unsloth ML Studio instrument console — matte carbon/graphite workbenches paired with crisp 1px hairlines and a single emerald signal hue (`#17b88b`), matching Unsloth Studio's native desktop chrome while speaking natural Persian typography.
- **Surface Polarity**: Dual-theme with Dark Default (`#141516` canvas) and calibrated Tinted Light (`#f6f7f6` canvas).
- **Density**: Balanced Operational — compact, readable desktop installer split (`1.06fr / 0.94fr`) with live interactive chat preview and structured execution log.

## 2. Color Tokens (90% Neutral / 10% Accent)
### Dark Theme (Default)
- `--bg-canvas`: `#141516` — Primary window canvas
- `--bg-surface`: `#1b1d1e` — Cards, header bar, preview shell
- `--bg-subtle`: `#232628` — Hover rows, recessed tracks, preview wells
- `--fg-primary`: `#f2f4f3` — Primary ink (contrast on canvas > 15:1)
- `--fg-secondary`: `#adb5b1` — Supporting labels and hints (>= 7:1)
- `--fg-muted`: `#909a95` — Metadata, captions, tabular values (>= 5:1)
- `--border-hairline`: `rgba(242, 244, 243, 0.11)` — 1px structural dividers
- `--accent`: `#17b88b` — Unsloth Emerald primary action and active switches
- `--accent-fg`: `#061812` — High-contrast ink on `--accent` (>= 7:1)
- `--status-ok`: `#17b88b` — Active / verified status
- `--status-warn`: `#eab308` — Running process / attention notice
- `--status-err`: `#ef4444` — Error / validation alert

### Light Theme
- `--bg-canvas`: `#f6f7f6` — Primary window canvas
- `--bg-surface`: `#ffffff` — Elevated panels and cards
- `--bg-subtle`: `#ecefed` — Recessed wells and hover rows
- `--fg-primary`: `#141716` — Primary ink (> 16:1)
- `--fg-secondary`: `#444d49` — Supporting labels (>= 7:1)
- `--fg-muted`: `#55605b` — Metadata and captions (>= 5.5:1)
- `--border-hairline`: `rgba(20, 23, 22, 0.12)` — 1px structural dividers
- `--accent`: `#0d7d5e` — Accessible Emerald on light surfaces
- `--accent-fg`: `#ffffff` — Crisp white text on `--accent` (>= 5:1)

## 3. Typography & Optical Rules
- **Body / UI Font**: `'Vazirmatn'`, `'Tahoma'`, `'Segoe UI'`, `system-ui`, `sans-serif`; zero `letter-spacing` on Arabic/Persian script (`letter-spacing: 0`) and `line-height: 1.65` for Persian prose.
- **Monospace Font**: `'JetBrains Mono'`, `'Cascadia Code'`, `ui-monospace`, `monospace` with `font-variant-numeric: tabular-nums`.
- **Rendered sizes**: 5 sizes (`11.5px` meta, `12.5px` body/controls, `13.5px` card titles, `15px` preview prose, `17px` app title) + mono.
- **Weights**: 3 weights (`400`, `500`, `600`).

## 4. Spatial Grid & Geometry
- **Max Container**: `1080px` desktop window (`clamp(320px, 100%, 1080px)`), zero unintended horizontal overflow down to `320px`.
- **Primary Layout Motif**: Two-column operational split (`controls-pane` + `preview/log-pane`) collapsing cleanly to single column below `880px`.
- **Corner Radius Scale**: `6px` small inputs/tags, `8px` buttons/segmented items, `10px` inner preview cards, `14px` outer panels (`R_outer = R_inner + padding`).
- **Blur Budget**: `0` backdrop-blur surfaces; solid tonal steps + 1px hairlines.

## 5. Motion & Affordances
- **Curve & Timing**: `cubic-bezier(0.22, 1, 0.36, 1)` — `140ms` color/background/border/transform transitions only (`transition: all` banned).
- **Interactive States**: Subtle tonal hover shift, `translateY(1px)` active press on buttons, `2px solid var(--accent)` with `2px` offset on `:focus-visible`, full `prefers-reduced-motion: reduce` support.

## 6. Anti-Patterns Specific to This Brand
- Never use emojis as UI icons or status indicators; use crisp 16px SVG stroke icons.
- Never apply non-zero `letter-spacing` or italic styles to Persian/Arabic text.
- Never hardcode physical `left`/`right` margins or paddings where logical `inline-start`/`inline-end` belong.
