# MagicCue — Screen Inventory

Verified inventory of all screens exported from Google Stitch and organized under `design/screens/`.

| # | Screen | Design File | Original Stitch Path | Theme | Layout & Key Components |
|---|---|---|---|---|---|
| 1 | **Landing Page** | [landing-page/code.html](file:///d:/MagicCue/design/screens/landing-page/code.html) | `landing_page/code.html` | Light | Sticky top navbar, 12-col Hero with interactive Before/After preview (`#heroCompareBox`), feature grid, how-it-works, pricing preview, footer. |
| 2 | **Authentication** | [authentication/code.html](file:///d:/MagicCue/design/screens/authentication/code.html) | `authentication/code.html` | Light + Dark right panel | Split 12-col layout: Left Google OAuth 2.0 sign-in card (`#googleAuthBtn`, inline Google SVG, Terms/Privacy); Right dark studio preview card. |
| 3 | **User Dashboard** | [dashboard/code.html](file:///d:/MagicCue/design/screens/dashboard/code.html) | `user_dashboard/code.html` | Light | Persistent `256px` left sidebar (nav + Pro Plan credit bar + user profile), mobile header, greeting header, credit pill, Upload CTA, quick-upload dropzone & recent projects. |
| 4 | **AI Image Editor** | [image-editor/code.html](file:///d:/MagicCue/design/screens/image-editor/code.html) | `ai_image_editor_workspace/code.html` | Dark (`class="dark"`) | Topbar (`h-14`, editable title, save pill, undo/redo, Download CTA); 3-col studio: Left `80px` tool rail (Remove BG, Resize, Compress, Filters, Convert), Center `#090B10` canvas with `.checkerboard-dark`, Edited/Original toggle, processing overlay, zoom bar; Right `320px` inspector panel. |
| 5 | **My Projects** | [projects/code.html](file:///d:/MagicCue/design/screens/projects/code.html) | `my_projects/code.html` | Light | Standard app sidebar + search (`#projectSearch`), filter/sort toolbar, empty-state preview toggle (`#toggleEmptyStateBtn`), project cards grid. |
| 6 | **Processing History** | [history/code.html](file:///d:/MagicCue/design/screens/history/code.html) | `processing_history/code.html` | Light | Standard app sidebar + responsive table (`Original → Processed`, `Operation`, `Date & Time`, `Status`, actions). |
| 7 | **Pricing** | [pricing/code.html](file:///d:/MagicCue/design/screens/pricing/code.html) | `pricing/code.html` | Light | Standard app sidebar + Monthly/Yearly (Save 20%) toggle (`#pMonthly`, `#pYearly`), 3-column pricing card grid (Free, Pro, Business/Studio). |
| 8 | **Settings** | [settings/code.html](file:///d:/MagicCue/design/screens/settings/code.html) | `user_settings/code.html` | Light | Standard app sidebar + `max-w-4xl` centered settings sections: Profile & Google OAuth badge, Save Changes CTA, editor preferences. |
| 9 | **Admin Dashboard** | [admin/code.html](file:///d:/MagicCue/design/screens/admin/code.html) | `admin_dashboard/code.html` | Light main + Dark sidebar | Dark `256px` Admin sidebar (`ADMIN` badge, Overview, User Management, Processing Logs, Payment Records, Back to User App) + Light main workspace with 4 KPI cards, tool usage bars, failed ops & user/payment tables. |

---

## Approved Design–PRD Reconciliations (Phase 0)

While the raw HTML files in `design/screens/*/code.html` and `stitch_magiccue_ai_image_editor/` remain untouched as visual references, the React implementation must incorporate these approved reconciliations ([decision-log.md](file:///d:/MagicCue/docs/decision-log.md)):

- **DISC-01 (Editor Comparison & Version Strip):** Add an interactive Before/After split-line slider alongside the `Edited`/`Original` toggle, `Undo`/`Redo` controls, and a collapsible Version Strip.
- **DISC-02 (Filter Panel Apply Button):** Add an explicit **Apply Filter** CTA to `#panel-filters` (while keeping `Reset` and presets) so filter application creates a new version without overwriting history.
- **DISC-03 (Pricing Currency & Billing):** Render Monthly and Yearly billing options in **INR (`₹`)** driven dynamically from backend `plans` configuration (replacing `$` placeholders; final prices/limits deferred).
- **DISC-04 (Dashboard Tool Shortcuts):** Clicking a tool shortcut on `/dashboard` opens the Editor with that tool activated, or guides the user through upload/project creation first and then opens the Editor with the requested tool selected.
- **DISC-05 (Editor History Drawer):** Add a `History` drawer/panel to the Editor where users can view previous versions and restore any prior version by creating a **new** non-destructive version.
