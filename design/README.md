# MagicCue — Google Stitch Design Reference

This directory contains the organized Google Stitch UI/UX exports for **MagicCue – AI Image Editor SaaS**, preserved without modification for frontend reference and React + Tailwind CSS implementation.

> **Source Preservation:** The original extracted Google Stitch folder at [stitch_magiccue_ai_image_editor](file:///d:/MagicCue/stitch_magiccue_ai_image_editor/stitch_magiccue_ai_image_editor) remains untouched.

---

## 1. Overview of MagicCue Designs

MagicCue uses a dual-surface creative studio visual language anchored by **Electric Violet (`#7957FF`)** and **Soft Purple (`#A78BFA`)**:
- **Light Mode (Marketing, Auth, Dashboard, Projects, History, Pricing, Settings):** Soft neutral canvas (`#F7F8FA`) with pure white cards (`#FFFFFF`), `1px` hairline borders (`#E2E5EB`), and `#111318` ink.
- **Dark Mode (AI Image Editor Workspace & Admin Sidebar):** Deep outer void (`#090B10`), `#111318` tool panels, and `#1B1E27` elevated controls so photographs and transparent checkerboards read with true color accuracy.

---

## 2. Original Google Stitch Export Structure

```text
stitch_magiccue_ai_image_editor/
└── stitch_magiccue_ai_image_editor/
    ├── magiccue_design_system.md
    ├── admin_dashboard/code.html
    ├── ai_image_editor_workspace/code.html
    ├── authentication/code.html
    ├── landing_page/code.html
    ├── my_projects/code.html
    ├── pricing/code.html
    ├── processing_history/code.html
    ├── user_dashboard/code.html
    └── user_settings/code.html
```

---

## 3. Screen Inventory

All 9 core application screens and the design system specification were present in the Stitch export:

| Screen Name | Organized Path | Original Stitch Source | Theme |
|---|---|---|---|
| **Landing Page** | [landing-page/code.html](file:///d:/MagicCue/design/screens/landing-page/code.html) | `landing_page/code.html` | Light |
| **Authentication** | [authentication/code.html](file:///d:/MagicCue/design/screens/authentication/code.html) | `authentication/code.html` | Light + Dark right preview |
| **User Dashboard** | [dashboard/code.html](file:///d:/MagicCue/design/screens/dashboard/code.html) | `user_dashboard/code.html` | Light |
| **AI Image Editor** | [image-editor/code.html](file:///d:/MagicCue/design/screens/image-editor/code.html) | `ai_image_editor_workspace/code.html` | Dark (`class="dark"`) |
| **My Projects** | [projects/code.html](file:///d:/MagicCue/design/screens/projects/code.html) | `my_projects/code.html` | Light |
| **Processing History** | [history/code.html](file:///d:/MagicCue/design/screens/history/code.html) | `processing_history/code.html` | Light |
| **Pricing** | [pricing/code.html](file:///d:/MagicCue/design/screens/pricing/code.html) | `pricing/code.html` | Light |
| **Settings** | [settings/code.html](file:///d:/MagicCue/design/screens/settings/code.html) | `user_settings/code.html` | Light |
| **Admin Dashboard** | [admin/code.html](file:///d:/MagicCue/design/screens/admin/code.html) | `admin_dashboard/code.html` | Light main + Dark admin sidebar |

---

## 4. Design System Summary

Full design tokens and guidelines are documented in:
- [magiccue_design_system.md](file:///d:/MagicCue/design/design-system/magiccue_design_system.md) (original Stitch export)
- [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) (developer token reference)
- [screen-inventory.md](file:///d:/MagicCue/design/screens/screen-inventory.md) (screen-by-screen breakdown)

### Key Highlights
- **Color Palette:** Electric Violet `#7957FF`, Soft Purple `#A78BFA`, Deep Charcoal `#111318`, Almost Black `#090B10`, Soft Background `#F7F8FA`, Accent Blue `#3B82F6`, Success `#10B981`, Warning `#F59E0B`.
- **Typography:** `Inter` (400, 500, 600, 700) for UI/headings/body; `Red Hat Mono` (500) with `tabular-nums` for pixel dimensions, file sizes, and credit counts.
- **Spacing & Radius:** Custom `gutter-*` spacing tokens (`4px` to `32px`), `section: 64px`, `page-margin: 24px`; `rounded` (`8px`), `rounded-md` (`12px`), `rounded-lg` (`16px`), `rounded-full` (`9999px`).
- **Icons:** Google `Material Symbols Outlined` via Google Fonts CDN, plus inline Google OAuth SVG in `authentication/code.html`.

---

## 5. Shared Components & Patterns

- **Brand Mark:** `32×32px` (`w-8 h-8`) rounded square with `bg-gradient-to-br from-electric-violet to-accent-blue` and `auto_fix_high` icon.
- **Persistent App Sidebar (`256px` / `lg:w-64`):** Shared across Dashboard, My Projects, History, Pricing, and Settings, with tool quick-links, workspace links, Pro Plan credit progress bar (`142 / 250`), and user profile footer.
- **Mobile App Header (`lg:hidden h-14`):** Compact top bar with brand mark and user avatar.
- **Checkerboard Transparency Preview:** `.checkerboard-light` (marketing/auth) and `.checkerboard-dark` (image editor canvas) CSS linear-gradient patterns.
- **Buttons & Focus:** `focus-visible:ring-2 focus-visible:ring-electric-violet` with `120ms` `state-change` transitions.

---

## 6. Asset Locations & Missing Items

- **External / Inline Assets:** All 9 `code.html` files are self-contained HTML documents referencing:
  - Tailwind CSS CDN (`https://cdn.tailwindcss.com?plugins=forms,container-queries`) with embedded `tailwind.config`
  - Google Fonts (`Inter`, `Red Hat Mono`, `Material Symbols Outlined`)
  - Embedded `data:image/png;base64` previews and `lh3.googleusercontent.com` hosted preview/avatar URLs
- **Not Present in Stitch Export:**
  - No standalone local `assets/` directory (images, icons, illustrations, `.woff2` font files) was included in the export.
  - No `references/` PNG/JPG screenshots were included in the export.
  - Note: `magiccue_design_system.md` references `@components/*.html` sticker sheets, which were not included in the exported archive.

---

## 7. Instructions for React + Tailwind Implementation

1. **Extract `tailwind.config`:** Port the exact `theme.extend` colors, `fontFamily`, `fontSize`, `borderRadius`, `spacing`, and `transition*` tokens from [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) into the React project's `tailwind.config.js`.
2. **Load Fonts & Icons:** Include `Inter`, `Red Hat Mono`, and `Material Symbols Outlined` in `index.html` (or self-host during build).
3. **Build Shared Layout Shells First:**
   - `PublicLayout` (sticky navbar + footer from `landing-page/code.html`)
   - `AppShell` (`lg:w-64` sidebar + `lg:hidden` mobile header from `dashboard/code.html`)
   - `EditorLayout` (3-pane dark studio shell from `image-editor/code.html`)
   - `AdminLayout` (dark admin sidebar + light main workspace from `admin/code.html`)
4. **Replace Sample Data with Live APIs:** All hardcoded sample names (e.g., "Maya Chen"), credit counts (`142 / 250`), and preview images in the HTML files are visual placeholders to be replaced by `/api/v1` responses defined in [prd.md](file:///d:/MagicCue/prd.md).
