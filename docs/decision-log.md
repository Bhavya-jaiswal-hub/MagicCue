# MagicCue — Phase 0 Decision & Discrepancy Log

**Document Version:** 1.1.0  
**Last Updated:** 2026-12-10  
**Status Legend:** `APPROVED` | `PENDING APPROVAL` | `BLOCKED` | `REJECTED`  

> **Governance Rule:** Decisions marked `APPROVED` below reflect explicit stakeholder approval on 2026-12-10 (`DEC-01` verified and approved on 2026-12-11). `DEC-04` remains `PENDING APPROVAL`. No final prices, credit amounts, storage limits, admin emails, or external API contracts have been invented.

---

## Part 1: Design & PRD Discrepancies (`DISC-01` – `DISC-05`)

### DISC-01: Editor Comparison and Version Strip

- **Description:** Reconcile how users compare Before/After states, undo/redo edits, and switch between image versions inside `/editor/:projectId`.
- **Current Requirement (`prd.md`):** Module 11 & Section D.1 require an interactive draggable Before/After split-line slider (`0%–100%`), a "Hold to View Original" button, and a Version Strip (`v1 (Original)` through `vN`) at the bottom of the right panel (or collapsible section).
- **Actual Stitch Design:** `design/screens/image-editor/code.html` provides an `Edited` / `Original` segmented toggle (`#viewEditedBtn` / `#viewOriginalBtn`) above the canvas and `Undo` / `Redo` icon buttons in the topbar, but omits the split-line slider and Version Strip. Meanwhile, `design/screens/landing-page/code.html` already implements an interactive split-line comparison widget (`#heroCompareBox`).
- **Conflict:** Relying solely on the `Edited`/`Original` toggle hides fine edge-detail comparison (crucial for AI background removal) and gives no visual way to jump to `v2`, `v3`, etc., whereas replacing the Stitch topbar/canvas controls would deviate from the approved Stitch UI.
- **Options:**
  1. **Option A (Stitch-only):** Keep only `Edited`/`Original` toggle and `Undo`/`Redo` buttons; omit split slider and Version Strip (violates PRD Module 11 & D.1).
  2. **Option B (Unified Studio — Recommended):** Keep the Stitch topbar `Undo`/`Redo` buttons and the `Edited` | `Original` toggle, add a third `Compare` segment to that pill (`Edited` | `Compare` | `Original`) reusing `#heroCompareBox`'s split-slider pattern, and dock a compact collapsible **Version Strip** at the bottom of the right inspector above the credits footer.
- **Recommendation:** **Option B — Unified Studio Experience.**
  - **Comparison:** `Edited` shows active version; `Original` (or press-and-hold) shows `v1`; `Compare` renders the synchronized split-line slider (`v1` or `parentVersion` vs `activeVersion`) over `.checkerboard-dark`.
  - **Undo / Redo & Version History:** Every applied backend operation creates an immutable `ImageVersion` (`v1..vN`) and updates `Project.activeVersionId`. `Undo` steps `activeVersionId` backward in the session navigation stack (and `Redo` steps forward), while clicking any thumbnail in the **Version Strip** activates that version directly (`PATCH /api/v1/projects/:projectId`) without deleting newer versions.
- **Rationale:** Preserves 100% of Stitch's visual grammar while satisfying PRD Module 11, Module 13, and Section D non-destructive versioning.
- **Implementation Impact:**
  - *Frontend:* `BeforeAfterSlider.jsx` (shared with Landing Page), `Canvas.jsx`, `StudioHeader.jsx`, `VersionStrip.jsx`, `EditorContext.jsx` (`P2-002`, `P6-004`).
  - *Backend:* `GET /api/v1/projects/:projectId`, `PATCH /api/v1/projects/:projectId` (`P6-001`).
  - *Database:* `Project` (`activeVersionId`), `ImageVersion` (`versionNumber`, `parentVersionId`).
- **Approval Status:** **APPROVED** (2026-12-10 — Interactive Before/After split slider, Original/Edited toggle, Undo/Redo, and Version Strip confirmed).

---

### DISC-02: Filter Panel Apply Button

