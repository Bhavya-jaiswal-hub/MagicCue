# MagicCue — Production Deployment Runbook (Vercel + Render)

This guide walks you through deploying **MagicCue** to **Render** (Backend API) and **Vercel** (Frontend SPA), connecting MongoDB Atlas, Google OAuth, and Razorpay Test Mode, and running the live smoke test checklist.

> **Security Reminder:** Never commit `.env` files, API secrets, or personal credentials to GitHub. Paste all secret values directly into the Render and Vercel dashboards.

---

## 1. Render Web Service Setup (Backend)

1. Sign in to [Render](https://dashboard.render.com/) and click **New + → Web Service** (or **New + → Blueprint** to auto-import [`render.yaml`](../render.yaml)).
2. Connect your GitHub repository (`MagicCue`).
3. Configure the service settings:
   - **Name:** `magiccue-api` (or your preferred name)
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/v1/health`
4. Add the following **Environment Variables** in Render (**Environment** tab):

   | Variable | Value / Notes |
   |---|---|
   | `NODE_ENV` | `production` |
   | `PORT` | `10000` (or Render's default) |
   | `CLIENT_URL` | `https://<your-app>.vercel.app` *(update after Step 2 if you don't know your Vercel URL yet; supports comma-separated origins)* |
   | `MONGODB_URI` | Your MongoDB Atlas connection string |
   | `JWT_SECRET` | A strong random 32+ character secret |
   | `JWT_EXPIRES_IN` | `7d` |
   | `GOOGLE_CLIENT_ID` | Your Google Cloud OAuth 2.0 Web Client ID |
   | `ADMIN_EMAILS` | Comma-separated admin email address(es) |
   | `CLOUDINARY_CLOUD_NAME` | Your Cloudinary cloud name |
   | `CLOUDINARY_API_KEY` | Your Cloudinary API key |
   | `CLOUDINARY_API_SECRET` | Your Cloudinary API secret |
   | `CLEARBACKDROP_API_URL` | `https://clearbackdrop.com/api/v1/remove-background` |
   | `CLEARBACKDROP_API_KEY` | Your ClearBackdrop API key |
   | `RAZORPAY_KEY_ID` | Your Razorpay Test Mode Key ID |
   | `RAZORPAY_KEY_SECRET` | Your Razorpay Test Mode Key Secret |
   | `RAZORPAY_WEBHOOK_SECRET` | Webhook secret from Step 3 (set after creating webhook) |

5. Click **Create Web Service** and wait for the deploy to finish.
6. Verify the health endpoint in your browser or terminal:
   ```text
   https://<your-api>.onrender.com/api/v1/health
   ```
   Expected response (`200 OK`):
   ```json
   {
     "success": true,
     "data": {
       "status": "ok",
       "database": "connected",
       "environment": "production"
     }
   }
   ```
7. *(Optional, first-time database setup)* If your production MongoDB database does not yet have the `plans` collection seeded, run `npm run seed:plans` once from Render's Shell tab (or locally against the target DB).

---

## 2. Vercel Project Setup (Frontend)

1. Sign in to [Vercel](https://vercel.com/) and click **Add New… → Project**.
2. Import your GitHub repository (`MagicCue`).
3. Configure the project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build` *(default)*
   - **Output Directory:** `dist` *(default)*
   - *(SPA routing is already configured in [`frontend/vercel.json`](../frontend/vercel.json) so refreshing `/dashboard`, `/editor/:projectId`, `/projects`, `/history`, `/pricing`, `/settings`, or `/admin` will never 404.)*
4. Add the following **Environment Variables** in Vercel:

   | Variable | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-api>.onrender.com/api/v1` |
   | `VITE_GOOGLE_CLIENT_ID` | Your Google Cloud OAuth 2.0 Web Client ID (same as backend) |
   | `VITE_RAZORPAY_KEY_ID` | Your Razorpay Test Mode public Key ID (`rzp_test_...`) |

5. Click **Deploy** and note your live Vercel URL (`https://<your-app>.vercel.app`).
6. Go back to **Render → Environment** and make sure `CLIENT_URL` matches your exact Vercel URL (`https://<your-app>.vercel.app`, no trailing slash), then trigger a manual redeploy if you changed it.

---

## 3. MongoDB Atlas & External Callbacks

### 3.1 MongoDB Atlas Network Access
1. Open [MongoDB Atlas](https://cloud.mongodb.com/) → **Security → Network Access**.
2. Confirm `0.0.0.0/0` (Allow Access from Anywhere) is active so Render's dynamic outbound IPs can connect.

### 3.2 Google Cloud Console (OAuth 2.0)
1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**.
2. Edit your **OAuth 2.0 Client ID** (Web application).
3. Under **Authorized JavaScript origins**, add:
   - `https://<your-app>.vercel.app`
4. Save changes (Google OAuth changes can take 1–5 minutes to propagate).

### 3.3 Razorpay Test Mode Webhook
1. Open [Razorpay Dashboard](https://dashboard.razorpay.com/) (ensure **Test Mode** is toggled ON).
2. Go to **Account & Settings → Webhooks → + Add New Webhook**.
3. Set **Webhook URL** to:
   ```text
   https://<your-api>.onrender.com/api/v1/payments/webhook
   ```
4. Enter a strong **Secret** (or generate one) and copy it.
5. Select **Active Events**:
   - `payment.captured`
   - `payment.failed`
6. Save the webhook, then paste that exact secret into **Render → Environment → `RAZORPAY_WEBHOOK_SECRET`** and redeploy Render.

---

## 4. Browser & Cross-Origin Cookie Note (`DEC-03`)

- By default (when `COOKIE_DOMAIN` is unset), the backend sets `HttpOnly; Secure; SameSite=None` auth cookies so `*.vercel.app` and `*.onrender.com` can exchange session cookies over HTTPS.
- This works out of the box on **desktop Chrome, Edge, and Firefox**.
- **Safari / iOS (ITP):** Safari's Intelligent Tracking Prevention may block third-party `SameSite=None` cookies across `.vercel.app` and `.onrender.com`.
- **Upgrading to Custom Subdomains Later:** When you attach custom subdomains (e.g., `app.yourdomain.com` on Vercel and `api.yourdomain.com` on Render), you only need to update environment variables on Render (no code changes required):
  - `CLIENT_URL=https://app.yourdomain.com`
  - `COOKIE_DOMAIN=.yourdomain.com` *(automatically switches cookies to `SameSite=Lax; Secure`)*

---

## 5. Live Production Smoke Test Checklist

Run through these checks on your live `https://<your-app>.vercel.app` deployment:

- [ ] **Health Check:** `GET https://<your-api>.onrender.com/api/v1/health` returns `200 OK` with `"database": "connected"`.
- [ ] **SPA Routing:** Refreshing `/dashboard`, `/projects`, `/history`, `/pricing`, `/settings`, and `/admin` loads the app without a 404.
- [ ] **Google OAuth & Session Persistence:** Sign in with Google on `/login`, confirm redirect to `/dashboard`, and refresh the page (`F5`) to verify the `HttpOnly` cookie persists the session.
- [ ] **Upload & AI Background Removal:** Upload an image on `/dashboard`, open it in `/editor/:projectId`, run **Remove Background** (ClearBackdrop), and verify a new version is created while `v1` Original remains immutable.
- [ ] **Standard Tools & Export:** Run **Resize**, **Filters**, and **Format Conversion** (Cloudinary), then click **Download** and verify the exported file opens cleanly.
- [ ] **Soft-Delete & Restore:** Move a project to Trash from `/projects`, verify it appears in Trash, and restore it back to Active.
- [ ] **Razorpay Test Mode & Webhook:** On `/pricing`, upgrade a plan using Razorpay Test Mode (`success@razorpay` UPI or test card), verify credits/quotas update immediately, and confirm the webhook logs `200 OK` in Razorpay Dashboard.
- [ ] **Admin RBAC (`/admin`):**
  - Sign in with a non-admin account → `/admin` redirects or returns `403`.
  - Sign in with an `ADMIN_EMAILS` account → `/admin` loads metrics, user management, and plan controls.
