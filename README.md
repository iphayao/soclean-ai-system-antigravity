# SoClean Agentic AI Content System

A Monorepo containing the architecture and codebase for the SoClean Agentic AI Content System (Phase 1 & Phase 2). The system is built with a FastAPI Python backend, a Next.js React frontend, PostgreSQL with pgvector, and Redis cache.

## Tech Stack
- **Monorepo Structure**
- **Frontend**: Next.js + React + TypeScript
- **Backend**: Python FastAPI
- **Database**: PostgreSQL with `pgvector`
- **Cache**: Redis
- **Containerization**: Docker Compose

---

## Directory Structure
```
soclean-ai-system-antigravity/
├── apps/
│   ├── api/             # Python FastAPI backend
│   │   ├── app/         # FastAPI source files
│   │   │   ├── routers/ # REST API endpoints
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── models.py
│   │   │   └── schemas.py
│   │   ├── tests/       # Unit & Integration tests (pytest)
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   └── web/             # Next.js web application
│       ├── src/app/     # Next.js App Router & Styles
│       ├── Dockerfile
│       ├── package.json
│       └── tsconfig.json
├── db/
│   └── init.sql         # Database schema, pgvector, and SoClean seed data
└── docker-compose.yml   # Multi-container orchestration
```

---

## Quick Start / Running Locally

To build and launch all containers, run:
```bash
docker compose up --build
```

This will stand up:
1. **Postgres Database** (`db`) on port `5432` with preloaded seed data.
2. **Redis Server** (`redis`) on port `6379`.
3. **FastAPI Backend** (`api`) on `http://localhost:8000`. You can visit Swagger UI docs at `http://localhost:8000/docs`.
4. **Next.js Web Frontend** (`web`) on `http://localhost:3000`.

---

## CRUD API Reference

All CRUD endpoints are prefixed with `/api` when called from the web frontend (via reverse proxy rewrites in `next.config.js`), or directly at `http://localhost:8000` on the backend:

- **Brands**: `GET/POST /brands/`, `GET/PUT/DELETE /brands/{id}`
- **Products**: `GET/POST /products/`, `GET/PUT/DELETE /products/{id}`
- **Campaigns**: `GET/POST /campaigns/`, `GET/PUT/DELETE /campaigns/{id}`
- **Content Items**: `GET/POST /content-items/`, `GET/PUT/DELETE /content-items/{id}`
- **Approvals**: `GET/POST /approvals/`, `GET /approvals/{id}` *(Note: Creating an approval automatically updates the corresponding Content Item status to Approved/Rejected)*

---

## Verification & Testing

### 1. Run Backend Tests
Run the pytest test suite inside the running API container:
```bash
docker compose exec api pytest
```

### 2. Run Frontend Type Checking
Verify Next.js TypeScript compilation matches type definitions:
```bash
docker compose exec web npm run typecheck
```
*(Or run `npm run typecheck` inside `apps/web` if node is installed locally)*
