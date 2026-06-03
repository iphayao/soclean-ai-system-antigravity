import json
import redis
from fastapi import APIRouter, HTTPException
from ..config import settings

router = APIRouter(
    prefix="/jobs",
    tags=["jobs"]
)

@router.get("/{job_id}")
def get_job_status(job_id: str):
    redis_client = redis.from_url(settings.REDIS_URL)
    job_key = f"job:{job_id}"
    
    job_data_raw = redis_client.get(job_key)
    if not job_data_raw:
        raise HTTPException(status_code=404, detail="Job not found")
        
    try:
        job_data = json.loads(job_data_raw)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to parse job status data")
        
    return {
        "job_id": job_id,
        "status": job_data.get("status"),
        "campaign_id": job_data.get("campaign_id"),
        "error": job_data.get("error")
    }
