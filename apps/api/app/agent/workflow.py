import json
from functools import wraps
from typing import Dict, Any, List
from langchain_core.runnables import RunnableConfig
from langgraph.graph import StateGraph, START, END
from app.database import SessionLocal
from app.models import Brand, Campaign, ContentItem, AgentRunStep
from .state import ContentFactoryState
from .llm import LLMService
from app.rules.claim_rules import (
    detect_claim_risks,
    suggest_replacements,
    calculate_review_score,
    map_score_to_status
)

def get_db_session(config: RunnableConfig = None):
    if config and hasattr(config, "get") and config.get("configurable"):
        configurable = config.get("configurable", {})
        if "db" in configurable:
            return configurable["db"], False
    return SessionLocal(), True


def log_step(node_name: str):
    def decorator(func):
        @wraps(func)
        def wrapper(state: ContentFactoryState, config: RunnableConfig = None, *args, **kwargs):
            inputs_str = json.dumps({k: v for k, v in state.items() if k not in ["brand_memory"]}, default=str)
            status = "Completed"
            
            try:
                result = func(state, config, *args, **kwargs)
                outputs_str = json.dumps({k: v for k, v in result.items() if k not in ["brand_memory"]}, default=str)
            except Exception as e:
                status = "Failed"
                outputs_str = f"Error: {str(e)}"
                result = state
                raise e
            finally:
                run_id = state.get("run_id")
                if run_id:
                    db, should_close = get_db_session(config)
                    try:
                        step_log = AgentRunStep(
                            run_id=run_id,
                            node_name=node_name,
                            status=status,
                            inputs=inputs_str,
                            outputs=outputs_str
                        )
                        db.add(step_log)
                        db.commit()
                    except Exception as db_err:
                        print(f"Failed to record run step log: {db_err}")
                        db.rollback()
                    finally:
                        if should_close:
                            db.close()
            return result
        return wrapper
    return decorator


