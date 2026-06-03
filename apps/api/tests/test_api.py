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


def test_agent_workflow_trigger_and_logging(client: TestClient, db_session):
    from unittest.mock import patch, MagicMock
    # Prevent db_session.close() from actually closing the test connection
    original_close = db_session.close
    db_session.close = MagicMock()

    # 1. Setup Brand and Campaign context
    brand_data = {
        "name": "SoClean Test Brand",
        "tone_of_voice": "Friendly",
        "target_audience": "Families",
        "core_values": ["Sustainability", "Efficacy"],
        "brand_guidelines": "Explain the science simply. Highlighting plant-based ingredients."
    }
    brand_resp = client.post("/brands/", json=brand_data).json()
    brand_id = brand_resp["id"]

    campaign_data = {
        "brand_id": brand_id,
        "name": "Eco-friendly Tissue Launch",
        "description": "Eco friendly organic bamboo tissue sheets.",
        "objective": "Sales conversion",
        "start_date": "2026-06-01",
        "end_date": "2026-06-30",
        "status": "Active"
    }
    campaign_resp = client.post("/campaigns/", json=campaign_data).json()
    campaign_id = campaign_resp["id"]

    # 2. Trigger content generation API
    with patch("app.worker.SessionLocal", return_value=db_session):
        response = client.post(f"/campaigns/{campaign_id}/generate-content")
        assert response.status_code == 201
        
        res_json = response.json()
        assert "job_id" in res_json
        assert res_json["status"] == "queued"
        
        # Verify the job is completed in Redis (since task_always_eager is True)
        job_response = client.get(f"/jobs/{res_json['job_id']}")
        assert job_response.status_code == 200
        assert job_response.json()["status"] == "completed"
        
    # Restore original close
    db_session.close = original_close
    
    # Query GET /agent-runs/ to find the run logs
    runs_response = client.get("/agent-runs/")
    assert runs_response.status_code == 200
    runs = runs_response.json()
    campaign_runs = [r for r in runs if r["campaign_id"] == campaign_id]
    assert len(campaign_runs) == 1
    run_log = campaign_runs[0]
    
    # 3. Check steps logging: Verify nodes executed
    steps = run_log["steps"]
    node_names = [step["node_name"] for step in steps]
    
    # Verify core workflow nodes are logged
    assert "load_brand_memory" in node_names
    assert "generate_customer_insights" in node_names
    assert "generate_content" in node_names
    assert "review_content" in node_names
    assert "save_content" in node_names

    # 4. Verify rewrite execution loop:
    # - First generate_content run created a copy with banned "ปลอดภัยที่สุด"
    # - First review_content run flagged the banned term and set review_passed = False
    # - Second generate_content run revised the content to be safe
    # - Second review_content passed, proceeding to save_content
    # Count occurrences of generate_content step log
    gen_content_steps = [s for s in steps if s["node_name"] == "generate_content"]
    assert len(gen_content_steps) == 2, "Should execute generate_content twice (initial + rewrite)"

    # Verify input of second generation contains review feedback log
    second_input = gen_content_steps[1]["inputs"]
    assert "review_feedback" in second_input
    
    # 5. Check ContentItems are created in the database and compliant
    response = client.get(f"/content-items/?campaign_id={campaign_id}")
    assert response.status_code == 200
    items = response.json()
    assert len(items) == 3 # TikTok, Facebook, LINE

    platforms = [item["platform"] for item in items]
    assert "TikTok" in platforms
    assert "Facebook" in platforms
    assert "LINE" in platforms

    # Ensure none of the saved draft copies contain any banned claims (because rewrite cleaned them)
    from app.agent.llm import BANNED_WORDS
    for item in items:
        for banned in BANNED_WORDS:
            assert banned not in item["body_content"], f"Banned word '{banned}' was found in saved content!"

    # 6. Verify LLM usage logs are populated
    llm_logs = run_log.get("llm_logs", [])
    assert len(llm_logs) >= 1, "Should log LLM usage metrics"
    assert llm_logs[0]["model_name"] == "mock-model"
    assert llm_logs[0]["total_tokens"] == 150


