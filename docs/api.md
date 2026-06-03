# SoClean API Specification

The SoClean backend is built using FastAPI. Intersecting models, parameters, and query targets are documented below. The interactive Swagger UI docs are served at `http://localhost:8000/docs` when running.

---

## 📂 Endpoints List

### 🏢 Brands
- **`GET /api/brands/`**: List all registered brands.
- **`POST /api/brands/`**: Create a new brand profile.
  - **Body**:
    ```json
    {
      "name": "SoClean Tissue",
      "tone_of_voice": "Friendly, Eco-conscious, informative",
      "target_audience": "Families, sensitive skin users, office workers",
      "core_values": ["Natural cleanliness", "Premium softness", "Dust-free safety"],
      "brand_guidelines": "Always emphasize natural purity. Never use medical jargon."
    }
    ```
- **`GET /api/brands/{id}`**: Fetch details of a specific brand.

---

### 📦 Products
- **`GET /api/products/`**: List all products.
- **`POST /api/products/`**: Register a new product model under a brand.
  - **Body**:
    ```json
    {
      "brand_id": 1,
      "name": "SoClean Premium Tissue Box",
      "description": "Double layer, 180 sheets, ultra soft and lint-free.",
      "key_benefits": ["Gentle on skin", "Strong when wet", "Made of 100% pure pulp"],
      "target_demographics": "Households, schools, medical lobbies"
    }
    ```

---

### 📣 Campaigns & Copy Generation
- **`GET /api/campaigns/`**: List campaigns.
- **`POST /api/campaigns/`**: Launch a campaign brief.
- **`POST /api/campaigns/{campaign_id}/generate-content`**: Start asynchronous AI agent generation.
  - **Status Code**: `202 Accepted`
  - **Response**:
    ```json
    {
      "status": "queued",
      "job_id": "a90df123-b1d2-43fa-a690-ca12f00a9abc"
    }
    ```

---

### ⏳ Background Jobs
- **`GET /api/jobs/{job_id}`**: Query status of a background generation task.
  - **Response**:
    ```json
    {
      "job_id": "a90df123-b1d2-43fa-a690-ca12f00a9abc",
      "status": "queued | running | completed | failed",
      "error": "Error trace if failed, null otherwise"
    }
    ```

---

### 📝 Content Items & Approvals
- **`GET /api/content-items/`**: List generated content items.
- **`PUT /api/content-items/{id}`**: Update content title, body text, or platform.
- **`POST /api/approvals/`**: Record a manual audit/approval decision.
  - **Body**:
    ```json
    {
      "content_item_id": 1,
      "status": "Approved | Rejected",
      "reviewer_feedback": "Approved. The tone is clean and engaging.",
      "reviewed_by": "John Doe"
    }
    ```
  - **Effect**: This transitions the related content item status to `Approved` or `Rejected` accordingly.

---

### 📤 n8n Exports
- **`POST /api/content/{content_id}/export`**: Export approved content to the configured n8n webhook.
  - **Authentication**: Header `X-N8N-Webhook-Secret` populated from environment values.
  - **Constraint**: Return `400 Bad Request` if content status is not `Approved`.
  - **Success**: Returns `200 OK` and sets status to `Exported`.

---

### 📊 Analytics
- **`POST /api/analytics/import-csv`**: Accept CSV uploads containing platform performance logs.
  - **Content-Type**: `multipart/form-data`
  - **CSV Row format**:
    ```csv
    content_id,platform,views,likes,comments,shares,clicks,add_to_cart,orders,revenue,spend,metric_date
    1,TikTok,25000,1050,45,12,1850,220,105,4200.00,1000.00,2026-06-05
    ```
  - **Effect**: Calculates ROAS (`revenue / spend`) and stores logs in postgres.
- **`GET /api/analytics/campaigns/{campaign_id}`**: Retrieves cumulative campaign-level aggregates (Impressions, Clicks, Spend, Revenue, ROAS) and date-by-date lists.
