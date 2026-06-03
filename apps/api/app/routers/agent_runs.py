from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from .. import models, schemas

router = APIRouter(
    prefix="/agent-runs",
    tags=["agent-runs"]
)

@router.get("/", response_model=List[schemas.AgentRun])
def read_agent_runs(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return db.query(models.AgentRun).offset(skip).limit(limit).all()

@router.get("/{run_id}", response_model=schemas.AgentRun)
def read_agent_run(run_id: int, db: Session = Depends(get_db)):
    db_run = db.query(models.AgentRun).filter(models.AgentRun.id == run_id).first()
    if db_run is None:
        raise HTTPException(status_code=404, detail="Agent run not found")
    return db_run
