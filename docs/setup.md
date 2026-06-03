# SoClean Setup Guide

This guide provides instructions to set up and run the SoClean Agentic AI Content System MVP either locally (with or without Docker) or as part of a development stack.

---

## 📋 Prerequisites

Ensure you have the following installed:
- **Docker** and **Docker Compose**
- **Node.js** v18 or newer (for running the frontend locally)
- **Python** v3.11 or newer (for running the backend locally)
- **OpenAI API Key** (for campaign planners, copywriters, and LLM reviewers)

---

## ⚙️ Environment Variables Config

Create a `.env` file in the root or copy from the templates in respective apps.

### Backend Config (`apps/api/.env`)
Create `apps/api/.env` with:
```ini
DATABASE_URL=postgresql://soclean_user:soclean_password@db:5432/soclean_db
REDIS_URL=redis://redis:6379/0
OPENAI_API_KEY=your-openai-api-key-here
N8N_WEBHOOK_URL=http://localhost:5678/webhook/soclean-export
N8N_WEBHOOK_SECRET=your-n8n-shared-secret-here
```

### Frontend Config (`apps/web/.env`)
Create `apps/web/.env` with:
```ini
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

---

## 🐳 Quickstart: Docker Compose (Recommended)

To start the entire system (Database, Redis, API, Worker, and Next.js Web UI) in one command:

```bash
# From the project root
docker compose up --build
```

### Ports Exposed
- **Web UI UI**: [http://localhost:3000](http://localhost:3000)
- **API Server Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Celery Broker (Redis)**: `localhost:6379`
- **Database (PostgreSQL)**: `localhost:5432`

---

## 🛠️ Local Development (Without Docker)

If you prefer to run services individually without Docker Compose containers:

### 1. PostgreSQL & Redis
Ensure Postgres and Redis services are running on your system with standard ports. Create database `soclean_db`.

### 2. Backend API Setup
```bash
cd apps/api

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install requirements
pip install -r requirements.txt

# Run database migrations / initialize tables
# (Tables are auto-created by SQLAlchemy on startup)

# Run API server
uvicorn app.main:app --reload --port 8000
```

### 3. Celery Worker Setup
Ensure Redis is running, activate virtual env, then launch the worker daemon:
```bash
cd apps/api
source venv/bin/activate
celery -A app.worker.celery_app worker --loglevel=info
```

### 4. Frontend Web UI Setup
```bash
cd apps/web

# Install npm dependencies
npm install

# Run the development server
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Verification & Tests

### Run Backend Pytest Suite
```bash
# inside docker container
docker compose exec api pytest

# or locally under apps/api
cd apps/api
python -m pytest
```

### Run Frontend TypeScript Compilation Check
```bash
# inside docker container
docker compose exec web npm run typecheck

# or locally under apps/web
cd apps/web
npm run typecheck
```
