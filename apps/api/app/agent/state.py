from typing import TypedDict, List, Dict, Any, Optional

class ContentFactoryState(TypedDict):
    campaign_id: int
    brand_memory: Dict[str, Any]
    customer_insights: str
    content_strategy: str
    campaign_plan: str
    content_drafts: List[Dict[str, Any]]
    visual_briefs: List[Dict[str, Any]]
    review_passed: bool
    review_feedback: str
    retry_count: int
    run_id: int
