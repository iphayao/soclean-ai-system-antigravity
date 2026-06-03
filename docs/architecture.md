# SoClean Architecture Design

This document details the architectural layout, data structures, and service integrations of the SoClean Agentic AI Content System.

---

## 🏗️ System Overview

The system is organized as a monorepo separated into backend API and frontend clients:

```mermaid
graph TD
    Client[Next.js Frontend] <--> API[FastAPI Backend]
    API <--> Postgres[(PostgreSQL DB)]
    API <--> Redis[(Redis Broker)]
    Worker[Celery Worker] <--> Redis
    Worker <--> Postgres
    Worker <--> LLM[OpenAI API]
    API --> Webhook[n8n Webhook]
```

### Key Components
1. **Frontend (`apps/web`)**: Next.js (React + TypeScript) styled with custom vanilla CSS glassmorphic aesthetics. Features dynamic dashboard stats, brand memory configuration, campaign generation polls, manual copy editor/approval, and analytics import.
2. **Backend API (`apps/api/app`)**: FastAPI REST service mapping database operations, campaign management, manual approval audit triggers, content exports, and analytics aggregates.
3. **Asynchronous Processing (`Celery + Redis`)**: Handles long-running content generation graph pipelines. FastAPI publishes jobs to Celery, which executes the LangGraph workflow nodes and notifies the client via polling states in Redis.
4. **Database (`PostgreSQL`)**: Central storage for configuration, prompt histories, AI content runs, approvals audit trails, and campaign analytics logs.

---

## 🗄️ Database Schema

The database uses PostgreSQL with the following core entities managed through SQLAlchemy:

```mermaid
erDiagram
    BRANDS {
        int id PK
        string name
        string tone_of_voice
        string target_audience
        string[] core_values
        text brand_guidelines
    }
    PRODUCTS {
        int id PK
        int brand_id FK
        string name
        text description
        string[] key_benefits
        string target_demographics
    }
    CAMPAIGNS {
        int id PK
        int brand_id FK
        string name
        text description
        string objective
        date start_date
        date end_date
        string status
    }
    CONTENT_ITEMS {
        int id PK
        int campaign_id FK
        string title
        text body_content
        string platform
        string status
        float[] embedding
    }
    APPROVALS {
        int id PK
        int content_item_id FK
        string status
        text reviewer_feedback
        string reviewed_by
        datetime reviewed_at
    }
    AGENT_RUNS {
        int id PK
        int campaign_id FK
        string status
    }
    AGENT_RUN_STEPS {
        int id PK
        int run_id FK
        string node_name
        string status
        text inputs
        text outputs
    }
    ANALYTICS_METRICS {
        int id PK
        int content_id FK
        string platform
        int views
        int likes
        int comments
        int shares
        int clicks
        int add_to_cart
        int orders
        float revenue
        float spend
        float roas
        date metric_date
        jsonb raw_data
    }

    BRANDS ||--o{ PRODUCTS : "owns"
    BRANDS ||--o{ CAMPAIGNS : "has"
    CAMPAIGNS ||--o{ CONTENT_ITEMS : "generates"
    CAMPAIGNS ||--o{ AGENT_RUNS : "logs"
    AGENT_RUNS ||--o{ AGENT_RUN_STEPS : "contains"
    CONTENT_ITEMS ||--o{ APPROVALS : "tracks"
    CONTENT_ITEMS ||--o{ ANALYTICS_METRICS : "collects"
```

---

## 📡 Asynchronous Job Execution Flow

To prevent API connection timeouts, content generation executes out-of-band:
1. **Request**: Next.js client posts `POST /api/campaigns/{id}/generate-content`.
2. **Response**: FastAPI creates a task trace in Redis, queues the task to Celery via Redis broker, and returns `{"job_id": "uuid", "status": "queued"}` immediately.
3. **Task Run**: The Celery worker picks up the job, marks status as `running`, runs the LangGraph AI workflows, updates the DB with content items and agent steps, and sets state to `completed`.
4. **Poll**: The Next.js client polls `GET /api/jobs/{job_id}` until the state transitions from `queued` ➔ `running` ➔ `completed`.
