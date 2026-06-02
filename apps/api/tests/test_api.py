import pytest
from fastapi.testclient import TestClient

def test_health_check(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_brand_crud(client: TestClient):
    # Create Brand
    brand_data = {
        "name": "Test Brand",
        "tone_of_voice": "Friendly",
        "target_audience": "Everyone",
        "core_values": ["Quality", "Trust"],
        "brand_guidelines": "Keep it clean."
    }
    response = client.post("/brands/", json=brand_data)
    assert response.status_code == 201
    brand = response.json()
    assert brand["name"] == "Test Brand"
    brand_id = brand["id"]

    # Read Brand
    response = client.get(f"/brands/{brand_id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Test Brand"

    # Read All Brands
    response = client.get("/brands/")
    assert response.status_code == 200
    assert len(response.json()) >= 1

    # Update Brand
    updated_data = {"name": "Test Brand Updated"}
    response = client.put(f"/brands/{brand_id}", json=updated_data)
    assert response.status_code == 200
    assert response.json()["name"] == "Test Brand Updated"

    # Delete Brand
    response = client.delete(f"/brands/{brand_id}")
    assert response.status_code == 204

    # Confirm Delete
    response = client.get(f"/brands/{brand_id}")
    assert response.status_code == 404

def test_product_crud(client: TestClient):
    # First create a brand
    brand_data = {
        "name": "Product Brand",
        "tone_of_voice": "Bold",
        "target_audience": "Athletes",
        "core_values": ["Performance"],
        "brand_guidelines": "Keep it fast."
    }
    brand_resp = client.post("/brands/", json=brand_data).json()
    brand_id = brand_resp["id"]

    # Create Product
    product_data = {
        "brand_id": brand_id,
        "name": "Super Cleaner",
        "description": "Cleans super fast",
        "key_benefits": ["Fast", "Dry"],
        "target_demographics": "Athletes 18-35"
    }
    response = client.post("/products/", json=product_data)
    assert response.status_code == 201
    product = response.json()
    assert product["name"] == "Super Cleaner"
    product_id = product["id"]

    # Read Product
    response = client.get(f"/products/{product_id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Super Cleaner"

    # Delete Product
    response = client.delete(f"/products/{product_id}")
    assert response.status_code == 204

def test_campaign_crud(client: TestClient):
    # First create a brand
    brand_data = {
        "name": "Campaign Brand",
        "tone_of_voice": "Friendly",
        "target_audience": "Families",
        "core_values": ["Safety"],
        "brand_guidelines": "Eco-friendly guidelines."
    }
    brand_resp = client.post("/brands/", json=brand_data).json()
    brand_id = brand_resp["id"]

    # Create Campaign
    campaign_data = {
        "brand_id": brand_id,
        "name": "Spring Cleaning",
        "description": "Green cleaning tips",
        "objective": "Brand awareness",
        "start_date": "2026-06-01",
        "end_date": "2026-06-30",
        "status": "Active"
    }
    response = client.post("/campaigns/", json=campaign_data)
    assert response.status_code == 201
    campaign = response.json()
    assert campaign["name"] == "Spring Cleaning"
    campaign_id = campaign["id"]

    # Read Campaign
    response = client.get(f"/campaigns/{campaign_id}")
    assert response.status_code == 200
    assert response.json()["name"] == "Spring Cleaning"

    # Delete Campaign
    response = client.delete(f"/campaigns/{campaign_id}")
    assert response.status_code == 204

def test_content_item_and_approval(client: TestClient):
    # Create brand
    brand_data = {
        "name": "Content Brand",
        "tone_of_voice": "Direct",
        "target_audience": "Professionals",
        "core_values": ["Innovation"],
        "brand_guidelines": "Make it smart."
    }
    brand_resp = client.post("/brands/", json=brand_data).json()
    brand_id = brand_resp["id"]

    # Create campaign
    campaign_data = {
        "brand_id": brand_id,
        "name": "AI Launch",
        "description": "Launching AI Features",
        "objective": "Lead Generation",
        "start_date": "2026-06-01",
        "end_date": "2026-06-15",
        "status": "Active"
    }
    campaign_resp = client.post("/campaigns/", json=campaign_data).json()
    campaign_id = campaign_resp["id"]

    # Create content item (with vector embedding)
    content_data = {
        "campaign_id": campaign_id,
        "title": "Welcome to the Future of Work",
        "body_content": "We are proud to introduce our new Agentic AI workflows...",
        "platform": "LinkedIn",
        "status": "Pending Approval",
        "embedding": [0.1] * 1536
    }
    response = client.post("/content-items/", json=content_data)
    assert response.status_code == 201
    content_item = response.json()
    assert content_item["title"] == "Welcome to the Future of Work"
    content_item_id = content_item["id"]

    # Create Approval
    approval_data = {
        "content_item_id": content_item_id,
        "status": "Approved",
        "reviewer_feedback": "Looks stellar!",
        "reviewed_by": "Manager"
    }
    response = client.post("/approvals/", json=approval_data)
    assert response.status_code == 201
    approval = response.json()
    assert approval["status"] == "Approved"

    # Verify content item status has changed to 'Approved'
    response = client.get(f"/content-items/{content_item_id}")
    assert response.status_code == 200
    assert response.json()["status"] == "Approved"