- **Description:** Reconcile how image filters and adjustments are previewed and persisted.
- **Current Requirement (`prd.md`):** Module 8 & Section D.1 specify that every editing tool has an explicit **Apply Filter** action that calls `POST /api/v1/images/:projectId/filter`, persists a Cloudinary-transformed asset, and creates a new `ImageVersion` + `ImageOperation`. `Reset` reverts unapplied slider changes.
- **Actual Stitch Design:** `design/screens/image-editor/code.html` (`#panel-filters`) contains a `Reset` button (`#resetFiltersBtn`), 3 preset buttons (`Original`, `Studio Crisp`, `Mono`), and 4 live CSS-preview sliders (`Brightness`, `Contrast`, `Saturation`, `Blur`), but **no explicit Apply button**.
- **Conflict:** Without an Apply button, either filter changes are purely ephemeral client-side CSS (never saved to Cloudinary/MongoDB or downloadable) or every slider `input` event would trigger expensive backend API calls.
- **Options:**
  1. **Option A (Auto-save on slider change):** Debounce backend calls on every slider move (causes excessive Cloudinary/DB writes and pollutes version history).
  2. **Option B (Add explicit Apply Filter CTA — Recommended):** Keep live CSS `filter:` preview on `#canvasImage` for instant 60fps feedback while dragging sliders, and add a full-width primary **`Apply Filter`** button at the bottom of `#panel-filters` styled identically to `#applyResizeBtn` (`bg-dark-primary-container text-dark-on-primary-container hover:bg-electric-violet`).
- **Recommendation:** **Option B — Live Preview + Explicit `Apply Filter` CTA.**
  - Clicking `Reset` resets sliders to baseline (`100%` / `0 px`) without creating a version.
  - Clicking `Apply Filter` locks controls, sends `{ sourceVersionId, preset, adjustments }` to `POST /api/v1/images/:projectId/filter`, generates a persistent Cloudinary asset, creates a new `ImageVersion` + `ImageOperation`, clears the temporary CSS filter, and renders the persisted Cloudinary URL.
- **Rationale:** Preserves Stitch's exact button styling and layout while keeping editing non-destructive and server-versioned.
- **Implementation Impact:**
  - *Frontend:* `FilterPanel.jsx` (`P6-005`).
  - *Backend:* `POST /api/v1/images/:projectId/filter`, `imageTransform.service.js`, `cloudinary.service.js` (`P6-003`).
  - *Database:* `ImageVersion`, `ImageOperation`, `UsageRecord` (`standardOpsUsed`).
- **Approval Status:** **APPROVED** (2026-12-10 — Explicit Apply Filter button required; Reset & presets preserved; applying creates a new version without overwriting).

---

### DISC-03: Pricing Toggle, Currency and Storage

- **Description:** Reconcile billing cycle toggle, currency, placeholder pricing, and storage quotas between Stitch and PRD.
- **Current Requirement (`prd.md`):** `plans.currency` defaults to `'INR'` (Section H.2), yearly billing is deferred to Phase 4 (Section B.3), and quotas are `monthlyAiCredits`, `monthlyStandardOps`, `maxUploadSizeBytes`, and `maxProjects` (Section H.2) — with exact prices/quotas deferred to `DEC-02`.
- **Actual Stitch Design:** `design/screens/pricing/code.html` includes a `Monthly` / `Yearly (Save 20%)` toggle (`#pMonthly` / `#pYearly`), `$0` / `$XX` / `$XX` USD placeholders, and storage labels (`500 MB`, `25 GB`, `100 GB` storage) across Free, Pro, and Business cards.
- **Conflict:** Hardcoding `$` or `500 MB`/`25 GB`/`100 GB` or enabling an unbacked Yearly toggle would contradict PRD's `INR` default, Razorpay Test Mode monthly flow, and configurable `plans` schema.
- **Options:**
  1. **Option A (Hide Yearly & Storage, INR only):** Remove the Monthly/Yearly toggle and storage rows from `Pricing.jsx` until Phase 4.
  2. **Option B (Config-Driven Monthly & Yearly INR UI — Approved):** Support both Monthly and Yearly billing options using **INR (₹)** as the pricing currency. Drive all plan names, prices, billing cycles, credit allowances, and storage limits from backend configuration (`GET /api/v1/subscriptions/plans`) rather than hardcoding them. Final prices and exact plan limits will be decided later.
