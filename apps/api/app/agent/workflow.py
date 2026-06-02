import json
from functools import wraps
from typing import Dict, Any, List
from langchain_core.runnables import RunnableConfig
from langgraph.graph import StateGraph, START, END
from app.database import SessionLocal
from app.models import Brand, Campaign, ContentItem, AgentRunStep
from .state import ContentFactoryState

# List of banned phrases to avoid in SoClean copies
BANNED_WORDS = ["ไร้ฝุ่น 100%", "ไม่ก่อภูมิแพ้", "ฆ่าเชื้อโรค", "ปลอดภัยที่สุด"]

def get_db_session(config: RunnableConfig = None):
    """
    Get SQLAlchemy session from config if available (for test transaction isolation),
    otherwise create a new one.
    """
    if config and hasattr(config, "get") and config.get("configurable"):
        configurable = config.get("configurable", {})
        if "db" in configurable:
            return configurable["db"], False # (session, should_close)
    return SessionLocal(), True


def log_step(node_name: str):
    """
    Decorator to log inputs and outputs of each LangGraph node execution 
    into the database agent_run_steps log.
    """
    def decorator(func):
        @wraps(func)
        def wrapper(state: ContentFactoryState, config: RunnableConfig = None, *args, **kwargs):
            # Capture state input before run, omitting large dicts for space
            inputs_str = json.dumps({k: v for k, v in state.items() if k not in ["brand_memory"]}, default=str)
            status = "Completed"
            
            try:
                # Call the node function with config if present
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
    insights = (
        "กลุ่มลูกค้าเป้าหมาย: แม่บ้านยุคใหม่และครอบครัวที่มีสัตว์เลี้ยง "
        "ความต้องการหลัก: กระดาษทิชชูที่สะอาด เนียนนุ่ม ไม่เปื่อยง่าย และฝุ่นน้อยเพื่อป้องกันการจาม"
    )
    return {
        "customer_insights": insights
    }


@log_step("generate_content_strategy")
def generate_content_strategy(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    strategy = (
        "กลยุทธ์หลัก: เน้นจุดขายความคุ้มค่าและคุณภาพความนุ่มของ SoClean (หนา 2 ชั้น, 180 แผ่นต่อแพ็ค) "
        "โดยหลีกเลี่ยงการเคลมเกินจริงตามนโยบายแบรนด์เพื่อสร้างความน่าเชื่อถือในระยะยาว"
    )
    return {
        "content_strategy": strategy
    }


@log_step("generate_campaign_plan")
def generate_campaign_plan(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    plan = "ช่องทางสื่อสารหลัก: TikTok (คลิปแกะกล่อง), Facebook (โพสต์รีวิวครอบครัว), LINE (โปรโมชั่นยกลัง 50 แพ็ค)"
    return {
        "campaign_plan": plan
    }


@log_step("generate_content")
def generate_content(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    retry_count = state.get("retry_count", 0)
    
    if retry_count == 0:
        # Intentional constraint violation on first run to trigger rewrite validation
        facebook_body = "ทิชชู SoClean หนา 2 ชั้น 180 แผ่น/แพ็ค สัมผัสเนียนนุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย ปลอดภัยที่สุด!"
    else:
        # Compliant revision on retry
        facebook_body = "ทิชชู SoClean หนา 2 ชั้น 180 แผ่น/แพ็ค สัมผัสเนียนนุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย อุ่นใจได้ทุกการใช้งาน"

    drafts = [
        {
            "platform": "Facebook",
            "title": "SoClean ทิชชูเนียนนุ่มเพื่อครอบครัว",
            "body_content": facebook_body
        },
        {
            "platform": "TikTok",
            "title": "แกะกล่อง SoClean 5 แพ็ค คุ้มสุด!",
            "body_content": "รีวิวด่วน! ทิชชู SoClean หนา 2 ชั้น 180 แผ่น เนื้อสัมผัสเนียนนุ่ม ฝุ่นน้อย ไม่ฟุ้งง่าย ซื้อยกลัง 50 แพ็คคุ้มเวอร์ #SoClean"
        },
        {
            "platform": "LINE",
            "title": "โปรโมชั่น SoClean ยกลัง 50 แพ็ค",
            "body_content": "ข่าวดี! ทิชชู SoClean ยกลัง 50 แพ็ค โปรโมชั่นพิเศษวันนี้ หนา 2 ชั้น 180 แผ่น นุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย แชทสั่งซื้อได้เลย"
        }
    ]
    
    return {
        "content_drafts": drafts,
        "retry_count": retry_count + 1
    }


@log_step("generate_visual_briefs")
def generate_visual_briefs(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    briefs = [
        {"platform": "Facebook", "brief": "ภาพถ่ายทิชชูวางข้างขวดสเปรย์อเนกประสงค์ มีสัมผัสแสงแดดอ่อนๆ ดูคลีนและอบอุ่น"},
        {"platform": "TikTok", "brief": "วิดีโอสั้นรีวิวเปรียบเทียบความนุ่มและการดึงแผ่นทิชชูไม่ให้มีฝุ่นฟุ้งกระจาย"},
        {"platform": "LINE", "brief": "ภาพกราฟิกกล่องพัสดุยกลัง 50 แพ็ค ระบุโปรโมชั่นชัดเจน"}
    ]
    return {
        "visual_briefs": briefs
    }


@log_step("review_content")
def review_content(state: ContentFactoryState, config: RunnableConfig = None) -> Dict[str, Any]:
    drafts = state.get("content_drafts", [])
    review_passed = True
    feedback = ""

    for draft in drafts:
        for banned in BANNED_WORDS:
            if banned in draft["body_content"]:
                review_passed = False
                feedback = f"พบบันทึกคำสั่งต้องห้าม: '{banned}' ในช่องทาง {draft['platform']}. กรุณาแก้ไขข้อความให้ปลอดภัยตามนโยบายแบรนด์"
                break
        if not review_passed:
            break
            
    return {
        "review_passed": review_passed,
        "review_feedback": feedback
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
