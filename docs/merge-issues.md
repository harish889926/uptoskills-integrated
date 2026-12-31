# UpToSkills Repository Merge — Issue Log

Merged 31 December 2026 from:

- `kapildebbiswas97-creator/UpToSkills-Project` — branch `kapil/ui-improvements`, commit `b98edbd29e7392789cc4eaa78caae4fe2477c081`
- `HarshaP28/Uptoskills_Security_Part-` — branch `feature/chatbot-security`, commit `f0e53af1fac06df0c5622d56635edf8820e7e66a`

Structure: one monorepo, separate runtimes — `apps/web` (React/Vite + Node
core API), `services/security-gateway` (FastAPI), `packages/security-sdk`.

Status key: **Resolved** = fixed in this merge with evidence. **Partial** =
code/config prepared, deployment or owner input still required. **Blocked** =
needs a TL/owner decision; not claimed as done.

| # | Issue | Status | Evidence / remaining action |
|---|---|---|---|
| 1 | Both repos owned `/api/ai/status` and `/api/ai/chat`; Node route could bypass security gateway. | Resolved | FastAPI owns production `/api/ai/*`. Node legacy gateway gated by `ENABLE_NODE_AI_GATEWAY` / `enableAiGateway`, default off in production, returns `503 ai_gateway_moved`. New Node test covers disabled path. |
| 2 | Client-supplied RAG evidence vs server-verified chunks. | Partial | Frontend `aiProvider` and SDK no longer transmit authoritative evidence; gateway ignores/discards it. Remaining: seed/approve production KB chunks in security DB; local RAG remains labelled offline fallback. |
| 3 | Duplicated authentication (Node login vs gateway intern-code login/reset/sessions). | Partial | Node is main identity provider; gateway reuses `/api/auth/me`; frontend passes bearer token when available and SDK bootstraps CSRF/session before render. Remaining TL decision: keep or remove intern-code login as an additional gateway login. |
| 4 | Role mismatch; `team_lead` fell back to `user`, `candidate` unmapped. | Resolved | `candidate -> user`, `team_lead -> intern` in gateway auth; new pytest role-mapping tests. |
| 5 | Security defaults pointed to `uptoskill-ai-chatbot.vercel.app`, main app is `uptoskills-recreation.vercel.app`. | Partial | Defaults/examples updated to merged web origin; origins and `UPTOSKILLS_AUTH_ME_URL` are env-driven. Remaining: set real deployed origins in production env. |
| 6 | Local ports/CORS: web 3000, core 5000, gateway 8000; gateway allowed 5173 only. | Resolved | Development CORS includes `localhost:3000`/`127.0.0.1:3000`; Vite proxies `/api/ai` to gateway and other `/api` to core; Compose documents ports 8080/5000/8000. |
| 7 | Frontend CSP `connect-src` blocks separately hosted gateway/WSS. | Partial | Not widened with a wildcard because no production gateway origin is known. Remaining: add exact gateway HTTPS/WSS origins to `apps/web/vercel.json` CSP at deployment. |
| 8 | One API base URL for core and AI calls. | Resolved | Separate `VITE_API_BASE_URL` and `VITE_AI_GATEWAY_URL`; runtime config + Vite defines + SDK bootstrap in `main.tsx` before render. |
| 9 | SDK session/CSRF bootstrap race on first chat request. | Resolved | `main.tsx` awaits bootstrap; fetch guard ensures session before mutating AI calls and skips `/api/ai/session` to avoid recursion (stack-overflow found and fixed during testing). SDK tests pass. |
| 10 | Message/history limits differed (2000/4000/6000 chars; 6/10/20 turns). | Resolved | Contract aligned to 2,000 chars/message and last 10 turns across frontend, SDK guard/client, Node legacy gateway and FastAPI model/config defaults. |
| 11 | Env collisions: `DATABASE_URL`, Gemini model defaults. | Resolved | Compose uses service-scoped DB URLs (`core-db` vs `security-db`) and separate passwords; Gemini model pinned to `gemini-2.5-flash` in gateway/Compose. |
| 12 | Provider strategy: Node GLM-first vs gateway Gemini/OpenAI. | Blocked | Gateway currently Gemini primary / OpenAI optional / local fallback. TL must decide whether GLM/free-provider routing must be ported. |
| 13 | Separate PostgreSQL schemas + Redis requirement. | Resolved (local) | Compose runs `core-db`, `security-db` and `redis` separately. Production still needs managed Postgres/Redis provisioning. |
| 14 | Root file collisions (README, env, gitignore, docs, CI, lockfiles). | Resolved | Monorepo layout with root README/package.json/workspaces/.gitignore/.env.example/Compose/CI; team docs preserved under app/service folders. |
| 15 | Branch mismatch: `kapil/ui-improvements` vs README `master`; `feature/chatbot-security` vs CI `main`. | Partial | Merged exact default-branch heads listed above; new repo/CI target `main`. Remaining: owners confirm no newer work exists on other branches. |
| 16 | Duplicate `buildCommand` in `vercel.json`; all `/api/*` routed to Node function. | Partial | Duplicate key removed. Remaining deployment step: Vercel root directory `apps/web`, env vars, CSP gateway origin; AI calls go directly to gateway origin when `VITE_AI_GATEWAY_URL` is set. |
| 17 | Placeholder secrets/passwords and HTTP nginx in Compose. | Partial | Root Compose requires passwords/signing secret via `${VAR:?}` with no usable defaults; placeholders remain only in examples. Local Compose is staging-like HTTP; production requires HTTPS/TLS and real secrets. |
| 18 | Gateway conversations/documents/voice/KB/privacy have backend/SDK but no complete web UI. | Partial | Phase 1 integrates chat/status/session. Remaining phase 2: build UI or explicitly mark those features backend-only. |
| 19 | Split test suites (Vitest web/SDK, pytest, Ruff, Bandit, prompt eval). | Resolved | Root scripts + monorepo CI jobs for web/SDK and gateway. Local results recorded below. |
| 20 | No licence file in either source root. | Blocked | TL/owners must confirm licence/ownership before publishing publicly. |