- **Recommendation:** **Option B — Config-Driven Monthly & Yearly Pricing in INR (₹)** (paired with `DEC-02`). Do **not** invent final prices or quotas.
- **Rationale:** Keeps the UI faithful to Stitch (`#pMonthly`/`#pYearly`) while honoring configurable backend-driven pricing in INR.
- **Implementation Impact:**
  - *Frontend:* `Pricing.jsx`, `Landing.jsx` (`P4-001`, `P8-003`).
  - *Backend:* `GET /api/v1/subscriptions/plans`, `plans` seed script (`P3-001`, `P8-001`).
  - *Database:* `Plan` (`currency: 'INR'`, `priceAmount`, `billingCycle`, `quotas`).
- **Approval Status:** **APPROVED** (2026-12-10 — Monthly & Yearly billing in INR `₹`, configurable pricing; final prices & limits deferred).

---

### DISC-04: Dashboard Tool Links

- **Description:** Reconcile direct editing tool links in the Stitch Dashboard with PRD's project-scoped editor routing.
- **Current Requirement (`prd.md`):** Editing tools live inside `/editor/:projectId` (Module 10, Section D) because every operation requires an uploaded `projectId` and `sourceVersionId`.
- **Actual Stitch Design:** `design/screens/dashboard/code.html` includes 5 tool links in the left sidebar (`#bg-remover`, `#resize`, `#compress`, `#filters`, `#convert`) and 5 "Quick Tools" cards (`#editor-bg`, `#editor-resize`, `#editor-compress`, `#editor-filters`, `#editor-convert`).
- **Conflict:** Clicking a tool link from `/dashboard` has no `projectId` context if the user has not selected or uploaded an image yet.
- **Options:**
  1. **Option A (Remove tool links from Dashboard):** Violates Stitch `dashboard/code.html` navigation and Quick Tools grid.
  2. **Option B (Intent-Preserving Routing — Recommended):** Preserve all 5 sidebar links and 5 Quick Tools cards in Stitch's exact layout. On click:
     - Navigate to `/dashboard?tool=<toolKey>` (where `<toolKey>` is `bg` | `resize` | `compress` | `filters` | `convert`), highlight/focus `#dropZone` with a contextual banner (e.g., *"Upload an image to open it in AI Background Remover"*), and pass `?tool=<toolKey>` into `/editor/:projectId` immediately after upload completes.
     - Optionally, if the user already has recent projects, offer a quick-pick modal or "Open most recent project with this tool" action alongside upload.
- **Recommendation:** **Option B — Intent-Preserving Routing (`/dashboard?tool=<toolKey>` -> `/editor/:projectId?tool=<toolKey>`).**
- **Rationale:** Zero visual deviation from `dashboard/code.html` and eliminates dead `#` links while keeping all edits strictly project-scoped.
- **Implementation Impact:**
  - *Frontend:* `AppShell.jsx`, `Dashboard.jsx`, `useUpload.js`, `Editor.jsx` (`P2-003`, `P4-002`, `P5-003`, `P6-004`).
  - *Backend:* None.
  - *Database:* None.
- **Approval Status:** **APPROVED** (2026-12-10 — Dashboard tool shortcuts open Editor with tool activated, or guide through upload/project creation first then open Editor with the requested tool selected).

---

### DISC-05: Editor History Access

- **Description:** Reconcile how users open the project-level editing history drawer/timeline inside `/editor/:projectId`.
- **Current Requirement (`prd.md`):** Section D.1 & Module 13 specify a `History` button in the Editor left tool rail (6th item) plus a version timeline/drawer listing `v1 (Original)` through `vN` where clicking any version activates it.
- **Actual Stitch Design:** `design/screens/image-editor/code.html` left rail (`lg:w-20`) contains 5 tool buttons (`Remove BG`, `Resize`, `Compress`, `Filters`, `Convert`).
- **Conflict:** Adding a 6th button to the left rail or a drawer must not crowd or break the `lg:w-20` dark studio layout.
- **Options:**
  1. **Option A (Add 6th `History` button to Left Rail — Recommended):** Add a `History` icon button (`history` Material Symbol) at the bottom of the `lg:w-20` left tool rail (separated by a subtle `1px` `bg-dark-outline-variant` divider) that toggles a `#panel-history` view inside the `lg:w-80` right inspector.
  2. **Option B (Topbar button only):** Place a History icon next to `Undo`/`Redo` in the topbar.
