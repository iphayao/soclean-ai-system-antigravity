import json
import redis
from celery import Celery
from sqlalchemy.orm import Session

from .config import settings
from .database import SessionLocal
from . import models
from .agent import agent_graph

celery_app = Celery("tasks", broker=settings.REDIS_URL, backend=settings.REDIS_URL)

# Basic Celery Config
celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Asia/Bangkok",
    enable_utc=True,
)

# Connect to Redis
redis_client = redis.from_url(settings.REDIS_URL)

@celery_app.task(name="app.worker.generate_content_task")
def generate_content_task(campaign_id: int, job_id: str):
    job_key = f"job:{job_id}"
    
    # 1. Update status to running
    redis_client.set(job_key, json.dumps({
        "status": "running",
        "campaign_id": campaign_id
    }))
    
    db: Session = SessionLocal()
    db_run = None
    try:
        # 2. Initialize AgentRun database record
        db_run = models.AgentRun(campaign_id=campaign_id, status="Running")
        db.add(db_run)
        db.commit()
        db.refresh(db_run)
        
        # 3. Setup LangGraph state
        initial_state = {
            "campaign_id": campaign_id,
            "brand_memory": {},
            "customer_insights": "",
            "content_strategy": "",
            "campaign_plan": "",
            "content_drafts": [],
            "visual_briefs": [],
            "review_passed": False,
            "review_feedback": "",
            "retry_count": 0,
            "run_id": db_run.id
        }
        
        config = {"configurable": {"db": db}}
        
        # 4. Invoke LangGraph workflow
        agent_graph.invoke(initial_state, config=config)
        
        # 5. Mark run as completed
        db_run.status = "Completed"
        db.commit()
        
        # 6. Update job status to completed
        redis_client.set(job_key, json.dumps({
            "status": "completed",
            "campaign_id": campaign_id
        }))
        
    except Exception as e:
        db.rollback()
        if db_run:
            try:
                db_run.status = "Failed"
                db.commit()
            except Exception:
                pass
        
        # 7. Update status to failed
        redis_client.set(job_key, json.dumps({
            "status": "failed",
            "campaign_id": campaign_id,
            "error": str(e)
        }))
        raise e
    finally:
        db.close()
