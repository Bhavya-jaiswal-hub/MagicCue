---
name: "MagicCue — Creative Studio Design System"
description: "A precision-crafted dark-and-light neutral design system anchored by Electric Violet (#7957FF) for MagicCue's AI image editing SaaS platform."
---

## Overview

MagicCue is an AI-powered image editing SaaS platform built for creators, designers, marketers, and teams who want studio-grade image transformations in seconds. The visual language balances **Linear-grade precision** with **creative studio warmth**: crisp neutral surfaces (`#F7F8FA` and `#FFFFFF` in light mode; `#111318` deep charcoal and `#090B10` almost black in dark mode for the Image Editor Workspace) keep the user's imagery as the undisputed hero, while **Electric Violet (`#7957FF`)** and **Soft Purple (`#A78BFA`)** signal AI intelligence, active tools, and primary actions.

- **Light Mode (Marketing, Dashboard, Projects, Settings):** Clean `#F7F8FA` soft canvas with `#FFFFFF` elevated cards, subtle `1px` borders, and deep `#111318` typography.
- **Dark Mode (AI Image Editor Workspace):** Focused `#090B10` outer frame and `#111318` tool panels with `#1B1E27` elevated controls so photographs and transparent checkerboard previews read with true color accuracy.

## Colors

The palette pairs high-contrast neutral surfaces with Electric Violet (`#7957FF`) and Soft Purple (`#A78BFA`) for primary CTAs, active tool states, and AI processing indicators. A subtle violet-to-blue accent (`#7957FF` to `#3B82F6`) is reserved strictly for MagicCue's brand mark and flagship AI action highlights.

- **Do:** Pair every surface with its matching `on-` token; keep purple focused on primary actions, active tool selections, and AI transformation badges; use semantic status colors (`success`, `warning`, `error`) exclusively for processing states.
- **Don't:** Use excessive gradients across cards or backgrounds; place decorative neon blobs behind UI; or use pure `#000000` for dark mode panels.

```yaml
colors:
  electric-violet: "#7957FF"
  soft-purple: "#A78BFA"
  deep-charcoal: "#111318"
  almost-black: "#090B10"
  soft-background: "#F7F8FA"
  accent-blue: "#3B82F6"
  success: "#10B981"
  warning: "#F59E0B"
  light:
    primary: "#6039E5"
    on-primary: "#FFFFFF"
    primary-container: "#7957FF"
    on-primary-container: "#FFFFFF"
    secondary: "#61539F"
    on-secondary: "#FFFFFF"
    secondary-container: "#EDE9FE"
    on-secondary-container: "#3B2884"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F8FA"
    on-background: "#111318"
    surface: "#F7F8FA"
    surface-dim: "#E2E4EA"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F3F7"
    surface-container: "#EAECEF"
    surface-container-high: "#E2E5EB"
    surface-container-highest: "#D8DCE4"
    on-surface: "#111318"
    surface-variant: "#E6DFF5"
    on-surface-variant: "#4B505C"
    outline: "#737887"
    outline-variant: "#E2E5EB"
    inverse-surface: "#111318"
    inverse-on-surface: "#F7F8FA"
  dark:
    primary: "#A78BFA"
    on-primary: "#1C0062"
    primary-container: "#7957FF"
    on-primary-container: "#FFFFFF"
    secondary: "#CABEFF"
    on-secondary: "#32236D"
    secondary-container: "#2B2548"
    on-secondary-container: "#D8CEFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#090B10"
    on-background: "#F1F3F7"
    surface: "#111318"
    surface-dim: "#090B10"
    surface-bright: "#252935"
    surface-container-lowest: "#090B10"
    surface-container-low: "#151820"
    surface-container: "#1B1E27"
    surface-container-high: "#252935"
    surface-container-highest: "#303544"
    on-surface: "#F1F3F7"
    surface-variant: "#282C38"
    on-surface-variant: "#9CA3AF"
    outline: "#6B7280"
    outline-variant: "#232734"
    inverse-surface: "#F7F8FA"
    inverse-on-surface: "#111318"
```

## Typography

MagicCue uses **Inter** across all headings, UI controls, and body copy for crisp legibility at every density, paired with **Red Hat Mono** for image dimensions, pixel values, file sizes, and keyboard shortcuts. All numeric readouts (zoom percentages, dimensions, compression savings) use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.4px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.9px
  display-md-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Marketing and dashboard views use a **12-column fluid grid** (`max-w-7xl` / `1280px` container) with `24px` page margins on desktop and `16px` on mobile. The User Dashboard uses a persistent `256px` left sidebar on desktop that collapses to a slide-over drawer on tablet/mobile. The AI Image Editor Workspace uses a **3-column studio shell**: a `72px` compact tool rail on the left, a flexible centered image canvas, and a `320px` tool inspector on the right; on mobile (`375px`), tool controls collapse into a bottom sheet.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

MagicCue uses **crisp 1px hairline borders** (`outline-variant`) paired with **subtle, diffused ambient shadows** on elevated surfaces like dropdowns, floating canvas toolbars, and primary cards. In the dark-mode Editor Workspace, hierarchy is conveyed through tonal surface stepping (`#090B10` canvas void -> `#111318` sidebars -> `#1B1E27` inspector controls) rather than heavy drop shadows.

## Shapes

Rounded corners follow a consistent 4px-stepped geometry: `8px` (`DEFAULT`) for buttons, inputs, and tool tiles; `12px` (`md`) for dashboard cards and preview thumbnails; `16px` (`lg`) for upload dropzones, modals, and editor panels; and `9999px` (`full`) for status pills and avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and responsive, reinforcing a pro-grade creative tool. Hover and tool-selection transitions complete in `120ms`, while drawers, modals, and AI processing overlays enter over `220ms` with a decelerating curve. Nothing loops decoratively; only active AI processing indicators animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, capable, and encouraging — never salesy or buzzword-heavy. Focus on what the creator can do right now.
- **Capitalisation:** Sentence case for headings, labels, and descriptions; concise Title Case for primary tool names (`Background Removal`, `Format Converter`).
- **Button labels:** Clear verb-noun actions (`Remove Background`, `Download PNG`, `Upload Image`, `Apply Resize`).
- **Metrics & units:** Always use `tabular-nums` with explicit units (`1920 × 1080 px`, `2.4 MB -> 412 KB`, `84% saved`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Slider** → `@components/slider.html` — `slider-continuous`, `slider-discrete`, `slider-range`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
