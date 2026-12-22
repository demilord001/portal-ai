# Portal: Project Notes

Read this file first at the start of every session. Update the Progress section at the end of every section you finish.

## What Portal is
A light, fast SaaS app with four purpose-built AI assistants (not a model picker). Users sign in, spend credits, and upgrade when they run out. Nigeria first, naira pricing, then dollars and euros.

Core problems it solves: people don't know how to get good AI results, they pay for many separate apps, and chatbots give text instead of finished work.

Brand text is "Portal" (not "Portal.ai"). Domain plan: a cheap .com.ng or .com, hosted on Vercel.

## The four assistants (all launch together)
- **Quill** (Writing): email, blog, caption, script, customer reply, translator, summarizer. Default style is plain English; Nigerian style is one option among several. Translates to Yoruba, Igbo and Hausa on request. No Pidgin anywhere in Portal.
- **Ledger** (Business): business plan, pitch deck, marketing strategist, resume, ad copy.
- **Lumen** (Images): picture creator, logo designer, photo editor.
- **Echo** (Audio and Video, free taste on Free, full access with Pro): voiceover, music, video creator, audio and video translator. Voiceover through ElevenLabs. Video clips are 10 to 20 seconds; Pro is capped at 60 seconds of video per month in total.

Each category has ONE chat interface that handles everything in it (not a chat per tool). Each assistant has its own unique, high-quality hidden system prompt (full prompts are written inside the build sections). Quick clarifying questions before big requests, streamed responses, progress state, and follow-up refinement.

## Plans and prices
| | Free | Starter | Pro |
|---|---|---|---|
| Naira | 0 | 2,500 a month | 10,000 a month |
| Dollar / Euro | 0 | $5 / 5 euro | $11 / 11 euro |
| Credits | 400 | 1,500 + 500 bonus | 10,500 + 700 bonus |
| Assistants | Quill, Ledger, Lumen | Quill, Ledger, Lumen | all four, including Echo |

Credit costs per task: text tools 20, business plan and pitch deck 40, picture, logo and photo editor 60, voiceover 80, music 150, video 500. Cost is shown before running. No credits are charged for failed generations. No top-up packs for now. Keep a credit ledger in the database: one row per credit change.

Feature split: Free has one saved brand profile, WhatsApp-ready results, quick refine buttons and a few voice requests a month. Starter adds unlimited voice input, PDF and Word files, guided templates, projects and a small content calendar (one week at a time). Pro adds Echo, the full-month content calendar, PowerPoint decks, launch kits, several brand profiles and priority generation. A currency toggle (naira, dollar, euro) comes later; naira is the main one.

## Tech stack
Next.js (must load fast), Clerk for sign-in, Neon Postgres for the database, separate file storage for generated images and audio, Paystack for naira payments, Brevo for email notifications, ElevenLabs for Echo's voice, Vercel for hosting. Choose the right model per task automatically; keep providers cheap but good; leave OpenAI out (too expensive).

## Design rules
Green and white, trustworthy, slick and professional (not fintech, not "AI-looking" colours, no beginner look). Skeleton loading screens on the dashboard. Light and dark toggle. Mobile responsive and light on data use. Sign out through Clerk's UserButton. Sidebar lists the assistants. Landing page hero: "Four unique assistants. One light, fast app." Top pill: "Ultimate access to next gen assistants."

## Differentiators to build in
Saved brand profile used by all four assistants; one-tap WhatsApp sharing; guided templates; launch kits; real file exports (PowerPoint, PDF, Word, social image sizes); projects (a folder per business); quick refine buttons; voice input; content calendar; assistants that work together and ask the user yes or no through notifications; nudges for unfinished work and a notification when a long job finishes; Quill Gmail inbox sync (drafted replies the user approves with one tap).

## Build order (one section at a time, in order)
- [x] 1. Design foundation
- [x] 2. Landing page
- [x] 3. Clerk sign-in
- [x] 4. Onboarding ("Meet your assistants" plus saved brand profile)
- [x] 5. Dashboard (sidebar, skeleton loading)
- [x] 6. Credits ledger, paywall and Paystack
- [x] 7. Logout and account
- [x] 8. Quill, Ledger and Lumen chats
- [ ] 9. Echo chat (Pro only)
- [ ] 10. Launch kits
- [ ] 11. File exports
- [ ] 12. Quill Gmail inbox sync (start Google verification early)
- [ ] 13. Assistants working together (yes/no notifications)
- [ ] 14. Notifications and nudges
- [ ] 15. Testing (10 to 15 real prompts per assistant), domain, currency toggle, launch

