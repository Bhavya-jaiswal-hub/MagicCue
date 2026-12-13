# MagicCue — Design System Guidelines

> Extracted and verified directly from [magiccue_design_system.md](file:///d:/MagicCue/design/design-system/magiccue_design_system.md) and the exported `tailwind.config` blocks in `design/screens/*/code.html`.

---

## 1. Color Tokens

### Brand & Semantic Accents
| Token | Hex | Usage |
|---|---|---|
| `electric-violet` | `#7957FF` | Primary brand accent, active focus rings, primary containers |
| `soft-purple` | `#A78BFA` | Dark-mode primary interactive accent |
| `deep-charcoal` | `#111318` | Light-mode primary ink; Dark-mode sidebars/surfaces |
| `almost-black` | `#090B10` | Dark-mode Editor outer frame & canvas backdrop |
| `soft-background` | `#F7F8FA` | Light-mode page canvas |
| `accent-blue` | `#3B82F6` | Paired with `electric-violet` strictly in brand mark gradient |
| `success` | `#10B981` | Saved indicators, operational status dots, positive deltas |
| `warning` | `#F59E0B` | Quota warnings, pending/attention states |

### Light Mode Surface & Content Tokens
| Token | Hex | Token | Hex |
|---|---|---|---|
| `light-primary` | `#6039E5` | `light-background` | `#F7F8FA` |
| `light-on-primary` | `#FFFFFF` | `light-surface-container-lowest` | `#FFFFFF` |
| `light-primary-container` | `#7957FF` | `light-surface-container-low` | `#F1F3F7` |
| `light-secondary-container` | `#EDE9FE` | `light-surface-container` | `#EAECEF` |
| `light-on-secondary-container` | `#3B2884` | `light-surface-container-high` | `#E2E5EB` |
| `light-error` | `#BA1A1A` | `light-on-surface` | `#111318` |
| `light-error-container` | `#FFDAD6` | `light-on-surface-variant` | `#4B505C` |
| `light-outline` | `#737887` | `light-outline-variant` | `#E2E5EB` |

### Dark Mode Surface & Content Tokens (Editor & Admin Sidebar)
| Token | Hex | Token | Hex |
|---|---|---|---|
| `dark-primary` | `#A78BFA` | `dark-background` | `#090B10` |
| `dark-on-primary` | `#1C0062` | `dark-surface` | `#111318` |
| `dark-primary-container` | `#7957FF` | `dark-surface-container-low` | `#151820` |
| `dark-secondary-container` | `#2B2548` | `dark-surface-container` | `#1B1E27` |
| `dark-on-secondary-container` | `#D8CEFF` | `dark-surface-container-high` | `#252935` |
| `dark-error` | `#FFB4AB` | `dark-on-surface` | `#F1F3F7` |
| `dark-outline` | `#6B7280` | `dark-on-surface-variant` | `#9CA3AF` |
| `dark-outline-variant` | `#232734` | `dark-surface-variant` | `#282C38` |

---

## 2. Typography Scale

- **UI / Display / Body Font:** `"Inter", sans-serif` (weights: `400`, `500`, `600`, `700`)
- **Monospace Font:** `"Red Hat Mono", monospace` (weight: `500`) — used for dimensions, file sizes, credit counts, and shortcut badges with `tabular-nums`.

| Token | Size | Line Height | Weight | Letter Spacing |
|---|---|---|---|---|
| `display-lg` | `56px` | `62px` | `700` | `-1.4px` |
| `display-lg-mobile` | `32px` | `38px` | `700` | `-0.6px` |
| `display-md` | `40px` | `46px` | `700` | `-0.9px` |
| `headline-lg` | `28px` | `34px` | `700` | `-0.5px` |
| `headline-md` | `22px` | `28px` | `600` | `-0.3px` |
| `title-lg` | `18px` | `24px` | `600` | `-0.2px` |
| `title-md` | `15px` | `22px` | `600` | `-0.1px` |
| `body-lg` | `16px` | `24px` | `400` | `0px` |
| `body-md` | `14px` | `20px` | `400` | `0px` |
| `body-sm` | `12px` | `16px` | `400` | `0px` |
| `label-lg` | `14px` | `20px` | `500` | `0px` |
| `label-md` | `12px` | `16px` | `500` | `0.1px` |
| `label-sm` | `11px` | `14px` | `500` | `0.2px` |
| `mono-sm` | `12px` | `16px` | `500` | `0px` |

---

## 3. Spacing, Border Radius & Motion

### Spacing Tokens
- `gutter-xs`: `4px`
- `gutter-sm`: `8px`
- `gutter-md`: `16px`
- `gutter-lg`: `24px`
- `gutter-xl`: `32px`
- `section`: `64px`
- `page-margin`: `24px`

### Border Radius Tokens
- `sm`: `6px`
- `DEFAULT`: `8px` (buttons, inputs, tool tiles)
- `md`: `12px` (cards, preview thumbnails)
- `lg`: `16px` (dropzones, modals, editor panels)
- `xl`: `24px`
- `full`: `9999px` (pills, avatars)

### Motion Tokens
- `state-change`: `120ms`, `cubic-bezier(0.2, 0, 0, 1)`
- `surface-enter`: `220ms`, `cubic-bezier(0.2, 0, 0, 1)`
- `surface-exit`: `150ms`, `cubic-bezier(0.3, 0, 1, 1)`

---

## 4. Dos and Don'ts
- **Do:** Pair every surface with its matching `on-` token; keep `#7957FF` focused on primary CTAs and active tool states; use `tabular-nums` for all numeric readouts.
- **Don't:** Use pure `#000000` for dark mode panels; use excessive gradients across cards; or place decorative neon blobs behind UI.
