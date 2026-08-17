# SPARTAN Frontend (v0.1)

The SPARTAN dashboard — a React + Vite single-page app that talks to the
SPARTAN backend's `POST /api/scan` endpoint and renders the resulting
`AnalysisReport`.

## Stack

- React 19
- Vite 8
- ESLint (`react-hooks`, `react-refresh`)
- Plain CSS (no UI framework)
- Node `fetch` against the backend (no HTTP client library)

## Quick start

```bash
cd frontend
npm install
cp .env.example .env       # optional; defaults to http://localhost:3001
npm run dev                # starts Vite on http://localhost:5173
```

For demos on another machine, expose the dev server on the LAN:

```bash
npm run dev -- --host
```

## Scripts

| Script    | What it does                       |
| --------- | ---------------------------------- |
| `dev`     | Start the Vite dev server with HMR |
| `build`   | Production build into `dist/`      |
| `preview` | Preview the production build       |
| `lint`    | ESLint over `src/`                 |
| `test`    | `node --test src/**/*.test.js`     |

## Configuration

`VITE_API_BASE_URL` (optional, default `http://localhost:3001`) — base URL
of the SPARTAN backend. Set this in `frontend/.env` or via your shell.

## Scope

This frontend is a **local observation scan dashboard**. It does NOT
initiate any DNS, TCP, TLS, or Certificate Transparency lookups. The
backend performs only what the v0.1 scanner does — analyse caller-supplied
observations through the algorithm catalog.
