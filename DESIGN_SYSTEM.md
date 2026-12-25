# ROUTER Globe — Locked Design System (Theme B · Departments)

> Product rebrand (explicit owner instruction, 2026-12-25): OPSYNTA → ROUTER
> ("The Neutral Operating Network for Freight"). Layout, palette and globe
> rendering stay pinned; see `docs/AUDIT_ROUTER_MIGRATION_PLAN.md`.

This file pins the approved visual style so future edits do not drift. The single source
of truth in code is `src/styles/global.css` (design tokens in `:root`) and
`src/components/GlobeView.tsx` (globe shaders / atmosphere).

Reference: **`Logistics Dashboard Design System.pdf` — Theme B (Departments)**.

> Do not re-skin the app, change the accent palette, swap the font, or re-tune the globe
> shaders / camera framing without an explicit design decision. The light theme is
> intentionally disabled (sun toggle is inactive).
> Font exception (explicit owner decision, 2026-12-25): Outfit replaced by Google Sans.

## 1. Colour tokens

| Role | Token | Value |
|---|---|---|
| Page canvas | `--bg-0` | `#050507` |
| Sidebar rail | `--rail` | `#302D40` |
| Stat cards / panels | `--surface` (`--bg-1`, `--panel`) | `#111A2B` |
| Search / finance chips | `--surface-2` | `#121E2E` |
| Input wells | `--input` | `#0C111B` |
| Primary blue | `--primary` (hover `--primary-hi`) | `#3D5CFE` (`#5470FF`) |
| Success green | `--success` (deep `--success-deep`) | `#93DC73` (`#7BC95C`) |
| Warning amber | `--warning` (deep `--warning-deep`) | `#FFB033` (`#E59838`) |
| Neutral | `--neutral` | `#4D496C` |
| Premium fill / text | `--premium` / `--premium-text` | `#486E2E` / `#A8E063` |
| Globe glow / atmosphere | `--globe-glow` (`--blue-sky`) | `#5AA9E6` |
| Text | `--text` | `#FFFFFF` |
| Muted text | `--text-dim` | `#8A8FA3` |
| Faint text | `--text-faint` | `#5E6478` |
| Soft text | `--text-soft` | `#C9CDDA` |
| Borders | `--line` / `--hairline` / `--glass-border` | `rgba(255,255,255,.10 / .07 / .08)` |
| Panels (translucent) | `--glass` / `--glass-strong` | `rgba(17,26,43,.82 / .95)` |
| Donut track | `--donut-track` | `rgba(255,255,255,.12)` |

Legacy alias tokens (`--lime`, `--blue`, `--amber`, `--gold`, `--accent`, …) point at the
same values so inline styles stay on-palette. **No light theme.** No second accent hue.

Body background is layered on the canvas: a wide `#111A2B` radial pool centred behind the
globe, a soft `rgba(90,169,230,.13)` cyan halo, then `--bg-0`.

## 2. Typography — Google Sans

Font family: `'Google Sans'` (self-hosted Regular 400 in `public/fonts/GoogleSans.ttf`,
declared via `@font-face` in `global.css`), covering Latin **and** Arabic glyphs in one
file for both UI languages. Heavier weights (500/600/700) are browser-synthesised from
the Regular face — the locally installed source file is a single static Regular face
(usWeightClass 400, no `fvar` axis). Fallbacks: Outfit, General Sans, DM Sans, Inter,
system sans, Noto Sans Arabic. No other font package is used; `@fontsource/outfit`
was removed on 2026-12-25.

| Level | Weight | Size | Notes |
|---|---|---|---|
| Page title (`.header-title h1`) | 400 | 28px (responsive down to 18px) | "Global View" |
| Brand wordmark (`.brand-word`) | 500 | 17px | "Opsynta" top-left |
| Section title | 500 | 17px | Card headers |
| Large metric | 400 | 28px | Tabular numerals |
| Body | 400 | 12px | Default |
| Caption / delta | 400 | 10px | Secondary data |
| Overline | 600 | 13px (small chips 9–10px) | UPPERCASE + tracking |

