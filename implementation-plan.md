# MagicCue — Comprehensive Implementation Plan

**Document Version:** 1.0.0  
**Status:** Ready for Phase 0 Execution  
**Product:** MagicCue – AI Image Editor SaaS  
**Primary References:** [prd.md](file:///d:/MagicCue/prd.md) | [design/README.md](file:///d:/MagicCue/design/README.md) | [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) | [screen-inventory.md](file:///d:/MagicCue/design/screens/screen-inventory.md) | [phase-0-audit.md](file:///d:/MagicCue/docs/phase-0-audit.md) | [decision-log.md](file:///d:/MagicCue/docs/decision-log.md) | [architecture-overview.md](file:///d:/MagicCue/docs/architecture-overview.md)  

---

## Section 1: Project Overview

### 1.1 Product Introduction
**MagicCue** is a web-based AI-powered image editing SaaS platform enabling users to upload, edit, enhance, optimize, manage, and download images from a browser without professional editing software. It pairs **AI Background Removal (ClearBackdrop API)** with deterministic **Cloudinary** transformations (Resize, Compression, Filters, Format Conversion) inside a non-destructive, versioned project workspace.

### 1.2 Project Objectives
1. Deliver a complete, production-ready MVP implementing all 20 modules defined in [prd.md](file:///d:/MagicCue/prd.md).
2. Faithfully translate all 9 Google Stitch UI/UX designs in `design/screens/` into modular React + Tailwind CSS components without altering the visual system.
3. Enforce strict backend security: immutable original images, user-level data isolation, server-only API keys, magic-byte file validation, quota enforcement, and Razorpay HMAC-SHA256 payment verification.
4. Deploy the Frontend SPA to **Vercel** and the Backend REST API to **Render**, connected to **MongoDB Atlas**, **Cloudinary**, **ClearBackdrop API**, and **Razorpay Test Mode**.

### 1.3 Fixed Technology Stack (Mandatory)
| Layer / Feature | Fixed Technology | Deployment / Host |
|---|---|---|
| Frontend & Styling | React + Tailwind CSS | Vercel |
| Backend API | Node.js + Express (`/api/v1`) | Render |
| Database | MongoDB Atlas (Mongoose ODM) | MongoDB Atlas Cloud |
| Authentication | Google OAuth 2.0 + JWT | Backend-verified |
| Image Storage, Resize, Compress, Filters, Format Conversion | Cloudinary | Cloudinary Cloud |
| AI Background Removal | ClearBackdrop API | External REST API |
| Payments | Razorpay Test Mode | Razorpay Sandbox |

### 1.4 Overall Implementation Strategy & Milestones
- **Strategy:** Vertical-slice, dependency-ordered incremental delivery. Build foundation & design system first, followed by auth, secure upload, the 5-tool editor workspace, project/history management, Razorpay billing/quotas, admin console, QA, and deployment.
- **Major Milestones:**
  - **M1 (Foundation & Design System):** Phases 0–2 — Monorepo, DB connection, Tailwind tokens, shared layout shells.
  - **M2 (Auth & Asset Ingestion):** Phases 3–5 — Google OAuth + JWT, Landing/Dashboard, secure Cloudinary upload & immutable originals.
  - **M3 (Core Studio & Projects):** Phases 6–7 — 3-pane Editor, all 5 editing tools, versioning, Before/After, My Projects, History, Download.
  - **M4 (SaaS Monetization & Admin):** Phases 8–9 — Configurable plans, Razorpay Test Mode, atomic usage quotas, Admin Console.
  - **M5 (QA & Production Launch):** Phases 10–11 — Automated/manual test suite, Vercel + Render deployment & verification.

---

## Section 2: Existing Project Audit

### 2.1 Existing Files & Documentation
| Artifact | Path | Status | Notes |
|---|---|---|---|
| Product Requirements Document | [prd.md](file:///d:/MagicCue/prd.md) | Complete | Covers Sections 0, A–S, 20 modules, 10 MongoDB collections, `/api/v1` API inventory. |
| Stitch Raw Export | [stitch_magiccue_ai_image_editor](file:///d:/MagicCue/stitch_magiccue_ai_image_editor/stitch_magiccue_ai_image_editor) | Preserved | Untouched original Stitch export. |
| Design Overview | [design/README.md](file:///d:/MagicCue/design/README.md) | Complete | Documents screen mapping, tokens, and asset notes. |
| Design Guidelines | [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) | Complete | Verified color, typography (`Inter`, `Red Hat Mono`), spacing, radius, and motion tokens. |
| Original Design System | [magiccue_design_system.md](file:///d:/MagicCue/design/design-system/magiccue_design_system.md) | Complete | Source token definitions & voice/content rules. |
| Screen Inventory | [screen-inventory.md](file:///d:/MagicCue/design/screens/screen-inventory.md) | Complete | Maps all 9 screens (`landing-page`, `authentication`, `dashboard`, `image-editor`, `projects`, `history`, `pricing`, `settings`, `admin`). |
| Phase 0 Audit | [phase-0-audit.md](file:///d:/MagicCue/docs/phase-0-audit.md) | Complete (Pending Approval) | Repository audit, 9-screen SHA-256 verification, architecture & security review. |
| Decision Log | [decision-log.md](file:///d:/MagicCue/docs/decision-log.md) | Pending Approval / Blocked | Formal options & recommendations for `DISC-01`–`DISC-05` and `DEC-01`–`DEC-06`. |
| Architecture Overview | [architecture-overview.md](file:///d:/MagicCue/docs/architecture-overview.md) | Complete (Pending Approval) | Verified system, frontend, backend, DB, integration, and deployment architecture. |

> **Verified Doc Note:** `prd.md` Section F.1 lists illustrative `#F8FAFC`/`#4F46E5` colors; [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md) (`#F7F8FA`/`#7957FF`/`#090B10`) is authoritative for UI tokens. Also, `image-editor/code.html` `#panel-convert` shows `PNG`/`JPG`/`WEBP` while `prd.md` Module 9 includes `AVIF` (add `AVIF` card in `P6-005`).

### 2.2 Existing Application Code & Missing References
- **Existing Frontend/Backend Code:** None (`package.json`, `frontend/`, `backend/` do not exist yet — greenfield implementation).
- **Missing Design References:**
  - `magiccue_design_system.md` references `@components/button.html`, `card.html`, `input-field.html`, `slider.html`, and `typography.html`, which were not included in the Stitch export. Reusable components will be extracted directly from the `data-component-*` attributes and markup inside the 9 exported `code.html` screens.
  - No standalone local `assets/` or `references/` screenshots exist; screens use CDN Tailwind, Google Fonts, Material Symbols Outlined, inline SVGs, and sample image URLs.

### 2.3 Discrepancies Between PRD & Stitch Designs (Requiring Alignment)
| ID | Discrepancy | PRD (`prd.md`) | Stitch Design (`design/screens/`) | Resolution / Open Decision |
|---|---|---|---|---|
| **DISC-01** | Editor Comparison UI | Specifies interactive Before/After split-line slider + Version Strip. | `image-editor/code.html` has `Edited`/`Original` toggle + `Undo`/`Redo` buttons; `landing-page/code.html` has `#heroCompareBox` split slider. | **APPROVED:** Implement interactive Before/After split slider, `Edited`/`Original` toggle, `Undo`/`Redo`, and Version Strip in Editor. |
| **DISC-02** | Filter Panel Apply Action | Every editing tool has an explicit **Apply** button creating a new version. | `image-editor/code.html` `#panel-filters` has `Reset`, presets, and 4 sliders, but omits an explicit **Apply Filter** button. | **APPROVED:** Add explicit **Apply Filter** button while preserving `Reset` and presets; creates a new version without overwriting. |
| **DISC-03** | Pricing Billing Cycle & Currency | Yearly billing & INR currency (`plans.currency: 'INR'`). | `pricing/code.html` has `Monthly` / `Yearly (Save 20%)` toggle, `$` placeholders, and storage limits. | **APPROVED:** Support Monthly & Yearly billing in **INR (`₹`)**; keep all prices and limits configurable in DB (`DEC-02`), final values deferred. |
| **DISC-04** | Dashboard Sidebar Tool Links | Tools are selected inside `/editor/:projectId`. | `dashboard/code.html` sidebar includes 5 direct tool links (`AI Background Remover`, `Resize Image`, etc.). | **APPROVED:** Open Editor with selected tool activated; if no project exists yet, guide user through upload/project creation first, then open Editor with requested tool. |
| **DISC-05** | Editor History Access | Includes a `History` drawer/panel in Editor. | `image-editor/code.html` left rail has 5 tools (`Remove BG`, `Resize`, `Compress`, `Filters`, `Convert`). | **APPROVED:** Add `History` drawer/panel in Editor; restoring a previous version creates a **new** version without overwriting or destroying history. |

---

## Section 3: System Architecture

### 3.1 Planned System Architecture

```mermaid
flowchart TB
    subgraph Client["Vercel — React + Tailwind CSS SPA"]
        UI["Pages & Studio Workspace"]
        State["AuthContext / EditorContext / NotificationContext"]
        API_Client["Axios/Fetch API Client (/api/v1)"]
    end

    subgraph Server["Render — Node.js + Express API"]
        MW["CORS, Helmet, Rate Limiter, Auth & RBAC Middleware"]
        Ctrl["Controllers (Auth, Upload, Image, Project, Payment, Admin)"]
        Svc["Services (Cloudinary, ClearBackdrop, Quota, Razorpay, Notification)"]
    end

    subgraph External["Managed Cloud & External Services"]
        DB[("MongoDB Atlas")]
        Google["Google OAuth 2.0"]
        Cloud["Cloudinary (Storage & Transforms)"]
        Clear["ClearBackdrop API (AI BG Removal)"]
        RZP["Razorpay Test Mode (Orders & Webhooks)"]
    end

    UI --> State --> API_Client
    API_Client -->|"HTTPS + JWT/Cookie"| MW --> Ctrl --> Svc
    Svc --> DB
    Svc --> Google
    Svc --> Cloud
    Svc --> Clear
    Svc --> RZP
    UI -->|"Checkout Modal"| RZP
    RZP -->|"Webhook"| MW
```

### 3.2 Core Data & Processing Flows
1. **Authentication Flow:** React obtains Google ID token/code via Google Identity Services → `POST /api/v1/auth/google` → Express verifies with `google-auth-library`, upserts `users`, seeds Free `subscriptions` + `usage_records` on first login, and returns signed JWT (`HttpOnly; Secure; SameSite=None` cookie or Bearer token per `DEC-03`).
2. **Image Upload Flow:** User drops JPG/PNG/WebP → Client validates type/size → `POST /api/v1/uploads` (`multipart/form-data`) → Multer memory buffer + magic-byte check (`file-type`) → Upload to Cloudinary `magiccue/users/{userId}/originals/` → Create `projects`, immutable `images`, and `image_versions` (`v1`).
3. **AI Background Removal Flow:** `POST /api/v1/images/:projectId/remove-background` → Check ownership & `aiCredits` → Log `pending` `image_operations` → Fetch source image → Call ClearBackdrop API with server-side `CLEARBACKDROP_API_KEY` → Upload transparent PNG to Cloudinary `versions/` → Create `image_versions` (`vN+1`), atomically deduct 1 AI credit, update `project.activeVersionId`.
4. **Cloudinary Transformation Flow (Resize, Compress, Filter, Convert):** Backend validates parameters & quota → Applies Cloudinary transformation & persists derived asset via `cloudinary.uploader.explicit` / upload → Saves `image_versions` (`vN+1`) + `image_operations` → Returns new version URL and metadata (`width`, `height`, `fileSizeBytes`, `format`).
5. **Razorpay Payment Flow:** `POST /api/v1/payments/create-order` → Razorpay Checkout Modal → `POST /api/v1/payments/verify` → Backend verifies HMAC-SHA256 signature with `RAZORPAY_KEY_SECRET` → Idempotently marks payment `captured`, activates `subscriptions`, and updates `usage_records`.

---

## Section 4: Frontend Implementation Plan

All frontend modules **must** strictly follow the Stitch `code.html` designs and [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md).

| # | Module | Objective & Required Components | Stitch Reference | Dependencies | Acceptance Criteria |
|---|---|---|---|---|---|
| **FE-01** | **Project Setup** | Initialize Vite + React SPA (`frontend/`), React Router, Axios client, env config (`VITE_API_BASE_URL`). | `design/README.md` | P1-001 | App boots cleanly; `/api/v1/health` reachable from frontend. |
| **FE-02** | **Tailwind Config** | Port exact `tailwind.config` (`colors`, `fontFamily`, `fontSize`, `spacing`, `borderRadius`, `transition*`) + Google Fonts (`Inter`, `Red Hat Mono`, `Material Symbols Outlined`) + `.checkerboard-light` / `.checkerboard-dark`. | `design-guidelines.md` | FE-01 | All Stitch utility classes (`bg-light-surface`, `text-display-lg`, `p-gutter-md`) render identically. |
| **FE-03** | **Design System & Reusable Components** | Build `Button` (primary, secondary, with-icon, icon), `Card`, `InputField`, `Slider`, `Badge`, `Modal`, `Toast`, `Skeleton`, `EmptyState`, `BeforeAfterSlider`. | `landing-page/code.html`, `image-editor/code.html` | FE-02 | Components match Stitch tokens, `120ms` transitions, and `focus-visible` rings. |
| **FE-04** | **App Layouts & Navigation** | Build `PublicLayout` (sticky navbar + footer), `AppShell` (`lg:w-64` sidebar, Pro Plan credit bar, user footer, `lg:hidden` mobile header, notification bell), `ProtectedRoute`, `AdminRoute`. | `dashboard/code.html`, `admin/code.html` | FE-03 | Sidebar collapses on `<1024px`; unauthenticated users redirected to `/login`. |
| **FE-05** | **Landing Page (`/`)** | Hero with `#heroCompareBox` interactive Before/After demo, 5-tool feature cards, How It Works, dynamic Pricing preview, Footer. | `landing-page/code.html` | FE-03, FE-04 | Matches Stitch layout; CTAs route to `/login` or `/dashboard`. |
| **FE-06** | **Authentication UI (`/login`)** | Split 12-col layout: Google OAuth button (`#googleAuthBtn`), loading feedback, security badges, dark right preview card. | `authentication/code.html` | FE-04, BE Auth | Google sign-in exchanges token with `/api/v1/auth/google` and redirects to `/dashboard`. |
| **FE-07** | **User Dashboard (`/dashboard`)** | Greeting header, AI credit pill, Upload CTA, drag-and-drop upload card, recent projects grid, empty onboarding state. | `dashboard/code.html` | FE-04, FE-09 | Displays live user name, usage bar, and up to 6 recent projects. |
| **FE-08** | **Image Editor Workspace (`/editor/:projectId`)** | Dark-mode (`class="dark"`) 3-pane studio: Topbar (back, editable title, Saved pill, Undo/Redo, Download), Left `80px` tool rail, Center `#090B10` canvas + `.checkerboard-dark` + zoom bar + `Edited`/`Original`/Compare slider, Right `320px` inspector + Version Strip. | `image-editor/code.html` | FE-03, BE Projects | Loads `activeVersionId`; switching versions & zooming work smoothly; original preserved. |
| **FE-09** | **Image Upload Interface** | Drag-and-drop + file picker, client MIME/size pre-check, upload progress bar, `POST /api/v1/uploads` integration. | `dashboard/code.html` | FE-04, BE Uploads | Valid upload creates project and navigates to `/editor/:projectId`; invalid file shows inline error. |
| **FE-10** | **Background Removal UI** | `panel-bg`: Transparent Grid toggle, `Remove Background` CTA, processing overlay (`#processingOverlay`), `Download PNG`. | `image-editor/code.html` | FE-08, BE Image | Calls `remove-background`; displays transparent PNG on checkerboard; handles `402` quota modal. |
| **FE-11** | **Resize UI** | `panel-resize`: Width/Height inputs, aspect-ratio lock math, `1080×1080` & `1920×1080` presets, `Apply Resize`. | `image-editor/code.html` | FE-08, BE Image | Aspect lock auto-computes paired dimension; Apply creates new version. |
| **FE-12** | **Compression UI** | `panel-compress`: Quality slider (`10–100%`), Auto toggle, Original vs Output size readout, `Compress Image`. | `image-editor/code.html` | FE-08, BE Image | Displays actual byte reduction `%` after backend response. |
| **FE-13** | **Filters UI** | `panel-filters`: `Reset` button, presets (`Original`, `Studio Crisp`, `Mono`, etc.), Brightness/Contrast/Saturation/Blur sliders, `Apply Filter` CTA (`DISC-02`). | `image-editor/code.html` | FE-08, BE Image | Live CSS preview before Apply; Apply persists Cloudinary version; Reset restores baseline. |
| **FE-14** | **Format Conversion UI** | `panel-convert`: Format cards (`PNG`, `JPG`, `WebP`, `AVIF`) with transparency guidance + `Convert` CTA. | `image-editor/code.html` | FE-08, BE Image | Converts and updates format badge + download extension. |
| **FE-15** | **My Projects (`/projects`)** | Search (`#projectSearch`), sort/filter toolbar, project grid with Rename/Delete/Open/Download actions, empty state. | `projects/code.html` | FE-04, BE Projects | Search, rename, and delete with confirmation update UI & MongoDB. |
| **FE-16** | **Processing History (`/history`)** | Responsive operations table (`Original → Processed`, `Operation`, `Date & Time`, `Status`, `Project` link) + filters. | `history/code.html` | FE-04, BE History | Displays both `completed` and `failed` operations with pagination. |
| **FE-17** | **Pricing (`/pricing`)** | Plan cards fetched from `/api/v1/subscriptions/plans`, current plan highlight, Feature Comparison table, Razorpay checkout trigger. | `pricing/code.html` | FE-04, BE Payments | Razorpay modal opens on Upgrade; backend verification updates active plan immediately. |
| **FE-18** | **User Settings (`/settings`)** | Profile & Google OAuth status card, editable display name, default canvas/export preferences, Save Changes CTA. | `settings/code.html` | FE-04, BE Users | Saves changes to `/api/v1/users/me` and persists across reload. |
| **FE-19** | **Admin Dashboard (`/admin`)** | Dark admin sidebar + Light main workspace: 4 KPI cards, tool usage bars, user management table (suspend/activate), failed ops & payment logs. | `admin/code.html` | FE-04, BE Admin | Restricted to `role === 'admin'`; actions call `/api/v1/admin/*`. |
| **FE-20** | **Responsive & Mobile Polish** | Verify `375px`, `768px`, `1024px`, `1280px` breakpoints; mobile slide-over sidebar; stacked mobile Editor with bottom tool sheet. | All 9 `code.html` files | FE-05 to FE-19 | Zero horizontal overflow; all controls usable on touch & desktop. |

---

## Section 5: Backend Implementation Plan

All backend code lives in `backend/src/` following strict **Routes → Middlewares → Controllers → Services → Models** separation.

| # | Module | Responsibilities | Dependencies | Models & Endpoints | Validation, Security & Testing |
|---|---|---|---|---|---|
| **BE-01** | **Express App Setup** | Configure `app.js`, CORS (`CLIENT_URL`, `credentials: true`), Helmet, JSON parser (`1mb`), `/api/v1/health`. | None | `GET /api/v1/health` | Validate `env.js` on startup; test health check returns `200 OK`. |
| **BE-02** | **MongoDB Connection** | Connect Mongoose to `MONGODB_URI` with retry/graceful shutdown. | BE-01 | `config/db.js` | Verify connection pool & error logging on disconnect. |
| **BE-03** | **Database Models** | Implement all 10 Mongoose schemas & indexes (Section 6). | BE-02 | `User`, `Plan`, `Project`, `Image`, `ImageVersion`, `ImageOperation`, `Subscription`, `Payment`, `UsageRecord`, `Notification` | Schema-level enums, required fields, unique/compound indexes; seed default `plans`. |
| **BE-04** | **Google OAuth Auth** | Verify Google token/code via `google-auth-library`; upsert user; create Free subscription + usage record + welcome notification on first login. | BE-03 | `User`, `Plan`, `Subscription`, `UsageRecord`, `Notification`; `POST /api/v1/auth/google` | Reject unverified email (`email_verified === false`) and `suspended` users (`403`). Test valid/invalid tokens. |
| **BE-05** | **JWT Session Management** | Sign & verify `HS256` JWT; set/clear `HttpOnly` cookie (or Bearer fallback per `DEC-03`); `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`. | BE-04 | `User`; `/auth/me`, `/auth/logout` | Test expired/tampered JWT rejection (`401`). |
| **BE-06** | **Auth & RBAC Middleware** | `requireAuth` (verifies JWT + active user status) and `requireRole('admin')`. | BE-05 | All protected & `/api/v1/admin/*` routes | Test non-admin receives `403` on admin routes; suspended user blocked. |
| **BE-07** | **Image Upload Service** | `multer` memory buffer, MIME + magic-byte (`file-type`) validation, plan max-size check, project/image/`v1` creation. | BE-06, BE-08 | `Project`, `Image`, `ImageVersion`, `UsageRecord`; `POST /api/v1/uploads` | Reject renamed executables/SVG (`400`), oversized files (`413`). Test rollback if Cloudinary fails. |
| **BE-08** | **Cloudinary Integration** | `cloudinary.service.js`: upload originals (`magiccue/users/{userId}/originals/`), persist derived versions (`versions/`), delete project resources. | BE-01 | `CLOUDINARY_*` env vars | Keep `CLOUDINARY_API_SECRET` server-only; test upload, explicit transform, and bulk delete. |
| **BE-09** | **ClearBackdrop Integration** | `clearBackdrop.service.js`: adapter calling `CLEARBACKDROP_API_URL` with `CLEARBACKDROP_API_KEY`, uploading cutout PNG to Cloudinary. *(Contract per `DEC-01`)*. | BE-08 | `POST /api/v1/images/:projectId/remove-background` | Timeout (30s), bounded retry (1x on 5xx), 0 credits charged on failure. Test with mocked ClearBackdrop API. |
| **BE-10** | **Image Transformation Services** | Resize, Compress, Filter, Convert via Cloudinary; download proxy/attachment endpoint. | BE-08, BE-15 | `ImageVersion`, `ImageOperation`; `/resize`, `/compress`, `/filter`, `/convert`, `/download` | Validate bounds (`width`/`height` 16–8000px, `quality` 10–100, allowed formats/presets). Test non-destructive `v1` preservation. |
| **BE-11** | **Project Management APIs** | List/search/sort projects, get full project details + versions, rename/set active version, delete project + Cloudinary cleanup. | BE-03, BE-06, BE-08 | `Project`, `Image`, `ImageVersion`, `ImageOperation`; `/api/v1/projects/*` | Filter every query by `{ userId: req.user.id }`. Test IDOR protection (cross-user returns `404`). |
| **BE-12** | **Image History APIs** | Paginated account-level `image_operations` history with type/status filters. | BE-03, BE-06 | `ImageOperation`; `GET /api/v1/history` | Scoped to `req.user.id`; verify `failed` ops show `creditsCharged: 0`. |
| **BE-13** | **Subscription Management** | Public plans list (`GET /api/v1/subscriptions/plans`) + current user subscription (`GET /api/v1/subscriptions/current`). | BE-03, BE-06 | `Plan`, `Subscription` | Ensure plans are DB-configured, not hardcoded. |
| **BE-14** | **Razorpay Integration** | Create order, verify HMAC-SHA256 signature (`crypto.timingSafeEqual`), idempotent webhook handler, activate subscription & upgrade usage limits. | BE-13, BE-15 | `Payment`, `Subscription`, `UsageRecord`, `Notification`; `/api/v1/payments/*` | Reject forged signatures (`400`); test duplicate `/verify` & `/webhook` idempotency. |
| **BE-15** | **Usage & Credit Management** | `quota.service.js`: pre-check remaining credits/ops before processing; atomic `$inc` only after success; 80%/100% quota notifications. | BE-03 | `UsageRecord`, `Notification`; `GET /api/v1/users/me/usage` | Test concurrent requests cannot exceed `aiCreditsLimit`. |
| **BE-16** | **Admin APIs** | Platform metrics aggregation, user list & suspend/activate, failed ops log, payment logs. | BE-06 | `User`, `Subscription`, `ImageOperation`, `Payment`; `/api/v1/admin/*` | Prevent admin self-suspension (`400`); enforce `requireRole('admin')`. |
| **BE-17** | **Error Handling** | Centralized `AppError` + `errorHandler` middleware mapping validation, Mongoose, Multer, and provider errors to standard JSON. | BE-01 | Global middleware | Never leak stack traces in `production`. |
| **BE-18** | **Logging, Sanitization & Rate Limiting** | Structured logger (`pino`/`winston`), `express-mongo-sanitize`, `zod`/`joi` request validation, `express-rate-limit` per route group. | BE-01 | Global & route middlewares | Test rate limit `429` responses and NoSQL operator stripping. |

---

## Section 6: Database Implementation Plan

Based strictly on **Section H** of [prd.md](file:///d:/MagicCue/prd.md), implement 10 Mongoose models in the following dependency order:

1. **Tier 1 (Independent):** `Plan` (`plans`), `User` (`users`)
2. **Tier 2 (User-Scoped):** `Subscription` (`subscriptions`), `Payment` (`payments`), `UsageRecord` (`usage_records`), `Notification` (`notifications`)
3. **Tier 3 (Asset & Workspace Core):** `Project` (`projects`), `Image` (`images`), `ImageOperation` (`image_operations`), `ImageVersion` (`image_versions`)

### Key Implementation Rules
- **Ownership & Isolation:** Every Tier 2 and Tier 3 collection includes `userId: { type: ObjectId, ref: 'User', required: true, index: true }`. All user-facing queries must include `userId` in the filter.
- **Immutability:** `Image` (`isOriginal: true`) has no update/overwrite endpoint; `ImageVersion` (`versionNumber: 1`) mirrors the original and is never mutated.
- **Indexes & Uniqueness:** Enforce unique indexes on `users.googleId`, `users.email`, `plans.code`, `projects` (`{ userId: 1, status: 1, updatedAt: -1 }`), `image_versions` (`{ projectId: 1, versionNumber: 1 }`), `payments.razorpayOrderId`, and `usage_records` (`{ userId: 1, periodKey: 1 }`).
- **Consistency:** On project deletion, wrap DB cleanup (`projects`, `images`, `image_versions`, `image_operations`) cleanly and invoke Cloudinary `delete_resources` for all associated `cloudinaryPublicId`s.

---

## Section 7: API Implementation Plan

All endpoints use base path `/api/v1` (see **Section I** of [prd.md](file:///d:/MagicCue/prd.md) for full request/response contracts).

### Frontend-to-Backend Dependency Matrix

| Frontend Screen / Module | Required Backend APIs (Must Be Ready Before Full Integration) |
|---|---|
| **Landing Page (`/`)** | `GET /api/v1/subscriptions/plans` |
| **Authentication (`/login`)** | `POST /api/v1/auth/google`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` |
| **Dashboard (`/dashboard`)** | `GET /api/v1/users/me/usage`, `GET /api/v1/projects?limit=6`, `POST /api/v1/uploads` |
| **Image Editor (`/editor/:projectId`)** | `GET /api/v1/projects/:projectId`, `PATCH /api/v1/projects/:projectId`, `POST /api/v1/images/:projectId/{remove-background\|resize\|compress\|filter\|convert}`, `GET /api/v1/images/:projectId/versions/:versionId/download` |
| **My Projects (`/projects`)** | `GET /api/v1/projects`, `PATCH /api/v1/projects/:projectId`, `DELETE /api/v1/projects/:projectId` |
| **Processing History (`/history`)** | `GET /api/v1/history` |
| **Pricing (`/pricing`)** | `GET /api/v1/subscriptions/plans`, `GET /api/v1/subscriptions/current`, `POST /api/v1/payments/create-order`, `POST /api/v1/payments/verify`, `GET /api/v1/payments/history` |
| **Settings (`/settings`)** | `GET /api/v1/auth/me`, `PATCH /api/v1/users/me` |
| **Admin Dashboard (`/admin`)** | `GET /api/v1/admin/metrics`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:userId/status`, `GET /api/v1/admin/operations/failed`, `GET /api/v1/admin/payments` |
| **Global Notification Bell** | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` |

---

## Section 8: Development Phases

Implementation proceeds strictly in the following 12 sequential phases (Phases 0–11):

1. **Phase 0: Documentation and Repository Preparation** — Audit repo, verify PRD & Stitch designs, resolve/confirm open decisions (`DEC-01` to `DEC-06`, `DISC-01` to `DISC-05`), initialize Git & conventions.
2. **Phase 1: Project Foundation** — Scaffold `frontend/` (React + Vite + Tailwind) and `backend/` (Node + Express + MongoDB Atlas), `.env.example` files, `/api/v1/health`, CORS, and API client.
3. **Phase 2: Design System and Frontend Foundation** — Port Stitch Tailwind config, load fonts/icons, build reusable UI primitives (`Button`, `Card`, `Input`, `Slider`, `Modal`, `Toast`, `BeforeAfterSlider`) and layout shells (`PublicLayout`, `AppShell`).
4. **Phase 3: Authentication** — Implement Mongoose `User`/`Plan`/`Subscription`/`UsageRecord` models, Google OAuth verification, JWT session management, `requireAuth`/`requireRole`, `/login` UI, and `ProtectedRoute`.
5. **Phase 4: Core Dashboard** — Build Landing Page (`/`), User Dashboard (`/dashboard`), persistent sidebar, credit widget, and frontend Upload dropzone UI.
6. **Phase 5: Image Upload and Storage** — Configure Cloudinary SDK, `multer` + magic-byte validation, `POST /api/v1/uploads`, `Project`/`Image`/`ImageVersion` (`v1`) persistence, and auto-redirect to Editor.
7. **Phase 6: Image Editor** — Build 3-pane dark Editor Workspace (`/editor/:projectId`), Zoom & Before/After comparison, ClearBackdrop `remove-background`, Cloudinary `resize`/`compress`/`filter`/`convert`, Version Strip, and secure Download.
8. **Phase 7: Projects and History** — Implement `/projects` (search, sort, rename, delete + Cloudinary cleanup), `/history` (account operations log), `/settings` (profile & preferences), and Notification Center.
9. **Phase 8: SaaS Payments** — Implement `/pricing`, Razorpay Test Mode order creation, HMAC-SHA256 `/verify`, idempotent `/webhook`, subscription activation, and atomic `quota.service.js` enforcement.
10. **Phase 9: Admin Dashboard** — Implement `/api/v1/admin/*` endpoints and `/admin` UI (KPIs, user management/suspension, failed operation logs, payment records).
11. **Phase 10: Testing and Quality Assurance** — Execute unit, API integration, auth/IDOR, image processing, Razorpay signature, UI, and responsive (`375px`–`1280px`) test suites.
12. **Phase 11: Production Deployment** — Deploy `frontend/` to Vercel and `backend/` to Render, configure production env vars & MongoDB Atlas IP/network rules, verify Razorpay webhook URL & Google OAuth origins, run live smoke tests.

---

## Section 9: Task Breakdown

### Phase 0: Documentation and Repository Preparation
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P0-001` | Phase 0 | Audit PRD & Stitch Designs | Cross-check `prd.md` against all 9 `design/screens/*/code.html` files and log discrepancies (`DISC-01`–`DISC-05`). | Critical | None | Verified audit in `docs/phase-0-audit.md` & `docs/decision-log.md` | All 9 screens & 20 modules mapped; `DISC-01`–`DISC-05` approved. | Completed (Docs) |
| `P0-002` | Phase 0 | Confirm External API & Billing Decisions | Confirm ClearBackdrop contract (`DEC-01`), configurable pricing/quotas (`DEC-02`), cookie auth (`DEC-03`), admin seeding (`DEC-05`), and retention (`DEC-06`). | Critical | `P0-001` | Confirmed config spec in `docs/decision-log.md` | `DEC-02`, `DEC-03`, `DEC-05`, `DEC-06` approved; `DEC-01` blocks `P6-002` only; `DEC-04` pending. | Partially Blocked (`DEC-01`) |
| `P0-003` | Phase 0 | Initialize Repo Conventions | Create root `.gitignore`, ESLint/Prettier rules, and folder skeleton (`frontend/`, `backend/`). | High | `P0-001` | `.gitignore`, lint config, base dirs | `prd.md`, `design/`, and `stitch_magiccue_ai_image_editor/` remain intact. | Completed |

### Phase 1: Project Foundation
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P1-001` | Phase 1 | Scaffold React + Vite Frontend | Initialize React app in `frontend/` with React Router DOM and Axios instance. | Critical | `P0-003` | `frontend/package.json`, `src/api/client.js` | `npm run dev` boots without errors. | Completed |
| `P1-002` | Phase 1 | Scaffold Node + Express Backend | Initialize Express app in `backend/` with `env.js`, Helmet, CORS, JSON parser, `AppError`, and `/api/v1/health`. | Critical | `P0-003` | `backend/package.json`, `src/app.js`, `src/server.js` | `GET /api/v1/health` returns `200 OK { success: true }`. | Completed |
| `P1-003` | Phase 1 | Configure MongoDB Atlas Connection | Implement `backend/src/config/db.js` with Mongoose connection & graceful shutdown. | Critical | `P1-002` | `backend/src/config/db.js` | Server logs successful MongoDB Atlas connection on startup. | Completed |
| `P1-004` | Phase 1 | Verify Frontend-Backend Communication | Connect frontend API client to `VITE_API_BASE_URL` and verify CORS + health check call. | High | `P1-001`, `P1-002` | Working `/api/v1/health` probe from React | Browser console shows zero CORS errors. | Completed |

### Phase 2: Design System and Frontend Foundation
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P2-001` | Phase 2 | Port Stitch Tailwind Config & Fonts | Configure `tailwind.config.js` with all tokens from `design-guidelines.md`; load `Inter`, `Red Hat Mono`, `Material Symbols Outlined`; add `.checkerboard-*` CSS. | Critical | `P1-001` | `frontend/tailwind.config.js`, `index.html`, `index.css` | All Stitch color, font, spacing, and radius classes render accurately. | Completed |
| `P2-002` | Phase 2 | Build Reusable UI Primitives | Implement `Button`, `Card`, `InputField`, `Slider`, `Badge`, `Modal`, `Toast`, `Skeleton`, `EmptyState`, `BeforeAfterSlider`. | Critical | `P2-001` | `frontend/src/components/common/*` | Components match Stitch styling, `120ms` transitions, and WCAG AA focus rings. | Completed |
| `P2-003` | Phase 2 | Build App Layout Shells & Navigation | Implement `PublicLayout`, `AppShell` (`lg:w-64` sidebar + `lg:hidden` mobile header + Notification Bell), and `AdminLayout`. | Critical | `P2-002` | `frontend/src/components/layout/*` | Sidebar collapses cleanly on `<1024px`; matches `dashboard/code.html` & `admin/code.html`. | Completed |

### Phase 3: Authentication
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P3-001` | Phase 3 | Implement Core Auth & Plan Models | Create Mongoose models `User`, `Plan` (INR, Monthly/Yearly, configurable credits vs storage per `DEC-02`), `Subscription`, `UsageRecord`, `Notification` + configurable seed script. | Critical | `P1-003` | `backend/src/models/{User,Plan,Subscription,UsageRecord,Notification}.js` | Models enforce unique indexes (`googleId`, `email`, `plans.code`); no hardcoded business values or mass-assigned `role`. | Completed |
| `P3-002` | Phase 3 | Implement Google OAuth & JWT Backend | Build `POST /api/v1/auth/google` (verifies Google email against `ADMIN_EMAILS` per `DEC-05`), `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`, `requireAuth`, `requireRole('admin')`, `HttpOnly; Secure` cookies + CSRF protection (`DEC-03`). | Critical | `P3-001` | `auth.controller.js`, `auth.routes.js`, `auth.middleware.js` | Valid Google token sets `HttpOnly` cookie (no `localStorage` token); invalid/suspended returns `401`/`403`; backend RBAC enforced. | Completed |
| `P3-003` | Phase 3 | Build Authentication UI & Route Guards | Implement `/login` (`authentication/code.html`), `AuthContext`, `ProtectedRoute`, `AdminRoute`. | Critical | `P2-003`, `P3-002` | `pages/Login.jsx`, `context/AuthContext.jsx` | Google sign-in persists session across reload and redirects to `/dashboard`. | Completed |

### Phase 4: Core Dashboard
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P4-001` | Phase 4 | Build Public Landing Page | Implement `/` matching `landing-page/code.html` including `#heroCompareBox` interactive slider and dynamic plan cards. | High | `P2-003` | `frontend/src/pages/Landing.jsx` | Responsive at `375px`–`1280px`; CTAs route to `/login` or `/dashboard`. | Completed |
| `P4-002` | Phase 4 | Build User Dashboard UI | Implement `/dashboard` matching `dashboard/code.html` (greeting, credit pill, upload dropzone, recent projects grid, empty state). | Critical | `P3-003` | `frontend/src/pages/Dashboard.jsx`, `components/dashboard/*` | Displays live quota and recent projects (or onboarding empty state). | Completed |

### Phase 5: Image Upload and Storage
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P5-001` | Phase 5 | Implement Asset & Project Models | Create Mongoose models `Project` (including `deletedAt`, `purgeAfter` for 30-day soft delete per `DEC-06`), `Image`, `ImageVersion`, `ImageOperation` with required indexes. | Critical | `P1-003` | `backend/src/models/{Project,Image,ImageVersion,ImageOperation}.js` | Unique compound index on `image_versions` (`projectId`, `versionNumber`). | Completed |
| `P5-002` | Phase 5 | Implement Cloudinary Service & Upload API | Configure `cloudinary.js`, `multer` + `file-type` magic-byte validation, `POST /api/v1/uploads` storing `originals/`. | Critical | `P5-001`, `P3-002` | `cloudinary.service.js`, `upload.controller.js`, `upload.routes.js` | Invalid/oversized files rejected (`400`/`413`); valid upload creates `Project` + `v1`. | Completed |
| `P5-003` | Phase 5 | Integrate Upload Dropzone with Backend | Wire Dashboard/Projects upload dropzone to `POST /api/v1/uploads` with progress bar & redirect to `/editor/:projectId`. | Critical | `P4-002`, `P5-002` | `hooks/useUpload.js`, `UploadDropzone.jsx` | Dropping a valid PNG/JPG/WebP uploads and opens `/editor/:projectId`. | Completed |

### Phase 6: Image Editor
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P6-001` | Phase 6 | Implement Project Read/Update, Version Restore & Download APIs | Build `GET /api/v1/projects/:projectId`, `PATCH /api/v1/projects/:projectId`, `POST .../versions/:versionId/restore` (creates new version per `DISC-05`), and `GET .../download`. | Critical | `P5-002` | `project.controller.js`, `image.controller.js` | Cross-user access returns `404`; restoring version creates `vN+1` without destroying history; download returns attachment headers. | Completed |
| `P6-002` | Phase 6 | Implement ClearBackdrop AI BG Removal API | Build `clearBackdrop.service.js` and `POST /api/v1/images/:projectId/remove-background` with Cloudinary PNG persistence. | Critical | `P5-002`, `P8-002`, `DEC-01` | `clearBackdrop.service.js`, `image.controller.js` | Original untouched; new `v(N+1)` PNG created; 0 credits deducted on failure. | Completed |
| `P6-003` | Phase 6 | Implement Cloudinary Transform APIs | Build `resize`, `compress`, `filter`, and `convert` endpoints persisting new `ImageVersion` + `ImageOperation` records. | Critical | `P5-002` | `imageTransform.service.js`, `image.routes.js` | Each tool validates params, preserves `v1`, and returns updated dimensions/bytes. | Completed |
| `P6-004` | Phase 6 | Build 3-Pane Editor Workspace UI | Implement `/editor/:projectId` matching `image-editor/code.html` (topbar, tool rail, dark canvas, zoom, `Edited`/`Original`/Compare slider, Version Strip). | Critical | `P2-002`, `P6-001` | `pages/Editor.jsx`, `components/editor/*` | Smooth zoom, Compare slider, version switching, and project rename/save. | Completed |
| `P6-005` | Phase 6 | Wire All 5 Editor Tool Panels | Connect `panel-bg`, `panel-resize`, `panel-compress`, `panel-filters` (+ Apply CTA per `DISC-02`), and `panel-convert` + Download to backend APIs. | Critical | `P6-002`, `P6-003`, `P6-004` | Tool panel components & `EditorContext.jsx` | All 5 tools execute end-to-end, show loading overlay, and update canvas/versions. | Completed |

### Phase 7: Projects and History
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P7-001` | Phase 7 | Implement Projects List/Soft-Delete/Cleanup & History APIs | Build `GET /api/v1/projects` (search/sort/paginate), `DELETE /api/v1/projects/:projectId` (30-day soft-delete + optional restore per `DEC-06`), async Cloudinary cleanup job after 30 days, `GET /api/v1/history`. | High | `P6-001` | `project.controller.js`, `history.controller.js`, `cleanupExpiredProjects.js` | Soft-deleted projects are hidden & recoverable for 30 days; post-grace async job purges Cloudinary assets & DB; separate from account deletion. | Completed |
| `P7-002` | Phase 7 | Implement User Settings & Notifications APIs | Build `PATCH /api/v1/users/me` and `/api/v1/notifications/*`. | Medium | `P3-002` | `user.controller.js`, `notification.controller.js` | Display name & preferences persist; notifications mark read cleanly. | Completed |
| `P7-003` | Phase 7 | Build My Projects, History & Settings Pages | Implement `/projects` (`projects/code.html`), `/history` (`history/code.html`), `/settings` (`settings/code.html`), and Notification Bell. | High | `P7-001`, `P7-002` | `Projects.jsx`, `History.jsx`, `Settings.jsx` | Search/sort/rename/delete work; history filters work; settings save. | Completed |

### Phase 8: SaaS Payments & Usage Enforcement
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P8-001` | Phase 8 | Implement Plans & Razorpay Backend | Build `/api/v1/subscriptions/*` (INR, Monthly/Yearly per `DISC-03` & `DEC-02`), `/api/v1/payments/create-order`, `/verify` (HMAC-SHA256), `/webhook` (raw-body signature + idempotent), `/history`. | Critical | `P3-001` | `payment.service.js`, `payment.controller.js`, `payment.routes.js` | Tampered signature rejected (`400`); valid verify/webhook activates plan once; prices read from DB `plans`. | Completed |
| `P8-002` | Phase 8 | Implement Atomic Quota Enforcement | Build `quota.service.js` & middleware enforcing `aiCreditsLimit` and `maxUploadSizeBytes`; atomic `$inc` post-success. | Critical | `P3-001` | `quota.service.js`, `quota.middleware.js` | Requests at 0 credits return `402 QUOTA_EXCEEDED`. | Completed |
| `P8-003` | Phase 8 | Build Pricing & Checkout UI | Implement `/pricing` (`pricing/code.html`) + Razorpay Checkout Modal integration + Upgrade Modal on `402`. | Critical | `P8-001`, `P8-002` | `pages/Pricing.jsx`, `hooks/useRazorpay.js` | Test-mode payment updates UI plan badge and credits immediately. | Completed |

### Phase 9: Admin Dashboard
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P9-001` | Phase 9 | Implement Admin Backend APIs | Build `/api/v1/admin/{metrics,users,users/:id/status,operations/failed,payments}` protected by `requireRole('admin')`. | High | `P3-002`, `P8-001` | `admin.controller.js`, `admin.routes.js` | Non-admin gets `403`; self-suspension rejected (`400`). | Completed |
| `P9-002` | Phase 9 | Build Admin Console UI | Implement `/admin` matching `admin/code.html` (dark sidebar, 4 KPI cards, tool stats, user/error/payment tables). | High | `P9-001`, `P2-003` | `pages/Admin.jsx` | Admin can search/suspend users and inspect failed operations & payments. | Completed |

### Phase 10: Testing and Quality Assurance
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P10-001` | Phase 10 | Backend Unit & API Integration Tests | Write tests for auth, magic bytes, IDOR isolation, quotas, mocked ClearBackdrop/Cloudinary, and Razorpay HMAC verification. | Critical | Phase 9 | `backend/tests/*` | All backend tests pass with zero skipped security assertions. | Completed |
| `P10-002` | Phase 10 | Frontend, E2E & Responsive QA | Verify all 9 screens at `375px`, `768px`, `1024px`, `1280px`; test error/empty/loading states and full Upload→Edit→Save→Download flow. | Critical | `P10-001` | QA checklist report | Zero console errors, zero horizontal overflow, all MVP criteria pass. | Completed |

### Phase 11: Production Deployment
| Task ID | Phase | Task Name | Description | Priority | Dependencies | Deliverables | Acceptance Criteria | Status |
|---|---|---|---|---|---|---|---|---|
| `P11-001` | Phase 11 | Deploy Backend to Render | Configure Render web service (`render.yaml`, `trust proxy`, cross-origin `SameSite=None` / `COOKIE_DOMAIN` cookies, multi-origin CORS/CSRF), all backend env vars, MongoDB Atlas access, and `/api/v1/health` check. | Critical | `P10-002` | `render.yaml` & Live Render API URL | `GET /api/v1/health` returns `200 OK` over HTTPS. | Config Ready (Deploy Pending) |
| `P11-002` | Phase 11 | Deploy Frontend to Vercel | Configure Vercel project (`frontend/vercel.json` SPA rewrites, zero hardcoded `localhost` URLs), `VITE_*` env vars, and `CLIENT_URL` CORS match. | Critical | `P11-001` | `frontend/vercel.json` & Live Vercel App URL | Production SPA loads and communicates with Render API. | Config Ready (Deploy Pending) |
| `P11-003` | Phase 11 | Configure External Callbacks & Smoke Test | Document deployment & smoke checklist in `docs/deployment-runbook.md`; register Vercel origin in Google Cloud OAuth, Render webhook URL in Razorpay Test Mode, and run full end-to-end live smoke test. | Critical | `P11-002` | `docs/deployment-runbook.md` & Verified checklist | OAuth login, upload, AI edit, download, and Razorpay test checkout pass in production. | Runbook Ready (Live Test Pending) |

---

## Section 10: Integration Strategy

| Integration Pair | Connection Mechanism & Data Flow | Critical Dependency / Contract |
|---|---|---|
| **React Frontend ↔ Express Backend** | Axios/Fetch client (`VITE_API_BASE_URL`) with `withCredentials: true` (or `Authorization: Bearer`) and global `401`/`402` response interceptors. | CORS `origin: CLIENT_URL, credentials: true` must match Vercel domain. |
| **Express Backend ↔ MongoDB Atlas** | Mongoose ODM via `MONGODB_URI`; connection established before `app.listen()`. | Compound indexes created on startup; all user queries scoped by `userId`. |
| **Express Backend ↔ Cloudinary** | Official `cloudinary` Node SDK (`CLOUDINARY_*` env vars). Uploads `originals/` via buffer stream; creates `versions/` via `explicit`/upload; deletes via `delete_resources`. | `CLOUDINARY_API_SECRET` never sent to client. |
| **Express Backend ↔ ClearBackdrop API** | `clearBackdrop.service.js` adapter sends source image to `CLEARBACKDROP_API_URL` with `CLEARBACKDROP_API_KEY`, then uploads PNG result to Cloudinary. | **Blocked on `DEC-01`:** Verify exact endpoint, header, and response format before Phase 6 live integration. |
| **Express Backend ↔ Razorpay Test Mode** | `razorpay` Node SDK creates orders; `crypto` verifies HMAC-SHA256 on `/verify` and `X-Razorpay-Signature` on `/webhook`. | Frontend loads Razorpay Checkout script with `VITE_RAZORPAY_KEY_ID` only. |
| **Auth ↔ Protected Frontend Routes** | `AuthContext` calls `GET /api/v1/auth/me` on app boot; `ProtectedRoute` & `AdminRoute` gate routes based on `user` and `user.role`. | Suspended users receive `403` and are signed out cleanly. |
| **Project Management ↔ Image Processing** | Processing endpoints validate `projectId` ownership, read `sourceVersionId`, append `ImageVersion`, log `ImageOperation`, and update `Project.activeVersionId`. | `Image` (`isOriginal: true`) is read-only after creation. |
| **Subscription Plans ↔ Usage Limits** | `quota.middleware.js` reads active `UsageRecord` for current `periodKey`; blocks at limit with `402`; `payment.service.js` updates limits upon verified payment. | Atomic `$inc` prevents concurrent over-spend. |

---

## Section 11: Testing Strategy

1. **Unit Tests:**
   - Magic-byte file validation (`magicBytes.js`), aspect-ratio math, byte/percentage formatters, Razorpay HMAC-SHA256 verification helper, and `AppError` mapping.
2. **Database & Model Tests:**
   - Verify required fields, enum rejections, unique indexes (`users.email`, `image_versions` `(projectId, versionNumber)`), and cascade/cleanup logic on project deletion.
3. **API Integration Tests (Supertest + Test MongoDB):**
   - Test all `/api/v1/*` routes for `200`/`201` happy paths and `400`/`401`/`402`/`403`/`404`/`413`/`429` error paths.
4. **Authentication & Authorization (IDOR) Tests:**
   - Verify expired/forged JWT rejection, suspended user rejection, User A attempting to read/edit/delete/download User B's project returns `404`, and non-admin hitting `/api/v1/admin/*` returns `403`.
5. **Image Processing & Cloudinary Integration Tests:**
   - Mock ClearBackdrop and Cloudinary in automated CI tests; run manual/staging smoke tests against real Cloudinary & ClearBackdrop sandboxes for all 5 tools + original `v1` immutability check.
6. **Payment Verification Tests:**
   - Verify order creation, valid signature capture, tampered signature rejection (`400`), and duplicate `/verify` + `/webhook` idempotency (credits granted exactly once).
7. **UI & Responsive Testing:**
   - Verify all 9 screens against `design/screens/*/code.html` at `375px` (mobile), `768px` (tablet), `1024px` (laptop), and `1280px` (desktop), including loading skeletons, empty states, and error banners.

---

## Section 12: Risk Management

| Risk | Severity | Mitigation Strategy |
|---|---|---|
| **ClearBackdrop API Unverified Contract (`DEC-01`)** | High | Isolate ClearBackdrop HTTP calls inside `clearBackdrop.service.js` behind a clean adapter interface; confirm docs/keys in Phase 0 before Phase 6. |
| **External API Failures / Processing Delays** | High | Set 30s timeout, 1x bounded retry on transient 5xx, clear canvas loading overlay, 0 credits deducted on failure, and one-click Retry UI. |
| **API Usage Limits & Cloudinary Costs** | Medium | Enforce plan-based `aiCreditsLimit`, `maxUploadSizeBytes`, and `maxProjects` in backend middleware; delete Cloudinary assets when projects are deleted. |
| **Payment Verification Spoofing / Double Credit** | Critical | Verify HMAC-SHA256 with `crypto.timingSafeEqual` on backend; enforce idempotency check on `payment.status === 'captured'` across `/verify` and `/webhook`. |
| **JWT & Cross-Origin Cookie Blocking (`DEC-03`)** | High | Confirm custom subdomains (`app.` & `api.`) or implement `Authorization: Bearer` header fallback so Safari/mobile ITP does not break sessions. |
| **Unauthorized Image Access (IDOR)** | Critical | Filter every DB query by `{ userId: req.user.id }` and namespace Cloudinary folders by `userId`. |
| **Render Cold Starts / Deployment Issues** | Medium | Configure `/api/v1/health` monitoring, validate all env vars on boot (`env.js`), and display graceful initial-load feedback. |
| **Incomplete Stitch Reference Files** | Low | Missing `@components/*.html` sticker sheets are mitigated by extracting exact `data-component-*` markup directly from the 9 exported `code.html` screens. |

---

## Section 13: Definition of Done

A feature or task **cannot** be marked complete unless every applicable criterion below is satisfied:
- [ ] All functional requirements from [prd.md](file:///d:/MagicCue/prd.md) for the module are implemented.
- [ ] UI layout, colors, typography, spacing, and states match the corresponding Stitch design in `design/screens/`.
- [ ] Frontend is integrated with the corresponding `/api/v1` backend endpoint(s) (no hardcoded mock data in completed modules).
- [ ] Client and server input validation are implemented and tested.
- [ ] Loading, empty, and error states are handled gracefully with user-friendly feedback.
- [ ] Authentication, role permissions, and user-level data isolation (`userId` ownership) are verified.
- [ ] Relevant unit/integration/UI tests pass without skipped or relaxed assertions.
- [ ] No existing functionality or design reference files are broken or overwritten.

---

## Section 14: Progress Tracking

### 14.1 Phase-Wise Completion Checklist
- [x] **Phase 0:** Documentation and Repository Preparation (`P0-001` – `P0-003`)
- [x] **Phase 1:** Project Foundation (`P1-001` – `P1-004`)
- [x] **Phase 2:** Design System and Frontend Foundation (`P2-001` – `P2-003`)
- [ ] **Phase 3:** Authentication (`P3-001` – `P3-003`)
- [x] **Phase 4:** Core Dashboard (`P4-001` – `P4-002`)
- [x] **Phase 5:** Image Upload and Storage (`P5-001` – `P5-003`)
- [x] **Phase 6:** Image Editor (`P6-001` – `P6-005`)
- [x] **Phase 7:** Projects and History (`P7-001` – `P7-003`)
- [x] **Phase 8:** SaaS Payments & Usage Enforcement (`P8-001` – `P8-003`)
- [x] **Phase 9:** Admin Dashboard (`P9-001` – `P9-002`)
- [x] **Phase 10:** Testing and Quality Assurance (`P10-001` – `P10-002`)
- [ ] **Phase 11:** Production Deployment (`P11-001` – `P11-003`) — *Repo configs & [deployment-runbook.md](file:///d:/MagicCue/docs/deployment-runbook.md) ready; execute live Render/Vercel deploy & smoke test:*
  1. Push latest changes to GitHub.
  2. Create Render Web Service (`rootDir: backend`) with production env vars and verify `/api/v1/health`.
  3. Create Vercel Project (`rootDir: frontend`) with `VITE_*` env vars and update Render `CLIENT_URL`.
  4. Configure MongoDB Atlas `0.0.0.0/0`, Google OAuth Authorized JavaScript origins, and Razorpay Test Mode webhook (`RAZORPAY_WEBHOOK_SECRET`).
  5. Run the live smoke test checklist in [deployment-runbook.md](file:///d:/MagicCue/docs/deployment-runbook.md).

### 14.2 Pending Decisions & Blocked Items (See [decision-log.md](file:///d:/MagicCue/docs/decision-log.md))
- [x] **`DEC-01` — APPROVED / VERIFIED (2026-12-11):** ClearBackdrop API contract verified (`POST https://clearbackdrop.com/api/v1/remove-background`, `X-API-Key`, `multipart/form-data` field `image`, raw `image/png` response). `P6-002` unblocked and implemented.
- [ ] **`DEC-04` — PENDING APPROVAL:** Confirm synchronous vs. asynchronous AI processing behavior (MVP assumes synchronous 30s timeout with loading overlay).
- [x] **`DISC-01` – `DISC-05` — APPROVED (2026-12-10):** Editor split slider/Version Strip (`DISC-01`), Apply Filter CTA (`DISC-02`), INR Monthly/Yearly configurable pricing (`DISC-03`), Dashboard tool routing (`DISC-04`), and Editor History drawer with non-destructive version restore (`DISC-05`).
- [x] **`DEC-02` / `DEC-03` / `DEC-05` / `DEC-06` — APPROVED (2026-12-10):** Configurable plans/credits/storage (`DEC-02`, final numbers deferred), same-site subdomains `app.magiccue.com` / `api.magiccue.com` with `HttpOnly; Secure` cookies & CSRF (`DEC-03`), `ADMIN_EMAILS` backend RBAC (`DEC-05`, email deferred), and 30-day soft-delete + async Cloudinary cleanup (`DEC-06`).

### 14.3 Final MVP Readiness Checklist
- [ ] Google OAuth login & JWT session persistence verified in production (Vercel ↔ Render).
- [ ] Original uploaded images remain 100% immutable in Cloudinary across all 5 tools.
- [ ] All 5 editing tools (ClearBackdrop BG Removal, Resize, Compress, Filters, Format Conversion) create non-destructive versions and export cleanly.
- [ ] User data isolation (`userId` scoping) and Admin RBAC (`403` for standard users) pass security tests.
- [ ] Razorpay Test Mode checkout, HMAC-SHA256 verification, idempotent webhook, and atomic credit quotas verified end-to-end.
- [ ] All 9 Stitch-aligned screens verified across Desktop (`1280px`), Tablet (`768px`), and Mobile (`375px`).
