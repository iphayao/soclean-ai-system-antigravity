from pydantic import BaseModel, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import date, datetime

# --- Brand Schemas ---
class BrandBase(BaseModel):
    name: str
    tone_of_voice: str
    target_audience: str
    core_values: List[str]
    brand_guidelines: Optional[str] = None

class BrandCreate(BrandBase):
    pass

class BrandUpdate(BaseModel):
    name: Optional[str] = None
    tone_of_voice: Optional[str] = None
    target_audience: Optional[str] = None
    core_values: Optional[List[str]] = None
    brand_guidelines: Optional[str] = None

class Brand(BrandBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Product Schemas ---
class ProductBase(BaseModel):
    brand_id: int
    name: str
    description: str
    key_benefits: List[str]
    target_demographics: str

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    brand_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    key_benefits: Optional[List[str]] = None
    target_demographics: Optional[str] = None

class Product(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Campaign Schemas ---
class CampaignBase(BaseModel):
    brand_id: int
    name: str
    description: str
    objective: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = "Draft"

class CampaignCreate(CampaignBase):
    pass

class CampaignUpdate(BaseModel):
    brand_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    objective: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[str] = None

class Campaign(CampaignBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- ContentItem Schemas ---
class ContentItemBase(BaseModel):
    campaign_id: int
    title: str
    body_content: str
    platform: str
    status: Optional[str] = "Draft"

class ContentItemCreate(ContentItemBase):
    embedding: Optional[List[float]] = None

class ContentItemUpdate(BaseModel):
    campaign_id: Optional[int] = None
    title: Optional[str] = None
    body_content: Optional[str] = None
    platform: Optional[str] = None
    status: Optional[str] = None
    embedding: Optional[List[float]] = None

class ContentItem(ContentItemBase):
    id: int
    embedding: Optional[List[float]] = None
    generated_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Approval Schemas ---
class ApprovalBase(BaseModel):
    content_item_id: int
    status: str
    reviewer_feedback: Optional[str] = None
    reviewed_by: Optional[str] = "System Admin"

class ApprovalCreate(ApprovalBase):
    pass

class Approval(ApprovalBase):
    id: int
    reviewed_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Agent Run Schemas ---
class AgentRunStepBase(BaseModel):
    node_name: str
    status: str
    inputs: Optional[str] = None
    outputs: Optional[str] = None

class AgentRunStep(AgentRunStepBase):
    id: int
    run_id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class AgentRunBase(BaseModel):
    campaign_id: int
    status: str

# --- LLM Usage Log Schemas ---
class LLMUsageLogBase(BaseModel):
    model_name: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int

class LLMUsageLog(LLMUsageLogBase):
    id: int
    run_id: Optional[int] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Prompt Version Schemas ---
class PromptVersionBase(BaseModel):
    agent_name: str
    version: int
    prompt_template: str

class PromptVersion(PromptVersionBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AgentRun(AgentRunBase):
    id: int
    created_at: datetime
    updated_at: datetime
    steps: List[AgentRunStep] = []
    llm_logs: List[LLMUsageLog] = []

    model_config = ConfigDict(from_attributes=True)


class AnalyticsMetricBase(BaseModel):
    content_id: int
    platform: str
    views: Optional[int] = 0
    likes: Optional[int] = 0
    comments: Optional[int] = 0
    shares: Optional[int] = 0
    clicks: Optional[int] = 0
    add_to_cart: Optional[int] = 0
    orders: Optional[int] = 0
    revenue: Optional[float] = 0.0
    spend: Optional[float] = 0.0
    roas: Optional[float] = 0.0
    metric_date: date
    raw_data: Optional[Dict[str, Any]] = None

class AnalyticsMetricCreate(AnalyticsMetricBase):
    pass

class AnalyticsMetric(AnalyticsMetricBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



