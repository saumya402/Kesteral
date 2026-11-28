# Kestrel

Kestrel is a MERN workspace for turning company research into practical automation opportunities, a pilot proposal, human-reviewed presentation content, and a real editable PowerPoint file.

## What is included

- Cookie-based authentication with bcrypt password hashing, registration, login, logout, organization scoping, role middleware, Helmet, CORS, validation, and auth rate limiting.
- Analyst, Reviewer, and Admin roles. Public registration creates Analysts only; one account can hold multiple roles.
- Explicit company identity confirmation and a clearly labeled, credential-free demo research flow.
- Evidence labeling, ranked opportunities, AI-versus-ordinary-automation separation, idea editing, pilot roadmap, and transparent cost/benefit calculations.
- Versioned presentation outlines, comments, legal status transitions, optimistic concurrency checks, self-approval disclosure, immutable approval snapshots, and approval invalidation after an edit.
- Editable `.pptx` generation with PptxGenJS. The export endpoint rejects unapproved or stale versions and generates only from the approved snapshot.
- Organization-scoped report, idea, presentation, export, user administration, and audit data.
- Responsive React/Vite/Tailwind dashboard with loading, empty, error, status, and demo-mode states.

## Architecture

```text
client/                 React, React Router, Tailwind CSS
  src/App.jsx           dashboard pages and workflow UI
  src/api.js            credentialed API client
server/
  src/models.js         Mongoose schemas and indexes
  src/routes.js         validated API and authorization rules
  src/auth.js           HttpOnly cookie authentication and roles
  src/demo.js           explicitly simulated research and outline data
  src/ppt.js            approved-snapshot PowerPoint generator
  src/calc.js           testable calculator
  test/                 Node test runner tests
```

## Run locally

Prerequisites: Node.js 20+, npm, and MongoDB 7+.

```bash
cp .env.example .env
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5000`.

If MongoDB is installed manually on macOS and is not registered as a service, start it in a separate terminal first:

```bash
mkdir -p .data/mongodb .data/logs
/usr/local/mongodb/bin/mongod --dbpath "$PWD/.data/mongodb" --bind_ip 127.0.0.1 --port 27017
```

Keep that terminal open, then run `npm run dev` from a second terminal. Verify the API with `curl http://localhost:5000/api/health`.

For a production frontend build:

```bash
npm run build
npm start
```

In production, serve `client/dist` through a reverse proxy, use HTTPS, set the exact `CLIENT_URL`, use a strong random `SESSION_SECRET`, and keep the export directory on persistent private storage.

## Environment

Copy `.env.example` to `.env` for the shared application settings. Put server-side AI credentials in `server/.env`; that file is loaded first and is ignored by Git. The root `.env` remains a fallback for non-secret local settings.

- `AI_PROVIDER=airouter`
- `AIROUTER_API_KEY`
- `AIROUTER_BASE_URL=https://api.airouter.in/v1`
- `AIROUTER_MODEL=paperinstruments/ultramarine-1-flash`

Keys belong only on the server. The UI intentionally has no secret editor.

## Initial admin

There are no default credentials. Create or update an admin explicitly:

```bash
npm run seed -- --email=admin@example.com --password=a-long-unique-password --org="Acme Advisory"
```

This account receives Admin, Analyst, and Reviewer roles. Admins can assign roles to organization members from the Admin page.

## Demo workflow

Leave `DEMO_MODE=true`, register an account, then:

1. Create research and confirm the company identity.
2. Review the clearly marked simulated brief and select an opportunity.
3. Edit and save the idea; create a presentation outline.
4. Submit the version for review.
5. A Reviewer requests changes or approves the exact version.
6. After approval, a Reviewer generates and downloads the editable PPTX.

## Upgraded end-to-end workflow

