from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .routers import brands, products, campaigns, content_items, approvals, agent_runs, jobs, content, analytics
from .database import engine, Base

# Automatically create tables if they don't exist (fallback to SQL schema initialization)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for the SoClean Agentic AI Content System",
    version="1.0.0"
)

# CORS middleware configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production if needed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(brands.router)
app.include_router(products.router)
app.include_router(campaigns.router)
app.include_router(content_items.router)
app.include_router(approvals.router)
app.include_router(agent_runs.router)
app.include_router(jobs.router)
app.include_router(content.router)
app.include_router(analytics.router)

@app.get("/health", tags=["health"])
def health_check():
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME
    }
