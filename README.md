# SPARTAN

SPARTAN v0.1 — a cryptographic-readiness and risk-analysis platform with a
local-observation scanner, a DSA-backed analysis engine, and a React
dashboard.

> **v0.1 scope:** the dashboard accepts structured cryptographic
> observations (no real network, DNS, TCP, TLS, or Certificate
> Transparency lookups). The analysis pipeline is fully end-to-end:
> `frontend → POST /api/scan → scanner → detector → DSA engine → AnalysisReport`.

## Layout

```
spartan/
├── backend/    Express API + DSA engine (catalog, detector, scanner, ranker)
├── frontend/   React + Vite dashboard
├── package.json    npm workspaces
├── .env.example    Root environment template
└── .nvmrc          Pinned Node version (20+)
```

## Requirements

- Node.js **v20.6+** (see `.nvmrc`) — `nvm use` to align
- npm v10+ (bundled with Node 20+)

## Demo on a fresh machine (copy-paste)

```bash
# from the repo root
nvm use                                       # or: node -v  # should be >= v20.6
npm install                                   # installs root + all workspace deps

# terminal 1: backend
cd backend && npm start
# backend reads PORT, NODE_ENV, CORS_ORIGINS from process.env.
# For local dev with a .env file, invoke Node explicitly:
#   cd backend && node --env-file=.env src/index.js

# terminal 2: frontend dev server
cd frontend && npm run dev

# open http://localhost:5173 → click "Start Scan" with the default observations
```

If you want to expose the dev server to a LAN:

```bash
cd frontend && npm run dev -- --host
```

## Scripts (root)

| Script           | What it does                      |
| ---------------- | --------------------------------- |
| `dev:backend`    | Run backend in dev mode (nodemon) |
| `dev:frontend`   | Run frontend dev server (Vite)    |
| `build:frontend` | Production build of the frontend  |
| `lint:frontend`  | Lint frontend                     |
| `format`         | Prettier write across the repo    |
| `format:check`   | Prettier check (CI-friendly)      |
| `clean`          | Remove all `node_modules`         |

## Scripts (backend workspace)

| Script          | What it does                                  |
| --------------- | --------------------------------------------- |
| `npm start`     | Production-style start with `--env-file=.env` |
| `npm run dev`   | Nodemon in watch mode                         |
| `npm test`      | Run `node --test` over `test/`                |
| `npm run smoke` | End-to-end probe of all endpoints             |

Per-workspace scripts are also available, e.g.
`npm --workspace frontend run build`.

## API endpoints

| Method | Path                                | Purpose                                                                 |
| ------ | ----------------------------------- | ----------------------------------------------------------------------- |
| GET    | `/api/health`                       | Liveness/readiness probe                                                |
| POST   | `/api/analyze`                      | Analyze pre-classified findings                                         |
| POST   | `/api/scan`                         | Local observation scan through detector and analysis engine             |
| GET    | `/api/catalog/algorithms`           | Full v0.1 algorithm catalog (optional `?q=` substring filter)           |
| GET    | `/api/catalog/algorithms/:name`     | Single catalog entry by canonical name (404 if unknown)                 |
| GET    | `/api/dsa/demo`                     | Deterministic walkthrough of DSA structures used by the analysis engine |
| GET    | `/api/inventory`                    | List registered cryptographic assets (seeded demo entries on boot)       |
| POST   | `/api/inventory`                    | Register a new asset (idempotent on target; 409 on duplicate target)    |

Errors are returned as `{ error, message }` JSON with appropriate HTTP
status. The dashboard never displays raw stack traces.

## Environment variables

| Var                 | Where    | Default                 |
| ------------------- | -------- | ----------------------- |
| `PORT`              | backend  | `3001`                  |
| `NODE_ENV`          | backend  | `development`           |
| `CORS_ORIGINS`      | backend  | `http://localhost:5173` |
| `VITE_API_BASE_URL` | frontend | `http://localhost:3001` |

Backend values are read from `process.env`. For local development, run
the backend directly with Node's built-in env-file flag (see the demo
section above). Frontend values are read by Vite at build time from
`import.meta.env.VITE_*`. Frontend uses its own `frontend/.env.example`.

## Deployment

The v0.1 deployment is split into two independent Render Web Services:

- **Backend** (`backend/src`) — Node/Express. Render's Start Command runs
  `npm start` from the backend directory. Set `PORT`, `NODE_ENV`, and
  `CORS_ORIGINS` (comma-separated list of allowed origins, or `*`) as
  environment variables in the Render dashboard. The health probe at
  `GET /api/health` returns 200 once the process is up.
- **Frontend** (`frontend/`) — React/Vite. Render's Build Command runs
  `npm install && npm run build` and the Start Command runs
  `npm run preview` against the produced `dist/`. **The build must have
  `VITE_API_BASE_URL` set to the deployed backend URL** (e.g.
  `https://<your-backend>.onrender.com`); this value is baked into the
  static bundle at build time, not at runtime.

Production URLs are configured in your Render dashboard and are not
pinned in this repository.

## License

MIT — see [LICENSE](./LICENSE).
