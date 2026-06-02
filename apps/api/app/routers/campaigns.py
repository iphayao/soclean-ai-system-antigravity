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

@router.post("/{campaign_id}/generate-content", response_model=schemas.AgentRun, status_code=status.HTTP_201_CREATED)
def generate_campaign_content(campaign_id: int, db: Session = Depends(get_db)):
    # 1. Confirm campaign exists
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if db_campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    
    # 2. Initialize AgentRun database record
    db_run = models.AgentRun(campaign_id=campaign_id, status="Running")
    db.add(db_run)
    db.commit()
    db.refresh(db_run)
    
    # 3. Import agent graph and run workflow
    from ..agent import agent_graph
    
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
    
    try:
        # Run LangGraph workflow synchronously with db context configuration
        config = {"configurable": {"db": db}}
        final_state = agent_graph.invoke(initial_state, config=config)
        
        # Update run status
        db_run.status = "Completed"
        db.commit()
        db.refresh(db_run)
    except Exception as e:
        db_run.status = "Failed"
        db.commit()
        db.refresh(db_run)
        raise HTTPException(status_code=500, detail=f"Agent workflow execution failed: {str(e)}")
        
    return db_run

