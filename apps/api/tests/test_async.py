import json
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
import redis

from app.config import settings
from app.models import Brand, Campaign, AgentRun
from app.worker import generate_content_task

def test_async_generation_endpoint(client: TestClient, db_session: Session):
    # 1. Create Brand
    brand = Brand(name="Async Brand", tone_of_voice="Normal", target_audience="Normal", core_values=[])
    db_session.add(brand)
    db_session.commit()
    db_session.refresh(brand)
    
    # 2. Create Campaign
    campaign = Campaign(brand_id=brand.id, name="Async Campaign", description="Desc", objective="Obj", status="Active")
    db_session.add(campaign)
    db_session.commit()
    db_session.refresh(campaign)
    
    # 3. Trigger async generation with mocked celery task dispatcher
    with patch("app.worker.generate_content_task.delay") as mock_delay:
        response = client.post(f"/campaigns/{campaign.id}/generate-content")
        assert response.status_code == 201
        res_json = response.json()
        assert "job_id" in res_json
        assert res_json["status"] == "queued"
        mock_delay.assert_called_once_with(campaign.id, res_json["job_id"])
        
        # 4. Check status from jobs router (we manually populate Redis to simulate status change)
        redis_client = redis.from_url(settings.REDIS_URL)
        job_key = f"job:{res_json['job_id']}"
        redis_client.set(job_key, json.dumps({
            "status": "running",
            "campaign_id": campaign.id
        }))
        
        # Query GET /jobs/{job_id}
        job_response = client.get(f"/jobs/{res_json['job_id']}")
        assert job_response.status_code == 200
        job_json = job_response.json()
        assert job_json["job_id"] == res_json["job_id"]
        assert job_json["status"] == "running"
        assert job_json["campaign_id"] == campaign.id
        
        # Query non-existing job
        bad_response = client.get("/jobs/non-existent-uuid")
        assert bad_response.status_code == 404

@patch("app.worker.SessionLocal")
@patch("app.worker.agent_graph.invoke")
def test_worker_task_execution(mock_invoke, mock_session_local):
    # Mock db session operations
    mock_db = MagicMock(spec=Session)
    mock_session_local.return_value = mock_db
    
    # Mock query/filter for db transactions
    mock_run = MagicMock()
    mock_run.id = 456
    mock_db.query.return_value.filter.return_value.first.return_value = mock_run
    
    # Call the task synchronously
    with patch("app.worker.redis_client") as mock_redis:
        generate_content_task(123, "test-job-id")
        
        # Ensure status was updated to running and completed
        assert mock_redis.set.call_count == 2
        
        # Check first call is 'running'
        first_call_args = mock_redis.set.call_args_list[0]
        assert first_call_args[0][0] == "job:test-job-id"
        assert "running" in first_call_args[0][1]
        
        # Check second call is 'completed'
        second_call_args = mock_redis.set.call_args_list[1]
        assert second_call_args[0][0] == "job:test-job-id"
        assert "completed" in second_call_args[0][1]
        
        # Verify db.add and commit were invoked
        assert mock_db.add.call_count >= 1
        assert mock_db.commit.call_count >= 1
