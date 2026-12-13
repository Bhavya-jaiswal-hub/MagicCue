# MagicCue — Phase 0 Repository & Documentation Audit

**Audit Date:** 2026-12-10  
**Project:** MagicCue – AI Image Editor SaaS  
**Phase:** Phase 0 (Documentation Audit & Repository Preparation)  
**Overall Phase 0 Status:** **READY FOR PHASE 1 (with `DEC-01` ClearBackdrop integration scoped as `BLOCKED`)** — `DISC-01`–`DISC-05`, `DEC-02`, `DEC-03`, `DEC-05`, and `DEC-06` are **APPROVED**; `DEC-01` remains **BLOCKED** (blocks `P6-002` only) and `DEC-04` remains **PENDING APPROVAL**.

---

## 1. Repository Audit

### 1.1 Current Workspace Inventory
Inspection of `d:\MagicCue` confirms the repository is currently a **greenfield documentation-and-design workspace** with no initialized application code:

| Category | Present? | Verified Files / Directories | Notes |
|---|---|---|---|
| **Product & Planning Docs** | Yes | `prd.md` (1,357 lines), `implementation-plan.md` (410 lines) | Comprehensive PRD (Sections 0, A–S) and 12-phase, 36-task plan (`P0-001`–`P11-003`). |
| **Organized Design System & Screens** | Yes | `design/README.md`, `design/design-system/design-guidelines.md`, `design/design-system/magiccue_design_system.md`, `design/screens/screen-inventory.md`, `design/screens/*/code.html` (9 files) | All 9 screens organized and verified. |
| **Original Google Stitch Export** | Yes | `stitch_magiccue_ai_image_editor/stitch_magiccue_ai_image_editor/` | Untouched original export containing `magiccue_design_system.md` and 9 `<screen>/code.html` files. |
| **Frontend Application (`frontend/`)** | **No** | — | Not initialized (strictly deferred to Phase 1 per Phase 0 rules). |
| **Backend Application (`backend/`)** | **No** | — | Not initialized (strictly deferred to Phase 1 per Phase 0 rules). |
| **Package & Config Files** | **No** | `package.json`, `.gitignore`, `.env.example`, ESLint/Prettier configs | Not yet created. |
| **Dependencies (`node_modules`)** | **No** | — | None installed. |
| **Git Repository (`.git/`)** | **No** | — | Git is not yet initialized in `d:\MagicCue`. |

### 1.2 File Integrity Check
SHA-256 hash comparison between `design/screens/*/code.html` and `stitch_magiccue_ai_image_editor/stitch_magiccue_ai_image_editor/*/code.html` confirms all 9 organized screen files are **byte-for-byte identical** to the original Stitch export.

---

## 2. Documentation Audit

