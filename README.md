# UpToSkills Integrated

Merged monorepo created from:

- `kapildebbiswas97-creator/UpToSkills-Project` at `b98edbd29e7392789cc4eaa78caae4fe2477c081` (`kapil/ui-improvements`)
- `HarshaP28/Uptoskills_Security_Part-` at `f0e53af1fac06df0c5622d56635edf8820e7e66a` (`feature/chatbot-security`)

## Structure

```text
apps/web/                    React/Vite frontend + Node core API (auth/tasks/website APIs)
services/security-gateway/   FastAPI security gateway; owns production /api/ai/*
packages/security-sdk/       TypeScript SDK used by apps/web
docs/merge-issues.md         Issue log: resolved / partial / blocked items
docker-compose.yml           Local full stack with separate core/security DBs + Redis
```

## Architecture

- Browser → Node core API (`VITE_API_BASE_URL`) for `/api/auth/*`, tasks and website APIs.
- Browser → security SDK → FastAPI gateway (`VITE_AI_GATEWAY_URL`) for `/api/ai/*`.
- FastAPI verifies website identity through the core API `/api/auth/me` endpoint (`UPTOSKILLS_AUTH_ME_URL`).
- The legacy Node AI gateway is disabled in production unless `ENABLE_NODE_AI_GATEWAY=true` is set explicitly.
- Client-supplied RAG evidence is not transmitted as authoritative evidence; the gateway retrieves verified server-side chunks.
- Chat contract: last 10 turns, maximum 2,000 characters per message.

## Local development (without Docker)

```bash
npm install
npm run build:sdk
npm run dev:core-api      # terminal 1, port 5000
npm run dev:gateway       # terminal 2, port 8000; needs Python deps + Redis/Postgres or dev fallbacks
npm run dev:web           # terminal 3, port 3000
```

Set in `apps/web/.env` as needed:

```env
VITE_API_BASE_URL=http://localhost:5000
VITE_AI_GATEWAY_URL=http://localhost:8000
```

For the gateway, copy `services/security-gateway/.env.example` to
`services/security-gateway/.env` and set real secrets locally. Development
CORS includes `http://localhost:3000`.

## Docker Compose

```bash
cp .env.example .env
# Fill CORE_POSTGRES_PASSWORD, SECURITY_POSTGRES_PASSWORD and
# GATEWAY_SIGNING_SECRET (32+ random chars). Provider keys are optional;
# without them the gateway uses its local grounded fallback.
docker compose up --build
```

- Web: http://localhost:8080
- Core API: http://localhost:5000
- Security gateway: http://localhost:8000

Compose uses separate PostgreSQL databases for core and security data, plus
Redis for the gateway. It is a local/staging configuration: production must
use HTTPS origins, `APP_ENV=production`, `REQUIRE_HTTPS=true`, an HTTPS
`UPTOSKILLS_AUTH_ME_URL`, managed PostgreSQL/Redis and real secrets.

## Verification

```bash
npm install
npm run build:sdk
npm run test:sdk
npm run typecheck
npm run test:web
npm run build

cd services/security-gateway
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python -m pytest -v
.venv/bin/ruff check app tests scripts
.venv/bin/bandit -r app -ll
.venv/bin/python scripts/run_prompt_injection_eval.py --fail-below 1.0 --max-fpr 0.0
```

## Deployment notes

- If deploying `apps/web` on Vercel, set the Vercel root directory to
  `apps/web`, set `VITE_API_BASE_URL` and `VITE_AI_GATEWAY_URL`, and add the
  exact deployed gateway HTTPS/WSS origins to the CSP `connect-src` in
  `apps/web/vercel.json`. No safe production gateway origin is known yet, so
  the CSP is intentionally not widened with a wildcard.
- Provider policy is currently Gemini primary / OpenAI optional in the
  security gateway. Porting the Node project's GLM/free-provider routing is
  a follow-up decision for the TL.
- See `docs/merge-issues.md` for the full issue log and remaining decisions.