- **Recommendation:** **Option A — 6th `History` button in Left Rail + `#panel-history` in Right Inspector** (plus the compact Version Strip per `DISC-01`).
  - Users can view previous image versions chronologically in `#panel-history`.
  - **Restoring a previous version must create a new version** (`vN+1` referencing the restored version's asset/parameters) rather than mutating or deleting any existing version history. Original version history is never overwritten or destroyed.
- **Rationale:** Matches PRD Section D.1, fits cleanly in the `lg:w-20` vertical rail, and guarantees strict non-destructive auditability on version restoration.
- **Implementation Impact:**
  - *Frontend:* `ToolRail.jsx`, `HistoryPanel.jsx`, `EditorContext.jsx` (`P6-004`, `P6-005`).
  - *Backend:* `GET /api/v1/projects/:projectId` (returns `versions` & `operations`), `POST /api/v1/projects/:projectId/versions/:versionId/restore` (creates new `ImageVersion` + updates `activeVersionId`) (`P6-001`).
  - *Database:* `Project`, `ImageVersion`, `ImageOperation`.
- **Approval Status:** **APPROVED** (2026-12-10 — History drawer/panel in Editor; restoring a previous version creates a new version without overwriting or destroying history).

---

## Part 2: Technical Decisions (`DEC-01` – `DEC-06`)

### DEC-01: ClearBackdrop API Contract

- **Description:** Define the exact external HTTP contract for AI Background Removal via ClearBackdrop API.
- **Current Status:** **APPROVED / VERIFIED** (2026-12-11 — Official ClearBackdrop API contract provided and verified by stakeholder).
- **Verified Contract:**
  - **Endpoint (`CLEARBACKDROP_API_URL`):** `POST https://clearbackdrop.com/api/v1/remove-background`
  - **Auth Header:** `X-API-Key: <CLEARBACKDROP_API_KEY>` (read from `process.env.CLEARBACKDROP_API_KEY`)
  - **Request Format:** `multipart/form-data` with file field `image`
  - **Response Format:** Raw PNG binary image (`image/png`)
  - **Free Tier Limits:** 80 images/day, 40 requests/hour (optional usage check: `GET https://clearbackdrop.com/api/v1/quota` with `X-API-Key`)
- **Recommended Solution:** Keep `clearBackdrop.service.js` behind a strict internal adapter interface (`removeBackground(imageBufferOrUrl) -> { pngBuffer, mimeType, providerMeta }`) using `CLEARBACKDROP_API_URL` and `CLEARBACKDROP_API_KEY` with a 30s timeout and 1x bounded retry on 5xx.
- **Security Implications:** `CLEARBACKDROP_API_KEY` must remain server-only in Render env vars; never pass user-controlled URLs directly without SSRF/allowlist validation (prefer streaming/fetching from verified Cloudinary `secure_url` or buffer).
- **Dependencies:** Unblocks `P6-002` (ClearBackdrop AI BG Removal API).
- **Approval Status:** **APPROVED / VERIFIED** (2026-12-11)

---

### DEC-02: Pricing and Usage Quotas

- **Description:** Define a configurable SaaS pricing and quota architecture for Free, Pro, and Business plans without hardcoding business values in code.
- **Current Status:** **APPROVED** (final numerical values will be decided later).
- **Options:**
  1. **Option A (Hardcoded Constants):** Store prices/limits in frontend/backend constants (rejected — violates PRD Section B.4).
  2. **Option B (MongoDB `plans` Collection + Seed Script — Approved):** Store all plan definitions in the `plans` MongoDB collection, seeded via an idempotent CLI seed script (`backend/src/scripts/seedPlans.js`) and editable without code changes.
- **Recommended Solution:** **Option B — Database-Driven `plans` Collection.**
  - Maintain a clear distinction between **processing credits** (`monthlyAiCredits`, `monthlyStandardOps`) and **storage capacity** (`maxStorageBytes`, `maxProjects`, `maxUploadSizeBytes`).
  - Configurable fields per plan:
    - `code` (`free` | `pro` | `business`), `name`, `currency` (`INR`), `priceAmount` (integer in paise), `billingCycle` (`free` | `monthly` | `yearly`), `isActive`.
    - `quotas`: `monthlyAiCredits`, `monthlyStandardOps`, `maxUploadSizeBytes`, `maxProjects`, `maxStorageBytes`.
  - **Values Deferred (not invented):** Final prices, exact processing credit amounts, and exact storage limits will be supplied later before production seeding.
- **Reasoning:** Allows pricing, processing credits, and storage/upload limits to be tuned without modifying application business logic.
- **Security Implications:** Razorpay `create-order` must always read `plan.priceAmount` and `plan.currency` from MongoDB `plans` on the server — never trust price/amount sent from the client.
- **Dependencies:** `P3-001` (plan schema & configurable seed structure), `P8-001` (Razorpay order amounts), `P8-003` (`/pricing` copy). Final numbers needed before production launch, not before code scaffolding.
- **Required Owner Approval:** Approved in principle; final numerical values to be provided later.
- **Approval Status:** **APPROVED** (2026-12-10 — Configurable plans, INR, distinct processing credits vs storage capacity; numerical values deferred).

---

### DEC-03: Authentication Transport

- **Description:** Choose JWT transport between React SPA (Vercel) and Express API (Render).
- **Current Status:** **APPROVED** (Production same-site subdomains + `HttpOnly`, `Secure` cookies + CSRF protection).
- **Options:**
  1. **Option A — Custom Same-Site Subdomains + `HttpOnly; Secure` Cookies (Approved):**
     - Production hosts frontend at `app.magiccue.com` (Vercel) and backend at `api.magiccue.com` (Render).
     - Issues JWT in an `HttpOnly`, `Secure`, `SameSite=Lax` (or `SameSite=None` if needed across subdomains, with `Domain=.magiccue.com` only if required) cookie, paired with CSRF protection (`Origin`/`Referer` allowlist + double-submit/custom header check) and strict CORS allowlist (`CLIENT_URL`).
     - Tokens are **never** stored in `localStorage` and secrets/private tokens are **never** exposed to frontend code.
  2. **Option B — `Authorization: Bearer <token>` Header:** Rejected for production to avoid `localStorage` XSS exposure.
- **Recommended Solution:** **Option A — Same-Site Subdomains + `HttpOnly; Secure` Cookies + CSRF Protection.**
  - **Local Development Differences (without weakening production):** Locally (`http://localhost:5173` ↔ `http://localhost:5000`), `localhost` is same-site, so `HttpOnly; SameSite=Lax` cookies work over HTTP with `Secure: NODE_ENV === 'production'` and `CORS` `origin: 'http://localhost:5173', credentials: true`. Production strictly enforces `Secure: true` over HTTPS.
- **Reasoning:** Eliminates XSS token theft via `localStorage` while avoiding Safari/mobile third-party cookie blocking through same-site subdomains.
- **Security Implications:** Requires strict CORS allowlist (`credentials: true`, explicit `CLIENT_URL`), CSRF protection on state-changing routes, and zero `localStorage` token persistence.
- **Dependencies:** `P1-002`, `P1-004`, `P3-002`, `P3-003`, `P11-001`–`P11-003` (DNS/subdomain config in deployment).
- **Required Owner Approval:** Approved.
- **Approval Status:** **APPROVED** (2026-12-10 — Custom same-site subdomains `app.magiccue.com` & `api.magiccue.com`, `HttpOnly` + `Secure` cookies, CSRF protection, strict CORS, no `localStorage`).

---

### DEC-04: Synchronous vs. Asynchronous AI Processing *(PRD Section 0.2 Cross-Reference)*

- **Description:** PRD Section 0.2 notes AI background removal may take 2–15s; MVP assumes synchronous HTTP with 30s timeout and loading overlay (`#processingOverlay`), with `image_operations.status` (`pending`/`processing`/`completed`/`failed`) ready for async polling later.
- **Approval Status:** **PENDING APPROVAL** (documented in `prd.md` Section 0.2; no conflict with Stitch).

---

### DEC-05: Admin Seeding & Provisioning

- **Description:** Define how initial `admin` accounts are provisioned and protected against privilege escalation.
- **Current Status:** **APPROVED** (`ADMIN_EMAILS` allowlist + backend enforcement; initial email configured later).
- **Options:**
  1. **Option A (Manual DB Edit):** Manually edit `role: 'admin'` in MongoDB Atlas Compass.
  2. **Option B (Environment Allowlist `ADMIN_EMAILS` + Backend Enforcement — Approved):** Configure `ADMIN_EMAILS` (comma-separated verified Google emails) in Render env vars. During Google OAuth login (`POST /api/v1/auth/google`), backend verifies the Google ID token/email (`email_verified === true`) and assigns `role: 'admin'` if the email matches `ADMIN_EMAILS`; otherwise strictly assigns `role: 'user'`.
- **Recommended Solution:** **Option B (`ADMIN_EMAILS` allowlist + strict backend RBAC).**
  - Enforce `requireAuth` + `requireRole('admin')` on all `/api/v1/admin/*` routes and APIs; never rely on frontend-only role checks.
  - Never accept `role` in `POST /api/v1/auth/google` or `PATCH /api/v1/users/me` (explicitly strip/whitelist fields via Zod/Joi).
  - Admins cannot suspend themselves (`PATCH /api/v1/admin/users/:userId/status` returns `400` if `userId === req.user.id`).
  - Do not invent or hardcode an admin email; configure `ADMIN_EMAILS` later in environment variables.
- **Reasoning:** Zero manual DB intervention on fresh environments while preventing self-assignment of admin roles.
- **Security Implications:** Only verified Google emails (`email_verified === true`) may match `ADMIN_EMAILS`; `ADMIN_EMAILS` must be kept in Render env vars and never committed.
- **Dependencies:** `P3-002` (`auth.controller.js`), `P9-001` (`/admin` RBAC).
- **Required Owner Approval:** Approved (initial admin email to be configured later).
- **Approval Status:** **APPROVED** (2026-12-10 — `ADMIN_EMAILS` env allowlist, backend Google email verification & route enforcement; no hardcoded email).

---

### DEC-06: Image Retention Policy

- **Description:** Define retention and cleanup rules for original images, edited versions, deleted projects, and user account deletions.
- **Current Status:** **APPROVED** (30-day soft-delete grace period + async Cloudinary cleanup; account deletion separate).
- **Options:**
  1. **Option A (Immediate Hard Delete):** Immediately delete Cloudinary assets and MongoDB records on project delete.
  2. **Option B (30-Day Soft-Delete Grace Period + Async Cloudinary Cleanup — Approved):**
     - **Project Deletion (`DELETE /api/v1/projects/:projectId`):** Marks `projects.status = 'deleted'`, sets `deletedAt = now` and `purgeAfter = now + 30 days`, and immediately hides the project from active user views.
     - **Recovery Window:** During the 30-day grace period, deleted projects remain recoverable (`POST /api/v1/projects/:projectId/restore`) if product requirements support restoration, without losing `images` or `image_versions`.
     - **Asynchronous Cleanup:** After the 30-day grace period expires, a scheduled backend cleanup worker/job asynchronously deletes all associated `cloudinaryPublicId`s (`originals/` + `versions/`) via `cloudinary.api.delete_resources` and removes/purges the MongoDB `projects`, `images`, `image_versions`, and `image_operations` records.
     - **Account Deletion Separation:** Account deletion and project deletion are kept as strictly separate operations.
- **Recommended Solution:** **Option B — 30-Day Soft-Delete Grace Period + Asynchronous Post-Grace Cloudinary Cleanup.**
  - **Backend Responsibilities:**
    1. Filter all normal project queries by `{ userId: req.user.id, status: 'active' }`.
    2. On soft-delete, record `deletedAt` and `purgeAfter` (`+30 days`).
    3. Provide cleanup job (`cleanupExpiredProjects.js`) that queries `{ status: 'deleted', purgeAfter: { $lte: now } }`, deletes Cloudinary assets in batches, and only purges MongoDB records once Cloudinary deletion succeeds (idempotent/retry-safe).
- **Reasoning:** Protects users against accidental deletion while controlling long-term Cloudinary storage costs asynchronously.
- **Security Implications:** Soft-delete, restore, and cleanup queries must strictly scope by `userId` (or internal job context) and namespace Cloudinary assets under `magiccue/users/{userId}/`.
- **Dependencies:** `P5-001` (`Project` schema `deletedAt` / `purgeAfter`), `P7-001` (soft-delete & optional restore APIs), cleanup job.
- **Required Owner Approval:** Approved.
- **Approval Status:** **APPROVED** (2026-12-10 — 30-day soft-delete grace period, recoverable during grace period, async Cloudinary cleanup after 30 days, separate from account deletion).