@log_step("load_brand_memory")
def load_brand_memory(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    brand_memory = {}
    try:
        campaign = db.query(Campaign).filter(Campaign.id == state["campaign_id"]).first()
        if campaign:
            brand = db.query(Brand).filter(Brand.id == campaign.brand_id).first()
            if brand:
                brand_memory = {
                    "name": brand.name,
                    "tone_of_voice": brand.tone_of_voice,
                    "target_audience": brand.target_audience,
                    "core_values": brand.core_values,
                    "brand_guidelines": brand.brand_guidelines
                }
    finally:
        if should_close:
            db.close()
    
    return {
        "brand_memory": brand_memory
    }


@log_step("generate_customer_insights")
def generate_customer_insights(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    # Context vars
    campaign_name = "Mock Campaign"
    objective = "Awareness"
    desc = "Clean living description"
    try:
        campaign = db.query(Campaign).filter(Campaign.id == state["campaign_id"]).first()
        if campaign:
            campaign_name = campaign.name
            objective = campaign.objective
            desc = campaign.description
    finally:
        if should_close:
            db.close()

    brand = state.get("brand_memory", {})
    variables = {
        "brand_name": brand.get("name", "SoClean"),
        "tone_of_voice": brand.get("tone_of_voice", "Friendly"),
        "target_audience": brand.get("target_audience", "Eco friendly"),
        "brand_guidelines": brand.get("brand_guidelines", ""),
        "campaign_name": campaign_name,
        "objective": objective,
        "description": desc
    }
    
    res = llm.generate("campaign_planner", variables)
    return {
        "customer_insights": res.get("demographics", "Target audience insights details")
    }


@log_step("generate_content_strategy")
def generate_content_strategy(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    campaign_name = "Mock Campaign"
    objective = "Awareness"
    desc = "Clean living description"
    try:
        campaign = db.query(Campaign).filter(Campaign.id == state["campaign_id"]).first()
        if campaign:
            campaign_name = campaign.name
            objective = campaign.objective
            desc = campaign.description
    finally:
        if should_close:
            db.close()

    brand = state.get("brand_memory", {})
    variables = {
        "brand_name": brand.get("name", "SoClean"),
        "tone_of_voice": brand.get("tone_of_voice", "Friendly"),
        "target_audience": brand.get("target_audience", "Eco friendly"),
        "brand_guidelines": brand.get("brand_guidelines", ""),
        "campaign_name": campaign_name,
        "objective": objective,
        "description": desc
    }
    
    res = llm.generate("campaign_planner", variables)
    return {
        "content_strategy": res.get("strategy", "Content strategy details")
    }


@log_step("generate_campaign_plan")
def generate_campaign_plan(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    campaign_name = "Mock Campaign"
    objective = "Awareness"
    desc = "Clean living description"
    try:
        campaign = db.query(Campaign).filter(Campaign.id == state["campaign_id"]).first()
        if campaign:
            campaign_name = campaign.name
            objective = campaign.objective
            desc = campaign.description
    finally:
        if should_close:
            db.close()

    brand = state.get("brand_memory", {})
    variables = {
        "brand_name": brand.get("name", "SoClean"),
        "tone_of_voice": brand.get("tone_of_voice", "Friendly"),
        "target_audience": brand.get("target_audience", "Eco friendly"),
        "brand_guidelines": brand.get("brand_guidelines", ""),
        "campaign_name": campaign_name,
        "objective": objective,
        "description": desc
    }
    
    res = llm.generate("campaign_planner", variables)
    return {
        "campaign_plan": res.get("platforms_plan", "Plan for execution across channels")
    }


@log_step("generate_content")
def generate_content(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    brand = state.get("brand_memory", {})
    retry_count = state.get("retry_count", 0)
    
    variables = {
        "brand_name": brand.get("name", "SoClean"),
        "tone_of_voice": brand.get("tone_of_voice", "Friendly"),
        "brand_guidelines": brand.get("brand_guidelines", ""),
        "campaign_plan": state.get("campaign_plan", ""),
        "content_strategy": state.get("content_strategy", ""),
        "retry_count": retry_count,
        "review_feedback": state.get("review_feedback", "")
    }
    
    res = llm.generate("copywriter", variables)
    
    # Map copywriter output JSON schema to ContentFactoryState drafts structure
    drafts = []
    for item in res.get("items", []):
        body_content = (
            f"{item.get('hook', '')}\n\n"
            f"{item.get('body', '')}\n\n"
            f"{item.get('caption', '')}\n\n"
            f"CTA: {item.get('cta', '')}\n"
            f"Hashtags: {', '.join(item.get('hashtags', []))}"
        )
        drafts.append({
            "platform": item.get("platform", "Facebook"),
            "title": f"{item.get('platform', 'Facebook')} - {item.get('pillar', 'Feature')}",
            "body_content": body_content
        })
        
    if should_close:
        db.close()
        
    return {
        "content_drafts": drafts,
        "retry_count": retry_count + 1
    }


@log_step("generate_visual_briefs")
def generate_visual_briefs(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    variables = {
        "content_drafts": json.dumps(state.get("content_drafts", []), default=str)
    }
    
    res = llm.generate("visual_brief", variables)
    
    # Map json brief array
    briefs = []
    for item in res.get("briefs", []):
        briefs.append({
            "platform": item.get("platform"),
            "brief": item.get("brief")
        })
        
    if should_close:
        db.close()
        
    return {
        "visual_briefs": briefs
    }


@log_step("review_content")
def review_content(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    
    drafts = state.get("content_drafts", [])
    has_banned = False
    feedback_parts = []
    
    # 1. Run deterministic rules check first
    for draft in drafts:
        body = draft.get("body_content", "")
        risks = detect_claim_risks(body)
        if risks:
            has_banned = True
            score = calculate_review_score(draft)
            status = map_score_to_status(score)
            replacements = suggest_replacements(body)
            rep_str = ", ".join(f"'{k}' -> '{v}'" for k, v in replacements.items())
            feedback_parts.append(
                f"Platform {draft.get('platform')}: Banned claims found {risks}. "
                f"Score: {score} ({status}). Suggested replacements: {rep_str}."
            )
            
    if has_banned:
        if should_close:
            db.close()
        return {
            "review_passed": False,
            "review_feedback": " | ".join(feedback_parts)
        }
        
    # 2. Proceed to LLM reviewer call if no banned claims found
    llm = LLMService(run_id=state.get("run_id"), db_session=db)
    
    variables = {
        "content_drafts": json.dumps(drafts, default=str)
    }
    
    res = llm.generate("reviewer", variables)
    
    status = res.get("status", "ready_to_approve")
    review_passed = (status == "ready_to_approve")
    
    if should_close:
        db.close()
        
    return {
        "review_passed": review_passed,
        "review_feedback": res.get("revision_notes", "")
    }


@log_step("save_content")
def save_content(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    db, should_close = get_db_session(config)
    saved_items = []
    try:
        for draft in state.get("content_drafts", []):
            db_item = ContentItem(
                campaign_id=state["campaign_id"],
                title=draft["title"],
                body_content=draft["body_content"],
                platform=draft["platform"],
                status="Pending Approval",
                embedding=[0.0] * 1536
            )
            db.add(db_item)
            saved_items.append(db_item)
        db.commit()
    except Exception as e:
        db.rollback()
        raise e
    finally:
        if should_close:
            db.close()
        
    return {
        "review_feedback": "กระบวนการเสร็จสมบูรณ์ และบันทึกข้อมูลเรียบร้อยแล้ว"
    }


# Define the Workflow State Graph
workflow = StateGraph(ContentFactoryState)

# Add Node definitions
workflow.add_node("load_brand_memory", load_brand_memory)
workflow.add_node("generate_customer_insights", generate_customer_insights)
workflow.add_node("generate_content_strategy", generate_content_strategy)
workflow.add_node("generate_campaign_plan", generate_campaign_plan)
workflow.add_node("generate_content", generate_content)
workflow.add_node("generate_visual_briefs", generate_visual_briefs)
workflow.add_node("review_content", review_content)
workflow.add_node("save_content", save_content)

# Add Edge definitions
workflow.add_edge(START, "load_brand_memory")
workflow.add_edge("load_brand_memory", "generate_customer_insights")
workflow.add_edge("generate_customer_insights", "generate_content_strategy")
workflow.add_edge("generate_content_strategy", "generate_campaign_plan")
workflow.add_edge("generate_campaign_plan", "generate_content")
workflow.add_edge("generate_content", "generate_visual_briefs")
workflow.add_edge("generate_visual_briefs", "review_content")

# Conditional routing definition
def should_continue(state: ContentFactoryState):
    if state.get("review_passed", False):
        return "save_content"
    elif state.get("retry_count", 0) < 2:
        return "generate_content"
    else:
        return "save_content"

workflow.add_conditional_edges(
    "review_content",
    should_continue,
    {
        "generate_content": "generate_content",
        "save_content": "save_content"
    }
)

workflow.add_edge("save_content", END)

# Compile LangGraph app
agent_graph = workflow.compile()
