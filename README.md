# Interview Bot

A local-first technical interview practice platform. Create a custom interview, run a
simulated live interview with an AI interviewer (text **and** optional voice), write &
execute code in an in-browser IDE, then get an AI-generated performance review.

Everything runs locally. No auth, no accounts, no deployment.

## Tech Stack

- **Frontend:** React + TypeScript + Vite, Tailwind CSS, React Router, React Query, Monaco Editor
- **Backend:** Node.js + Express + TypeScript
- **Database:** SQLite via Prisma ORM
- **AI:** OpenAI (text models + Realtime API for voice)
- **Monorepo:** npm workspaces + `concurrently`

```
apps/
  web/      # React frontend (http://localhost:5173)
  server/   # Express API     (http://localhost:3001)
packages/
  shared/   # Shared TypeScript types + Zod schemas (the API contract)
```

## Prerequisites

- Node.js 18+ (developed on Node 24)
- npm 9+

## Setup

```bash
# 1. Install all workspace dependencies
npm install

# 2. Configure environment
cp .env.example .env
# then edit .env and set OPENAI_API_KEY=sk-...
```

`.env` values:

| Variable                | Default         | Purpose                                  |
| ----------------------- | --------------- | ---------------------------------------- |
| `OPENAI_API_KEY`        | _(empty)_       | Your OpenAI API key                      |
| `OPENAI_TEXT_MODEL`     | `gpt-5`         | Model for interview generation + review  |
| `OPENAI_CHAT_MODEL`     | _(same as text)_ | Model for interviewer chat turns         |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime`  | Model for the voice (Realtime) interview |
| `OPENAI_REASONING_EFFORT` | `none`        | Reasoning effort for gpt-5.x (`none\|low\|medium\|high\|xhigh`) |
| `PORT`                  | `3001`          | Backend port                             |

> Without an `OPENAI_API_KEY`, the AI text endpoints fall back to deterministic mock
> responses so you can still click through the full flow offline. Voice requires a key.

## Database

The first `npm run dev` (or `npm run db:migrate`) creates the SQLite database and applies
migrations.

```bash
npm run db:migrate   # create/apply migrations + generate Prisma client
npm run db:generate  # regenerate Prisma client only
```

## Run

```bash
npm run dev
```

This starts both apps concurrently:

- Frontend: http://localhost:5173
- Backend:  http://localhost:3001

Open http://localhost:5173 in your browser.

## Usage Flow

1. **Create Interview** — fill in title, company, role, level, duration, a description,
   technical focus areas (tags), and PASS/FAIL evaluation categories, then **Generate
   Interview** (OpenAI builds a plan, coding challenge, follow-ups, and rubric).

   ### Saved Interview Types (save & repeat)

   On the Create Interview screen, use **Save as Type** to store the current form config
   (title, company, role, level, duration, description, focus areas, evaluation categories)
   as a reusable named template. Templates are persisted in SQLite (Prisma model
   `InterviewTemplate`) and listed in the **Saved Interview Types** panel:

   - **Load** — fills the form with the saved config so you can tweak it before generating.
   - **Start** — immediately generates a brand-new interview from the saved config (repeat).
   - **Delete** — removes the saved interview type.

2. **Interview Session** — chat with the AI interviewer (or start a voice interview),
   write JavaScript/TypeScript in the Monaco editor, and **Run** code to see stdout/stderr.
3. **Finish Interview** — submits the transcript + code and generates a detailed
   **Performance Review** (overall PASS/FAIL, per-category results, strengths, weaknesses,
   knowledge gaps, narrative summary, improvements, and a 30-day study plan).

## API

| Method | Route                          | Description                          |
| ------ | ------------------------------ | ------------------------------------ |
| POST   | `/api/interviews/create`       | Generate + store a new interview     |
| POST   | `/api/templates`               | Save current config as a named type  |
| GET    | `/api/templates`               | List saved interview types           |
| POST   | `/api/templates/:id/start`     | Generate interview from a saved type |
| DELETE | `/api/templates/:id`           | Delete a saved interview type        |
| GET    | `/api/interviews/:id`          | Fetch interview (+ latest session)   |
| POST   | `/api/interviews/:id/chat`     | Get the next interviewer message     |
| POST   | `/api/interviews/:id/finish`   | Generate review + store session      |
| POST   | `/api/code/run`                | Execute JS/TS code, return output    |
| POST   | `/api/realtime/session`        | Mint an ephemeral Realtime token     |
| GET    | `/api/health`                  | Health check                         |

## Customizing the AI prompts

All AI prompts live in one file: `apps/server/src/services/aiService.ts`.

| What to change | Location in `aiService.ts` |
| -------------- | -------------------------- |
| Interview plan + coding challenge generation | `GENERATE_INTERVIEW_SYSTEM` (const) |
| Final performance review | `REVIEW_SYSTEM` (const) |
| Interviewer chat persona during the session | Inline `system` template string inside `interviewerReply()` |
| Clarifications & assumptions (text + voice) | `INTERVIEWER_CLARIFICATION_GUIDE` (included in `INTERVIEWER_BEHAVIOR_GUIDE` for text chat) |
| Realtime voice interviewer instructions | `buildRealtimeInterviewerInstructions()` — wired in `apps/server/src/routes/realtime.ts` as `session.instructions` on the OpenAI `client_secrets` request |
| Deterministic offline responses (no API key) | `mockInterviewPlan`, `mockCodingChallenge`, `mockInterviewerReply`, and `mockReview` |

Text chat and realtime voice share the same interview context (`buildCompactInterviewContext`) and the same clarification/assumption conduct: answer requirement questions from context, state reasonable defaults when underspecified, and let candidates proceed with stated assumptions you can confirm or adjust.

The text model is set by `OPENAI_TEXT_MODEL` in `.env`. Use `OPENAI_CHAT_MODEL` for a
cheaper/faster model on high-frequency interviewer chat only (defaults to
`OPENAI_TEXT_MODEL`). OpenAI calls use a **90s** timeout (`OPENAI_TIMEOUT_MS` in
`aiService.ts`; the SDK client in `apps/server/src/openai/client.ts` is also configured
with `timeout: 90_000`). With a valid `OPENAI_API_KEY`, requests hit OpenAI for real and
errors are surfaced. With no key, the same endpoints return the mock functions above
instead.

## Token efficiency

The backend (`apps/server/src/services/aiService.ts`) minimizes OpenAI cost and latency:

- **Prompt caching** — Every `chat.completions.create` call sets `prompt_cache_key` (stable
  per work unit: `interview:gen`, `interview:{id}:chat`, `interview:{id}:review`) and
  `prompt_cache_retention: "24h"`. The interviewer uses a byte-stable system prefix
  (persona + compact interview context) with the rolling conversation appended after it so
  repeat turns can hit OpenAI’s automatic prefix cache (≥1024 tokens).
- **Trimmed chat context** — Interviewer turns omit full plan JSON, `starterCode`, and
  examples; the stable JSON context includes company/role/level, plan overview, phase
  names, follow-ups, and challenge title/prompt/constraints, plus a static in-system
  conduct guide so the cacheable prefix exceeds OpenAI’s 1024-token minimum.
  Only the last **16** messages are sent to the model
  (`MAX_HISTORY_MESSAGES`); the full transcript is still stored on finish.
- **Reasoning effort** — `OPENAI_REASONING_EFFORT` (default `none`) is passed on every
  completion call. Structured JSON and short interviewer replies do not need chain-of-thought;
  `none` eliminates reasoning-token cost and prevents empty completions when a reasoning
  model exhausts its token budget on internal reasoning (`finish_reason: "length"`).
- **Output caps** — Safety ceilings for `max_completion_tokens`: 1000 (chat), 5000
  (generate), 4000 (review). With `reasoning_effort: none`, actual usage stays well below
  these limits.
- **Truncation retry** — If a response is empty or truncated (`finish_reason: "length"`),
  `chatJson` / `chatText` retry once with `reasoning_effort: "none"` and a higher token cap
  (1.6×, max 8000) before surfacing an error.
- **Model tiering** — `OPENAI_CHAT_MODEL` for `interviewerReply`; `OPENAI_TEXT_MODEL` for
  generate/review.
- **Debug** — `AI_DEBUG=1` logs `completion.usage` (including
  `prompt_tokens_details.cached_tokens`) after each call.

## Scripts

| Command              | Description                                  |
| -------------------- | -------------------------------------------- |
| `npm run dev`        | Run frontend + backend together              |
| `npm run build`      | Build shared, server, and web                |
| `npm run typecheck`  | Typecheck all workspaces                     |
| `npm run db:migrate` | Apply Prisma migrations                      |

## Production Deployment (Vercel + Stripe)

Single Vercel project: Vite SPA from `apps/web/dist`, Express API as one serverless function (`apps/server/api/index.ts`). Configure via root `vercel.json`; do not call `app.listen()` on Vercel — the function exports the Express app.

### Checklist

1. **PostgreSQL** — Provision Vercel Postgres, Neon, or similar. Set **`DATABASE_URL`** (pooled, runtime) and **`DIRECT_URL`** (direct, migrations) in Vercel → Project → Environment Variables.
2. **Migrations** — From your machine (or CI) with prod URLs in env:  
   `npm run db:deploy -w @interview-bot/server`  
   (`prisma migrate deploy`).
3. **Environment variables** — Set all variables from [`.env.example`](.env.example) in Vercel. **Secrets** (mark sensitive): `OPENAI_API_KEY`, `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. **Non-secret** (still set in prod): `NODE_ENV=production`, `APP_URL`, `CORS_ORIGINS`, model/price IDs, `CODE_EXECUTION_PROVIDER`, `FREE_TIER_MONTHLY_INTERVIEWS`, optional OpenAI model overrides.
4. **Stripe products** — Create Pro monthly/yearly prices; copy IDs into **`STRIPE_PRICE_PRO_MONTHLY`** and **`STRIPE_PRICE_PRO_YEARLY`**.
5. **Stripe webhook** — Endpoint `https://<your-domain>/api/billing/webhook`. Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`. Copy signing secret → **`STRIPE_WEBHOOK_SECRET`**. Raw body verification is handled in Express (`express.raw` on that path); no Next.js-style `bodyParser: false` in `vercel.json`.
6. **URLs** — Set **`APP_URL`** and **`CORS_ORIGINS`** to your production domain (comma-separate preview origins if needed).
7. **Deploy** — Connect the Git repo in Vercel (root directory = repo root) or run `vercel` from the root after `vercel link`.

### Notes

- **Build**: Vercel runs `npm run build` (shared → server `tsc` → web Vite). The API function imports compiled `apps/server/dist/`.
- **Function duration**: `maxDuration` is 60s in `vercel.json` (OpenAI timeout is 90s locally — align plan limits; Hobby caps are lower than Pro).
- **SPA routing**: Non-`/api` paths rewrite to `/index.html` for React Router.
