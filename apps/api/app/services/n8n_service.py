import httpx
from ..config import settings
from ..models import ContentItem

def export_approved_content(content_item: ContentItem) -> bool:
    if not settings.N8N_WEBHOOK_URL:
        # Fallback if webhook is not configured (e.g. mock test environment)
        return True
        
    payload = {
        "id": content_item.id,
        "campaign_id": content_item.campaign_id,
        "title": content_item.title,
        "body_content": content_item.body_content,
        "platform": content_item.platform,
        "status": content_item.status
    }
    
    headers = {
        "Content-Type": "application/json"
    }
    if settings.N8N_WEBHOOK_SECRET:
        headers["X-N8N-Webhook-Secret"] = settings.N8N_WEBHOOK_SECRET
        
    try:
        response = httpx.post(
            settings.N8N_WEBHOOK_URL,
            json=payload,
            headers=headers,
            timeout=10.0
        )
        return response.status_code in [200, 201, 202]
    except Exception as e:
        print(f"n8n webhook call failed: {e}")
        return False
