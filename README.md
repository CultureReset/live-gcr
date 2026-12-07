# live-gcr

**What it is:** the Gulf Coast Radar admin console and API from May 2026, combined in one Vercel deployable: an Express API (`server.js` + `routes/`) and about 100 static admin pages (`admin/`).
**What it does:**
- serves the GCR public API (businesses, events, specials, search, AI chat, booking, ads, leads)
- serves the business-owner dashboard API (profile, hours, menus, fleet, pricing, bookings, customers)
- handles account auth
- runs "update links": tokenised pages, sent by SMS, where an owner updates specials, menus and the daily catch, with AI image and website parsing

All of it runs against the GCR Supabase project.
**Status:** snapshot. It was built on 2026-05-13 and superseded by [`Admin-dashboard-main`](https://github.com/CultureReset/Admin-dashboard-main) (admin) and [`gcr-api-clean`](https://github.com/CultureReset/gcr-api-clean) (API). The only code change since May is the 2026-11-16 secret removal.

## Where it fits

Gulf Coast Radar is the A NEXT GENT public visitor guide, and CyberCheck is the business side. This repo is an earlier generation of both:
- the admin and owner dashboards
- the `/api/gcr/*` API that the launch pages, sales pages and the Trip Swipe app call. For example, `POST /api/gcr/lead-notify` is called by [`LAUNCH-GCR-CYBERCHECK`](https://github.com/CultureReset/LAUNCH-GCR-CYBERCHECK).

It talks to cloud providers directly (Twilio, Brevo, OpenAI, Anthropic, Gemini, xAI). It does not use the box's LiteLLM, Paperclip or ADB SMS path.

[`live-gcr-`](https://github.com/CultureReset/live-gcr-) is a later copy from the same day with Trip Swipe added.

## How it works

1. **`server.js`** is an Express app (CORS `*`, 10 MB JSON). It mounts these routers:
   - `/api/gcr` → `routes/gcr.js`
   - `/api/auth` → `routes/auth.js`
   - `/api/dashboard` → `routes/dashboard.js`
   - `/api/update` and `/update` → `routes/update-link.js`

   Plus `/api/health`. Locally it listens on `PORT` (default 3001). On Vercel it is exported as the handler (`vercel.json` routes `/api/*` to it).
2. **`gcr-db.js`** creates one Supabase client for the GCR project with the service-role key from the environment. `db.js` is a stub that returns the same client, so old CyberCheck imports still work.
3. **`middleware/auth.js`** (`authRequired`) accepts either an Express JWT signed with `JWT_SECRET` or a Supabase session JWT. It then looks up the `users` row (by `auth_id`, falling back to email) to set `req.siteId` and `req.role`.
4. **`routes/gcr.js`** (about 2,700 lines) is the public and visitor API:
   - listings: businesses, events, happy hours, specials, categories, featured, trending, nearby
   - search: `/search`, `/search-structured`, `/ask`, `/chat`, `/transcribe`, `/speak`
   - availability and booking: `/business/:id/availability`, `/business/:id/book`
   - entities and pages: `/entities`, `/entity/:slug`, `/reindex/:slug`, sales-page and category-page config
   - leads: `/lead-notify` (texts and emails the lead and the owner), `/nfc-card-lead`, `/claim`
   - menu themes, analytics and `/track`, settings
   - the menu editor, community photos
   - ads, with impression and click counts and admin CRUD
5. **`routes/dashboard.js`** (about 4,800 lines) holds the owner dashboard's CRUD for:
   - profile, hours, services, gallery, FAQs, social, team
   - menu items, categories and subcategories
   - events, domains
   - fleet and fleet items, time slots, pricing, add-ons, group rates
   - bookings, orders, customers
6. **`routes/auth.js`** handles signup, login, logout, refresh, session, verify, forgot and reset password, and create-profile, using bcrypt and JWT.
7. **`routes/update-link.js`** generates per-business tokens, texts the link (`/send-sms`) and serves `/:token/*`. Owners can then edit photos, specials, menu sections and items, drinks, happy hour, events and the daily catch. They can also scan a menu or specials board, or parse a website, with a vision model (`/setup/parse-image`, `/scan/*`).
8. **`routes/ai-provider.js`** is not a router. It is a provider switch for chat and vision across OpenAI, Anthropic, Gemini, xAI/Grok and Ollama, chosen by `AI_PROVIDER`, plus a Supabase storage upload helper.
9. **`utils/sms.js`** sends SMS through Twilio, or Brevo SMS if enabled. **`utils/email.js`** sends email through the Brevo HTTP API, with an optional owner SMS relay (`OWNER_RELAY_MODE`).
10. **`lib/entity-resolver.js`** and **`lib/menu-gcr.js`** map GCR entities and menus.
11. **`admin/`** is the static console. `index.html` is the shell. Pages include `businesses.html`, `admin-editor.html`, `card.html`, `automations.html`, `analytics.html`, `ai-chat.html`, the menu editors, `onboarding.html`, `qr-menu.html`, `reviews.html`, `directory.html` and `links-page.html`. `admin/js/` holds 55 feature scripts, `admin/components/` holds 16 embeddable app components (booking, events, happy hour, menus, artist schedule, and frames for alf.io, Castopod, Easy!Appointments, Frappe and Open Food Network), and `admin/css/` has the styles.

## What's inside

| Path | What it is |
| --- | --- |
| `server.js` | Express entry and router mounting. |
| `routes/` | `gcr.js`, `dashboard.js`, `auth.js`, `update-link.js`, `ai-provider.js` (see above). |
| `middleware/auth.js` | JWT / Supabase session auth. |
| `utils/` | `sms.js` (Twilio/Brevo), `email.js` (Brevo). |
| `lib/` | Entity and menu helpers. |
| `gcr-db.js`, `db.js` | Supabase client (the service role from env) and a compatibility stub. |
| `admin/` | About 100 files: admin pages, `js/` (55), `components/` (16), `css/` (8), `config.js`, `shared-data.js`. |
| `js/` | About 97 shared front-end modules for the business dashboard: bookings, calendar, customers, menus, page builder, payments, QR codes, reviews, SMS automations, voice notes, waivers, a module registry, and `modules/` for core and rental modules. |
| `css/` | Dashboard styles. |
| `config.js`, `shared-data.js` | Front-end multi-tenant config (business from `?user=` or session) and shared data. |
| `login.html` | Login page. |
| `public` | A git submodule pointer with no `.gitmodules` file, so the public site is not in this repo. |
| `vercel.json` | Vercel build: `server.js` on `@vercel/node`. `/` maps to `/public/index3.html`, and `/admin/*` and `/login` serve the static pages. |
| `package.json` | Express, Supabase, bcrypt, jsonwebtoken, multer, Twilio, Resend, OpenAI and Anthropic SDKs. |

## Run / deploy

```bash
npm install
npm run dev      # node --watch server.js, port 3001 (PORT)
npm start
```

Deployed on Vercel as configured in `vercel.json`. The Trip Swipe app in `live-gcr-` points at `https://live-gcr.vercel.app` by default.

Env var names read by the code:
- **Supabase:** `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
- **Auth:** `JWT_SECRET`, `GCR_ADMIN_SECRET`, `REINDEX_SECRET`, `EMBED_API_KEY`, `PLATFORM_ADMIN_EMAIL`
- **AI:** `AI_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_VISION_MODEL`, `ANTHROPIC_API_KEY`, `CLAUDE_API_KEY`, `ANTHROPIC_MODEL`, `ANTHROPIC_VISION_MODEL`, `GEMINI_API_KEY`, `GOOGLE_AI_KEY`, `GEMINI_MODEL`, `XAI_API_KEY`, `GROK_API_KEY`, `XAI_MODEL`, `XAI_VISION_MODEL`, `GROQ_API_KEY`, `OLLAMA_URL`, `OLLAMA_VISION_MODEL`
- **SMS and email:** `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`, `TWILIO_FROM_NUMBER`, `BREVO_API_KEY`, `BREVO_SMS_ENABLED`, `BREVO_SMS_SENDER`, `EMAIL_FROM`, `OWNER_PHONE`, `OWNER_RELAY_MODE`
- **Links:** `LINKS_BASE_URL`, `PUBLIC_SITE_BASE_URL`
- **Payments:** `STRIPE_SECRET_KEY`
- **Server:** `PORT`

Main Supabase tables used: `businesses`, `entity` (+ `entity_specials`, `entity_events`, `entity_photos`, `entity_hours`, `entity_tags`), `menu_items`/`menu_sections`, `drink_*`, `happy_hour_*`, `site_content`, `bookings`, `customers`, `users`, `update_links`, `fleet_*`, `rental_*`, `reviews`, `gcr_ads`, `coupons`, `waivers`, `ai_conversations`, `business_memories`.

## Last month

- 2026-11-11: two docs commits wrote the README.
- 2026-11-16: "Remove hardcoded secrets; read them from the environment". `gcr-db.js` now reads `SUPABASE_SERVICE_ROLE_KEY` from the environment instead of a committed key.
- Other remote branches: `claude/repo-code-analysis-y4n1k7` and `docs/product-readme`.

## Gaps and risks

- **Committed secrets in history:** the service-role key that was removed from `gcr-db.js` on 2026-11-16 is still in git history, and it is still committed in plain text in `live-gcr-/gcr-db.js` (current HEAD). Rotate that key.
- **Public keys at HEAD:** Supabase anon JWTs for the GCR project are committed in `admin/index.html`, `admin/onboarding.html`, `admin/js/supabase-client.js` and `js/supabase-client.js`. Anon keys are meant to be public, but safety then depends on RLS.
- **Hard-coded contact details:** the owner's phone number and email are hard-coded in the `/lead-notify` handler in `routes/gcr.js`. The GCR Supabase project URL is hard-coded in `gcr-db.js`.
- **The public site is missing.** `public` is a submodule pointer with no `.gitmodules`, so `/` (`/public/index3.html`) won't resolve from a fresh clone.
- **Open CORS.** CORS is `*` on every API route.
- **Superseded.** It is replaced by `Admin-dashboard-main` and `gcr-api-clean`, and `live-gcr-` is a near-duplicate.
- No tests.
