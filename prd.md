# MagicCue — Product Requirements Document (PRD)

**Document Version:** 1.0.0  
**Status:** Draft for Review & Confirmation  
**Product Name:** MagicCue  
**Product Category:** AI-Powered Image Editor SaaS  
**Target Delivery:** Developer-Ready Specification (MVP + Roadmap)  

---

## Table of Contents

- [0. Fixed Technology Stack & Decision Register](#0-fixed-technology-stack--decision-register)
- [A. Product Introduction](#a-product-introduction)
- [B. Product Scope](#b-product-scope)
- [C. Complete Feature Specifications](#c-complete-feature-specifications)
- [D. Image Editor Requirements](#d-image-editor-requirements)
- [E. User Flows](#e-user-flows)
- [F. UI/UX Requirements](#f-uiux-requirements)
- [G. Technical Architecture](#g-technical-architecture)
- [H. Database Design](#h-database-design)
- [I. API Specifications](#i-api-specifications)
- [J. Authentication and Authorization](#j-authentication-and-authorization)
- [K. Image Processing Architecture](#k-image-processing-architecture)
- [L. Payment and SaaS Architecture](#l-payment-and-saas-architecture)
- [M. Security Requirements](#m-security-requirements)
- [N. Non-Functional Requirements](#n-non-functional-requirements)
- [O. Project Structure](#o-project-structure)
- [P. Development Roadmap](#p-development-roadmap)
- [Q. Testing Strategy](#q-testing-strategy)
- [R. Acceptance Criteria](#r-acceptance-criteria)
- [S. Risks and Dependencies](#s-risks-and-dependencies)

---

## 0. Fixed Technology Stack & Decision Register

### 0.1 Confirmed Technology Stack (Strict Requirement)

The following technology stack is fixed and mandatory. No component may be substituted without explicit stakeholder approval.

| Layer / Feature | Fixed Technology | Primary Responsibility |
|---|---|---|
| **Frontend** | React + Tailwind CSS | Single-Page Application (SPA), responsive studio UI, interactive canvas workspace, state management |
| **Backend** | Node.js + Express | RESTful API (`/api/v1`), business logic, auth middleware, third-party API orchestration, usage enforcement |
| **Database** | MongoDB Atlas | Managed cloud NoSQL document store for users, projects, image metadata, versions, subscriptions, payments, usage, and notifications |
| **Authentication** | Google OAuth + JWT | Passwordless federated sign-in via Google OAuth 2.0; stateless/cookie-backed JWT session management |
| **Image Storage** | Cloudinary | Secure cloud storage for original uploads and processed image versions; CDN delivery |
| **AI Background Removal** | ClearBackdrop API | External AI service for automated subject segmentation and background removal |
| **Image Resize** | Cloudinary | Server-validated transformation parameters for dimension resizing and aspect-ratio cropping/fitting |
| **Image Compression** | Cloudinary | Quality-controlled optimization (`q_auto`, explicit quality percentage, byte-size reduction) |
| **Image Filters** | Cloudinary | Preset color, tone, contrast, grayscale, sepia, blur, and artistic adjustments via Cloudinary transformations |
| **Image Format Conversion** | Cloudinary | Lossless/lossy format transcoding (PNG, JPG/JPEG, WebP, AVIF) |
| **Payment** | Razorpay Test Mode | Subscription checkout, order creation, HMAC signature verification, and webhook event handling |
| **Deployment** | Vercel + Render | Frontend SPA hosted on Vercel; Backend Express API hosted on Render |

### 0.2 Assumptions & Open Decisions Requiring Confirmation

| ID | Topic | Assumption / Missing Detail | Status |
|---|---|---|---|
| **DEC-01** | ClearBackdrop API Contract | Verified contract: `POST https://clearbackdrop.com/api/v1/remove-background`, `X-API-Key` header, `multipart/form-data` field `image`, raw `image/png` binary response (80/day, 40/hr free tier). | **Approved / Verified** |
| **DEC-02** | Subscription Pricing & Quotas | Configurable subscription plans in `INR (₹)` (Monthly & Yearly per `DISC-03`) stored in MongoDB `plans`, keeping processing credits (`monthlyAiCredits`, `monthlyStandardOps`) and storage capacity (`maxStorageBytes`, `maxProjects`, `maxUploadSizeBytes`) configurable; final numerical values deferred. | **Approved (Values Deferred)** |
| **DEC-03** | Cross-Origin Cookie vs Bearer Token | Production uses custom same-site subdomains (`app.magiccue.com` on Vercel, `api.magiccue.com` on Render) with `HttpOnly`, `Secure` cookies, CSRF protection, strict CORS allowlist, and zero `localStorage` token storage. | **Approved** |
| **DEC-04** | Synchronous vs Asynchronous Processing | AI background removal may take 2–15 seconds depending on ClearBackdrop latency. MVP assumes synchronous HTTP request with loading state and generous timeout, with architecture ready for async job polling if needed. | **Requires Confirmation** |
| **DEC-05** | Admin Account Provisioning | Initial Admin role assignment via `ADMIN_EMAILS` environment-variable allowlist, verified against Google email on the backend, with strict backend RBAC enforcement; initial admin email configured later. | **Approved (Email Deferred)** |
| **DEC-06** | Image Retention Policy | 30-day soft-delete grace period for deleted projects (recoverable during grace period if supported), followed by asynchronous Cloudinary asset cleanup; account deletion kept separate from project deletion. | **Approved** |

---

## A. Product Introduction

### A.1 Product Overview
**MagicCue** is a web-based, AI-powered image editing SaaS platform that enables individuals, creators, marketers, and small businesses to upload, edit, enhance, optimize, manage, and export images from a browser without professional design software or technical expertise. It unifies AI-driven background removal with essential image transformations—resizing, compression, filters, and format conversion—inside a single, non-destructive project workspace.

### A.2 Problem Statement
Non-technical users and small teams frequently rely on fragmented single-purpose websites (one site to remove backgrounds, another to compress, another to convert formats, and another to apply filters). This fragmented workflow causes:
1. **Context Switching & Time Loss:** Repeatedly uploading and downloading the same asset across 3–5 tools.
2. **Quality Degradation:** Overwriting or re-compressing already-compressed files instead of working from a preserved original.
3. **Lack of History & Organization:** No centralized project library or version history to revert or re-export earlier edits.
4. **Privacy & Trust Concerns:** Ad-heavy free tools with unclear data retention and no private workspace isolation.

### A.3 Product Vision
To become the fastest, most intuitive browser-based AI image studio where anyone can transform raw images into production-ready visual assets in seconds, with full version history and non-destructive editing.

### A.4 Product Mission
Deliver an accessible, reliable, and high-craft SaaS workspace that combines AI automation with deterministic image transformations, backed by transparent usage quotas and strict user data isolation.

### A.5 Business Objectives
1. **Acquire & Activate Users:** Convert landing page visitors into authenticated users via frictionless Google OAuth onboarding.
2. **Validate SaaS Monetization:** Establish a clear Free-to-Paid upgrade funnel using usage-based credits/quotas and Razorpay subscription checkout.
3. **Maintain Unit Economics:** Control third-party API costs (ClearBackdrop and Cloudinary bandwidth/transformations) through backend-enforced tier limits and transformation caching.
4. **Ensure Extensibility:** Build a modular processing pipeline so future AI tools (upscaling, object removal, generative fill) can be added without re-architecting core auth, storage, or billing.

### A.6 Product Goals
- Enable a first-time user to sign in, upload an image, apply an edit, and download the result within **under 90 seconds**.
- Guarantee **100% preservation** of original uploaded images across all editing operations.
- Provide **non-destructive version history** so users can compare Before/After states and switch between or re-download any saved version.
- Enforce **strict tenant isolation** so users can only view, edit, and delete their own projects and images.

### A.7 Success Metrics (KPIs)

| Category | Metric | Target (MVP Post-Launch) | Measurement Source |
|---|---|---|---|
| **Activation** | OAuth Sign-up to First Edit Completion Rate | ≥ 65% within first session | Backend `usage_records` & `image_operations` |
| **Performance** | Time to First Meaningful Edit (Upload → Result Preview) | ≤ 5s (Cloudinary ops), ≤ 15s (AI BG Removal) | API latency logs |
| **Engagement** | Multi-tool Project Rate (projects with ≥ 2 operations) | ≥ 40% of active projects | MongoDB `image_operations` aggregation |
| **Reliability** | Image Processing Success Rate | ≥ 98.5% (excluding invalid user inputs) | Express error & operation status logs |
| **Monetization** | Free-to-Paid Conversion Rate (Test Mode validation) | ≥ 5% of active users hitting quota | `subscriptions` & `payments` collections |
| **Security** | Unauthorized Cross-User Access Incidents | 0 | Security audit & integration tests |

### A.8 Target Audience
- **E-commerce Sellers & Marketplace Merchants:** Need clean white/transparent product photos, consistent dimensions, and compressed WebP/JPG assets.
- **Content Creators & Social Media Managers:** Need fast filters, aspect-ratio resizing for platforms, and before/after comparisons.
- **Indie Developers & Bloggers:** Need lightweight image compression, format conversion (WebP/AVIF), and quick asset management.
- **Small Business Owners & Marketers:** Need an all-in-one browser tool without paying for or learning complex desktop suites.

### A.9 User Personas

| Persona | Role | Primary Pain Point | Core MagicCue Workflow |
|---|---|---|---|
| **Maya (28)** | D2C E-commerce Store Owner | Spends hours removing backgrounds on one site, resizing on another, and compressing before uploading to Shopify. | Uploads product photo → AI Background Removal → Resize to 1080×1080 → Compress → Download PNG/WebP. |
| **Alex (24)** | Social Media Freelancer | Needs consistent visual tone and platform-specific dimensions across 10+ client posts weekly. | Creates named projects → Applies preset filters → Resizes for Instagram/LinkedIn → Compares Before/After → Exports. |
| **Rohan (32)** | Full-Stack Developer / Blogger | Wants fast WebP conversion and lossless-looking compression for web performance without CLI tools. | Uploads PNG/JPG → Compresses (e.g., 80% quality) → Converts to WebP → Checks byte reduction → Downloads. |
| **Priya (35)** | SaaS Operations Admin | Needs visibility into platform usage, failed API calls, and user subscription health. | Logs into Admin Dashboard → Monitors ClearBackdrop/Cloudinary errors, active users, and payment logs. |

### A.10 Unique Value Proposition
MagicCue combines **AI Background Removal** and **deterministic Cloudinary optimizations** inside a **non-destructive, versioned project workspace**—eliminating tool-hopping while preserving the original asset and tracking every edit in a clean SaaS interface.

---

## B. Product Scope

### B.1 MVP Scope (Phase 1 — Core Usable SaaS)
The MVP delivers a complete, end-to-end, monetizable AI image editing SaaS built strictly on the fixed technology stack.

#### Features Included in MVP
1. **Public Landing Page:** Value proposition, interactive feature overview, pricing tiers preview, and Google OAuth CTA.
2. **Google OAuth + JWT Authentication:** Secure login, role-based access (`user`, `admin`), session persistence, and logout.
3. **User Dashboard:** Usage/credit summary, recent projects, quick-start upload dropzone, and plan status.
4. **Image Upload:** Drag-and-drop and file picker upload with client + server validation, stored securely as immutable originals in Cloudinary.
5. **Image Editor Workspace:** Three-panel studio layout (Left tool rail, Center interactive canvas with zoom & Before/After slider, Right tool parameters & version/apply panel).
6. **Core Editing Tools (5 Tools):**
   - AI Background Removal (ClearBackdrop API).
   - Image Resizing (custom dimensions + aspect ratio lock + social presets).
   - Image Compression (quality slider / auto-optimize + estimated/actual file size).
   - Image Filters (curated presets + intensity/basic adjustments via Cloudinary).
   - Image Format Conversion (PNG, JPG, WebP, AVIF).
7. **Non-Destructive Versioning & Before/After Comparison:** Original image preserved; each applied operation creates a new version; interactive split-slider comparison.
8. **My Projects & Processing History:** Create, rename, reopen, and delete projects; view chronological operation logs per project/user.
9. **Image Download:** Download original or any edited version in selected format with clean filename.
10. **User Profile & Settings:** View Google profile info, active plan, usage history, and account preferences.
11. **Subscription, Usage Limits & Razorpay Test Mode:** Configurable Free/Paid tiers, backend quota enforcement, Razorpay checkout, signature verification, and webhook handling.
12. **Admin Dashboard:** Platform KPIs, user management (view/suspend), subscription/payment overview, and failed operation logs.
13. **Notifications & Error Feedback:** In-app toast notifications, persistent notification center for async/billing events, and graceful error states.

### B.2 Features Excluded from MVP (Deferred)
- Email/password registration and password reset flows (Google OAuth only in MVP).
- Real-time multi-user collaborative editing or team workspaces.
- Batch/bulk multi-image processing queue (MVP processes one active image per editor session).
- Generative AI features (inpainting, outpainting, text-to-image, AI upscaling).
- Custom brush/lasso manual mask refinement on canvas.
- Public shareable project links or embeddable widgets.
- Mobile native apps (iOS/Android).

### B.3 Future Roadmap

| Horizon | Category | Planned Enhancements |
|---|---|---|
| **Phase 2 (Secondary)** | Workflow & Productivity | Batch image processing (up to 10 images), custom filter preset saving, project folders/tags, ZIP export of all versions, keyboard shortcut customization. |
| **Phase 3 (AI Expansion)** | Advanced AI Tools | AI Image Upscaling (2x/4x), Magic Eraser / Object Removal, AI Background Replacement (solid color, gradient, or AI-generated scene), Smart Auto-Enhance. |
| **Phase 4 (Enterprise)** | Collaboration & API | Team workspaces & shared asset libraries, public API keys for developer automation, Razorpay Live Mode, custom brand kits. *(Note: Monthly & Yearly billing options in INR are supported in MVP per `DISC-03`.)* |

### B.4 Functional Boundaries
- **No Client-Side Raw Secret Exposure:** Cloudinary API secrets, ClearBackdrop API keys, MongoDB URI, JWT secrets, and Razorpay secrets must never be bundled into React.
- **No Unauthenticated Editing:** All image uploads, processing operations, and project storage require an authenticated user session.
- **Single-Tenant User Isolation:** Standard users cannot query, view, modify, or delete resources belonging to another `userId`.
- **Configurable Billing & Quotas:** Plan prices, credit costs per operation, and monthly limits are stored in backend configuration/database, not hardcoded in UI logic.

---

## C. Complete Feature Specifications

> **Note:** Every feature specification below follows a standardized contract. For all editing tools (Modules 5–9), the complete end-to-end workflow is explicitly documented.

### Module 1: Landing Page
- **Feature Name:** Public SaaS Landing Page (`/`)
- **Description:** High-conversion marketing and entry page showcasing MagicCue's AI image editing capabilities, interactive before/after visuals, pricing tiers, and Google sign-in entry points.
- **Business Purpose:** Educate visitors on MagicCue's value proposition and convert anonymous traffic into authenticated users.
- **User Stories:**
  - As a visitor, I want to understand what MagicCue can do in under 10 seconds so I can decide whether to sign up.
  - As a potential customer, I want to see transparent plan comparisons before signing in.
- **Functional Requirements:**
  - **FR-1.1:** Render hero section with headline, primary CTA ("Continue with Google" / "Start Editing Free"), and interactive before/after demo preview.
  - **FR-1.2:** Render feature showcase cards covering all 5 core tools (AI Background Removal, Resize, Compress, Filters, Format Conversion).
  - **FR-1.3:** Fetch and display active subscription tiers dynamically from `GET /api/v1/subscriptions/plans` (fallback to safe static skeleton if API unavailable).
  - **FR-1.4:** Redirect authenticated users who click "Go to Dashboard" directly to `/dashboard`.
- **User Interactions:** Scroll navigation, interactive demo slider, FAQ accordion toggle, CTA button click triggering Google OAuth flow.
- **Input Requirements:** None (public route).
- **Output Requirements:** Responsive HTML/React view; dynamic plan cards.
- **Validation Rules:** None.
- **Error Handling:** If `GET /api/v1/subscriptions/plans` fails, display a graceful retry banner in the pricing section without crashing the page.
- **Loading States:** Skeleton placeholders for dynamic pricing cards while fetching.
- **Empty States:** Not applicable (static marketing content always present; pricing shows "Plans unavailable — refresh" if empty).
- **Success States:** Full page rendered with < 2.0s First Contentful Paint; OAuth redirect initiated on CTA click.
- **Acceptance Criteria:**
  - All 5 core editing capabilities are accurately described.
  - Pricing section reflects backend-configured plans.
  - Primary CTA initiates Google OAuth flow on desktop and mobile.
- **Dependencies:** Module 2 (Google Authentication), Module 16 (Subscription and Pricing).

---

### Module 2: Google Authentication
- **Feature Name:** Google OAuth 2.0 & JWT Session Authentication
- **Description:** Passwordless user authentication using Google OAuth 2.0, issuing backend-signed JWTs for API authorization.
- **Business Purpose:** Eliminate signup friction, avoid password storage liabilities, and establish verified user identities.
- **User Stories:**
  - As a new user, I want to sign in with my Google account in two clicks so I can start editing immediately.
  - As a returning user, I want my session to persist securely across page refreshes.
- **Functional Requirements:**
  - **FR-2.1:** Provide "Continue with Google" button initiating Google OAuth 2.0 flow.
  - **FR-2.2:** Backend verifies Google ID token / authorization code with Google's OAuth service.
  - **FR-2.3:** On first login, create a `users` record (default role: `user`, default Free subscription/quota) and a welcome notification.
  - **FR-2.4:** On subsequent logins, update `lastLoginAt` and return existing user profile.
  - **FR-2.5:** Issue signed JWT (with `userId`, `role`, `exp`) stored via `HttpOnly`, `Secure` cookie on custom same-site subdomains (`app.magiccue.com` ↔ `api.magiccue.com` per `DEC-03`) with CSRF protection and zero `localStorage` token storage.
  - **FR-2.6:** Provide `POST /api/v1/auth/logout` to clear session/cookie and redirect to `/`.
- **User Interactions:** Click "Continue with Google", complete Google consent screen, land on `/dashboard` (or intended protected route).
- **Input Requirements:** Google OAuth authorization code or verified Google ID token.
- **Output Requirements:** Authenticated session cookie/JWT, sanitized user profile JSON (`id`, `name`, `email`, `avatar`, `role`, `plan`).
- **Validation Rules:** Reject missing/malformed tokens, expired Google tokens, or unverified email accounts (`email_verified === false`).
- **Error Handling:**
  - User cancels Google consent → Redirect to `/login?error=oauth_cancelled` with friendly message.
  - Suspended user (`status === 'suspended'`) → Return `403 Forbidden` and display account suspension notice.
  - Invalid/expired JWT on protected route → Clear token, return `401 Unauthorized`, redirect to `/login`.
- **Loading States:** Full-screen or button spinner ("Signing you in with Google...") during token exchange.
- **Empty States:** Not applicable.
- **Success States:** User redirected to `/dashboard` with authenticated navbar and avatar.
- **Acceptance Criteria:**
  - Unauthenticated requests to `/api/v1/projects`, `/api/v1/uploads`, etc., return `401`.
  - Suspended accounts cannot obtain a valid session.
  - Logout invalidates client session state immediately.
- **Dependencies:** Module 1 (Landing Page), Module 3 (User Dashboard), Module 18 (Usage & Credit Management).

---

### Module 3: User Dashboard
- **Feature Name:** Authenticated User Dashboard (`/dashboard`)
- **Description:** Central hub displaying account quota status, quick-upload entry point, and recent editing projects.
- **Business Purpose:** Orient users immediately after login, surface remaining credits to drive upgrades, and provide 1-click access to active work.
- **User Stories:**
  - As a user, I want to see how many credits/operations I have left this month before starting a job.
  - As a returning user, I want to resume my most recent project in one click.
- **Functional Requirements:**
  - **FR-3.1:** Display personalized greeting, active plan badge, and monthly usage progress bar (e.g., AI credits used vs limit, storage/total operations).
  - **FR-3.2:** Provide a prominent "New Project / Upload Image" dropzone card.
  - **FR-3.3:** Display up to 6 most recently updated projects with thumbnail, title, last edited timestamp, and quick actions (Open in Editor, Download Latest).
  - **FR-3.4:** Display "Upgrade Plan" CTA when user is on Free tier or ≥ 80% quota consumed.
- **User Interactions:** Drag/drop file onto quick-upload card, click recent project card, click "View All Projects", click "Upgrade".
- **Input Requirements:** Authenticated JWT.
- **Output Requirements:** Dashboard summary payload (`user`, `usage`, `recentProjects`).
- **Validation Rules:** Only return projects where `project.userId === req.user.id`.
- **Error Handling:** Partial failure (e.g., usage stats fail while projects load) shows inline retry on affected widget without blocking the whole dashboard.
- **Loading States:** Skeleton cards for quota widget and recent projects grid.
- **Empty States:** First-time user with 0 projects sees an illustrated onboarding card: "Upload your first image to create a MagicCue project" with sample workflow hints.
- **Success States:** Dashboard loads within 1.5s with accurate quota counts and project thumbnails.
- **Acceptance Criteria:**
  - Usage meter matches `usage_records` in MongoDB.
  - Clicking a recent project opens `/editor/:projectId`.
- **Dependencies:** Module 2 (Auth), Module 4 (Image Upload), Module 12 (My Projects), Module 18 (Usage & Credit Management).

---

### Module 4: Image Upload
- **Feature Name:** Secure Image Upload & Project Initialization
- **Description:** Allows users to upload a source image via drag-and-drop or file browser, validates it on client and server, stores the immutable original in Cloudinary, and initializes a Project + Original Image record.
- **Business Purpose:** Safely ingest user assets while protecting backend memory, storage quotas, and Cloudinary bandwidth.
- **User Stories:**
  - As a user, I want to drag and drop an image and see upload progress so I know my file is being processed.
  - As a user, I want clear feedback if my file is too large or in an unsupported format.
- **Functional Requirements:**
  - **FR-4.1:** Support drag-and-drop and click-to-browse file selection.
  - **FR-4.2:** Validate file type (JPG/JPEG, PNG, WebP) and max file size (configurable per plan, e.g., 10 MB Free / 25 MB Pro) on client before upload and strictly on backend via MIME + magic-byte inspection.
  - **FR-4.3:** Stream/upload validated file to Cloudinary under a user-scoped folder (`magiccue/users/{userId}/originals/`).
  - **FR-4.4:** Create `projects` document (auto-titled from filename or "Untitled Project"), `images` document (`isOriginal: true`, immutable), and initial `image_versions` (`versionNumber: 1`, `isOriginal: true`).
  - **FR-4.5:** Redirect user automatically to `/editor/:projectId` upon upload completion.
- **User Interactions:** Drag file over dropzone (visual highlight), drop file, view upload progress bar, optionally cancel upload before completion.
- **Input Requirements:** `multipart/form-data` with `image` file field and optional `projectName`.
- **Output Requirements:** `201 Created` JSON containing `project`, `originalImage`, and `initialVersion`.
- **Validation Rules:**
  - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
  - Magic bytes must match declared MIME type (prevents renamed `.exe`/`.svg`/`.html` uploads).
  - File size ≤ plan's `maxUploadSizeBytes`.
  - Active project/storage quota not exceeded.
- **Error Handling:**
  - Unsupported format → `400 Bad Request` ("Supported formats: JPG, PNG, WebP").
  - File too large → `413 Payload Too Large` (displays plan limit and upgrade link if on Free tier).
  - Cloudinary upload failure → Rollback/do not create orphan DB record; return `502 Bad Gateway` with retry option.
- **Loading States:** Determinate upload progress bar (0–100%) + "Securing original image..." finalization indicator.
- **Empty States:** Dropzone idle state with supported formats and max size clearly labeled.
- **Success States:** Toast "Image uploaded successfully" and seamless transition into Editor Workspace.
- **Acceptance Criteria:**
  - Uploaded file is stored in Cloudinary and never overwritten by future edits.
  - Invalid file types (e.g., `.txt` renamed to `.png`) are rejected by backend magic-byte check.
- **Dependencies:** Module 10 (Image Editor Workspace), Module 12 (My Projects), Module 18 (Usage & Credit Management).

---

### Module 5: AI Background Removal
- **Feature Name:** AI Background Removal (ClearBackdrop API)
- **Description:** Automatically removes the background from the active image version using the external ClearBackdrop API and saves the transparent PNG result as a new non-destructive version.
- **Business Purpose:** Core AI differentiator driving user activation and paid credit consumption.
- **User Stories:**
  - As an e-commerce seller, I want to remove the background from a product photo in one click so I get a clean transparent cutout.
- **End-to-End Workflow:**
  1. User selects **AI Background Removal** in Editor left sidebar.
  2. Right panel displays tool description, credit cost (e.g., 1 AI credit), and "Remove Background" button.
  3. User clicks "Remove Background".
  4. Frontend sends `POST /api/v1/images/:projectId/remove-background` with `sourceVersionId`.
  5. Backend verifies user ownership and checks remaining AI credits (`usage_records`).
  6. Backend records a pending `image_operations` entry, fetches/streams the source image to **ClearBackdrop API** using server-side API key.
  7. Backend receives processed cutout image, uploads it to Cloudinary (`magiccue/users/{userId}/versions/`) as PNG with alpha transparency.
  8. Backend creates a new `image_versions` record, updates `image_operations` to `completed`, and deducts AI credit.
  9. Frontend updates canvas with the new transparent version (over checkerboard pattern) and enables Before/After comparison.
- **Input Requirements:** `projectId`, `sourceVersionId` (defaults to current active version or original).
- **Output Requirements:** New `image_versions` object (PNG with transparency, Cloudinary `secure_url`, dimensions, byte size) + updated credit balance.
- **Validation Rules:** User must own project; `aiCreditsRemaining >= cost`; `sourceVersionId` must belong to `projectId`.
- **Error Handling:**
  - Insufficient credits → `402 Payment Required` / `403` with "Out of AI credits — Upgrade Plan" modal.
  - ClearBackdrop timeout/5xx → Mark operation `failed`, do **not** deduct credits, return `502` with "AI service temporarily busy. Your credit was not charged. Retry?".
- **Loading States:** Animated AI processing overlay on canvas ("Removing background with AI...") + disabled Apply button to prevent duplicate submissions.
- **Empty States:** Not applicable (requires an active image in editor).
- **Success States:** Transparent result rendered on checkerboard canvas; Before/After slider ready; toast "Background removed (-1 AI credit)".
- **Acceptance Criteria:**
  - Original image remains untouched.
  - Credits are only deducted on `completed` status.
  - ClearBackdrop API key is never exposed to the browser.
- **Dependencies:** Module 10 (Editor), Module 11 (Before/After), Module 13 (History), Module 18 (Usage & Credits).

---

### Module 6: Image Resizing
- **Feature Name:** Image Resizing & Aspect Ratio Control (Cloudinary)
- **Description:** Resizes the active image to custom pixel dimensions or social/e-commerce presets using Cloudinary transformations.
- **Business Purpose:** Enable users to prepare images for exact web, marketplace, and social media dimension requirements.
- **User Stories:**
  - As a social media manager, I want to resize an image to 1080×1080 or 1920×1080 without distorting the subject.
- **End-to-End Workflow:**
  1. User selects **Resize** tool in Editor left sidebar.
  2. Right panel loads current image width/height, aspect-ratio lock toggle (default: locked), fit mode (`fit`, `fill`, `crop`, `scale`), and quick presets (Instagram Square 1080×1080, Story 1080×1920, YouTube Thumb 1280×720, E-commerce 1000×1000).
  3. User enters target width/height or clicks a preset.
  4. User clicks **Apply Resize**.
  5. Frontend sends `POST /api/v1/images/:projectId/resize` with `{ sourceVersionId, width, height, maintainAspectRatio, fitMode }`.
  6. Backend validates dimensions, checks quota, generates/persists the transformed Cloudinary asset as a new `image_versions` record, logs `image_operations`, and returns the new version.
  7. Canvas updates to show resized image and updated dimension badge (`W × H px`).
- **Input Requirements:** `width` (int), `height` (int), `maintainAspectRatio` (boolean), `fitMode` (`scale` | `fit` | `fill` | `crop`).
- **Output Requirements:** New `image_versions` record with updated `width`, `height`, `fileSize`, and `cloudinaryUrl`.
- **Validation Rules:** `width` and `height` must be integers between `16` px and `8000` px (configurable max).
- **Error Handling:** Out-of-bounds dimensions → Inline form validation + `400 Bad Request`; Cloudinary error → `502` with retry.
- **Loading States:** Canvas overlay spinner ("Resizing image...") + disabled controls.
- **Empty States:** Not applicable.
- **Success States:** Updated dimensions badge, new version appended to version strip, Before/After comparison available.
- **Acceptance Criteria:**
  - Aspect ratio lock automatically calculates proportional height when width changes (and vice versa).
  - Downloaded image matches requested pixel dimensions.
- **Dependencies:** Module 10 (Editor), Module 11 (Before/After), Module 13 (History), Module 18 (Usage).

---

### Module 7: Image Compression
- **Feature Name:** Image Compression & Optimization (Cloudinary)
- **Description:** Reduces image file size using Cloudinary quality optimization (`q_auto` or explicit quality 10–100) while displaying original vs. compressed size savings.
- **Business Purpose:** Help bloggers, developers, and store owners speed up websites without noticeable visual loss.
- **User Stories:**
  - As a developer, I want to compress a 3 MB image down to ~300 KB and see the exact percentage saved.
- **End-to-End Workflow:**
  1. User selects **Compress** tool in Editor.
  2. Right panel displays current file size, compression mode ("Smart Auto" vs "Custom Quality" slider 10–100%).
  3. User chooses mode/quality and clicks **Apply Compression**.
  4. Frontend calls `POST /api/v1/images/:projectId/compress` with `{ sourceVersionId, mode, quality }`.
  5. Backend applies Cloudinary quality transformation, stores/resolves the resulting asset metadata (exact `bytes`), saves a new `image_versions` record, and logs `image_operations`.
  6. UI displays before/after file size comparison (e.g., `2.4 MB → 410 KB (83% smaller)`) and updates canvas.
- **Input Requirements:** `sourceVersionId`, `mode` (`auto` | `custom`), `quality` (integer `10`–`100` when `custom`).
- **Output Requirements:** New `image_versions` record with `fileSize` (bytes) and `compressionSavingsPercent`.
- **Validation Rules:** `quality` must be `10 <= quality <= 100`.
- **Error Handling:** Invalid quality → `400 Bad Request`; Cloudinary failure → `502` with retry.
- **Loading States:** Progress indicator ("Optimizing image size...").
- **Empty States:** Not applicable.
- **Success States:** Size savings badge displayed prominently; user can inspect visual quality via Zoom & Before/After slider.
- **Acceptance Criteria:**
  - Actual byte size of the compressed asset is returned and displayed accurately.
  - Original image remains uncompressed and intact.
- **Dependencies:** Module 10 (Editor), Module 11 (Before/After), Module 13 (History).

---

### Module 8: Image Filters
- **Feature Name:** Image Filters & Tone Adjustments (Cloudinary)
- **Description:** Applies curated visual presets (Grayscale, Sepia, Vivid, Warm, Cool, Vintage, Blur, Sharpen) and basic sliders (Brightness, Contrast, Saturation) via Cloudinary transformations.
- **Business Purpose:** Give creators fast, consistent visual styling without needing complex color-grading software.
- **User Stories:**
  - As a content creator, I want to preview and apply a clean filter to my photo and compare it against the original.
- **End-to-End Workflow:**
  1. User selects **Filters** tool in Editor.
  2. Right panel shows filter preset thumbnails (generated or previewed cleanly) + adjustment sliders (Brightness `-50` to `+50`, Contrast `-50` to `+50`, Saturation `-50` to `+50`).
  3. User selects a preset or adjusts sliders; live CSS/preview or Cloudinary preview URL updates canvas.
  4. User clicks **Apply Filter**.
  5. Frontend sends `POST /api/v1/images/:projectId/filter` with `{ sourceVersionId, preset, adjustments }`.
  6. Backend validates parameters, generates/stores persistent Cloudinary transformed version, creates `image_versions` + `image_operations` records, and returns the new version.
- **Input Requirements:** `sourceVersionId`, `preset` (nullable enum: `none`, `grayscale`, `sepia`, `vivid`, `warm`, `cool`, `vintage`, `blur`, `sharpen`), `adjustments` (`brightness`, `contrast`, `saturation`).
- **Output Requirements:** New `image_versions` record with applied filter metadata.
- **Validation Rules:** Preset must be in allowed enum; slider values bounded within `-100` to `100` (or tool-specific safe range).
- **Error Handling:** Invalid preset/range → `400 Bad Request`; Cloudinary error → `502`.
- **Loading States:** Overlay spinner ("Applying filter...") on Apply.
- **Empty States:** Not applicable.
- **Success States:** Filtered version active on canvas; Reset button reverts unapplied slider changes.
- **Acceptance Criteria:**
  - Users can reset unapplied filter previews without creating a version.
  - Applied filters persist in version history and export cleanly.
- **Dependencies:** Module 10 (Editor), Module 11 (Before/After), Module 13 (History).

---

### Module 9: Image Format Conversion
- **Feature Name:** Image Format Conversion (Cloudinary)
- **Description:** Converts the active image version into PNG, JPG/JPEG, WebP, or AVIF using Cloudinary format transcoding.
- **Business Purpose:** Enable users to export assets in web-optimized (WebP/AVIF), transparent (PNG), or universally compatible (JPG) formats.
- **User Stories:**
  - As a blogger, I want to convert my PNG images to WebP so my blog loads faster.
- **End-to-End Workflow:**
  1. User selects **Convert Format** tool in Editor.
  2. Right panel displays current format (e.g., `PNG`) and selectable target formats (`PNG`, `JPG`, `WebP`, `AVIF`) with short guidance notes (e.g., "JPG does not support transparency; transparent areas will use white background").
  3. User selects target format and clicks **Convert Format**.
  4. Frontend calls `POST /api/v1/images/:projectId/convert` with `{ sourceVersionId, targetFormat }`.
  5. Backend validates format, executes Cloudinary format conversion, records `image_versions` + `image_operations`, and returns new version with updated `format` and `fileSize`.
- **Input Requirements:** `sourceVersionId`, `targetFormat` (`png` | `jpg` | `webp` | `avif`).
- **Output Requirements:** New `image_versions` record with updated format, MIME type, and file size.
- **Validation Rules:** `targetFormat` must be one of `['png', 'jpg', 'webp', 'avif']`. Warn if converting transparent PNG → JPG.
- **Error Handling:** Unsupported format → `400 Bad Request`; Cloudinary failure → `502`.
- **Loading States:** Spinner ("Converting to WebP...").
- **Empty States:** Not applicable.
- **Success States:** Format badge updates (e.g., `WEBP`), ready for download with `.webp` extension.
- **Acceptance Criteria:**
  - Downloaded file has the exact target format and valid headers.
- **Dependencies:** Module 10 (Editor), Module 14 (Image Download), Module 13 (History).

---

### Module 10: Image Editor Workspace
- **Feature Name:** Unified Image Editor Workspace (`/editor/:projectId`)
- **Description:** The core studio interface housing the left tool sidebar, central interactive canvas, right configuration/version panel, top action bar (project title, Save, Undo/Version switch, Download).
- **Business Purpose:** Provide a cohesive, professional SaaS editing environment that feels fast, predictable, and non-destructive.
- **User Stories:**
  - As a user, I want all editing tools, zoom controls, and version history in one workspace so I never lose context.
- **Functional Requirements:** See **Section D (Image Editor Requirements)** for full layout, controls, and state specifications.
- **Validation Rules:** User must own `projectId`; invalid `projectId` returns `404` or `403`.
- **Error Handling:** Project not found → Dedicated "Project not found or access denied" state with "Back to Dashboard" CTA.
- **Loading States:** Full workspace skeleton (tool rail + canvas shimmer + properties panel skeleton) while fetching `GET /api/v1/projects/:projectId`.
- **Empty States:** If a project exists without an image (edge case), show inline Upload dropzone inside the canvas.
- **Success States:** Workspace renders active image version, tool controls, and version history strip.
- **Acceptance Criteria:**
  - Switching tools preserves unsaved/applied versions cleanly.
  - Refreshing the browser reloads the exact saved project state from MongoDB.
- **Dependencies:** Modules 4–9, 11, 12, 13, 14.

---

### Module 11: Before-and-After Image Comparison
- **Feature Name:** Interactive Before-and-After Comparison
- **Description:** Allows users to visually compare the active edited version against the immutable original image (or any prior version) using a draggable split-screen slider or toggle mode.
- **Business Purpose:** Build immediate user trust by demonstrating the visual impact of AI and optimization edits.
- **User Stories:**
  - As a user, I want to drag a divider across my image to compare the original photo with the edited version.
- **Functional Requirements:**
  - **FR-11.1:** Provide a "Compare (Before / After)" toggle in the Editor canvas toolbar.
  - **FR-11.2:** Support draggable vertical split-line slider (0%–100%) and "Hold to View Original" button.
  - **FR-11.3:** Render both images aligned to the same canvas viewport dimensions, with a checkerboard background behind transparent areas.
- **User Interactions:** Toggle Compare mode on/off, drag split handle left/right, press-and-hold "Original" button.
- **Input Requirements:** `originalImageUrl` (or selected baseline version URL) and `activeVersionUrl`.
- **Output Requirements:** Synchronized dual-layer visual comparison on canvas.
- **Validation Rules:** Disabled when only the original version exists (no edits applied yet).
- **Error Handling:** If baseline image fails to load, show inline image error badge without crashing active canvas.
- **Loading States:** Subtle image preload indicator until both layers are ready.
- **Empty States:** Tooltip on disabled Compare button: "Apply an edit to compare Before & After."
- **Success States:** Smooth 60fps slider drag across desktop and touch devices.
- **Acceptance Criteria:**
  - Split slider works smoothly with mouse drag and touch events.
  - Transparency is clearly visible on checkerboard when comparing background-removed PNGs.
- **Dependencies:** Module 10 (Editor Workspace).

---

### Module 12: My Projects
- **Feature Name:** Project Management Library (`/projects`)
- **Description:** Dedicated workspace view for browsing, searching, renaming, opening, and deleting user-owned image editing projects.
- **Business Purpose:** Retain users by turning one-off edits into an organized, reusable asset library.
- **User Stories:**
  - As a user, I want to find an old product photo project by name, reopen it, and export a different format.
- **Functional Requirements:**
  - **FR-12.1:** Display paginated grid/list of user's projects showing thumbnail, project name, version count, format/dimensions, and `updatedAt`.
  - **FR-12.2:** Support search by project name and sort by `Newest`, `Oldest`, or `Name`.
  - **FR-12.3:** Support inline/modal Rename (`PATCH /api/v1/projects/:projectId`) and Delete with confirmation (`DELETE /api/v1/projects/:projectId`).
  - **FR-12.4:** Deleting a project soft-deletes it (`status: 'deleted'`, `deletedAt`, `purgeAfter = +30 days`), hiding it from active views while keeping it recoverable during the 30-day grace period; after 30 days, an asynchronous backend job purges Cloudinary assets and MongoDB metadata (`DEC-06`). Account deletion remains a separate operation.
- **User Interactions:** Search input, sort dropdown, click card to open Editor, click menu (`...`) → Rename / Delete / Download Latest.
- **Input Requirements:** Query params (`search`, `sort`, `page`, `limit`); rename body (`name`).
- **Output Requirements:** Paginated project list JSON (`items`, `total`, `page`, `totalPages`).
- **Validation Rules:** Project `name` trimmed, 1–100 characters; strict `userId` ownership check on all actions.
- **Error Handling:** Rename with empty string → inline validation error; Delete failure → toast error and preserve card state.
- **Loading States:** Grid of 8 skeleton project cards during fetch.
- **Empty States:** "No projects yet — Upload your first image" (or "No projects match your search" with "Clear filters" button).
- **Success States:** Instant UI update on rename/delete with confirmation toast.
- **Acceptance Criteria:**
  - Users can never view or delete another user's project.
  - Deleted projects are removed from UI and MongoDB, and Cloudinary assets are queued/deleted.
- **Dependencies:** Module 3 (Dashboard), Module 4 (Image Upload), Module 10 (Editor).

---

### Module 13: Image Processing History
- **Feature Name:** Operation & Version History Log (`/history` & Editor History Drawer)
- **Description:** Chronological audit trail of all image processing operations (BG removal, resize, compress, filter, convert) per project and across the user's account.
- **Business Purpose:** Give users transparency into what edits were applied, credit usage per operation, and the ability to restore/select any prior version.
- **User Stories:**
  - As a user, I want to see every edit I made to an image and switch back to an earlier version if I prefer it.
- **Functional Requirements:**
  - **FR-13.1:** Inside Editor, show a version timeline/drawer listing `v1 (Original)`, `v2 (BG Removed)`, `v3 (Resized 1080×1080)`, etc.
  - **FR-13.2:** Restoring a previous version creates a **new** `image_versions` record (`vN+1`) and updates `activeVersionId` without overwriting or destroying original version history (`DISC-05`).
  - **FR-13.3:** Dedicated `/history` page lists all account-level `image_operations` with operation type, status (`completed`, `failed`), credits used, timestamp, and link to parent project.
- **User Interactions:** Click version in Editor timeline to preview/activate; filter `/history` by operation type or status.
- **Input Requirements:** `projectId` (for project history) or pagination/filter params (for account history).
- **Output Requirements:** Chronological list of `image_operations` and `image_versions`.
- **Validation Rules:** Scoped strictly to `req.user.id`.
- **Error Handling:** Failed history fetch shows retry banner.
- **Loading States:** Timeline skeleton rows.
- **Empty States:** "No edits applied yet. Select a tool on the left to start editing."
- **Success States:** Selecting a previous version immediately updates canvas and download target.
- **Acceptance Criteria:**
  - Failed operations appear in `/history` with `failed` status and `0` credits charged.
  - Switching versions never deletes newer versions.
- **Dependencies:** Modules 5–9, Module 10 (Editor), Module 12 (My Projects).

---

### Module 14: Image Download
- **Feature Name:** Asset Export & Download
- **Description:** Enables users to download the active edited version—or the original image—with clean filenames and accurate file extensions.
- **Business Purpose:** Deliver the final edited artifact to the user's local device reliably.
- **User Stories:**
  - As a user, I want to download my edited image in one click with a meaningful filename like `product-bg-removed.png`.
- **Functional Requirements:**
  - **FR-14.1:** Provide a primary **Download** button in the Editor top bar (downloads active version) and an option to download any specific version or the Original.
  - **FR-14.2:** Generate clean download filename (`{sanitized-project-name}-v{versionNumber}.{format}`).
  - **FR-14.3:** Route download via Cloudinary attachment flag (`fl_attachment`) or backend-signed download endpoint (`GET /api/v1/images/:projectId/versions/:versionId/download`) to enforce ownership and trigger browser file save.
- **User Interactions:** Click "Download", optional dropdown to pick "Download Active Version" vs "Download Original".
- **Input Requirements:** `projectId`, `versionId`.
- **Output Requirements:** Binary image download with `Content-Disposition: attachment` and correct `Content-Type`.
- **Validation Rules:** User must own `projectId` and `versionId`.
- **Error Handling:** If asset URL fails or expires, display toast "Download failed. Please try again."
- **Loading States:** Brief button spinner ("Preparing download...").
- **Empty States:** Disabled if no image exists in project.
- **Success States:** Browser initiates file download without navigating away from the Editor.
- **Acceptance Criteria:**
  - Downloaded file opens validly in OS image viewers and matches the active version's format and dimensions.
- **Dependencies:** Module 9 (Format Conversion), Module 10 (Editor), Module 12 (My Projects).

---

### Module 15: User Profile and Settings
- **Feature Name:** User Profile & Account Settings (`/settings`)
- **Description:** Displays Google-linked profile details, current subscription plan, billing/usage summary, and basic workspace preferences.
- **Business Purpose:** Give users self-service visibility into their identity, plan, and preferences.
- **User Stories:**
  - As a user, I want to view my connected Google account, current plan, and monthly reset date.
- **Functional Requirements:**
  - **FR-15.1:** Display Google avatar, full name (editable display name), email (read-only from Google), and account creation date.
  - **FR-15.2:** Allow updating display name and editor UI preferences (e.g., default canvas background: checkerboard light/dark, default export format).
  - **FR-15.3:** Display current subscription tier, renewal/expiry date, and link to `/pricing` or billing history.
- **User Interactions:** Edit display name, toggle canvas preference, click "Save Changes".
- **Input Requirements:** `name` (string, 2–80 chars), `preferences` object.
- **Output Requirements:** Updated sanitized user profile JSON.
- **Validation Rules:** Reject empty display name or invalid preference enum values; email cannot be modified.
- **Error Handling:** Validation errors shown inline; server error shows toast.
- **Loading States:** Profile form skeleton on load; button spinner on save.
- **Empty States:** Not applicable.
- **Success States:** Toast "Settings saved."
- **Acceptance Criteria:**
  - Email field is immutable.
  - Preference changes persist across sessions in MongoDB.
- **Dependencies:** Module 2 (Auth), Module 16 (Subscription & Pricing).

---

### Module 16: Subscription and Pricing
- **Feature Name:** Subscription Plans & Pricing Page (`/pricing`)
- **Description:** Presents configurable Free and Paid subscription tiers, feature/quota comparisons, and upgrade triggers.
- **Business Purpose:** Drive SaaS monetization by clearly communicating tier limits and upgrade benefits.
- **User Stories:**
  - As a Free user who ran out of AI credits, I want to compare paid plans and upgrade seamlessly.
- **Functional Requirements:**
  - **FR-16.1:** Fetch active plans dynamically from `GET /api/v1/subscriptions/plans` (prices, currency, monthly AI credits, max upload size, max projects stored).
  - **FR-16.2:** Highlight user's current active plan and disable redundant checkout on the current tier.
  - **FR-16.3:** Clicking "Upgrade" on a paid tier initiates Razorpay checkout (Module 17).
  - **FR-16.4:** Display user's payment/invoice history table on billing tab.
- **User Interactions:** Compare tiers, click "Upgrade to Pro", view past payment records.
- **Input Requirements:** Authenticated user context (optional for public `/pricing` view; required for checkout).
- **Output Requirements:** Plan catalog JSON + current user subscription status.
- **Validation Rules:** Unauthenticated users clicking Upgrade are prompted to sign in with Google first, then returned to `/pricing`.
- **Error Handling:** Plan fetch failure shows retry state.
- **Loading States:** Pricing card skeletons.
- **Empty States:** Payment history empty state: "No payments yet. You are currently on the Free plan."
- **Success States:** Clear tier comparison with accurate current-plan indicator.
- **Acceptance Criteria:**
  - Plan prices and quotas are driven by backend configuration, not hardcoded in React.
- **Dependencies:** Module 2 (Auth), Module 17 (Razorpay Payment Integration), Module 18 (Usage & Credit Management).

---

### Module 17: Razorpay Payment Integration
- **Feature Name:** Razorpay Test Mode Checkout & Verification
- **Description:** Integrates Razorpay Test Mode for order creation, client checkout modal, backend HMAC-SHA256 signature verification, and webhook-backed subscription activation.
- **Business Purpose:** Enable secure, verifiable SaaS payments without exposing secret keys or trusting client-side payment success callbacks.
- **User Stories:**
  - As a user, I want to pay using Razorpay Test Mode and have my upgraded credits activated immediately after verification.
- **Functional Requirements:**
  - **FR-17.1:** `POST /api/v1/payments/create-order` creates a Razorpay Order on the backend using `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`, stores a `pending` `payments` record, and returns `{ orderId, amount, currency, keyId }`.
  - **FR-17.2:** Frontend opens Razorpay Checkout modal with order details and prefilled user name/email.
  - **FR-17.3:** On Razorpay modal success, frontend sends `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` to `POST /api/v1/payments/verify`.
  - **FR-17.4:** Backend verifies HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET`. Only upon valid signature does backend mark payment `captured`/`verified`, activate/extend `subscriptions`, and reset/upgrade `usage_records`.
  - **FR-17.5:** `POST /api/v1/payments/webhook` verifies `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET` to handle asynchronous `payment.captured` / `payment.failed` events idempotently.
- **User Interactions:** Click Upgrade → Complete Razorpay Test Mode payment → View confirmation screen.
- **Input Requirements:** `planId` (create-order); Razorpay payment/order/signature fields (verify).
- **Output Requirements:** Verified payment status + activated `subscription` object.
- **Validation Rules:** Reject invalid signatures (`400 Bad Request`), duplicate verified orders (idempotent return or `409 Conflict`), or unknown `planId`.
- **Error Handling:**
  - User closes Razorpay modal → Toast "Payment cancelled. No charges were made."
  - Signature mismatch → Log security warning, mark payment `failed`, return `400`.
- **Loading States:** "Initializing secure checkout..." and "Verifying payment..." modal overlays.
- **Empty States:** Not applicable.
- **Success States:** Toast + confirmation banner "Welcome to {PlanName}! Your new credits are active."
- **Acceptance Criteria:**
  - A forged or tampered `razorpay_signature` is always rejected by backend.
  - Duplicate verification/webhook calls do not double-credit the user.
- **Dependencies:** Module 16 (Subscription & Pricing), Module 18 (Usage & Credits), Module 20 (Notifications).

---

### Module 18: Usage and Credit Management
- **Feature Name:** Quota & Credit Enforcement Engine
- **Description:** Tracks and enforces monthly AI credits, transformation limits, and file-size/project limits per user based on their active subscription tier.
- **Business Purpose:** Protect unit economics against third-party API overages and drive Free-to-Paid upgrades.
- **User Stories:**
  - As a SaaS owner, I want the backend to block AI operations when a user's quota is exhausted, regardless of client UI state.
- **Functional Requirements:**
  - **FR-18.1:** Maintain a `usage_records` document per user per billing period (`periodStart`, `periodEnd`, `aiCreditsUsed`, `aiCreditsLimit`, `standardOpsUsed`, `standardOpsLimit`).
  - **FR-18.2:** Middleware checks remaining quota *before* invoking ClearBackdrop or Cloudinary transformation endpoints.
  - **FR-18.3:** Credits are deducted atomically **only after** the operation succeeds (using MongoDB atomic `$inc` with condition).
  - **FR-18.4:** Expose `GET /api/v1/users/me/usage` for Dashboard and Editor header display.
- **User Interactions:** Passive display in Dashboard/Editor; upgrade modal triggered when hitting 0 credits.
- **Input Requirements:** `userId`, `operationType`.
- **Output Requirements:** Remaining credits/quotas; `402`/`403` error payload when exhausted.
- **Validation Rules:** Atomic check-and-increment prevents race-condition double spending from concurrent requests.
- **Error Handling:** Quota exhausted → Return `402 Payment Required` with `{ code: "QUOTA_EXCEEDED", upgradeUrl: "/pricing" }`.
- **Loading States:** Small badge shimmer in Editor header.
- **Empty States:** Not applicable.
- **Success States:** Accurate real-time credit count after every operation.
- **Acceptance Criteria:**
  - Failed API calls never deduct credits.
  - Concurrent requests cannot push `aiCreditsUsed` past `aiCreditsLimit`.
- **Dependencies:** Modules 2, 4–9, 16, 17.

---

### Module 19: Admin Dashboard
- **Feature Name:** Admin Operations Console (`/admin`)
- **Description:** Role-restricted (`role === 'admin'`) dashboard for monitoring platform health, managing users, reviewing payments, and inspecting failed image operations.
- **Business Purpose:** Give platform operators visibility into SaaS metrics, abuse/errors, and billing state without direct database access.
- **User Stories:**
  - As an admin, I want to see total users, active paid subscriptions, and recent ClearBackdrop/Cloudinary errors in one place.
- **Functional Requirements:**
  - **FR-19.1:** Summary KPI cards: Total Users, Active Paid Subscriptions, Total Images Processed, Failed Operations (24h), Total Test-Mode Revenue.
  - **FR-19.2:** User Management table: Search/filter users, view plan & usage, suspend or reactivate user (`PATCH /api/v1/admin/users/:userId/status`).
  - **FR-19.3:** Failed Operations table: View recent `failed` `image_operations` with error code, provider (`clearbackdrop` / `cloudinary`), and timestamp.
  - **FR-19.4:** Payments table: View all `payments` with status (`pending`, `captured`, `failed`) and Razorpay IDs.
- **User Interactions:** Filter tables, search by email, toggle user suspension with confirmation modal.
- **Input Requirements:** Admin JWT + query filters.
- **Output Requirements:** Aggregated metrics JSON + paginated admin tables.
- **Validation Rules:** Every `/api/v1/admin/*` route enforces `requireAuth` + `requireRole('admin')`. Admins cannot suspend themselves.
- **Error Handling:** Non-admin accessing `/admin` UI is redirected to `/dashboard`; non-admin hitting `/api/v1/admin/*` receives `403 Forbidden`.
- **Loading States:** KPI and table skeletons.
- **Empty States:** "No failed operations in the selected timeframe."
- **Success States:** Real-time operational visibility; status changes reflected immediately.
- **Acceptance Criteria:**
  - Standard `user` role receives `403 Forbidden` on all admin API endpoints.
- **Dependencies:** Modules 2, 13, 17, 18.

---

### Module 20: Notifications and Error Feedback
- **Feature Name:** In-App Notification Center & Global Error Feedback
- **Description:** Unified system combining ephemeral toast feedback (success, warning, error) with persistent MongoDB-backed notifications (welcome message, quota warning at 80%/100%, payment confirmation, processing failures).
- **Business Purpose:** Keep users informed of system state, prevent silent failures, and surface actionable recovery paths.
- **User Stories:**
  - As a user, I want to be notified clearly when my payment succeeds or if an image operation fails, with a clear next step.
- **Functional Requirements:**
  - **FR-20.1:** Global Toast provider for immediate action feedback (auto-dismiss 4s for success/info; persistent/dismissible for errors).
  - **FR-20.2:** Navbar Notification Bell with unread badge count and dropdown list (`GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all`).
  - **FR-20.3:** Backend creates persistent notifications on key events: Welcome, 80% Quota Warning, 100% Quota Reached, Payment Verified, Payment Failed.
- **User Interactions:** Click bell icon, mark single/all notifications as read, dismiss toast, click action link in notification.
- **Input Requirements:** Authenticated JWT.
- **Output Requirements:** Notification list + unread count.
- **Validation Rules:** Users can only read/update their own notifications.
- **Error Handling:** Notification fetch failure fails silently with a subtle retry icon in the bell dropdown (never blocks core app).
- **Loading States:** Spinner inside bell dropdown on open.
- **Empty States:** "You're all caught up! No new notifications."
- **Success States:** Unread badge decrements immediately on mark-as-read.
- **Acceptance Criteria:**
  - Every API error maps to a human-readable message in the UI (never raw stack traces).
- **Dependencies:** All user-facing modules (2–19).

---

## D. Image Editor Requirements

The **Image Editor Workspace (`/editor/:projectId`)** is the centerpiece of MagicCue. It must deliver a studio-grade, non-destructive editing experience.

### D.1 Editor Layout Architecture
The workspace uses a fixed-viewport three-pane studio layout (`h-screen overflow-hidden` on desktop):

1. **Top Studio Header (Height: 56px):**
   - Back to Projects/Dashboard link.
   - Editable Project Title (inline click-to-rename).
   - Active Version & Metadata Pill (e.g., `v3 • 1080×1080 • PNG • 410 KB`).
   - Remaining AI Credits badge (e.g., `8 AI Credits`).
   - Primary Actions: **Save** (persists project title/active version state), **Download** (with dropdown for Active Version vs. Original).
2. **Left Sidebar — Tool Rail (Width: 72px–84px compact icon rail on desktop, or 220px labeled rail):**
   - Tool selection buttons with icon + concise label:
     - `BG Remove` (AI Background Removal)
     - `Resize` (Dimensions & Aspect Ratio)
     - `Compress` (Quality & Size Optimization)
     - `Filters` (Presets & Adjustments)
     - `Convert` (Format Conversion)
     - `History` (Version Timeline)
3. **Main Image Canvas / Preview (Fluid Center Area):**
   - Renders the active image version centered on a subtle neutral dark/slate studio backdrop (`#0F172A` / `#1E293B`) with a toggleable transparency checkerboard behind the image bounds.
   - **Floating Canvas Toolbar (Bottom-Center):**
     - Zoom Out (`-`), Zoom Percentage Dropdown (`25%`, `50%`, `100%`, `Fit`, `200%`), Zoom In (`+`), Fit-to-Screen button.
     - **Before / After Compare Toggle** (activates interactive split-line slider against Original).
     - **Hold-to-View Original** quick peek button.
4. **Right Settings Panel (Width: 320px–340px):**
   - Dynamically displays controls for the currently selected tool:
     - Parameter inputs (dimensions, sliders, format radio cards, filter thumbnails).
     - **Reset** button (resets unapplied tool inputs back to current active version's baseline).
     - **Apply** primary button (triggers backend processing and creates a new version).
   - **Version Strip / Quick Switcher (Bottom of Right Panel or Collapsible Section):**
     - Lists `v1 (Original)` through `vN` with thumbnail/label so users can switch active versions at any time.

### D.2 End-to-End Editor Lifecycle (Upload → Edit → Save → Download)
1. **Upload:** User uploads an image on Dashboard/Projects → Backend stores immutable Original (`v1`) in Cloudinary and redirects to `/editor/:projectId`.
2. **Edit:** User selects a tool in Left Sidebar → Configures parameters in Right Panel → Clicks **Apply** → Loading overlay appears on Canvas → Backend processes via ClearBackdrop or Cloudinary → New version (`v2`) is saved in Cloudinary + MongoDB and becomes the active Canvas image.
3. **Inspect & Compare:** User zooms in/out to inspect edges or drags the **Before / After** slider to compare `v2` against `v1 (Original)`.
4. **Iterate or Revert:** User can chain another tool onto `v2` (e.g., Remove BG → Resize → Compress → Convert to WebP) **or** click `v1` in the Version Strip to branch a new edit from the original.
5. **Save:** Every applied edit is automatically persisted as an `image_versions` record; clicking **Save** explicitly persists project metadata (title, `activeVersionId`) with confirmation toast.
6. **Download:** User clicks **Download** → Browser downloads the active version (or Original) with clean filename and exact target format.

### D.3 Non-Destructive Preservation & Version Management Rules
- **Immutable Original:** The `images` document with `isOriginal: true` (`v1`) is **never** overwritten, cropped, or compressed in Cloudinary.
- **Version Chaining:** Each applied operation produces a new `image_versions` document referencing `parentVersionId` and `operationId`.
- **Active Version Pointer:** Each `projects` document stores `activeVersionId` so reopening the project restores the exact last-viewed state.
- **Processing Status & Error Handling:** During an active API call (`processing`), all tool Apply buttons are locked to prevent race conditions. If ClearBackdrop or Cloudinary fails, the previous active version remains intact on canvas and a non-blocking error banner offers **Retry** without losing workspace context.

---

## E. User Flows

### E.1 First-Time User & Onboarding Journey
1. User visits `/` (Landing Page) and clicks **Continue with Google**.
2. Google OAuth consent completes; backend verifies identity, creates `users` record + Free `subscriptions` + `usage_records`, and issues JWT.
3. User lands on `/dashboard` (empty state) and sees the "Upload your first image" dropzone.
4. User drops a JPG/PNG/WebP image → Backend validates and stores Original in Cloudinary → Redirects to `/editor/:projectId`.
5. User applies their first edit (e.g., AI Background Removal), compares Before/After, and downloads the result.

### E.2 Returning User Journey
1. User visits `/` or `/dashboard`. Valid JWT automatically restores session and loads `/dashboard`.
2. User reviews remaining monthly credits and clicks a recent project card (or uploads a new image).
3. Project opens in `/editor/:projectId` with the last `activeVersionId` loaded.

### E.3 Core Image Editing & Processing Flow (Tools 5–9)

```mermaid
flowchart TD
    A["User in Editor Workspace"] --> B["Select Tool in Left Sidebar"]
    B --> C{"Which Tool?"}
    C -->|"AI Background Removal"| D["Click Remove Background"]
    C -->|"Resize / Compress / Filter / Convert"| E["Configure Parameters & Click Apply"]
    D --> F["Backend Auth + Ownership + Quota Check"]
    E --> F
    F -->|"Quota Exceeded"| G["Return 402 + Show Upgrade Modal"]
    F -->|"Quota OK"| H["Create Pending image_operations Record"]
    H --> I{"Processing Provider"}
    I -->|"ClearBackdrop API"| J["Send Image to ClearBackdrop & Upload PNG to Cloudinary"]
    I -->|"Cloudinary"| K["Apply Cloudinary Transformation & Persist Asset"]
    J -->|"Success"| L["Create New image_versions Record"]
    K -->|"Success"| L
    J -->|"API Error / Timeout"| M["Mark Operation Failed, 0 Credits Charged"]
    K -->|"API Error"| M
    L --> N["Atomic Credit Deduction & Update Project activeVersionId"]
    N --> O["Update Canvas, Version Strip & Before/After Slider"]
    M --> P["Show Graceful Error Banner + Retry Button"]
```

### E.4 Tool-Specific End-to-End Journeys
- **Image Upload:** Drop file → Client validates extension & size → `POST /api/v1/uploads` → Server validates MIME + magic bytes → Upload to Cloudinary `originals/` → Create `Project`, `Image`, `Version v1` → Redirect to `/editor/:projectId`.
- **Background Removal:** Select `BG Remove` → Click `Remove Background` → Loading overlay → ClearBackdrop API → Store transparent PNG in Cloudinary → Create `v(N+1)` → Render on checkerboard canvas.
- **Image Resizing:** Select `Resize` → Toggle Aspect Lock → Enter `W × H` or pick social preset → Click `Apply` → Cloudinary resize → Create `v(N+1)` → Update dimension badge.
- **Image Compression:** Select `Compress` → Pick `Auto` or `Quality (10–100)` → Click `Apply` → Cloudinary optimize → Create `v(N+1)` → Show byte reduction `%`.
- **Applying Filters:** Select `Filters` → Pick preset or adjust Brightness/Contrast/Saturation → Click `Apply` (or `Reset`) → Cloudinary filter → Create `v(N+1)`.
- **Format Conversion:** Select `Convert` → Pick `PNG`, `JPG`, `WebP`, or `AVIF` → Click `Apply` → Cloudinary transcode → Create `v(N+1)` with new extension.
- **Saving & Reopening a Project:** Every applied edit auto-saves a version; clicking `Save` persists title/active pointer; reopening from `/projects` fetches `GET /api/v1/projects/:projectId` and restores `activeVersionId`.
- **Downloading an Image:** Click `Download` → Backend verifies ownership → Streams/redirects attachment with `{projectName}-v{N}.{ext}` → Browser saves file locally.
- **Failed Processing Recovery:** Provider error → Operation logged as `failed` → Zero credits deducted → Previous version remains visible → User clicks `Retry` or switches tools without losing work.

### E.5 Subscription Purchase Flow (Razorpay Test Mode)

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React Frontend
    participant BE as Express Backend
    participant RZP as Razorpay Test Mode
    participant DB as MongoDB Atlas

    U->>FE: Click "Upgrade Plan" on /pricing
    FE->>BE: POST /api/v1/payments/create-order (planId)
    BE->>DB: Validate plan & create pending payment record
    BE->>RZP: Create Razorpay Order (amount, currency)
    RZP-->>BE: Return razorpayOrderId
    BE-->>FE: Return { orderId, amount, currency, keyId }
    FE->>RZP: Open Razorpay Checkout Modal
    U->>RZP: Complete Test Payment
    RZP-->>FE: Return { payment_id, order_id, signature }
    FE->>BE: POST /api/v1/payments/verify
    BE->>BE: Verify HMAC-SHA256 signature with RAZORPAY_KEY_SECRET
    alt Signature Valid
        BE->>DB: Mark payment captured, activate subscription, upgrade usage_records
        BE-->>FE: 200 OK { subscription, usage }
        FE-->>U: Show Success Banner & Updated Credits
    else Signature Invalid
        BE->>DB: Mark payment failed
        BE-->>FE: 400 Bad Request
        FE-->>U: Show Verification Failed Error
    end
```

---

## F. UI/UX Requirements

### F.1 Overall Design Direction
MagicCue must look and feel like a **modern, premium creative SaaS** (comparable to Linear, Figma, or Remove.bg Pro)—not a generic template:
- **Typography:** Clean geometric sans-serif (`Inter` or `Plus Jakarta Sans`) with `tabular-nums` for dimensions, file sizes, and credit counters.
- **Color System:** *(Authoritative tokens defined in [design-guidelines.md](file:///d:/MagicCue/design/design-system/design-guidelines.md))*
  - **Marketing & Dashboard (Light Mode Default):** Soft neutral canvas (`#F7F8FA`), pure white cards (`#FFFFFF`), subtle 1px borders (`#E2E5EB`), deep charcoal text (`#111318`, `#4B505C`), and Electric Violet primary accent (`#7957FF`).
  - **Image Editor Workspace (Studio Dark Canvas):** Deep outer void (`#090B10`) and `#111318` tool panels with `#1B1E27` elevated controls and Soft Purple (`#A78BFA`) dark-mode accent.
- **Elevation & Motion:** Subtle borders over heavy drop shadows; smooth 150–200ms transitions for drawers, modals, and slider handles.

### F.2 Application Layout & Navigation Structure
- **Public Routes (`/`, `/pricing`, `/login`):** Top sticky navbar (Logo, Features, Pricing, "Continue with Google" CTA) + clean footer.
- **Authenticated App Shell (`/dashboard`, `/projects`, `/history`, `/settings`, `/admin`):**
  - **Collapsible Left Navigation Sidebar (240px desktop):** Brand logo, Dashboard, My Projects, Processing History, Pricing/Billing, Settings, and conditional **Admin Console** link (visible only if `user.role === 'admin'`).
  - **Top Utility Bar (64px):** Page title/breadcrumb, Credit Usage Pill, Notification Bell with unread badge, User Avatar dropdown (Profile, Settings, Logout).
- **Editor Route (`/editor/:projectId`):** Dedicated full-screen Studio Layout (no main app sidebar) maximizing canvas real estate.

### F.3 Responsive Behavior (Desktop, Tablet, Mobile)
- **Desktop (`≥ 1024px`):** Full 3-pane Editor (Left tool rail + Center canvas + Right settings panel); multi-column Dashboard/Projects grid (3–4 columns).
- **Tablet (`768px–1023px`):** App sidebar collapses to icon rail or slide-over drawer; Editor right panel narrows (`280px`) or docks cleanly.
- **Mobile (`< 768px`):**
  - App navigation moves to a slide-over hamburger drawer.
  - Editor stacks vertically: Top compact action bar → Center Canvas (`50vh`) → Bottom scrollable Tool Bar & Tool Controls sheet so mobile users can still upload, edit, compare, and download.

### F.4 Accessibility & Design Consistency
- **WCAG 2.1 AA Compliance:** Minimum 4.5:1 text contrast; visible `focus-visible` rings on all interactive elements.
- **Keyboard Navigation:** `Esc` closes modals/drawers; arrow keys adjust sliders; `Space` or dedicated button toggles Before/After peek.
- **Consistent Feedback:** Every async button enters a disabled loading state with spinner; every destructive action (Delete Project, Suspend User) requires explicit confirmation modal.

---

## G. Technical Architecture

### G.1 High-Level System Architecture

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS"| Vercel["Vercel (React + Tailwind CSS SPA)"]
    Vercel -->|"REST API /api/v1 (HTTPS + JWT/Cookie)"| Render["Render (Node.js + Express API)"]
    Render -->|"Mongoose ODM"| Mongo["MongoDB Atlas"]
    Render -->|"Google Token Verification"| Google["Google OAuth 2.0"]
    Render -->|"Upload / Transform / Delete"| Cloud["Cloudinary"]
    Render -->|"AI BG Removal (API Key)"| Clear["ClearBackdrop API"]
    Render -->|"Orders & HMAC Verification"| RZP["Razorpay Test Mode"]
    User -->|"Checkout Modal"| RZP
    RZP -->|"Webhook Events"| Render
```

### G.2 Fixed Stack Responsibilities

| Component | Exact Technology | Architectural Responsibilities |
|---|---|---|
| **Frontend** | React + Tailwind CSS | Routing, protected route guards, studio canvas UI, Before/After slider, Axios/Fetch API client with auth interceptors, Razorpay modal trigger. Deployed as static SPA on **Vercel**. |
| **Backend** | Node.js + Express | REST API (`/api/v1`), input validation, JWT signing/verification, Google OAuth verification, rate limiting, quota enforcement, ClearBackdrop & Cloudinary orchestration, Razorpay signature/webhook verification. Deployed on **Render**. |
| **Database** | MongoDB Atlas | Persistent storage for `users`, `projects`, `images`, `image_versions`, `image_operations`, `subscriptions`, `payments`, `usage_records`, `notifications`, and `plans`. |
| **Auth** | Google OAuth + JWT | Google Identity verification + backend-issued signed JWT (`HS256`) with role claims (`user`, `admin`). |
| **Storage & Transforms** | Cloudinary | Immutable storage of `originals/` and processed `versions/`; executes Resize, Compression, Filters, and Format Conversion via server-authenticated Cloudinary SDK/URLs. |
| **AI BG Removal** | ClearBackdrop API | External REST API (`POST https://clearbackdrop.com/api/v1/remove-background`) called exclusively from Express backend with `X-API-Key` to segment and remove image backgrounds (`DEC-01` verified). |
| **Payments** | Razorpay Test Mode | Test-mode order creation, checkout modal, server-side signature verification, and webhook reconciliation. |

### G.3 Environment Variable Requirements

#### Backend (Render)
- `NODE_ENV`, `PORT`
- `CLIENT_URL` (Vercel origin for CORS & OAuth redirects)
- `MONGODB_URI` (MongoDB Atlas connection string)
- `JWT_SECRET`, `JWT_EXPIRES_IN`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (if using auth code flow)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- `CLEARBACKDROP_API_URL`, `CLEARBACKDROP_API_KEY` (`DEC-01` verified)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `ADMIN_EMAILS` (comma-separated initial admin allowlist)

#### Frontend (Vercel)
- `VITE_API_BASE_URL` (Render `/api/v1` URL)
- `VITE_GOOGLE_CLIENT_ID`
- `VITE_RAZORPAY_KEY_ID` (public key ID only; never secret)

---

## H. Database Design (MongoDB Atlas)

### H.1 Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ SUBSCRIPTIONS : has
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ USAGE_RECORDS : tracks
    USERS ||--o{ NOTIFICATIONS : receives
    PROJECTS ||--|| IMAGES : contains_original
    PROJECTS ||--o{ IMAGE_VERSIONS : stores
    PROJECTS ||--o{ IMAGE_OPERATIONS : logs
    IMAGE_OPERATIONS ||--o| IMAGE_VERSIONS : produces
    PLANS ||--o{ SUBSCRIPTIONS : defines
```

### H.2 Collection Specifications

#### 1. `users`
- **Purpose:** Stores authenticated user identities, roles, account status, and workspace preferences.
- **Fields:**
  - `_id` (ObjectId, PK, auto)
  - `googleId` (String, required, unique)
  - `email` (String, required, unique, lowercase)
  - `name` (String, required, 2–80 chars)
  - `avatarUrl` (String, optional)
  - `role` (String, enum: `['user', 'admin']`, default `'user'`, required)
  - `status` (String, enum: `['active', 'suspended']`, default `'active'`, required)
  - `preferences` (Object: `{ defaultCanvasBg: 'checker-dark' | 'checker-light', defaultExportFormat: 'png' | 'jpg' | 'webp' }`)
  - `lastLoginAt` (Date)
  - `createdAt`, `updatedAt` (Date, auto timestamps)
- **Indexes:** `{ googleId: 1 }` (unique), `{ email: 1 }` (unique), `{ role: 1, status: 1 }`.

#### 2. `plans`
- **Purpose:** Configurable SaaS subscription tiers and quota limits (avoids hardcoding prices/quotas).
- **Fields:**
  - `_id` (ObjectId, PK)
  - `code` (String, required, unique, e.g., `'free'`, `'pro'`, `'studio'`)
  - `name` (String, required)
  - `priceAmount` (Number, required, integer in smallest currency unit e.g. paise; `0` for Free)
  - `currency` (String, required, default `'INR'`)
  - `billingCycle` (String, enum: `['monthly', 'yearly', 'free']`, required)
  - `quotas` (Object, required: `{ monthlyAiCredits: Number, monthlyStandardOps: Number, maxUploadSizeBytes: Number, maxProjects: Number, maxStorageBytes: Number }` — keeping processing credits and storage capacity distinct per `DEC-02`)
  - `features` (Array of Strings)
  - `isActive` (Boolean, default `true`)
- **Indexes:** `{ code: 1 }` (unique), `{ isActive: 1 }`.

#### 3. `projects`
- **Purpose:** Represents an editing workspace belonging to a single user.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `name` (String, required, 1–100 chars)
  - `originalImageId` (ObjectId, ref `images`, required)
  - `activeVersionId` (ObjectId, ref `image_versions`, required)
  - `versionCount` (Number, default `1`)
  - `status` (String, enum: `['active', 'deleted']`, default `'active'`)
  - `deletedAt` (Date, nullable — set on soft delete per `DEC-06`)
  - `purgeAfter` (Date, nullable — `deletedAt + 30 days` for async cleanup per `DEC-06`)
  - `createdAt`, `updatedAt` (Date)
- **Indexes:** `{ userId: 1, status: 1, updatedAt: -1 }`, `{ userId: 1, name: 1 }`.

#### 4. `images`
- **Purpose:** Stores metadata for the **immutable original** uploaded asset. Never overwritten.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `projectId` (ObjectId, ref `projects`, required)
  - `cloudinaryPublicId` (String, required, unique)
  - `cloudinaryUrl` (String, required)
  - `originalFilename` (String, required)
  - `mimeType` (String, required)
  - `format` (String, required, e.g., `'png'`, `'jpg'`, `'webp'`)
  - `width` (Number, required)
  - `height` (Number, required)
  - `fileSizeBytes` (Number, required)
  - `isOriginal` (Boolean, default `true`, immutable)
  - `createdAt` (Date)
- **Indexes:** `{ projectId: 1 }` (unique), `{ userId: 1 }`.

#### 5. `image_versions`
- **Purpose:** Stores every version of an image (including `v1` mirror of original and all subsequent edited outputs).
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `projectId` (ObjectId, ref `projects`, required)
  - `parentVersionId` (ObjectId, ref `image_versions`, nullable for `v1`)
  - `operationId` (ObjectId, ref `image_operations`, nullable for `v1`)
  - `versionNumber` (Number, required, >= 1)
  - `label` (String, required, e.g., `'Original'`, `'Background Removed'`, `'Resized 1080x1080'`)
  - `isOriginal` (Boolean, default `false`)
  - `cloudinaryPublicId` (String, required)
  - `cloudinaryUrl` (String, required)
  - `format` (String, required)
  - `width` (Number, required)
  - `height` (Number, required)
  - `fileSizeBytes` (Number, required)
  - `createdAt` (Date)
- **Indexes:** `{ projectId: 1, versionNumber: 1 }` (unique), `{ userId: 1 }`.

#### 6. `image_operations`
- **Purpose:** Audit log of every processing request (both `completed` and `failed`).
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `projectId` (ObjectId, ref `projects`, required)
  - `sourceVersionId` (ObjectId, ref `image_versions`, required)
  - `resultVersionId` (ObjectId, ref `image_versions`, nullable)
  - `operationType` (String, enum: `['remove_bg', 'resize', 'compress', 'filter', 'convert']`, required)
  - `provider` (String, enum: `['clearbackdrop', 'cloudinary']`, required)
  - `parameters` (Mixed Object, stores exact input params e.g. `{ width, height, quality, preset }`)
  - `status` (String, enum: `['pending', 'processing', 'completed', 'failed']`, required)
  - `creditsCharged` (Number, default `0`)
  - `processingTimeMs` (Number, nullable)
  - `errorCode` (String, nullable)
  - `errorMessage` (String, nullable)
  - `createdAt`, `updatedAt` (Date)
- **Indexes:** `{ userId: 1, createdAt: -1 }`, `{ projectId: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` (for Admin error monitoring).

#### 7. `subscriptions`
- **Purpose:** Tracks each user's active or historical subscription tier.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `planId` (ObjectId, ref `plans`, required)
  - `planCode` (String, required)
  - `status` (String, enum: `['active', 'expired', 'cancelled']`, required)
  - `currentPeriodStart` (Date, required)
  - `currentPeriodEnd` (Date, nullable for Free)
  - `lastPaymentId` (ObjectId, ref `payments`, nullable)
  - `createdAt`, `updatedAt` (Date)
- **Indexes:** `{ userId: 1, status: 1 }`.

#### 8. `payments`
- **Purpose:** Stores Razorpay Test Mode order and payment verification records.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `planId` (ObjectId, ref `plans`, required)
  - `razorpayOrderId` (String, required, unique)
  - `razorpayPaymentId` (String, unique, sparse)
  - `razorpaySignature` (String, nullable)
  - `amount` (Number, required)
  - `currency` (String, required)
  - `status` (String, enum: `['pending', 'captured', 'failed']`, default `'pending'`, required)
  - `verifiedAt` (Date, nullable)
  - `failureReason` (String, nullable)
  - `createdAt`, `updatedAt` (Date)
- **Indexes:** `{ userId: 1, createdAt: -1 }`, `{ razorpayOrderId: 1 }` (unique), `{ razorpayPaymentId: 1 }` (unique, sparse).

#### 9. `usage_records`
- **Purpose:** Tracks monthly credit and operation consumption per user.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `periodKey` (String, required, e.g. `'2026-12'`)
  - `aiCreditsUsed` (Number, default `0`, min `0`)
  - `aiCreditsLimit` (Number, required)
  - `standardOpsUsed` (Number, default `0`, min `0`)
  - `standardOpsLimit` (Number, required)
  - `updatedAt` (Date)
- **Indexes:** `{ userId: 1, periodKey: 1 }` (unique).

#### 10. `notifications`
- **Purpose:** Persistent in-app notifications for account, quota, and billing events.
- **Fields:**
  - `_id` (ObjectId, PK)
  - `userId` (ObjectId, ref `users`, required)
  - `type` (String, enum: `['info', 'success', 'warning', 'error']`, required)
  - `title` (String, required)
  - `message` (String, required)
  - `actionUrl` (String, nullable)
  - `isRead` (Boolean, default `false`)
  - `createdAt` (Date)
- **Indexes:** `{ userId: 1, isRead: 1, createdAt: -1 }`.

### H.3 Data Ownership & User Isolation Enforcement
- Every user-owned document (`projects`, `images`, `image_versions`, `image_operations`, `subscriptions`, `payments`, `usage_records`, `notifications`) carries a mandatory `userId` field.
- All user-scoped Express queries **must** include `{ userId: req.user.id }` in the MongoDB filter (never rely solely on `_id` lookup).
- Attempting to access a resource owned by another `userId` returns `403 Forbidden` or `404 Not Found` (preferring `404` for non-public IDs to prevent resource enumeration).

---

## I. API Specifications (`/api/v1`)

All endpoints return JSON in a standard envelope:  
Success: `{ success: true, data: { ... }, message?: string }`  
Error: `{ success: false, error: { code: string, message: string, details?: any } }`

### I.1 Authentication
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/google` | Verify Google OAuth token/code, upsert user, issue JWT | Public | `{ idToken }` or `{ code }` | `200 OK { user, token? }` / `401` invalid token, `403` suspended |
| `POST` | `/api/v1/auth/logout` | Clear auth cookie / end session | Auth | None | `200 OK` |
| `GET` | `/api/v1/auth/me` | Fetch current authenticated user + active plan + usage | Auth | None | `200 OK { user, subscription, usage }` / `401` |

### I.2 Users & Notifications
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `PATCH` | `/api/v1/users/me` | Update display name & editor preferences | Auth | `{ name?, preferences? }` | `200 OK { user }` / `400` validation error |
| `GET` | `/api/v1/users/me/usage` | Get current billing period credit/op usage | Auth | None | `200 OK { usage }` |
| `GET` | `/api/v1/notifications` | List user notifications (paginated) | Auth | `?page=1&limit=20` | `200 OK { items, unreadCount }` |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark single notification read | Auth | Param: `id` | `200 OK` / `404` |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all user notifications read | Auth | None | `200 OK` |

### I.3 Uploads
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/uploads` | Upload original image, store in Cloudinary, create Project + `v1` | Auth | `multipart/form-data`: `image`, `projectName?` | `201 Created { project, originalImage, activeVersion }` / `400` bad type, `413` too large, `402` project quota, `502` Cloudinary error |

### I.4 Image Processing (Backend vs. Cloudinary Transformation Split)

> **Processing Boundary:**
> - **Backend + External AI:** `remove-background` requires backend orchestration to call **ClearBackdrop API** (protects `CLEARBACKDROP_API_KEY`) and upload the resulting transparent PNG to Cloudinary.
> - **Backend-Orchestrated Cloudinary Transformations:** `resize`, `compress`, `filter`, and `convert` are requested via authenticated backend endpoints so the backend enforces quotas, validates parameters, persists a new Cloudinary version (`vN`), and logs `image_operations` + `image_versions` in MongoDB. (Live filter slider *previews* may optionally use safe public Cloudinary URL params before clicking Apply, while *Apply* always commits via backend).

| Method | Endpoint | Purpose | Auth | Request Body | Response & Errors |
|---|---|---|---|---|---|
| `POST` | `/api/v1/images/:projectId/remove-background` | AI Background Removal via ClearBackdrop | Auth | `{ sourceVersionId }` | `201 Created { version, operation, usage }` / `402` quota, `404`, `502` ClearBackdrop error |
| `POST` | `/api/v1/images/:projectId/resize` | Resize & aspect-ratio fit via Cloudinary | Auth | `{ sourceVersionId, width, height, maintainAspectRatio, fitMode }` | `201 Created { version, operation, usage }` / `400` invalid dims, `402` |
| `POST` | `/api/v1/images/:projectId/compress` | Compress image via Cloudinary | Auth | `{ sourceVersionId, mode: 'auto'\|'custom', quality? }` | `201 Created { version, operation, savingsPercent, usage }` / `400` |
| `POST` | `/api/v1/images/:projectId/filter` | Apply filter preset/adjustments via Cloudinary | Auth | `{ sourceVersionId, preset, adjustments? }` | `201 Created { version, operation, usage }` / `400` |
| `POST` | `/api/v1/images/:projectId/convert` | Convert format (`png`, `jpg`, `webp`, `avif`) | Auth | `{ sourceVersionId, targetFormat }` | `201 Created { version, operation, usage }` / `400` |
| `GET` | `/api/v1/images/:projectId/versions/:versionId/download` | Download specific version or original with attachment headers | Auth | Params: `projectId`, `versionId` | `200 OK` binary stream or signed redirect / `404` |

### I.5 Projects & History
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/projects` | List user's active projects | Auth | `?search=&sort=newest&page=1&limit=12` | `200 OK { items, total, page, totalPages }` |
| `GET` | `/api/v1/projects/:projectId` | Get full project, original image, all versions, & operations | Auth | Param: `projectId` | `200 OK { project, originalImage, versions, operations }` / `404` |
| `PATCH` | `/api/v1/projects/:projectId` | Rename project or update `activeVersionId` | Auth | `{ name?, activeVersionId? }` | `200 OK { project }` / `400`, `404` |
| `DELETE` | `/api/v1/projects/:projectId` | Delete project & trigger Cloudinary asset cleanup | Auth | Param: `projectId` | `200 OK` / `404` |
| `GET` | `/api/v1/history` | List user's chronological `image_operations` | Auth | `?operationType=&status=&page=1&limit=20` | `200 OK { items, total, page }` |

### I.6 Subscriptions & Payments
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/subscriptions/plans` | List active subscription plans & quotas | Public | None | `200 OK { plans }` |
| `GET` | `/api/v1/subscriptions/current` | Get user's active subscription | Auth | None | `200 OK { subscription }` |
| `POST` | `/api/v1/payments/create-order` | Create Razorpay Test Mode order | Auth | `{ planId }` | `201 Created { orderId, amount, currency, keyId }` / `400`, `404` |
| `POST` | `/api/v1/payments/verify` | Verify Razorpay HMAC signature & activate plan | Auth | `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }` | `200 OK { payment, subscription, usage }` / `400` invalid signature |
| `POST` | `/api/v1/payments/webhook` | Handle Razorpay async webhook events | Webhook Sig | Raw JSON + `X-Razorpay-Signature` | `200 OK { received: true }` / `400` invalid signature |
| `GET` | `/api/v1/payments/history` | List user's payment history | Auth | `?page=1&limit=10` | `200 OK { items, total }` |

### I.7 Admin
| Method | Endpoint | Purpose | Auth | Request Body / Params | Response & Errors |
|---|---|---|---|---|---|
| `GET` | `/api/v1/admin/metrics` | Platform KPIs (users, paid subs, ops, errors, revenue) | Admin | None | `200 OK { metrics }` / `403` |
| `GET` | `/api/v1/admin/users` | Search/list all users | Admin | `?search=&status=&page=1` | `200 OK { items, total }` / `403` |
| `PATCH` | `/api/v1/admin/users/:userId/status` | Suspend or activate a user | Admin | `{ status: 'active' \| 'suspended' }` | `200 OK { user }` / `400` self-suspend, `403`, `404` |
| `GET` | `/api/v1/admin/operations/failed` | List recent failed image operations | Admin | `?provider=&page=1` | `200 OK { items, total }` / `403` |
| `GET` | `/api/v1/admin/payments` | List all platform payment records | Admin | `?status=&page=1` | `200 OK { items, total }` / `403` |

---

## J. Authentication and Authorization

1. **Google OAuth Workflow:** Frontend uses Google Identity Services (`@react-oauth/google` or OAuth redirect) to obtain a Google credential/code and sends it to `POST /api/v1/auth/google`. Backend verifies it using `google-auth-library` against `GOOGLE_CLIENT_ID`.
2. **JWT Lifecycle & Expiry:** Backend signs a JWT (`HS256`) containing `{ sub: user._id, role: user.role }` with configurable expiry (e.g., `7d`).
3. **Cookie & Same-Site Subdomain Strategy (`DEC-03` — Approved):**
   - Production hosts frontend at `app.magiccue.com` (Vercel) and backend at `api.magiccue.com` (Render), issuing JWT in an `HttpOnly`, `Secure` cookie with CSRF protection (`Origin`/`Referer` allowlist + CSRF check) and strict CORS (`CLIENT_URL`, `credentials: true`).
   - Authentication tokens are **never** stored in `localStorage`, and secrets/private tokens are never exposed to frontend code.
   - Local development (`http://localhost:5173` ↔ `http://localhost:5000`) uses same-site `localhost` `HttpOnly; SameSite=Lax` cookies (`Secure: NODE_ENV === 'production'`) without weakening production security.
4. **Protected Routes & RBAC:**
   - Frontend `ProtectedRoute` wrapper redirects unauthenticated users to `/login`.
   - Backend `requireAuth` middleware validates JWT, checks `user.status === 'active'` in MongoDB, and attaches `req.user`.
   - Backend `requireRole('admin')` middleware guards all `/api/v1/admin/*` routes.
5. **Logout:** `POST /api/v1/auth/logout` clears the auth cookie (`maxAge: 0`) and frontend clears cached user state.

---

## K. Image Processing Architecture

1. **Secure Upload & Immutable Original:**
   - `multer` memory/stream buffer validates file size and magic bytes (`file-type`) before uploading to Cloudinary `magiccue/users/{userId}/originals/`.
   - The resulting `images` document is marked `isOriginal: true` and is never modified or overwritten.
2. **ClearBackdrop AI Integration (`DEC-01`):**
   - Backend downloads/streams the `sourceVersion` from Cloudinary and forwards it to `CLEARBACKDROP_API_URL` with `CLEARBACKDROP_API_KEY` in server-side headers.
   - Output transparent PNG is uploaded to Cloudinary `magiccue/users/{userId}/versions/` as a new asset.
3. **Cloudinary Transformation & Versioning:**
   - Resize, Compress, Filter, and Convert operations build validated Cloudinary transformation options (`width`, `height`, `crop`, `quality`, `effect`, `fetch_format`).
   - Using `cloudinary.uploader.explicit` or uploading transformed derived assets ensures each version has a concrete `cloudinaryPublicId`, `secure_url`, `width`, `height`, and `fileSizeBytes` stored in `image_versions`.
4. **Processing Status, Failures & Retries:**
   - Every operation starts as `pending` → `processing` → `completed` or `failed`.
   - Transient network/5xx errors from ClearBackdrop or Cloudinary may use **1–2 bounded server-side retries with exponential backoff** (e.g., 500ms, 1500ms) for idempotent reads/transforms, or surface a clean `Retry` button to the user.
   - Failed operations **never** deduct credits.
5. **Cleanup & Deletion (`DEC-06` — Approved):**
   - When a user deletes a project (`DELETE /api/v1/projects/:projectId`), backend soft-deletes it (`status: 'deleted'`, `deletedAt`, `purgeAfter = +30 days`). Projects remain recoverable during the 30-day grace period; after 30 days, an asynchronous backend cleanup job deletes all associated `cloudinaryPublicId`s via `cloudinary.api.delete_resources` and purges the MongoDB records. Account deletion is kept separate from project deletion.

---

## L. Payment and SaaS Architecture

1. **Configurable Tiers & Quotas:**
   - `plans` collection defines Free and Paid tiers without hardcoded prices or quotas in code.
   - Example configurable structure: Free tier (`0 INR`, limited monthly AI credits & max 10 MB upload) vs. Pro tier (higher AI credits, higher standard ops, 25 MB upload). Exact numbers to be confirmed (`DEC-02`).
2. **Razorpay Test Mode Order & Verification:**
   - Order created server-side via `razorpay.orders.create({ amount: plan.priceAmount, currency: plan.currency, receipt })`.
   - Verification computes `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` and compares using `crypto.timingSafeEqual`.
3. **Webhook & Idempotency:**
   - `POST /api/v1/payments/webhook` validates `X-Razorpay-Signature` against `RAZORPAY_WEBHOOK_SECRET`.
   - Both `/verify` and `/webhook` check if `payment.status === 'captured'` already; if so, they return `200 OK` idempotently without re-granting credits.
4. **Subscription Activation & Usage Reset:**
   - Upon verified capture, backend updates/creates active `subscriptions` record (`currentPeriodStart = now`, `currentPeriodEnd = now + 30 days`) and updates the user's current `usage_records` limits to match the upgraded plan.

---

## M. Security Requirements

| Domain | Requirement |
|---|---|
| **Authentication** | Google OAuth tokens verified server-side via Google's public keys; JWT signed with ≥256-bit `JWT_SECRET` and bounded expiry (`7d`). |
| **Authorization & Isolation** | All project/image/history/payment queries filter by `{ userId: req.user.id }`. Admin routes require `role === 'admin'`. Suspended users blocked at auth middleware. |
| **API Security** | Strict CORS allowlist (`CLIENT_URL`), Helmet security headers, `express.json({ limit: '1mb' })` (excluding multipart upload route), and no stack traces in production responses. |
| **File Upload Security** | Whitelist MIME types (`image/jpeg`, `image/png`, `image/webp`) **and** verify magic bytes on server buffer; reject SVG/HTML/executables; enforce plan-based `maxUploadSizeBytes`. |
| **API Key Protection** | `CLOUDINARY_API_SECRET`, `CLEARBACKDROP_API_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `MONGODB_URI` stored strictly in Render environment variables. |
| **Cloudinary Security** | User assets namespaced under `magiccue/users/{userId}/`; signed/server-proxied downloads verify project ownership; no client-side unsigned upload presets with unrestricted permissions. |
| **Payment Verification** | Never trust client checkout success callbacks; always verify `razorpay_signature` via `crypto.timingSafeEqual` on backend before activating plans. |
| **Rate Limiting** | Apply `express-rate-limit`: e.g., Auth (`20 req / 15 min / IP`), Image Processing (`30 req / min / user`), General API (`100 req / min / IP`). |
| **Input Sanitization** | Validate all request bodies/params with schema validation (e.g., `zod` or `joi`); sanitize MongoDB query operators (`express-mongo-sanitize`) to prevent NoSQL injection. |

---

## N. Non-Functional Requirements

| Category | Measurable Target / Requirement |
|---|---|
| **Performance** | Landing & Dashboard FCP < 2.0s; Standard API metadata responses < 300ms (p95); Cloudinary transform operations < 5s (p95); ClearBackdrop AI call timeout at 30s. |
| **Scalability** | Stateless Express API (horizontally scalable on Render); image binaries offloaded to Cloudinary CDN (zero local disk persistence on Render). |
| **Reliability** | ≥ 98.5% processing success rate; atomic credit updates; idempotent payment webhook handling; graceful fallback UI on third-party outages. |
| **Maintainability** | Modular controller → service → repository/model layering; centralized error handler; ESLint + Prettier formatting. |
| **Availability** | Target 99.5% uptime (subject to Render, Vercel, MongoDB Atlas, Cloudinary, and ClearBackdrop SLAs). |
| **Accessibility** | WCAG 2.1 Level AA contrast, keyboard-navigable modals/tools, ARIA labels on icon-only editor buttons. |
| **Responsiveness** | Full usability across Desktop (`≥1280px`), Laptop (`1024px`), Tablet (`768px`), and Mobile (`375px`). |
| **Logging & Monitoring** | Structured JSON logs (`pino`/`winston`) with `requestId`, `userId`, `operationType`, `latencyMs`; `/api/v1/health` endpoint for Render uptime checks. |

---

## O. Project Structure

```text
MagicCue/
├── frontend/                         # React + Tailwind CSS (Deployed on Vercel)
│   ├── public/
│   └── src/
│       ├── api/                      # Axios/fetch client, auth interceptors, endpoint modules
│       ├── components/
│       │   ├── common/               # Buttons, Modals, Toast, Skeletons, EmptyStates
│       │   ├── layout/               # Navbar, Sidebar, AppShell, ProtectedRoute, AdminRoute
│       │   ├── editor/               # StudioHeader, ToolRail, Canvas, BeforeAfterSlider, RightPanel, VersionStrip
│       │   └── dashboard/            # QuotaCard, UploadDropzone, ProjectCard
│       ├── context/                  # AuthContext, NotificationContext, EditorContext
│       ├── hooks/                    # useAuth, useEditor, useUpload, useRazorpay
│       ├── pages/                    # Landing, Login, Dashboard, Editor, Projects, History, Pricing, Settings, Admin
│       ├── utils/                    # File validation, byte/dimension formatters, error mappers
│       ├── App.jsx
│       └── main.jsx
│
└── backend/                          # Node.js + Express (Deployed on Render)
    └── src/
        ├── config/                   # db.js, cloudinary.js, razorpay.js, env.js
        ├── controllers/              # Route handlers (auth, upload, image, project, payment, admin)
        ├── middlewares/              # requireAuth, requireRole, rateLimiter, uploadMulter, validate, errorHandler
        ├── models/                   # Mongoose schemas (User, Plan, Project, Image, ImageVersion, ImageOperation, Subscription, Payment, UsageRecord, Notification)
        ├── routes/                   # /api/v1/*.routes.js
        ├── services/                 # clearBackdrop.service.js, cloudinary.service.js, quota.service.js, payment.service.js, notification.service.js
        ├── utils/                    # AppError, asyncHandler, magicBytes, signatureVerify, logger
        ├── validators/               # Zod/Joi request schemas
        ├── app.js                    # Express app setup
        └── server.js                 # Entry point & graceful shutdown
```

---

## P. Development Roadmap

| Phase | Objectives | Key Features & Deliverables | Dependencies | Completion Criteria |
|---|---|---|---|---|
| **Phase 1: Foundation** | Initialize monorepo, DB, and base configs | React+Tailwind scaffold, Express+MongoDB Atlas connection, `/api/v1/health`, env validation, error handler | None | Both apps boot locally; DB connected; health check returns `200 OK` |
| **Phase 2: Authentication** | Implement Google OAuth + JWT + RBAC | Google login/logout, `users` & `plans` seeding, `requireAuth`, `requireRole('admin')`, Protected routes | Phase 1 | Google sign-in creates user + Free quota; protected routes block unauthenticated requests |
| **Phase 3: Upload & Storage** | Secure asset ingestion to Cloudinary | Drag-and-drop upload, magic-byte validation, Cloudinary `originals/`, `projects` + `images` + `v1` creation | Phase 2 | Uploaded image stored in Cloudinary; redirects to `/editor/:projectId` |
| **Phase 4: Image Editor & Tools** | Build 3-pane Editor & all 5 tools | Editor workspace, Zoom, Before/After slider, ClearBackdrop BG removal, Cloudinary Resize/Compress/Filter/Convert, Download | Phase 3 | All 5 tools produce `v(N+1)` non-destructively; original untouched; download works |
| **Phase 5: Projects & History** | Asset library & audit trail | Dashboard, My Projects (search/sort/rename/delete + Cloudinary cleanup), Processing History, Profile/Settings, Notifications | Phase 4 | Users manage projects & switch/reopen versions seamlessly |
| **Phase 6: Subscriptions & Razorpay** | Monetization & quota enforcement | Configurable plans, `/pricing`, Razorpay Test Mode order/verify/webhook, atomic `usage_records` enforcement | Phase 2, 4 | Test payment upgrades plan & credits; 0-credit users blocked with `402` |
| **Phase 7: Admin Dashboard** | Operational visibility & moderation | `/admin` KPIs, user search/suspend, failed operation logs, payment logs | Phase 5, 6 | Admin views metrics & suspends test user; non-admin gets `403` |
| **Phase 8: Testing & Deployment** | QA verification & production hosting | Automated/manual test suite, Vercel + Render deployment, CORS/cookie verification, README/runbooks | Phase 7 | All MVP Acceptance Criteria pass in deployed Vercel + Render environment |

---

## Q. Testing Strategy

1. **Unit Testing:** Backend utilities (magic-byte validator, Razorpay HMAC signature verification, credit calculation, dimension aspect-ratio math) and frontend formatting helpers.
2. **Integration & API Testing:** Supertest + Jest/Vitest against test MongoDB instance covering `/api/v1/*` contracts, validation errors (`400`), auth (`401`), RBAC (`403`), and quota (`402`).
3. **Authentication & Authorization Testing:** Verify expired/tampered JWT rejection, suspended user blocking, and cross-user project/image access denial (IDOR prevention).
4. **Image Processing Testing:** Mock ClearBackdrop & Cloudinary responses in CI for deterministic tests; run smoke tests against live sandbox accounts for PNG/JPG/WebP uploads, BG removal, resize, compress, filter, and format conversion.
5. **Payment Testing:** Test Razorpay Test Mode order creation, valid signature verification, tampered signature rejection (`400`), and duplicate webhook idempotency.
6. **UI & Responsive Testing:** Verify 3-pane Editor layout, Before/After slider drag, loading/empty/error states, and mobile/tablet breakpoints (`375px`, `768px`, `1280px`).

---

## R. Acceptance Criteria (Complete MVP)

The MagicCue MVP is considered complete when all of the following are verified:
1. A new user can sign in via **Google OAuth**, receive a Free tier quota, and land on `/dashboard`.
2. A user can upload a valid JPG/PNG/WebP image (with invalid/oversized files rejected by backend), creating a project with an **immutable original** in Cloudinary.
3. Inside `/editor/:projectId`, the user can execute **AI Background Removal (ClearBackdrop)**, **Resize**, **Compress**, **Filters**, and **Format Conversion (Cloudinary)**—each creating a new version without altering `v1`.
4. The user can inspect edits via **Zoom** and the **Before/After split slider**, switch versions, rename/save the project, and **download** any version in its target format.
5. Backend strictly enforces **user data isolation** (0 cross-user access) and **monthly credit quotas** (failed operations deduct 0 credits).
6. A user can upgrade their plan via **Razorpay Test Mode**, with backend HMAC verification activating the subscription and updating credits idempotently.
7. An **Admin** can view platform metrics, failed operations, payments, and suspend/activate users; standard users receive `403` on admin endpoints.
8. Frontend is deployed on **Vercel** and Backend on **Render** with zero exposed server secrets.

---

## S. Risks and Dependencies

| Risk / Dependency | Impact | Mitigation / Action Required |
|---|---|---|
| **ClearBackdrop API Contract (`DEC-01`)** | Exact endpoint URL, auth header, max file size, and response format are unverified. | **Action:** Obtain ClearBackdrop API documentation and test credentials before Phase 4; isolate integration inside `clearBackdrop.service.js` behind an adapter interface. |
| **ClearBackdrop Latency & Quotas** | Slow responses (>15s) or rate limits could degrade UX or cause Render HTTP timeouts. | Configure generous request timeout (30s), show clear progress UI, never charge credits on failure, and log failures for Admin visibility. |
| **Cloudinary Storage & Bandwidth Costs** | Storing every intermediate version increases storage/transformation usage. | Enforce plan-based `maxProjects` & `maxUploadSizeBytes`; delete all associated Cloudinary assets when a user deletes a project. |
| **Cross-Origin Cookies (Vercel ↔ Render) (`DEC-03`)** | Third-party cookie restrictions in Safari/mobile browsers can drop `HttpOnly` cookies across `.vercel.app` and `.onrender.com`. | **Action:** Confirm whether custom subdomains (`app.` & `api.`) will be used, or support `Authorization: Bearer` header fallback. |
| **Render Free/Starter Cold Starts** | Initial API request after inactivity may experience 15–30s cold-start delay. | Use `/api/v1/health` monitoring or paid Render instance for production; show graceful loading state on initial app boot. |
| **Razorpay Test Mode vs. Live Mode** | Test Mode does not process real money and has different webhook/KYC requirements for Live Mode. | Keep Razorpay keys environment-driven so switching to Live Mode requires only env updates and KYC approval. |
