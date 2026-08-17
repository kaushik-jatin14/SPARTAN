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
  - `v20.6+` is required so the backend can use `node --env-file=.env`
- npm v10+ (bundled with Node 20+)

## Demo on a fresh machine (copy-paste)

```bash
# from the repo root
nvm use                                       # or: node -v  # should be >= v20.6
npm install                                   # installs root + all workspace deps
cp .env.example .env                          # then edit values

# terminal 1: backend (loads .env via --env-file)
cd backend && npm start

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

| Method | Path           | Purpose                                 |
| ------ | -------------- | --------------------------------------- |
| GET    | `/api/health`  | Liveness probe                          |
| POST   | `/api/analyze` | Analyze pre-classified findings         |
| POST   | `/api/scan`    | Local observation scan through detector |

Errors are returned as `{ error, message }` JSON with appropriate HTTP
status. The dashboard never displays raw stack traces.

## Environment variables

| Var                 | Where    | Default                 |
| ------------------- | -------- | ----------------------- |
| `PORT`              | backend  | `3001`                  |
| `NODE_ENV`          | backend  | `development`           |
| `CORS_ORIGINS`      | backend  | `http://localhost:5173` |
| `VITE_API_BASE_URL` | frontend | `http://localhost:3001` |

Copy the root `.env.example` to `.env` (gitignored). Frontend uses its own
`frontend/.env.example`.

## License

MIT — see [LICENSE](./LICENSE).
