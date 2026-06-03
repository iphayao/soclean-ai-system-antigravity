from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from .. import models, schemas

router = APIRouter(
    prefix="/campaigns",
    tags=["campaigns"]
)

@router.post("/", response_model=schemas.Campaign, status_code=status.HTTP_201_CREATED)
def create_campaign(campaign: schemas.CampaignCreate, db: Session = Depends(get_db)):
    db_brand = db.query(models.Brand).filter(models.Brand.id == campaign.brand_id).first()
    if not db_brand:
        raise HTTPException(status_code=400, detail="Brand not found")
    
    db_campaign = models.Campaign(**campaign.model_dump())
    db.add(db_campaign)
    db.commit()
    db.refresh(db_campaign)
    return db_campaign

@router.get("/", response_model=List[schemas.Campaign])
def read_campaigns(skip: int = 0, limit: int = 100, brand_id: Optional[int] = None, db: Session = Depends(get_db)):
    query = db.query(models.Campaign)
    if brand_id is not None:
        query = query.filter(models.Campaign.brand_id == brand_id)
    return query.offset(skip).limit(limit).all()

@router.get("/{campaign_id}", response_model=schemas.Campaign)
def read_campaign(campaign_id: int, db: Session = Depends(get_db)):
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if db_campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return db_campaign

@router.put("/{campaign_id}", response_model=schemas.Campaign)
def update_campaign(campaign_id: int, campaign_update: schemas.CampaignUpdate, db: Session = Depends(get_db)):
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if db_campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    if campaign_update.brand_id is not None:
        db_brand = db.query(models.Brand).filter(models.Brand.id == campaign_update.brand_id).first()
        if not db_brand:
            raise HTTPException(status_code=400, detail="Brand not found")

    update_data = campaign_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_campaign, key, value)
    
    db.commit()
    db.refresh(db_campaign)
    return db_campaign

@router.delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_campaign(campaign_id: int, db: Session = Depends(get_db)):
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if db_campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    db.delete(db_campaign)
    db.commit()
    return None

@router.post("/{campaign_id}/generate-content", status_code=status.HTTP_201_CREATED)
def generate_campaign_content(campaign_id: int, db: Session = Depends(get_db)):
    # 1. Confirm campaign exists
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if db_campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    # 2. Generate unique job_id
    import uuid
    import redis
    import json
    from ..config import settings
    from ..worker import generate_content_task
    
    job_id = str(uuid.uuid4())
    job_key = f"job:{job_id}"
    
    # 3. Store initial status in Redis
    redis_client = redis.from_url(settings.REDIS_URL)
    redis_client.set(job_key, json.dumps({
        "status": "queued",
        "campaign_id": campaign_id
    }))
    
    # 4. Dispatch Celery task
    generate_content_task.delay(campaign_id, job_id)
    
    # 5. Return job details immediately
    return {
        "job_id": job_id,
        "status": "queued"
    }


