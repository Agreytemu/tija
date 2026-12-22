# TIJA

TIJA is a modular business management platform for small and medium businesses.

This repository implements the MVP foundation and all Day 1-7 workflows:

- `apps/web`: React + TypeScript + Vite workspace UI
- `apps/api`: Fastify REST API with JWT auth and role permissions
- `apps/api/prisma`: PostgreSQL database schema and migration
- `docs`: product and implementation documentation
- `opencode.json`: shadcn MCP server configuration

## What works

- Registration, login, business setup and team membership
- Products, categories, units, prices, stock and stock adjustments
- Sales with atomic stock reduction, payments, credit sales and debt tracking
- Suppliers, purchases and expense tracking
- Live dashboard with sales, expenses, profit, debt and low-stock alerts
- Tenant isolation via `businessId` and backend role permissions
- Unit and permission tests (`npm test`)
- Docker Compose for web, API and PostgreSQL

## Local setup

1. Install dependencies: `npm install`
2. The local-only `apps/api/.env.local` is ready and keeps your existing `apps/api/.env` untouched.
3. Start local PostgreSQL: `docker compose up -d postgres`
4. Apply migrations to the local database: `npm run migrate:local -w @tija/api`
5. Start all apps: `npm run dev`

The local template uses a persistent development-only JWT secret and 30-day login tokens. The API defaults to 15-minute tokens when `ACCESS_TOKEN_TTL` is not configured. Never use the example secret or a long token lifetime in production.
Local API configuration loads `.env.local` before `.env`. The `migrate:local` command refuses to run unless its database host is localhost.

Web: `http://localhost:5173`

API health: `http://localhost:3001/api/v1/health`

## Full stack with Docker

```sh
docker compose up --build
```

Web: `http://localhost:8080`

API: `http://localhost:3001`

## Commands

- `npm run dev` — start web and API together
- `npm run build` — type-check and build both apps
- `npm test` — run API unit tests
- `npm run lint` — type-check the web app

## shadcn MCP

The shadcn MCP server is configured in `opencode.json`. See `SHADCN_MCP.md` for registry details.
