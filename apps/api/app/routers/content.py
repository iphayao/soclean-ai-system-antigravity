from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from .. import models, schemas
from ..services.n8n_service import export_approved_content

router = APIRouter(
    prefix="/content",
    tags=["content"]
)

@router.post("/{content_id}/export")
def export_content(content_id: int, db: Session = Depends(get_db)):
    # 1. Fetch content item
    db_item = db.query(models.ContentItem).filter(models.ContentItem.id == content_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Content item not found")
        
    # 2. Check status (Only Approved can be exported)
    if db_item.status != "Approved":
        raise HTTPException(status_code=400, detail="Only approved content can be exported")
        
    # 3. Trigger webhook export
    success = export_approved_content(db_item)
    if not success:
        raise HTTPException(status_code=500, detail="Webhook transmission failed")
        
    # 4. Update status to Exported
    db_item.status = "Exported"
    db.commit()
    db.refresh(db_item)
    
    return {
        "status": "success",
        "message": "Content exported successfully to n8n workflow",
        "content_status": db_item.status
    }
