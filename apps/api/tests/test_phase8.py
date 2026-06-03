import json
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Brand, Campaign, ContentItem, AnalyticsMetric
from app.config import settings

def test_n8n_export_compliance(client: TestClient, db_session: Session):
    # 1. Create Brand
    brand = Brand(name="n8n Brand", tone_of_voice="Normal", target_audience="Normal", core_values=[])
    db_session.add(brand)
    db_session.commit()
    db_session.refresh(brand)
    
    # 2. Create Campaign
    campaign = Campaign(brand_id=brand.id, name="n8n Campaign", description="Desc", objective="Obj", status="Active")
    db_session.add(campaign)
    db_session.commit()
    db_session.refresh(campaign)
    
    # 3. Create unapproved content item
    unapproved_item = ContentItem(campaign_id=campaign.id, title="Draft Title", body_content="Normal body", platform="Facebook", status="Draft")
    db_session.add(unapproved_item)
    db_session.commit()
    db_session.refresh(unapproved_item)
    
    # Trigger export on unapproved: Should return 400
    response = client.post(f"/content/{unapproved_item.id}/export")
    assert response.status_code == 400
    assert "Only approved content" in response.json()["detail"]
    
    # 4. Create approved content item
    approved_item = ContentItem(campaign_id=campaign.id, title="Approved Title", body_content="Great tissue copy", platform="TikTok", status="Approved")
    db_session.add(approved_item)
    db_session.commit()
    db_session.refresh(approved_item)
    
    # Mock settings webhook variables
    settings.N8N_WEBHOOK_URL = "http://mock-n8n.webhook/run"
    settings.N8N_WEBHOOK_SECRET = "super-secret-secret"
    
    # Trigger export on approved with mocked HTTP post call
    with patch("httpx.post") as mock_post:
        # Mock successful webhook call
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_post.return_value = mock_response
        
        response = client.post(f"/content/{approved_item.id}/export")
        assert response.status_code == 200
        assert response.json()["status"] == "success"
        
        # Verify status changed to Exported in database
        db_session.refresh(approved_item)
        assert approved_item.status == "Exported"
        
        # Verify payload and headers sent to webhook
        mock_post.assert_called_once()
        call_args, call_kwargs = mock_post.call_args
        assert call_args[0] == "http://mock-n8n.webhook/run"
        assert call_kwargs["json"]["id"] == approved_item.id
        assert call_kwargs["json"]["platform"] == "TikTok"
        assert call_kwargs["headers"]["X-N8N-Webhook-Secret"] == "super-secret-secret"


def test_csv_analytics_importer_and_roas(client: TestClient, db_session: Session):
    # 1. Create Brand
    brand = Brand(name="CSV Brand", tone_of_voice="Normal", target_audience="Normal", core_values=[])
    db_session.add(brand)
    db_session.commit()
    db_session.refresh(brand)
    
    # 2. Create Campaign
    campaign = Campaign(brand_id=brand.id, name="CSV Campaign", description="Desc", objective="Obj", status="Active")
    db_session.add(campaign)
    db_session.commit()
    db_session.refresh(campaign)
    
    # 3. Create Content Items referencing IDs we will use in CSV
    c1 = ContentItem(id=981, campaign_id=campaign.id, title="Copy One", body_content="...", platform="TikTok", status="Approved")
    c2 = ContentItem(id=982, campaign_id=campaign.id, title="Copy Two", body_content="...", platform="Facebook", status="Approved")
    db_session.add(c1)
    db_session.add(c2)
    db_session.commit()
    
    # 4. Prepare CSV data
    # Row 1: spend 100, revenue 400 (ROAS should be 4.0)
    # Row 2: spend 0, revenue 100 (ROAS should be 0.0)
    csv_content = (
        "content_id,platform,views,likes,comments,shares,clicks,add_to_cart,orders,revenue,spend,metric_date\n"
        f"981,TikTok,10000,450,15,5,250,12,8,400.00,100.00,2026-06-05\n"
        f"982,Facebook,5000,200,8,2,100,5,3,100.00,0.00,2026-06-06\n"
    )
    
    # Trigger CSV import
    files = {"file": ("test_performance.csv", csv_content, "text/csv")}
    response = client.post("/analytics/import-csv", files=files)
    assert response.status_code == 201
    assert response.json()["imported_rows"] == 2
    
    # 5. Verify records stored in database and ROAS calculations
    metrics = db_session.query(AnalyticsMetric).all()
    # Filter for our specific content IDs
    filtered_metrics = [m for m in metrics if m.content_id in [981, 982]]
    assert len(filtered_metrics) == 2
    
    m1 = next(m for m in filtered_metrics if m.content_id == 981)
    assert m1.platform == "TikTok"
    assert m1.roas == 4.0
    assert m1.metric_date.strftime("%Y-%m-%d") == "2026-06-05"
    assert m1.raw_data["likes"] == "450"
    
    m2 = next(m for m in filtered_metrics if m.content_id == 982)
    assert m2.platform == "Facebook"
    assert m2.roas == 0.0
    assert m2.metric_date.strftime("%Y-%m-%d") == "2026-06-06"
    assert m2.raw_data["revenue"] == "100.00"
    
    # 6. Verify Campaign performance aggregator endpoint
    agg_response = client.get(f"/analytics/campaigns/{campaign.id}")
    assert agg_response.status_code == 200
    agg_json = agg_response.json()
    assert agg_json["campaign_name"] == "CSV Campaign"
    assert agg_json["aggregates"]["views"] == 15000
    assert agg_json["aggregates"]["clicks"] == 350
    assert agg_json["aggregates"]["spend"] == 100.00
    assert agg_json["aggregates"]["revenue"] == 500.00
    assert agg_json["aggregates"]["roas"] == 5.0 # 500 / 100
    assert len(agg_json["metrics"]) == 2