## Dates
Feature freeze: mid-January. After it, new ideas go to version two; only fixes, polish and testing continue. Launch: February 10.
Version two (a few weeks after launch): design and post templates, fix-my-writing, transcription and meeting notes, website or link-in-bio builder, PDF chat, social scheduling, invoice and receipt maker.

## Rules for any AI tool working on this repo
1. Read this file before doing anything.
2. Work on one section at a time, in order. Do not start the next section unprompted.
3. Do not change the decisions above. If something conflicts, ask first.
4. Commit to git after every finished section with a clear message.
5. Follow the existing code style and structure.
6. Use only real data in the UI. Show empty states, never fake numbers.

## Progress log
- 2026-12-04: Section 1 (Design foundation) verified complete with tokens, Logo, ThemeToggle, and flat UI components (`app/styleguide`).
- 2026-12-04: Section 2 (Landing page) built at `app/page.tsx` with sticky bar, interactive Quill.ai hero chat demo, mouse-only tilt, scroll reveals, SVG consolidation visual, naira pricing, native FAQ, SVG favicon, and OG image.
- 2026-12-13: Section 3 (Clerk sign-in) built with ClerkProvider redirects, Next.js 16 `proxy.ts` protection, light/dark themed `/sign-in` and `/sign-up` pages (`AuthShell`, skeleton fallback), and temporary protected `/onboarding` and `/app` placeholders.
- 2026-12-19: Section 4 (Onboarding) built with `/onboarding` (3-step flow: Meet your assistants, skippable Brand profile, All set), server-side `(app)` gate at `app/(app)/layout.tsx`, placeholder `/dashboard` (with `/app` redirecting to `/dashboard`), Zod validation (`lib/onboarding-schema.ts`), and `POST /api/onboarding`. Onboarding completion and selected assistants are stored in Clerk `publicMetadata` (`onboardingComplete`, `selectedAssistants`) and the brand profile in Clerk `privateMetadata.brandProfile` via `lib/profile.ts`. Section 6 should move this data from `lib/profile.ts` into the Neon Postgres database without changing the UI.
- 2026-12-20: Section 5 (Dashboard shell) built under `/app` with `lib/assistants.ts`, `lib/plans.ts` (Free 400/400 placeholder marked TODO for Section 6), responsive fixed sidebar + accessible mobile drawer (`components/dashboard/app-shell.tsx`), `/app` home with `?assistant=` highlight, starter prompt chips, and brand profile edit dialog (`POST /api/brand-profile`), `/app/quill`, `/app/ledger`, `/app/lumen` chat shells (`?prompt=`), `/app/echo` Pro locked preview, `/app/upgrade` placeholder, `/app` not-found, and `loading.tsx` skeletons on every route. `/dashboard` now redirects to `/app`.
- 2026-12-20: Section 6A (Database and credits ledger) built using the repo root structure (`config/credits.ts`, `lib/env.ts`, `lib/credits.ts`, `lib/user-sync.ts`, `db/schema/*.ts`, `db/index.ts`, `drizzle/0000_large_ultimatum.sql`). Tables: `users` (`id` uuid, `clerk_user_id` unique, `email`, `created_at`), `user_plans` (`user_id` PK FK cascade, `plan` enum `free|starter|pro`, `period_start`, `period_end`, `created_at`, `updated_at`), `credit_ledger` (`id` uuid, `user_id` FK cascade, `delta` int, `reason` enum `monthly_grant|promo_bonus|usage_charge|refund|purchase|adjustment`, `assistant`, `tool`, `reference_id`, `created_at`, partial unique index on `(user_id, reason, reference_id)` where `reference_id is not null`, index on `(user_id, created_at)`), `echo_taste` (`user_id` PK FK cascade, `voice_month`, `voice_used`, `video_used`), and `app_counters` (`key` PK, `value`). Credit rules live in `config/credits.ts` (Africa/Lagos billing month, lazy idempotent grants `grant:YYYY-MM` and `bonus:YYYY-MM`, tool costs, Echo free taste 2 voice/month up to 30s + 1 watermarked 5s video lifetime + global monthly cap). Atomic server functions in `lib/credits.ts` use Neon HTTP `sql.transaction` (`ReadCommitted`) with row locks (`FOR UPDATE`) so concurrent charges never overdraw. Added `GET /api/credits`, wired live credits/plan/Echo taste status with skeleton loading and error retry into the sidebar and `/app` home, and added 4 test scripts under `scripts/`. No secrets committed; live migration and test execution await `.env.local` `DATABASE_URL` from the new Neon project.
- 2026-12-20: Section 6B Part 1 (Plans page and payments switch) built. Added `PAYMENTS_ENABLED` (`"true" | "false"`, default `"false"`) and `isPaymentsEnabled()` to `lib/env.ts` (and name-only to `.env.example`). Added `config/plans.ts` (repo root, matching `config/credits.ts`; no `src/` dir) deriving prices and credit numbers from `config/credits.ts`, with secondary USD/EUR labels and billing FAQ items. Added `payments` and `webhook_events` tables plus `paid_plan` and `payment_status` enums in `db/schema/payments.ts` and `db/schema/enums.ts` (migration generated; not used by app code yet). Replaced `/app/upgrade` placeholder with the 3-card paywall (`components/dashboard/plans-view.tsx`) using live `useCredits()` data, skeleton loading, accessible FAQ accordion, disabled `"Paid plans open soon"` buttons when `PAYMENTS_ENABLED` is off, a sidebar `"Plans"` link, and a low-credits hint (<20%) in `CreditsStatusCard`. Parts 2 and 3 (checkout, verification, webhook, Paystack calls, payment tests) are not built yet.
- 2026-12-21: Section 6B Parts 2 and 3 (Paystack checkout, verification, webhook, and tests) built. Added `PAYSTACK_SECRET_KEY` + `NODE_ENV` live/test key guard (`lib/env.ts`, `instrumentation.ts`), server-only Paystack client (`lib/paystack.ts`), atomic `applySuccessfulPayment` using `drizzle-orm/neon-serverless` `Pool` interactive transactions (`lib/payments.ts`), `POST /api/billing/checkout` (rate-limited 5 per 10 min), `GET /api/billing/verify`, `/billing/callback` polling UI, payment history + lazy 30-day plan expiry (`lib/credits.ts`), `POST /api/paystack/webhook` with raw-body HMAC-SHA512 verification and `webhook_events` deduplication (`lib/paystack-webhook.ts`), and automated billing tests (`scripts/test-paystack-billing.ts`).
- 2026-12-21: Section 7 (Account page, sign-out, data controls and draft policies) built. Added `/app/account` (`app/app/account/page.tsx`, `loading.tsx`, `components/dashboard/account-view.tsx`, `AccountSkeleton`) with Profile, inline Brand profile editor, Plan and credits, Light/Dark/System Appearance, Data and privacy controls, and Clerk Sign out; linked from the sidebar and Clerk `UserButton` menu. Added `lib/account-db.ts` and `lib/account.ts`, `GET /api/account/export` (rate-limited to 5 requests/hour via hashed `app_counters` key), `POST /api/account/delete` (single-transaction DB cascade delete followed by Clerk user delete and `/?deleted=1` confirmation banner), public draft policy pages `/privacy` and `/terms` linked from the landing page footer and auth pages, and `scripts/test-account-controls.ts`.
- 2026-12-22: Section 8 (Quill, Ledger and Lumen chats — Stages 8A–8D) built.
  - **AI provider & models (`config/models.ts`, `lib/ai/generate.ts`)**: Google Gemini API via `@google/genai` (OpenAI excluded). Fast tier: `gemini-3.5-flash-lite` ($0.30/1M in, $2.50/1M out; free tier available) -> fallback `gemini-2.5-flash-lite` ($0.10/$0.40). Balanced tier: `gemini-3.8-flash` ($0.75/1M in, $3.75/1M out introductory through Dec 31, 2026; $1.50/$7.50 standard from Jan 1, 2027; free tier available) -> fallback `gemini-2.5-flash` ($0.30/$2.50). Strong tier: `gemini-3.1-pro-preview` ($2.00/1M in, $12.00/1M out <=200k; paid tier only) -> fallback `gemini-3.8-flash`. Image tier: `gemini-nano-banana-2.1` ($0.0336 per 1K image / $30 per 1M image tokens, $1.50/1M in; paid tier only) -> fallback `gemini-3.1-flash-image` ($0.067 per 1K image / $60 per 1M image tokens). Free-tier requests on Gemini are subject to AI Studio project RPM/TPM/RPD limits and Google may use free-tier content to improve its products; paid tier is not used for training.
  - **Environment variables**: `GEMINI_API_KEY` (server-only, Google Gemini API) and `BLOB_READ_WRITE_TOKEN` (server-only, Vercel Blob).
  - **Database tables (`db/schema/conversations.ts`, `drizzle/0002_legal_mandarin.sql`)**: `conversations`, `messages`, `assets` with indexed foreign keys and `(user_id, updated_at)`. Account deletion (`lib/account-db.ts`) cascades all three tables and deletes stored asset files.
  - **Caps & credits (`config/ai-limits.ts`, `lib/ai/limits.ts`)**: 30 requests/hour per user and 2,000 global daily cap in `app_counters` (returning `"Portal is busy right now, please try again soon"` and refunding). Credits are charged atomically via `chargeCredits` with a unique `referenceId` before generation and refunded via `refundCredits` on any failure, timeout, abort, content-filter block, or global cap hit.
  - **File storage (`lib/storage.ts`)**: Vercel Blob behind `StorageProvider` interface; Lumen converts generated images to optimised WebP + 480px WebP thumbnails via `sharp` and supports browser-side resize (~1536px) for photo edits up to 5 MB.
  - **Voice input (`components/chat/voice-input-button.tsx`, `config/plans.ts`)**: Browser-native `SpeechRecognition` (hidden if unsupported, no audio uploaded to Portal servers), available on all plans with no limit (`"Voice input"` under Free; removed `"A few voice requests a month"` and `"Unlimited voice input"`).
  - **Extras & smoke tests**: `scripts/grant-credits.ts`, updated `/privacy` draft naming Google Gemini API and Vercel Blob, `scripts/test-ai-smoke.ts`, `scripts/test-account-controls.ts`, and `scripts/smoke-assistants.ts`.