## Local verification evidence

- `npm install` at root: passed, 183 packages added.
- `npm run build:sdk`: passed.
- `npm run test:sdk`: 1 file, 6 tests passed.
- `npm run typecheck`: SDK build + web TypeScript + server TypeScript passed.
- `npm run test:web`: 25 files, 201 tests passed.
- `VITE_API_BASE_URL=http://localhost:5000 VITE_AI_GATEWAY_URL=http://localhost:8000 npm run build`: passed.
- Python gateway: venv install passed. `pytest -q` with sanitized proxy env (`NO_PROXY=localhost,127.0.0.1`, proxy vars unset): **101 passed, 1 failed**. The single failure is `test_infra_deployment_and_e2e_verification_scripts`; its test and E2E script are byte-identical to the source repo, and the failing checks require live DNS-over-HTTPS MX lookup / pre-existing reset-token state, so it is pre-existing/environment-dependent, not merge-caused. With this environment's default `NO_PROXY` (bracketed IPv6 entries) httpx raises `InvalidURL`, causing 7 failures — also environmental.
- `ruff check app tests scripts`: passed. `bandit -r app -ll`: passed. Prompt-injection eval: 28/28 attacks blocked, 0/10 false positives.
- Bounded smoke tests: Node core API health OK and production `/api/ai/chat` returns `ai_gateway_moved`; FastAPI `/api/ai/health`, `/api/ai/status` and `/api/ai/session` OK locally.
- `npm audit` could not run: registry policy returned 403 for the audit endpoint in this environment.
- Docker Compose: Docker is not available in the merge environment, so `docker compose config` could not be run; YAML syntax was validated locally. Run `docker compose config` and `docker compose up --build` on a Docker machine before deployment.

## Remaining owner/TL decisions

1. Production domains/hosts for web, core API and security gateway; then set env vars and CSP exact origins.
2. Whether GLM must remain primary provider (port to gateway) or Gemini/OpenAI is accepted.
3. Whether intern-code login stays in addition to normal website login.
4. Licence/ownership for publishing the merged repo.
5. Phase-2 UI scope for documents/voice/KB/privacy, and production KB seeding.