def test_agent_workflow_max_retries_termination():
    """
    Direct test of the LangGraph workflow's internal conditional routing 
    to verify it respects max retries limit.
    """
    from app.agent import agent_graph
    
    state = {
        "campaign_id": 9999,
        "brand_memory": {},
        "customer_insights": "insights",
        "content_strategy": "strategy",
        "campaign_plan": "plan",
        "content_drafts": [{"platform": "Facebook", "title": "Violating Post", "body_content": "ปลอดภัยที่สุด!"}],
        "visual_briefs": [],
        "review_passed": False,
        "review_feedback": "Keeps failing review",
        "retry_count": 2,
        "run_id": None
    }
    
    from app.agent.workflow import should_continue
    assert should_continue(state) == "save_content", "Should terminate routing to save_content when retry_count reaches 2"


def test_llm_service_mock_generation(db_session):
    """
    Verify prompt loading, version logging, and structured JSON outputs 
    within the LLMService boundary.
    """
    from app.agent.llm import LLMService
    
    # Initialize service
    llm = LLMService(run_id=None, db_session=db_session)
    
    # 1. Test prompt loading and fallback
    prompt = llm.load_prompt("campaign_planner")
    assert "campaign_name" in prompt or "Campaign" in prompt
    
    # 2. Test mock generation JSON structure
    res = llm.generate("campaign_planner", {
        "brand_name": "SoClean",
        "tone_of_voice": "Friendly",
        "target_audience": "Families",
        "brand_guidelines": "None",
        "campaign_name": "Test Launch",
        "objective": "Sales",
        "description": "Launch organic spray"
    })
    
    assert "strategy" in res
    assert "demographics" in res
    assert "platforms_plan" in res
    
    # 3. Test mock copywriting retry logic
    copy_res_0 = llm.generate("copywriter", {"retry_count": 0})
    facebook_item_0 = [item for item in copy_res_0["items"] if item["platform"] == "Facebook"][0]
    assert "ปลอดภัยที่สุด" in facebook_item_0["body"]
    
    copy_res_1 = llm.generate("copywriter", {"retry_count": 1})
    facebook_item_1 = [item for item in copy_res_1["items"] if item["platform"] == "Facebook"][0]
    assert "ปลอดภัยที่สุด" not in facebook_item_1["body"]
    assert "อุ่นใจได้ทุกการใช้งาน" in facebook_item_1["body"]


