import os
import json
from typing import Dict, Any, Optional
from app.database import SessionLocal
from app.models import LLMUsageLog, PromptVersion
BANNED_WORDS = ["ไร้ฝุ่น 100%", "ไม่ก่อภูมิแพ้", "ฆ่าเชื้อโรค", "ปลอดภัยที่สุด"]

class LLMService:
    def __init__(self, run_id: Optional[int] = None, db_session = None):
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.run_id = run_id
        self.db = db_session

    def _get_db(self):
        if self.db is not None:
            return self.db, False
        return SessionLocal(), True

    def load_prompt(self, agent_name: str) -> str:
        """
        Loads prompt template from /prompts/{agent_name}.txt and checks/saves 
        it to prompt_versions if not already present.
        """
        filepath = f"/prompts/{agent_name}.txt"
        
        # Fallback to local workspace prompts path for tests running outside Docker Compose
        if not os.path.exists(filepath):
            filepath = f"prompts/{agent_name}.txt"
            
        if not os.path.exists(filepath):
            # Safe default fallback templates
            fallback_prompts = {
                "campaign_planner": "Campaign context: {campaign_name}. Objective: {objective}. Strategy details.",
                "copywriter": "Platform: {campaign_plan}. Strategy: {content_strategy}. Safe claims. Revision feedback: {review_feedback}",
                "visual_brief": "Brief details. Copy drafts: {content_drafts}",
                "reviewer": "Review written copy: {content_drafts}."
            }
            template = fallback_prompts.get(agent_name, "Prompt template not found.")
        else:
            with open(filepath, "r", encoding="utf-8") as f:
                template = f.read()

        # Log prompt version if not already created
        db, should_close = self._get_db()
        try:
            exists = db.query(PromptVersion).filter(
                PromptVersion.agent_name == agent_name, 
                PromptVersion.prompt_template == template
            ).first()
            if not exists:
                new_version = PromptVersion(agent_name=agent_name, version=1, prompt_template=template)
                db.add(new_version)
                db.commit()
        except Exception as db_err:
            print(f"Failed to record prompt template version: {db_err}")
            db.rollback()
        finally:
            if should_close:
                db.close()

        return template

    def generate(self, agent_name: str, variables: Dict[str, Any]) -> Dict[str, Any]:
        """
        Formats prompt with variables and executes completion via OpenAI or local mock fallback.
        """
        template = self.load_prompt(agent_name)
        formatted_prompt = template
        for k, v in variables.items():
            formatted_prompt = formatted_prompt.replace(f"{{{k}}}", str(v))
            
        # Call OpenAI Chat Completion or Fallback to Mock
        if not self.api_key or self.api_key == "mock":
            return self._generate_mock(agent_name, variables)
        else:
            return self._generate_openai(agent_name, formatted_prompt)

    def _generate_openai(self, agent_name: str, formatted_prompt: str) -> Dict[str, Any]:
        from openai import OpenAI
        client = OpenAI(api_key=self.api_key)
        
        model_name = "gpt-4o"
        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "system", "content": "You are a helpful assistant that strictly outputs valid JSON objects."},
                    {"role": "user", "content": formatted_prompt}
                ],
                response_format={"type": "json_object"}
            )
            
            # Extract content and usage details
            content_str = response.choices[0].message.content
            usage = response.usage
            prompt_tokens = usage.prompt_tokens if usage else 0
            completion_tokens = usage.completion_tokens if usage else 0
            total_tokens = usage.total_tokens if usage else 0
            
            # Log usage metrics to database
            db, should_close = self._get_db()
            try:
                usage_log = LLMUsageLog(
                    run_id=self.run_id,
                    model_name=model_name,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens
                )
                db.add(usage_log)
                db.commit()
            except Exception as log_err:
                print(f"Failed to save LLM usage log: {log_err}")
                db.rollback()
            finally:
                if should_close:
                    db.close()

            return json.loads(content_str)
        except Exception as e:
            # Re-raise standard exception
            raise RuntimeError(f"OpenAI Chat Completion API error: {str(e)}")

    def _generate_mock(self, agent_name: str, variables: Dict[str, Any]) -> Dict[str, Any]:
        """
        Returns fully deterministic responses matching JSON schemas.
        Supports compliance rewrite loop simulation logic.
        """
        # Save mock log metrics to db for testing
        db, should_close = self._get_db()
        try:
            usage_log = LLMUsageLog(
                run_id=self.run_id,
                model_name="mock-model",
                prompt_tokens=100,
                completion_tokens=50,
                total_tokens=150
            )
            db.add(usage_log)
            db.commit()
        except Exception as log_err:
            db.rollback()
        finally:
            if should_close:
                db.close()

        if agent_name == "campaign_planner":
            return {
                "strategy": "กลยุทธ์ SoClean: บุกตลาดด้วยสินค้าเป็นมิตรต่อสิ่งแวดล้อม เน้นความสะอาด เนียนนุ่ม และฝุ่นน้อย",
                "demographics": "กลุ่มคุณแม่ยุคใหม่ คนเลี้ยงสัตว์ และผู้รักสุขภาพทางเดินหายใจ",
                "platforms_plan": "เน้น Facebook รีวิวความนุ่ม, TikTok แกะกล่องสินค้า, LINE บรอดแคสต์โปรโมชั่นยกลัง"
            }
            
        elif agent_name == "copywriter":
            retry_count = variables.get("retry_count", 0)
            
            # Mock content drafts
            # Attempt 0 generates banned claim "ปลอดภัยที่สุด", Attempt 1 corrects it
            if retry_count == 0:
                facebook_body = "ทิชชู SoClean หนา 2 ชั้น 180 แผ่น/แพ็ค สัมผัสเนียนนุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย ปลอดภัยที่สุด!"
            else:
                facebook_body = "ทิชชู SoClean หนา 2 ชั้น 180 แผ่น/แพ็ค สัมผัสเนียนนุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย อุ่นใจได้ทุกการใช้งาน"

            return {
                "items": [
                    {
                        "platform": "Facebook",
                        "content_type": "Social Post",
                        "pillar": "Product Feature",
                        "angle": "Family hygiene focus",
                        "hook": "เลือกสิ่งที่ดีที่สุดสำหรับคนในบ้าน 💚",
                        "body": facebook_body,
                        "caption": "เลือกทิชชู SoClean ยอดฮิตคู่บ้าน #SoClean",
                        "cta": "สั่งเลยวันนี้รับโปรโมชั่นคุ้มค่า",
                        "hashtags": ["SoClean", "ทิชชูรักษ์โลก"]
                    },
                    {
                        "platform": "TikTok",
                        "content_type": "Video Script",
                        "pillar": "Lifestyle",
                        "angle": "Unboxing packs review",
                        "hook": "ของมันต้องมีสำหรับคนรักสุขภาพ!",
                        "body": "รีวิวด่วน! ทิชชู SoClean หนา 2 ชั้น 180 แผ่น เนื้อสัมผัสเนียนนุ่ม ฝุ่นน้อย ไม่ฟุ้งง่าย ซื้อยกลัง 50 แพ็คคุ้มเวอร์ #SoClean",
                        "caption": "จัดเซตยกลังกันดีกว่าทุกคน #SoClean",
                        "cta": "กดลิงก์มุมซ้ายสั่งยกลังคุ้มที่สุด",
                        "hashtags": ["SoClean", "รีวิวทิชชู"]
                    },
                    {
                        "platform": "LINE",
                        "content_type": "Broadcast Message",
                        "pillar": "Value Promotion",
                        "angle": "Bulk package conversion",
                        "hook": "ด่วน! ดีลเด็ดแอดไลน์วันนี้ยกลังสุดคุ้ม 50 แพ็ค",
                        "body": "ข่าวดี! ทิชชู SoClean ยกลัง 50 แพ็ค โปรโมชั่นพิเศษวันนี้ หนา 2 ชั้น 180 แผ่น นุ่ม สะอาด ฝุ่นน้อย ไม่ฟุ้งง่าย แชทสั่งซื้อได้เลย",
                        "caption": "โปรนี้เฉพาะสมาชิก LINE เท่านั้น",
                        "cta": "กดคุยกับแอดมินเพื่อจองสินค้า",
                        "hashtags": ["SoClean", "โปรยกลัง"]
                    }
                ]
            }

        elif agent_name == "visual_brief":
            return {
                "briefs": [
                    {"platform": "Facebook", "brief": "ภาพถ่ายทิชชูวางข้างขวดสเปรย์อเนกประสงค์ มีสัมผัสแสงแดดอ่อนๆ ดูคลีนและอบอุ่น"},
                    {"platform": "TikTok", "brief": "วิดีโอสั้นรีวิวเปรียบเทียบความนุ่มและการดึงแผ่นทิชชูไม่ให้มีฝุ่นฟุ้งกระจาย"},
                    {"platform": "LINE", "brief": "ภาพกราฟิกกล่องพัสดุยกลัง 50 แพ็ค ระบุโปรโมชั่นชัดเจน"}
                ]
            }

        elif agent_name == "reviewer":
            # Check draft copies inside variables input
            drafts = variables.get("content_drafts", [])
            if isinstance(drafts, str):
                try:
                    drafts = json.loads(drafts)
                except Exception:
                    drafts = []
            has_banned_claim = False
            banned_word_found = ""
            for draft in drafts:
                body = draft.get("body_content", "")
                for banned in BANNED_WORDS:
                    if banned in body:
                        has_banned_claim = True
                        banned_word_found = banned
                        break
                if has_banned_claim:
                    break

            if has_banned_claim:
                return {
                    "status": "revision_required",
                    "score": 45,
                    "issues": [f"พบคลิปเคลมต้องห้าม: '{banned_word_found}'"],
                    "revision_notes": f"กรุณาหลีกเลี่ยงคำเคลมต้องห้าม '{banned_word_found}' โดยแก้ไขให้ใช้ safe claims เช่น 'เนียนนุ่ม' หรือ 'ฝุ่นน้อย'"
                }
            else:
                return {
                    "status": "ready_to_approve",
                    "score": 95,
                    "issues": [],
                    "revision_notes": ""
                }

        return {}
