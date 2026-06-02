from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from .. import models, schemas

router = APIRouter(
    prefix="/content-items",
    tags=["content-items"]
)

@router.post("/", response_model=schemas.ContentItem, status_code=status.HTTP_201_CREATED)
def create_content_item(content_item: schemas.ContentItemCreate, db: Session = Depends(get_db)):
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == content_item.campaign_id).first()
    if not db_campaign:
        raise HTTPException(status_code=400, detail="Campaign not found")
    
    # Exclude embedding from standard model dump, add manually since pgvector field expects a list/array
    data = content_item.model_dump(exclude={"embedding"})
    db_content_item = models.ContentItem(**data)
    if content_item.embedding is not None:
        db_content_item.embedding = content_item.embedding
    
    db.add(db_content_item)
    db.commit()
    db.refresh(db_content_item)
    return db_content_item

@router.get("/", response_model=List[schemas.ContentItem])
def read_content_items(skip: int = 0, limit: int = 100, campaign_id: Optional[int] = None, status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.ContentItem)
    if campaign_id is not None:
        query = query.filter(models.ContentItem.campaign_id == campaign_id)
    if status is not None:
        query = query.filter(models.ContentItem.status == status)
    return query.offset(skip).limit(limit).all()

@router.get("/{content_item_id}", response_model=schemas.ContentItem)
def read_content_item(content_item_id: int, db: Session = Depends(get_db)):
    db_content_item = db.query(models.ContentItem).filter(models.ContentItem.id == content_item_id).first()
    if db_content_item is None:
        raise HTTPException(status_code=404, detail="Content item not found")
    return db_content_item

@router.put("/{content_item_id}", response_model=schemas.ContentItem)
def update_content_item(content_item_id: int, content_item_update: schemas.ContentItemUpdate, db: Session = Depends(get_db)):
    db_content_item = db.query(models.ContentItem).filter(models.ContentItem.id == content_item_id).first()
    if db_content_item is None:
        raise HTTPException(status_code=404, detail="Content item not found")
    
    if content_item_update.campaign_id is not None:
        db_campaign = db.query(models.Campaign).filter(models.Campaign.id == content_item_update.campaign_id).first()
        if not db_campaign:
            raise HTTPException(status_code=400, detail="Campaign not found")

    update_data = content_item_update.model_dump(exclude_unset=True, exclude={"embedding"})
    for key, value in update_data.items():
        setattr(db_content_item, key, value)
        
    if content_item_update.embedding is not None:
        db_content_item.embedding = content_item_update.embedding
    
    db.commit()
    db.refresh(db_content_item)
    return db_content_item

@router.delete("/{content_item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_content_item(content_item_id: int, db: Session = Depends(get_db)):
    db_content_item = db.query(models.ContentItem).filter(models.ContentItem.id == content_item_id).first()
    if db_content_item is None:
        raise HTTPException(status_code=404, detail="Content item not found")
    db.delete(db_content_item)
    db.commit()
    return None
