from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from .. import models, schemas

router = APIRouter(
    prefix="/approvals",
    tags=["approvals"]
)

@router.post("/", response_model=schemas.Approval, status_code=status.HTTP_201_CREATED)
def create_approval(approval: schemas.ApprovalCreate, db: Session = Depends(get_db)):
    db_content_item = db.query(models.ContentItem).filter(models.ContentItem.id == approval.content_item_id).first()
    if not db_content_item:
        raise HTTPException(status_code=400, detail="Content item not found")
    
    # Create the approval
    db_approval = models.Approval(**approval.model_dump())
    db.add(db_approval)
    
    # Update the status of the related content item
    db_content_item.status = approval.status
    
    db.commit()
    db.refresh(db_approval)
    return db_approval

@router.get("/", response_model=List[schemas.Approval])
def read_approvals(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.Approval).offset(skip).limit(limit).all()

@router.get("/{approval_id}", response_model=schemas.Approval)
def read_approval(approval_id: int, db: Session = Depends(get_db)):
    db_approval = db.query(models.Approval).filter(models.Approval.id == approval_id).first()
    if db_approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return db_approval
