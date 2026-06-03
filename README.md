# SoClean Agentic AI Content System MVP

A high-performance monorepo containing the architecture and codebase for the SoClean Agentic AI Content System. The system features a **FastAPI Python backend**, a **Next.js React frontend** (TypeScript + Vanilla CSS glassmorphic design), a **Celery task queue with Redis**, and a **PostgreSQL database**. 

Autonomously plan campaigns, generate multi-platform copywriting (TikTok, Facebook, LINE) using custom LangGraph agent pipelines, execute deterministic regulatory checks, manually edit & approve drafts, export final copies to n8n workflows, and track campaign ROI.

---

## 📸 Screenshots & UI Previews

*(Screenshots placeholders — replace with live captured UI elements)*

- **Campaign Dashboard & Generation**: Displays campaign meta, background queue polling states, and the multi-agent execution step log.
  ![Campaign Dashboard Placeholder](/docs/screenshots/dashboard.png)
- **Manual Editor & Compliance Audit**: Displays generated copywriting, visual briefs, manual edit fields, and the regulatory risk score evaluation.
  ![Editor View Placeholder](/docs/screenshots/editor.png)
- **Performance Analytics Tracking**: Displays imported campaign ROI metrics, platforms CTR/Conversion distribution graphs, and date-by-date metrics tables.
  ![Analytics View Placeholder](/docs/screenshots/analytics.png)

---

## 🚀 Summary of Implemented Features

1. **Brand Memory & Product Profiles**: Create and store multi-dimensional brand identities, tone-of-voice directives, and product benefits with target audience demographics.
2. **LangGraph Campaign Generation Workflows**: 8-node agent workflow orchestrating campaign planning, audience profiling, copywriting generation, image briefs creation, compliance checks, and postgres saving.
3. **Deterministic Claims Audit Engine**: Scans generated copy for banned terms (`ไร้ฝุ่น 100%`, `ไม่ก่อภูมิแพ้`, `ฆ่าเชื้อโรค`, `ปลอดภัยที่สุด`, `medical grade`, `antibacterial`, `hypoallergenic`). Automatically suggests safe alternatives, calculates compliance penalty scores, and handles up to 2 rewrite retries if infractions are detected.
4. **Asynchronous Generation (Celery + Redis)**: Generation triggers queue background tasks immediately returning a job tracker ID to the frontend to avoid connection timeouts.
5. **Human Approval Gateway**: Enforces that content cannot be exported until a user manually sets the approval status to `Approved` in the audit logs.
6. **n8n Webhook Export Service**: Approved copies can be exported to an n8n webhook. Employs `X-N8N-Webhook-Secret` token verification signatures and updates statuses to `Exported`.
7. **Performance Analytics (CSV Import)**: Accepts custom multi-part CSV sheets, parses marketing logs, computes ROAS metrics, stores raw inputs as JSONB, and aggregates campaign total returns.

---

## 🛠️ How to Run Locally

For comprehensive documentation, see [setup.md](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docs/setup.md).

### Quickstart using Docker Compose (Recommended)
Launch the database, redis broker, fastapi, worker daemon, and frontend web client:

```bash
# Clone the repository
cd soclean-ai-system-antigravity

# Configure credentials
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# Build and launch all containers
docker compose up --build
```
- **Web UI UI**: [http://localhost:3000](http://localhost:3000)
- **API Server Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 🧪 How to Run Tests

Verify full compliance of routing, rule processing, and schema parsing across the stack:

### Run Backend Pytest Suite
```bash
# Execute within the active Docker API container
docker compose exec api pytest
```

### Run Frontend Type Checking
```bash
# Compile-check TypeScript type-definitions in the web client
docker compose exec web npm run typecheck
```

---

## 🩺 Troubleshooting Guide

### 1. `RuntimeError: Form data requires "python-multipart" to be installed.`
- **Cause**: FastAPI requires the `python-multipart` module to handle raw file uploads in `/analytics/import-csv`.
- **Solution**: Install it in your local env (`pip install python-multipart>=0.0.7`) or rebuild the containers (`docker compose build`). We have already added this package to the project's [requirements.txt](file:///Users/Phayao/Development/soclean-ai-system-antigravity/apps/api/requirements.txt).

### 2. `ConnectionError: Error connecting to localhost:6379`
- **Cause**: The API or Celery worker cannot find Redis.
- **Solution**: If running locally outside Docker, make sure Redis is started on your local system (`brew services start redis` on macOS or `sudo service redis-server start` on Linux). If running with Docker, ensure the `REDIS_URL` in `.env` is pointed to the service host name `redis://redis:6379/0`.

### 3. Port Conflicts (`3000`, `8000`, `5432`)
- **Cause**: Existing installations of Postgres, Next.js, or local servers are running on the required ports.
- **Solution**: Stop local services (`sudo pg_ctl stop` or check running node tasks using `killall -9 node`) or modify the ports mapping inside the [docker-compose.yml](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docker-compose.yml).

---

## 💡 Next Recommended Improvements

1. **Semantic Vector Search Deduplication**: Utilize the `pgvector` index on `CONTENT_ITEMS.embedding` to calculate similarity scores between new drafts and existing high-performing posts. Prevent generation of highly repetitive copy structures.
2. **Dynamic Reviewer Rule Configuration**: Move compliance claim rules (banned words list, penalty score weights) out of the codebase and store them inside a DB table. Enable content managers to update rules in the UI without redeploying backend servers.
3. **Webhook Resiliency Queue**: Integrate an queue buffer (like Celery task retries) for the n8n webhook publisher to automatically retry transmissions if the n8n server is temporarily unreachable.
4. **Platform Analytics Visualization**: Replace basic SVG dashboards with integrated React charts (e.g. Chart.js or Recharts) in `/performance` to display interactive CTR, spend progression, and campaign ROAS timelines.

---

## 📂 Detailed Documentation Links
- 📐 [Monorepo Architecture Design](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docs/architecture.md)
- 📡 [REST API Endpoints Specification](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docs/api.md)
- 🤖 [LangGraph Multi-Agent Workflows](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docs/agent-workflows.md)
- ⚙️ [Deployment & Setup Instructions](file:///Users/Phayao/Development/soclean-ai-system-antigravity/docs/setup.md)