def test_deterministic_claim_rules():
    """
    Verify claim risk detection, replacement suggestions, and scoring deductions
    within the claim_rules engine.
    """
    from app.rules.claim_rules import (
        detect_claim_risks,
        suggest_replacements,
        calculate_review_score,
        map_score_to_status
    )

    # 1. Test claim detection
    text_with_medical = "ทิชชู SoClean ฆ่าเชื้อโรค ได้เป็นอย่างดี ด้วยสูตร Medical Grade"
    detected_medical = detect_claim_risks(text_with_medical)
    assert "ฆ่าเชื้อโรค" in detected_medical
    assert "medical grade" in detected_medical
    
    text_with_absolute = "กระดาษทิชชูสูตรอ่อนโยน ไม่ก่อภูมิแพ้ และ ปลอดภัยที่สุด ในตลาด!"
    detected_absolute = detect_claim_risks(text_with_absolute)
    assert "ไม่ก่อภูมิแพ้" in detected_absolute
    assert "ปลอดภัยที่สุด" in detected_absolute

    # 2. Test replacements suggestion
    suggestions = suggest_replacements(text_with_absolute)
    assert suggestions["ไม่ก่อภูมิแพ้"] == "เหมาะสำหรับใช้ในชีวิตประจำวัน"
    assert suggestions["ปลอดภัยที่สุด"] == "สะอาด น่าใช้"

    # 3. Test score deductions
    # Base case: Fully compliant draft
    # Contains: Fact ("หนา 2 ชั้น"), CTA ("สั่งซื้อเลย"), no banned words, no weak placeholders
    compliant_draft = {
        "body_content": "ทิชชู SoClean หนา 2 ชั้น อ่อนโยนและสะอาด ฝุ่นน้อย สั่งซื้อเลยวันนี้!"
    }
    score_compliant = calculate_review_score(compliant_draft)
    assert score_compliant == 100
    assert map_score_to_status(score_compliant) == "ready_to_approve"

    # Case A: Medical claim violation (-30)
    medical_draft = {
        "body_content": "ทิชชู SoClean หนา 2 ชั้น ช่วยฆ่าเชื้อโรค สั่งซื้อเลยวันนี้!"
    }
    score_medical = calculate_review_score(medical_draft)
    assert score_medical == 70  # 100 - 30
    assert map_score_to_status(score_medical) == "revision_required"

    # Case B: Absolute claim violation (-20)
    absolute_draft = {
        "body_content": "ทิชชู SoClean หนา 2 ชั้น ปลอดภัยที่สุด สั่งซื้อเลยวันนี้!"
    }
    score_absolute = calculate_review_score(absolute_draft)
    assert score_absolute == 80  # 100 - 20
    assert map_score_to_status(score_absolute) == "minor_revision_suggested"

    # Case C: Missing CTA (-10)
    missing_cta_draft = {
        "body_content": "ทิชชู SoClean หนา 2 ชั้น อ่อนโยนและสะอาด ฝุ่นน้อย"
    }
    score_missing_cta = calculate_review_score(missing_cta_draft)
    assert score_missing_cta == 90  # 100 - 10
    
    # Case D: Missing Product Fact (-10)
    missing_fact_draft = {
        "body_content": "ทิชชู SoClean อ่อนโยนและสะอาด ฝุ่นน้อย สั่งซื้อเลยวันนี้!"
    }
    score_missing_fact = calculate_review_score(missing_fact_draft)
    assert score_missing_fact == 90  # 100 - 10

    # Case E: Weak placeholder (-10)
    weak_draft = {
        "body_content": "ทิชชู SoClean หนา 2 ชั้น คุณภาพดี สั่งซื้อเลยวันนี้!"
    }
    score_weak = calculate_review_score(weak_draft)
    assert score_weak == 90  # 100 - 10


def test_agent_runs_api(client: TestClient, db_session):
    from app.models import Brand, Campaign, AgentRun, AgentRunStep
    # Create brand first
    brand = Brand(name="Run Brand", tone_of_voice="Normal", target_audience="Normal", core_values=[])
    db_session.add(brand)
    db_session.commit()
    db_session.refresh(brand)
    
    # Create campaign
    campaign = Campaign(brand_id=brand.id, name="Run Campaign", description="Desc", objective="Obj", status="Active")
    db_session.add(campaign)
    db_session.commit()
    db_session.refresh(campaign)
    
    # Create Agent Run
    run = AgentRun(campaign_id=campaign.id, status="Completed")
    db_session.add(run)
    db_session.commit()
    db_session.refresh(run)
    
    # Create step
    step = AgentRunStep(run_id=run.id, node_name="load_brand_memory", status="Completed", inputs="{}", outputs="{}")
    db_session.add(step)
    db_session.commit()
    
    # Test GET /agent-runs/
    response = client.get("/agent-runs/")
    assert response.status_code == 200
    runs_data = response.json()
    assert len(runs_data) >= 1
    # Find our specific run
    target_run = next((r for r in runs_data if r["id"] == run.id), None)
    assert target_run is not None
    assert target_run["status"] == "Completed"
    
    # Test GET /agent-runs/{id}
    response = client.get(f"/agent-runs/{run.id}")
    assert response.status_code == 200
    fetched_run = response.json()
    assert fetched_run["id"] == run.id
    assert len(fetched_run["steps"]) == 1
    assert fetched_run["steps"][0]["node_name"] == "load_brand_memory"