## 3. Layout & shape

- Icon rail width `--rail-w: 60px` (`56px` ≤ 880px), background `#302D40`.
- 4px spacing grid; gutter scale 12 / 16 / 22px.
- Cards radius `--radius: 10px`; inputs `--radius-sm: 6px`; pills, toggles, chips and the
  mode switch are fully rounded (`999px`).
- Thin low-opacity white borders; one soft shadow `--shadow: 0 10px 26px rgba(0,0,0,.24)`.
- Header layout (left → right): **Opsynta brand** (cyan glow dot + wordmark + hairline
  separator) → back button → `Global View` title + breadcrumb → search + KPI pills →
  `PREMIUM` pill + avatar menu. ≤ 980px the separator is hidden and the wordmark shrinks;
  ≤ 560px the breadcrumb is hidden so the brand, title and avatar never collide.
- Data semantics: every KPI total, delta, donut and bar is computed live in the store from
  approved records — no hardcoded reference numbers. Demo data stays labelled
  `DEMO DATA — illustrative` everywhere.

## 4. Globe style (pinned)

The 3D Earth uses `globe.gl` / three.js with a custom night-side look. Treat these values
as locked:

- **Base textures:** `/textures/earth-night.jpg` + topology bump `/textures/earth-topology.png`
  (mobile profile swaps to `/textures/mobile/earth-night.webp` + mobile bump).
- **Atmosphere:** `showAtmosphere(true)`, `atmosphereColor('#5AA9E6')`,
  `atmosphereAltitude(0.24)`.
- **Halo / rim colour:** `uHalo = new THREE.Color('#5AA9E6')` in the custom shader.
- **Contour boost in the fragment shader:** shaded `line` term multiplied by `0.42`,
  added as `vec3(0.30, 0.56, 0.90) * line * 0.42` so coastlines/borders read as a cyan-blue
  cartographic glow over the dark globe.
- **Starfield:** `.globe-stage::before` star layer at `opacity: 0.85` with a radial mask
  fading to the canvas vignette; an inner vignette (`.globe-stage::after` / canvas edge)
  keeps the globe framed.
- **Markers / arcs:** destination markers pulse with bright core + halo; routes are thin
  arcs (sea route primary blue `#3D5CFE`, air route warm, info/alert markers amber/cyan
  per legend). Marker/route colours are token-driven.
- **Camera:** `defaultPov()` in `GlobeView.tsx` sets the hero framing (Americas / Atlantic
  centred) and pulls back on narrow viewports; used on init and on reset. Zoom clamp max
  `7.2`. 2D fallback (`FlatMap.tsx`) centres on the callout / primary lane pin via
  `homeView()` on mount and reset.
- **Sound toggle, zoom cluster, coordinate readout, legends** keep their positions from the
  final 1440×900 / 1280×720 / 1024×768 / 390×844 verified layouts.

## 5. Components quick reference

- **Header:** `src/components/hud/Header.tsx`; brand block `.header-brand` (first child of
  `.header-left`).
- **Icon rail:** `IconRail.tsx` — active item is a solid white pill with the globe glyph.
- **Stat column / Activities panel:** `#111A2B` cards, donut rings using primary / success
  / warning; bars for *Intelligence — Share by category* (computed percentages).
- **Quick Intelligence Input:** `QuickInput.tsx` + `ReviewModal.tsx`; AI/rule engine chip
  `.engine-chip` (`.engine-llm` premium green, `.engine-rules` neutral).
- **Records panel:** `RecordsPanel.tsx` — header row 1 title + close, row 2
  `RESTORE DEMO` / `CLEAR ALL`.

## 6. Guardrails

1. Never introduce a new primary/accent hue; use the tokens above.
2. Never hardcode KPI numbers, percentages or donut values in JSX.
3. Never enable a light theme or re-activate the sun toggle.
4. Keep the Google Sans font (owner decision 2026-12-25, replacing Outfit); do not add other font packages.
5. Globe shader constants, atmosphere colour and `defaultPov()` framing are pinned — change
   only with an explicit design request, and update this file if so.