## Paystack billing flow & setup
- **Flow**: Authenticated user clicks Starter or Pro on `/app/upgrade` -> `POST /api/billing/checkout` validates `PAYMENTS_ENABLED="true"`, checks rate limit (5 attempts / 10 min), creates a `pending` row in `payments` (`pp_...`) with server-side NGN amount from `config/plans.ts`, and initializes Paystack (`POST /transaction/initialize`) with `callback_url = ${NEXT_PUBLIC_APP_URL}/billing/callback`. Browser redirects to Paystack hosted checkout. On return, `/billing/callback` polls `GET /api/billing/verify?reference=...` for up to ~10s; asynchronously, Paystack sends `charge.success` to `POST /api/paystack/webhook` (HMAC-SHA512 verified on raw body, deduplicated in `webhook_events`). Both call `applySuccessfulPayment(reference)` which atomically transitions `pending -> success`, sets `user_plans` for 30 days, and inserts `purchase` + `promo_bonus` rows in `credit_ledger`. When `period_end` passes, `getCreditsSummary` lazily resets the plan to `free` without removing existing credits.
- **Environment variables**:
  - `PAYSTACK_SECRET_KEY`: Server-only secret (`sk_test_...` outside production, `sk_live_...` in production; startup fails if mismatched).
  - `PAYMENTS_ENABLED`: `"true"` or `"false"` (default `"false"`).
  - `NEXT_PUBLIC_APP_URL`: Public app base URL used to build `/billing/callback` (e.g. `https://your-app.vercel.app` or `http://localhost:3000`).