1. Create a company report, confirm the identity, and run research. Public pages and pasted company information remain separately labeled.
2. In the report, generate discovery questions, record only known answers, save them, and explicitly click **Refine opportunities**. Saved answers mark older opportunities as needing refresh; nothing regenerates silently.
3. Filter opportunities by department or effort, open **See it in action**, and select a candidate. Examples are illustrative and are not presented as company facts.
4. In the opportunity workspace, edit and save the brief. Click **Generate strategy** for the build/buy/hybrid comparison, measurable pilot plan, readiness checklist, and meeting brief.
5. Confirm readiness items individually. Use **Generate pitch** for executive summary, elevator pitch, pilot proposal, and outreach email.
6. Choose audience, slide count, theme, and aspect ratio before clicking **Open slide builder**.
7. In the three-panel builder, edit layouts and content, reorder or duplicate slides, set fonts/colors, preview, and save. Each save creates a new version and invalidates any prior approval.
8. Submit the current version, approve it with a Reviewer/Admin account, click **Generate PPTX**, then download. Browser print provides the PDF/print path and prints one slide per page.

The slide generator was already capable of creating a basic PPTX; the main failure was workflow-level: fixed outline settings, no real builder, limited themes/layouts, approval friction, and weak export-state handling. Export now uses the immutable approved snapshot, blocks duplicate generation, sets the Office MIME type, validates file size, and produces native editable text and shapes.

To demo the full flow with one account, an admin may assign that account the Reviewer role. Self-approval is visibly recorded.

## Review invariants

Only `draft → pending_review`, `changes_requested → pending_review`, `pending_review → changes_requested`, and `pending_review → approved` are accepted. Submission and approval require the current version. Editing creates a new version, returns the draft to `draft`, and clears approval. Export requires an approval whose version equals the current version and uses the saved approval snapshot; it never asks AI to rewrite approved content.

## Tests

```bash
npm test
npm run build
```

The unit suite covers calculations, AIRouter Chat Completions validation and retry behavior, website research, crawler restrictions, and pasted-source labels. Authorization and review rules are directly enforced in route queries and transitions; a fuller integration suite should use an isolated MongoDB instance in CI.

## AIRouter generation

AIRouter is the only active AI provider. Kestrel safely collects evidence from the confirmed official website and/or user-pasted company information before AIRouter generates company analysis, automation opportunities, discovery questions, solution strategy artifacts, pitches, proposals, and presentation outlines. AIRouter is not treated as a web-research source.

Create an AIRouter key and add credits, then set `server/.env`:

```env
AI_PROVIDER=airouter
AIROUTER_API_KEY=your-real-airouter-key
AIROUTER_BASE_URL=https://api.airouter.in/v1
AIROUTER_MODEL=paperinstruments/ultramarine-1-flash
```

From the project root, restart with `npm run dev`. To run the processes separately, use `npm run dev --prefix server` and `npm run dev --prefix client` in separate terminals.

The integration uses AIRouter's documented OpenAI-compatible `POST /v1/chat/completions` endpoint through the official OpenAI JavaScript SDK. It does not use the Responses API. The configured `paperinstruments/ultramarine-1-flash` ID is present in AIRouter's live catalog and advertises structured-output support. Requests use JSON Schema output and are additionally validated with Zod before saving.

Output budgets are configured per stage with the `AIROUTER_OUTPUT_BUDGET_*` variables shown in `.env.example`. Every active AI operation now uses an 8,000-token output ceiling. This is a maximum, not a requirement to consume 8,000 tokens and not an account-credit limit. Evidence-only prompts and backend schemas still require every defined field while keeping unknown facts empty instead of inventing them. Company overview, each of three opportunity summaries, selected-opportunity detail, competitor comparison groups, pitch, presentation structure, and three-slide content batches run as separate validated stages. Completed stages are saved immediately; truncated output is never saved as complete.

Presentation creation never generates a missing pitch implicitly. Save the pitch first, then create the presentation. The structure is saved before slide-content batches, so retrying resumes missing batches without repeating research or completed slides.

Errors distinguish missing configuration, invalid keys, insufficient credits, unavailable models, invalid parameters, rate limits, timeouts, outages, empty output, truncation, invalid JSON, and schema failures. Only short `rate_limit_error` responses with a known `Retry-After` receive one bounded retry. The SDK's own retries are disabled, and the application never changes models or providers automatically.

