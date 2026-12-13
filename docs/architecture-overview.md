# MagicCue — System Architecture Overview

**Document Version:** 1.0.0  
**Last Updated:** 2026-12-10  
**Primary Sources:** [prd.md](file:///d:/MagicCue/prd.md), [implementation-plan.md](file:///d:/MagicCue/implementation-plan.md), [docs/decision-log.md](file:///d:/MagicCue/docs/decision-log.md)

> **Note:** Architecture described below is derived from `prd.md` and incorporates stakeholder-approved Phase 0 decisions (`DISC-01`–`DISC-05`, `DEC-02`, `DEC-03`, `DEC-05`, `DEC-06`) from [docs/decision-log.md](file:///d:/MagicCue/docs/decision-log.md). `DEC-01` (ClearBackdrop API) remains `BLOCKED` and `DEC-04` remains `PENDING APPROVAL`.

---

## 1. System Overview

MagicCue is a decoupled, stateless-API SaaS application built on a fixed technology stack:
- **Frontend SPA:** React + Tailwind CSS hosted on **Vercel**
- **Backend REST API:** Node.js + Express (`/api/v1`) hosted on **Render**
- **Database:** **MongoDB Atlas** (Mongoose ODM)
- **External Services:** **Google OAuth 2.0**, **Cloudinary** (storage & deterministic transforms), **ClearBackdrop API** (AI background removal), and **Razorpay Test Mode** (subscriptions & webhooks)

```mermaid
flowchart TB
    User["User Browser"] -->|"HTTPS"| Vercel["Vercel: React + Tailwind SPA"]
    Vercel -->|"HTTPS REST /api/v1"| Render["Render: Node.js + Express API"]
    Render -->|"Mongoose ODM (TLS)"| Mongo[("MongoDB Atlas")]
    Render -->|"Verify ID Token / Code"| Google["Google OAuth 2.0"]
    Render -->|"Upload / Transform / Delete"| Cloud["Cloudinary"]
    Render -->|"AI BG Removal (Server Key)"| Clear["ClearBackdrop API (DEC-01 Blocked)"]
    Render -->|"Orders & HMAC Verification"| RZP["Razorpay Test Mode"]
    User -->|"Checkout Modal"| RZP
    RZP -->|"Signed Webhook"| Render
```

---

## 2. Frontend Architecture (`frontend/`)

- **Routing & Guards:**
  - Public routes: `/`, `/login`, `/pricing` (`PublicLayout`)
  - Authenticated user routes: `/dashboard`, `/projects`, `/history`, `/settings`, `/pricing` (`AppShell` with `lg:w-64` sidebar, Notification Bell, credit meter, and `lg:hidden` mobile drawer)
  - Studio route: `/editor/:projectId` (`EditorLayout` — dark-mode `class="dark"` 3-pane studio without main app sidebar)
  - Admin route: `/admin` (`AdminLayout` + `AdminRoute` requiring `user.role === 'admin'`)
- **State Management:**
  - `AuthContext`: Session hydration (`GET /api/v1/auth/me`), Google sign-in/logout, role/status state.
  - `EditorContext`: Active project, `versions[]`, `activeVersionId`, Undo/Redo version stack (`DISC-01` Approved), zoom level, Compare mode (`Edited` | `Compare` | `Original`), and active tool panel.
  - `NotificationContext`: Ephemeral toasts + persistent unread notification count.
- **Design System Integration:** Exact Tailwind tokens (`#7957FF` Electric Violet, `#A78BFA` Soft Purple, `#090B10` / `#111318` dark studio, `#F7F8FA` light canvas, `Inter`, `Red Hat Mono`) from `design/design-system/design-guidelines.md`.

---

## 3. Backend Architecture (`backend/src/`)

Strict layered separation:
1. **`routes/`**: Express routers under `/api/v1/*` (`auth`, `users`, `notifications`, `uploads`, `projects`, `images`, `history`, `subscriptions`, `payments`, `admin`).
2. **`middlewares/`**: `helmet`, `cors(CLIENT_URL)`, `express-rate-limit`, `express-mongo-sanitize`, `requireAuth`, `requireRole('admin')`, `validate` (Zod/Joi), `uploadMulter` (memory buffer), `quotaMiddleware`, and global `errorHandler`.
3. **`controllers/`**: HTTP request/response mapping only (no direct DB/external logic).
4. **`services/`**:
   - `cloudinary.service.js`: Upload `originals/`, persist derived `versions/`, bulk `delete_resources`.
   - `clearBackdrop.service.js`: Isolated adapter for ClearBackdrop API *(Blocked on `DEC-01`)*.
   - `imageTransform.service.js`: Validates & orchestrates Resize, Compress, Filter, and Format Conversion.
   - `quota.service.js`: Pre-checks limits and performs atomic post-success `$inc` on `usage_records`.
   - `payment.service.js`: Razorpay order creation, `crypto.timingSafeEqual` HMAC-SHA256 verification, idempotent webhook processing.
   - `notification.service.js`: Creates welcome, 80%/100% quota, and payment notifications.
5. **`models/`**: 10 Mongoose schemas enforcing required fields, enums, and unique/compound indexes.

---

## 4. Database Architecture (MongoDB Atlas)

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ SUBSCRIPTIONS : has
    USERS ||--o{ PAYMENTS : makes
    USERS ||--o{ USAGE_RECORDS : tracks
    USERS ||--o{ NOTIFICATIONS : receives
    PROJECTS ||--|| IMAGES : original_anchor
    PROJECTS ||--o{ IMAGE_VERSIONS : versions
    PROJECTS ||--o{ IMAGE_OPERATIONS : operations
    IMAGE_OPERATIONS ||--o| IMAGE_VERSIONS : produces
    PLANS ||--o{ SUBSCRIPTIONS : defines
```

- **Tenant Isolation Rule:** Every user-owned collection (`projects`, `images`, `image_versions`, `image_operations`, `subscriptions`, `payments`, `usage_records`, `notifications`) includes `userId` and is queried with `{ userId: req.user.id }`.
- **Immutability Rule:** `images` (`isOriginal: true`) and `image_versions` (`versionNumber: 1`) are never overwritten.
- **Retention & Soft-Delete (`DEC-06` Approved):** `projects` includes `deletedAt` and `purgeAfter` (Date, nullable). Soft-deleted projects enter a 30-day grace period (recoverable if supported, separate from account deletion) before an asynchronous cleanup job purges Cloudinary assets and MongoDB records.

---

## 5. External Integrations

| Service | Integration Pattern | Key Failure Modes & Mitigations |
|---|---|---|
| **Google OAuth 2.0** | `google-auth-library` verifies ID token/code against `GOOGLE_CLIENT_ID`. | Reject `email_verified === false` and `status === 'suspended'`. |
| **Cloudinary** | Server-side `cloudinary` SDK; assets namespaced under `magiccue/users/{userId}/{originals,versions}/`. | Rollback DB creation if initial upload fails; batch cleanup on project delete. |
| **ClearBackdrop API** | Server-side adapter (`clearBackdrop.service.js`) *(Blocked on `DEC-01`)*. | 30s timeout, 1x bounded retry on 5xx, 0 credits deducted on failure. |
| **Razorpay Test Mode** | `razorpay` SDK for orders; `crypto.timingSafeEqual` for `/verify` and `/webhook` (raw body). | Idempotent check on `payment.status === 'captured'` prevents double-crediting. |

---

## 6. Core Flows

### 6.1 Authentication Flow (`DEC-03` & `DEC-05` Approved)

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React SPA (app.magiccue.com)
    participant Google as Google OAuth
    participant BE as Express API (api.magiccue.com)
    participant DB as MongoDB Atlas

    U->>FE: Click "Continue with Google"
    FE->>Google: Google Identity Consent
    Google-->>FE: ID Token / Auth Code
    FE->>BE: POST /api/v1/auth/google (withCredentials: true)
    BE->>Google: Verify token & email_verified === true
    BE->>DB: Upsert User (check ADMIN_EMAILS allowlist per DEC-05)
    alt First Login
        BE->>DB: Create Free Subscription + UsageRecord + Welcome Notification
    end
    alt User Suspended
        BE-->>FE: 403 Forbidden
    else Active User
        BE-->>FE: 200 OK (Set HttpOnly, Secure Cookie; no localStorage token)
    end
```

- **Production (`app.magiccue.com` ↔ `api.magiccue.com`):** Same-site `HttpOnly; Secure` cookies with CSRF protection (`Origin`/`Referer` allowlist + CSRF token/header) and strict CORS allowlist (`CLIENT_URL`). Zero tokens in `localStorage`.
- **Local Development (`http://localhost:5173` ↔ `http://localhost:5000`):** Same-site `localhost` `HttpOnly; SameSite=Lax` cookies (`Secure: NODE_ENV === 'production'`) and `CORS` `origin: 'http://localhost:5173', credentials: true`.

### 6.2 Image Processing Flow (Non-Destructive Versioning)

```mermaid
flowchart TD
    A["Editor Tool Apply (BG Remove / Resize / Compress / Filter / Convert)"] --> B["Express requireAuth + Ownership Check"]
    B --> C["quota.service Pre-Check (aiCredits / standardOps)"]
    C -->|"Exhausted"| D["402 QUOTA_EXCEEDED -> Upgrade Modal"]
    C -->|"OK"| E["Create ImageOperation (status: pending -> processing)"]
    E --> F{"Provider"}
    F -->|"remove_bg"| G["ClearBackdrop API -> Transparent PNG -> Cloudinary versions/"]
    F -->|"resize/compress/filter/convert"| H["Cloudinary Transform -> Persist versions/"]
    G -->|"Error / Timeout"| I["Mark Operation failed, 0 credits deducted"]
    H -->|"Error"| I
    G -->|"Success"| J["Create ImageVersion (vN+1) + Atomic $inc UsageRecord"]
    H -->|"Success"| J
    J --> K["Update Project.activeVersionId -> Return 201"]
```

### 6.3 Payment Flow (Razorpay Test Mode)

1. `POST /api/v1/payments/create-order` reads authoritative `priceAmount` & `currency` from MongoDB `plans`, creates Razorpay order, and saves `pending` `Payment`.
2. React opens Razorpay Checkout Modal (`VITE_RAZORPAY_KEY_ID`).
3. `POST /api/v1/payments/verify` verifies `HMAC-SHA256(orderId + "|" + paymentId, RAZORPAY_KEY_SECRET)` via `crypto.timingSafeEqual`.
4. `POST /api/v1/payments/webhook` verifies `X-Razorpay-Signature` over raw request body with `RAZORPAY_WEBHOOK_SECRET`.
5. Both `/verify` and `/webhook` run idempotently: if `payment.status === 'captured'`, return `200 OK` without re-granting credits.

---

## 7. Deployment Architecture

- **Frontend (Vercel — `app.magiccue.com`):** Static Vite React build, custom domain `app.magiccue.com`, SPA fallback rewrite (`/* -> /index.html`), public env vars (`VITE_API_BASE_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_RAZORPAY_KEY_ID`). No secrets or auth tokens in `localStorage`.
- **Backend (Render — `api.magiccue.com`):** Node.js Express web service, custom domain `api.magiccue.com`, health check on `GET /api/v1/health`, strict `CORS` (`CLIENT_URL=https://app.magiccue.com`, `credentials: true`), CSRF protection, and all secrets (`JWT_SECRET`, `ADMIN_EMAILS`, etc.) stored in Render environment variables.
- **Database (MongoDB Atlas):** Managed cluster with TLS connection string (`MONGODB_URI`) and compound indexes created on startup.