- **Testing with Paystack TEST cards**: Set `PAYMENTS_ENABLED=true` and `PAYSTACK_SECRET_KEY=sk_test_...` in `.env.local`, start the app, open `/app/upgrade`, choose Starter or Pro, and complete checkout using Paystack's official test cards (e.g. Visa/Mastercard test cards in Paystack's test mode docs).
- **Testing the webhook locally**: Deploy a Vercel preview or expose localhost with a tunnel (e.g. `cloudflared tunnel --url http://localhost:3000`), then set `https://<your-host>/api/paystack/webhook` in the Paystack TEST dashboard under Settings -> API Keys & Webhooks.
- **Go-live checklist**:
  1. Switch to live `PAYSTACK_SECRET_KEY` (`sk_live_...`) in production hosting env vars.
  2. Set `NEXT_PUBLIC_APP_URL` to the production domain.
  3. Set the production webhook URL (`https://<domain>/api/paystack/webhook`) in the Paystack LIVE dashboard.
  4. Set `PAYMENTS_ENABLED="true"` in production env vars and redeploy.
  5. Test end-to-end with a small real naira payment and verify plan upgrade, credits, and payment history.

## Open items
- Sections 8 and 9 are assumed to be the assistant chats (not confirmed).
- Whether Quill's Gmail sync ships in version one or later (depends on Google's review time).
- Dollar and euro payment gateway for Portal (Paystack covers naira only).
- Where voice input, the content calendar and file exports land between version one and two.
