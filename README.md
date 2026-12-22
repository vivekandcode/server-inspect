# Fetch Data

A Turborepo + pnpm monorepo with an **Express.js** backend proxy server and a **React + Vite** frontend for calling external APIs with Bearer tokens, API keys, Basic Auth, custom headers, and inspecting responses.

## Structure

```text
fetch-data/
├── apps/
│   ├── backend/      # Express + TypeScript API proxy server (port 3001)
│   └── frontend/     # React + Vite + TypeScript client UI (port 5173)
├── packages/
│   └── shared/       # Shared TypeScript types (@fetch-data/shared)
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Getting Started

1. Install dependencies:

```bash
pnpm install
```

2. (Optional) Copy environment templates:

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env
```

3. Start both backend and frontend in dev mode:

```bash
pnpm dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3002
- Health check: http://localhost:3002/api/health
- Proxy endpoint: `POST http://localhost:3001/api/proxy`

## Scripts

- `pnpm dev` — Run all apps in development mode with Turborepo
- `pnpm build` — Build shared package, backend, and frontend
- `pnpm typecheck` — Run TypeScript checks across the monorepo
- `pnpm clean` — Remove build outputs and `node_modules`

