# Baby Mystery – Crack the Code

Build a mobile-first baby reveal party game with Next.js App Router, React, TypeScript and Tailwind CSS. Keep the pastel pink, blue, cream and gold celebration theme accessible, including keyboard controls and reduced-motion support.

## Phase 1

- `/` welcomes guests, collects a team name and Team Pink or Team Blue, and starts a 25-minute round.
- `/play` offers four emoji questions, five scrambles, baby-object riddles, a 15-second picture memory challenge, and a final four-digit code puzzle. The first four puzzles award one digit each. The correct code opens the virtual chest and prompts guests to gather.
- Store one round per browser using local storage. Persist elapsed time by saving wall-clock deadlines. The clock keeps running across reloads.
- `/host` is a sample dashboard. Live data and parent authentication belong to a future phase.
- `/display` is a neutral TV screen. `/leaderboard` uses sample standings.
- The parents control the actual reveal in person. Never add the baby's actual gender, or any reveal secret, to source, local storage or public endpoints.
- Supabase integration and Vercel deployment are future work. Phase 1 runs locally.

Run `npm.cmd install`, `npm.cmd test`, `npm.cmd run build` and `npm.cmd run dev` from the repository on Windows. Use Node.js 24 or later for the test runner.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
