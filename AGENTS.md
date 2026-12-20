# Portal: guide for coding agents

Read this file before changing anything. Follow it exactly.

## What Portal is
A web app with four AI assistants, paid in naira, built for Nigerian users first.
- Quill.ai: writing (emails, blogs, captions, scripts, customer replies, translation, summaries)
- Ledger.ai: business (business plans, pitch decks, marketing, resumes, ad copy)
- Lumen.ai: images (pictures, logos, photo edits)
- Echo.ai: voice, music and video (Pro plan)

Each assistant has one chat. Users spend credits. Plans: Free (400 credits a month), Starter (NGN 2,500), Pro (NGN 10,000).
The product name is "Portal". Never write "Portal.ai".

## Stack
Next.js (App Router, TypeScript), Tailwind CSS, Clerk (auth), Neon Postgres (database), Paystack (payments), ElevenLabs (voice), Brevo (email), Vercel (hosting). Use only what the current section needs. Do not add libraries without a clear reason.

## Build status (update after every section)
Done: 1 design foundation, 2 landing page, 3 Clerk sign-in, 4 onboarding, 5 dashboard (sidebar, skeleton loading)
Next: 6 credits ledger, paywall and Paystack

Full plan:
1 design foundation, 2 landing page, 3 Clerk sign-in, 4 onboarding, 5 dashboard (sidebar, skeleton loading), 6 credits ledger, paywall and Paystack, 7 logout and account, 8 Quill, Ledger and Lumen chats, 9 Echo chat (Pro only), 10 launch kits, 11 file exports, 12 Quill Gmail sync, 13 assistants working together, 14 notifications and nudges, 15 testing and launch.

## Design rules
- Look: sleek, calm, trustworthy, professional. Green and white. Not a typical "AI" site.
- No gradients, glow, neon, purple or violet, glassmorphism, emojis in the UI, or cartoon icons.
- Flat surfaces, 1px borders, little or no shadow, small radii (12px controls, 16px cards).
- Icons: lucide-react only.
- Font: Inter through next/font.
- Colors come from the CSS variable tokens in src/app/globals.css (bg, surface, ink, muted, line, green, tint, navy). Never hard-code colors. Light and dark mode must both look polished.
- Reuse the components in src/components/ui and src/components/brand. Do not change tokens or recreate components.
- Loading states use Skeleton components that match the final layout. Never a blank page or a lone spinner.
- Motion is quick and tasteful, and must respect prefers-reduced-motion.

## Copy rules
Plain, short, human. No em dashes. No catchy slogans.

## Engineering rules
- Mobile first. Everything must work at 360px width.
- Light on data and fast: server components by default, small client components only where needed, no large images.
- Respect safe-area insets on phones.
- Keyboard focus must be visible on every control.
- Never print, log or commit secrets. Keys live in .env.local, which stays in .gitignore.
- Charging credits: reserve first, confirm on success, refund on failure. Failed runs cost the user nothing. Show the cost before running.

## How to work
- Do only what the current section prompt asks. No extra features.
- Run `npm run build` before finishing. Fix all errors and lint warnings.
- At the end, summarize the files you created or changed and any decisions you made.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