| Document | Scope & Quality | Verified Conflicts / Notes |
|---|---|---|
| [prd.md](file:///d:/MagicCue/prd.md) | Complete MVP & roadmap specification: 20 modules, 10 MongoDB collections, `/api/v1` endpoint contracts, security & NFRs. | **Color Token Drift in Section F.1:** Section F.1 mentions `#F8FAFC`, `#E2E8F0`, `#0F172A`, and `#4F46E5`/`#6366F1` as illustrative UI/UX direction, whereas `design-guidelines.md` and all 9 Stitch `code.html` files standardize on `#F7F8FA`, `#E2E5EB`, `#111318`, `#090B10`, and Electric Violet `#7957FF` / Soft Purple `#A78BFA`. **Recommendation:** Treat `design-guidelines.md` as the authoritative visual token source while keeping PRD functional requirements unchanged. |
| [implementation-plan.md](file:///d:/MagicCue/implementation-plan.md) | 36 tasks (`P0-001`–`P11-003`) across Phases 0–11, plus architecture, DB, API, risk, and DoD sections. | Accurate overall; requires minor Phase 0 updates to link `docs/` artifacts, explicitly flag `P6-002` as blocked by `DEC-01`, and reflect security hardening items (e.g., CSRF/Origin checks for cookie transport, webhook raw-body signature verification, admin self-escalation protection). |
| [design/README.md](file:///d:/MagicCue/design/README.md) | Maps original Stitch folders to `design/screens/`, summarizes tokens, and lists missing `@components/*.html` and local `assets/`. | Accurate and consistent with repository contents. |
| [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) | Developer-ready token reference extracted from `magiccue_design_system.md` and `code.html` `tailwind.config` blocks. | Matches `image-editor/code.html` `tailwind.config` tokens (`colors`, `fontFamily`, `fontSize`, `spacing`, `borderRadius`, `transition*`). |
| [magiccue_design_system.md](file:///d:/MagicCue/design/design-system/magiccue_design_system.md) | Original Stitch design system markdown. | References `@components/button.html`, `card.html`, `input-field.html`, `slider.html`, `typography.html`, which were not included in the Stitch export. |
| [screen-inventory.md](file:///d:/MagicCue/design/screens/screen-inventory.md) | Summarizes all 9 screens, themes, and key IDs. | Matches actual `code.html` files. |

---

## 3. Design Completeness

- **Tailwind & Token Completeness:** Every `code.html` embeds the full `tailwind.config` (`darkMode: 'class'`, brand/light/dark surface tokens, `Inter` + `Red Hat Mono` typography scale, `gutter-*` spacing, `rounded-*`, and `120ms`/`220ms`/`150ms` motion tokens).
- **CSS Patterns:** `.checkerboard-dark` (`image-editor/code.html`) and `.checkerboard-light` (`landing-page/code.html`) are defined inline.
- **Icons & Fonts:** Uses Google Fonts CDN for `Inter`, `Red Hat Mono`, and `Material Symbols Outlined`, plus inline SVG for the Google OAuth logo in `authentication/code.html`.
- **Format Conversion Gap (`panel-convert`):** `image-editor/code.html` includes `PNG`, `JPG`, and `WEBP` option cards in `#panel-convert`, whereas `prd.md` Module 9 also specifies `AVIF`. An `AVIF` card matching the existing card pattern should be included during Phase 6 (`P6-005`).
- **Missing Sticker Sheets:** `@components/*.html` referenced by `magiccue_design_system.md` are absent, but `data-component-id`, `data-component-type`, and `data-component-variant` attributes inside `landing-page/code.html`, `dashboard/code.html`, and `image-editor/code.html` provide exact markup for `Button`, `Card`, and `Typography`.

---

## 4. Nine-Screen Verification Report

All nine screens were inspected directly in `design/screens/*/code.html` and verified against `stitch_magiccue_ai_image_editor/stitch_magiccue_ai_image_editor/*/code.html`.

| # | Screen | Organized Path | Size / Lines | Content & Assets Accessible? | Structure & PRD Mapping |
|---|---|---|---|---|---|
| 1 | **Landing Page** | [landing-page/code.html](file:///d:/MagicCue/design/screens/landing-page/code.html) | 1,289,645 bytes / 581 lines | Yes (Tailwind CDN, Google Fonts, embedded base64 demo assets) | Sticky navbar, 12-col hero with `#heroCompareBox` split comparison, 6 feature cards, How It Works, Workspace preview, Pricing preview (`$` placeholders), FAQ, Footer. Maps to **PRD Module 1**. |
| 2 | **Authentication** | [authentication/code.html](file:///d:/MagicCue/design/screens/authentication/code.html) | 1,261,413 bytes / 260 lines | Yes (inline Google SVG, embedded base64 preview) | Split 12-col layout: `#googleAuthBtn` card + dark studio preview panel. Maps to **PRD Module 2**. |
| 3 | **User Dashboard** | [dashboard/code.html](file:///d:/MagicCue/design/screens/dashboard/code.html) | 30,939 bytes / 444 lines | Yes (`lh3.googleusercontent.com` sample images/avatar) | `lg:w-64` sidebar (with 5 direct tool links + workspace links + Pro Plan credit bar `142 / 250`), mobile header, greeting, `#dropZone` / `#fileInput`, Quick Tools grid, Recent Projects grid. Maps to **PRD Modules 3 & 4** (`DISC-04` applies). |
| 4 | **AI Image Editor** | [image-editor/code.html](file:///d:/MagicCue/design/screens/image-editor/code.html) | 34,529 bytes / 538 lines | Yes (`lh3.googleusercontent.com` sample image, `.checkerboard-dark`) | Dark 3-pane studio: `h-14` topbar (Back, editable title, `#saveStatus`, Undo/Redo, `#topDownloadBtn`), `lg:w-20` left rail (5 tools), center canvas (`#viewEditedBtn`/`#viewOriginalBtn`, `#processingOverlay`, zoom bar), `lg:w-80` right panel (`#panel-bg`, `#panel-resize`, `#panel-compress`, `#panel-filters`, `#panel-convert`). Maps to **PRD Modules 5–11, 13–14, Section D** (`DISC-01`, `DISC-02`, `DISC-05` apply). |
| 5 | **My Projects** | [projects/code.html](file:///d:/MagicCue/design/screens/projects/code.html) | 1,282,089 bytes / 473 lines | Yes (embedded base64 thumbnails) | Standard `AppShell` sidebar + `#projectSearch`, sort/filter toolbar, `#toggleEmptyStateBtn`, 6 sample project cards + empty state. Maps to **PRD Module 12**. |
| 6 | **Processing History** | [history/code.html](file:///d:/MagicCue/design/screens/history/code.html) | 1,277,044 bytes / 426 lines | Yes (embedded base64 thumbnails) | Standard `AppShell` sidebar + responsive `<table>` (`Original → Processed`, `Operation`, `Date & Time`, `Status`, actions). Maps to **PRD Module 13**. |
| 7 | **Pricing** | [pricing/code.html](file:///d:/MagicCue/design/screens/pricing/code.html) | 25,233 bytes / 391 lines | Yes (Tailwind CDN, Google Fonts) | Standard `AppShell` sidebar + `#pMonthly`/`#pYearly` (Save 20%) toggle, Free/Pro/Business cards (`$0`, `$XX`, `$XX`; `500 MB`, `25 GB`, `100 GB`), Feature Comparison table. Maps to **PRD Modules 16–17** (`DISC-03` & `DEC-02` apply). |
| 8 | **User Settings** | [settings/code.html](file:///d:/MagicCue/design/screens/settings/code.html) | 22,022 bytes / 350 lines | Yes (`lh3.googleusercontent.com` avatar) | Standard `AppShell` sidebar + Profile & Google OAuth badge, Display Name (editable) + Google Email (disabled), Subscription & Usage stats, Editor Preferences, Logout. Maps to **PRD Module 15**. |
| 9 | **Admin Dashboard** | [admin/code.html](file:///d:/MagicCue/design/screens/admin/code.html) | 25,934 bytes / 395 lines | Yes (Tailwind CDN, Google Fonts) | Dark `lg:w-64` `bg-deep-charcoal` sidebar (`ADMIN` badge) + Light main workspace: 4 KPI cards, Processing Statistics by Tool, Failed Operations list, User Management table (`#users`), Recent Payment Records (`#payments`). Maps to **PRD Module 19**. |

---

## 5. Architecture Review

### 5.1 Frontend Architecture (`frontend/`)
- **Structure:** Modular `api/`, `components/{common,layout,editor,dashboard}`, `context/{AuthContext,NotificationContext,EditorContext}`, `hooks/`, `pages/`, `utils/` aligns cleanly with the 9 screens.
- **Layouts & Guards:** `PublicLayout`, `AppShell`, `EditorLayout`, `AdminLayout`, `ProtectedRoute`, and `AdminRoute` cleanly separate public, authenticated user, studio, and admin surfaces.
- **Note:** `AppShell` must also include the Notification Bell dropdown specified in PRD Module 20 (absent in the static Stitch sidebar/header) without breaking the `dashboard/code.html` layout.

### 5.2 Backend Architecture (`backend/`)
- **Layering:** Strict `routes -> middlewares -> controllers -> services -> models` separation is well-structured for testability and isolating external providers (`clearBackdrop.service.js`, `cloudinary.service.js`, `payment.service.js`, `quota.service.js`).
- **Validation & Error Handling:** Centralized `AppError`, `asyncHandler`, Zod/Joi schema validation, and `express-mongo-sanitize` are justified and required.

### 5.3 Database Architecture (10 MongoDB Collections)
All 10 collections in `prd.md` Section H are justified:
1. `users` — Google OAuth identity, `role` (`user`/`admin`), `status` (`active`/`suspended`), `preferences`.
2. `plans` — DB-driven pricing tiers and quotas (`DEC-02`).
3. `projects` — User workspace container pointing to `originalImageId` and `activeVersionId`.
4. `images` — Immutable original upload metadata (`isOriginal: true`).
5. `image_versions` — Non-destructive version chain (`v1`..`vN`) with `parentVersionId` and `operationId`.
6. `image_operations` — Operation audit log (`completed` and `failed`) for `/history` and Admin error monitoring.
7. `subscriptions` — Active/historical user plan binding.
8. `payments` — Razorpay order, payment, signature, and status tracking.
9. `usage_records` — Per-user, per-period (`periodKey`) atomic credit/op counters.
10. `notifications` — Persistent notification center events.

**Observation:** `images` and `image_versions` (`v1`) have minor intentional overlap (storing `cloudinaryPublicId`, `width`, `height`, `fileSizeBytes`), which is justified because `images` acts as the immutable original anchor referenced by `project.originalImageId` while `image_versions` forms the uniform version chain. Per approved `DEC-06`, `projects` includes `deletedAt` and `purgeAfter` (Date, nullable) to support the 30-day soft-delete grace period before asynchronous Cloudinary cleanup.

### 5.4 External Integrations & Failure Points
- **Google OAuth 2.0:** Depends on `GOOGLE_CLIENT_ID` and authorized Vercel/localhost origins. Failure point: unverified email (`email_verified: false`) or clock skew.
- **Cloudinary:** Handles `originals/`, `versions/`, and `resize`/`compress`/`filter`/`convert`. Failure points: network timeouts, exceeding `delete_resources` batch limits on project deletion, or accidental unsigned upload exposure if presets are misconfigured.
- **ClearBackdrop API:** **BLOCKED (`DEC-01`)** — official API docs, endpoint, auth header, max file size, and response format are not yet verified.
- **Razorpay Test Mode:** Failure points: webhook raw-body parsing mismatch (must preserve raw body for `X-Razorpay-Signature` HMAC check), duplicate `/verify` + `/webhook` race conditions (mitigated by idempotency), and currency unit mismatch (paise vs rupees).

---

## 6. Technology Stack Validation

All 13 mandated stack components from the project specification and `prd.md` Section 0.1 are preserved without substitution:
- **Frontend:** React + Tailwind CSS (Vercel)
- **Backend:** Node.js + Express (Render)
- **Database:** MongoDB Atlas
- **Auth:** Google OAuth + JWT
- **Storage & Transforms (Resize, Compress, Filters, Format Conversion):** Cloudinary
- **AI Background Removal:** ClearBackdrop API
- **Payments:** Razorpay Test Mode

---

## 7. Security Review Summary

1. **Auth & Transport (`DEC-03` — Approved):** Production uses custom same-site subdomains (`app.magiccue.com` ↔ `api.magiccue.com`), `HttpOnly; Secure` cookies, CSRF protection (`Origin`/`Referer` + CSRF check), strict CORS allowlist (`CLIENT_URL`), and **zero** `localStorage` token storage. Local development uses `localhost` same-site `HttpOnly; SameSite=Lax` cookies (`Secure: NODE_ENV === 'production'`).
2. **IDOR Prevention:** Every Tier 2/3 query must include `{ userId: req.user.id }` in the MongoDB filter; cross-user lookups must return `404` (or `403`).
3. **Upload Security:** `multer` memory storage with strict `maxUploadSizeBytes` + `file-type` magic-byte inspection (`image/jpeg`, `image/png`, `image/webp` only) to block renamed `.svg`, `.html`, or `.exe` payloads.
4. **Admin Authorization (`DEC-05`):** `users.role` must never be mass-assigned from request bodies; initial admins provisioned strictly via `ADMIN_EMAILS` allowlist or CLI seed script.
5. **Payment & Webhook Security:** Verify `razorpay_signature` and `X-Razorpay-Signature` using `crypto.timingSafeEqual` over raw webhook body; enforce idempotency on `payment.status === 'captured'`.
6. **Rate Limiting & Sanitization:** Route-specific `express-rate-limit` (Auth, Image Processing, General), `helmet`, `express-mongo-sanitize`, Zod/Joi validation, and production error redaction (no stack traces).

---

## 8. Missing Files and References

| Missing Item | Referenced In | Impact & Mitigation |
|---|---|---|
| `@components/button.html`, `card.html`, `input-field.html`, `slider.html`, `typography.html` | `design/design-system/magiccue_design_system.md` | Low — equivalent markup with `data-component-*` attributes exists directly inside `landing-page/code.html`, `dashboard/code.html`, and `image-editor/code.html`. |
| Local `assets/` and `references/` screenshots | `design/README.md` | Low — all 9 `code.html` files are self-contained with CDN links, base64 images, or `lh3.googleusercontent.com` URLs. |
| ClearBackdrop API official documentation / sandbox key | `prd.md` (`DEC-01`), `implementation-plan.md` | **High (Blocker for `P6-002`)** — must be supplied before implementing `clearBackdrop.service.js`. |
| `.gitignore`, `.env.example`, `frontend/`, `backend/` | `implementation-plan.md` (`P0-003`, Phase 1) | Expected — deferred to `P0-003` / Phase 1 per strict Phase 0 rules. |

---

## 9. Known Technical Risks

1. **ClearBackdrop API Contract Unverified (`DEC-01`)** — Blocks `P6-002` and `.env.example` finalization for ClearBackdrop variables.
2. **Custom Subdomain DNS (`DEC-03` — Approved):** `app.magiccue.com` (Vercel) and `api.magiccue.com` (Render) must be configured before production cookie auth verification in Phase 11.
3. **Deferred Pricing & Admin Values (`DEC-02`, `DEC-05`):** Final INR prices, credit/storage numbers, and initial `ADMIN_EMAILS` are deferred to seeding/deployment; code must remain 100% config-driven.
4. **30-Day Soft-Delete Cleanup (`DEC-06` — Approved):** Scheduled async cleanup job must reliably purge Cloudinary assets after the 30-day grace period without orphaning assets.
5. **Render Cold Starts** — Free/Starter Render instances may add 15–30s latency on first request, impacting UX if `/api/v1/health` warm-up or loading states are absent.

---

## 10. Phase 0 Completion Checklist

- [x] Existing repository audited (`d:\MagicCue`).
- [x] `prd.md` reviewed (Sections 0, A–S).
- [x] `implementation-plan.md` reviewed (Sections 1–14, 36 tasks).
- [x] All nine Stitch screens verified byte-for-byte against original export.
- [x] Five design discrepancies (`DISC-01`–`DISC-05`) analyzed.
- [x] Technical decisions (`DEC-01`, `DEC-02`, `DEC-03`, `DEC-05`, `DEC-06`) documented.
- [x] Architecture validated (Frontend, Backend, 10 DB collections, 4 external integrations).
- [x] Security requirements reviewed and mapped to `implementation-plan.md`.
- [x] Missing external API documentation (`DEC-01` ClearBackdrop) identified as **BLOCKED**.
- [x] `docs/phase-0-audit.md` created.
- [x] `docs/decision-log.md` created.
- [x] `docs/architecture-overview.md` created.
- [x] `implementation-plan.md` updated with Phase 0 findings, approved decisions, and `DEC-01` blocker.
- [x] **Owner approval obtained** for `DISC-01`–`DISC-05`, `DEC-02`, `DEC-03`, `DEC-05`, and `DEC-06`.
- [ ] **Remaining Before `P6-002` / Production:** Supply ClearBackdrop API docs (`DEC-01`), confirm `DEC-04` if async polling is desired, and provide final INR pricing/quotas (`DEC-02`) + initial `ADMIN_EMAILS` (`DEC-05`).