Research and generation remain separate:

- `RESEARCH_PROVIDER=website`: collect public official-site pages plus optional pasted evidence.
- `RESEARCH_PROVIDER=none`: use only explicitly pasted company information.
- `AI_PROVIDER=airouter`: the only enabled text-generation provider.

User-pasted information is stored as a `user_provided` source and is never promoted to an independently verified fact. Team-only working notes remain separate and are not sent as research evidence.

Live company-research controls are server-side and configurable: `RESEARCH_RUNS_PER_USER_PER_DAY=10`, `RESEARCH_RUNS_PER_USER_PER_HOUR=5`, `RESEARCH_MAX_CONCURRENT_PER_USER=1`, `RESEARCH_MAX_CONCURRENT_GLOBAL=3`, `RESEARCH_CACHE_TTL_HOURS=24`, and `RESEARCH_ADMIN_MULTIPLIER=3`. Only successfully completed live runs consume the internal allowance. Recent research is reused only within the same user account and only when the normalized company identity and website domain match; choosing **Run fresh research** bypasses that cache.

## Known limitations

- Server-rendered PDF export is not implemented. Use the browser's Print → Save as PDF workflow.
- PowerPoint preview is a content preview rather than a pixel-exact Office renderer. Submission rejects obvious content overflow, but final typography can vary with installed fonts.
- Export generation is synchronous with persistent metadata. For multi-instance production deployment, move it to a durable queue and object storage.
- Database-backed API integration tests remain to be added.
- Currency display defaults to USD in the browser; calculations themselves are currency-agnostic.

## Presentation AI and standalone decks

Presentation work can use a separate OpenAI-compatible provider without changing the research AI. Configure these optional server-only values; when they are blank, Settings clearly reports **Using default AI** and presentation calls use the existing AIRouter credentials:

```env
PRESENTATION_AI_PROVIDER=
PRESENTATION_AI_API_KEY=
PRESENTATION_AI_MODEL=
PRESENTATION_AI_BASE_URL=
PRESENTATION_REASONING_ALLOWANCE=3000
PRESENTATION_REASONING_EFFORT=low
```

Presentation stage limits are visible-output targets. `PRESENTATION_REASONING_ALLOWANCE` is added to each provider request because some AIRouter models count hidden reasoning inside completion tokens. Reasoning remains part of the per-deck `PRESENTATION_MAX_TOTAL_TOKENS` guard. `PRESENTATION_REASONING_EFFORT` is only sent when the configured provider and model explicitly support that parameter.

Use **Presentations → Create deck** for either a saved research report/idea or a standalone brief. The flow proposes three editable deck concepts, then runs a storyliner pass and a separate designer pass. Research decks flag numbers, dates, and URLs not found in saved material. Standalone slides are labeled `ai_generated`, contain no fabricated citations, and mark generated charts as illustrative or estimates unless their values came from the user's brief.

Both modes use the existing draft, version, review, approval, and approved-snapshot export rules. A supplied logo is copied into the version snapshot before approval.

## Gmail outreach

The outreach tab supports Gmail compose, the default mail application, clipboard copy, and downloading an approved PPTX for manual attachment. Gmail compose links cannot add attachments; long messages are copied in full while Gmail opens with shortened text.

Direct Gmail API sending is disabled by default:

```env
ENABLE_GMAIL_API=false
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:5000/api/email/google/callback
```

When enabled, OAuth requests only `gmail.send`, uses state and PKCE, encrypts refresh tokens server-side, rate-limits sends, and audits recipient, subject, time, and approved presentation version without storing the message body. Public applications may require Google verification; Google OAuth test mode is sufficient for controlled demos.

## Deployment notes

Use HTTPS, a managed MongoDB deployment with backups, a long random session secret, a strict CORS origin, private persistent export storage, centralized safe logs, a malware-scanning upload pipeline if uploads are added, and a durable job queue. Do not expose `server/exports` as a public static folder; downloads must continue through the authorized endpoint.
